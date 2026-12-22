// Silent timer (owner, 22 Dec 2026): a bell to begin, silence, and a bell to end. Optional, off unless chosen:
// a softer bell every few minutes, and a little time to settle before the first bell.
import { audioContext } from "./audioUnlock";

export const TIMER_NAME = "Silent timer";
export const TIMER_LENGTHS = [5, 10, 15, 20, 30, 45, 60];
export const BELL_EVERY = [0, 1, 2, 5, 10, 15]; // minutes; 0 is no bell along the way
export const SETTLE = [0, 10, 30, 60]; // seconds before the first bell; never counted as time sat
const KEY = "pema.timerMinutes";
const BELL_KEY = "pema.timerBell";
const SETTLE_KEY = "pema.timerSettle";

export function savedTimer(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    return TIMER_LENGTHS.includes(n) ? n : 10;
  } catch {
    return 10;
  }
}
export function saveTimer(minutes: number): void {
  try { localStorage.setItem(KEY, String(minutes)); } catch { /* private mode: kept for this visit only */ }
}

function savedChoice(key: string, choices: number[]): number {
  try {
    const n = Number(localStorage.getItem(key));
    return choices.includes(n) ? n : 0;
  } catch {
    return 0;
  }
}
export const savedBell = () => savedChoice(BELL_KEY, BELL_EVERY);
export const savedSettle = () => savedChoice(SETTLE_KEY, SETTLE);
export function saveBells(everyMinutes: number, settleSeconds: number): void {
  try { localStorage.setItem(BELL_KEY, String(everyMinutes)); localStorage.setItem(SETTLE_KEY, String(settleSeconds)); } catch { /* private mode: kept for this visit only */ }
}

/** Which bell, if any, is due as the time left goes from `before` to `now` (seconds). `total` is the sit itself, so
 * more than that left means still settling. A page that slept through several bells rings once, and the bells
 * along the way never land on the end, which has its own three. */
export function bellDue(before: number, now: number, total: number, every: number): "begin" | "along" | null {
  if (now <= 0) return null;
  if (before > total) return now <= total ? "begin" : null;
  if (!every) return null;
  return Math.floor((total - now) / every) > Math.floor((total - before) / every) ? "along" : null;
}

/** "9:05", or "1:00:00" for a full hour. */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const two = (n: number) => String(n).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}

// A singing bowl made on the device: a few pure tones that fade at their own speed. No recording, no download.
const PARTIALS = [[1, 0.5, 7], [2.71, 0.22, 4.5], [5.15, 0.08, 2.5]] as const; // ratio, level, seconds to fade
/** Rings the bell `strokes` times, four seconds apart. Returns a function that silences it. */
export function ringBell(strokes = 1, level = 0.5): () => void {
  const ctx = audioContext();
  if (!ctx) return () => {};
  const out = ctx.createGain();
  out.gain.value = level;
  out.connect(ctx.destination);
  const tones: OscillatorNode[] = [];
  for (let i = 0; i < strokes; i++) {
    const at = ctx.currentTime + 0.05 + i * 4;
    for (const [ratio, strength, fade] of PARTIALS) {
      const tone = ctx.createOscillator();
      const gain = ctx.createGain();
      tone.frequency.value = 261 * ratio;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(strength, at + 0.015); // a soft strike, with no click
      gain.gain.exponentialRampToValueAtTime(0.0001, at + fade);
      tone.connect(gain).connect(out);
      tone.start(at);
      tone.stop(at + fade + 0.1);
      tones.push(tone);
    }
  }
  return () => {
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    window.setTimeout(() => { tones.forEach(t => { try { t.stop(); } catch { /* already stopped */ } }); out.disconnect(); }, 800);
  };
}
