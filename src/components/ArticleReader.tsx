import { useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { articlePages, type Article } from '../askDrasta';

// One of Drasta's articles in full, one short page at a time (no scrolling), with where it was first published.
export default function ArticleReader({ article, onBack }: { article: Article; onBack: () => void }) {
  // Shorter pages on shorter screens, so a page never runs under the menu
  // The first page also holds the title, so it is shorter than the rest
  const pages = useMemo(() => {
    const [first, rest] = window.innerHeight < 640 ? [38, 60] : window.innerHeight < 760 ? [60, 95] : [90, 125];
    return articlePages([...(article.fullText || []), ...(article.references || [])], rest, first);
  }, [article]);
  const last = pages.length - 1;
  // Opens where the person left off, kept only on this device
  const placeKey = `pema.read.${article.id}`;
  const [i, setPage] = useState(() => {
    try {
      const [at, of] = (localStorage.getItem(placeKey) || '').split('/').map(Number);
      return of === pages.length && at > 0 && at < of ? at : 0;
    } catch { return 0; }
  });
  const setI = (n: number) => {
    setPage(n);
    try { localStorage.setItem(placeKey, `${n}/${pages.length}`); } catch { /* storage unavailable: starts at page 1 next time */ }
  };
  const finish = () => {
    try { localStorage.removeItem(placeKey); } catch { /* storage unavailable */ }
    onBack();
  };
  return (
    <div className="space-y-2">
      <button type="button" onClick={onBack} className="flex items-center gap-1 py-3 -my-3 pr-3 text-[13px] text-orange-700 cursor-pointer"><ArrowLeft className="w-3.5 h-3.5" /> All articles</button>
      {i === 0 && (
        <div>
          <h3 className="font-display text-[18px] [@media(max-height:620px)]:text-[16px] text-stone-900 leading-tight">{article.title}</h3>
          {article.credit && <p className="text-[12px] text-stone-500 mt-0.5">{article.credit}</p>}
        </div>
      )}
      <div className="space-y-2 text-[15px] [@media(max-height:620px)]:text-[14px] text-stone-800 leading-snug" aria-live="polite">
        {pages[i]?.map((p, k) => <p key={k}>{p}</p>)}
      </div>
      {i === last && article.credit && <p className="text-[12px] text-stone-500">{article.credit}</p>}
      <div className="flex items-center gap-2 pt-1">
        <button type="button" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} aria-label="Previous page" className="w-11 h-11 rounded-2xl border border-orange-200 bg-white/80 flex items-center justify-center text-orange-700 disabled:opacity-40 cursor-pointer"><ChevronLeft className="w-5 h-5" /></button>
        <span className="flex-1 text-center text-[13px] text-stone-500">Page {i + 1} of {pages.length}</span>
        <button type="button" onClick={() => (i === last ? finish() : setI(i + 1))} aria-label={i === last ? 'Finish reading' : 'Next page'} className="futuristic-btn h-11 px-4 rounded-2xl flex items-center justify-center gap-1 text-white text-[15px] cursor-pointer">
          {i === last ? 'Done' : <>Next <ChevronRight className="w-4 h-4" /></>}
        </button>
      </div>
    </div>
  );
}
