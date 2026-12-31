import { useState, useEffect, useRef } from 'react';
import { EmotionalState, MeditationSession, FeedbackType } from './types';
import CheckIn from './components/CheckIn';
import SessionPlayer from './components/SessionPlayer';
import ReminderPanel from './components/ReminderPanel';
import SessionExit from './components/SessionExit';
import CrisisSupport from './components/CrisisSupport';
import Practise from './components/GuidedLibrary';
import FeedbackPanel from './components/FeedbackPanel';
import SupportPanel from './components/SupportPanel';
import { ABOUT_URL, FEEDBACK_EMAIL, SESSIONS } from './links';
import { sessionsOn } from './sessions';
import SessionsPanel from './components/SessionsPanel';
import AskPanel from './components/AskPanel';
import ThoughtsPanel from './components/ThoughtsPanel';
import MentalSpa from './components/MentalSpa';
import QuickReset from './components/QuickReset';
import SilentTimer from './components/SilentTimer';
import SitTogether from './components/SitTogether';
import OmPractice from './components/OmPractice';
import { OM_VIDEO } from './content';
import { CIRCLE_NAME } from './circle';
import { CIRCLE_ON } from './circleClient';
import { markTight } from './components/Pages';
import InstallHelp from './components/InstallHelp';
import Preparing from './components/Preparing';
import Journey from './components/Journey';
import ShareButton from './components/ShareButton';
import { summarise } from './progress';
import { moodLabel } from './moods';
import { TIMER_NAME } from './timer';
import YourDataPanel from './components/YourDataPanel';
import { stripPauseMarkers } from './sessionText';
import { minutesOf, minutesPhrase, minutesSat, worthCounting } from './sessionLength';
import { fromReplay, repeatOf, toReplay, trimReplays, type Replay } from './replay';
// Keys from the old bring-your-own-key version are removed from the device
try { localStorage.removeItem('pema.anthropicKey'); } catch { /* storage unavailable */ }

// Claude's code loads only when a session starts, keeping the first screen fast
const loadClaude = () => import('./claudeService');
import { registerServiceWorker } from './pwa';
import { detectCrisis } from './safety';
import { unlockAudio } from './audioUnlock';
import { parseBackup, mergeHistory } from './backup';
import { Calendar, ShieldCheck, Award, Info, Lock, RefreshCw, PlayCircle, ChevronRight, Heart, MessageCircle, Bell, BookOpen, CalendarHeart, User } from 'lucide-react';
import { LotusIcon, SitIcon, AskIcon, StonesIcon, TilesIcon } from './components/NavIcons';

interface LocalSessionLog {
  id: string;
  date: string;
  state?: EmotionalState; // absent for practices without a check-in, e.g. the Mental SPA
  technique: string;
  minutes?: number; // session length; absent on older entries, which count as five
  rating: 'up' | 'down' | null;
  notes: string;
  endState?: EmotionalState;
  replay?: Replay; // what "Do this again" needs; kept for the most recent sessions only
}

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'checkin' | 'player' | 'exit' | 'sleepEnd' | 'crisis' | 'spa' | 'reset' | 'timer' | 'circle' | 'om'>('checkin');
  // Whole minutes actually spent in the session that has just ended (not its planned length)
  const [satMinutes, setSatMinutes] = useState(5);
  // Screen to return to if the user says they are safe and continues
  const [crisisFrom, setCrisisFrom] = useState<'checkin' | 'player' | 'exit'>('checkin');
  // Helplines opened by the person from a session or its end screen: shown over it, so nothing is lost (22 Dec test)
  const [helpOpen, setHelpOpen] = useState(false);
  const [session, setSession] = useState<MeditationSession | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [preparingMood, setPreparingMood] = useState<string | undefined>(undefined);
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Local state persistence logs
  const [history, setHistory] = useState<LocalSessionLog[]>([]);
  const [streak, setStreak] = useState(0);
  const [showDataPanel, setShowDataPanel] = useState(false);
  const [morePanel, setMorePanel] = useState<'feedback' | 'support' | 'reminder' | 'sessions' | 'thoughts' | null>(null);
  // Pages on the home screen, chosen from the bottom menu; each fits without scrolling
  const [tab, setTab] = useState<'checkin' | 'practise' | 'ask' | 'history' | 'more'>('checkin');
  // Set when a new version of the app has been downloaded and is ready
  const [applyUpdate, setApplyUpdate] = useState<(() => void) | null>(null);

  useEffect(() => {
    registerServiceWorker(apply => setApplyUpdate(() => apply));
  }, []);

  // Load on-device history on initial load
  useEffect(() => {
    try {
      const stored = localStorage.getItem('ai_meditation_logs');
      if (stored) {
        const parsed: LocalSessionLog[] = JSON.parse(stored);
        setHistory(parsed);
        calculateStreak(parsed);
      }
      // Remove the sign-in record left by earlier versions
      localStorage.removeItem('pema_user');
    } catch (e) {
      console.error("Local storage lookup failed", e);
    }
  }, []);

  const calculateStreak = (logs: LocalSessionLog[]) => {
    if (logs.length === 0) {
      setStreak(0);
      return;
    }

    // Sort logs descending by date
    const sortedDates = logs
      .map(log => new Date(log.date).toDateString())
      .filter((value, index, self) => self.indexOf(value) === index) // Unique dates
      .map(dStr => new Date(dStr));

    sortedDates.sort((a, b) => b.getTime() - a.getTime());

    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const firstDate = sortedDates[0];
    const isToday = firstDate.toDateString() === today.toDateString();
    const isYesterday = firstDate.toDateString() === yesterday.toDateString();

    if (!isToday && !isYesterday) {
      setStreak(0);
      return;
    }

    let currentStreak = 1;
    for (let i = 0; i < sortedDates.length - 1; i++) {
      const current = sortedDates[i];
      const next = sortedDates[i + 1];

      const diffTime = current.getTime() - next.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        currentStreak++;
      } else if (diffDays > 1) {
        break; // streak interrupted
      }
    }
    setStreak(currentStreak);
  };

  const showCrisisSupport = (from: 'checkin' | 'player' | 'exit') => {
    setCrisisFrom(from);
    setHelpOpen(false);
    setErrorMessage(null);
    setCurrentScreen('crisis');
  };

  // Om chanting, however it was chosen, is the how-to and then Drasta's video. Offline there is no video, so the
  // practice with his recorded chant plays instead
  const openSession = (s: MeditationSession) => {
    const video = s.techniqueName === 'Om chanting' && navigator.onLine;
    setSession(video ? { ...s, durationText: `Duration: ${OM_VIDEO.minutes} minutes` } : s);
    setCurrentScreen(video ? 'om' : 'player');
  };

  const handleStartSession = async (data: { description: string; explicitState?: EmotionalState; minutes?: 5 | 10 | 20 }) => {
    // Still inside the Begin tap: let the session's voice and hum play later on phones
    unlockAudio();
    // Checked on the device, so crisis text is never sent to the AI
    if (detectCrisis(data.description)) {
      showCrisisSupport('checkin');
      return;
    }
    setPreparingMood(data.explicitState ? moodLabel(data.explicitState) : undefined);
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const { generateInitialSession } = await loadClaude();
      const sessionObj = stripPauseMarkers(await generateInitialSession({
        description: data.description,
        explicitState: data.explicitState,
        minutes: data.minutes
      }));
      openSession(sessionObj);
    } catch (err: any) {
      if (err?.name === 'CrisisSignal') { showCrisisSupport('checkin'); return; }
      setErrorMessage(err.message || "An unexpected error occurred. Please try launching again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  // Om chanting from Practise: no check-in needed, straight into the practice
  const handleStartOm = async () => {
    unlockAudio();
    setErrorMessage(null);
    try {
      const { generateOmSession } = await loadClaude();
      openSession(stripPauseMarkers(await generateOmSession()));
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred. Please try again.");
    }
  };

  // Sleep wind-down from Practise: ten minutes for bedtime, straight into the practice
  const handleStartSleep = async () => {
    unlockAudio();
    setErrorMessage(null);
    try {
      const { generateSleepSession } = await loadClaude();
      setSession(stripPauseMarkers(await generateSleepSession()));
      setCurrentScreen('player');
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred. Please try again.");
    }
  };

  // "Do this again" in Journey (owner, 22 Dec): the same practice, with no new AI request
  const handleRepeat = (log: LocalSessionLog) => {
    const what = repeatOf(log);
    if (what === 'session') {
      unlockAudio();
      setErrorMessage(null);
      setSession(fromReplay(log.replay!));
      setCurrentScreen('player');
    } else if (what === 'om') handleStartOm();
    else if (what === 'sleep') handleStartSleep();
    else if (what) { unlockAudio(); setCurrentScreen(what); }
  };

  const handleAdaptiveFeedback = async (feedbackType: FeedbackType, userText: string | undefined, secondsLeft: () => number) => {
    if (!session) return;
    if (detectCrisis(userText)) {
      showCrisisSupport('player');
      return;
    }
    setIsLoadingFeedback(true);
    setErrorMessage(null);
    try {
      const { generateAdaptiveFeedback, fitToTime, lengthen } = await loadClaude();
      // Same id for history, and the length first chosen: the clock carries on
      const core: MeditationSession = {
        ...(await generateAdaptiveFeedback(session, feedbackType, userText)),
        id: session.id, durationText: session.durationText, ...(session.supportLink ? { supportLink: true } : {}),
      };
      const planned = minutesOf(session.durationText);
      // "Do this again" repeats the changed practice at its full length, not the shortened rest of this one
      replayOf.current = stripPauseMarkers({ ...(planned === 10 || planned === 20 ? await lengthen(core, planned) : core), id: session.id });
      setSession(stripPauseMarkers(await fitToTime(core, secondsLeft())));
    } catch (err: any) {
      if (err?.name === 'CrisisSignal') { showCrisisSupport('player'); return; }
      setErrorMessage(err.message || "Could not adapt session dynamically.");
      console.error(err);
    } finally {
      setIsLoadingFeedback(false);
    }
  };

  // When a session ends: note the time actually sat. A sleep wind-down is saved straight away and ends on a
  // dark, quiet page, with no question to answer and nothing to tap
  const satMinutesRef = useRef(5);
  // The full practice to keep for "Do this again", when it differs from the session on screen (after a change)
  const replayOf = useRef<MeditationSession | null>(null);
  const handleSessionEnd = (secondsSat: number) => {
    if (!session) return;
    // Opened and closed again: nothing is saved, counted or asked (22 Dec test)
    if (!worthCounting(secondsSat)) {
      setSession(null);
      setCurrentScreen('checkin');
      return;
    }
    const sat = minutesSat(secondsSat, minutesOf(session.durationText));
    satMinutesRef.current = sat;
    setSatMinutes(sat);
    if (/sleep wind-down/i.test(session.techniqueName)) {
      handleSaveExitReview({ rating: null, notes: '' });
      setCurrentScreen('sleepEnd');
    } else {
      setCurrentScreen('exit');
    }
  };

  const handleSaveExitReview = (feedback: { rating: 'up' | 'down' | null; notes: string; endState?: EmotionalState }) => {
    if (!session) return;
    
    const newLog: LocalSessionLog = {
      id: session.id,
      date: new Date().toISOString(),
      // A practice started from Practise has no chosen feeling, so none is saved
      state: session.fixed ? undefined : session.state,
      technique: session.techniqueName,
      minutes: satMinutesRef.current,
      rating: feedback.rating,
      notes: feedback.notes,
      endState: feedback.endState,
      replay: toReplay(replayOf.current?.id === session.id ? replayOf.current : session)
    };

    const updatedHistory = trimReplays([newLog, ...history]);
    setHistory(updatedHistory);
    localStorage.setItem('ai_meditation_logs', JSON.stringify(updatedHistory));
    calculateStreak(updatedHistory);

    if (detectCrisis(feedback.notes)) {
      showCrisisSupport('exit');
    }
  };

  // Practices without an AI session (e.g. the Mental SPA) still count towards the streak
  const recordPractice = (technique: string, minutes?: number) => {
    const newLog: LocalSessionLog = {
      id: `practice_${Date.now()}`,
      date: new Date().toISOString(),
      technique,
      ...(minutes ? { minutes } : {}),
      rating: null,
      notes: ''
    };
    const updatedHistory = [newLog, ...history];
    setHistory(updatedHistory);
    localStorage.setItem('ai_meditation_logs', JSON.stringify(updatedHistory));
    calculateStreak(updatedHistory);
  };

  // Downloads the history as a JSON file the user keeps.
  const handleExportHistory = () => {
    const file = new Blob([JSON.stringify({ app: 'PeMA', exported: new Date().toISOString(), history }, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = `pema-history-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  // Adds the sessions from an exported history file; returns a message for the person
  const handleRestoreHistory = (fileText: string): string => {
    const restored = parseBackup(fileText);
    if (!restored) return "That isn't a PeMA history file. Choose a file made with Export history.";
    const merged = mergeHistory(history, restored);
    const added = merged.length - history.length;
    setHistory(merged);
    try { localStorage.setItem('ai_meditation_logs', JSON.stringify(merged)); } catch { /* storage full or unavailable */ }
    calculateStreak(merged);
    return added === 1 ? 'Restored 1 session.' : `Restored ${added} sessions.`;
  };

  // Removes everything PeMA keeps on this device
  const handleDeleteAll = () => {
    localStorage.removeItem('ai_meditation_logs');
    // Settings too, so nothing of PeMA's is left on the device
    try { Object.keys(localStorage).filter(k => k.startsWith('pema')).forEach(k => localStorage.removeItem(k)); } catch { /* storage unavailable */ }
    setHistory([]);
    setStreak(0);
    setShowDataPanel(false);
  };

  return (
    <div className="min-h-[100dvh] sm:py-8 sm:px-4 flex flex-col justify-center items-center font-sans selection:bg-orange-100">
      
      {/* Immersive Mobile Device Wrapper - Futuristic Zen Device */}
      <div className="mobile-device-wrapper flex flex-col justify-between h-[100dvh] sm:h-[660px]">
        
        {/* Shimmering Solar Caustics Background layer */}
        <div className="caustics-backdrop" />
        <div className="sunrise-glow" aria-hidden="true" />

        {/* Futuristic Glassmorphic Status Bar Header */}
        <header className="app-header w-full pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] px-3 sm:px-5 z-10">
          <div className="flex justify-between items-center">
            
            {/* Logo, Status, & Custom PeMA Identity */}
            <div className="flex items-center gap-2">
              <span 
                className="p-1 px-1.5 bg-gradient-to-tr from-orange-500/10 to-amber-300/5 rounded-xl border border-orange-100 text-lg shadow-sm animate-emoji-breath flex items-center justify-center shrink-0"
                title="Take a deep breath ✨"
              >
                <span>🧘</span>
              </span>
              <div>
                <span className="font-display font-medium text-base text-stone-900 tracking-tight flex items-baseline gap-1.5">
                  <em className="italic font-bold text-custom-blue">PeMA</em>
                  <span className="not-italic font-sans text-[10px] font-normal text-custom-blue/80 whitespace-nowrap">&copy; 2026 · Built by द्रष्टा (Drasta)</span>
                </span>
                <span className="block text-[10px] font-sans tracking-normal text-custom-blue/80">
                  Personalised Mindfulness Assistant
                </span>
              </div>
            </div>

            {/* Streak & User Status Indicator */}
            <div className="flex items-center gap-1.5 shrink-0 relative">
              {/* The update button lives here so it never takes space from the page (it used to push content under the menu) */}
              {applyUpdate && (
                <button
                  type="button"
                  onClick={() => applyUpdate()}
                  aria-label="New version available, tap to update"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/90 text-[12px] font-semibold text-orange-700 shadow-sm cursor-pointer animate-slide-in"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Update
                </button>
              )}
            </div>

          </div>
        </header>

        {/* Primary Interactive Viewport */}
        {/* One page at a time; the support screen alone may scroll, so its buttons are always reachable on small phones */}
        <div className={`flex-1 min-h-0 relative px-1 py-1 z-10 ${currentScreen === 'checkin' ? 'overflow-hidden' : currentScreen === 'crisis' || helpOpen ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden'}`}>
          
          {/* Internal Error System */}
          {errorMessage && (
            <div className="px-4 py-2 mt-2 animate-slide-in">
              <div className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3.5 text-xs flex items-start gap-2.5">
                <Info className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                <div>
                  <span className="font-bold block text-sm">Something went wrong</span>
                  <span>{errorMessage}</span>
                </div>
              </div>
            </div>
          )}


          {/* Settings panels take the page's place, so the page never grows or scrolls */}
          {currentScreen === 'checkin' && (showDataPanel || morePanel) && (
            <div className="absolute inset-0 z-20 pt-1 pb-2 overflow-y-auto overscroll-contain" onClick={e => { if (e.target === e.currentTarget) { setShowDataPanel(false); setMorePanel(null); } }}>
          {morePanel === 'feedback' && <FeedbackPanel onClose={() => setMorePanel(null)} />}
          {morePanel === 'support' && <SupportPanel onClose={() => setMorePanel(null)} />}
          {morePanel === 'reminder' && <ReminderPanel onClose={() => setMorePanel(null)} />}
          {morePanel === 'thoughts' && <ThoughtsPanel onClose={() => setMorePanel(null)} />}
          {morePanel === 'sessions' && <SessionsPanel onClose={() => setMorePanel(null)} />}
          {showDataPanel && (
            <YourDataPanel
              historyCount={history.length}
              onExport={handleExportHistory}
              onRestore={handleRestoreHistory}
              onDeleteAll={handleDeleteAll}
              onClose={() => setShowDataPanel(false)}
            />
          )}
            </div>
          )}

          {/* Home pages, one at a time */}
          {currentScreen === 'checkin' && tab === 'checkin' && isLoading && <Preparing mood={preparingMood} />}
          {currentScreen === 'checkin' && tab === 'checkin' && !isLoading && <CheckIn onSubmit={handleStartSession} isLoading={isLoading} installTip={<InstallHelp />} onQuickReset={() => { unlockAudio(); setCurrentScreen('reset'); }} />}
          {currentScreen === 'checkin' && tab === 'practise' && (
            <Practise onStartSpa={() => { unlockAudio(); setCurrentScreen('spa'); }} onStartReset={() => { unlockAudio(); setCurrentScreen('reset'); }} onStartOm={handleStartOm} onStartSleep={handleStartSleep} onStartTimer={() => setCurrentScreen('timer')} onStartCircle={CIRCLE_ON ? () => { unlockAudio(); setCurrentScreen('circle'); } : undefined} />
          )}
          {currentScreen === 'checkin' && tab === 'more' && (
            <div ref={markTight} className={`group h-full overflow-y-auto px-4 pt-3 pb-1 flex flex-col gap-2 data-[tight]:gap-1.5 has-[.install-tip]:gap-1.5 has-[.install-tip]:pt-1 [@media(max-height:640px)]:gap-1.5 [@media(max-height:640px)]:pt-1 animate-fade-in ${showDataPanel || morePanel ? 'invisible' : ''}`}>
              {/* The rows share the space there is, so with the "Add to your home screen" card or on a small phone nothing runs under the menu */}
              <h1 className="font-display text-[26px] [@media(max-height:640px)]:text-[22px] leading-tight text-amber-950 text-center">More</h1>
              {([
                [Lock, 'Privacy by design', 'Your app. Your data. Your choice.', () => setShowDataPanel(true)],
                [BookOpen, "Drasta's thoughts", 'Articles and videos', () => setMorePanel('thoughts')],
                ...(sessionsOn(SESSIONS) ? [[CalendarHeart, 'Sessions with Drasta', 'One-to-one time and trainings', () => setMorePanel('sessions')] as const] : []),
                [User, 'About Drasta', 'On bimuti.com', ABOUT_URL],
                [Bell, 'Daily reminder', 'A gentle nudge from your own calendar', () => setMorePanel('reminder')],
                [Heart, 'Support PeMA', 'Fund it, share it, follow along', () => setMorePanel('support')],
                ...(FEEDBACK_EMAIL ? [[MessageCircle, 'Feedback', 'Thumbs up or down, straight to email', () => setMorePanel('feedback')] as const] : []),
              ] as const).map(([Icon, title, detail, open]) => {
                const style = 'w-full flex-1 min-h-fit max-h-[64px] flex items-center gap-3 rounded-2xl px-3.5 py-1 group-data-[tight]:py-0.5 glass-panel cursor-pointer text-left';
                const inner = (
                  <>
                    <span className="w-9 h-9 group-data-[tight]:w-7 group-data-[tight]:h-7 shrink-0 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ffb547, #ff6b4a)' }}>
                      <Icon className="w-5 h-5 group-data-[tight]:w-4 group-data-[tight]:h-4 text-white" />
                    </span>
                    <span className="flex-1">
                      <span className="block font-display text-base leading-tight text-stone-900">{title}</span>
                      {/* The tagline under Privacy by design stays on every screen (owner, 31 Dec) */}
                      <span className={`block text-[13px] leading-tight text-stone-500 ${title === 'Privacy by design' ? '' : 'group-has-[.install-tip]:hidden group-data-[tight]:hidden [@media(max-height:640px)]:hidden'}`}>{detail}</span>
                    </span>
                    <ChevronRight className="w-5 h-5 text-orange-500" />
                  </>
                );
                return typeof open === 'string'
                  ? <a key={title} href={open} target="_blank" rel="noopener noreferrer" className={style}>{inner}</a>
                  : <button key={title} type="button" onClick={open} className={style}>{inner}</button>;
              })}
              <InstallHelp />
            </div>
          )}

          {currentScreen === 'reset' && (
            <QuickReset
              onExit={() => setCurrentScreen('checkin')}
              onComplete={() => {
                recordPractice('60-second reset');
                setCurrentScreen('checkin');
              }}
            />
          )}

          {currentScreen === 'spa' && (
            <MentalSpa
              onExit={() => setCurrentScreen('checkin')}
              onComplete={(secondsSat) => {
                // Counted by the time actually spent, so tapping through quickly is not five minutes
                if (worthCounting(secondsSat)) recordPractice('The Mental SPA', minutesSat(secondsSat, 5));
                setCurrentScreen('checkin');
              }}
            />
          )}

          {currentScreen === 'timer' && (
            <SilentTimer
              onSat={(secondsSat, planned) => { if (worthCounting(secondsSat)) recordPractice(TIMER_NAME, minutesSat(secondsSat, planned)); }}
              onExit={() => setCurrentScreen('checkin')}
            />
          )}

          {currentScreen === 'circle' && (
            <div className={helpOpen ? 'hidden' : 'contents'}>
              <SitTogether
                onSat={(secondsSat, planned) => { if (worthCounting(secondsSat)) recordPractice(CIRCLE_NAME, minutesSat(secondsSat, planned)); }}
                onExit={() => setCurrentScreen('checkin')}
                onHelp={() => setHelpOpen(true)}
              />
            </div>
          )}

          {currentScreen === 'crisis' && (
            <CrisisSupport
              onBack={() => {
                setSession(null);
                setCurrentScreen('checkin');
              }}
              onContinue={() => {
                if (crisisFrom === 'player' && session) {
                  setCurrentScreen('player');
                } else {
                  // Start a simple breathing session without the typed text
                  setSession(null);
                  handleStartSession({ description: '', explicitState: 'Breath Meditation' });
                }
              }}
            />
          )}

          {helpOpen && (
            <CrisisSupport onBack={() => setHelpOpen(false)} onContinue={() => setHelpOpen(false)} onReturn={() => { unlockAudio(); setHelpOpen(false); }} />
          )}

          {/* While the helplines are open the session waits underneath, at the same moment */}
          <div className={helpOpen ? 'hidden' : 'contents'}>
          {currentScreen === 'player' && session && (
            <SessionPlayer
              held={helpOpen}
              session={session}
              onAdaptiveFeedback={handleAdaptiveFeedback}
              isLoadingFeedback={isLoadingFeedback}
              onExitSession={handleSessionEnd}
              onSupport={() => setHelpOpen(true)}
            />
          )}

          {currentScreen === 'om' && session && (
            <OmPractice held={helpOpen} onEnd={handleSessionEnd} onSupport={() => setHelpOpen(true)} />
          )}

          {currentScreen === 'exit' && session && (
            <SessionExit
              session={session}
              minutes={satMinutes}
              onSaveFeedback={handleSaveExitReview}
              onSupport={() => setHelpOpen(true)}
              shareSlot={() => (
                <div className="flex justify-center">
                  <ShareButton label="Share this calm" headline={`I took ${minutesPhrase(satMinutes).replace(' ', ' calm ')} for myself today.`} detail="A personalised meditation with PeMA." />
                </div>
              )}
              onReturnToStart={() => {
                setSession(null);
                setCurrentScreen('checkin');
              }}
            />
          )}

          </div>

          {currentScreen === 'sleepEnd' && (
            <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 px-8 text-center bg-[#12061a] animate-fade-in">
              <p className="font-display text-[24px] text-amber-100/80">Rest now</p>
              <p className="text-[15px] text-amber-100/60">Your practice is saved. You can put the phone down.</p>
              <button type="button" onClick={() => { setSession(null); setCurrentScreen('checkin'); }} className="mt-4 px-5 min-h-11 rounded-2xl border border-amber-100/25 text-[14px] text-amber-100/60 cursor-pointer">
                Back to home
              </button>
            </div>
          )}

          {/* Local Session Logs inside mobile feed on dashboard screen */}
          {currentScreen === 'checkin' && tab === 'ask' && <AskPanel onCrisis={() => showCrisisSupport('checkin')} />}
          {currentScreen === 'checkin' && tab === 'history' && !showDataPanel && (
            <Journey
              history={history}
              onOpenData={() => setShowDataPanel(true)}
              onRepeat={handleRepeat}
              shareSlot={summarise(history, new Date()).weekMinutes > 0 ? (
                <ShareButton
                  label="Share my week"
                  headline={`This week I gave myself ${summarise(history, new Date()).weekMinutes} mindful ${summarise(history, new Date()).weekMinutes === 1 ? 'minute' : 'minutes'}.`}
                  detail="Short, personalised meditations with PeMA."
                />
              ) : undefined}
            />
          )}

        </div>

        {/* Tagline pill in its own row just above the menu, on Check-in, Practise and Journey; not on More (owner, 20 Dec).
            It takes its own space, so it can never sit over the page (it used to float and overlapped on phones). */}
        {currentScreen === 'checkin' && tab !== 'more' && (
          <div className="shrink-0 flex justify-center pt-1 pointer-events-none [@media(max-height:640px)]:hidden">
            <p className="tagline-pill text-[11px] leading-none text-amber-900 px-3 py-1 rounded-full">Your app. Your data. Your choice.</p>
          </div>
        )}

        {/* Bottom menu, only on the home pages; sessions use the full screen */}
        {currentScreen === 'checkin' && (
          <nav className="glass-dock z-10 grid grid-cols-5 gap-1 p-1 mx-3 mt-1 mb-[calc(0.5rem+env(safe-area-inset-bottom))]" aria-label="Pages">
            {([
              ['checkin', 'Check-in', LotusIcon],
              ['practise', 'Practise', SitIcon],
              ['ask', 'Ask', AskIcon],
              ['history', 'Journey', StonesIcon],
              ['more', 'More', TilesIcon],
            ] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => { setTab(key); setShowDataPanel(false); setMorePanel(null); }}
                aria-current={tab === key ? 'page' : undefined}
                className={`glass-dock-item flex flex-col items-center gap-0.5 pt-1.5 pb-1 text-[12px] max-[359px]:text-[11px] whitespace-nowrap leading-tight cursor-pointer ${tab === key ? 'is-active text-orange-800 font-semibold' : 'text-stone-600'}`}
              >
                <Icon active={tab === key} className="glass-dock-icon w-7 h-7" />
                {label}
              </button>
            ))}
          </nav>
        )}


      </div>

    </div>
  );
}
