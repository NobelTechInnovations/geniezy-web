// What buyers see for an order's status. The statuses themselves are the
// shared lifecycle in packages/events (ORDER_STATUS_RANK); several internal
// steps (seller confirmation, driver pickup…) map onto one buyer-facing step.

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
  pending: ['Order placed', 'bg-yellow-100 text-yellow-800'],
  on_hold: ['On hold', 'bg-yellow-100 text-yellow-800'],
  cod_pending_verification: ['Order placed', 'bg-yellow-100 text-yellow-800'],
  cod_confirmed: ['Order placed', 'bg-yellow-100 text-yellow-800'],
  payment_received: ['Order placed', 'bg-yellow-100 text-yellow-800'],
  payment_failed: ['Payment failed', 'bg-red-100 text-red-700'],
  confirmed: ['Accepted by seller', 'bg-blue-100 text-blue-700'],
  processing: ['Being packed', 'bg-blue-100 text-blue-700'],
  ready_to_ship: ['Packed', 'bg-blue-100 text-blue-700'],
  ready_to_pickup: ['Packed', 'bg-blue-100 text-blue-700'],
  driver_accepted: ['Driver assigned', 'bg-indigo-100 text-indigo-700'],
  shipped: ['On the way', 'bg-indigo-100 text-indigo-700'],
  out_for_delivery: ['Out for delivery', 'bg-indigo-100 text-indigo-700'],
  delivered: ['Delivered', 'bg-green-100 text-green-700'],
  return_requested: ['Return requested', 'bg-gray-100 text-gray-700'],
  return_in_process: ['Return approved', 'bg-blue-100 text-blue-700'],
  return_rejected: ['Return not accepted', 'bg-amber-100 text-amber-800'],
  returned: ['Returned', 'bg-gray-100 text-gray-700'],
  refunded: ['Refunded', 'bg-gray-100 text-gray-700'],
  rejected: ['Seller couldn’t accept', 'bg-red-100 text-red-700'],
  cancelled: ['Cancelled', 'bg-red-100 text-red-700'],
  failed: ['Delivery failed', 'bg-red-100 text-red-700'],
  rto_return: ['Returned to seller', 'bg-red-100 text-red-700'],
};

/** Orders that stopped before delivery: no progress bar, just the reason. */
export const isStopped = (status) => ['rejected', 'cancelled', 'failed', 'rto_return', 'payment_failed'].includes(status);

/** Index into ORDER_STEPS of the step the order has reached (-1 if it stopped). */
export const stepIndex = (status) => (isStopped(status) ? -1 : STEP_OF[status || 'pending'] ?? 0);

export const statusLabel = (status) =>
  STATUS[status || 'pending']?.[0] || String(status).replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export const statusTone = (status) => STATUS[status || 'pending']?.[1] || 'bg-gray-100 text-gray-700';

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

/**
 * Where a return or refund stands, for the returns page and order details:
 * { key, label, tone, step } with step 0 requested · 1 approved · 2 item back · 3 refund started · 4 refunded.
 */
export function returnStage(order) {
  const r = order?.return_request;
  const refund = order?.refund_info;
  if (refund?.status === 'processed') return { key: 'refunded', label: 'Refunded', tone: 'bg-green-100 text-green-700', step: 4 };
  if (['initiated', 'processing', 'failed'].includes(refund?.status)) return { key: 'refund_started', label: 'Refund started', tone: 'bg-blue-100 text-blue-700', step: 3 };
  if (!r) return null;
  if (r.decision === 'rejected' || order.status === 'return_rejected') return { key: 'rejected', label: 'Return not accepted', tone: 'bg-amber-100 text-amber-800', step: -1 };
  if (r.received_at || order.status === 'returned') return { key: 'received', label: 'Item received by seller', tone: 'bg-blue-100 text-blue-700', step: 2 };
  if (r.decision === 'approved' || order.status === 'return_in_process') return { key: 'approved', label: 'Return approved', tone: 'bg-blue-100 text-blue-700', step: 1 };
  return { key: 'requested', label: 'Return requested', tone: 'bg-gray-100 text-gray-700', step: 0 };
}

export const RETURN_STEPS = ['Requested', 'Approved', 'Item picked up', 'Refund started', 'Refunded'];

/** "UPI name@bank" or "original payment method" */
export const refundMethodText = (method) => {
  if (!method || method === 'original') return 'your original payment method';
  if (String(method).startsWith('upi:')) return `UPI ${String(method).slice(4)}`;
  return method;
};

/** What a stopped order means for the buyer. */
export const STOPPED_HELP = {
  rejected: 'The seller couldn’t take this order, so it won’t be delivered. Nothing was charged.',
  cancelled: 'This order was cancelled and won’t be delivered.',
  failed: 'We couldn’t deliver this order.',
  rto_return: 'The delivery couldn’t be completed and the items went back to the seller.',
  payment_failed: 'The payment didn’t go through, so the order wasn’t placed.',
};

export const DELIVERY_TYPE = {
  same_day: { label: 'Same-day delivery', short: 'Same-day', tone: 'bg-blue-50 text-blue-700', help: 'A shop near you delivers this today.' },
  standard: { label: 'Standard delivery', short: 'Standard', tone: 'bg-amber-50 text-amber-700', help: 'Sent through Oykloom’s delivery network; takes longer than same-day.' },
};

export function DeliveryBadge({ type, className = '' }) {
  const d = DELIVERY_TYPE[type];
  if (!d) return null;
  return <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full ${d.tone} ${className}`}>{d.label}</span>;
}

export const PAYMENT_METHOD = { cod: 'Cash on delivery', payu: 'Paid online (PayU)', phonepe: 'PhonePe', online: 'Online payment' };

/** "₹1,234" */
export const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
