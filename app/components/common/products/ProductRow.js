'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from './ProductCard';
import ProductCardSkeleton from './ProductCardSkeleton';

// Whole cards per screen, by the width of the row itself (not the window).
const ITEM = 'shrink-0 snap-start w-[calc((100%-(var(--per)-1)*var(--gap))/var(--per))]';
const PER = '[--gap:12px] [--per:2.2] @md:[--per:3.2] @2xl:[--gap:16px] @2xl:[--per:4] @4xl:[--per:5] @6xl:[--per:6] @[90rem]:[--per:7]';

/** Which page of a sideways-scrolling row is in view: { page, pages }. */
function usePages(ref, count) {
  const [state, setState] = useState({ page: 1, pages: 1 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let frame = 0;
    const sync = () => {
      const pages = Math.max(1, Math.ceil((el.scrollWidth - 8) / el.clientWidth));
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      const page = atEnd ? pages : Math.min(pages, Math.round(el.scrollLeft / el.clientWidth) + 1);
      setState((s) => (s.page === page && s.pages === pages ? s : { page, pages }));
    };
    const later = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(sync); };
    sync();
    el.addEventListener('scroll', later, { passive: true });
    const ro = new ResizeObserver(later);
    ro.observe(el);
    return () => { el.removeEventListener('scroll', later); ro.disconnect(); cancelAnimationFrame(frame); };
  }, [ref, count]);
  return state;
}

/**
 * A titled row of product cards that moves sideways a page at a time
 * (recommendations, deals, sponsored). Whole cards fit the width; arrows on
 * larger screens, swipe on touch.
 */
export default function ProductRow({ title, subtitle, href, linkLabel = 'See all', products = [], loading = false, sponsored = false, onCardClick, className = '' }) {
  const scroller = useRef(null);
  const { page, pages } = usePages(scroller, loading ? 0 : products.length);
  const turn = (dir) => {
    const el = scroller.current;
    if (el) el.scrollTo({ left: Math.max(0, (page - 1 + dir)) * (el.clientWidth + 16), behavior: 'smooth' });
  };

  if (!loading && products.length === 0) return null;
  const note = sponsored ? (/sponsored/i.test(title) ? '' : 'Sponsored') : subtitle; // said once
  const arrow = 'btn-plain h-9 w-9 disabled:border-gray-200 disabled:bg-white disabled:text-gray-300 disabled:shadow-none';

  return (
    <section aria-label={title} className={`card @container p-3.5 sm:p-5 ${className}`}>
      <div className="mb-3.5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-gray-900 sm:text-lg">{title}</h2>
          {note && <p className="truncate text-xs text-gray-600 sm:text-[13px]">{note}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {href && <Link href={href} className="text-sm font-semibold text-brand hover:underline">{linkLabel}</Link>}
          {pages > 1 && (
            <div className="hidden items-center gap-2 md:flex">
              <span className="text-xs text-gray-600" aria-live="polite">Page {page} of {pages}</span>
              <button type="button" onClick={() => turn(-1)} disabled={page <= 1} aria-label={`${title}: previous page`} className={arrow}>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => turn(1)} disabled={page >= pages} aria-label={`${title}: next page`} className={arrow}>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div ref={scroller} className={`flex snap-x gap-[var(--gap)] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${PER}`}>
        {loading
          ? Array.from({ length: 7 }).map((_, i) => <div key={i} className={ITEM}><ProductCardSkeleton framed={false} /></div>)
          : products.map((product, i) => (
            <div key={`${product._id}-${product.sku || ''}`} className={ITEM}>
              <ProductCard product={product} framed={false} onCardClick={(p) => onCardClick?.(p, i + 1)} />
            </div>
          ))}
      </div>
    </section>
  );
}
