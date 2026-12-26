// The checkout's bill, and the order it sends. `extras` is the server's answer
// about Oykloom's offers and the buyer's Oykloom balance for this cart
// (POST /v1/shop/account/checkout-extras), or null when it isn't known; the
// server works it all out again when the order is placed.

import { rupees } from '../shared/payment.js';

const num = (v) => Number(v) || 0;

export function billOf({ cart = {}, extras = null, codMax = 0 }) {
  const subtotal = num(cart.cart_subtotal ?? cart.subtotal);
  const platformFee = num(cart.platform_fee_amount);
  const handlingFee = num(cart.handling_fee_amount);
  const deliveryFee = num(cart.delivery_fee_amount);
  const total = Number(cart.cart_final_amount ?? subtotal) + platformFee + handlingFee + deliveryFee;
  const toPay = extras ? num(extras.to_pay) : total;
  const covered = Boolean(extras?.covered_by_balance);
  // Cash on delivery only up to a limit (Admin ▸ Settings ▸ Fees), for the cash to collect.
  const cashLimit = num(extras?.cod_max ?? codMax);
  return {
    subtotal,
    platformFee,
    handlingFee,
    deliveryFee,
    discount: num(cart.cart_discount),
    total,
    offer: extras?.offer || null,
    offerOff: num(extras?.offer?.amount),
    fromBalance: num(extras?.balance_used?.total),
    toPay,
    covered,
    nothingToPay: covered || (Boolean(extras) && toPay <= 0),
    codMax: cashLimit,
    codTooBig: cashLimit > 0 && toPay > cashLimit,
  };
}

/** What placing the order sends. ref: the affiliate link opened before it (shared/referral.js). */
export function orderBody({ address, bill, method, code = '', ref = {} }) {
  return {
    address,
    payment_method: bill.covered ? 'balance' : bill.nothingToPay ? 'cod' : method,
    ...(bill.offer?.typed && code ? { offer_code: code } : {}),
    ...(bill.fromBalance > 0 ? { use_balance: true } : {}),
    ...ref,
  };
}

/** An offer code the way the server compares it. */
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);

/**
 * The offers that are not on this bill, the ones that fit it first. Each says
 * what choosing it asks for in `use`: its code, '' for the automatic offer
 * again, or null when there is nothing to choose (it doesn't fit, or the
 * server already picked a better automatic one).
 */
export function otherOffers(extras) {
  const used = extras?.offer;
  const others = (extras?.offers || []).filter((o) => o.id !== used?.id).sort((a, b) => Number(b.fits) - Number(a.fits) || b.amount - a.amount);
  const bestAuto = others.find((o) => o.fits && !o.code);
  return others.map((o) => ({ ...o, use: !o.fits ? null : o.code || (used?.typed && o === bestAuto ? '' : null) }));
}

/** "On orders over ₹999 · first order only · till 25 Dec" */
export const offerLine = (o) =>
  [
    o.min_order ? `On orders over ${rupees(o.min_order)}` : 'On any order',
    o.category_ids?.length ? 'selected categories' : '',
    o.first_order_only ? 'first order only' : '',
    o.ends ? `till ${new Date(o.ends).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : '',
  ].filter(Boolean).join(' · ');

/** The address the checkout starts with: the default one, else the first. */
export const firstAddress = (addresses) => addresses?.find((a) => a.isDefault) || addresses?.[0] || null;

/**
 * The bill the checkout opens with, worked out while its grey boxes are still there: a line or an offer that comes later
 * pushes the page down under the buyer's finger. For at most `ms`; then the page opens without it and asks itself.
 */
export async function firstBill({ address, askQuote, askExtras, ms = 3000 }) {
  if (!address) return {};
  let late;
  const all = Promise.all([askQuote(address._id), askExtras({ address_id: address._id, use_balance: true })]);
  const bill = await Promise.race([
    all.then(([quote, extras]) => ({ quote, extras })),
    new Promise((resolve) => { late = setTimeout(resolve, ms, {}); }),
  ]);
  clearTimeout(late);
  return bill;
}
