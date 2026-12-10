'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { readConsent, saveConsent, onOpenCookieSettings } from '@/app/services/consent';

// Asks once: essential storage only, or personalisation too. Nothing optional
// runs until the visitor says yes (services/consent.js). Reopened from the
// footer's "Cookie settings" and the Cookie policy page.

const BTN = 'min-h-11 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

export default function CookieBanner({ aboveBottomNav = false }) {
  const [open, setOpen] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [personalisation, setPersonalisation] = useState(false);
  const headingRef = useRef(null);

  useEffect(() => {
    if (!readConsent()) setOpen(true);
    return onOpenCookieSettings(() => {
      setPersonalisation(Boolean(readConsent()?.personalisation));
      setChoosing(true);
      setOpen(true);
    });
  }, []);

  // Opened on purpose (settings link): move focus to it. On first visit it never steals focus.
  useEffect(() => {
    if (open && choosing) headingRef.current?.focus();
  }, [open, choosing]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && readConsent()) { setOpen(false); setChoosing(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const decide = (allow) => {
    saveConsent({ personalisation: allow });
    setOpen(false);
    setChoosing(false);
  };

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-banner-title"
      aria-describedby="cookie-banner-text"
      className={`fixed inset-x-0 z-50 px-3 pb-3 ${aboveBottomNav ? 'bottom-14 md:bottom-0' : 'bottom-0'}`}
    >
      <div className="mx-auto max-w-4xl rounded-xl border border-gray-200 bg-white p-4 shadow-2xl sm:p-5">
        <h2 id="cookie-banner-title" ref={headingRef} tabIndex={-1} className="text-base font-semibold text-gray-900 outline-none">
          Your privacy choices
        </h2>
        <p id="cookie-banner-text" className="mt-1 text-sm leading-relaxed text-gray-600">
          Essential cookies and storage keep you signed in and remember your cart and delivery location.
          With your OK we also remember the products you view, to show “Recently viewed” and better suggestions.
          We use no third-party advertising or analytics trackers.{' '}
          <Link href="/policies/cookies" className="font-medium text-brand underline underline-offset-2">Cookie policy</Link>
        </p>

        {choosing && (
          <fieldset className="mt-3 space-y-2">
            <legend className="sr-only">Cookie categories</legend>
            <div className="flex items-start justify-between gap-4 rounded-lg border border-gray-200 p-3">
              <div>
                <p className="text-sm font-semibold text-gray-900">Essential</p>
                <p className="text-xs text-gray-600">Sign-in, cart, delivery location, security and this choice. The shop does not work without them.</p>
              </div>
              <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">Always on</span>
            </div>
            <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-gray-200 p-3">
              <span>
                <span id="cookie-personalisation-title" className="block text-sm font-semibold text-gray-900">Personalisation</span>
                <span id="cookie-personalisation-text" className="block text-xs text-gray-600">
                  A random visitor ID, the products you view and what you search, to show “Recently viewed” and suggestions for you.
                  Turning it off deletes what was kept.
                </span>
              </span>
              <input
                type="checkbox"
                checked={personalisation}
                aria-labelledby="cookie-personalisation-title"
                aria-describedby="cookie-personalisation-text"
                onChange={(e) => setPersonalisation(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-brand"
              />
            </label>
          </fieldset>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          {choosing ? (
            <>
              <button type="button" onClick={() => decide(true)} className={`${BTN} flex-1 border border-gray-300 text-gray-800 hover:bg-gray-50 sm:flex-none`}>
                Accept all
              </button>
              <button type="button" onClick={() => decide(personalisation)} className={`${BTN} flex-1 bg-brand text-white hover:bg-brand-dark sm:flex-none`}>
                Save choices
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setChoosing(true)} className="order-last min-h-11 w-full px-1 text-sm font-medium text-gray-700 underline underline-offset-2 hover:text-brand sm:order-none sm:mr-auto sm:w-auto">
                Choose
              </button>
              <button type="button" onClick={() => decide(false)} className={`${BTN} flex-1 border border-gray-400 text-gray-900 hover:bg-gray-50 sm:flex-none`}>
                Essential only
              </button>
              <button type="button" onClick={() => decide(true)} className={`${BTN} flex-1 bg-brand text-white hover:bg-brand-dark sm:flex-none`}>
                Accept all
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
