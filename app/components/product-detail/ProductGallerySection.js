'use client';

import { useEffect, useRef, useState } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import S3Image from "@/app/shared/utils/S3Image";
import { LARGE_SIZES } from '@/app/shared/photo';

const arrow = 'absolute top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-800 shadow-md hover:border-gray-300';

/**
 * Product gallery.
 *  - Desktop: every photo as a scrollable thumbnail strip on the left, the
 *    main photo with hover zoom and previous/next buttons. Sticky while the
 *    info and buy-box columns scroll.
 *  - Phone/tablet: swipe between photos (scroll snap) with a counter and
 *    thumbnails below.
 */
const ProductGallerySection = ({ selectedImage, setSelectedImage, productData }) => {
  const images = productData?.images || [];
  const count = images.length;
  const title = productData?.title || 'Product';
  const current = images[selectedImage] || '';
  const [zoom, setZoom] = useState(null); // { x, y } in % while the pointer is over the photo
  const swipeRef = useRef(null);
  const settle = useRef(null);

  const go = (step) => count > 1 && setSelectedImage((selectedImage + step + count) % count);

  // Keep the phone carousel on the chosen photo (thumbnail tap, arrows).
  useEffect(() => {
    const el = swipeRef.current;
    const target = el?.children?.[selectedImage];
    if (target && Math.abs(el.scrollLeft - target.offsetLeft) > 4) {
      el.scrollTo({ left: target.offsetLeft, behavior: 'smooth' });
    }
  }, [selectedImage]);

  // After a swipe settles, select the photo in view.
  const onSwipe = () => {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const el = swipeRef.current;
      if (!el || !el.clientWidth) return;
      const i = Math.round(el.scrollLeft / el.clientWidth);
      if (i >= 0 && i < count && i !== selectedImage) setSelectedImage(i);
    }, 120);
  };
  useEffect(() => () => clearTimeout(settle.current), []);

  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };

  // A render helper, not a component: a component defined here would remount every render.
  const thumb = (img, i, className = '') => (
    <button
      key={`${img}-${i}`}
      type="button"
      onClick={() => setSelectedImage(i)}
      aria-label={`Photo ${i + 1} of ${count}`}
      aria-current={selectedImage === i ? 'true' : undefined}
      className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border bg-white ${className}
        ${selectedImage === i ? 'border-brand ring-1 ring-brand' : 'border-gray-200 hover:border-gray-400'}`}
    >
      <S3Image src={img} alt="" sizes="64px" className="h-full w-full object-contain" />
    </button>
  );

  if (!count) {
    return (
      <div className="lg:col-span-5">
        <div className="flex aspect-square items-center justify-center rounded-2xl bg-tile text-sm text-gray-600">
          No photo yet
        </div>
      </div>
    );
  }

  return (
    <div className="lg:col-span-5">
      <div className="lg:sticky lg:top-[calc(var(--header-h)+16px)]">
        {/* ── Desktop ─────────────────────────────────────────────── */}
        <div className="hidden items-start gap-3 lg:flex">
          {count > 1 && (
            <div className="flex max-h-[560px] shrink-0 flex-col gap-2 overflow-y-auto p-1 [scrollbar-width:thin]" aria-label="Product photos">
              {images.map((img, i) => thumb(img, i))}
            </div>
          )}
          <div
            className="group relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-2xl border border-gray-200 bg-white"
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
            }}
            onMouseLeave={() => setZoom(null)}
            onKeyDown={onKey}
            tabIndex={count > 1 ? 0 : -1}
            role="group"
            aria-roledescription="carousel"
            aria-label={`${title}, photo ${selectedImage + 1} of ${count}`}
          >
            <div
              className="h-full w-full motion-safe:transition-transform motion-safe:duration-150"
              style={zoom ? { transform: 'scale(2)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
            >
              <S3Image src={current} alt={`${title}, photo ${selectedImage + 1}`} sizes={zoom ? '72vw' : LARGE_SIZES} first className="h-full w-full object-contain p-4" />
            </div>
            {count > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className={`${arrow} left-3 opacity-0 group-hover:opacity-100 focus-visible:opacity-100`}>
                  <FiChevronLeft className="text-xl" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label="Next photo" className={`${arrow} right-3 opacity-0 group-hover:opacity-100 focus-visible:opacity-100`}>
                  <FiChevronRight className="text-xl" aria-hidden="true" />
                </button>
                <span className="absolute bottom-3 right-3 rounded-full bg-gray-900/75 px-2.5 py-1 text-xs font-medium text-white" aria-hidden="true">
                  {selectedImage + 1} / {count}
                </span>
              </>
            )}
            {!zoom && <span className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-[11px] text-gray-600" aria-hidden="true">Hover to zoom</span>}
          </div>
        </div>

        {/* ── Phone / tablet ──────────────────────────────────────── */}
        <div className="flex flex-col gap-3 lg:hidden">
          <div className="relative">
            <div
              ref={swipeRef}
              onScroll={onSwipe}
              className="flex aspect-square snap-x snap-mandatory overflow-x-auto rounded-2xl border border-gray-200 bg-white [scrollbar-width:none]"
              aria-label={`${title}: swipe for more photos`}
            >
              {images.map((img, i) => (
                <div key={`${img}-${i}`} className="h-full w-full shrink-0 snap-center">
                  <S3Image src={img} alt={`${title}, photo ${i + 1}`} sizes={LARGE_SIZES} first={i === 0} className="h-full w-full object-contain p-3" />
                </div>
              ))}
            </div>
            {count > 1 && (
              <span className="absolute bottom-3 right-3 rounded-full bg-gray-900/75 px-2.5 py-1 text-xs font-medium text-white" aria-live="polite">
                {selectedImage + 1} / {count}
              </span>
            )}
          </div>
          {count > 1 && (
            <div className="flex gap-2 overflow-x-auto p-1 [scrollbar-width:none]">
              {images.map((img, i) => thumb(img, i, 'flex-none'))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductGallerySection;
