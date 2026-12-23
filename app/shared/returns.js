// A return as the buyer follows it: the steps, what happens now, and what they are told before asking.
// The server decides everything (services/buyer-service, orderActions.js and events/returnUpdates.js);
// this file only puts it in words. Kept free of JSX so tests/returns.test.mjs can read it.
import { refundTo, rupees } from './payment.js';

/** The refund of this order's return, or else all its refunds as one line. */
export const mainRefund = (order) => (order?.return_request ? order.refunds?.find((x) => x.reason === 'return') || (order.refunds ? null : order.refund_info) : order?.refund_info) || null;

const INFO = 'bg-info-50 text-info-700';
const GREY = 'bg-gray-100 text-gray-700';
const AMBER = 'bg-amber-50 text-amber-800';

/**
 * Where a return or refund stands: { key, label, tone, step } with step
 * 0 requested · 1 approved · 2 picked up · 3 refund started · 4 refunded · -1 closed without one.
 */
export function returnStage(order) {
  const r = order?.return_request;
  // An order can have several refunds: a return is judged by its own, not by one for a missing item.
  const refund = mainRefund(order);
  if (!r && refund?.reason === 'missing_item') return null; // the rest of the order goes on
  if (refund?.status === 'processed') return { key: 'refunded', label: 'Refunded', tone: 'bg-brand-soft text-brand', step: 4 };
  if (['initiated', 'processing', 'failed'].includes(refund?.status)) return { key: 'refund_started', label: 'Refund started', tone: INFO, step: 3 };
  if (!r) return null;
  if (r.decision === 'cancelled') return { key: 'cancelled', label: 'Return cancelled', tone: GREY, step: -1 };
  if (r.decision === 'rejected' || order.status === 'return_rejected') return { key: 'rejected', label: 'Return not accepted', tone: AMBER, step: -1 };
  if (r.received_at || order.status === 'returned') return { key: 'received', label: 'Back with the seller', tone: INFO, step: 2 };
  if (['collected', 'handed_over'].includes(r.pickup?.stage)) return { key: 'collected', label: 'Picked up', tone: INFO, step: 2 };
  const step = r.decision === 'approved' || order.status === 'return_in_process' ? 1 : 0;
  if (r.review) return { key: 'review', label: 'Oykloom is checking', tone: AMBER, step };
  if (step && r.pickup?.stage === 'assigned') return { key: 'pickup', label: 'Pickup on the way', tone: INFO, step };
  if (step) return { key: 'approved', label: 'Return approved', tone: INFO, step };
  return { key: 'requested', label: 'Return requested', tone: GREY, step };
}

const STEPS = ['Requested', 'Approved', 'Item picked up', 'Refund started', 'Refunded'];

/** The steps to draw: [{ label, done, current }]. None for a return that was closed. */
export function returnSteps(order) {
  const stage = returnStage(order);
  if (!stage || stage.step < 0) return [];
  const collects = order?.return_request?.pickup?.by !== 'none'; // a missing item has nothing to pick up
  return STEPS.map((label, i) => ({ label, done: i <= stage.step, current: i === stage.step })).filter((s, i) => collects || i !== 2);
}

/** Why a try brought nothing (NOT_COLLECTED_FOR_BUYER in packages/events). */
const WHY_NOT = {
  check_failed: 'The item did not pass the check at your door',
  customer_unreachable: 'The delivery partner could not reach you',
  customer_refused: 'The delivery partner says you want to keep the item',
  wrong_address: 'The delivery partner could not find your address',
  other: 'The item could not be collected',
};

/** "9:00 am, 24 Dec", in Indian time whatever the phone is set to. */
const when = (d) => {
  const at = { timeZone: 'Asia/Kolkata' };
  return `${new Date(d).toLocaleTimeString('en-IN', { ...at, hour: 'numeric', minute: '2-digit' })}, ${new Date(d).toLocaleDateString('en-IN', { ...at, day: 'numeric', month: 'short' })}`;
};

const HAND_OVER = 'They check the item and take photos at your door. Give them this code only when you hand over the item.';

/**
 * What happens now with a return: { title, text, code, driver }. null once the item is back
 * (the refund says the rest) and for an order without one.
 */
export function returnNow(order, now = new Date()) {
  const stage = returnStage(order);
  const r = order?.return_request;
  if (!r || !stage) return null;
  const say = (title, text, more = {}) => ({ title, text, code: null, driver: null, ...more });
  if (stage.key === 'cancelled') return say('You kept the item', 'The return is closed. There is no refund for it.');
  if (stage.key === 'rejected') return say('The return was not accepted', `${r.note ? `The reason: ${r.note}. ` : ''}If you think this is wrong, report a problem with this order.`);
  if (!['requested', 'approved', 'pickup', 'review', 'collected'].includes(stage.key)) return null;
  if (stage.key === 'review') return say('Oykloom is checking your return', `${r.review.text || WHY_NOT[r.review.reason] || WHY_NOT.other}. Oykloom looks at it and tells you here what happens next.`);
  if (r.cancel_asked_at) return say('You asked to keep it', 'We are telling the shop. Don’t hand over the item.');
  if (stage.key === 'requested') return say('The shop is checking your request', 'We tell you here as soon as it is approved.');
  const p = r.pickup || {};
  if (p.by !== 'driver') return say('The shop arranges the pickup with you', 'Keep the item ready, with its box and everything that came with it.');
  const who = p.driver?.name;
  const why = p.reason && p.stage !== 'searching' && p.stage !== 'assigned' ? `${WHY_NOT[p.reason] || WHY_NOT.other}. ` : '';
  if (p.stage === 'collected' || p.stage === 'handed_over') return say(`${who || 'The delivery partner'} has the item`, 'It is on its way back to the shop. Your refund starts when it arrives.', { driver: p.driver || null });
  if (p.stage === 'assigned') return say(`${who || 'A delivery partner'} is coming to collect it`, HAND_OVER, { code: p.code || null, driver: p.driver || null });
  if (p.stage === 'waiting' && p.next_try_at && new Date(p.next_try_at) > now) {
    return say(`A delivery partner comes from ${when(p.next_try_at)}`, `${why}Keep the item ready, with its box and everything that came with it.`);
  }
  if (p.stage === 'not_collected') return say('The item was not collected', `${why}We tell you here what happens next.`);
  return say('We are finding a delivery partner', `They collect the item at your door. ${p.code ? HAND_OVER : 'Keep it ready, with its box and everything that came with it.'}`, { code: p.code || null });
}

/** Something about this return can still change without the buyer doing anything. */
export const returnIsLive = (order) => ['return_requested', 'return_in_process'].includes(order?.status);

/** Before asking: how the item goes back and when the refund starts. */
export function pickupPlan(order, reason, options) {
  const paid = `within ${options?.refund_days || 7} days`;
  if (options?.no_pickup_reasons?.includes(reason)) return `There is nothing to send back. Once your request is approved, the refund starts and reaches you ${paid}.`;
  const back = `Once it is back with the seller, the refund starts and reaches you ${paid}.`;
  if (order?.delivery_type === 'same_day' && options?.return_driver_pickup) {
    return `The seller checks your request. Then an Oykloom delivery partner collects it at your door: they check the item, take photos of it and ask you for a code. ${back}`;
  }
  return `The seller checks your request. Then the seller arranges the pickup with you. ${back}`;
}

/** One line about a return for a list of returns. */
export function returnLine(order) {
  const r = order?.return_request;
  const refund = mainRefund(order);
  if (refund || !r) return null;
  const now = returnNow(order);
  if (now && returnStage(order).key !== 'requested') return `${now.title}. ${now.text}`;
  return `Refund of ${rupees(r.amount)} to ${refundTo(order, r.refund_method)} once the item is back with the seller.`;
}

/** The size of a picture that must fit in `most` × `most` pixels; a small one stays as it is. */
export function fitWithin(width, height, most) {
  const k = Math.min(1, most / Math.max(width, height));
  return [Math.round(width * k), Math.round(height * k)];
}

/** A phone's photo is several MB: made smaller here so it is sent fast. The browser can't read it → sent as it is. */
export async function smallerPhoto(file, most = 1600) {
  try {
    const bitmap = await createImageBitmap(file);
    const [w, h] = fitWithin(bitmap.width, bitmap.height, most);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}
