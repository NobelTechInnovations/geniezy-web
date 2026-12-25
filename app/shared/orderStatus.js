// What buyers see for an order's status. The statuses themselves are the
// shared lifecycle in packages/events (ORDER_STATUS_RANK); several internal
// steps (seller confirmation, driver pickup…) map onto one buyer-facing step.
// How it is paid and where its money goes back: ./payment.js.
// A return, step by step: ./returns.js.
import { isStopped, refundMethodText, rupees, stoppedMoney, waitsForPayment } from './payment';
import { mainRefund, returnStage, returnSteps } from './returns';

export { isStopped, mainRefund, refundMethodText, returnStage, returnSteps, rupees, waitsForPayment };

export const ORDER_STEPS = [
  { key: 'placed', label: 'Order placed' },
  { key: 'packing', label: 'Being packed' },
  { key: 'packed', label: 'Packed' },
  { key: 'on_the_way', label: 'On the way' },
  { key: 'delivered', label: 'Delivered' },
];

const STEP_OF = {
  pending: 0,
  on_hold: 0,
  cod_pending_verification: 0,
  cod_confirmed: 0,
  payment_received: 0,
  confirmed: 1,
  processing: 1,
  ready_to_ship: 2,
  ready_to_pickup: 2,
  driver_accepted: 3,
  shipped: 3,
  out_for_delivery: 3,
  delivered: 4,
  return_requested: 4,
  return_in_process: 4,
  return_rejected: 4,
  returned: 4,
  refunded: 4,
};

const STATUS = {
  pending: ['Order placed', 'bg-amber-50 text-amber-800'],
  on_hold: ['On hold', 'bg-amber-50 text-amber-800'],
  cod_pending_verification: ['Order placed', 'bg-amber-50 text-amber-800'],
  cod_confirmed: ['Order placed', 'bg-amber-50 text-amber-800'],
  payment_received: ['Order placed', 'bg-amber-50 text-amber-800'],
  payment_failed: ['Payment failed', 'bg-red-50 text-red-700'],
  confirmed: ['Accepted by seller', 'bg-info-50 text-info-700'],
  processing: ['Being packed', 'bg-info-50 text-info-700'],
  ready_to_ship: ['Packed', 'bg-info-50 text-info-700'],
  ready_to_pickup: ['Packed', 'bg-info-50 text-info-700'],
  driver_accepted: ['Driver assigned', 'bg-info-50 text-info-700'],
  shipped: ['On the way', 'bg-info-50 text-info-700'],
  out_for_delivery: ['Out for delivery', 'bg-info-50 text-info-700'],
  delivered: ['Delivered', 'bg-brand-soft text-brand'],
  return_requested: ['Return requested', 'bg-gray-100 text-gray-700'],
  return_in_process: ['Return approved', 'bg-info-50 text-info-700'],
  return_rejected: ['Return not accepted', 'bg-amber-50 text-amber-800'],
  returned: ['Returned', 'bg-gray-100 text-gray-700'],
  refunded: ['Refunded', 'bg-gray-100 text-gray-700'],
  rejected: ['Seller couldn’t accept', 'bg-red-50 text-red-700'],
  cancelled: ['Cancelled', 'bg-red-50 text-red-700'],
  failed: ['Delivery failed', 'bg-red-50 text-red-700'],
  rto_return: ['Returned to seller', 'bg-red-50 text-red-700'],
};

/** Index into ORDER_STEPS of the step the order has reached (-1 if it stopped). */
export const stepIndex = (status) => (isStopped(status) ? -1 : STEP_OF[status || 'pending'] ?? 0);

export const statusLabel = (status) =>
  STATUS[status || 'pending']?.[0] || String(status).replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export const statusTone = (status) => STATUS[status || 'pending']?.[1] || 'bg-gray-100 text-gray-700';

/** The same for a whole order: not paid yet is not "placed", and a return the buyer stopped was not refused by the shop. */
export function orderNow(order) {
  if (waitsForPayment(order)) return { label: 'Waiting for payment', tone: 'bg-amber-50 text-amber-800' };
  const closed = order?.status === 'return_rejected' ? returnStage(order) : null;
  return closed ? { label: closed.label, tone: closed.tone } : { label: statusLabel(order?.status), tone: statusTone(order?.status) };
}

/** A driver may come to the door: the delivery code is shown and the page follows by itself. */
export const DOOR_STATUSES = ['ready_to_pickup', 'driver_accepted', 'out_for_delivery'];

/** Who cancelled, in the buyer's words. */
export const CANCELLED_BY = {
  buyer: 'You cancelled this order',
  seller: 'The seller cancelled this order',
  system: 'Cancelled because the seller did not ship it in time',
  admin: 'Oykloom cancelled this order',
};

const dateFmt = { day: 'numeric', month: 'short', year: 'numeric' };
/** "8 Dec 2026" */
export const shortDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', dateFmt) : '');
/** "8 Dec, 4:05 pm" */
export const dateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '');

/** What each refund is for. */
export const REFUND_REASON = { cancellation: 'Cancelled order', return: 'Returned item', missing_item: 'Missing item', not_delivered: 'Order not delivered' };

/** What a stopped order means for the buyer, with what happens to their money. */
export function stoppedHelp(order) {
  const text = STOPPED_HELP[order?.status];
  if (!text) return null;
  if (!['rejected', 'cancelled'].includes(order.status)) return text;
  return `${text} ${stoppedMoney(order)}`;
}

/** What a stopped order means for the buyer. */
export const STOPPED_HELP = {
  rejected: 'The seller couldn’t take this order, so it won’t be delivered.',
  cancelled: 'This order was cancelled and won’t be delivered.',
  failed: 'We couldn’t deliver this order.',
  rto_return: 'The delivery couldn’t be completed and the items went back to the seller.',
  payment_failed: 'The payment didn’t go through, so the order wasn’t placed.',
};

export const DELIVERY_TYPE = {
  same_day: { label: 'Same-day delivery', short: 'Same-day', tone: 'bg-brand-soft text-brand', help: 'A shop near you delivers this today.' },
  standard: { label: 'Standard delivery', short: 'Standard', tone: 'bg-amber-50 text-amber-800', help: 'Sent through Oykloom’s delivery network; takes longer than same-day.' },
};

export function DeliveryBadge({ type, className = '' }) {
  const d = DELIVERY_TYPE[type];
  if (!d) return null;
  return <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full ${d.tone} ${className}`}>{d.label}</span>;
}
