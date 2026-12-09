'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { IoIosArrowBack, IoIosArrowForward } from 'react-icons/io';
import ProductCard from '../common/products/ProductCard';
import ProductCardSkeleton from '../common/products/ProductCardSkeleton';

/**
 * A titled row of product cards that scrolls sideways (aisle pages).
 * Uses the shared ProductCard, so prices, delivery badges, "Sponsored"
 * labels and Add to cart behave the same as everywhere else.
 */
export default function ProductRow({ title, href, products = [], loading = false, onCardClick }) {
  const rowRef = useRef(null);
  const scroll = (direction) => {
    const row = rowRef.current;
    if (row) row.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: 'smooth' });
  };

  if (!loading && products.length === 0) return null;

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between gap-3 mb-3">
        {loading ? (
          <div className="h-5 w-40 bg-gray-200 rounded animate-pulse" />
        ) : (
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        )}
        {!loading && (
          <div className="flex items-center gap-2">
            {href && (
              <Link href={href} className="text-sm font-medium text-brand hover:underline">
                See all
              </Link>
            )}
            {products.length > 3 && (
              <>
                <button
                  type="button"
                  onClick={() => scroll(-1)}
                  aria-label={`Scroll ${title} back`}
                  className="hidden sm:flex p-1.5 rounded-full border border-gray-200 bg-white hover:bg-gray-50"
                >
                  <IoIosArrowBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scroll(1)}
                  aria-label={`Scroll ${title} forward`}
                  className="hidden sm:flex p-1.5 rounded-full border border-gray-200 bg-white hover:bg-gray-50"
                >
                  <IoIosArrowForward className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div ref={rowRef} className="flex gap-3 overflow-x-auto snap-x pb-2" style={{ scrollbarWidth: 'none' }}>
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="w-40 sm:w-44 shrink-0">
                <ProductCardSkeleton />
              </div>
            ))
          : products.map((product, i) => (
              <div key={`${product._id}-${product.sku || ''}`} className="w-40 sm:w-44 shrink-0 snap-start">
                <ProductCard product={product} onCardClick={onCardClick ? () => onCardClick(product, i) : undefined} />
              </div>
            ))}
      </div>
    </section>
  );
}
