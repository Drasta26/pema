import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Users } from 'lucide-react';
import { unlockAudio } from '../audioUnlock';
import { CIRCLE_NAME, nextSit, OPENS_MIN, openingClip, openingFor, phaseOf, REACTIONS, sitEnd, testSit, VIDEOS, videoStart, type Sit } from '../circle';
import { call, CIRCLE_TESTS, type Seen } from '../circleClient';
import { minutesPhrase, minutesSat, worthCounting } from '../sessionLength';
import { clock, ringBell } from '../timer';
import { playLine, type PlayingLine } from '../voicePlayer';

interface SitTogetherProps {
  // Called once when a sit ends, by itself or early: seconds actually sat and its length in minutes
  onSat: (secondsSat: number, planned: number) => void;
  onExit: () => void;
  onHelp: () => void;
}

const POLL_MS = 4000, QUIET_POLL_MS = 30000; // during the sit only the number of people changes
const at = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const day = (ms: number, now: number) => (new Date(ms).toDateString() === new Date(now).toDateString() ? 'Today' : new Date(ms).toLocaleDateString('en-GB', { weekday: 'long' }));

// Sit together (owner, 28-29 Dec 2026): people gather at a set time, hear Drasta's opening words, sit with his video at the
// same point for everyone, then choose an emoji about it. They see totals only: nobody is shown to, or can address, another.
export default function SitTogether({ onSat, onExit, onHelp }: SitTogetherProps) {
  const [sit, setSit] = useState<Sit | null>(null);
  const [now, setNow] = useState(Date.now);
  const [seen, setSeen] = useState<Seen | null>(null);
  const [alone, setAlone] = useState(false);  // the group could not be reached: the sit still runs by the clock
  const [mine, setMine] = useState<number | null>(null); // the emoji chosen
  const [missed, setMissed] = useState(false);
  const [satFor, setSatFor] = useState<number | null>(null);
  const id = useRef<string | null>(null);
  const skew = useRef(0);        // the server's clock less this device's, so everyone starts together
  const began = useRef<number | null>(null);
  const counted = useRef(false);
  const phase = sit ? phaseOf(sit, now) : 'early';

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now() + skew.current), 500);
    return () => window.clearInterval(t);
  }, []);

  const take = (s: Seen) => { skew.current = s.now - Date.now(); setSeen(s); setAlone(false); };

  const join = async (s: Sit) => {
    unlockAudio();
    setSit(s);
    try {
      const r = await call('join', { sit: s.id });
      id.current = r.id!;
      take(r);
    } catch { setAlone(true); }
  };

  // Hears about the others: often while people gather, seldom during the sit
  useEffect(() => {
    if (!sit || phase === 'closed') return;
    const t = window.setInterval(async () => {
      try {
        if (!id.current) { const r = await call('join', { sit: sit.id }); id.current = r.id!; take(r); }
        else take(await call('here', { sit: sit.id, id: id.current }));
      } catch { setAlone(true); }
    }, phase === 'sit' ? QUIET_POLL_MS : POLL_MS);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sit, phase]);

  const leaveGroup = () => { if (sit && id.current) call('leave', { sit: sit.id, id: id.current }, true).catch(() => {}); id.current = null; };
  const leaving = useRef(leaveGroup);
  leaving.current = leaveGroup;
  useEffect(() => {
    const go = () => leaving.current();
    window.addEventListener('pagehide', go);
    return () => { window.removeEventListener('pagehide', go); go(); };
  }, []);

  // The opening: one bell, then the words in Drasta's voice, also shown on screen
  const opening = useRef<{ stop(): void } | null>(null);
  useEffect(() => {
    if (!sit || phase !== 'opening') return;
    const quiet = ringBell(1);
    let line: PlayingLine | null = null, gone = false;
    const t = window.setTimeout(() => {
      playLine(openingClip(sit), () => {}).then(l => { if (gone) l?.stop(); else line = l; }).catch(() => {});
    }, 3500);
    opening.current = { stop: () => { gone = true; window.clearTimeout(t); quiet(); line?.stop(); } };
    return () => opening.current?.stop();
  }, [sit, phase]);

  // The phone stays awake through the sit, as in the other practices
  useEffect(() => {
    if (!sit || phase === 'share' || phase === 'closed') return;
    let lock: { release(): Promise<void> } | null = null, gone = false;
    const hold = () => {
      if (document.visibilityState !== 'visible') return;
      (navigator as any).wakeLock?.request('screen').then((l: { release(): Promise<void> }) => { if (gone) l.release().catch(() => {}); else lock = l; }).catch(() => {});
    };
    hold();
    document.addEventListener('visibilitychange', hold);
    return () => { gone = true; lock?.release().catch(() => {}); document.removeEventListener('visibilitychange', hold); };
  }, [sit, phase === 'share' || phase === 'closed']);

  // Time sat is counted from when this person's video began, once
  const count = (end: number): number => {
    if (!sit || began.current === null || counted.current) return 0;
    counted.current = true;
    const secs = Math.max(0, (Math.min(end, sitEnd(sit)) - began.current) / 1000);
    onSat(secs, sit.minutes);
    if (worthCounting(secs)) setSatFor(minutesSat(secs, sit.minutes));
    return secs;
  };
  useEffect(() => {
    if (!sit) return;
    if (phase === 'sit' && began.current === null) began.current = Math.max(now, videoStart(sit));
    if (phase === 'share') { count(now); ringBell(3); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sit, phase]);

  const feel = async (r: number) => {
    if (!sit || !id.current) return;
    const before = mine;
    setMine(r);
    setMissed(false);
    try { take(await call('feel', { sit: sit.id, id: id.current, r })); } catch { setMine(before); setMissed(true); }
  };
  const exit = () => { count(now); onExit(); };

  const back = (
    <button type="button" onClick={exit} className="self-start shrink-0 flex items-center gap-1 min-h-10 pr-3 text-[13px] text-stone-600 cursor-pointer">
      <ArrowLeft className="w-3.5 h-3.5" /> {sit ? 'Leave' : 'Back'}
    </button>
  );

  if (!sit) {
    const sits = [...[nextSit(30, now), nextSit(60, now)].sort((a, b) => a.start - b.start), ...(CIRCLE_TESTS ? [testSit(now)] : [])];
    return (
      <div className="h-full px-4 py-2 [@media(max-height:620px)]:py-0 flex flex-col animate-fade-in">
        {back}
        <div className="flex-1 min-h-0 flex flex-col justify-evenly gap-2">
          <div className="text-center">
            <h1 className="font-display text-[26px] [@media(max-height:620px)]:text-[22px] text-amber-950">{CIRCLE_NAME}</h1>
            <p className="text-[14px] text-stone-600 [@media(max-height:620px)]:hidden">Meditate at the same time as others, guided by Drasta.</p>
          </div>
          <div className="space-y-2">
            {sits.map(s => {
              const p = phaseOf(s, now), test = !VIDEOS[s.minutes], open = p !== 'early' || test;
              return (
                <div key={s.minutes} className="glass-panel rounded-2xl px-3 py-2 flex items-center gap-3">
                  <span className="flex-1 min-w-0">
                    <span className="block font-display text-[17px] text-stone-900">{test ? 'Test sit, 2 minutes' : s.minutes === 60 ? '1 hour' : '30 minutes'}</span>
                    <span className="block text-[13px] text-stone-600">{p === 'early' || p === 'gather' ? `${day(s.start, now)} at ${at(s.start)}` : `Started at ${at(s.start)}, join quietly`}</span>
                  </span>
                  {open
                    ? <button type="button" onClick={() => join(s)} className="futuristic-btn px-5 min-h-11 rounded-2xl font-display text-[15px] text-white cursor-pointer">Join</button>
                    : <span className="text-[13px] text-stone-500 text-right">Doors open<br />{at(s.start - OPENS_MIN * 60_000)}</span>}
                </div>
              );
            })}
          </div>
          <p className="text-[12px] text-stone-600 text-center">Others only see how many are sitting. Nobody sees who you are, and the count is wiped when the sit closes. The video plays from YouTube.</p>
        </div>
      </div>
    );
  }

  const here = seen?.here ?? 0;
  const together = here > 1 ? `${here} sitting together` : alone && !seen ? 'Sitting on your own just now' : 'You are the first here';

  if (phase === 'opening') {
    return (
      <div className="h-full px-6 flex flex-col items-center justify-center gap-6 text-center animate-fade-in">
        <span aria-hidden className="w-20 h-20 rounded-full bg-white/80 shadow-sm flex items-center justify-center text-[40px]">🪷</span>
        <p id="opening-words" className="font-display text-[26px] leading-snug text-amber-950">{openingFor(sit)}</p>
        <p className="text-[14px] text-stone-600">{here > 1 ? together : 'Settle in and close your eyes when you are ready'}</p>
      </div>
    );
  }

  if (phase === 'sit') {
    return (
      <div className="h-full px-3 py-2 flex flex-col justify-evenly gap-3 text-center animate-fade-in">
        <Video sit={sit} now={now} />
        <div>
          <span role="timer" aria-label="Time left" className="block font-display text-[34px] text-orange-700 tabular-nums">{clock((sitEnd(sit) - now) / 1000)}</span>
          <p className="text-[14px] text-stone-700">{here > 1 ? together : 'Sitting quietly'}</p>
          <p className="text-[12px] text-stone-500 mt-1">If the video has not started, tap play.</p>
        </div>
        <button type="button" onClick={exit} className="mx-auto px-6 min-h-11 rounded-2xl border border-stone-300/70 bg-white/40 text-[15px] text-stone-700 cursor-pointer">Leave quietly</button>
      </div>
    );
  }

  if (phase === 'closed') {
    return (
      <div className="h-full px-5 py-2 flex flex-col justify-evenly items-center text-center animate-fade-in">
        <div className="w-16 h-16 rounded-full mood-chip-on flex items-center justify-center shadow-lg"><Check className="w-8 h-8 text-white" /></div>
        <div className="space-y-2">
          <h1 className="font-display text-[26px] text-amber-950">Thank you for sitting together</h1>
          <p className="text-[16px] text-stone-700">This sit has closed and its count is wiped.</p>
        </div>
        <button type="button" onClick={onExit} className="futuristic-btn w-full h-12 rounded-2xl font-display text-[17px] text-white cursor-pointer">Back to home</button>
      </div>
    );
  }

  const help = <button type="button" onClick={onHelp} className="min-h-10 pl-3 text-[13px] text-stone-600 underline underline-offset-2 cursor-pointer">Need to talk to someone?</button>;
  if (phase !== 'share') {
    return (
      <div className="h-full px-4 py-1 flex flex-col animate-fade-in">
        <div className="shrink-0 flex items-center justify-between">{back}{help}</div>
        <div className="flex-1 min-h-0 flex flex-col items-center justify-evenly text-center">
          <div>
            <p className="text-[15px] text-stone-700">Starting in</p>
            <span role="timer" className="block font-display text-[56px] leading-tight text-orange-700 tabular-nums">{clock((sit.start - now) / 1000)}</span>
          </div>
          <div className="glass-panel rounded-3xl px-8 py-5">
            <Users className="w-6 h-6 mx-auto text-orange-600" />
            <p id="here" aria-live="polite" className="mt-1 font-display text-[22px] text-amber-950">{together}</p>
          </div>
          <p className="text-[15px] text-stone-700">{alone ? "Can't reach the group just now. You can still sit: it starts on time." : 'Sit comfortably. It begins by itself, with a bell.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full px-4 py-1 flex flex-col animate-fade-in">
      <div className="shrink-0 flex items-center justify-between">{back}{help}</div>
      <div className="flex-1 min-h-0 flex flex-col justify-evenly text-center">
        <div>
          <h1 className="font-display text-[26px] text-amber-950">{satFor ? `You sat for ${minutesPhrase(satFor)}` : 'The sit has ended'}</h1>
          <p className="text-[15px] text-stone-700">{seen ? 'How was the meditation?' : 'Well done.'}</p>
        </div>
        {seen && (
          <div className="grid grid-cols-5 gap-1.5">
            {REACTIONS.map(([emoji, label], i) => (
              <button key={label} type="button" aria-pressed={mine === i} aria-label={`${label}, ${seen.felt[i] ?? 0}`} onClick={() => feel(i)}
                className={`min-w-0 min-h-24 rounded-2xl border flex flex-col items-center justify-center cursor-pointer ${mine === i ? 'border-orange-500 bg-white shadow-md' : 'border-orange-100 bg-white/60'}`}>
                <span aria-hidden className="text-[28px] leading-tight">{emoji}</span>
                <span className="text-[11px] text-stone-600">{label}</span>
                <span className="font-display text-[18px] text-orange-700 tabular-nums">{seen.felt[i] || '\u00a0'}</span>
              </button>
            ))}
          </div>
        )}
        <p role="status" className="min-h-5 text-[13px] text-stone-600">{missed ? 'That did not go through. Please try again.' : mine !== null ? 'Thank you. Only the totals are shown.' : ''}</p>
      </div>
      <button type="button" onClick={exit} className="shrink-0 futuristic-btn w-full min-h-12 mb-1 rounded-2xl font-display text-[17px] text-white cursor-pointer">Finish</button>
    </div>
  );
}

// YouTube's no-cookie player, started at the point the group has reached
function Video({ sit, now }: { sit: Sit; now: number }) {
  const [src] = useState(() => {
    const into = Math.max(0, Math.round((now - videoStart(sit)) / 1000));
    return `https://www.youtube-nocookie.com/embed/${VIDEOS[sit.minutes] ?? VIDEOS[30]}?rel=0&playsinline=1&autoplay=1&start=${into}`;
  });
  return (
    <div className="rounded-2xl overflow-hidden aspect-video bg-black shadow-lg">
      <iframe className="w-full h-full" src={src} title="Guided meditation by Drasta" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
    </div>
  );
}
