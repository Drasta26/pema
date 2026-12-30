import React, { useState, useEffect, useRef } from 'react';
import { MeditationSession, FeedbackType, BreathPacing, VoiceClip } from '../types';
import { clipUrl, lineClipId, OM_CHANT_ID } from '../voiceClips';
import { unlockAudio } from '../audioUnlock';
import { countsBreaths } from '../breathCount';
import { ringBell } from '../timer';
import { playLine as startLine, type PlayingLine } from '../voicePlayer';
import { Play, Pause, Volume2, VolumeX, ChevronLeft, ChevronRight, HelpCircle, Activity, Smile, MessageCircle } from 'lucide-react';
import { MeditationAudioEngine } from './AudioHelper';

interface SessionPlayerProps {
  session: MeditationSession;
  // secondsLeft: time still on the clock, so the changed practice can be made to fit it
  onAdaptiveFeedback: (feedbackType: FeedbackType, userText: string | undefined, secondsLeft: () => number) => void;
  isLoadingFeedback: boolean;
  // secondsSat: time actually spent in the session (paused time is not counted)
  onExitSession: (secondsSat: number) => void;
  // Opens the support screen; shown as a small link above the meditation when the session is for low mood
  onSupport?: () => void;
  // True while the helplines are open over the session: it waits, and carries on from the same moment afterwards
  held?: boolean;
}

// Silences between spoken lines are this much longer than the library's written pauses
// The Om session: instruction, about three and a half minutes of chanting, then some quiet to sit with it
const CHANT_SESSION_SECONDS = 320;
// Seconds the last step of an Om session lasts before the closing words (most of it is silence after the chant)
const CHANT_QUIET_STEP = 55;
// A sleep wind-down dims the screen after this long without a touch
const SLEEP_DIM_AFTER_MS = 15000;
const PAUSE_STRETCH = 1.6;
// Seconds of quiet between one reminder and the next within a long step
const REMINDER_GAP = 40;

// The next reminder in turn, passing over any line that the step before, this one or the next one says itself
// (in a 20-minute session the same sentence could come round twice within two minutes, 22 Dec test)
function nextReminder(reminders: VoiceClip[], steps: VoiceClip[][], at: number, turn: { current: number }): VoiceClip {
  const near = new Set([steps[at - 1], steps[at], steps[at + 1]].flatMap(s => (s ?? []).map(c => c.id)));
  for (let i = 0; i < reminders.length; i++) {
    const r = reminders[turn.current++ % reminders.length];
    if (!near.has(r.id)) return r;
  }
  return reminders[turn.current++ % reminders.length];
}

export default function SessionPlayer({
  session,
  onAdaptiveFeedback,
  isLoadingFeedback,
  onExitSession: exitWith,
  onSupport,
  held = false
}: SessionPlayerProps) {
  const [chosenStep, setCurrentStepIndex] = useState(0);
  // A change late in a 10- or 20-minute session can bring fewer steps than the one now showing, and this
  // render still runs with the old number: never read past the end (it left a blank screen, 22 Dec test)
  const currentStepIndex = Math.min(chosenStep, session.steps.length - 1);
  const [sessionTimeRemaining, setSessionTimeRemaining] = useState(300);
  const [pace, setPace] = useState<{ seconds: number; steps: number } | null>(null);
  // An adapted session keeps its id but has new steps: start again at step 1
  const [shownSession, setShownSession] = useState(session);
  if (shownSession !== session) {
    setShownSession(session);
    // The person has already settled in and heard "stop at any time": the new practice starts at its second step
    const first = session.steps.length > 2 ? 1 : 0;
    setCurrentStepIndex(first);
    // The clock carries on: the time left is shared between the steps still to come
    setPace({ seconds: sessionTimeRemaining, steps: Math.max(1, session.steps.length - first) });
  }
  const [wantsPlay, setIsPlaying] = useState(true);
  const isPlaying = wantsPlay && !held;
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [customFeedbackText, setCustomFeedbackText] = useState('');
  const [showFeedbackInput, setShowFeedbackInput] = useState(false);

  // High-resolution animation tracker progress (0 to 1) within the current phase
  const [fineProgress, setFineProgress] = useState(0);

  // Breathing loop state
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold1' | 'exhale' | 'hold2'>('inhale');
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [totalPhaseSeconds, setTotalPhaseSeconds] = useState(0);
  // True while the circle is following a spoken "breathe in" or "breathe out", rather than its own count
  const [voiceLed, setVoiceLed] = useState(false);

  // Overall session duration
  const initialDurationRef = useRef(300);
  const timeLeftRef = useRef(300);
  timeLeftRef.current = sessionTimeRemaining;
  const onExitSession = () => exitWith(Math.max(0, initialDurationRef.current - timeLeftRef.current));

  // Sleep wind-down: the screen goes dark after a few seconds without a touch, and any touch brings it back
  const sleepSession = /sleep wind-down/i.test(session.techniqueName);
  const [dimmed, setDimmed] = useState(false);
  useEffect(() => {
    if (!sleepSession) { setDimmed(false); return; }
    let t = window.setTimeout(() => setDimmed(true), SLEEP_DIM_AFTER_MS);
    const wake = () => { setDimmed(false); window.clearTimeout(t); t = window.setTimeout(() => setDimmed(true), SLEEP_DIM_AFTER_MS); };
    window.addEventListener('pointerdown', wake);
    return () => { window.clearTimeout(t); window.removeEventListener('pointerdown', wake); };
  }, [sleepSession]);

  // Initialize and synchronise overall session timer
  useEffect(() => {
    const text = session.durationText || '';
    const match = text.match(/\d+/);
    let duration = 300;
    if (match) {
      const mins = parseInt(match[0], 10);
      if (mins > 0 && mins <= 60) {
        duration = mins * 60;
      }
    }
    // An Om session with Drasta's own chant: a short instruction, then about three and a half minutes of chanting
    if (session.voice?.steps.some(st => st.some(c => c.id === OM_CHANT_ID))) duration = CHANT_SESSION_SECONDS;
    initialDurationRef.current = duration;
    setSessionTimeRemaining(duration);
  }, [session.id]);

  // Keep the screen awake while a session plays, so the phone does not lock and cut the voice off in a
  // 10- or 20-minute session. Released when the session is paused, over or left; ignored where unsupported.
  useEffect(() => {
    if (!isPlaying) return;
    let lock: { release(): Promise<void> } | null = null;
    let gone = false;
    const take = () => {
      (navigator as any).wakeLock?.request('screen')
        .then((l: { release(): Promise<void> }) => { if (gone) l.release().catch(() => {}); else lock = l; })
        .catch(() => {});
    };
    // The phone drops the lock when the page is hidden: take it again on return
    const onShow = () => { if (document.visibilityState === 'visible') take(); };
    take();
    document.addEventListener('visibilitychange', onShow);
    return () => { gone = true; document.removeEventListener('visibilitychange', onShow); lock?.release().catch(() => {}); };
  }, [isPlaying]);

  // Handle ticking the overall countdown
  useEffect(() => {
    if (!isPlaying || sessionTimeRemaining <= 0) return;

    const intervalId = setInterval(() => {
      setSessionTimeRemaining((prev) => {
        if (prev <= 1) {
          setIsPlaying(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [isPlaying, sessionTimeRemaining]);

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Local instance of audio engine maintained via useRef to prevent multiple overlapping contexts
  const audioEngineRef = useRef<MeditationAudioEngine | null>(null);

  // Initialize Audio engine on mount/cleanup
  useEffect(() => {
    audioEngineRef.current = new MeditationAudioEngine();
    return () => {
      audioEngineRef.current?.stop();
    };
  }, []);

  // Clean up any existing speaking synthesis upon unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Sync Audio context state with playing & phase status
  useEffect(() => {
    if (audioEnabled && isPlaying) {
      if (audioEngineRef.current) {
        audioEngineRef.current.start();
        // Set initial state
        audioEngineRef.current.setBreathingVolume(
          breathPhase === 'hold1' || breathPhase === 'hold2' ? 'hold' : breathPhase === 'inhale' ? 'inhale' : 'exhale'
        );
      }
    } else {
      audioEngineRef.current?.stop();
    }
  }, [audioEnabled, isPlaying]);

  // Handle phase specific volume/synthesier swells
  useEffect(() => {
    if (audioEnabled && isPlaying && audioEngineRef.current) {
      const phaseKey = breathPhase === 'hold1' || breathPhase === 'hold2' ? 'hold' : breathPhase === 'inhale' ? 'inhale' : 'exhale';
      audioEngineRef.current.setBreathingVolume(phaseKey);
    }
  }, [breathPhase, audioEnabled, isPlaying]);

  // Breathing pacer controller
  const pacing: BreathPacing = session.breathPacing;
  
  // Set up phase timer loops
  useEffect(() => {
    if (!isPlaying) return;

    // Set first phase
    if (secondsRemaining <= 0) {
      let nextPhase: typeof breathPhase = 'inhale';
      let nextDuration = pacing.inhale;

      if (breathPhase === 'inhale') {
        if (pacing.hold1 > 0) {
          nextPhase = 'hold1';
          nextDuration = pacing.hold1;
        } else {
          nextPhase = 'exhale';
          nextDuration = pacing.exhale;
        }
      } else if (breathPhase === 'hold1') {
        nextPhase = 'exhale';
        nextDuration = pacing.exhale;
      } else if (breathPhase === 'exhale') {
        if (pacing.hold2 > 0) {
          nextPhase = 'hold2';
          nextDuration = pacing.hold2;
        } else {
          nextPhase = 'inhale';
          nextDuration = pacing.inhale;
        }
      } else if (breathPhase === 'hold2') {
        nextPhase = 'inhale';
        nextDuration = pacing.inhale;
      }

      setBreathPhase(nextPhase);
      setSecondsRemaining(nextDuration);
      setTotalPhaseSeconds(nextDuration);
      setVoiceLed(false);
    }

    const intervalId = setInterval(() => {
      setSecondsRemaining((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(intervalId);
  }, [isPlaying, breathPhase, secondsRemaining, pacing]);

  // Set up continuous high-resolution animation progress (0 to 1) within the current phase
  useEffect(() => {
    if (!isPlaying) {
      const elapsed = totalPhaseSeconds - secondsRemaining;
      const staticProgress = totalPhaseSeconds > 0 ? elapsed / totalPhaseSeconds : 0;
      setFineProgress(staticProgress);
      return;
    }

    let animFrame: number;
    let lastTime = performance.now();
    const currentElapsedSeconds = totalPhaseSeconds - secondsRemaining;
    let elapsedMs = currentElapsedSeconds * 1000;

    const tick = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;

      elapsedMs += delta;

      const durationMs = totalPhaseSeconds * 1000;
      const computedProgress = durationMs > 0 ? Math.min(0.999, elapsedMs / durationMs) : 0;
      setFineProgress(computedProgress);

      animFrame = requestAnimationFrame(tick);
    };

    animFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrame);
  }, [isPlaying, breathPhase, secondsRemaining, totalPhaseSeconds]);

  // Compute scale for breathing circle
  const getCircleScale = () => {
    if (!isPlaying) {
      const elapsed = totalPhaseSeconds - secondsRemaining;
      const progress = totalPhaseSeconds > 0 ? elapsed / totalPhaseSeconds : 0;
      if (breathPhase === 'inhale') return 1.0 + progress * 0.6;
      if (breathPhase === 'hold1') return 1.6;
      if (breathPhase === 'exhale') return 1.6 - progress * 0.6;
      if (breathPhase === 'hold2') return 1.0;
      return 1.15;
    }
    
    if (breathPhase === 'inhale') {
      return 1.0 + fineProgress * 0.6; 
    } else if (breathPhase === 'hold1') {
      return 1.6; 
    } else if (breathPhase === 'exhale') {
      return 1.6 - fineProgress * 0.6; 
    } else if (breathPhase === 'hold2') {
      return 1.0; 
    }
    return 1.15;
  };

  const getPhaseText = () => {
    if (!isPlaying) return 'Paused';
    if (breathPhase === 'inhale') return 'Breathe in';
    if (breathPhase === 'hold1') return 'Hold your breath';
    if (breathPhase === 'exhale') return 'Breathe out slowly';
    if (breathPhase === 'hold2') return 'Rest and hold';
    return '';
  };

  // Drasta's voice: the opening, then each step, then the closing near the end of the session.
  // Each part is a list of saved lines played in order, with silence between them. All lines play through
  // ONE shared audio element that was unlocked by the user's tap (see audioUnlock.ts); a new element for each
  // line is what phones blocked, so only the first sentence was heard.
  const voice = session.voice;
  const voiceRef = useRef<PlayingLine | null>(null);
  const gapTimer = useRef<number | null>(null);
  const runId = useRef(0);
  const stepRef = useRef(currentStepIndex);
  stepRef.current = currentStepIndex;
  const [voiceBlocked, setVoiceBlocked] = useState(false);
  // The session has ended on the clock: the closing words may still finish
  const finished = sessionTimeRemaining <= 0;
  const voiceLive = audioEnabled && !held && (isPlaying || finished);
  const liveRef = useRef(voiceLive);
  liveRef.current = voiceLive;
  const pendingLine = useRef<(() => void) | null>(null);
  // Which step's spoken lines have finished (-1: none yet). Without a voice every step counts as done.
  const [voiceDoneStep, setVoiceDoneStep] = useState(-1);
  const stepVoiceDone = !voice || voiceDoneStep === currentStepIndex;
  const exitPlayed = useRef(false);

  const [exitDone, setExitDone] = useState(false);
  const stopVoice = () => {
    runId.current++;
    pendingLine.current = null;
    if (gapTimer.current) window.clearTimeout(gapTimer.current);
    gapTimer.current = null;
    if (voiceRef.current) {
      voiceRef.current.stop();
      voiceRef.current = null;
    }
  };

  const playPart = (clips: VoiceClip[] | undefined, part: 'intro' | 'step' | 'exit' | 'reminder') => {
    stopVoice();
    const run = runId.current;
    if (part === 'intro') setVoiceDoneStep(-1);
    const after = () => {
      if (run !== runId.current) return;
      if (part === 'intro') playPart(voice?.steps[stepRef.current], 'step');
      else if (part === 'step') setVoiceDoneStep(stepRef.current);
      else if (part === 'exit') setExitDone(true);
    };
    const playLine = async (i: number) => {
      if (run !== runId.current) return;
      // Paused during a silence: wait, and carry on from here on resume
      if (!liveRef.current) { pendingLine.current = () => playLine(i); return; }
      if (!clips || i >= clips.length) return after();
      // Short lines, long pauses: the way Drasta guides in person (owner, 20 Dec)
      const next = () => { gapTimer.current = window.setTimeout(() => playLine(i + 1), clips[i].pause * 1000 * PAUSE_STRETCH); };
      if (!clips[i].id) return next();
      // Plays by itself: the Begin tap already woke the sound. Only if the device still refuses does the
      // "Hear Drasta" button appear; tapping it carries on from this line.
      const line = await startLine(clips[i].id as string, next);
      if (run !== runId.current) { line?.stop(); return; }
      if (!line) return next();
      voiceRef.current = line;
      setVoiceBlocked(line.blocked);
      if (!liveRef.current) line.pause();
      // The circle ran on its own clock, so it could say "Breathe out" while Drasta said "breathe in" (22 Dec test).
      // On a spoken breath cue it now joins the voice, and stays with it until the next cue
      const cue = part === 'step' ? cues.current[clips[i].id as string] : undefined;
      if (cue && !line.blocked) {
        const nextCue = cues.current[clips[i + 1]?.id ?? ''];
        const secs = Math.ceil(line.seconds + (nextCue ? clips[i].pause * PAUSE_STRETCH + 1 : session.breathPacing[cue]));
        setBreathPhase(cue);
        setTotalPhaseSeconds(secs);
        setSecondsRemaining(secs);
        setVoiceLed(true);
      }
    };
    playLine(0);
  };

  // A breath cue belongs to its step: moving on must not leave the circle saying "Breathe in" over a body scan
  useEffect(() => setVoiceLed(false), [currentStepIndex, session]);

  // A new or adapted session (a new session object) starts with the opening; moving step plays that step
  const lastSession = useRef<MeditationSession | null>(null);
  useEffect(() => {
    if (!voice) { stopVoice(); lastSession.current = session; return; }
    if (lastSession.current !== session) {
      lastSession.current = session;
      exitPlayed.current = false;
      playPart(voice.intro, 'intro');
    } else {
      playPart(voice.steps[currentStepIndex], 'step');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, currentStepIndex]);

  useEffect(() => stopVoice, []);

  // Steps move on by themselves: each step gets an equal share of the session, and never ends mid-sentence
  // Seconds spent on the current step, tied to that step so a new step always starts from 0
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const [elapsed, setElapsed] = useState({ step: -1, of: session, secs: 0 });
  useEffect(() => {
    if (!isPlaying || finished) return;
    const id = window.setInterval(() => setElapsed(e =>
      e.step === stepRef.current && e.of === sessionRef.current
        ? { ...e, secs: e.secs + 1 }
        : { step: stepRef.current, of: sessionRef.current, secs: 1 }), 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, finished]);
  const stepElapsed = elapsed.step === currentStepIndex && elapsed.of === session ? elapsed.secs : 0;
  // In an Om session the steps do not share the time equally: the instruction moves on as soon as it has been
  // said, so most of the session is the chant itself (owner, 20 Dec: about 5 minutes including the instruction)
  const chantSession = !!voice?.steps.some(st => st.some(c => c.id === OM_CHANT_ID));
  const stepSlot = chantSession ? 8 : Math.max(5, Math.floor(pace ? pace.seconds / pace.steps : initialDurationRef.current / Math.max(1, session.steps.length)));
  const lastStep = currentStepIndex >= session.steps.length - 1;
  const stepReady = stepVoiceDone || voiceBlocked || !audioEnabled;
  useEffect(() => {
    if (!isPlaying || finished || lastStep || !stepReady || stepElapsed < stepSlot) return;
    setCurrentStepIndex(i => Math.min(session.steps.length - 1, i + 1));
  }, [isPlaying, finished, lastStep, stepReady, stepElapsed, stepSlot, session.steps.length]);

  // In a longer silence after a step's words, one quiet reminder in Drasta's voice ("If your mind wanders…"),
  // so the voice keeps guiding through the whole session. Never in the last few seconds of a step.
  const [reminders, setReminders] = useState<VoiceClip[]>([]);
  const cues = useRef<Record<string, 'inhale' | 'hold1' | 'exhale' | 'hold2'>>({});
  useEffect(() => {
    // The library loads with the session code, not on the first screen
    import('../library')
      // Five-minute sessions keep the three breath reminders; longer ones add the quiet-sitting lines
      .then(async ({ LINES, REMINDER_IDS, SHORT_REMINDERS, BREATH_CUES }) => {
        cues.current = Object.fromEntries(await Promise.all(Object.entries(BREATH_CUES).map(async ([id, phase]) => [await lineClipId(LINES[id].t), phase] as const)));
        return Promise.all(REMINDER_IDS.slice(0, initialDurationRef.current > 330 ? REMINDER_IDS.length : SHORT_REMINDERS)
          .map(async id => ({ id: await lineClipId(LINES[id].t), pause: 0 })));
      })
      .then(setReminders).catch(() => setReminders([]));
  }, [session.id]);
  const quietSince = useRef<{ step: number; at: number; said: number } | null>(null);
  const reminderTurn = useRef(0);
  useEffect(() => {
    if (!voice || !reminders.length || !voiceLive || !isPlaying || finished || !stepVoiceDone) return;
    if (quietSince.current?.step !== currentStepIndex) quietSince.current = { step: currentStepIndex, at: stepElapsed, said: 0 };
    const quiet = stepElapsed - quietSince.current.at;
    const left = stepSlot - stepElapsed;
    // The first reminder comes after 15 quiet seconds; in the long steps of 10- and 20-minute sessions another
    // follows every 40 seconds or so, so the voice keeps company without filling the silence
    // Towards sleep the voice thins out: no reminders in the second half of a wind-down (22 Dec test)
    if (sleepSession && sessionTimeRemaining < initialDurationRef.current / 2) return;
    // Nor near the closing words: a reminder used to cut them off (round 2, 22 Dec)
    if (exitPlayed.current || (lastStep && sessionTimeRemaining < 35)) return;
    if (quiet >= (quietSince.current.said ? REMINDER_GAP : 15) && left >= 12) {
      quietSince.current = { step: currentStepIndex, at: stepElapsed, said: quietSince.current.said + 1 };
      playPart([nextReminder(reminders, voice.steps, currentStepIndex, reminderTurn)], 'reminder');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice, reminders, voiceLive, isPlaying, finished, stepVoiceDone, currentStepIndex, stepElapsed, stepSlot]);
  useEffect(() => { quietSince.current = null; }, [session]);

  // The closing words come once the last step has been spoken, close to the end of the session
  useEffect(() => {
    if (!voice || exitPlayed.current || !voiceLive) return;
    // Normally after the last step's words; if time runs out first, the closing still plays
    if (!finished && (!lastStep || !stepVoiceDone || (sessionTimeRemaining > 25 && stepElapsed < (chantSession ? CHANT_QUIET_STEP : stepSlot)))) return;
    exitPlayed.current = true;
    playPart(voice.exit, 'exit');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, lastStep, stepVoiceDone, voiceLive, sessionTimeRemaining, stepElapsed, stepSlot]);

  // One bell when the session is over (owner, 30 Dec 2026), so nobody sits waiting with closed eyes. Not at
  // bedtime, where it would wake the person, and not when the sound is off
  const belled = useRef(false);
  useEffect(() => {
    if (!finished) { belled.current = false; return; }
    if (held || belled.current || sleepSession || !audioEnabled) return;
    if (voice && voiceLive && !voiceBlocked && !exitDone) return;   // after the closing words
    belled.current = true;
    ringBell(1);
  }, [finished, held, exitDone, voiceLive, voiceBlocked, audioEnabled, sleepSession, voice]);

  // When the time is up and the closing words are said, move on to "How do you feel now?" by itself:
  // one tap fewer, and nobody has to find a button with their eyes closed (owner, 20 Dec: fewest taps)
  useEffect(() => {
    if (!finished || held) return;
    // Normally 5 seconds after the closing words; in any case within 40 seconds, so nobody is left waiting
    const waitingForWords = !!voice && voiceLive && !voiceBlocked && !exitDone;
    const t = window.setTimeout(onExitSession, waitingForWords ? 40000 : 5000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, held, exitDone, voiceLive, voiceBlocked]);

  // Pause and sound off also pause the voice; resuming continues the current line
  useEffect(() => {
    if (voiceLive && pendingLine.current) {
      const resume = pendingLine.current;
      pendingLine.current = null;
      resume();
      return;
    }
    const a = voiceRef.current;
    if (!a || a.ended) return;
    if (voiceLive) a.resume().then(() => setVoiceBlocked(a.blocked));
    else a.pause();
  }, [voiceLive]);

  const hearVoice = () => {
    unlockAudio();
    setVoiceBlocked(false);
    const a = voiceRef.current;
    if (a) a.resume().then(() => setVoiceBlocked(a.blocked));
    else playPart(voice?.intro, 'intro');
  };

  const togglePlayback = () => {
    unlockAudio();
    setIsPlaying(!wantsPlay);
  };

  const toggleAudioEngine = () => {
    unlockAudio();
    setAudioEnabled(!audioEnabled);
  };

  const triggerAdaptive = (type: FeedbackType, text?: string) => {
    unlockAudio();
    onAdaptiveFeedback(type, text, () => timeLeftRef.current);
    if (text) {
      setCustomFeedbackText('');
      setShowFeedbackInput(false);
    }
  };

  // The breath count shows only while the words are about breathing; in a body scan, grounding, chanting or
  // rest step the circle just moves gently, with no numbers to follow. Box breathing's "Pause again for four" counts too
  const breathStep = pacing.type !== 'none' && (voiceLed || countsBreaths(session.steps[currentStepIndex] || ''));
  // Fixed practices (Om, sleep wind-down from Practise) are not swapped for another mid-way
  const canAdapt = !session.fixed && !chantSession;

  const chip = 'flex-auto flex items-center justify-center gap-1 min-h-10 [@media(max-height:600px)]:min-h-9 px-1 bg-white/50 border border-orange-100/60 text-[13px] text-stone-800 rounded-xl transition-all duration-300 cursor-pointer hover:bg-orange-50 disabled:opacity-50';

  // One page, no scrolling: header line, breathing orb, current step, quick adjustments
  return (
    <div className="w-full h-full px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex flex-col gap-2 animate-fade-in text-stone-800">

      {/* Low mood with no sign of risk (owner, 20 Dec): the meditation runs, with the helplines one tap away */}
      {session.supportLink && onSupport && (
        <button id="support-link" type="button" onClick={onSupport} className="shrink-0 self-center min-h-10 -my-2 px-3 text-[13px] text-orange-800 underline underline-offset-2 cursor-pointer">
          Need to talk to someone?
        </button>
      )}

      {/* Technique, reflection, time and sound */}
      <div className="glass-panel rounded-2xl px-4 py-2.5 border border-orange-100/50 shadow-sm space-y-1.5 [@media(max-height:600px)]:py-2 [@media(max-height:600px)]:space-y-1">
        <div className="flex justify-between items-center gap-2">
          <span className="min-w-0 text-[13px] text-orange-700 font-semibold leading-tight line-clamp-2">{session.techniqueName}</span>
          <button
            id="toggle-audio-btn"
            onClick={toggleAudioEngine}
            className={`flex items-center gap-1 relative px-2.5 min-h-8 before:absolute before:inset-x-0 before:-inset-y-1 rounded-lg border text-[12px] font-semibold transition-all duration-300 cursor-pointer shrink-0 ${
              audioEnabled ? 'bg-orange-50 text-orange-600 border-orange-200' : 'bg-transparent text-stone-500 border-black/10 hover:bg-orange-50'
            }`}
            aria-label={audioEnabled ? 'Turn sound off' : 'Turn sound on'}
          >
            {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>Sound {audioEnabled ? 'on' : 'off'}</span>
          </button>
          {voice && voiceBlocked && audioEnabled && (
            <button
              type="button"
              onClick={hearVoice}
              className="flex items-center gap-1 relative px-2.5 min-h-8 before:absolute before:inset-x-0 before:-inset-y-1 rounded-lg text-[12px] font-semibold text-white mood-chip-on cursor-pointer shrink-0"
            >
              <Play className="w-3.5 h-3.5" /> Hear Drasta
            </button>
          )}
        </div>
        {/* The voice says this line too, so on the shortest phones it gives way when the helpline link needs the space */}
        <p className={`text-stone-900 font-serif text-sm italic leading-snug line-clamp-2 ${session.supportLink ? '[@media(max-height:600px)]:hidden' : ''}`}>{session.stateReflection}</p>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1 rounded-full overflow-hidden bg-orange-500/10">
            <div
              id="session-progress-bar-fill"
              className="bg-gradient-to-r from-orange-600 to-amber-500 h-full transition-all duration-500 ease-out"
              style={{ width: `${((initialDurationRef.current - sessionTimeRemaining) / initialDurationRef.current) * 100}%` }}
            />
          </div>
          <span id="session-time-remaining-label" className="text-[12px] font-semibold text-orange-700 tabular-nums">
            {sessionTimeRemaining > 0 ? `${formatTime(sessionTimeRemaining)} left` : 'Complete'}
          </span>
        </div>
      </div>

      {/* Breathing orb */}
      <div className="flex-1 min-h-0 [container-type:size] flex flex-col items-center justify-center gap-2">
        <div className="pointer-events-none relative flex items-center justify-center h-28 w-28 [@container_(max-height:165px)]:h-[88px] [@container_(max-height:165px)]:w-[88px] [@container_(min-height:200px)]:h-32 [@container_(min-height:200px)]:w-32 [@container_(min-height:235px)]:h-40 [@container_(min-height:235px)]:w-40">
          {isPlaying && (
            <>
              <div className="absolute inset-0 water-ripple-ring" />
              <div className="absolute inset-0 water-ripple-ring-alt" />
            </>
          )}
          <div
            className={`absolute rounded-full bg-amber-200/10 blur-2xl transition-all duration-1000 ${isPlaying ? 'animate-pulse' : ''}`}
            style={{ width: `${getCircleScale() * 120}%`, height: `${getCircleScale() * 120}%` }}
          />
          <div
            className="absolute rounded-full water-droplet-3d shadow-xl transition-all duration-1000"
            style={{ transform: `scale(${getCircleScale()})`, width: '80%', height: '80%' }}
          />
          <div className="absolute rounded-full bg-white/90 backdrop-blur-md border border-white/60 flex flex-col items-center justify-center w-[88px] h-[88px] shadow-lg z-10">
            {sessionTimeRemaining > 0 && chantSession ? (
              <span id="pacer-om" role="img" aria-label="Om" className="text-[44px] leading-none text-orange-700">ॐ</span>
            ) : sessionTimeRemaining > 0 && !breathStep ? (
              <span id="pacer-phase-label" className="text-[12px] font-semibold text-amber-900 text-center px-1 leading-tight">{isPlaying ? 'Follow the voice' : 'Paused'}</span>
            ) : sessionTimeRemaining > 0 ? (
              <>
                {!(voiceLed && isPlaying) && <span id="pacer-countdown-sec" className="text-lg font-display font-medium text-orange-700 tabular-nums">{secondsRemaining}s</span>}
                <span id="pacer-phase-label" className="text-[12px] font-semibold text-amber-900 text-center leading-tight">{getPhaseText()}</span>
              </>
            ) : (
              <>
                <span id="pacer-done-emoji" className="text-lg">🧘</span>
                <span id="pacer-done-text" className="text-[12px] font-semibold text-orange-700">Done</span>
              </>
            )}
          </div>
        </div>

        {sessionTimeRemaining > 0 ? (
          <div className="flex items-center gap-2">
          <button
            id="toggle-playback-btn"
            onClick={togglePlayback}
            className={`flex items-center gap-1.5 px-4 min-h-10 [@media(max-height:600px)]:min-h-9 rounded-xl text-xs font-display font-semibold transition-all duration-300 border cursor-pointer ${
              isPlaying ? 'bg-white/40 text-orange-600 border-orange-300 hover:bg-orange-50' : 'bg-orange-600 text-white border-transparent hover:bg-orange-700'
            }`}
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isPlaying ? 'Pause' : 'Resume'}</span>
          </button>
          {/* "You can stop at any time" needs a way to stop on every step, not only the last */}
          <button
            id="end-early-btn"
            onClick={onExitSession}
            className="px-4 min-h-10 [@media(max-height:600px)]:min-h-9 rounded-xl text-xs font-display font-semibold text-stone-600 border border-stone-300/70 bg-white/40 hover:bg-white/70 transition-all duration-300 cursor-pointer"
          >
            End
          </button>
          </div>
        ) : (
          <button
            id="completion-exit-btn"
            onClick={onExitSession}
            className="flex items-center gap-1.5 px-5 min-h-10 rounded-xl text-xs font-display font-bold bg-orange-600 text-white hover:bg-orange-700 shadow-md transition-all duration-300 cursor-pointer"
          >
            Finish and reflect
          </button>
        )}
      </div>

      {/* Current step */}
      <div className="glass-panel rounded-2xl px-4 py-2.5 [@media(max-height:600px)]:py-2 border border-orange-100/50 shadow-xs space-y-2 [@media(max-height:600px)]:space-y-1">
        <p className="text-sm font-serif italic text-stone-800 leading-snug line-clamp-5 min-h-[3.75em] max-[379px]:text-[13px] animate-slide-in" key={currentStepIndex}>
          {session.steps[currentStepIndex].replace(/\[pause \d+s?\]/gi, '').replace(/\s+/g, ' ').trim()}
        </p>
        <div className="flex justify-between items-center">
          <button
            onClick={() => setCurrentStepIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentStepIndex === 0}
            aria-label="Previous step"
            className="p-3 rounded-lg border text-orange-600 border-orange-200 hover:bg-orange-50 transition-all duration-300 cursor-pointer disabled:text-stone-300 disabled:border-orange-100/30 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-[13px] text-orange-700 font-semibold">Step {currentStepIndex + 1} of {session.steps.length}</span>
          {currentStepIndex < session.steps.length - 1 ? (
            <button
              onClick={() => setCurrentStepIndex((prev) => Math.min(session.steps.length - 1, prev + 1))}
              aria-label="Next step"
              className="p-3 rounded-lg border text-orange-600 border-orange-200 hover:bg-orange-50 transition-all duration-300 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={onExitSession}
              className="px-3 min-h-10 bg-orange-600 hover:bg-orange-700 text-white text-[13px] font-display font-semibold rounded-lg transition-all duration-300 cursor-pointer"
            >
              End practice
            </button>
          )}
        </div>
      </div>

      {/* Quick adjustments */}
      {canAdapt && <div className="glass-panel rounded-2xl px-3 py-2 [@media(max-height:600px)]:py-1.5 border border-orange-100/50 shadow-xs">
        {isLoadingFeedback ? (
          <div className="flex items-center justify-center gap-1.5 text-[13px] text-orange-600 py-1.5">
            <div className="w-3 h-3 border border-orange-600 border-t-transparent rounded-full animate-spin" />
            <span>Adapting your session…</span>
          </div>
        ) : showFeedbackInput ? (
          <div className="flex gap-1.5 animate-slide-in">
            <input
              id="feedback-text-area"
              autoFocus
              value={customFeedbackText}
              onChange={(e) => setCustomFeedbackText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && customFeedbackText.trim() && triggerAdaptive('freeform', customFeedbackText)}
              placeholder="What's getting in the way?"
              aria-label="What's getting in the way?"
              className="flex-1 min-w-0 text-xs px-2.5 py-1.5 border border-orange-100/50 rounded-lg bg-white text-stone-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-orange-500"
            />
            <button
              onClick={() => triggerAdaptive('freeform', customFeedbackText)}
              disabled={!customFeedbackText.trim()}
              className="px-3 text-[13px] bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-semibold cursor-pointer disabled:opacity-50"
            >
              Adapt
            </button>
            <button onClick={() => setShowFeedbackInput(false)} aria-label="Cancel" className="px-2 text-[13px] text-stone-500 rounded-lg cursor-pointer">
              Cancel
            </button>
          </div>
        ) : (
          <div className="space-y-1.5 [@media(max-height:600px)]:space-y-0.5">
            <p className="text-[13px] text-amber-900 text-center">How is it going?</p>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => triggerAdaptive('distracted')} className={chip}>
                <HelpCircle className="w-3.5 h-3.5 shrink-0 max-[379px]:hidden text-orange-700" /> Distracted
              </button>
              <button type="button" onClick={() => triggerAdaptive('anxiety_increased')} className={chip}>
                <Activity className="w-3.5 h-3.5 shrink-0 max-[379px]:hidden text-red-500" /> Anxious
              </button>
              <button type="button" onClick={() => triggerAdaptive('feeling_better')} className={chip}>
                <Smile className="w-3.5 h-3.5 shrink-0 max-[379px]:hidden text-emerald-600" /> Better
              </button>
              <button type="button" onClick={() => setShowFeedbackInput(true)} className={chip}>
                <MessageCircle className="w-3.5 h-3.5 shrink-0 max-[379px]:hidden text-orange-600" /> Other
              </button>
            </div>
          </div>
        )}
      </div>}

      {/* Sleep wind-down: a dark screen for a dark room. The first touch only lifts it, so nothing is pressed by mistake in the dark */}
      {sleepSession && (
        <div aria-hidden="true" className={`fixed inset-0 z-50 bg-[#12061a] transition-opacity ${dimmed ? 'opacity-90 duration-[3000ms]' : 'opacity-0 duration-300 pointer-events-none'}`} />
      )}
    </div>
  );
}
