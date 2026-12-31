import { useState, type FormEvent } from 'react';
import { BookOpen, ChevronLeft, ExternalLink, Lock, Play, X } from 'lucide-react';
import { ARTICLES, type Article } from '../askDrasta';
import { FILM_CODE, THOUGHT_VIDEOS } from '../content';
import { FEEDBACK_EMAIL } from '../links';
import ArticleReader from './ArticleReader';
import VideoPlayer from './VideoPlayer';

type Video = (typeof THOUGHT_VIDEOS)[number];

// The right code is asked for once while PeMA is open
let filmOpen = false;

// Drasta's articles and talks, on their own page under More (owner, 31 Dec 2026; "Articles" before that).
export default function ThoughtsPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'read' | 'watch'>('read');
  const [reading, setReading] = useState<Article | null>(null);
  const [video, setVideo] = useState<Video | null>(null);
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const card = 'block w-full rounded-2xl border border-orange-100 bg-white/70 p-3 [@media(max-height:620px)]:px-2.5 [@media(max-height:620px)]:py-1 text-left cursor-pointer';
  const needsCode = !!video?.locked && !filmOpen;

  const unlock = (e: FormEvent) => {
    e.preventDefault();
    if (code.trim().toLowerCase() !== FILM_CODE) { setWrong(true); return; }
    filmOpen = true;
    setCode('');
  };
  const back = () => { setVideo(null); setCode(''); setWrong(false); };

  return (
    <div className="h-full px-4 pt-3 pb-1 [@media(max-height:620px)]:pt-1">
      <div className={`glass-panel rounded-2xl p-4 [@media(max-height:620px)]:p-3 flex flex-col gap-3 [@media(max-height:620px)]:gap-1.5 ${reading ? 'h-full' : ''}`}>
        <div className="shrink-0 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-orange-600" />
          <h2 className="flex-1 font-display text-[18px] text-stone-900">Drasta's thoughts</h2>
          <button type="button" onClick={onClose} aria-label="Close Drasta's thoughts" className="p-3 -m-2 rounded-full text-stone-500 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>

        {!reading && !video && (
          <div className="shrink-0 grid grid-cols-2 gap-2">
            {(['read', 'watch'] as const).map(t => (
              <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t}
                className={`min-h-10 rounded-full text-[14px] cursor-pointer ${tab === t ? 'mood-chip-on text-white' : 'border border-orange-200 bg-white/80 text-orange-700'}`}>
                {t === 'read' ? 'Read' : 'Watch'}
              </button>
            ))}
          </div>
        )}

        {reading ? <ArticleReader article={reading} onBack={() => setReading(null)} /> : video ? (
          <>
            {needsCode ? (
              <form onSubmit={unlock} noValidate className="flex flex-col gap-2 text-center">
                <p className="text-[14px] text-stone-700">Enter the code to watch this film.</p>
                <input value={code} onChange={e => { setCode(e.target.value); setWrong(false); }} type="text" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={30} aria-label="Film code"
                  className="h-12 w-full rounded-2xl border-2 border-orange-200 bg-white text-center text-lg text-stone-900 focus:border-orange-700 focus:outline-none" />
                {wrong && <p role="alert" className="text-[13px] font-semibold text-orange-700">That code is not right. Please try again.</p>}
                <button type="submit" className="min-h-11 rounded-2xl bg-stone-900 text-white text-[15px] font-semibold cursor-pointer">Watch</button>
                {FEEDBACK_EMAIL && <a href={`mailto:${FEEDBACK_EMAIL}?subject=PeMA%20film%20code`} className="py-2 text-[14px] text-orange-700 underline underline-offset-2">Email Drasta for the code</a>}
              </form>
            ) : <VideoPlayer video={video} />}
            <p className="text-[14px] text-stone-900 text-center">{video.title}</p>
            {!needsCode && <p className="text-[12px] text-stone-500 text-center">{video.file ? `In Drasta's voice. ${video.credit ?? ''}` : 'Plays from YouTube. Tap play if it does not start.'}</p>}
            <button type="button" onClick={back} className="self-center flex items-center gap-1 px-4 min-h-10 rounded-full border border-orange-200 bg-white/80 text-[14px] text-orange-700 cursor-pointer">
              <ChevronLeft className="w-4 h-4" /> All videos
            </button>
          </>
        ) : tab === 'read' ? ARTICLES.map(a => {
          const inner = (
            <>
              <span className="flex items-center gap-1 font-display text-[16px] [@media(max-height:620px)]:text-[14px] leading-tight text-stone-900">{a.title} {a.url && <ExternalLink className="w-3.5 h-3.5 shrink-0 text-orange-600" />}</span>
              <span className="block text-[13px] text-stone-500 [@media(max-height:620px)]:hidden">{a.publication}, {a.date}</span>
              <span className="block text-[13px] text-orange-700 mt-0.5">{a.fullText ? 'Read it here' : "Read it on the paper's website"}</span>
            </>
          );
          return a.fullText
            ? <button key={a.id} type="button" onClick={() => setReading(a)} className={card}>{inner}</button>
            : <a key={a.id} href={a.url} target="_blank" rel="noopener noreferrer" className={card}>{inner}</a>;
        }) : THOUGHT_VIDEOS.map(v => (
          <button key={v.id} type="button" onClick={() => setVideo(v)} className={`${card} flex items-center gap-2.5`}>
            <span aria-hidden className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center mood-chip-on">
              {v.locked ? <Lock className="w-4 h-4 text-white" /> : <Play className="w-4 h-4 text-white" />}
            </span>
            <span className="min-w-0">
              <span className="block font-display text-[15px] [@media(max-height:620px)]:text-[14px] leading-tight text-stone-900">{v.title}</span>
              <span className="block text-[12px] text-stone-500">{v.duration}{v.locked && ' · needs a code'}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
