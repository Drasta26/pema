// The Mental SPA narration, one sentence per saved clip, in the same voice as every session.
// The words are the owner-approved guidance in src/content.ts, unchanged; the relay records them once.
import { MENTAL_SPA_OPENING, MENTAL_SPA_STEPS } from "./content";

export const spaSentences = (guidance: string): string[] => guidance.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
export const SPA_OPENING_LINES: string[] = spaSentences(MENTAL_SPA_OPENING.guidance);
export const SPA_LINES: string[][] = MENTAL_SPA_STEPS.map(s => spaSentences(s.guidance));
// Already recorded lines that say the same thing, spoken while an opening line has no recording of its own yet
// (28 Dec: the ElevenLabs credits ran out after the first line; the relay records the rest once they renew)
export const SPA_OPENING_STAND_INS: (string | null)[] = [null, "Let your hands rest wherever they feel easy.", "Close your eyes, or rest your gaze softly on one spot."];
/** Everything the relay records for the Mental SPA, the opening first. */
export const SPA_RECORDINGS: string[] = [...SPA_OPENING_LINES, ...SPA_LINES.flat()];
