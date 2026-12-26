import { EmotionalState, MeditationSession, BreathPacing, FeedbackType, SessionVoice, VoiceClip } from "./types";

// Personalised sessions go through the PeMA relay (relay/worker.ts, a Cloudflare Worker), which holds
// the owner's Anthropic key as a secret. Users need no key or setup; the relay never logs or stores
// check-ins. If the relay is not set up yet, or the device is offline, sessions are built on the device.
import { SESSION_RELAY, OM_CHANT_ID, OM_CHANT_AFTER, lineClipId } from "./voiceClips";
import { OFFLINE_PLANS, offlineSession, offlineAdapt, offlineVoice, adaptTarget, omSession, omVoice, OM_NAME, sleepSession, sleepVoice, lengthen, type SessionMinutes } from "./offlineSessions";
export { fitToTime, lengthen } from "./offlineSessions";
export { SESSION_RELAY, clipUrl } from "./voiceClips";
const isHumming = (name: unknown) => /humming|bee breath|bhramari/i.test(String(name ?? ""));
const hasRelay = () => !!SESSION_RELAY;

export class CrisisSignal extends Error {
  constructor() { super("support"); this.name = "CrisisSignal"; }
}

// Ask the relay for a session object. The relay chooses the prompt for the mode and returns the tool input.
// On a weak signal the person is not left waiting: after this long the on-device session is used instead
export const RELAY_WAIT_MS = 15000;
async function callClaude(mode: "start" | "adapt", userQuery: string): Promise<any> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), RELAY_WAIT_MS);
  try {
    return await askRelay(mode, userQuery, stop.signal);
  } finally {
    clearTimeout(timer);
  }
}
async function askRelay(mode: "start" | "adapt", userQuery: string, signal: AbortSignal): Promise<any> {
  const res = await fetch(SESSION_RELAY, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mode, query: userQuery }),
    signal,
  });
  // The relay saw risk in the words (its patterns or the AI's own reading): show support, never a fallback session
  if (res.status === 422) throw new CrisisSignal();
  if (!res.ok) throw new Error(`relay ${res.status}`);
  const data = await res.json();
  return { ...(data?.session ?? {}), __voice: await withOwnChant(readVoice(data?.voice)) };
}

// In an Om session, Drasta's own recorded chant plays straight after the line "Now chant along with me."
export async function withOwnChant(voice: SessionVoice | undefined): Promise<SessionVoice | undefined> {
  if (!voice) return voice;
  const cue = await lineClipId(OM_CHANT_AFTER);
  // The recording is four chants (72 seconds); three rounds give about three and a half minutes of chanting
  const chant = [{ id: OM_CHANT_ID, pause: 0 }, { id: OM_CHANT_ID, pause: 0 }, { id: OM_CHANT_ID, pause: 4 }];
  const steps = voice.steps.map(step => step.flatMap(c => (c.id === cue ? [c, ...chant] : [c])));
  return { ...voice, steps };
}

// Drasta's voice: the relay sends ids of saved lines; each clip is fetched once and kept for this visit.
// Clips become local blob: addresses, which the site's security policy allows for audio.
function readVoice(v: any): SessionVoice | undefined {
  const part = (x: unknown): VoiceClip[] =>
    Array.isArray(x)
      ? x.slice(0, 20).map((c: any) => ({
          id: typeof c?.id === "string" && /^[0-9a-f]{32}$/.test(c.id) ? c.id : null,
          pause: Math.min(8, Math.max(0, Number(c?.pause) || 0)),
        }))
      : [];
  if (!v || !Array.isArray(v.steps)) return undefined;
  const voice = { intro: part(v.intro), steps: v.steps.map(part), exit: part(v.exit) };
  const any = [...voice.intro, ...voice.exit, ...voice.steps.flat()].some(c => c.id);
  return any ? voice : undefined;
}

// Plain practice names and breathing pace for each feeling, shared with the on-device sessions
const STATE_MAPPINGS: Record<string, { technique: string; pacing: BreathPacing }> = Object.fromEntries(
  Object.entries(OFFLINE_PLANS).map(([state, plan]) => [state, { technique: plan.name, pacing: plan.pacing }])
);

// In-memory cache of generated sessions, to avoid paying twice for the same check-in
const sessionCache = new Map<string, any>();

// The chosen length (5, 10 or 20 minutes): the personalised session is the core, and longer ones add quiet
// blocks from the same recorded library on the device (lengthen in offlineSessions.ts)
export async function generateInitialSession(input: { description?: string; explicitState?: string; minutes?: SessionMinutes }): Promise<MeditationSession> {
  const session = await lengthen(await fiveMinuteSession(input), input.minutes ?? 5);
  // Low mood (the AI's reading, or a low or numb feeling chosen or matched on the device): a helpline link at the top
  return session.supportLink || LOW_STATES.includes(session.state) ? { ...session, supportLink: true } : session;
}
const LOW_STATES: EmotionalState[] = ['Sad / Low mood', 'Emotionally numb / Disconnected'];

// Words that mean bedtime: used only when the AI cannot be reached, to choose the sleep wind-down on the device
export const BEDTIME = /\b(can'?t sleep|cannot sleep|can'?t get to sleep|fall asleep|falling asleep|get to sleep|going to bed|go to bed|in bed|bedtime|bed time|insomnia|wind down for (the )?night|before (i )?sleep|awake at night|lying awake|awake since|wide awake|switch off at night|middle of the night|keep waking|woke up at [1-5]|sleepless)\b/i;

async function fiveMinuteSession(input: { description?: string; explicitState?: string }): Promise<MeditationSession> {
  let targetState: EmotionalState = 'Neutral / Balanced';
  let matchedKeyword = false;
  let contextPrompt = '';

  if (input.explicitState && STATE_MAPPINGS[input.explicitState]) {
    targetState = input.explicitState as EmotionalState;
    contextPrompt = `The user clicked explicitly: "${targetState}". Description: "${input.description || ''}"`;
  } else if (input.description) {
    contextPrompt = `The user describes their mental state like this: "${input.description}"`;
    
    // Quick keyword classification logic in case of local offline fallback choice
    const descLower = input.description.toLowerCase();
    matchedKeyword = true;
    if (descLower.includes('anxi') || descLower.includes('worry') || descLower.includes('panic') || descLower.includes('thinking') || descLower.includes('nervous')) {
      targetState = 'Anxious / Overthinking';
    } else if (descLower.includes('stress') || descLower.includes('tense') || descLower.includes('tension') || descLower.includes('long day') || descLower.includes('wound up') || descLower.includes('overwhelm') || descLower.includes('pressur') || descLower.includes('busy')) {
      targetState = 'Stressed / Overwhelmed';
    } else if (descLower.includes('sad') || descLower.includes('depress') || descLower.includes('blue') || descLower.includes('grief') || descLower.includes('cry')) {
      targetState = 'Sad / Low mood';
    } else if (descLower.includes('angr') || descLower.includes('mad') || descLower.includes('irritat') || descLower.includes('frustrat') || descLower.includes('annoy')) {
      targetState = 'Angry / Irritated';
    } else if (descLower.includes('distract') || descLower.includes('restless') || descLower.includes('fidget') || descLower.includes('focus') || descLower.includes('wander')) {
      targetState = 'Restless / Distracted';
    } else if (descLower.includes('exhaust') || descLower.includes('tire') || descLower.includes('burnout') || descLower.includes('sleepy') || descLower.includes('fatigu')) {
      targetState = 'Tired / Burnout';
    } else if (descLower.includes('numb') || descLower.includes('empty') || descLower.includes('blank') || descLower.includes('disconnect')) {
      targetState = 'Emotionally numb / Disconnected';
    } else if (descLower.includes('happ') || descLower.includes('joy') || descLower.includes('excit') || descLower.includes('smil') || descLower.includes('glad')) {
      targetState = 'Happy / Joyful';
    } else if (descLower.includes('high energy') || descLower.includes('hyper') || descLower.includes('euphor') || descLower.includes('buzz')) {
      targetState = 'Euphoric / High-Energy';
    } else if (descLower.includes('calm') || descLower.includes('peac') || descLower.includes('content') || descLower.includes('still')) {
      targetState = 'Calm / Content';
    } else if (descLower.includes('scan') || descLower.includes('body')) {
      targetState = 'Breath Scanning Meditation';
    } else if (descLower.includes('breath') || descLower.includes('breathing')) {
      targetState = 'Breath Meditation';
    } else {
      matchedKeyword = false;
    }
  }

  // Cache key from the normalised check-in
  const stateKey = input.explicitState ? `state:${input.explicitState}` : "";
  const descKey = input.description ? `desc:${input.description.trim().toLowerCase().replace(/\s+/g, " ")}` : "";
  const cacheKey = [stateKey, descKey].filter(Boolean).sort().join("__");

  if (cacheKey && sessionCache.has(cacheKey)) {
    const cached = sessionCache.get(cacheKey);
    return {
      ...cached,
      id: `sess_${Date.now()}` // Refresh dynamic session identifier
    };
  }

  const defaultMeta = STATE_MAPPINGS[targetState] || STATE_MAPPINGS['Neutral / Balanced'];

  // Check if Claude API key exists, otherwise switch to local high-fidelity generator directly
  if (!hasRelay()) {
    const fallbackSess = await generateRuleBasedSession(targetState, input.description);
    if (cacheKey) {
      sessionCache.set(cacheKey, fallbackSess);
    }
    return fallbackSess;
  }


  const userQuery = `
Based on the following query:
${contextPrompt}

Classify their sentiment into one of the known states. Determine the most constructive techniques of meditation to apply.
Generate an incredible, step-by-step meditation session that follows this structure.
If the description matches a state other than the explicit selection, you can adjust the detected state to whatever is most emotionally fitting (Anxious, Stressed, Low mood, Sad, Breath Meditation, etc.).

${input.explicitState || matchedKeyword ? `Technique default profile suggestion to incorporate:
Technique: ${defaultMeta.technique}
Pacing: ${JSON.stringify(defaultMeta.pacing)}` : `No default technique: classify from the description alone and pick the technique from the rule mappings for that state.`}
`;

  try {
    const data = await callClaude('start', userQuery);
    // Anything short of a full session from the relay: use the on-device session instead
    if (!Array.isArray(data.steps) || data.steps.length === 0) throw new Error("incomplete session");
    // Humming breath is not offered for now (owner, 26 Dec): an on-device session is used instead
    if (isHumming(data.techniqueName)) throw new Error("practice not offered");
    // Om chanting chosen from a check-in is the same practice as on the Practise page: short how-to, then the chant
    if (data.techniqueName === OM_NAME || (data.__voice as SessionVoice | undefined)?.steps.some(st => st.some(c => c.id === OM_CHANT_ID))) {
      const om: MeditationSession = { ...(await generateOmSession()), state: data.detectedState as EmotionalState, fixed: false,
        ...(data.supportLink === true ? { supportLink: true } : {}) };
      if (cacheKey) sessionCache.set(cacheKey, om);
      return om;
    }

    const finalResult: MeditationSession = {
      id: `sess_${Date.now()}`,
      state: data.detectedState as EmotionalState,
      techniqueName: data.techniqueName || defaultMeta.technique,
      stateReflection: data.stateReflection || "I hear you.",
      purpose: data.purpose || "This practice should help you slow down.",
      steps: data.steps,
      durationText: data.durationText || "Duration: 5 minutes",
      breathPacing: data.breathPacing || defaultMeta.pacing,
      exitInstructions: data.exitInstructions || "When you're ready, open your eyes.",
      // Voice only matches when the steps are Claude's own
      voice: data.__voice,
      ...(data.supportLink === true ? { supportLink: true } : {}),
      enhancements: data.enhancements
    };

    // Cache for identical future check-ins
    if (cacheKey) {
      sessionCache.set(cacheKey, finalResult);
    }

    return finalResult;
  } catch (err: any) {
    if (err instanceof CrisisSignal) throw err;
    // Log the error type only, never the check-in text
    console.error("Claude request failed; using an on-device session", err?.message);
    const fallbackSess = await generateRuleBasedSession(targetState, input.description);
    if (cacheKey) {
      sessionCache.set(cacheKey, fallbackSess);
    }
    return fallbackSess;
  }
}

export async function generateAdaptiveFeedback(
  currentSession: MeditationSession,
  feedbackType: FeedbackType,
  userText?: string
): Promise<MeditationSession> {
  // Graceful redirection helper if key is absent
  if (!hasRelay()) {
    return withOfflineVoice(offlineAdapt(currentSession, feedbackType, userText), adaptTarget(feedbackType, userText), ["r01"]);
  }


  const userQuery = `
Original Session Information:
- Current State: ${currentSession.state}
- Current Technique: ${currentSession.techniqueName}
- Current Steps: ${JSON.stringify(currentSession.steps)}
- Current Pacing: ${JSON.stringify(currentSession.breathPacing)}

User Feedback trigger: "${feedbackType}"
User Custom Input text (if any): "${userText || ''}"

Please adapt the meditation steps, stateReflection, purpose, techniqueName, and breathPacing to respond directly to this feedback.
Return a full, revised session object, adjusting steps so the user can continue the session safely and with perfect accommodation.
`;

  try {
    const data = await callClaude('adapt', userQuery);
    if (!Array.isArray(data.steps) || data.steps.length === 0) throw new Error("incomplete session");
    if (isHumming(data.techniqueName)) throw new Error("practice not offered");

    return {
      id: `sess_${Date.now()}`,
      state: currentSession.state,
      techniqueName: data.techniqueName || currentSession.techniqueName,
      stateReflection: data.stateReflection || "I hear you.",
      purpose: data.purpose || currentSession.purpose,
      steps: data.steps || currentSession.steps,
      durationText: "Duration: 5 minutes",
      breathPacing: data.breathPacing || currentSession.breathPacing,
      exitInstructions: data.exitInstructions || currentSession.exitInstructions,
      voice: data.steps ? data.__voice : undefined,
      enhancements: data.enhancements || currentSession.enhancements
    };
  } catch (err: any) {
    if (err instanceof CrisisSignal) throw err;
    console.error("Claude request failed; adapting on the device", err?.message);
    return withOfflineVoice(offlineAdapt(currentSession, feedbackType, userText), adaptTarget(feedbackType, userText), ["r01"]);
  }
}

// Om chanting chosen directly on the Practise page: built on the device, with the owner's own chant
export async function generateOmSession(): Promise<MeditationSession> {
  const session = omSession();
  const voice = await withOwnChant(await omVoice());
  return voice ? { ...session, voice } : session;
}

// Sleep wind-down chosen directly on the Practise page: ten minutes, built on the device
export async function generateSleepSession(): Promise<MeditationSession> {
  const voice = await sleepVoice();
  return voice ? { ...sleepSession(), voice } : sleepSession();
}

// On-device session made only from the approved library lines
async function generateRuleBasedSession(state: EmotionalState, description = ""): Promise<MeditationSession> {
  // Reached from a check-in, so the feeling found there is kept and the session can still be changed mid-way
  if (BEDTIME.test(description)) return { ...(await generateSleepSession()), state, fixed: false };
  return withOfflineVoice(offlineSession(state), state);
}

async function withOfflineVoice(session: MeditationSession, practice: EmotionalState, reflection?: string[]): Promise<MeditationSession> {
  const voice = await offlineVoice(practice, reflection);
  return voice ? { ...session, voice } : session;
}

// ---- Ask Drasta (relay /ask): short answers about PeMA and Drasta's articles only ----
export interface AskAnswer { answer: string; refused?: boolean; source?: { title: string; publication: string; url: string }; voiceId?: string }
const relayPath = (p: string) => new URL(p, SESSION_RELAY).toString();

// spoken: the person talked to Ask, so the answer comes back as natural speech; history: the last turns of that talk
export async function askDrasta(question: string, opts: { spoken?: boolean; history?: { q: string; a: string }[] } = {}): Promise<AskAnswer> {
  const body = opts.spoken ? { question, spoken: true, history: opts.history ?? [] } : { question };
  const res = await fetch(relayPath("/ask"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (res.status === 422) throw new CrisisSignal();
  if (!res.ok) throw new Error(`relay ${res.status}`);
  const d = await res.json();
  const src = d?.source;
  return {
    answer: String(d?.answer || ""),
    refused: !!d?.refused,
    source: src && typeof src.title === "string" ? { title: src.title, publication: String(src.publication), url: typeof src.url === "string" && src.url.startsWith("https://") ? src.url : "" } : undefined,
    voiceId: typeof d?.voiceId === "string" && /^[0-9a-f]{32}$/.test(d.voiceId) ? d.voiceId : undefined,
  };
}

// Records the answer in Drasta's voice only when asked (tap), then returns the clip id to play
export async function askVoice(id: string): Promise<string | null> {
  const res = await fetch(relayPath("/ask/voice"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
  if (!res.ok) return null;
  const d = await res.json();
  return typeof d?.id === "string" && /^[0-9a-f]{32}$/.test(d.id) ? d.id : null;
}
