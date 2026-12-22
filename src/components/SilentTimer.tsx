import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Bell, Check, ChevronDown, Pause, Play } from 'lucide-react';
import { unlockAudio } from '../audioUnlock';
import { minutesPhrase, minutesSat, worthCounting } from '../sessionLength';
import { BELL_EVERY, bellDue, clock, ringBell, saveBells, savedBell, savedSettle, savedTimer, saveTimer, SETTLE, TIMER_LENGTHS } from '../timer';

interface SilentTimerProps {
  // Called once when a sit ends, by itself or early: seconds actually sat and the minutes chosen
  onSat: (secondsSat: number, planned: number) => void;
  onExit: () => void;
}

const DIM_AFTER_MS = 15000;
const RING = 2 * Math.PI * 54;
const SOFT = 0.28; // the bell along the way is quieter than the first and last
const settleLabel = (s: number) => (s === 0 ? 'No, start now' : s === 60 ? '1 minute' : `${s} seconds`);

// Choose a length, one bell, silence (with softer bells along the way if wanted), three bells. For people who already have a practice (owner, 22 Dec).
export default function SilentTimer({ onSat, onExit }: SilentTimerProps) {
  const [minutes, setMinutes] = useState(savedTimer);
  const [every, setEvery] = useState(savedBell);
  const [settle, setSettle] = useState(savedSettle);
  const [stage, setStage] = useState<'choose' | 'sitting' | 'done'>('choose');
  const [playing, setPlaying] = useState(false);
  const [left, setLeft] = useState(0); // the sit, plus any settling time still to go
  const [dimmed, setDimmed] = useState(false);
  const quiet = useRef<() => void>(() => {});
  const total = minutes * 60;
  // A bell every 10 minutes means nothing in a 5-minute sit: kept for next time, but not used or shown
  const along = every < minutes ? every : 0;
  const settling = left > total;

  // Counted against the clock, not in ticks, so a slowed or hidden page still ends on time
  useEffect(() => {
    if (stage !== 'sitting' || !playing) return;
    const endsAt = Date.now() + left * 1000;
    let before = left;
    const id = window.setInterval(() => {
      const now = Math.max(0, (endsAt - Date.now()) / 1000);
      setLeft(now);
      const bell = bellDue(before, now, total, along * 60);
      before = now;
      if (bell) { quiet.current(); quiet.current = bell === 'begin' ? ringBell(1) : ringBell(1, SOFT); }
      if (now === 0) finish(0);
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, playing]);

  // The phone must stay awake for the closing bell, so the screen goes dark instead; a touch brings it back
  useEffect(() => {
    if (stage !== 'sitting' || !playing) { setDimmed(false); return; }
    let lock: { release(): Promise<void> } | null = null;
    let gone = false;
    const take = () => {
      if (document.visibilityState !== 'visible') return;
      (navigator as any).wakeLock?.request('screen')
        .then((l: { release(): Promise<void> }) => { if (gone) l.release().catch(() => {}); else lock = l; })
        .catch(() => {});
    };
    take();
    let t = window.setTimeout(() => setDimmed(true), DIM_AFTER_MS);
    const wake = () => { setDimmed(false); window.clearTimeout(t); t = window.setTimeout(() => setDimmed(true), DIM_AFTER_MS); };
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    document.addEventListener('visibilitychange', take);
    return () => {
      gone = true;
      lock?.release().catch(() => {});
      window.clearTimeout(t);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
      document.removeEventListener('visibilitychange', take);
    };
  }, [stage, playing]);

  useEffect(() => () => quiet.current(), []);

  const begin = () => {
    unlockAudio();
    saveTimer(minutes);
    saveBells(every, settle);
    setLeft(total + settle);
    setStage('sitting');
    setPlaying(true);
    if (!settle) quiet.current = ringBell(1);
  };

  const finish = (secondsLeft: number) => {
    const sat = Math.max(0, total - secondsLeft);
    setPlaying(false);
    quiet.current();
    if (secondsLeft === 0) quiet.current = ringBell(3);
    onSat(sat, minutes);
    if (!worthCounting(sat)) { onExit(); return; }
    setLeft(secondsLeft);
    setStage('done');
  };

  if (stage === 'choose') {
    return (
      <div className="h-full px-4 py-2 flex flex-col animate-fade-in text-center">
        <button type="button" onClick={onExit} className="self-start flex items-center gap-1 min-h-10 pr-3 text-[13px] text-stone-600 cursor-pointer">
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>
        <div className="flex-1 min-h-0 flex flex-col justify-evenly gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-[26px] text-amber-950">Silent timer</h1>
            <p className="text-[15px] text-stone-600">{along ? `One bell to begin, a softer one every ${along === 1 ? 'minute' : `${along} minutes`}, three to end.` : 'One bell to begin, silence, then three bells to end.'}</p>
          </div>
          <div role="radiogroup" aria-label="Length in minutes" className="grid grid-cols-4 gap-2">
            {TIMER_LENGTHS.map(m => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={m === minutes}
                aria-label={`${m} minutes`}
                onClick={() => setMinutes(m)}
                className={`h-12 rounded-2xl text-[15px] border cursor-pointer ${m === minutes ? 'mood-chip-on border-transparent shadow-md text-white' : 'bg-white/70 border-orange-100 text-stone-800'}`}
              >
                {m} min
              </button>
            ))}
            <button type="button" onClick={() => { unlockAudio(); quiet.current(); quiet.current = ringBell(1); }} aria-label="Hear the bell" className="h-12 rounded-2xl text-[13px] border border-orange-200 text-orange-700 bg-white/40 flex items-center justify-center gap-1 cursor-pointer">
              <Bell className="w-4 h-4" /> Try
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-left">
            <Choice id="timer-settle" label="Time to settle first" value={settle} onChange={setSettle}>
              {SETTLE.map(s => <option key={s} value={s}>{settleLabel(s)}</option>)}
            </Choice>
            <Choice id="timer-bell" label="Bell along the way" value={along} onChange={setEvery}>
              {BELL_EVERY.filter(m => m < minutes).map(m => <option key={m} value={m}>{m === 0 ? 'None' : m === 1 ? 'Every minute' : `Every ${m} min`}</option>)}
            </Choice>
          </div>
          <button type="button" onClick={begin} className="futuristic-btn w-full h-12 rounded-2xl font-display text-[17px] text-white cursor-pointer">
            Begin {minutes} minutes
          </button>
          <p className="text-[13px] text-stone-600">Keep PeMA open so the last bell can ring. The screen goes dark by itself.</p>
        </div>
      </div>
    );
  }

  if (stage === 'done') {
    return (
      <div className="h-full px-5 py-2 flex flex-col justify-evenly items-center text-center animate-fade-in">
        <div className="w-16 h-16 rounded-full mood-chip-on flex items-center justify-center shadow-lg"><Check className="w-8 h-8 text-white" /></div>
        <div className="space-y-2">
          <h1 className="font-display text-[26px] text-amber-950">You sat for {minutesPhrase(minutesSat(total - left, minutes))}</h1>
          <p className="text-[16px] text-stone-700">Saved in your journey, on this device.</p>
        </div>
        <button type="button" onClick={onExit} className="futuristic-btn w-full h-12 rounded-2xl font-display text-[17px] text-white cursor-pointer">Back to home</button>
      </div>
    );
  }

  return (
    <div className="h-full px-4 py-4 flex flex-col items-center justify-evenly text-center animate-fade-in">
      <h1 className="font-display text-[22px] text-amber-950">{!playing ? 'Paused' : settling ? 'Settle in' : 'Just sit'}</h1>
      <div className="relative w-52 h-52 flex items-center justify-center">
        <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="6" />
          <circle cx="60" cy="60" r="54" fill="none" stroke="#ff6b4a" strokeWidth="6" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING * (1 - Math.min(1, left / total))} />
        </svg>
        <span role="timer" aria-label={settling ? 'Time to settle' : 'Time left'} className="font-display text-[38px] text-orange-700 tabular-nums">{clock(settling ? left - total : left)}</span>
      </div>
      <div className="flex gap-3">
        <button type="button" onClick={() => { unlockAudio(); setPlaying(p => !p); }} className="flex items-center gap-1.5 px-5 min-h-11 rounded-2xl border border-orange-300 bg-white/60 text-[15px] text-orange-700 cursor-pointer">
          {playing ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> Resume</>}
        </button>
        <button type="button" onClick={() => finish(left)} className="px-5 min-h-11 rounded-2xl border border-stone-300/70 bg-white/40 text-[15px] text-stone-700 cursor-pointer">End</button>
      </div>
      {/* Dark while sitting. The first touch only lifts it, so nothing is pressed by mistake */}
      <div aria-hidden="true" className={`fixed inset-0 z-50 bg-[#12061a] transition-opacity ${dimmed ? 'opacity-90 duration-[3000ms]' : 'opacity-0 duration-300 pointer-events-none'}`} />
    </div>
  );
}

function Choice({ id, label, value, onChange, children }: { id: string; label: string; value: number; onChange: (n: number) => void; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block mb-1 pl-1 text-[13px] text-stone-600">{label}</label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={e => onChange(Number(e.target.value))}
          className="w-full h-11 pl-3 pr-7 rounded-2xl appearance-none bg-white/80 border border-orange-100 text-[16px] max-[359px]:text-[15px] text-stone-900 cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-400"
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-orange-500" />
      </div>
    </div>
  );
}
