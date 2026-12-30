// PeMA session relay (Cloudflare Worker). Holds the owner's Anthropic API key as a secret so app
// users need no key. It never logs or stores check-ins or sessions. It only accepts requests from
// the PeMA app, runs only PeMA's own prompts, caps sizes, and rate-limits each visitor.
// Plain fetch (no SDK) keeps the file small enough to paste into the Cloudflare dashboard.
import { LIBRARY_SCHEMA, LIBRARY_START_SYSTEM, LIBRARY_ADAPT_SYSTEM, assemble, LINES, REMINDER_IDS, RESET_LINES } from "../src/library";
import { detectCrisis } from "../src/safety";
import { SPA_RECORDINGS } from "../src/spaLines";
import { takeMark } from "../src/retakes";
import { askSystem, ASK_SCHEMA, ASK_REFUSAL, buddhistAnswer, ASK_MEDICAL, ASK_BUSY, ASK_DAILY_TOTAL, ARTICLES, checkQuestion, checkHistory } from "../src/askDrasta";

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-5-5";
// Ask Drasta answers only from a short fixed text, so the small model is enough (owner's choice, 20 Dec 2026)
const ASK_MODEL = "claude-haiku-5-5";
const MAX_BODY_BYTES = 16 * 1024;
// A start query is the check-in plus a short profile; an adapt query also carries the current session
export const MAX_QUERY_CHARS = { start: 3000, adapt: 12000 } as const;
const SYSTEMS = { start: LIBRARY_START_SYSTEM, adapt: LIBRARY_ADAPT_SYSTEM } as const;

export interface Env {
  ANTHROPIC_API_KEY?: string;
  ALLOWED_ORIGINS?: string;
  RATE_LIMITER?: { limit(opts: { key: string }): Promise<{ success: boolean }> };
  // Drasta's voice (ElevenLabs). Optional: without them, sessions are text only.
  ELEVENLABS_API_KEY?: string;
  VOICE_ID?: string;
  // Optional: a separate ElevenLabs clone made from Drasta's everyday talking voice, used only for Ask's answers
  ASK_VOICE_ID?: string;
  VOICE_MODEL?: string;
  // Store of lines already spoken in Drasta's voice (Cloudflare KV). Each line is recorded once, then reused for everyone.
  VOICE_CACHE?: {
    get(key: string, type: "arrayBuffer"): Promise<ArrayBuffer | null>;
    put(key: string, value: ArrayBuffer): Promise<void>;
  };
}

export interface Line { text: string; pause: number }
export interface Clip { id: string | null; pause: number }

// Spoken parts of a session, in play order: opening, each step, closing
export function spokenParts(s: any): { intro: string; steps: string[]; exit: string } {
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const steps = Array.isArray(s?.steps) ? s.steps.map(str).slice(0, 8) : [];
  return { intro: `${str(s?.stateReflection)} ${str(s?.purpose)}`.trim(), steps, exit: str(s?.exitInstructions) };
}

// Splits a part into single lines. "[pause 4s]" becomes silence after the line (played by the app, costs nothing);
// a short natural gap follows every other sentence. Short single lines repeat across sessions, so they are reused.
export function toLines(text: string): Line[] {
  const out: Line[] = [];
  const chunks = text.split(/\[pause\s*(\d+(?:\.\d+)?)\s*s?\]/i);
  for (let i = 0; i < chunks.length; i += 2) {
    const pause = i + 1 < chunks.length ? Math.min(8, Number(chunks[i + 1]) || 0) : 0;
    const sentences = chunks[i].replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/).filter(Boolean);
    sentences.forEach((t, j) => out.push({ text: t.slice(0, 300), pause: j === sentences.length - 1 ? pause : 0.6 }));
  }
  return out.slice(0, 20);
}

// How Drasta's voice is recorded: slow, warm and soft, like a quiet companion guiding in the background (owner's requests, 19 Dec 2026).
// VOICE_STYLE is part of every clip's name, so changing it here (and in src/voiceClips.ts) re-records each line once.
export const VOICE_STYLE = "calm4";
// calm4 (20 Dec): same settings as calm3; the clone was retrained from three clips of the owner's own guided meditation, so every line is recorded again.
// calm3 (20 Dec): the owner found the voice had drifted from their own. Stay close to the clone (high similarity,
// speaker boost) at a near-natural pace; the unhurried feel comes from longer pauses between lines in the app.
const VOICE_SETTINGS = { speed: 0.88, stability: 0.5, similarity_boost: 0.92, style: 0, use_speaker_boost: true };
interface Voice { style: string; settings: Record<string, number | boolean>; model?: string; fallback?: Voice; voiceId?: string }
const GUIDE_VOICE: Voice = { style: VOICE_STYLE, settings: VOICE_SETTINGS };
// Ask's answers only (owner, 20 Dec): natural, everyday conversation at normal speed, not the slow guiding voice.
// Sessions, meditations and the reset keep GUIDE_VOICE. Changing the style name re-records Ask answers only.
// talk2 (owner, 21 Dec: talk1 still sounded slow and unlike Drasta): the clone was trained on slow meditation audio,
// so speed 1.1 brings it to an everyday talking pace; similarity up and style off keep it close to Drasta's own voice.
// talk3 (owner, 21 Dec: still robotic, wants it to sound like them chatting): ElevenLabs' Eleven v4 model, its most
// natural and expressive one, which reads conversational text with everyday rhythm (no speed or style settings there).
// Lower stability lets the delivery vary like real talk; similarity is moderate because very high values sound flat.
// If v4 refuses the request, the talk2 settings on the usual model are used instead.
export const ASK_VOICE_STYLE = "talk3";
// With ASK_VOICE_ID set (a clone from Drasta's normal talking voice), Ask uses that clone, and its id is part of
// the clip names so answers are recorded again in it.
const askStyle = (env: Env) => (env.ASK_VOICE_ID ? `${ASK_VOICE_STYLE}:${env.ASK_VOICE_ID}` : ASK_VOICE_STYLE);
function askVoiceFor(env: Env): Voice {
  const style = askStyle(env), voiceId = env.ASK_VOICE_ID || env.VOICE_ID;
  const v2: Voice = { style, voiceId, settings: { speed: 1.1, stability: 0.5, similarity_boost: 0.95, style: 0, use_speaker_boost: true } };
  return { style, voiceId, model: "eleven_v4", settings: { stability: 0.35, similarity_boost: 0.8, use_speaker_boost: true }, fallback: v2 };
}
// New Ask recordings per day for everyone together (ElevenLabs is paid per character)
export const ASK_VOICE_DAILY = 100;

// The same words always map to the same saved clip, whoever the session is for
export async function lineId(env: Env, text: string, style = VOICE_STYLE): Promise<string> {
  const words = text.toLowerCase().replace(/\s+/g, " ").trim();
  const key = `${env.VOICE_ID}|${env.VOICE_MODEL || "eleven_multilingual_v2"}|${style}|${words}${takeMark(words)}`;
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return [...new Uint8Array(hash)].slice(0, 16).map(b => b.toString(16).padStart(2, "0")).join("");
}

// At most two recordings run at the same time; the rest wait their turn
const RECORDINGS_AT_ONCE = 2;
let recording = 0;
const waiting: (() => void)[] = [];
async function recordingTurn<T>(job: () => Promise<T>): Promise<T> {
  if (recording >= RECORDINGS_AT_ONCE) await new Promise<void>(go => waiting.push(go));
  recording++;
  try {
    return await job();
  } finally {
    recording--;
    waiting.shift()?.();
  }
}

// Returns the saved clip id, recording the line in Drasta's voice only if it has never been recorded before.
// Only text Claude has just written for a session reaches here; the relay never voices text sent in by anyone.
async function ensureLine(env: Env, text: string, made: Map<string, Promise<boolean>>, voice: Voice = GUIDE_VOICE, mayRecord?: () => Promise<boolean>): Promise<string | null> {
  const id = await lineId(env, text, voice.style);
  if (!made.has(id)) {
    made.set(id, (async () => {
      if (await env.VOICE_CACHE!.get(id, "arrayBuffer")) return true;
      if (mayRecord && !(await mayRecord())) return false;
      try {
        // ElevenLabs allows only a few recordings at once: take turns, and try again if told to wait
        let v = voice;
        for (let attempt = 0; attempt < 4; attempt++) {
          const r = await recordingTurn(() => fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.voiceId || env.VOICE_ID}?output_format=mp3_44100_64`, {
            method: "POST",
            headers: { "content-type": "application/json", "xi-api-key": env.ELEVENLABS_API_KEY as string },
            body: JSON.stringify({ text, model_id: v.model || env.VOICE_MODEL || "eleven_multilingual_v2", voice_settings: v.settings }),
          }));
          if (r.ok) {
            await env.VOICE_CACHE!.put(id, await r.arrayBuffer());
            return true;
          }
          // A model or setting the account cannot use: try the fallback voice once
          if (r.status !== 429 && v.fallback) { v = v.fallback; continue; }
          if (r.status !== 429) return false;
          await new Promise(done => setTimeout(done, 700 * (attempt + 1)));
        }
        return false;
      } catch {
        return false;
      }
    })());
  }
  return (await made.get(id)) ? id : null;
}

async function voiceSession(env: Env, session: any) {
  if (!env.ELEVENLABS_API_KEY || !env.VOICE_ID || !env.VOICE_CACHE) return undefined;
  const p = spokenParts(session);
  const made = new Map<string, Promise<boolean>>();
  const clips = (text: string) => Promise.all(toLines(text).map(async l => ({ id: await ensureLine(env, l.text, made), pause: l.pause })));
  const [intro, exit, ...steps] = await Promise.all([clips(p.intro), clips(p.exit), ...p.steps.map(clips)]);
  // The quiet reminders the app plays in longer silences: recorded once, like every other line
  await Promise.all(REMINDER_IDS.map(id => ensureLine(env, LINES[id].t, made)));
  // The 60-second reset's voice guide: fixed library wording, recorded once in the same way
  await Promise.all(Object.values(RESET_LINES).map(text => ensureLine(env, text, made)));
  await recordSpa(env, made);
  return { intro, steps, exit };
}

// The Mental SPA narration in the current voice. A few lines per request, so no request does too much;
// once every line is saved a marker is kept and nothing more is checked.
const SPA_PER_REQUEST = 2;
async function recordSpa(env: Env, made: Map<string, Promise<boolean>>) {
  const marker = `group:spa:${VOICE_STYLE}:${SPA_RECORDINGS.length}`;
  if (await env.VOICE_CACHE!.get(marker, "arrayBuffer")) return;
  let fresh = 0;
  for (const text of SPA_RECORDINGS) {
    const id = await lineId(env, text);
    if (await env.VOICE_CACHE!.get(id, "arrayBuffer")) continue;
    if (fresh >= SPA_PER_REQUEST) return;
    fresh++;
    if (!(await ensureLine(env, text, made))) return;
  }
  await env.VOICE_CACHE!.put(marker, new Uint8Array([1]).buffer);
}

// Every library line, recorded ahead of need. The sleep wind-down and the 10- and 20-minute sessions are built on
// the device from fixed library lines, so those lines must already be saved when the app asks for them.
// This runs after the answer has been sent (it never slows a session), a few lines per request, until all are
// saved; then a marker is kept and nothing more is checked.
const LIBRARY_PER_REQUEST = 8;
export async function recordLibrary(env: Env): Promise<void> {
  if (!env.ELEVENLABS_API_KEY || !env.VOICE_ID || !env.VOICE_CACHE) return;
  const texts = Object.values(LINES).map(l => l.t);
  // The marker names this exact set of recordings (words and takes), so a changed or re-recorded line starts a new check
  const marker = `group:library:${VOICE_STYLE}:${await lineId(env, texts.map(t => t + takeMark(t.toLowerCase())).join("|"))}`;
  if (await env.VOICE_CACHE.get(marker, "arrayBuffer")) return;
  const saved = await Promise.all(texts.map(async t => !!(await env.VOICE_CACHE!.get(await lineId(env, t), "arrayBuffer"))));
  const missing = texts.filter((_, i) => !saved[i]);
  const made = new Map<string, Promise<boolean>>();
  const done = await Promise.all(missing.slice(0, LIBRARY_PER_REQUEST).map(t => ensureLine(env, t, made)));
  if (missing.length <= LIBRARY_PER_REQUEST && done.every(Boolean)) await env.VOICE_CACHE.put(marker, new Uint8Array([1]).buffer);
}

// Serves a saved clip. It never records anything, so it costs no credits.
async function serveClip(env: Env, id: string, origin: string): Promise<Response> {
  const audio = env.VOICE_CACHE ? await env.VOICE_CACHE.get(id, "arrayBuffer") : null;
  if (!audio) return reply(404, { error: "not found" }, origin);
  return new Response(audio, {
    status: 200,
    headers: { "content-type": "audio/mpeg", "cache-control": "public, max-age=31536000, immutable", ...cors(origin) },
  });
}

// ---- Ask Drasta: short answers about PeMA and Drasta's articles only ----
const enc = (t: string) => new TextEncoder().encode(t).buffer as ArrayBuffer;
const dec = (b: ArrayBuffer | null) => (b ? new TextDecoder().decode(b) : null);

// Everyone's questions together are capped per day (approximate: KV is not a strict counter)
async function takeDaily(env: Env, name: string, max: number): Promise<boolean> {
  if (!env.VOICE_CACHE) return true;
  const key = `ask:${name}:${new Date().toISOString().slice(0, 10)}`;
  const n = Number(dec(await env.VOICE_CACHE.get(key, "arrayBuffer")) || 0);
  if (n >= max) return false;
  await env.VOICE_CACHE.put(key, enc(String(n + 1)));
  return true;
}

const xml = (t: string) => t.replace(/[<>]/g, " ");
function askMessage(question: string, history: { q: string; a: string }[], spoken: boolean): string {
  const earlier = history.map(t => `<earlier><question>${xml(t.q)}</question><answer>${xml(t.a)}</answer></earlier>`).join("\n");
  return `${earlier ? earlier + "\n" : ""}<question mode="${spoken ? "spoken" : "typed"}">${xml(question)}</question>`;
}

export async function ask(env: Env, input: unknown, origin: string): Promise<Response> {
  const question = checkQuestion(input);
  if (!question) return reply(400, { error: "bad request" }, origin);
  // Crisis words never reach the AI: the app shows the support screen
  if (detectCrisis(question)) return reply(422, { crisis: true }, origin);
  const history = checkHistory(input);
  if (!history) return reply(400, { error: "bad request" }, origin);
  if (history.some(t => detectCrisis(t.q))) return reply(422, { crisis: true }, origin);
  const spoken = (input as any)?.spoken === true;
  if (!(await takeDaily(env, "count", ASK_DAILY_TOTAL))) return reply(200, { answer: ASK_BUSY, refused: true }, origin);

  // Drasta's private background notes live only in the relay's store, never in the public code
  const privateNotes = env.VOICE_CACHE ? dec(await env.VOICE_CACHE.get("ask:private-notes", "arrayBuffer")) || "" : "";
  const upstream = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY as string, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: ASK_MODEL,
      max_tokens: 2048,
      output_config: { effort: "low", format: { type: "json_schema", schema: ASK_SCHEMA } },
      // Same instructions and sources for everyone: cached
      system: [{ type: "text", text: askSystem(privateNotes), cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: askMessage(question, history, spoken) }],
    }),
  });
  if (!upstream.ok) return reply(upstream.status === 429 ? 429 : 502, { error: "upstream" }, origin);
  const msg: any = await upstream.json();
  if (msg.stop_reason === "refusal") return reply(200, { answer: ASK_REFUSAL, refused: true }, origin);
  let out: any;
  try { out = JSON.parse((msg.content || []).find((b: any) => b.type === "text")?.text || ""); } catch { return reply(502, { error: "no answer" }, origin); }
  // Second net: the AI read risk the word patterns missed
  if (out?.risk === true) return reply(422, { crisis: true }, origin);
  // Medicines and health questions get a pointer to a pharmacist, GP or NHS 111 instead of the general refusal
  if (out?.medical === true) return reply(200, { answer: ASK_MEDICAL, refused: true }, origin);
  const fixed = buddhistAnswer(question);
  const answer = fixed ?? (typeof out?.answer === "string" ? out.answer.trim().slice(0, 700) : "");
  if ((!fixed && out?.on_topic !== true) || !answer || detectCrisis(answer)) return reply(200, { answer: ASK_REFUSAL, refused: true }, origin);
  const article = fixed ? undefined : ARTICLES.find(a => a.id === out.source);
  // Keep the answer's words so the voice button can speak exactly this answer, and nothing anyone sends in
  let voiceId: string | undefined;
  if (env.ELEVENLABS_API_KEY && env.VOICE_ID && env.VOICE_CACHE) {
    voiceId = await lineId(env, answer, askStyle(env));
    await env.VOICE_CACHE.put(`ask:text:${voiceId}`, enc(answer));
  }
  return reply(200, { answer, source: article ? { title: article.title, publication: article.publication, url: article.url } : undefined, voiceId }, origin);
}

// Records an answer in Drasta's voice only when someone taps play, and only for answers the relay itself wrote
export async function askVoice(env: Env, input: unknown, origin: string): Promise<Response> {
  const id = (input as any)?.id;
  if (typeof id !== "string" || !/^[0-9a-f]{32}$/.test(id) || !env.VOICE_CACHE || !env.ELEVENLABS_API_KEY || !env.VOICE_ID) return reply(400, { error: "bad request" }, origin);
  const text = dec(await env.VOICE_CACHE.get(`ask:text:${id}`, "arrayBuffer"));
  if (!text) return reply(404, { error: "not found" }, origin);
  const clip = await ensureLine(env, text, new Map(), askVoiceFor(env), () => takeDaily(env, "voice", ASK_VOICE_DAILY));
  return clip ? reply(200, { id: clip }, origin) : reply(502, { error: "voice" }, origin);
}

type Mode = keyof typeof SYSTEMS;

// Returns the checked request, or null if it is not a valid PeMA request
export function checkInput(input: unknown): { mode: Mode; query: string } | null {
  if (!input || typeof input !== "object") return null;
  const { mode, query } = input as { mode?: unknown; query?: unknown };
  if (mode !== "start" && mode !== "adapt") return null;
  if (typeof query !== "string" || !query.trim() || query.length > MAX_QUERY_CHARS[mode]) return null;
  return { mode, query };
}

function cors(origin: string) {
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "600",
    vary: "Origin",
  };
}

function reply(status: number, body: unknown, origin?: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...(origin ? cors(origin) : {}) },
  });
}

export default {
  async fetch(request: Request, env: Env, ctx?: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const allowed = String(env.ALLOWED_ORIGINS || "https://drasta26.github.io").split(",").map(s => s.trim()).filter(Boolean)
      // Only the published app may call: test addresses (localhost, home network) are never accepted, whatever the setting says
      .filter(o => o.startsWith("https://"));
    const origin = request.headers.get("origin") || "";
    const ok = allowed.includes(origin);
    if (request.method === "OPTIONS") return ok ? new Response(null, { status: 204, headers: cors(origin) }) : new Response(null, { status: 403 });
    if (!ok) return reply(403, { error: "forbidden" });
    const clip = new URL(request.url).pathname.match(/^\/voice\/([0-9a-f]{32})$/);
    if (request.method === "GET" && clip) return serveClip(env, clip[1], origin);
    if (request.method !== "POST") return reply(405, { error: "method" }, origin);
    if (!env.ANTHROPIC_API_KEY) return reply(503, { error: "not configured" }, origin);

    if (env.RATE_LIMITER) {
      const who = request.headers.get("cf-connecting-ip") || "unknown";
      const { success } = await env.RATE_LIMITER.limit({ key: who });
      if (!success) return reply(429, { error: "slow down" }, origin);
    }

    const path = new URL(request.url).pathname;
    if (path === "/ask" || path === "/ask/voice") {
      const raw = await request.text();
      if (raw.length > 4096) return reply(413, { error: "too large" }, origin);
      let parsed: unknown;
      try { parsed = JSON.parse(raw); } catch { return reply(400, { error: "bad json" }, origin); }
      return path === "/ask" ? ask(env, parsed, origin) : askVoice(env, parsed, origin);
    }

    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return reply(413, { error: "too large" }, origin);
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { return reply(400, { error: "bad json" }, origin); }
    const input = checkInput(parsed);
    if (!input) return reply(400, { error: "bad request" }, origin);
    // Backstop for the app's own check: crisis text is never sent to the AI
    if (detectCrisis(input.query)) return reply(422, { crisis: true }, origin);

    const upstream = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "anthropic-beta": "server-side-fallback-2026-07-01",
      },
      body: JSON.stringify({
        model: MODEL,
        // Room for the model's thinking plus the session, so the answer is never cut short
        max_tokens: 4096,
        fallbacks: "default",
        // The instructions and library are the same for everyone: cached, so repeat sessions cost far less
        system: [{ type: "text", text: SYSTEMS[input.mode], cache_control: { type: "ephemeral" } }],
        tools: [{ name: "meditation_session", description: "Return the meditation session.", input_schema: LIBRARY_SCHEMA }],
        // This model rejects forced tool_choice; "auto" plus the instruction below still returns the tool call
        tool_choice: { type: "auto" },
        messages: [{ role: "user", content: `${input.query}\n\nRespond only by calling the meditation_session tool.` }],
      }),
    });
    // Status only; the check-in is never logged
    if (!upstream.ok) return reply(upstream.status === 429 ? 429 : 502, { error: "upstream" }, origin);
    const msg: any = await upstream.json();
    if (msg.stop_reason === "refusal") return reply(502, { error: "declined" }, origin);
    const block = (msg.content || []).find((b: any) => b.type === "tool_use");
    if (!block) return reply(502, { error: "no session" }, origin);
    // Second net: the AI read risk that the word patterns missed, so the app shows helplines, not a session
    if (block.input?.risk === true) return reply(422, { crisis: true }, origin);
    // Claude only chose library lines; the session is built from those recorded lines alone
    const session = assemble(block.input);
    if (!session) return reply(502, { error: "no session" }, origin);
    // Low mood with no sign of risk (owner, 20 Dec): the session runs, with a helpline link at the top
    if (block.input?.lowMood === true) (session as any).supportLink = true;
    // Drasta's voice for each line (saved once, reused); if voicing fails, the session still comes back as text
    const voice = await voiceSession(env, session);
    // After the answer: record a few more library lines for the on-device practices (sleep wind-down, longer sessions)
    ctx?.waitUntil(recordLibrary(env).catch(() => {}));
    return reply(200, voice ? { session, voice } : { session }, origin);
  },
};
