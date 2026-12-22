import { useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, Loader2, Mic, Send, Square, Volume2 } from 'lucide-react';
import { ARTICLES, ASK_HISTORY_ANSWER_CHARS, ASK_HISTORY_TURNS, ASK_MAX_CHARS, asksLeft, countAsk, type Article, type AskTurn } from '../askDrasta';
import { markTight } from './Pages';
import ArticleReader from './ArticleReader';
import { askDrasta, askVoice, type AskAnswer } from '../claudeService';
import { detectCrisis } from '../safety';
import { unlockAudio } from '../audioUnlock';
import { playLine, type PlayingLine } from '../voicePlayer';
import { agreeToSpeech, listen, speechAgreed, speechSupported, type Listening } from '../speech';

const KEY = 'pema.ask';

// Ask Drasta: questions about PeMA and Drasta's articles only. Typed questions get text, with Drasta's voice on tap.
// Owner (20 Dec): people can also just talk. A spoken question gets a short, natural spoken answer in Drasta's
// conversational voice, then Ask listens again, like a conversation, until the person ends it.
// Shown as its own page from the bottom menu (owner, 20 Dec: Ask in the centre of the menu, after Practise).
export default function AskPanel({ onCrisis }: { onCrisis: () => void }) {
  const [question, setQuestion] = useState('');
  const [left, setLeft] = useState(() => asksLeft(localStorage.getItem(KEY)));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AskAnswer | null>(null);
  const [error, setError] = useState('');
  const [voice, setVoice] = useState<'idle' | 'loading' | 'playing'>('idle');
  const playing = useRef<PlayingLine | null>(null);
  const [reading, setReading] = useState<Article | null>(null);

  // Talking to Ask
  const canSpeak = speechSupported();
  const [talking, setTalking] = useState(false);     // in a spoken conversation
  const [listening, setListening] = useState(false);
  const [askSpeech, setAskSpeech] = useState(false);
  const [note, setNote] = useState('');
  const ear = useRef<Listening | null>(null);
  const turns = useRef<AskTurn[]>([]);
  const talkingRef = useRef(false);
  talkingRef.current = talking;
  useEffect(() => () => { ear.current?.cancel(); playing.current?.stop(); }, []);

  function stopVoice() {
    playing.current?.stop();
    playing.current = null;
    setVoice('idle');
  }

  const endTalk = () => {
    ear.current?.cancel();
    ear.current = null;
    setListening(false);
    setTalking(false);
    stopVoice();
    turns.current = [];
  };

  // Plays an answer in Drasta's natural, conversational voice. then: what to do when it finishes.
  const speak = async (voiceId: string, then?: () => void) => {
    setVoice('loading');
    const id = await askVoice(voiceId);
    const line = id ? await playLine(id, () => { playing.current = null; setVoice('idle'); then?.(); }, { natural: true }) : null;
    if (!line) { setVoice('idle'); return false; }
    playing.current = line;
    setVoice(line.blocked ? 'idle' : 'playing');
    return !line.blocked;
  };

  const submit = async (text = question, spoken = false) => {
    const q = text.trim();
    if (!q || busy || left <= 0) return;
    // Checked on the device first, so crisis words are never sent anywhere
    if (detectCrisis(q)) { endTalk(); onCrisis(); return; }
    setBusy(true); setError(''); setNote(''); setResult(null); stopVoice();
    try {
      const a = await askDrasta(q, spoken ? { spoken: true, history: turns.current } : {});
      localStorage.setItem(KEY, countAsk(localStorage.getItem(KEY)));
      const nowLeft = asksLeft(localStorage.getItem(KEY));
      setLeft(nowLeft);
      setResult(a);
      if (!spoken) return;
      if (a.refused || !a.voiceId) { setTalking(false); turns.current = []; return; }
      turns.current = [...turns.current, { q, a: a.answer.slice(0, ASK_HISTORY_ANSWER_CHARS) }].slice(-ASK_HISTORY_TURNS);
      // After Drasta has answered, listen again so the person can simply carry on talking
      const ok = await speak(a.voiceId, () => { if (talkingRef.current && nowLeft > 0) startListening(true); else setTalking(false); });
      if (!ok) setNote('Tap Hear Drasta to hear the answer, or the microphone to say more.');
    } catch (err: any) {
      if (err?.name === 'CrisisSignal') { endTalk(); onCrisis(); return; }
      setTalking(false);
      setError("Sorry, I couldn't answer just now. Please try again in a little while.");
    } finally {
      setBusy(false);
    }
  };

  // again: listening started by itself after an answer, so a silence just ends the conversation quietly
  function startListening(again = false) {
    if (!again) unlockAudio();   // inside the tap, so Drasta's answer can play by itself
    setNote('');
    setTalking(true);
    setListening(true);
    ear.current = listen(
      t => setQuestion(t.slice(0, ASK_MAX_CHARS)),
      (t, problem) => {
        setListening(false);
        ear.current = null;
        if (t) { setQuestion(t.slice(0, ASK_MAX_CHARS)); submit(t.slice(0, ASK_MAX_CHARS), true); return; }
        setTalking(false);
        setNote(again ? 'Tap the microphone to say more.' : problem);
      },
    );
    if (!ear.current) { setListening(false); setTalking(false); }
  }

  const onMic = () => {
    if (listening) { ear.current?.stop(); return; }
    if (talking) { endTalk(); return; }
    if (left <= 0 || busy) return;
    if (!speechAgreed()) { setAskSpeech(true); return; }
    stopVoice();
    startListening();
  };

  const hear = async () => {
    if (!result?.voiceId) return;
    if (voice !== 'idle') { stopVoice(); return; }
    unlockAudio();
    await speak(result.voiceId);
  };

  return (
    <>
    {/* Tightens by the space this page really has, not by screen size: on an iPhone in the browser the card used to
        run under the menu and cut off the note (owner, 22 Dec). Scrolls only if large text still does not fit. */}
    <div className="h-full [container-type:size]">
    <div className="h-full px-4 pt-3 pb-1 [@container_(max-height:600px)]:pt-1">
      <div ref={markTight} className={`group glass-panel rounded-2xl flex flex-col ${reading ? 'h-full' : 'max-h-full overflow-y-auto overscroll-contain'} p-4 gap-3 [@container_(max-height:600px)]:p-3 [@container_(max-height:600px)]:gap-2 [@container_(max-height:440px)]:p-2.5 [@container_(max-height:440px)]:gap-1.5`}>
        <div className="flex items-center gap-2">
          <h2 className="flex-1 font-display text-[18px] text-stone-900">{reading ? "Drasta's articles" : 'Ask'}</h2>
        </div>
        {reading ? <ArticleReader article={reading} onBack={() => setReading(null)} /> : <>
        {/* The introduction gives way to the answer */}
        {!result && <p className="text-[14px] text-stone-600 group-data-[tight]:hidden [@container_(max-height:470px)]:hidden">Ask about meditation practice, Drasta's articles or using PeMA.<span className="[@container_(max-height:505px)]:hidden"> Type, or tap the microphone and just talk.</span></p>}

        <form onSubmit={e => { e.preventDefault(); endTalk(); submit(); }} className="flex gap-2">
          <input
            value={question}
            onChange={e => setQuestion(e.target.value.slice(0, ASK_MAX_CHARS))}
            placeholder={listening ? 'Listening…' : 'e.g. Where should I start?'}
            aria-label="Your question"
            className="flex-1 min-w-0 h-11 rounded-2xl border border-orange-200 bg-white/80 px-3 text-[15px] text-stone-800 outline-none focus:border-orange-400"
          />
          {canSpeak && (
            <button
              type="button"
              onClick={onMic}
              disabled={!talking && (busy || left <= 0)}
              aria-label={listening ? 'Stop listening' : talking ? 'End the conversation' : 'Talk instead of typing'}
              aria-pressed={talking}
              className={`w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center cursor-pointer disabled:opacity-50 ${listening ? 'mood-chip-on text-white animate-pulse' : talking ? 'mood-chip-on text-white' : 'bg-orange-50 border border-orange-200 text-orange-700'}`}
            >
              {talking && !listening ? <Square className="w-4 h-4" /> : <Mic className="w-5 h-5" />}
            </button>
          )}
          <button type="submit" disabled={busy || !question.trim() || left <= 0} aria-label="Ask" className="futuristic-btn w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center text-white disabled:opacity-50 cursor-pointer">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>

        {result && (
          <div className="min-h-40 flex flex-col gap-2 rounded-2xl border border-orange-100 bg-white/70 p-3" aria-live="polite">
            {/* A very long answer scrolls inside its card, so the buttons under it are always in view */}
            <p className="min-h-0 overflow-y-auto overscroll-contain text-[15px] [@container_(max-height:505px)]:text-[14px] text-stone-800 leading-snug pb-3 -mb-2 [mask-image:linear-gradient(to_bottom,black_calc(100%-14px),transparent)]">{result.answer}</p>
            {result.source && !result.source.url && <p className="text-[13px] text-orange-700">From "{result.source.title}", {result.source.publication}</p>}
            {result.source?.url && (
              <a href={result.source.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 py-3 -my-3 text-[13px] text-orange-700">
                From "{result.source.title}", {result.source.publication} <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <div className="shrink-0 flex items-center justify-between gap-2">
              {result.voiceId && !result.refused && (
                <button type="button" onClick={hear} className="h-10 px-3 whitespace-nowrap rounded-2xl border border-orange-200 bg-white/80 flex items-center gap-2 text-[14px] text-orange-700 cursor-pointer">
                  {voice === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : voice === 'playing' ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  {voice === 'playing' ? 'Stop' : voice === 'loading' ? 'Getting the voice ready…' : 'Hear Drasta'}
                </button>
              )}
              <button type="button" onClick={() => { endTalk(); setResult(null); setQuestion(''); }} className="shrink-0 min-h-10 text-[13px] text-stone-500 underline cursor-pointer">{voice === 'loading' ? 'Clear' : 'See the articles'}</button>
            </div>
          </div>
        )}
        {talking && <p className="text-[13px] text-orange-700" aria-live="polite">{listening ? 'Listening… speak when you are ready.' : busy ? 'Drasta is thinking…' : voice !== 'idle' ? 'Drasta is answering. Then you can carry on talking.' : ''} <button type="button" onClick={endTalk} className="py-3 -my-3 px-2 underline text-stone-500 cursor-pointer">End</button></p>}
        {note && <p className="text-[13px] text-stone-600">{note}</p>}
        {error && <p className="text-[14px] text-orange-700">{error}</p>}
        {!result && <h3 className="flex items-center gap-1.5 pt-1 font-display text-[15px] text-stone-700 [@container_(max-height:470px)]:hidden"><BookOpen className="w-4 h-4 text-orange-600" /> Drasta's articles</h3>}
        {!result && ARTICLES.map(a => {
          const inner = (
            <>
              <span className="flex items-center gap-1 font-display text-[16px] [@container_(max-height:470px)]:text-[15px] text-stone-900">{a.title} {a.url && <ExternalLink className="w-3.5 h-3.5 shrink-0 text-orange-600" />}</span>
              <span className="block text-[13px] text-stone-500 [@container_(max-height:470px)]:text-[12px]">{a.publication}, {a.date}{a.fullText && <span className="hidden [@container_(max-height:600px)]:inline text-orange-700"> · Read it here</span>}</span>
            </>
          );
          const box = 'block rounded-2xl border border-orange-100 bg-white/70 p-3 group-data-[tight]:py-1.5 [@container_(max-height:600px)]:py-2 [@container_(max-height:505px)]:py-1.5';
          if (a.fullText) return <button key={a.id} type="button" onClick={() => setReading(a)} className={`${box} w-full text-left cursor-pointer`}>{inner}<span className="block text-[13px] text-orange-700 mt-0.5 [@container_(max-height:600px)]:hidden">Read it here</span></button>;
          return a.url
            ? <a key={a.id} href={a.url} target="_blank" rel="noopener noreferrer" className={box}>{inner}</a>
            : <div key={a.id} className={box}>{inner}</div>;
        })}

        <p className={`text-[12px] text-stone-500 ${result || talking || error ? '[@container_(max-height:600px)]:hidden' : ''}`}>
          {left > 0 ? `${left} question${left === 1 ? '' : 's'} left today. ` : 'No questions left today. Please come back tomorrow. '}
          Questions go to an AI and are not stored. This is not medical or therapy advice.
        </p>
        </>}
      </div>
    </div>
    </div>
      {askSpeech && (
        <div className="fixed inset-0 z-40 flex items-center justify-center px-5 bg-stone-900/30" role="dialog" aria-modal="true" aria-labelledby="ask-speech-title">
          <div className="rounded-3xl bg-white p-5 space-y-3 text-center shadow-xl max-w-sm">
            <h2 id="ask-speech-title" className="font-display text-[20px] text-amber-950">Talk to Drasta</h2>
            <p className="text-[14px] text-stone-700 leading-snug">Your phone turns your voice into words. On some phones the sound goes to Apple or Google to do this. PeMA never receives or keeps your voice, only the words, which are handled just like typed ones.</p>
            <button type="button" onClick={() => { agreeToSpeech(); setAskSpeech(false); stopVoice(); startListening(); }} className="futuristic-btn w-full h-12 rounded-2xl font-display text-[16px] text-white cursor-pointer">Start talking</button>
            <button type="button" onClick={() => setAskSpeech(false)} className="w-full h-10 text-[14px] text-stone-600 cursor-pointer">Not now, I'll type</button>
          </div>
        </div>
      )}
    </>
  );
}
