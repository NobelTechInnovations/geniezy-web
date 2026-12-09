'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Zap } from 'lucide-react';
import S3Image from '@/app/shared/utils/S3Image';
import { getCategoryRoute } from '@/app/shared/utils/getCategoryRoute';

// One colour story per slide; all deep enough for white text (WCAG AA).
const TONES = [
  'from-[#05245f] via-[#0a3f9c] to-[#1d64d8]',
  'from-[#2e0b5c] via-[#53199f] to-[#7c3aed]',
  'from-[#033a2c] via-[#0a6b4f] to-[#0f8f68]',
  'from-[#5a1a06] via-[#9a3412] to-[#c2410c]',
  'from-[#560a26] via-[#9f1239] to-[#be123c]',
  'from-[#062f3d] via-[#0e5f74] to-[#0f7490]',
];
const INTERVAL_MS = 6000;

// Hero height, and the band of it that stays clear of the first row of cards:
// on large screens page.js pulls the cards up by 160px (lg:-mt-40), so
// 400 - 160 = 240. Text, photos and dots all live inside the band.
const HEIGHT = 'h-[200px] sm:h-[260px] lg:h-[400px]';
const BAND = 'h-[164px] sm:h-[220px] lg:h-[240px]';

/** Category page with the slide's offer applied (price cap or sort). */
export function slideHref(slide) {
  const base = getCategoryRoute(slide.category);
  const query = new URLSearchParams(Object.entries(slide.query || {}).map(([k, v]) => [k, String(v)])).toString();
  if (!query) return base;
  return `${base}${base.includes('?') ? '&' : '?'}${query}`;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return reduced;
}

function Slide({ slide, index, count, onOpen }) {
  const href = slideHref(slide);
  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${count}: ${slide.kicker}, ${slide.title}`}
      className={`relative h-full w-full shrink-0 snap-start overflow-hidden bg-gradient-to-br ${TONES[index % TONES.length]}`}
    >
      {/* soft light shapes, purely decorative */}
      <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-40 left-1/4 h-96 w-96 rounded-full bg-black/10 blur-3xl" aria-hidden="true" />

      <div className={`relative flex w-full items-center justify-between gap-4 px-5 sm:px-10 lg:px-20 ${BAND}`}>
        <div className="min-w-0 max-w-[62%] text-white sm:max-w-[55%]">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 sm:text-xs">
            {slide.same_day_only && <Zap className="h-3.5 w-3.5" aria-hidden="true" />}
            <span className="truncate">
              {slide.department}
              {slide.same_day_only && <> · Same-day<span className="hidden sm:inline"> delivery</span></>}
            </span>
          </p>
          <p className="mt-1.5 text-[26px] font-extrabold leading-[1.05] tracking-tight sm:text-4xl lg:text-[44px] xl:text-5xl">{slide.kicker}</p>
          <h2 className="mt-1.5 line-clamp-1 text-[15px] font-semibold text-white/95 sm:text-xl lg:text-2xl">{slide.title}</h2>
          <Link
            href={href}
            onClick={() => onOpen?.(slide, index)}
            className="mt-3.5 inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-semibold text-gray-900 shadow-sm transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:mt-5 sm:h-10 sm:px-5 sm:text-sm"
          >
            Shop now <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* three of the products behind the offer */}
        <Link href={href} tabIndex={-1} aria-hidden="true" onClick={() => onOpen?.(slide, index)} className="relative flex shrink-0 items-start gap-2 sm:gap-3 lg:gap-4">
          {slide.images.map((img, k) => (
            <div
              key={`${img}-${k}`}
              className={[
                'h-[92px] w-[92px] rounded-2xl bg-white p-1.5 shadow-xl shadow-black/20 ring-1 ring-black/5 transition-transform duration-300 hover:-translate-y-1 sm:h-32 sm:w-32 lg:h-[150px] lg:w-[150px]',
                k === 1 ? 'hidden sm:mt-6 sm:block' : '',
                k === 2 ? 'hidden xl:block' : '',
              ].join(' ')}
            >
              <S3Image src={img} alt="" className="h-full w-full rounded-xl" objectFit="contain" />
            </div>
          ))}
        </Link>
      </div>
    </div>
  );
}

/**
 * The hero: one slide per offer the server found in the catalogue (see
 * buyer-service homeShowcase.js). Swipe on touch, arrows and dots on
 * desktop; it advances every 6 s unless hovered, focused, paused or the
 * buyer prefers reduced motion.
 */
export default function HeroCarousel({ slides = [], loading = false, onOpen }) {
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const count = slides.length;

  const go = useCallback((i) => {
    const el = track.current;
    if (!el || !count) return;
    const next = ((i % count) + count) % count;
    el.scrollTo({ left: next * el.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
  }, [count, reduced]);

  // The scroll position is the source of truth (swipe, arrows and autoplay alike).
  useEffect(() => {
    const el = track.current;
    if (!el) return undefined;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setIndex(Math.round(el.scrollLeft / Math.max(el.clientWidth, 1))));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => { el.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, [count]);

  // Keep the current slide in place when the window is resized.
  useEffect(() => {
    const onResize = () => { const el = track.current; if (el) el.scrollTo({ left: index * el.clientWidth }); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [index]);

  useEffect(() => {
    if (count < 2 || paused || held || reduced) return undefined;
    const timer = setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [index, count, paused, held, reduced, go]);

  if (loading) {
    return <div className={`${HEIGHT} w-full animate-pulse bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200`} aria-hidden="true" />;
  }

  if (!count) {
    return (
      <div className={`relative ${HEIGHT} w-full overflow-hidden bg-gradient-to-br ${TONES[0]}`}>
        <div className={`relative flex flex-col items-start justify-center px-5 text-white sm:px-10 lg:px-20 ${BAND}`}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 sm:text-xs">Oykloom</p>
          <p className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">Shop every department</p>
          <Link href="/categories" className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-sm font-semibold text-gray-900 hover:bg-gray-100">
            Browse categories <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-b from-transparent to-gray-50 sm:h-20 lg:h-40" aria-hidden="true" />
      </div>
    );
  }

  // centred on the band (arrows show from md up)
  const arrow = 'absolute top-[110px] z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow-lg ring-1 ring-black/5 backdrop-blur transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:flex lg:top-[120px]';

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Offers"
      className="relative w-full"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={() => setHeld(false)}
    >
      <div
        ref={track}
        aria-live={paused || held ? 'polite' : 'off'}
        className={`flex ${HEIGHT} snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
      >
        {slides.map((slide, i) => <Slide key={slide.key} slide={slide} index={i} count={count} onOpen={onOpen} />)}
      </div>

      {/* fades into the page, under the first row of cards */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-b from-transparent to-gray-50 sm:h-20 lg:h-40" aria-hidden="true" />

      {count > 1 && (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label="Previous offer" className={`${arrow} left-3 lg:left-5`}>
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label="Next offer" className={`${arrow} right-3 lg:right-5`}>
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 sm:bottom-4 lg:bottom-auto lg:top-[204px]">
            <div className="flex items-center gap-1.5 rounded-full bg-black/25 px-2 py-1.5 backdrop-blur-sm">
              {slides.map((slide, i) => (
                <button
                  key={slide.key}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Show offer ${i + 1}: ${slide.title}`}
                  aria-current={i === index ? 'true' : undefined}
                  className={`h-1.5 rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'}`}
                />
              ))}
            </div>
            {!reduced && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play offers' : 'Pause offers'}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-sm hover:bg-black/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
