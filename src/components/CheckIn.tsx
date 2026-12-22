import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Mic, Square, Wind } from 'lucide-react';
import { EmotionalState } from '../types';
import { MOODS, greeting, reminderFor } from '../moods';
import { agreeToSpeech, listen, speechAgreed, speechSupported, type Listening } from '../speech';
import { unlockAudio } from '../audioUnlock';
import { LENGTHS, savedMinutes, saveMinutes } from '../sessionLength';
import type { SessionMinutes } from '../offlineSessions';

interface CheckInProps {
  installTip?: React.ReactNode;
  onSubmit: (data: { description: string; explicitState?: EmotionalState; minutes: SessionMinutes }) => void;
  onQuickReset: () => void;
  isLoading: boolean;
}

// Home: one question, one tap. Pick a mood and/or add a few words, then begin.
export default function CheckIn({ onSubmit, isLoading, installTip, onQuickReset }: CheckInProps) {
  const [description, setDescription] = useState('');
  const [selectedState, setSelectedState] = useState<EmotionalState | undefined>(undefined);
  // Session length: 5 minutes unless the person chose 10 or 20 before; remembered on the device
  const [minutes, setMinutes] = useState<SessionMinutes>(savedMinutes);
  const minutesRef = useRef(minutes);
  minutesRef.current = minutes;
  const now = new Date();
  const canBegin = !isLoading && (!!description.trim() || !!selectedState);

  // Speaking instead of typing (owner, 20 Dec): the words appear in the box, then the session begins by itself
  const canSpeak = speechSupported();
  const [listening, setListening] = useState(false);
  const [askSpeech, setAskSpeech] = useState(false);
  const [speechNote, setSpeechNote] = useState('');
  const ear = useRef<Listening | null>(null);
  const stateRef = useRef(selectedState);
  stateRef.current = selectedState;
  useEffect(() => () => ear.current?.cancel(), []);

  const startListening = () => {
    // Still inside the tap, so the session's voice can start by itself afterwards
    unlockAudio();
    setSpeechNote('');
    setListening(true);
    ear.current = listen(
      text => setDescription(text),
      (text, problem) => {
        setListening(false);
        ear.current = null;
        if (text) onSubmit({ description: text, explicitState: stateRef.current, minutes: minutesRef.current });
        else setSpeechNote(problem);
      },
    );
    if (!ear.current) setListening(false);
  };
  const onMic = () => {
    if (listening) { ear.current?.stop(); return; }
    if (!speechAgreed()) { setAskSpeech(true); return; }
    startListening();
  };

  // The box grows with what is typed, up to about five lines, so words are never squashed against its edges
  const box = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = '';
    if (description && el.scrollHeight > el.clientHeight) el.style.height = `${Math.min(el.scrollHeight + 2, 128)}px`;
  }, [description]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canBegin) return;
    onSubmit({ description, explicitState: selectedState, minutes });
  };

  return (
    <div className={`checkin-page ${description ? 'has-words' : ''} w-full h-full px-4 py-1 animate-fade-in flex flex-col justify-evenly gap-3`}>
      <div className="text-center">
        <p className="text-[13px] text-stone-500">{greeting(now.getHours())}</p>
        <h1 className="font-display text-[26px] leading-tight text-amber-950">How are you feeling?</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {/* One clean dropdown; the phone shows its own picker. Beside it, the session length (5, 10 or 20 minutes) */}
        <div className="flex gap-2 max-[359px]:gap-1.5">
        <div className="relative flex-1 min-w-0">
          <label htmlFor="mood-select" className="sr-only">Choose a feeling</label>
          <select
            id="mood-select"
            value={selectedState ?? ''}
            onChange={e => setSelectedState((e.target.value || undefined) as EmotionalState | undefined)}
            className={`w-full h-12 pl-4 max-[359px]:pl-2.5 pr-10 max-[359px]:pr-8 rounded-2xl appearance-none bg-white/80 border border-orange-100 text-[16px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-400 ${selectedState ? 'text-stone-900' : 'text-stone-500'}`}
          >
            <option value="">Choose a feeling…</option>
            {MOODS.map(m => <option key={m.label} value={m.state}>{m.label}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 max-[359px]:right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 text-orange-500" />
        </div>
        <div className="relative shrink-0">
          <label htmlFor="length-select" className="sr-only">Session length</label>
          <select
            id="length-select"
            value={minutes}
            onChange={e => { const m = Number(e.target.value) as SessionMinutes; setMinutes(m); saveMinutes(m); }}
            className="h-12 pl-3 max-[359px]:pl-2 pr-8 max-[359px]:pr-6 rounded-2xl appearance-none bg-white/80 border border-orange-100 text-[16px] text-stone-900 cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            {LENGTHS.map(m => <option key={m} value={m}>{m} min</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 max-[359px]:right-1.5 top-1/2 -translate-y-1/2 w-4 h-4 text-orange-500" />
        </div>
        </div>

        <label htmlFor="mood-description-input" className="sr-only">Anything else on your mind? (optional)</label>
        <div className="relative">
        <textarea
          id="mood-description-input"
          ref={box}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          enterKeyHint="go"
          rows={2}
          placeholder={listening ? 'Listening… say how you feel' : canSpeak ? 'Or type or say it in your own words (optional)' : 'Or say it in your own words (optional)'}
          className={`w-full ${canSpeak ? 'pl-4 pr-14' : 'px-4'} py-2.5 rounded-2xl bg-white/80 border border-orange-100 text-[15px] text-stone-800 placeholder-stone-400 resize-none block leading-snug focus:outline-none focus:ring-2 focus:ring-orange-400`}
        />
        {canSpeak && (
          <button
            type="button"
            id="speak-btn"
            onClick={onMic}
            disabled={isLoading}
            aria-label={listening ? 'Stop listening' : 'Speak instead of typing'}
            aria-pressed={listening}
            className={`absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-all duration-300 ${listening ? 'mood-chip-on text-white animate-pulse' : 'bg-orange-50 border border-orange-200 text-orange-700'}`}
          >
            {listening ? <Square className="w-4 h-4" /> : <Mic className="w-5 h-5" />}
          </button>
        )}
        </div>

        <button
          type="submit"
          disabled={!canBegin}
          className="futuristic-btn w-full flex items-center justify-center gap-2 h-12 rounded-2xl font-display text-[17px] text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Preparing your session…' : <>Begin your {minutes} minutes <ChevronRight className="w-5 h-5" /></>}
        </button>

        <p className="text-center text-[12px] text-stone-500" aria-live="polite">
          {speechNote || <>For relaxation and wellness only. This is <strong className="font-semibold">not</strong> a health service.</>}
        </p>
      </form>

      <button
        type="button"
        onClick={onQuickReset}
        className="mx-auto flex items-center gap-1.5 min-h-10 -my-2.5 text-[14px] text-orange-700 cursor-pointer hover:underline"
      >
        <Wind className="w-4 h-4" /> Short on time? Try a 60-second reset
      </button>

      {installTip}

      {askSpeech && (
        <div className="fixed inset-0 z-40 flex items-center justify-center px-5 bg-stone-900/30" role="dialog" aria-modal="true" aria-labelledby="speech-title">
          <div className="rounded-3xl bg-white p-5 space-y-3 text-center shadow-xl max-w-sm">
            <h2 id="speech-title" className="font-display text-[20px] text-amber-950">Say how you feel</h2>
            <p className="text-[14px] text-stone-700 leading-snug">Your phone turns your voice into words. On some phones the sound goes to Apple or Google to do this. PeMA never receives or keeps your voice, only the words, which are handled just like typed ones.</p>
            <button type="button" onClick={() => { agreeToSpeech(); setAskSpeech(false); startListening(); }} className="futuristic-btn w-full h-12 rounded-2xl font-display text-[16px] text-white cursor-pointer">Start speaking</button>
            <button type="button" onClick={() => setAskSpeech(false)} className="w-full h-10 text-[14px] text-stone-600 cursor-pointer">Not now, I'll type</button>
          </div>
        </div>
      )}

      <p className="daily-reminder text-center text-[13px] italic font-serif text-stone-600 px-4">
        “{reminderFor(now)}”
      </p>
    </div>
  );
}
