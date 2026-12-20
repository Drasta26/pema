// How long a personalised session lasts: 5, 10 or 20 minutes (owner, 20 Dec 2026). The choice is remembered on
// the device as pema.sessionMinutes, so it is one tap only when someone wants to change it.
import type { SessionMinutes } from "./offlineSessions";

export const LENGTHS: SessionMinutes[] = [5, 10, 20];
const KEY = "pema.sessionMinutes";

export function savedMinutes(): SessionMinutes {
  try {
    const n = Number(localStorage.getItem(KEY));
    return n === 10 || n === 20 ? n : 5;
  } catch {
    return 5;
  }
}

export function saveMinutes(minutes: SessionMinutes): void {
  try { localStorage.setItem(KEY, String(minutes)); } catch { /* private mode: the choice lasts for this visit only */ }
}

/** Minutes a session lasts, read from its "Duration: N minutes" text (5 if unreadable). */
export function minutesOf(durationText: string | undefined): number {
  const n = parseInt((durationText || "").match(/\d+/)?.[0] ?? "", 10);
  return n > 0 && n <= 60 ? n : 5;
}

const WORDS: Record<number, string> = { 5: "five", 10: "ten", 20: "twenty" };
/** "five", "ten", "twenty"; other lengths as digits. */
export const minutesWord = (n: number): string => WORDS[n] ?? String(n);
