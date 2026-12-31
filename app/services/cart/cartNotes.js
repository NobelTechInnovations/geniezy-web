// What the cart and the checkout say about an item: what stops it, how few are
// left, what its price did since it was added, and which delivery it comes in.
// The server works these out (services/buyer-service cartLines.js); the buyer
// app says the same in src/api/cartLine.ts.

import { rupees } from '../../shared/payment.js';

const MOST = 99; // what one order takes of an item, as on the server

/** What the buyer should know about a line: [{ text, tone: 'bad' | 'warn' | 'good' }]. */
export function notesOf(line) {
  if (line.problem === 'gone') return [{ text: line.ownShop ? 'From your own shop: you can’t buy it yourself' : 'Not sold any more', tone: 'bad' }];
  const notes = [];
  if (line.problem === 'out_of_stock') notes.push({ text: line.ownShop ? 'Only your own shop has it near you right now' : 'Out of stock right now', tone: 'bad' });
  else if (line.stock != null && (line.stock <= 5 || line.quantity >= line.stock)) notes.push({ text: `Only ${line.stock} left`, tone: line.problem ? 'bad' : 'warn' });
  const more = line.priceWas ? line.price - line.priceWas : 0;
  if (more) notes.push({ text: `${rupees(Math.abs(more))} ${more > 0 ? 'more' : 'less'} than when you ${line.saved ? 'saved' : 'added'} it`, tone: more > 0 ? 'warn' : 'good' });
  return notes;
}

/** The most the number on a line can go up to. */
export const mostOf = (line) => Math.max(1, Math.min(MOST, line.stock ?? MOST));

/** What the line costs less than at its list price. */
export const savingOf = (line) => (line.mrp > line.price ? (line.mrp - line.price) * line.quantity : 0);

/** What has to change before the cart can be ordered, or ''. */
export function blockedText(lines) {
  const bad = lines.filter((l) => l.problem);
  if (!bad.length) return '';
  if (bad.length > 1) return `${bad.length} items can’t be ordered as they are. Change them to go on.`;
  if (bad[0].problem === 'too_few') return `Only ${bad[0].stock} of ${bad[0].name} ${bad[0].stock === 1 ? 'is' : 'are'} left. Lower the number to go on.`;
  return 'One item can’t be ordered now. Delete it or save it for later to go on.';
}

const day = (by) => new Date(by).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).replace(',', '');

/** The checkout's items by delivery (each shop sends its own), and those in none. */
export function shipments(items, quote) {
  const parts = (Array.isArray(quote) ? quote : [])
    .map((q, i) => ({
      key: `${q.seller_id}-${i}`,
      today: q.delivery_type === 'same_day',
      title: q.delivery_type === 'same_day' ? 'Today, from a shop nearby' : `Standard delivery${q.by ? `, by ${day(q.by)}` : ''}`,
      fee: Number(q.fee) || 0,
      items: items.filter((it) => q.product_ids?.includes(it.product_id)),
    }))
    .filter((p) => p.items.length);
  return { parts, rest: items.filter((it) => !parts.some((p) => p.items.includes(it))) };
}
