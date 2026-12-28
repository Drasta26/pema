import { useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { fillPages, wordCount, type Article } from '../askDrasta';
import { PageNav, useMeasured } from './Pages';

const TEXT = 'space-y-2 text-[15px] [@media(max-height:620px)]:text-[14px] text-stone-800 leading-snug';

// One of Drasta's articles in full, one page at a time (no scrolling), with where it was first published.
// Each page is filled to the space it really has on this screen, so a page never runs under the menu.
export default function ArticleReader({ article, onBack, backLabel = 'All articles' }: { article: Article; onBack: () => void; backLabel?: string }) {
  const paragraphs = useMemo(() => [...(article.fullText || []), ...(article.references || [])], [article]);
  const area = useRef<HTMLDivElement>(null);
  const rulerTitle = useRef<HTMLDivElement>(null);
  const rulerText = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<string[][]>([]);

  // Opens where the person left off, kept only on this device as the number of words before the page,
  // so the place holds when the screen or text size changes. "3/19" (page of pages) is the older form.
  const placeKey = `pema.read.${article.id}`;
  const [place, setPlace] = useState(() => {
    try {
      const saved = localStorage.getItem(placeKey) || '';
      if (saved.startsWith('w')) return Number(saved.slice(1)) || 0;
      const [at, of] = saved.split('/').map(Number);
      return at > 0 && at < of ? Math.round((at / of) * wordCount(paragraphs.join(' '))) : 0;
    } catch { return 0; }
  });

  useMeasured(area, () => {
    const room = area.current?.clientHeight ?? 0;
    const title = rulerTitle.current, text = rulerText.current;
    if (!room || !title || !text) return;
    setPages(fillPages(paragraphs, (page, first) => {
      text.replaceChildren(...page.map(p => Object.assign(document.createElement('p'), { textContent: p })));
      return text.offsetHeight + (first ? title.offsetHeight : 0) <= room;
    }));
    text.replaceChildren();
  });

  const starts = pages.reduce<number[]>((all, page) => [...all, all[all.length - 1] + wordCount(page.join(' '))], [0]).slice(0, -1);
  const i = Math.max(0, starts.filter(s => s <= place).length - 1);
  const setPage = (n: number) => {
    setPlace(starts[n]);
    try { localStorage.setItem(placeKey, `w${starts[n]}`); } catch { /* storage unavailable: starts at page 1 next time */ }
  };
  const finish = () => {
    try { localStorage.removeItem(placeKey); } catch { /* storage unavailable */ }
    onBack();
  };
  const title = (
    <>
      <h3 className="font-display text-[18px] [@media(max-height:620px)]:text-[16px] text-stone-900 leading-tight">{article.title}</h3>
      {article.credit && <p className="text-[12px] text-stone-500 mt-1">{article.credit}</p>}
    </>
  );
  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2">
      <button type="button" onClick={onBack} className="shrink-0 self-start flex items-center gap-1 py-3 -my-3 pr-3 text-[13px] text-orange-700 cursor-pointer"><ArrowLeft className="w-3.5 h-3.5" /> {backLabel}</button>
      <div ref={area} className="relative flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {i === 0 && <div className="pt-1 pb-2">{title}</div>}
        <div className={TEXT} aria-live="polite">
          {pages[i]?.map((p, k) => <p key={k}>{p}</p>)}
        </div>
        <div aria-hidden="true" className="invisible pointer-events-none absolute inset-x-0 top-0 h-0 overflow-hidden">
          <div ref={rulerTitle} className="pt-1 pb-2">{title}</div>
          <div ref={rulerText} className={TEXT} />
        </div>
      </div>
      <PageNav page={i} count={Math.max(1, pages.length)} onPage={setPage} onDone={finish} />
    </div>
  );
}
