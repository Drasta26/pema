import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { OM_HOW_TO, OM_VIDEO } from '../content';
import { lineClipId } from '../voiceClips';
import { filmElement } from '../audioUnlock';
import { playLine, type PlayingLine } from '../voicePlayer';

interface OmPracticeProps {
  onEnd: (secondsSat: number) => void;
  onSupport: () => void;
  // The helplines are open over the practice: voice and video wait
  held?: boolean;
}

const GAP_MS = 1000;          // between two lines of the how-to
const SILENT_LINE_MS = 4500;  // how long a line stays when its recording cannot be fetched
const NUDGE_MS = 6000;        // if the film has still not started (a very slow connection, or a refusal), say what to do

// Om chanting (owner, 29 Dec 2026): how to sit and how to chant, in Drasta's voice, then his "OM chanting" film by itself.
// The film is PeMA's own file, not YouTube's player: phones refuse to start YouTube's sound without a tap on the player.
// The element was unlocked by the tap that opened the practice (audioUnlock), and the film loads during the how-to.
export default function OmPractice({ onEnd, onSupport, held = false }: OmPracticeProps) {
  const [step, setStep] = useState(0);          // the how-to line now said; OM_HOW_TO.length means the video
  const [started, setStarted] = useState(false);
  const [nudge, setNudge] = useState(false);
  const chanting = step >= OM_HOW_TO.length;
  const sat = useRef(0);
  const ended = useRef(false);
  const box = useRef<HTMLDivElement>(null);

  const end = () => { if (!ended.current) { ended.current = true; onEnd(sat.current); } };

  // Time actually spent, once the video plays or the how-to is being said
  useEffect(() => {
    if (held || (chanting && !started)) return;
    const t = window.setInterval(() => { sat.current++; }, 1000);
    return () => window.clearInterval(t);
  }, [held, chanting, started]);

  // One line at a time; its words are on the screen too, so it works without sound. Held, a line starts again afterwards
  useEffect(() => {
    if (chanting || held) return;
    let gone = false, timer = 0, line: PlayingLine | null = null;
    const next = (ms: number) => { if (!gone) timer = window.setTimeout(() => setStep(s => s + 1), ms); };
    lineClipId(OM_HOW_TO[step])
      .then(id => (gone ? null : playLine(id, () => next(GAP_MS))))
      .then(l => { if (gone) { l?.stop(); return; } line = l; if (!l || l.blocked) next(SILENT_LINE_MS); })
      .catch(() => next(SILENT_LINE_MS));
    return () => { gone = true; window.clearTimeout(timer); line?.stop(); };
  }, [step, chanting, held]);

  // Load the film while the how-to is said
  useEffect(() => {
    const film = filmElement();
    film.controls = true;
    film.src = OM_VIDEO.file;
    film.load();
    return () => { film.pause(); film.removeAttribute('src'); film.load(); film.remove(); };
  }, []);

  // Then show it and start it, with no tap needed
  useEffect(() => {
    if (!chanting) return;
    const film = filmElement();
    film.className = 'w-full h-full';
    film.setAttribute('aria-label', 'OM chanting by Drasta');
    box.current?.appendChild(film);
    const playing = () => { setStarted(true); setNudge(false); };
    film.addEventListener('playing', playing);
    film.addEventListener('ended', end);
    if (!held) film.play().catch(e => { if (e?.name === 'NotAllowedError') setNudge(true); });
    const t = window.setTimeout(() => setNudge(true), NUDGE_MS);
    return () => { film.removeEventListener('playing', playing); film.removeEventListener('ended', end); window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chanting]);

  // Waits while the helplines are open, and carries on afterwards
  useEffect(() => {
    if (!chanting) return;
    if (held) filmElement().pause(); else filmElement().play().catch(() => setNudge(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [held]);

  // The phone stays awake, as in the other practices
  useEffect(() => {
    let lock: { release(): Promise<void> } | null = null, gone = false;
    const hold = () => {
      if (document.visibilityState !== 'visible') return;
      (navigator as any).wakeLock?.request('screen').then((l: { release(): Promise<void> }) => { if (gone) l.release().catch(() => {}); else lock = l; }).catch(() => {});
    };
    hold();
    document.addEventListener('visibilitychange', hold);
    return () => { gone = true; lock?.release().catch(() => {}); document.removeEventListener('visibilitychange', hold); };
  }, []);

  return (
    <div className="h-full px-4 py-1 flex flex-col animate-fade-in">
      <div className="shrink-0 flex items-center justify-between">
        <button type="button" onClick={end} className="flex items-center gap-1 min-h-10 pr-3 text-[13px] text-stone-600 cursor-pointer"><ArrowLeft className="w-3.5 h-3.5" /> End</button>
        <button type="button" onClick={onSupport} className="min-h-10 pl-3 text-[13px] text-stone-600 underline underline-offset-2 cursor-pointer">Need to talk to someone?</button>
      </div>
      {!chanting ? (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-evenly text-center">
          <h1 className="font-display text-[22px] text-amber-950">Om chanting</h1>
          <span aria-hidden className="w-28 h-28 rounded-full mood-chip-on shadow-lg flex items-center justify-center text-white text-[56px] leading-none">ॐ</span>
          <p id="om-line" aria-live="polite" className="min-h-[4.2em] max-w-[19rem] font-display text-[23px] leading-snug text-amber-950">{OM_HOW_TO[step]}</p>
          <button type="button" onClick={() => setStep(OM_HOW_TO.length)} className="px-6 min-h-11 rounded-2xl border border-stone-300/70 bg-white/40 text-[15px] text-stone-700 cursor-pointer">Skip to the chanting</button>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-evenly text-center">
          <h1 className="font-display text-[22px] text-amber-950">Chant along with Drasta</h1>
          <div ref={box} className="rounded-2xl overflow-hidden aspect-video bg-black shadow-lg" />
          <p role="status" className="min-h-6 text-[16px] text-stone-800">{nudge && !started ? 'Tap play on the video to begin.' : 'Breathe in, and chant Om as you breathe out.'}</p>
          <p className="text-[13px] text-stone-600">You can also chant silently.</p>
          <button type="button" onClick={end} className="futuristic-btn w-full min-h-12 rounded-2xl font-display text-[17px] text-white cursor-pointer">Finish</button>
        </div>
      )}
    </div>
  );
}
