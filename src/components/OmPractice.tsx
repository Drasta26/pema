import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { OM_HOW_TO, OM_VIDEO } from '../content';
import { lineClipId } from '../voiceClips';
import { playLine, type PlayingLine } from '../voicePlayer';

interface OmPracticeProps {
  onEnd: (secondsSat: number) => void;
  onSupport: () => void;
  // The helplines are open over the practice: voice and video wait
  held?: boolean;
}

const YOUTUBE = 'https://www.youtube-nocookie.com';
const GAP_MS = 1000;          // between two lines of the how-to
const SILENT_LINE_MS = 4500;  // how long a line stays when its recording cannot be fetched
const NUDGE_MS = 4000;        // some phones will not start a video by themselves: say so after this long

// Om chanting (owner, 29 Dec 2026): how to sit and how to chant, in Drasta's voice, then his "OM chanting" video by itself.
export default function OmPractice({ onEnd, onSupport, held = false }: OmPracticeProps) {
  const [step, setStep] = useState(0);          // the how-to line now said; OM_HOW_TO.length means the video
  const [started, setStarted] = useState(false);
  const [nudge, setNudge] = useState(false);
  const chanting = step >= OM_HOW_TO.length;
  const sat = useRef(0);
  const ended = useRef(false);
  const frame = useRef<HTMLIFrameElement>(null);

  const end = () => { if (!ended.current) { ended.current = true; onEnd(sat.current); } };
  const tell = (msg: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(msg), YOUTUBE);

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

  // The player says when it starts and when it has finished (no YouTube script is loaded for this)
  useEffect(() => {
    if (!chanting) return;
    const hear = (e: MessageEvent) => {
      if (e.origin !== YOUTUBE || e.source !== frame.current?.contentWindow) return;
      let d: any;
      try { d = JSON.parse(e.data); } catch { return; }
      const state = d?.event === 'onStateChange' ? d.info : d?.info?.playerState;
      if (state === 1) { setStarted(true); setNudge(false); }
      if (state === 0) end();
    };
    window.addEventListener('message', hear);
    const t = window.setTimeout(() => setNudge(true), NUDGE_MS);
    return () => { window.removeEventListener('message', hear); window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chanting]);

  useEffect(() => {
    if (chanting && started) tell({ event: 'command', func: held ? 'pauseVideo' : 'playVideo', args: [] });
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
          <div className="rounded-2xl overflow-hidden aspect-video bg-black shadow-lg">
            {/* YouTube's no-cookie player; it loads only now */}
            <iframe
              ref={frame}
              className="w-full h-full"
              src={`${YOUTUBE}/embed/${OM_VIDEO.id}?rel=0&playsinline=1&autoplay=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
              title="OM chanting by Drasta"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              onLoad={() => tell({ event: 'listening', id: 'om', channel: 'widget' })}
            />
          </div>
          <p role="status" className="min-h-6 text-[16px] text-stone-800">{nudge && !started ? 'Tap play on the video to begin.' : 'Breathe in, and chant Om as you breathe out.'}</p>
          <p className="text-[13px] text-stone-600">You can also chant silently. The video plays from YouTube.</p>
          <button type="button" onClick={end} className="futuristic-btn w-full min-h-12 rounded-2xl font-display text-[17px] text-white cursor-pointer">Finish</button>
        </div>
      )}
    </div>
  );
}
