'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Zap } from 'lucide-react';
import S3Image from '@/app/shared/utils/S3Image';
import { slideHref } from './HeroCarousel';

// Deep tones carry white text (feature and tall tiles); light tints carry dark text (small tiles).
const DEEP = [
  'from-[#c81e1e] to-[#7f1d1d]',
  'from-[#a21caf] to-[#5b1260]',
  'from-[#0f766e] to-[#0b3f3b]',
  'from-[#1d4ed8] to-[#172f7a]',
  'from-[#c2410c] to-[#6e260b]',
  'from-[#4338ca] to-[#2a2470]',
  'from-[#047857] to-[#053d2d]',
  'from-[#be123c] to-[#6d0f2a]',
];
const LIGHT = ['bg-[#fff1e0]', 'bg-[#e8f1ff]', 'bg-[#fde9f2]', 'bg-[#e6f6ec]', 'bg-[#efeaff]', 'bg-[#fff6d6]', 'bg-[#e3f4f7]', 'bg-[#f5eee6]'];
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const PHOTO = 'h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.05]';
const FEATURE_MS = 5000;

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

function Eyebrow({ tile, className = '' }) {
  return (
    <p className={`flex items-center gap-1 truncate text-[10.5px] font-semibold uppercase tracking-[0.12em] ${className}`}>
      {tile.same_day_only && <Zap className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span className="truncate">{tile.department}</span>
    </p>
  );
}

/**
 * Big tile on the left: up to three offers that take turns (pause button, swipe).
 * `stacked`: on large screens it is as tall as two rows of tiles, so the text
 * goes on top and the photos below; otherwise text left, photo right.
 */
function FeatureCarousel({ slides, onOpen, stacked }) {
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const count = slides.length;

  const go = useCallback((i) => {
    const el = track.current;
    if (!el || !count) return;
    el.scrollTo({ left: (((i % count) + count) % count) * el.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
  }, [count, reduced]);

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

  useEffect(() => {
    if (count < 2 || paused || held || reduced) return undefined;
    const timer = setTimeout(() => go(index + 1), FEATURE_MS);
    return () => clearTimeout(timer);
  }, [index, count, paused, held, reduced, go]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured offers"
      className="relative h-[230px] overflow-hidden rounded-2xl sm:h-[260px] lg:h-auto lg:min-h-[330px] lg:[contain:size]"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={() => setHeld(false)}
    >
      <div ref={track} className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {slides.map((s, i) => (
          <div key={s.key} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${count}`} className="h-full w-full shrink-0 snap-start">
            <Link
              href={slideHref(s)}
              onClick={() => onOpen?.(s)}
              className={`group relative flex h-full w-full gap-3 overflow-hidden bg-gradient-to-br p-5 text-white sm:p-6 ${stacked ? 'lg:flex-col lg:gap-0' : ''} ${DEEP[(i * 3) % DEEP.length]} ${FOCUS}`}
            >
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
              <div className={`relative flex min-w-0 flex-1 flex-col ${stacked ? 'lg:flex-none' : 'justify-center pb-4'}`}>
                <Eyebrow tile={s} className="text-white/80" />
                <p className="mt-1.5 text-[26px] font-extrabold leading-[1.04] tracking-tight sm:text-[34px] lg:text-[38px] xl:text-[44px]">{s.kicker}</p>
                <h3 className="mt-1 line-clamp-1 text-base font-semibold leading-snug text-white/95 sm:text-xl lg:line-clamp-2">{s.title}</h3>
                <span className="mt-3 inline-flex h-9 w-fit items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-semibold text-gray-900 shadow-sm transition-colors group-hover:bg-gray-100">
                  Shop now <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <div className={`relative flex w-[40%] shrink-0 gap-2.5 pb-6 sm:w-[38%] ${stacked ? 'lg:mt-4 lg:min-h-0 lg:w-auto lg:flex-1 lg:items-end lg:gap-3 lg:pb-7' : 'lg:w-[42%]'}`}>
                <div className={`h-full min-h-0 flex-[2] overflow-hidden rounded-2xl bg-white p-2 shadow-xl shadow-black/20 ${stacked ? 'lg:max-h-[260px]' : ''}`}>
                  <S3Image src={s.images[0]} alt="" className={PHOTO} objectFit="contain" />
                </div>
                {s.images.length > 1 && (
                  <div className={`hidden h-full max-h-[260px] min-h-0 flex-1 flex-col gap-3 ${stacked ? 'lg:flex' : ''}`}>
                    {s.images.slice(1, 3).map((img, k) => (
                      <div key={`${img}-${k}`} className="min-h-0 flex-1 overflow-hidden rounded-xl bg-white p-1.5 shadow-lg shadow-black/20">
                        <S3Image src={img} alt="" className={PHOTO} objectFit="contain" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          </div>
        ))}
      </div>

      {count > 1 && (
        <div className="absolute bottom-2.5 left-4 z-10 flex items-center gap-2 sm:left-6">
          {!reduced && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play featured offers' : 'Pause featured offers'}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm hover:bg-black/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          )}
          <div className="flex items-center gap-1.5 rounded-full bg-black/25 px-2 py-1.5 backdrop-blur-sm">
            {slides.map((s, i) => (
              <button
                key={s.key}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show featured offer ${i + 1}: ${s.title}`}
                aria-current={i === index ? 'true' : undefined}
                className={`h-1.5 rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'}`}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/** A row that scrolls sideways: no scrollbar, round arrows where there is more to see. */
function Strip({ label, children }) {
  const ref = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const sync = () => setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    sync();
    el.addEventListener('scroll', sync, { passive: true });
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => { el.removeEventListener('scroll', sync); ro.disconnect(); };
  }, []);

  const page = (dir) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' });
  };
  const arrow = 'absolute top-1/2 z-10 hidden h-12 w-9 -translate-y-1/2 items-center justify-center bg-white/95 text-gray-900 shadow-lg ring-1 ring-black/5 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-brand md:flex';

  return (
    <div className="relative min-w-0">
      <ul ref={ref} aria-label={label} className="-mx-3 flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        {children}
      </ul>
      {!edges.start && (
        <button type="button" onClick={() => page(-1)} aria-label={`Scroll ${label} left`} className={`${arrow} left-0 rounded-r-lg`}>
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
      {!edges.end && (
        <button type="button" onClick={() => page(1)} aria-label={`Scroll ${label} right`} className={`${arrow} right-0 rounded-l-lg`}>
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Tall offer tile: big offer, the category, one large photo. */
function TallTile({ tile, tone, onOpen }) {
  return (
    <li className="w-[46%] shrink-0 snap-start sm:w-[calc((100%-24px)/3)] xl:w-[calc((100%-36px)/4)]">
      <Link
        href={slideHref(tile)}
        onClick={() => onOpen?.(tile)}
        className={`group relative flex h-[270px] flex-col overflow-hidden rounded-2xl bg-gradient-to-br p-3.5 text-white sm:h-[300px] sm:p-4 lg:h-[330px] ${DEEP[tone % DEEP.length]} ${FOCUS}`}
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-xl" aria-hidden="true" />
        <Eyebrow tile={tile} className="relative text-white/75" />
        <p className="relative mt-1 text-[22px] font-extrabold leading-[1.05] tracking-tight sm:text-[25px] xl:text-[28px]">{tile.kicker}</p>
        <h3 className="relative mt-0.5 truncate text-[13.5px] font-semibold text-white/95 sm:text-[15px]">{tile.title}</h3>
        <div className="relative mt-3 min-h-0 flex-1 overflow-hidden rounded-xl bg-white p-2 shadow-lg shadow-black/15">
          <S3Image src={tile.images[0]} alt="" className={PHOTO} objectFit="contain" />
        </div>
      </Link>
    </li>
  );
}

/** Small offer tile on a light tint: two short lines and a photo. */
function SmallTile({ tile, tone, onOpen }) {
  const today = tile.kind === 'today';
  return (
    <li className="w-[38%] shrink-0 snap-start sm:w-[calc((100%-36px)/4)] xl:w-[calc((100%-60px)/6)]">
      <Link
        href={slideHref(tile)}
        onClick={() => onOpen?.(tile)}
        className={`group flex h-[180px] flex-col overflow-hidden rounded-2xl p-3 ring-1 ring-inset ring-black/[0.04] sm:h-[190px] lg:h-[200px] ${today ? 'bg-[#e4f7ea]' : LIGHT[tone % LIGHT.length]} ${FOCUS}`}
      >
        <p className={`flex items-center gap-1 text-[15px] font-extrabold leading-tight tracking-tight sm:text-base ${today ? 'text-green-800' : 'text-gray-900'}`}>
          {today && <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />}
          <span className="truncate">{tile.kicker}</span>
        </p>
        <h3 className="mt-0.5 truncate text-[12.5px] font-medium text-gray-700 group-hover:text-brand">{today ? `${tile.title} from stores near you` : tile.title}</h3>
        <div className="mt-2 min-h-0 flex-1 overflow-hidden rounded-xl bg-white p-1.5 ring-1 ring-black/5">
          <S3Image src={tile.images[0]} alt="" className={PHOTO} objectFit="contain" />
        </div>
      </Link>
    </li>
  );
}

/**
 * Offer mosaic (after the first row of cards): a feature carousel on the
 * left, a row of tall offer tiles and a row of small ones on the right.
 * Built by the server from what is listed near the buyer (homeShowcase.js),
 * so every price and discount is true; hidden when there isn't enough.
 */
// Large screens: the carousel takes the height of the two rows beside it
// (contain:size keeps its own content from stretching the grid row).
export default function HomeMosaic({ mosaic, onOpen }) {
  if (!mosaic?.feature?.length || !(mosaic.tall?.length >= 4)) return null;
  const small = mosaic.small || [];
  return (
    <section aria-label="Offers for you" className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.3fr)]">
      <FeatureCarousel slides={mosaic.feature} onOpen={onOpen} stacked={small.length > 0} />
      <div className="flex min-w-0 flex-col gap-3">
        <Strip label="offers">
          {mosaic.tall.map((t, i) => <TallTile key={t.key} tile={t} tone={i * 3 + 1} onOpen={onOpen} />)}
        </Strip>
        {small.length > 0 && (
          <Strip label="more offers">
            {small.map((t, i) => <SmallTile key={t.key} tile={t} tone={i} onOpen={onOpen} />)}
          </Strip>
        )}
      </div>
    </section>
  );
}
