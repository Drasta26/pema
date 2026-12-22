import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMeasured } from './Pages';
import type React from 'react';
import { Flame, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { summarise, milestone, streak } from '../progress';
import { moodLabel } from '../moods';
import { repeatOf, type Replay } from '../replay';

interface JourneyLog {
  id: string;
  date: string;
  technique: string;
  state?: string;
  endState?: string;
  notes: string;
  replay?: Replay;
}

// Gentle progress for returning users: what they have given themselves, what helps,
// and their last few sessions. No streaks to break, no guilt.
export default function Journey<L extends JourneyLog>({ history, onOpenData, onRepeat, shareSlot }: { history: L[]; onOpenData: () => void; onRepeat: (log: L) => void; shareSlot?: React.ReactNode }) {
  // A note opened to be read in full
  const [reading, setReading] = useState<L | null>(null);
  // As many recent sessions as the space holds, never one cut in half
  const recent = useRef<HTMLDivElement>(null);
  useMeasured(recent, () => {
    recent.current?.querySelectorAll<HTMLElement>('[data-recent]').forEach((card, i) => {
      card.style.visibility = i > 0 && card.offsetTop + card.offsetHeight > recent.current!.clientHeight ? 'hidden' : '';
    });
  });
  if (history.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-8 text-center gap-2 animate-fade-in">
        <h1 className="font-display text-[26px] text-amber-950">Your journey</h1>
        <p className="text-[15px] text-stone-600">After your first session, you'll see how you're looking after yourself here. It stays on this device.</p>
      </div>
    );
  }
  const s = summarise(history, new Date());
  const kind = milestone(s.total);
  const run = streak(history, new Date());

  return (
    <div className="h-full px-4 py-2 flex flex-col gap-3 animate-fade-in">
      <h1 className="font-display text-[26px] text-amber-950 text-center">Your journey</h1>

      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          [s.weekSessions, s.weekSessions === 1 ? 'session this week' : 'sessions this week'],
          [s.minutes, s.minutes === 1 ? 'mindful minute' : 'mindful minutes'],
          [s.days, s.days === 1 ? 'day you showed up' : 'days you showed up'],
        ].map(([n, label]) => (
          <div key={label as string} className="glass-panel rounded-2xl py-3 px-1">
            <span className="block font-display text-[26px] text-orange-600 leading-none">{n}</span>
            <span className="block mt-1 text-[12px] text-stone-600 leading-tight">{label}</span>
          </div>
        ))}
      </div>

      {(kind || s.checked > 0) && (
        <div className="glass-panel rounded-2xl px-4 py-3 space-y-1 [@media(max-height:600px)]:hidden">
          {kind && <p className={`text-[15px] text-stone-800 ${s.checked > 0 ? '[@media(max-height:700px)]:hidden' : ''}`}>{kind}</p>}
          {s.checked > 0 && (
            <p className="text-[13px] text-stone-600">
              You felt calmer, okay or happy after {s.settledAfter} of {s.checked} sessions
              {s.mostHelpful ? `. ${s.mostHelpful} seems to help you most.` : '.'}
            </p>
          )}
        </div>
      )}

      {/* On the shortest phones the summary above gives way, so the latest session, its note and "Do this again" always show */}
      <div ref={recent} className="relative flex-1 min-h-0 space-y-2 overflow-hidden">
        <p className="text-[13px] text-stone-500 [@media(max-height:600px)]:hidden">Recent</p>
        {history.slice(0, 3).map((log, i) => (
          <div key={log.id} data-recent={i} className="glass-panel rounded-2xl px-4 py-2.5">
            <div className="flex justify-between gap-2 text-[12px] text-stone-500">
              <span className="truncate">{log.technique}</span>
              <span className="shrink-0">{new Date(log.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
            {log.state && log.endState ? (
              <p className="text-[15px] text-stone-800">{moodLabel(log.state)} → <strong className="text-orange-700">{moodLabel(log.endState)}</strong></p>
            ) : (
              <p className="text-[15px] text-stone-800">{log.state ? moodLabel(log.state) : log.endState ? <>Felt <strong className="text-orange-700">{moodLabel(log.endState)}</strong> after</> : 'Practice complete'}</p>
            )}
            {/* Repeats the same practice (owner, 22 Dec); not shown for older entries that did not keep it */}
            {repeatOf(log) && (
              <button type="button" onClick={() => onRepeat(log)} aria-label={`Do this again: ${log.technique}`} className="shrink-0 flex items-center gap-1.5 min-h-10 -my-1.5 -mr-1.5 px-3 rounded-xl text-[13px] text-orange-700 cursor-pointer hover:bg-orange-50">
                <RotateCcw className="w-3.5 h-3.5" /> Do this again
              </button>
            )}
            </div>
            {log.notes && (
              <button type="button" onClick={() => setReading(log)} aria-label={`Read your note: ${log.notes}`} className="block w-full min-h-7 text-left text-[13px] italic text-stone-600 truncate cursor-pointer">“{log.notes}”</button>
            )}
          </div>
        ))}
      </div>

      {reading && createPortal(
        <div role="dialog" aria-modal="true" aria-label="Your note" onClick={e => { if (e.target === e.currentTarget) setReading(null); }} className="fixed inset-0 z-40 flex items-center justify-center px-5 bg-stone-900/30 animate-fade-in">
          <div className="w-full max-w-sm max-h-[70vh] flex flex-col rounded-3xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[18px] text-amber-950">Your note</h2>
              <button type="button" autoFocus onClick={() => setReading(null)} aria-label="Close note" className="w-10 h-10 -mr-2 grid place-items-center text-stone-500 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="min-h-0 overflow-y-auto text-[15px] text-stone-800 whitespace-pre-wrap break-words">{reading.notes}</p>
          </div>
        </div>,
        document.body,
      )}

      {/* A small streak under Recent (owner, 20 Dec). Shown only while it is running: never a "you missed a day". */}
      {run > 0 && (
        <p className="self-center flex items-center gap-1.5 rounded-full bg-white/70 border border-orange-100 px-3 py-1 text-[13px] text-stone-700">
          <Flame className="w-4 h-4 text-orange-500" aria-hidden="true" /> {run === 1 ? '1 day in a row' : `${run} days in a row`}
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        {shareSlot}
        <button type="button" onClick={onOpenData} className="ml-auto flex items-center gap-1 whitespace-nowrap text-[13px] text-orange-700 cursor-pointer py-2">
          <ShieldCheck className="w-4 h-4" /> Export or delete
        </button>
      </div>
    </div>
  );
}
