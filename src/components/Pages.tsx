import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// Reading one page at a time (owner's rule: no scrolling). The buttons stay in the same place on every page.
export function PageNav({ page, count, onPage, onDone }: { page: number; count: number; onPage: (n: number) => void; onDone: () => void }) {
  const last = page >= count - 1;
  return (
    <div className="shrink-0 flex items-center gap-2 pt-1">
      <button type="button" onClick={() => onPage(Math.max(0, page - 1))} disabled={page === 0} aria-label="Previous page" className="w-11 h-11 rounded-2xl border border-orange-200 bg-white/80 flex items-center justify-center text-orange-700 disabled:opacity-40 cursor-pointer"><ChevronLeft className="w-5 h-5" /></button>
      <span className="flex-1 text-center text-[13px] text-stone-500">Page {page + 1} of {count}</span>
      <button type="button" onClick={() => (last ? onDone() : onPage(page + 1))} aria-label={last ? 'Finish reading' : 'Next page'} className="futuristic-btn h-11 px-4 rounded-2xl flex items-center justify-center gap-1 text-white text-[15px] cursor-pointer">
        {last ? 'Done' : <>Next <ChevronRight className="w-4 h-4" /></>}
      </button>
    </div>
  );
}

// For a page's `ref`: marks it `data-tight` when its content is taller than its space (for example with large text),
// so it can leave something out instead of running under the menu
export const markTight = (page: HTMLElement | null) => {
  if (!page) return;
  const check = () => {
    page.removeAttribute('data-tight');
    if (page.scrollHeight > page.clientHeight + 1) page.setAttribute('data-tight', '');
  };
  check();
  const changes = new MutationObserver(check);
  changes.observe(page, { childList: true, subtree: true });
  return () => changes.disconnect();
};

// Runs again whenever the space or the text size changes, and once the app's own fonts have loaded
export function useMeasured(ref: RefObject<HTMLElement | null>, measure: () => void) {
  useLayoutEffect(() => {
    let live = true;
    const run = () => { if (live) measure(); };
    run();
    document.fonts?.ready.then(run);
    const seen = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(run);
    if (ref.current) seen?.observe(ref.current);
    return () => { live = false; seen?.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

// Shares whole blocks out over as many pages as the space needs
export default function BlockPages({ blocks, onDone }: { blocks: ReactNode[]; onDone: () => void }) {
  const area = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const [starts, setStarts] = useState([0]);
  const [page, setPage] = useState(0);
  useMeasured(area, () => {
    const room = area.current?.clientHeight ?? 0;
    const rows = [...(ruler.current?.children ?? [])] as HTMLElement[];
    if (!room || !rows.length) return;
    const next = [0];
    rows.forEach((row, i) => {
      const first = next[next.length - 1];
      if (i > first && row.offsetTop + row.offsetHeight - rows[first].offsetTop > room) next.push(i);
    });
    setStarts(next);
    setPage(p => Math.min(p, next.length - 1));
  });
  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2">
      <div ref={area} className="relative flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <div className="space-y-2.5" aria-live="polite">{blocks.slice(starts[page], starts[page + 1])}</div>
        <div ref={ruler} aria-hidden="true" className="invisible pointer-events-none absolute inset-x-0 top-0 h-0 overflow-hidden space-y-2.5">{blocks}</div>
      </div>
      {starts.length > 1 && <PageNav page={page} count={starts.length} onPage={setPage} onDone={onDone} />}
    </div>
  );
}
