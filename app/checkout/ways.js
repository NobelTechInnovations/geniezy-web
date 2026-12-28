// The rows of the checkout's payment step: one for each way the shop's PayU
// account can take (payu_ways of GET /v1/shop/payments/methods, buyer-service
// src/payments/ways.js), then cash on delivery.

import { rupees } from '../shared/payment.js';

const named = (w) => (w.names?.length ? `${w.names.join(', ')}${w.more ? ' and more' : ''}.` : '');

const ONLINE = new Map(Object.entries({
  upi: { title: 'UPI', text: () => 'Google Pay, PhonePe, Paytm or any UPI app.' },
  card: { title: 'Credit or debit card', text: () => 'Visa, Mastercard or RuPay.' },
  netbanking: { title: 'Net banking', text: () => 'Choose your bank on the next page.' },
  wallet: { title: 'Wallet', text: (w) => named(w) || 'Choose your wallet on the next page.' },
  emi: { title: 'EMI', text: () => 'Pay in monthly parts.' },
  paylater: { title: 'Pay later', text: (w) => named(w) || 'Choose the company on the next page.' },
  other: { title: 'UPI or another way', text: () => 'Choose it on the next page.' },
  online: { title: 'Pay online', text: () => 'UPI, cards, net banking and more.' }, // PayU hasn't said what it takes
}));

/**
 * bill: from bill.js · used: how the buyer paid before, the newest first (paidWith of the account): that way comes first.
 * → [{ id, title, text, off, last }], off = shown, but not for this bill.
 */
export function payRows({ methods, bill, used }) {
  const ways = methods.payu ? (methods.payu_ways?.length ? methods.payu_ways : [{ id: 'online' }]) : [];
  const rows = ways.filter((w) => ONLINE.has(w.id)).map((w) => {
    const off = bill.toPay < (w.min || 0);
    return { id: w.id, title: ONLINE.get(w.id).title, text: off ? `For orders from ${rupees(w.min)}.` : ONLINE.get(w.id).text(w), off };
  });
  if (methods.cod !== false) {
    const off = Boolean(bill.codTooBig && rows.length); // the only way left: the server explains the limit
    rows.push({
      id: 'cod',
      title: 'Cash on delivery',
      text: bill.codTooBig ? `For orders up to ${rupees(bill.codMax)}.${off ? ' Please pay online.' : ''}` : `Pay ${rupees(bill.toPay)} when your order arrives.`,
      off,
    });
  }
  const last = rows.find((r) => r.id === used?.[0]?.way && !r.off);
  return last ? [{ ...last, last: true, text: used[0].detail || last.text }, ...rows.filter((r) => r !== last)] : rows;
}

/** The row in use: the buyer's choice while it can be used, else the first that can. */
export const pickedRow = (rows, id) => rows.find((r) => r.id === id && !r.off) || rows.find((r) => !r.off) || null;
