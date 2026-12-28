import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { clipBlob, lineClipId } from '../voiceClips';
import { playLine, type PlayingLine } from '../voicePlayer';

interface QuickResetProps {
  onExit: () => void;
  onComplete: () => void;
}

const INTRO = 6;   // "Sit comfortably. We will do counted breathing."
const INHALE = 4;
const EXHALE = 6;
const TOTAL = 60;  // six slow breaths
const DONE = 4;    // "Well done" stays on screen while the closing words are said

type Cue = 'sit' | 'plan' | 'in' | 'out' | 'inShort' | 'outShort' | 'two' | 'three' | 'four' | 'five' | 'six' | 'end';
// When each count is spoken after the start of a breath in or out (ms). "Breathe in" stands for one.
const COUNT_FROM_MS = 1350;
const COUNT_EVERY_MS = 900;
// "In" and "Out" are one short word, so the counts follow at an even second
const SHORT_COUNT_FROM_MS = 1000;
const SHORT_COUNT_EVERY_MS = 950;
// Where the word "out" starts in the "Breathe out." recording, just inside the gap before it (measured 28 Dec)
const OUT_FROM_S = 0.55;
const IN_COUNTS: Cue[] = ['two', 'three', 'four'];
const OUT_COUNTS: Cue[] = ['two', 'three', 'four', 'five', 'six'];

/** Breaths 2, 4 and 6 use the short words. */
const isShortBreath = (elapsed: number) => Math.floor(elapsed / (INHALE + EXHALE)) % 2 === 1;

// One-tap, no-typing reset: six breaths with a longer out-breath. Runs fully on the device with no AI call.
// Drasta's voice opens with "Sit comfortably. We will do counted breathing.", then counts every breath in and
// out, so nobody has to watch the screen (owner, 20 Dec). Breaths 1, 3 and 5 say "Breathe in" and "Breathe out";
// breaths 2, 4 and 6 just "In" and "Out" (owner, 28 Dec). If the clips cannot be fetched, it carries on silently.
export default function QuickReset({ onExit, onComplete }: QuickResetProps) {
  const [elapsed, setElapsed] = useState(-INTRO);

  useEffect(() => {
    if (elapsed >= TOTAL + DONE) {
      onComplete();
      return;
    }
    const timer = setTimeout(() => setElapsed(e => e + 1), 1000);
    return () => clearTimeout(timer);
  }, [elapsed]);

  // --- Voice guide ---
  const speaking = useRef<PlayingLine | null>(null);
  const alive = useRef(true);
  const timers = useRef<number[]>([]);
  const ids = useRef<Promise<Record<Cue, string>> | null>(null);
  const cueIds = () => {
    if (!ids.current) {
      ids.current = import('../library').then(async ({ RESET_LINES }) => {
        const entries = await Promise.all((Object.keys(RESET_LINES) as Cue[]).map(async k => [k, await lineClipId(RESET_LINES[k])] as const));
        entries.forEach(([, id]) => { clipBlob(id); });   // fetch ahead, so each cue starts on time
        return Object.fromEntries(entries) as Record<Cue, string>;
      });
    }
    return ids.current;
  };
  const say = (cue: Cue) => {
    cueIds()
      .then(async map => {
        if (!alive.current && cue !== 'end') return null;
        if (cue === 'outShort') return playLine(map.out, () => {}, { from: OUT_FROM_S });
        const line = await playLine(map[cue], () => {});
        // If the short word cannot be fetched, the longer one is said, so no breath goes by without its cue
        return line || cue !== 'inShort' || !alive.current ? line : playLine(map.in, () => {});
      })
      .then(line => { if (!line) return; if (!alive.current && cue !== 'end') { line.stop(); return; } speaking.current = line; })
      .catch(() => {});
  };
  const later = (ms: number, cue: Cue) => { timers.current.push(window.setTimeout(() => { if (alive.current) say(cue); }, ms)); };
  const clearTimers = () => { timers.current.forEach(t => clearTimeout(t)); timers.current = []; };
  useEffect(() => { alive.current = true; cueIds().catch(() => {}); return () => { alive.current = false; clearTimers(); }; }, []);
  useEffect(() => {
    if (elapsed === TOTAL) { say('end'); return; }
    if (elapsed > TOTAL) return;
    if (elapsed === -INTRO) { say('sit'); later(2300, 'plan'); return; }
    if (elapsed < 0) return;
    const at = elapsed % (INHALE + EXHALE);
    const short = isShortBreath(elapsed);
    const counts = (all: Cue[]) => all.forEach((c, i) => later(short ? SHORT_COUNT_FROM_MS + i * SHORT_COUNT_EVERY_MS : COUNT_FROM_MS + i * COUNT_EVERY_MS, c));
    if (at === 0) { say(short ? 'inShort' : 'in'); counts(IN_COUNTS); }
    else if (at === INHALE) { say(short ? 'outShort' : 'out'); counts(OUT_COUNTS); }
  }, [elapsed]);
  // Back during "Well done" still counts the practice: all six breaths were done.
  const leave = () => { alive.current = false; clearTimers(); speaking.current?.stop(); if (elapsed >= TOTAL) onComplete(); else onExit(); };

  const settling = elapsed < 0;
  const done = elapsed >= TOTAL;
  const t = Math.min(TOTAL, Math.max(0, elapsed));
  const inCycle = t % (INHALE + EXHALE);
  const isInhale = !settling && !done && inCycle < INHALE;
  // The screen counts up with the voice ("Breathe in" stands for one), never down.
  const count = isInhale ? inCycle + 1 : inCycle - INHALE + 1;
  const breath = Math.floor(t / (INHALE + EXHALE)) + 1;

  return (
    <div className="h-full px-4 py-4 flex flex-col animate-slide-in text-center">
      <button
        type="button"
        onClick={leave}
        className="self-start flex items-center gap-1 py-2 -my-2 pr-3 text-xs text-stone-500 cursor-pointer hover:text-stone-800"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </button>

      {/* Centred in the space that is left, so the page does not sit at the top with nothing below */}
      <div className="flex-1 min-h-0 flex flex-col justify-center gap-7 pb-6">
      <div className="space-y-1">
        <h2 className="font-display text-2xl text-stone-900">60-second reset</h2>
        <p className="text-xs text-stone-500">{settling ? 'Counted breathing' : done ? 'Six breaths done' : `Breath ${Math.min(breath, 6)} of 6`}</p>
      </div>

      {/* The circle breathes; the words sit on top at a fixed size, so they stay readable when it shrinks. */}
      <div className="relative flex items-center justify-center h-56">
        <div
          className="rounded-full shadow-xl"
          style={{
            width: 200,
            height: 200,
            background: 'radial-gradient(circle at 35% 30%, #fff 0%, #ffcd66 22%, #ff6b4a 60%, #e8458b 100%)',
            transform: `scale(${isInhale ? 1 : 0.6})`,
            transition: settling ? 'none' : `transform ${isInhale ? INHALE : EXHALE}s ease-in-out`,
          }}
        />
        <span id="reset-words" className="absolute w-24 h-24 rounded-full bg-white/90 flex flex-col items-center justify-center">
          {settling ? (
            <span className="text-[13px] text-stone-700 leading-tight px-1">Sit comfortably</span>
          ) : done ? (
            <span className="font-display text-lg text-orange-600 leading-tight">Well done</span>
          ) : (
            <>
              <span className="font-display text-xl text-orange-600">{count}</span>
              <span className="text-[13px] text-stone-700">{isInhale ? 'Breathe in' : 'Breathe out'}</span>
            </>
          )}
        </span>
      </div>

      <div className="mx-auto w-48 h-1.5 rounded-full bg-orange-100 overflow-hidden">
        <div className="h-full bg-orange-500 transition-all duration-1000" style={{ width: `${(t / TOTAL) * 100}%` }} />
      </div>
      </div>
    </div>
  );
}
