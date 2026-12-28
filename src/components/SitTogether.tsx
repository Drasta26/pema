import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, RefreshCw, Users } from 'lucide-react';
import { unlockAudio } from '../audioUnlock';
import { AFTER, AVATARS, BEFORE, messageText, nameOf, nextSit, OPENS_MIN, openingFor, phaseOf, sitEnd, testSit, VIDEOS, videoStart, WORDS, type Sit } from '../circle';
import { call, CIRCLE_TESTS, type Seen } from '../circleClient';
import { minutesPhrase, minutesSat, worthCounting } from '../sessionLength';
import { clock, ringBell } from '../timer';
import { playLine, type PlayingLine } from '../voicePlayer';
import { lineClipId } from '../voiceClips';

interface SitTogetherProps {
  // Called once when a sit ends, by itself or early: seconds actually sat and its length in minutes
  onSat: (secondsSat: number, planned: number) => void;
  onExit: () => void;
  onHelp: () => void;
}

const POLL_MS = 4000, QUIET_POLL_MS = 30000; // during the sit only the number of people changes
const SHOWN = 12;
const some = (n: number) => Math.floor(Math.random() * n);
const at = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const day = (ms: number, now: number) => (new Date(ms).toDateString() === new Date(now).toDateString() ? 'Today' : 'Tomorrow');

const Face = ({ avatar, size = 'w-12 h-12 text-[24px]', mine = false }: { avatar: number; size?: string; mine?: boolean }) => (
  <span aria-hidden className={`${size} shrink-0 rounded-full flex items-center justify-center bg-white/80 shadow-sm ${mine ? 'ring-2 ring-orange-500' : ''}`}>{(AVATARS[avatar] ?? AVATARS[0])[0]}</span>
);

// Sit together (owner, 28 Dec 2026): a waiting room with avatars and ready-made messages, Drasta's opening words, his
// 30-minute or 1-hour video at the same point for everyone, then a few minutes to share how it was. Nothing is typed.
export default function SitTogether({ onSat, onExit, onHelp }: SitTogetherProps) {
  const [me, setMe] = useState(() => ({ avatar: some(AVATARS.length), word: some(WORDS.length) }));
  const [sit, setSit] = useState<Sit | null>(null);
  const [now, setNow] = useState(Date.now);
  const [seen, setSeen] = useState<Seen | null>(null);
  const [alone, setAlone] = useState(false);  // the group could not be reached: the sit still runs by the clock
  const [note, setNote] = useState('');
  const [satFor, setSatFor] = useState<number | null>(null);
  const id = useRef<string | null>(null);
  const skew = useRef(0);        // the server's clock less this device's, so everyone starts together
  const began = useRef<number | null>(null);
  const counted = useRef(false);
  const saidAt = useRef(0);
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
      const r = await call('join', { sit: s.id, ...me });
      id.current = r.id!;
      take(r);
    } catch { setAlone(true); }
  };

  // Hears about the others: often while people talk, seldom during the sit
  useEffect(() => {
    if (!sit || phase === 'closed') return;
    const t = window.setInterval(async () => {
      try {
        if (!id.current) { const r = await call('join', { sit: sit.id, ...me }); id.current = r.id!; take(r); }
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

  // The opening: one bell, then the words in Drasta's voice once they are recorded (until then they are on screen)
  const opening = useRef<{ stop(): void } | null>(null);
  useEffect(() => {
    if (!sit || phase !== 'opening') return;
    const quiet = ringBell(1);
    let line: PlayingLine | null = null, gone = false;
    const t = window.setTimeout(() => {
      lineClipId(openingFor(sit)).then(c => (gone ? null : playLine(c, () => {}))).then(l => { if (gone) l?.stop(); else line = l; }).catch(() => {});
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

  const say = async (m: number) => {
    if (!sit || !id.current) return;
    if (Date.now() - saidAt.current < 3000) { setNote('One moment between messages.'); return; }
    saidAt.current = Date.now();
    setNote('');
    try { take(await call('say', { sit: sit.id, id: id.current, m })); } catch { setNote('That did not go through. Please try again.'); }
  };
  const exit = () => { count(now); onExit(); };

  const back = (
    <button type="button" onClick={exit} className="self-start shrink-0 flex items-center gap-1 min-h-10 pr-3 text-[13px] text-stone-600 cursor-pointer">
      <ArrowLeft className="w-3.5 h-3.5" /> {sit ? 'Leave' : 'Back'}
    </button>
  );

  if (!sit) {
    const sits = [nextSit(30, now), nextSit(60, now), ...(CIRCLE_TESTS ? [testSit(now)] : [])];
    return (
      <div className="h-full px-4 py-2 [@media(max-height:620px)]:py-0 flex flex-col animate-fade-in">
        {back}
        <div className="flex-1 min-h-0 flex flex-col justify-evenly gap-2">
          <div className="text-center">
            <h1 className="font-display text-[26px] [@media(max-height:620px)]:text-[22px] text-amber-950">Sit together</h1>
            <p className="text-[14px] text-stone-600 [@media(max-height:620px)]:hidden">Meditate with others, guided by Drasta. Greet each other first, share how it was after.</p>
          </div>
          <div className="glass-panel rounded-2xl px-3 py-2 flex items-center gap-3">
            <Face avatar={me.avatar} />
            <span className="flex-1 min-w-0"><span className="block text-[12px] text-stone-500">You appear as</span><span id="my-name" className="block font-display text-[18px] max-[340px]:text-[16px] leading-tight text-stone-900">{nameOf(me.word, me.avatar)}</span></span>
            <button type="button" onClick={() => setMe(m => ({ avatar: (m.avatar + 1 + some(AVATARS.length - 1)) % AVATARS.length, word: some(WORDS.length) }))} className="flex items-center gap-1 px-3 min-h-10 rounded-xl border border-orange-200 text-[13px] text-orange-700 bg-white/50 cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" /> Change
            </button>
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
          <p className="text-[12px] text-stone-600 text-center">Nobody can type or see who you are. Messages are chosen from a list and wiped when the group closes. The video plays from YouTube.</p>
        </div>
      </div>
    );
  }

  const people = seen?.people ?? [];
  const others = Math.max(0, people.length - 1);
  const withYou = alone && !seen ? 'You are sitting on your own just now' : others === 0 ? 'You are the first here' : `${people.length} of you here`;

  if (phase === 'opening') {
    return (
      <div className="h-full px-6 flex flex-col items-center justify-center gap-6 text-center animate-fade-in">
        <Face avatar={me.avatar} size="w-20 h-20 text-[40px]" mine />
        <p id="opening-words" className="font-display text-[26px] leading-snug text-amber-950">{openingFor(sit)}</p>
        <p className="text-[14px] text-stone-600">{others ? `${people.length} of you, together` : 'Settle in and close your eyes when you are ready'}</p>
      </div>
    );
  }

  if (phase === 'sit') {
    return (
      <div className="h-full px-3 py-2 flex flex-col justify-evenly gap-3 text-center animate-fade-in">
        <Video sit={sit} now={now} />
        <div>
          <span role="timer" aria-label="Time left" className="block font-display text-[34px] text-orange-700 tabular-nums">{clock((sitEnd(sit) - now) / 1000)}</span>
          <p className="text-[14px] text-stone-700">{people.length > 1 ? `${people.length} of you sitting together` : 'Sitting quietly'}</p>
          <p className="text-[12px] text-stone-500 mt-1">If the video has not started, tap play. Messages open again afterwards.</p>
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
          <p className="text-[16px] text-stone-700">The group has closed and its messages are wiped.</p>
        </div>
        <button type="button" onClick={onExit} className="futuristic-btn w-full h-12 rounded-2xl font-display text-[17px] text-white cursor-pointer">Back to home</button>
      </div>
    );
  }

  // Before (gather) and after (share): who is here, what was said, and the messages to choose from
  const before = phase === 'gather' || phase === 'early';
  const words = before ? BEFORE : AFTER;
  const said = (seen?.said ?? []).filter(s => (s.m >= 10) !== before);
  return (
    <div className="h-full px-4 py-1 flex flex-col gap-2 animate-fade-in">
      <div className="shrink-0 flex items-center justify-between">{back}
        <button type="button" onClick={onHelp} className="min-h-10 pl-3 text-[13px] text-stone-600 underline underline-offset-2 cursor-pointer">Need to talk to someone?</button>
      </div>
      <div className="shrink-0 text-center">
        <h1 className="font-display text-[22px] text-amber-950">{before ? <>Starting in <span role="timer" className="tabular-nums">{clock((sit.start - now) / 1000)}</span></> : satFor ? `You sat for ${minutesPhrase(satFor)}` : 'How was it?'}</h1>
        <p className="flex items-center justify-center gap-1 text-[13px] text-stone-600"><Users className="w-3.5 h-3.5" /> {withYou}</p>
      </div>
      <div className="shrink-0 flex flex-wrap justify-center gap-1.5" aria-label="People here">
        {(people.length ? people : [{ n: -1, ...me }]).slice(0, SHOWN).map(p => (
          <span key={p.n} title={nameOf(p.word, p.avatar)}><Face avatar={p.avatar} size="w-9 h-9 text-[18px]" mine={p.n === seen?.me || p.n === -1} /><span className="sr-only">{nameOf(p.word, p.avatar)}</span></span>
        ))}
        {people.length > SHOWN && <span className="w-9 h-9 rounded-full bg-white/60 flex items-center justify-center text-[12px] text-stone-700">+{people.length - SHOWN}</span>}
      </div>
      {/* Newest at the bottom; older messages slip out at the top, so nothing scrolls */}
      <div role="log" aria-live="polite" className="flex-1 min-h-0 overflow-hidden flex flex-col justify-end gap-1.5 px-1 py-0.5">
        {alone && <p className="text-center text-[13px] text-stone-600">Can't reach the group just now. You can still sit: it starts on time.</p>}
        {!said.length && !alone && <p className="my-auto text-center text-[14px] text-stone-500">{before ? 'Say hello while you wait' : 'Tap below to share how it was'}</p>}
        {said.slice(-12).map(s => {
          const mine = s.who === seen?.me;
          return (
            <div key={s.n} className={`shrink-0 flex items-center gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
              <Face avatar={s.avatar} size="w-7 h-7 text-[14px]" mine={mine} />
              <span className={`rounded-2xl px-3 py-1 text-[14px] ${mine ? 'mood-chip-on text-white' : 'bg-white/80 text-stone-900'}`}>{!mine && <span className="text-[11px] text-stone-500 mr-1.5">{nameOf(s.word, s.avatar)}</span>}{messageText(s.m)}</span>
            </div>
          );
        })}
      </div>
      <p role="status" className="shrink-0 h-4 text-center text-[12px] text-stone-600">{note}</p>
      <div className="shrink-0 grid grid-cols-2 gap-1.5 pb-1">
        {words.map((w, i) => (
          <button key={w} type="button" disabled={alone && !seen} onClick={() => say(before ? i : i + 10)} className="min-h-10 px-2 rounded-xl bg-white/70 border border-orange-100 text-[13px] text-stone-900 cursor-pointer disabled:opacity-50">{w}</button>
        ))}
      </div>
      {!before && <button type="button" onClick={exit} className="shrink-0 futuristic-btn w-full min-h-11 mb-1 rounded-2xl font-display text-[16px] text-white cursor-pointer">Finish</button>}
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
