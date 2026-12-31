import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Pause, Play, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { MENTAL_SPA_OPENING, MENTAL_SPA_STEPS } from '../content';
import { LINES, RESET_LINES } from '../library';
import { ringBell } from '../timer';
import { SPA_LINES, SPA_OPENING_LINES, SPA_OPENING_STAND_INS } from '../spaLines';
import { clipBlob, lineClipId } from '../voiceClips';
import { SPA_LEVEL, playLine, type PlayingLine } from '../voicePlayer';

// The narration in the current session voice: one saved clip per sentence, fetched from the relay.
// Resolves to null when any clip is missing (offline, or not recorded yet): the older bundled recording plays instead.
let spaClips: Promise<string[][] | null> | null = null;
const loadSpaClips = () => (spaClips ??= (async () => {
  const ids = await Promise.all(SPA_LINES.map(step => Promise.all(step.map(lineClipId))));
  const blobs = await Promise.all(ids.flat().map(clipBlob));
  if (blobs.every(Boolean)) return ids;
  spaClips = null;   // try again next visit
  return null;
})().catch(() => { spaClips = null; return null; }));
// The opening's own clips, kept apart: if they are missing, its words are still on screen and the steps still speak
const openingClips = () => Promise.all(SPA_OPENING_LINES.map(async (text, i) => {
  const id = await lineClipId(text);
  const standIn = SPA_OPENING_STAND_INS[i];
  return standIn && !(await clipBlob(id)) ? lineClipId(standIn) : id;
})).catch(() => [] as string[]);
// Settling in first (index 0), then the five steps
const PARTS: { title: string; guidance: string; seconds: number; audio?: string }[] = [MENTAL_SPA_OPENING, ...MENTAL_SPA_STEPS];
const SENTENCE_GAP_MS = 1400;
// The ending (owner, 30 Dec 2026): the silent timer's bell, so people know it is over, then a gentle way back.
// Every line is an approved library line already recorded in the session voice. Of the first only "Well done." is
// said (owner, 31 Dec 2026).
export const CLOSING_LINES: string[] = [RESET_LINES.end, LINES.c01.t, LINES.g07.t, LINES.h04.t, LINES.c04.t];
const BELL_MS = 5000;           // the bell is heard on its own before the words
const CLOSING_GAP_MS = 2200;    // between the closing lines
const REST_MS = 8000;           // quiet after the last line, then the app returns by itself
const UNHEARD_MS = 4000;        // the time a line is given when it cannot be played
const SILENT_MS = 25000;        // voice off: the bell, then time to read the words
const LONGEST_END_MS = 60000;   // returns by then whatever happens to the sound

interface MentalSpaProps {
  onExit: () => void;
  // secondsSat: time actually spent in the practice, so a quick tap-through is not counted as five minutes
  onComplete: (secondsSat: number) => void;
}

// द्रष्टा (Drasta)'s signature five-step practice, one minute per step, after a short settling in.
export default function MentalSpa({ onExit, onComplete }: MentalSpaProps) {
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(PARTS[0].seconds);
  const [isPlaying, setIsPlaying] = useState(true);
  // Voice guidance on by default; the choice is remembered on this device
  const [voiceOn, setVoiceOn] = useState(() => {
    try { return localStorage.getItem('pema.spaVoice') !== 'off'; } catch { return true; }
  });
  const [needsTap, setNeedsTap] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lineRef = useRef<PlayingLine | null>(null);
  const turn = useRef(0);
  const playingRef = useRef(true);
  playingRef.current = isPlaying;
  const stopLines = () => { turn.current++; lineRef.current?.stop(); lineRef.current = null; };
  const step = PARTS[index];
  const opening = index === 0;
  const isLast = index === PARTS.length - 1;

  // Seconds actually spent (paused time is not counted)
  const sat = useRef(0);
  const [done, setDone] = useState(false);

  const goNext = () => {
    if (isLast) {
      setDone(true);
      return;
    }
    setIndex(index + 1);
    setRemaining(PARTS[index + 1].seconds);
  };

  useEffect(() => {
    if (!isPlaying || done) return;
    if (remaining <= 0) {
      goNext();
      return;
    }
    const timer = setTimeout(() => { sat.current++; setRemaining(r => r - 1); }, 1000);
    return () => clearTimeout(timer);
  }, [isPlaying, remaining, done]);

  // The ending: the bell, the closing words one at a time, a short rest, then back by itself
  useEffect(() => {
    if (!done) return;
    audioRef.current?.pause();
    stopLines();
    const mine = turn.current;
    const silenceBell = ringBell(1);
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(fn, ms)); };
    let left = false;
    const leave = () => { if (left) return; left = true; onComplete(sat.current); };
    const say = async (n: number) => {
      if (mine !== turn.current) return;
      if (n >= CLOSING_LINES.length) { later(leave, REST_MS); return; }
      const line = await lineClipId(CLOSING_LINES[n])
        .then(id => playLine(id, () => later(() => say(n + 1), CLOSING_GAP_MS), { level: SPA_LEVEL, firstSentence: n === 0 }))
        .catch(() => null);
      if (mine !== turn.current) { line?.stop(); return; }
      lineRef.current = line;
      if (!line) later(() => say(n + 1), UNHEARD_MS);
    };
    if (voiceOn) later(() => say(0), BELL_MS);
    later(leave, voiceOn ? LONGEST_END_MS : SILENT_MS);
    return () => { timers.forEach(t => window.clearTimeout(t)); silenceBell(); stopLines(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  // Plays each step's narration from the start when the step begins
  useEffect(() => {
    const audio = (audioRef.current ??= new Audio());
    audio.pause();
    stopLines();
    if (!voiceOn || done) return;
    const mine = turn.current;
    const steps = loadSpaClips();   // fetched during the opening too, so step 1 starts on time
    (opening ? openingClips() : steps.then(ids => ids && ids[index - 1])).then(lines => {
      if (mine !== turn.current) return;
      if (!lines) {
        if (!step.audio) return;
        audio.src = step.audio;
        audio.currentTime = 0;
        // Some phones only allow sound after a tap; offer one if the browser blocks it
        audio.play().then(() => setNeedsTap(false)).catch(() => setNeedsTap(true));
        return;
      }
      const say = async (n: number) => {
        if (mine !== turn.current || n >= lines.length) return;
        const line = await playLine(lines[n], () => setTimeout(() => say(n + 1), SENTENCE_GAP_MS), { level: SPA_LEVEL });
        if (mine !== turn.current) { line?.stop(); return; }
        lineRef.current = line;
        if (!line) { say(n + 1); return; }
        setNeedsTap(line.blocked);
        if (!playingRef.current) line.pause();
      };
      say(0);
    });
  }, [index, voiceOn]);

  // Pause and resume the voice with the practice; stop it when leaving
  useEffect(() => {
    const audio = audioRef.current;
    if (!voiceOn) return;
    const line = lineRef.current;
    if (line && !line.ended) { if (isPlaying) line.resume().catch(() => {}); else line.pause(); return; }
    if (!audio || !audio.src) return;
    if (isPlaying) audio.play().catch(() => {});
    else audio.pause();
  }, [isPlaying]);
  useEffect(() => () => { audioRef.current?.pause(); stopLines(); }, []);

  const toggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    try { localStorage.setItem('pema.spaVoice', next ? 'on' : 'off'); } catch { /* storage unavailable */ }
    if (!next) { audioRef.current?.pause(); stopLines(); }
  };

  const playVoice = () => {
    const line = lineRef.current;
    if (line) { line.resume().then(() => setNeedsTap(false)).catch(() => {}); return; }
    const audio = audioRef.current;
    if (!audio) return;
    audio.play().then(() => setNeedsTap(false)).catch(() => {});
  };

  const progress = 1 - remaining / step.seconds;

  if (done) {
    return (
      <div className="w-full h-full px-5 flex flex-col items-center justify-center gap-5 text-center animate-fade-in" aria-live="polite">
        <div className="w-16 h-16 rounded-full mood-chip-on flex items-center justify-center shadow-lg">
          <Check className="w-8 h-8 text-white" />
        </div>
        <h1 className="font-display text-[26px] text-amber-950">Well done</h1>
        <p className="text-[16px] text-stone-700">You have finished the Mental SPA.</p>
        <p className="text-[15px] leading-relaxed text-stone-600">{CLOSING_LINES.slice(1).join(' ')}</p>
        <button type="button" onClick={() => onComplete(sat.current)} className="px-5 min-h-11 rounded-2xl border border-orange-200 bg-white/80 text-[14px] text-orange-700 cursor-pointer">
          Back to home
        </button>
      </div>
    );
  }

  return (
    <div className="h-full px-4 py-4 [@media(max-height:620px)]:py-2 flex flex-col animate-slide-in">
      <button
        type="button"
        onClick={onExit}
        className="self-start flex items-center gap-1 py-2 -my-2 pr-3 text-xs text-stone-500 cursor-pointer hover:text-stone-800"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </button>

      {/* Centred in the space that is left; the guidance keeps room for four lines, so nothing jumps between steps */}
      <div className="flex-1 min-h-0 flex flex-col justify-center gap-5 [@media(max-height:780px)]:gap-4 [@media(max-height:620px)]:gap-2.5">
      <div className="text-center space-y-1">
        <span className="block text-xs text-blue-600">The Mental SPA</span>
        <span className="block text-xs text-stone-500">{opening ? 'Before we begin' : `Step ${index} of ${MENTAL_SPA_STEPS.length}`}</span>
      </div>

      <div className="flex justify-center gap-1.5">
        {MENTAL_SPA_STEPS.map((s, i) => (
          <span
            key={s.title}
            className={`h-1.5 rounded-full transition-all duration-500 ${i < index - 1 ? 'w-5 bg-orange-400' : i === index - 1 ? 'w-8 bg-orange-500' : 'w-5 bg-orange-100'}`}
          />
        ))}
      </div>

      <div key={index} className="glass-panel rounded-3xl p-6 text-center space-y-4 [@media(max-height:780px)]:p-4 [@media(max-height:780px)]:space-y-3 [@media(max-height:620px)]:p-3 [@media(max-height:620px)]:space-y-2 animate-fade-in">
        <div
          className="mx-auto w-28 h-28 [@media(max-height:620px)]:w-20 [@media(max-height:620px)]:h-20 rounded-full flex items-center justify-center"
          style={{ background: `conic-gradient(#ff6b4a ${progress * 360}deg, #ffe1d6 0deg)` }}
        >
          <div className="w-24 h-24 [@media(max-height:620px)]:w-16 [@media(max-height:620px)]:h-16 rounded-full bg-white flex flex-col items-center justify-center">
            <span className="font-display text-2xl text-orange-600">{remaining}s</span>
          </div>
        </div>
        <h2 className="font-display text-2xl [@media(max-height:620px)]:text-xl text-stone-900">{step.title}</h2>
        <p className="min-h-[4lh] text-sm text-stone-700 leading-relaxed [@media(max-height:620px)]:leading-snug">{step.guidance}</p>
        {voiceOn && needsTap && (
          <button type="button" onClick={playVoice} className="mx-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-xs text-orange-700 cursor-pointer">
            <Volume2 className="w-3.5 h-3.5" /> Tap to hear द्रष्टा (Drasta)
          </button>
        )}
      </div>

      <div className="flex justify-center gap-3 max-[359px]:gap-2 whitespace-nowrap">
        <button
          type="button"
          onClick={toggleVoice}
          aria-label={voiceOn ? 'Turn voice guidance off' : 'Turn voice guidance on'}
          className="flex items-center gap-1.5 px-3 min-h-10 rounded-full border border-orange-200 bg-white/80 text-sm text-orange-600 cursor-pointer hover:bg-white"
        >
          {voiceOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          {voiceOn ? 'Voice' : 'Muted'}
        </button>
        <button
          type="button"
          onClick={() => setIsPlaying(!isPlaying)}
          className="flex items-center gap-1.5 px-4 max-[359px]:px-3 min-h-10 rounded-full border border-orange-200 bg-white/80 text-sm text-orange-600 cursor-pointer hover:bg-white"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {isPlaying ? 'Pause' : 'Resume'}
        </button>
        <button
          type="button"
          onClick={goNext}
          className="futuristic-btn flex items-center gap-1.5 px-4 max-[359px]:px-3 min-h-10 rounded-full text-sm text-white cursor-pointer"
        >
          {isLast ? 'Finish' : opening ? 'Begin' : 'Next step'} <SkipForward className="w-4 h-4" />
        </button>
      </div>
      </div>
    </div>
  );
}
