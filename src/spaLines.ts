// The Mental SPA narration, one sentence per saved clip, in the same voice as every session.
// The words are the owner-approved guidance in src/content.ts, unchanged; the relay records them once.
import { MENTAL_SPA_STEPS } from "./content";

export const spaSentences = (guidance: string): string[] => guidance.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
export const SPA_LINES: string[][] = MENTAL_SPA_STEPS.map(s => spaSentences(s.guidance));
