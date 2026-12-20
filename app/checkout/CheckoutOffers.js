"use client";

import { useState } from "react";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import { formatIndianPrice } from "../shared/utils/priceFormat";
import { cleanCode, offerLine, otherOffers } from "./bill";

/** How many of the other offers show before "See all". */
const FIRST = 2;

/** One offer: what it takes off in its own colour, its name and conditions, and what it does for this cart. */
function Offer({ offer, note, good, used, children }) {
  return (
    <li className={`flex items-stretch overflow-hidden rounded-xl border ${used ? 'border-brand bg-brand-faint' : 'border-gray-200'}`}>
      {/* The colour is staff's choice (Admin ▸ Settings ▸ Offers). */}
      <div className="flex w-20 shrink-0 flex-col items-center justify-center px-1 py-3 text-center text-white" style={{ backgroundColor: offer.color }}>
        <span className="text-lg font-semibold leading-tight">{offer.kind === 'percent' ? `${offer.value}%` : formatIndianPrice(offer.value)}</span>
        <span className="text-[11px] font-semibold">OFF</span>
        {offer.kind === 'percent' && offer.max_discount > 0 && <span className="text-[10px] leading-tight">up to {formatIndianPrice(offer.max_discount)}</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5">
        <div className="min-w-0 flex-1 basis-40">
          <p className="text-sm font-semibold text-gray-900">
            {offer.title}
            {offer.code && <span className="ml-2 inline-block rounded-md border border-dashed border-gray-400 px-1.5 text-[11px] font-semibold tracking-wide text-gray-700">{offer.code}</span>}
          </p>
          <p className="text-xs text-gray-600">{offerLine(offer)}</p>
          <p className={`mt-0.5 text-xs font-medium ${good ? 'text-brand' : 'text-gray-600'}`}>{note}</p>
        </div>
        {children}
      </div>
    </li>
  );
}

/**
 * Checkout's offers, all paid by Oykloom: the one on this bill (the code typed,
 * else the best automatic one, as the server picked it), a field for a code, and
 * the other offers, each with a button to use it or the reason it doesn't fit.
 * code: the one asked for ('' = automatic). busy: the bill is being worked out.
 */
export default function CheckoutOffers({ extras, code, onCode, busy }) {
  const [draft, setDraft] = useState(code);
  const [all, setAll] = useState(false);
  const used = extras.offer;
  const others = otherOffers(extras);
  const refused = code && draft === code ? extras.offer_error : null;

  const use = (next) => {
    setDraft(next);
    onCode(next);
  };

  return (
    <div className="space-y-3">
      {used && (
        <ul>
          <Offer offer={used} note={`You save ${formatIndianPrice(used.amount)}`} good used>
            {used.typed && (
              <button type="button" onClick={() => use('')} disabled={busy} className="min-h-11 px-2 text-sm font-semibold text-brand hover:underline disabled:opacity-60">
                Remove<span className="sr-only"> {used.code}</span>
              </button>
            )}
          </Offer>
        </ul>
      )}

      {!used?.typed && (
        <form onSubmit={(e) => { e.preventDefault(); if (draft) use(draft); }}>
          <div className="flex gap-2">
            <label htmlFor="offer-code" className="sr-only">Offer code</label>
            <input
              id="offer-code"
              value={draft}
              onChange={(e) => setDraft(cleanCode(e.target.value))}
              placeholder="Offer code"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={Boolean(refused)}
              aria-describedby={refused ? 'offer-code-problem' : undefined}
              className="field min-h-11 min-w-0 flex-1 px-3 text-sm sm:max-w-60"
            />
            <button type="submit" disabled={!draft || busy} className="btn-plain min-h-11 px-5 text-sm">Apply</button>
          </div>
          {refused && <p id="offer-code-problem" role="alert" className="mt-1.5 text-xs text-red-700">{refused}</p>}
        </form>
      )}

      {others.length > 0 && (
        <ul className="space-y-2">
          {(all ? others : others.slice(0, FIRST)).map((o) => (
            <Offer key={o.id} offer={o} good={o.fits} note={o.fits ? `Saves ${formatIndianPrice(o.amount)} on this cart` : o.why || 'This offer doesn’t fit this cart.'}>
              {o.use !== null && (
                <button type="button" onClick={() => use(o.use)} disabled={busy} className="btn-plain min-h-11 px-4 text-sm">
                  {o.code ? 'Apply' : 'Use'}<span className="sr-only"> {o.code || o.title}</span>
                </button>
              )}
            </Offer>
          ))}
        </ul>
      )}
      {others.length > FIRST && (
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="flex min-h-11 w-full items-center justify-center gap-1 text-sm font-semibold text-brand">
          {all ? 'Show fewer offers' : `See all ${others.length} other offers`}
          {all ? <FiChevronUp aria-hidden="true" /> : <FiChevronDown aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
