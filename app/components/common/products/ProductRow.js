'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from './ProductCard';
import ProductCardSkeleton from './ProductCardSkeleton';

const ITEM = 'w-[46%] shrink-0 snap-start sm:w-[190px] lg:w-[210px]';

/**
 * A titled, horizontally scrolling row of product cards (home rows,
 * recommendations, sponsored). Cards stretch to the tallest one, so a
 * row is always even. Desktop gets arrow buttons; touch scrolls natively.
 */
export default function ProductRow({ title, subtitle, href, linkLabel = 'See all', products = [], loading = false, sponsored = false, onCardClick, className = '' }) {
  const scroller = useRef(null);
  const scrollBy = (dir) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' });
  };

  if (!loading && products.length === 0) return null;

  return (
    <section aria-label={title} className={`bg-white p-3 sm:p-4 ${className}`}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 truncate text-base font-bold text-gray-900 sm:text-lg">
            <span className="truncate">{title}</span>
            {sponsored && (
              <span className="shrink-0 rounded border border-gray-300 px-1 text-[10px] font-medium uppercase tracking-wide text-gray-500">Ad</span>
            )}
          </h2>
          {subtitle && <p className="truncate text-xs text-gray-500 sm:text-[13px]">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {href && (
            <Link href={href} className="rounded px-1 text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand">
              {linkLabel}
            </Link>
          )}
          <div className="hidden gap-1 md:flex">
            <button type="button" onClick={() => scrollBy(-1)} aria-label={`Scroll ${title} left`} className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-300 text-gray-700 hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-brand">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => scrollBy(1)} aria-label={`Scroll ${title} right`} className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-300 text-gray-700 hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-brand">
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div ref={scroller} className="flex snap-x gap-3 overflow-x-auto pb-1 [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => <div key={i} className={ITEM}><ProductCardSkeleton /></div>)
          : products.map((product, i) => (
            <div key={`${product._id}-${product.sku || ''}`} className={ITEM}>
              <ProductCard product={product} onCardClick={(p) => onCardClick?.(p, i + 1)} />
            </div>
          ))}
      </div>
    </section>
  );
}
