import { useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, Loader2, Send, Square, Volume2 } from 'lucide-react';
import { ARTICLES, ASK_MAX_CHARS, asksLeft, countAsk, type Article } from '../askDrasta';
import ArticleReader from './ArticleReader';
import { askDrasta, askVoice, type AskAnswer } from '../claudeService';
import { detectCrisis } from '../safety';
import { unlockAudio } from '../audioUnlock';
import { playLine, type PlayingLine } from '../voicePlayer';

const KEY = 'pema.ask';

// Ask Drasta: questions about PeMA and Drasta's articles only. Text first; Drasta's voice only on tap.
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

  useEffect(() => () => playing.current?.stop(), []);

  const submit = async () => {
    const q = question.trim();
    if (!q || busy || left <= 0) return;
    // Checked on the device first, so crisis words are never sent anywhere
    if (detectCrisis(q)) { onCrisis(); return; }
    setBusy(true); setError(''); setResult(null); stopVoice();
    try {
      const a = await askDrasta(q);
      localStorage.setItem(KEY, countAsk(localStorage.getItem(KEY)));
      setLeft(asksLeft(localStorage.getItem(KEY)));
      setResult(a);
    } catch (err: any) {
      if (err?.name === 'CrisisSignal') { onCrisis(); return; }
      setError("Sorry, I couldn't answer just now. Please try again in a little while.");
    } finally {
      setBusy(false);
    }
  };

  function stopVoice() {
    playing.current?.stop();
    playing.current = null;
    setVoice('idle');
  }

  const hear = async () => {
    if (!result?.voiceId) return;
    if (voice !== 'idle') { stopVoice(); return; }
    unlockAudio();
    setVoice('loading');
    const id = await askVoice(result.voiceId);
    const line = id ? await playLine(id, () => { playing.current = null; setVoice('idle'); }) : null;
    if (!line) { setVoice('idle'); return; }
    playing.current = line;
    setVoice('playing');
  };

  return (
    <div className="px-4 pt-3 [@media(max-height:780px)]:pt-1">
      <div className="glass-panel rounded-2xl p-4 space-y-3 [@media(max-height:780px)]:p-3 [@media(max-height:780px)]:space-y-2">
        <div className="flex items-center gap-2">
          <h2 className="flex-1 font-display text-[18px] text-stone-900">{reading ? "Drasta's articles" : 'Ask'}</h2>
        </div>
        {reading ? <ArticleReader article={reading} onBack={() => setReading(null)} /> : <>
        <p className="text-[14px] text-stone-600 [@media(max-height:620px)]:hidden">Ask about meditation practice, Drasta's articles or using PeMA. Short answers, from those only.</p>

        <form onSubmit={e => { e.preventDefault(); submit(); }} className="flex gap-2">
          <input
            value={question}
            onChange={e => setQuestion(e.target.value.slice(0, ASK_MAX_CHARS))}
            placeholder="e.g. Where should I start?"
            aria-label="Your question"
            className="flex-1 min-w-0 h-11 rounded-2xl border border-orange-200 bg-white/80 px-3 text-[15px] text-stone-800 outline-none focus:border-orange-400"
          />
          <button type="submit" disabled={busy || !question.trim() || left <= 0} aria-label="Ask" className="futuristic-btn w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center text-white disabled:opacity-50 cursor-pointer">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>

        {result && (
          <div className="rounded-2xl border border-orange-100 bg-white/70 p-3 space-y-2" aria-live="polite">
            <p className="text-[15px] [@media(max-height:620px)]:text-[14px] text-stone-800 leading-snug">{result.answer}</p>
            {result.source && !result.source.url && <p className="text-[13px] text-orange-700">From "{result.source.title}", {result.source.publication}</p>}
            {result.source?.url && (
              <a href={result.source.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[13px] text-orange-700">
                From "{result.source.title}", {result.source.publication} <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button type="button" onClick={() => { stopVoice(); setResult(null); setQuestion(''); }} className="block text-[13px] text-stone-500 underline cursor-pointer">Clear and see the articles</button>
            {result.voiceId && !result.refused && (
              <button type="button" onClick={hear} className="h-10 px-3 rounded-2xl border border-orange-200 bg-white/80 flex items-center gap-2 text-[14px] text-orange-700 cursor-pointer">
                {voice === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : voice === 'playing' ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {voice === 'playing' ? 'Stop' : 'Hear Drasta'}
              </button>
            )}
          </div>
        )}
        {error && <p className="text-[14px] text-orange-700">{error}</p>}
        {!result && <h3 className="flex items-center gap-1.5 pt-1 font-display text-[15px] text-stone-700 [@media(max-height:620px)]:hidden"><BookOpen className="w-4 h-4 text-orange-600" /> Drasta's articles</h3>}
        {!result && ARTICLES.map(a => {
          const inner = (
            <>
              <span className="flex items-center gap-1 font-display text-[16px] [@media(max-height:620px)]:text-[15px] text-stone-900">{a.title} {a.url && <ExternalLink className="w-3.5 h-3.5 shrink-0 text-orange-600" />}</span>
              <span className="block text-[13px] text-stone-500 [@media(max-height:620px)]:text-[12px]">{a.publication}, {a.date}</span>
            </>
          );
          const box = 'block rounded-2xl border border-orange-100 bg-white/70 p-3 [@media(max-height:620px)]:py-1.5';
          if (a.fullText) return <button key={a.id} type="button" onClick={() => setReading(a)} className={`${box} w-full text-left cursor-pointer`}>{inner}<span className="block text-[13px] text-orange-700 mt-0.5 [@media(max-height:620px)]:hidden">Read it here</span></button>;
          return a.url
            ? <a key={a.id} href={a.url} target="_blank" rel="noopener noreferrer" className={box}>{inner}</a>
            : <div key={a.id} className={box}>{inner}</div>;
        })}

        <p className="text-[12px] text-stone-500">
          {left > 0 ? `${left} question${left === 1 ? '' : 's'} left today. ` : 'No questions left today. Please come back tomorrow. '}
          Questions go to an AI and are not stored. This is not medical or therapy advice.
        </p>
        </>}
      </div>
    </div>
  );
}
