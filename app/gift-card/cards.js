// Gift cards in the buyer's words: what a card says, what buying one sends,
// and the result after PayU. The rules themselves are the server's (amounts in
// Admin ▸ Settings ▸ Fees); these only save the buyer a round trip.
import { rupees } from '../shared/payment.js';

const LENGTH = 16;

/** A typed code the way the server compares it. */
export const cleanCard = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, LENGTH);

/** "ABCD-EFGH-JKLM-NPQR" */
export const groupCode = (code) => cleanCard(code).replace(/(.{4})(?=.)/g, '$1-');

export const cleanPhone = (s) => String(s || '').replace(/\D/g, '').slice(-10);
export const phoneProblem = (s) => (/^[6-9]\d{9}$/.test(cleanPhone(s)) ? '' : 'Enter a 10-digit mobile number.');

export function amountProblem(value, { min, max }) {
  if (!(value >= min && value <= max)) return `Choose an amount from ${rupees(min)} to ${rupees(max)}.`;
  return Number.isInteger(value) ? '' : 'Choose an amount in whole rupees.';
}

/** What buying a card sends (POST /v1/shop/account/gift-cards). */
export function buyBody({ amount, to, phone, name = '', from = '', message = '', design }) {
  const filled = Object.entries({ name: to === 'phone' ? name.trim() : '', from_name: from.trim(), message: message.trim() }).filter(([, v]) => v);
  return { amount, to, ...(to === 'phone' ? { phone: cleanPhone(phone) } : {}), ...Object.fromEntries(filled), design };
}

const day = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** "For Ravi", "From Asha"… */
export function cardTitle(c) {
  if (!c.bought_by_you) return `From ${c.from_name || 'a friend'}`;
  return c.to === 'phone' ? `For ${c.to_name || c.to_phone || 'someone'}` : 'For you to give';
}

/** "Use by 20 Dec 2027" */
export function cardDate(c) {
  if (c.redeemed_at) return `Added ${day(c.redeemed_at)}`;
  return c.status === 'active' && c.expires_at ? `Use by ${day(c.expires_at)}` : `Bought ${day(c.created_at)}`;
}

const PROBLEM = {
  failed: { tone: 'bad', title: 'Your payment didn’t go through', text: 'The gift card wasn’t made. Nothing was charged; try again when you’re ready.' },
  pending: { tone: 'wait', title: 'Waiting for your bank', text: 'Your bank hasn’t confirmed the payment yet. We make the gift card as soon as it does; look under My cards in a few minutes.' },
  amount_mismatch: { tone: 'bad', title: 'The gift card wasn’t made', text: 'The payment amount didn’t match the gift card. Any money taken will be refunded.' },
};

function readyText(card) {
  if (!card) return 'Your gift card is under My cards.';
  const amount = rupees(card.amount);
  if (card.to !== 'phone') return `Your ${amount} gift card is ready. Share its code, or add it to your own balance.`;
  if (card.status === 'redeemed') return card.to_name ? `${amount} is in ${card.to_name}’s Oykloom balance now.` : `${amount} is in the Oykloom balance of ${card.to_phone} now.`;
  return `${amount} is waiting for ${card.to_name || card.to_phone}. It is added to their balance when they sign in with their number.`;
}

/**
 * Back from PayU (?paid=1&card= or ?payment=<status>&card=): { tone: 'good' | 'wait' | 'bad', title, text },
 * or null on an ordinary visit. card: that card as the server has it now, when it could be read.
 */
export function paymentResult(search, card) {
  const q = new URLSearchParams(search);
  const problem = q.get('payment');
  if (!problem && q.get('paid') !== '1') return null;
  // The bank can confirm after the buyer came back: the card itself knows best.
  if (!problem || ['active', 'redeemed'].includes(card?.status)) return { tone: 'good', title: 'Payment received', text: readyText(card) };
  return PROBLEM[problem] || PROBLEM.failed;
}
