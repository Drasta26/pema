// Address of the PeMA relay, and Drasta's saved voice lines fetched from it.
// Kept apart from claudeService.ts so the session player can play clips without loading the AI code up front.
import { takeMark } from "./retakes";

export const SESSION_RELAY: string = import.meta.env?.VITE_SESSION_RELAY ?? "https://pema-relay.rentuk.workers.dev/";

// Drasta's own recordings (not the voice clone), shipped with the app and kept for offline use by sw.js.
// The Om chant is four chants from the owner's "OM chanting" video (owner's request, 20 Dec 2026).
export const OM_CHANT_ID = "00000000000000000000000000000001";
export const OM_CHANT_AFTER = "Now chant along with me.";   // library line u07: the chant plays straight after it
const OWN_RECORDINGS: Record<string, string> = { [OM_CHANT_ID]: "/audio/om-chant.mp3" };
/** True for the owner's real recordings, which must play exactly as recorded (no deepening). */
export const isOwnRecording = (id: string): boolean => id in OWN_RECORDINGS;

// Each clip is fetched once per visit and kept on the device for the rest of it
const clipBlobs = new Map<string, Promise<Blob | null>>();
export function clipBlob(id: string): Promise<Blob | null> {
  if (!clipBlobs.has(id)) {
    clipBlobs.set(id, fetch(OWN_RECORDINGS[id] ?? (/^circle-\d-\d\d$/.test(id) ? `/audio/${id}.mp3` : null) ?? `${SESSION_RELAY.replace(/\/$/, "")}/voice/${id}`)
      .then(r => (r.ok ? r.blob() : null))
      .catch(() => null));
  }
  return clipBlobs.get(id)!;
}

// The same clip as a local blob: address, which the security policy allows for audio
const clipUrls = new Map<string, Promise<string | null>>();
export function clipUrl(id: string): Promise<string | null> {
  if (!clipUrls.has(id)) clipUrls.set(id, clipBlob(id).then(b => (b ? URL.createObjectURL(b) : null)));
  return clipUrls.get(id)!;
}

// Drasta's voice clone and model, as set for the relay (relay/wrangler.toml). Public ids, not secrets.
// The relay names each recorded line by a hash of these and the words, so the app can find a line
// that has already been recorded without asking the AI. If a line was never recorded, it is skipped.
export const VOICE_ID = "DxSQekDdcCdMtjip36sF";
export const VOICE_MODEL = "eleven_multilingual_v2";
// The recording style (pace and steadiness): must match VOICE_STYLE in relay/worker.ts.
export const VOICE_STYLE = "calm4";

/** The saved-clip id for a library line: must match lineId() in relay/worker.ts. */
export async function lineClipId(text: string): Promise<string> {
  const words = text.toLowerCase().replace(/\s+/g, " ").trim();
  const key = `${VOICE_ID}|${VOICE_MODEL}|${VOICE_STYLE}|${words}${takeMark(words)}`;
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return [...new Uint8Array(hash)].slice(0, 16).map(b => b.toString(16).padStart(2, "0")).join("");
}
