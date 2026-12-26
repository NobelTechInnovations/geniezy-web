'use client';

import { useEffect, useRef, useState } from 'react';
import S3Image from '@/app/shared/utils/S3Image';
import useSiteInfo from '@/app/hooks/useSiteInfo';
import { useNear } from '@/app/hooks/useNear';
import { personalisationAllowed } from '@/app/services/consent';
import { adRequest, clearOfBars, fetchAds, outOfDate, reportView, viewCounter, visitorId } from '@/app/shared/oyklaneAds';

const LABEL = 'Sponsored · Ads by Oyklane';

function OyklaneCard({ ad, label = false }) {
  const ref = useRef(null);
  const counter = useRef(null); // kept when React re-runs the effect: a view is never counted twice

  useEffect(() => {
    const c = (counter.current ??= viewCounter(ad, reportView));
    let share = 0;
    const update = () => c.shown(document.visibilityState === 'visible' ? share : 0);
    const io = new IntersectionObserver((entries) => {
      share = entries[entries.length - 1].intersectionRatio;
      update();
    }, {
      threshold: [0, 0.25, 0.5, 0.6, 0.75, 1],
      rootMargin: clearOfBars(getComputedStyle(document.documentElement).getPropertyValue('--header-h'), window.innerWidth),
    });
    io.observe(ref.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', update);
      c.stop();
    };
  }, [ad]);

  return (
    <a
      ref={ref}
      href={ad.clickUrl}
      target="_blank"
      rel="sponsored noopener"
      className="card group flex h-full w-full items-center gap-3 p-2.5 hover:border-gray-300 hover:shadow-md"
    >
      {ad.image && (
        <span className="block h-[76px] w-[76px] shrink-0 overflow-hidden rounded-lg bg-tile">
          <S3Image src={ad.image} alt="" sizes="76px" className="h-full w-full" objectFit="cover" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        {label && <span className="block truncate text-[11px] leading-4 text-gray-500">{LABEL}</span>}
        <span className="line-clamp-2 text-[13.5px] font-medium leading-[18px] text-gray-900 group-hover:text-brand">{ad.headline}</span>
        {ad.text && <span className="mt-0.5 line-clamp-1 text-[12px] leading-4 text-gray-600">{ad.text}</span>}
        {(ad.advertiser || ad.site) && (
          <span className="mt-0.5 block truncate text-[11.5px] leading-4 text-gray-500">{[ad.advertiser, ad.site].filter(Boolean).join(' · ')}</span>
        )}
      </span>
      {ad.cta && <span className="btn hidden h-8 shrink-0 px-3 text-[13px] group-hover:bg-brand-dark sm:inline-flex">{ad.cta}</span>}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

/**
 * Ads that businesses book in Oyklane Ads (Admin ▸ Settings ▸ Oyklane Ads has
 * the ad unit of each space; without one nothing is asked for or shown). Asked
 * for from the visitor's browser when the space comes near the screen; no room
 * is taken when no ad fits. Someone who comes back to a tab left open for long
 * gets a new ad. Sellers' own ads are SponsoredSpace.
 *   space  home, listing or product; shopping pages only, never checkout,
 *          sign-in, account or orders
 *   words  what the page is about (category names)
 *   query  what the visitor searched; sent only with their OK (personalisation)
 */
export default function OyklaneSpace({ space, ...rest }) {
  const unit = useSiteInfo()?.oyklane?.units?.[space];
  return unit ? <Unit unit={unit} {...rest} /> : null;
}

function Unit({ unit, words = '', query = '', className = '' }) {
  const ref = useRef(null);
  const near = useNear(ref, 600);
  const [ads, setAds] = useState([]);

  useEffect(() => {
    if (!near) return undefined;
    let alive = true;
    let askedAt = 0;
    const ask = () => {
      askedAt = Date.now();
      fetchAds(adRequest({
        unit, words, query, personal: personalisationAllowed(), visitor: visitorId(window.sessionStorage), url: window.location.href, width: window.innerWidth,
      })).then((list) => { if (alive) setAds(list); });
    };
    const cameBack = () => { if (document.visibilityState === 'visible' && outOfDate(askedAt)) ask(); };
    setAds([]);
    ask();
    document.addEventListener('visibilitychange', cameBack);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', cameBack);
    };
  }, [near, unit, words, query]);

  if (!near) return <span ref={ref} aria-hidden="true" className="block h-0" />;
  if (ads.length === 0) return null;
  if (ads.length === 1) return <div className={`w-full max-w-[540px] ${className}`}><OyklaneCard key={ads[0].impressionUrl} ad={ads[0]} label /></div>;
  return (
    <section aria-label="Ads by Oyklane" className={`w-full ${className}`}>
      <p className="mb-1.5 text-[12px] text-gray-500">{LABEL}</p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {ads.map((ad) => <li key={ad.impressionUrl || ad.id} className="min-w-0"><OyklaneCard ad={ad} /></li>)}
      </ul>
    </section>
  );
}
