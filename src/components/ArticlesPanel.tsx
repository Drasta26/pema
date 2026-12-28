import { useState } from 'react';
import { BookOpen, ExternalLink, X } from 'lucide-react';
import { ARTICLES, type Article } from '../askDrasta';
import ArticleReader from './ArticleReader';

// Drasta's articles, on their own page under More (owner, 28 Dec; they used to sit below the question box in Ask).
export default function ArticlesPanel({ onClose }: { onClose: () => void }) {
  const [reading, setReading] = useState<Article | null>(null);
  const card = 'block w-full rounded-2xl border border-orange-100 bg-white/70 p-3 text-left cursor-pointer';
  return (
    <div className="h-full px-4 pt-3 pb-1 [@media(max-height:620px)]:pt-1">
      <div className={`glass-panel rounded-2xl p-4 [@media(max-height:620px)]:p-3 flex flex-col gap-3 [@media(max-height:620px)]:gap-2 ${reading ? 'h-full' : ''}`}>
        <div className="shrink-0 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-orange-600" />
          <h2 className="flex-1 font-display text-[18px] text-stone-900">Articles</h2>
          <button type="button" onClick={onClose} aria-label="Close articles" className="p-3 -m-2 rounded-full text-stone-500 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        {reading ? <ArticleReader article={reading} onBack={() => setReading(null)} /> : ARTICLES.map(a => {
          const inner = (
            <>
              <span className="flex items-center gap-1 font-display text-[16px] text-stone-900">{a.title} {a.url && <ExternalLink className="w-3.5 h-3.5 shrink-0 text-orange-600" />}</span>
              <span className="block text-[13px] text-stone-500">{a.publication}, {a.date}</span>
              <span className="block text-[13px] text-orange-700 mt-0.5">{a.fullText ? 'Read it here' : "Read it on the paper's website"}</span>
            </>
          );
          return a.fullText
            ? <button key={a.id} type="button" onClick={() => setReading(a)} className={card}>{inner}</button>
            : <a key={a.id} href={a.url} target="_blank" rel="noopener noreferrer" className={card}>{inner}</a>;
        })}
      </div>
    </div>
  );
}
