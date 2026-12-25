// How an order is paid and where its money goes back, in the buyer's words.
// An order can be paid by cash on delivery, online (PayU), from the buyer's
// Oykloom balance, or by the balance first and one of the others for the rest
// (payment.balance and payment.collect). A refund gives the balance part back
// to the balance first.

/** "₹1,234" */
export const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const PAID = ['paid', 'success', 'completed', 'received'];
const HANDED_OVER = ['delivered', 'return_requested', 'return_in_process', 'return_rejected', 'returned', 'refunded'];

/** Orders that stopped before delivery: no progress bar, just the reason. */
export const isStopped = (status) => ['rejected', 'cancelled', 'failed', 'rto_return', 'payment_failed'].includes(status);

const methodOf = (order) => order?.payment?.method || 'cod';
const isPaid = (order) => PAID.includes(order?.payment?.status);

/** Placed, but the online payment was never finished: the shop doesn't have it yet. It closes by itself after about half an hour. */
export const waitsForPayment = (order) => order?.status === 'pending' && order.payment?.method === 'payu' && order.payment.status === 'awaiting_payment';

/** "Pay now" on such an order. All that was ordered together is one payment (order.pay), so it says how much. */
export function payLater(order) {
  const { amount, orders } = order?.pay || {};
  if (!amount) return { button: 'Pay now', note: '' };
  return { button: `Pay ${rupees(amount)}`, note: orders > 1 ? `You placed ${orders} orders together. One payment of ${rupees(amount)} covers them all.` : '' };
}

/** What the Oykloom balance paid, and the rest (cash or online). */
function split(order) {
  const p = order?.payment || {};
  const total = Number(order?.final_amount) || 0;
  const used = Math.round(((Number(p.balance?.gift) || 0) + (Number(p.balance?.earned) || 0)) * 100) / 100;
  return { used, rest: p.method === 'balance' ? 0 : Number(p.collect ?? total - used) || 0 };
}

/** What the Oykloom balance paid of an order. */
export const balancePaid = (order) => split(order).used;

const METHOD = { cod: 'Cash on delivery', balance: 'Oykloom balance' };

/** "Cash on delivery", "Oykloom balance and online payment"… */
export function paymentLabel(order) {
  const label = METHOD[methodOf(order)] || 'Online payment';
  return methodOf(order) !== 'balance' && split(order).used > 0 ? `Oykloom balance and ${label.toLowerCase()}` : label;
}

/** "Pay ₹250 when it arrives", "Paid", "Refunded"… */
export function paymentState(order) {
  const refund = order?.refund_info;
  if (refund?.status === 'processed') return refund.amount < Number(order.final_amount) ? `${rupees(refund.amount)} refunded` : 'Refunded';
  if (isPaid(order)) return 'Paid';
  if (isStopped(order?.status)) return 'Nothing to pay';
  if (methodOf(order) !== 'cod') return 'Awaiting payment';
  return HANDED_OVER.includes(order?.status) ? 'Paid in cash' : `Pay ${rupees(split(order).rest)} when it arrives`;
}

/** The bill's lines under the total when the Oykloom balance paid some of it, else none. */
export function billLines(order) {
  const { used, rest } = split(order);
  if (!used) return [];
  const lines = [{ label: 'From your Oykloom balance', amount: -used }];
  if (rest > 0 && !isStopped(order.status)) {
    const online = methodOf(order) !== 'cod';
    const done = online ? isPaid(order) : HANDED_OVER.includes(order.status);
    lines.push({ label: online ? (done ? 'Paid online' : 'To pay online') : done ? 'Paid in cash' : 'To pay in cash', amount: rest, strong: true });
  }
  return lines;
}

/** "UPI name@bank", "your Oykloom balance" or "your original payment method" */
export const refundMethodText = (method) => {
  if (!method || method === 'original') return 'your original payment method';
  if (method === 'balance') return 'your Oykloom balance';
  if (String(method).startsWith('upi:')) return `UPI ${String(method).slice(4)}`;
  return method;
};

/** Where a refund on this order goes: what its balance paid goes back there first, any more the usual way. */
export function refundTo(order, method = 'original') {
  const { used } = split(order);
  if (methodOf(order) === 'balance') return refundMethodText('balance');
  return used > 0 ? `your Oykloom balance (up to ${rupees(used)}), and any more to ${refundMethodText(method)}` : refundMethodText(method);
}

/** What cancelling this order gives back (nothing is packed yet). */
export function cancelRefundText(order, refundDays) {
  const { used, rest } = split(order);
  const online = methodOf(order) !== 'cod' && methodOf(order) !== 'balance';
  const back = online && isPaid(order) ? rest : 0;
  const when = `to your original payment method within ${refundDays} days`;
  if (!used) {
    if (back) return `Your refund of ${rupees(back)} goes back ${when}.`;
    return online ? 'You haven’t paid for this order yet, so there is nothing to refund.' : 'This is a cash-on-delivery order, so there is nothing to refund.';
  }
  const first = `${rupees(used)} goes back to your Oykloom balance right away`;
  if (back) return `${first}, and ${rupees(back)} ${when}.`;
  if (!rest) return `${first}.`;
  return `${first}. The rest was to be paid ${online ? 'online' : 'in cash'}, so there is nothing more to refund.`;
}

/** What happens to the buyer's money when their order stopped. */
export function stoppedMoney(order) {
  const { used } = split(order);
  const online = isPaid(order) && methodOf(order) !== 'cod' && methodOf(order) !== 'balance';
  if (used) return `What your Oykloom balance paid goes back to it${online ? ', and the rest to the way you paid' : ''}.`;
  return online ? 'Your online payment is refunded to the way you paid.' : 'Nothing was charged.';
}

/**
 * The order placed page: how the whole checkout (one order per shop) is paid.
 * → { tone: 'good' | 'wait' | 'plain', text }, or null when there is nothing to say.
 */
export function placedMoney(orders) {
  const live = orders.filter((o) => !isStopped(o.status));
  if (!live.length) return null;
  if (live.some((o) => o.payment?.status === 'awaiting_payment')) {
    return { tone: 'wait', text: 'Waiting for the bank to confirm your payment. We send the order to the shop as soon as it does.' };
  }
  const add = (key) => Math.round(live.reduce((t, o) => t + split(o)[key], 0) * 100) / 100;
  const used = add('used');
  const rest = add('rest');
  const first = used > 0 ? `${rupees(used)} paid from your Oykloom balance` : '';
  if (live.every((o) => methodOf(o) === 'cod')) {
    return { tone: 'plain', text: first ? `${first}. Pay ${rupees(rest)} in cash when your order arrives.` : `Cash on delivery: pay ${rupees(rest)} when your order arrives.` };
  }
  if (!live.every(isPaid)) return null;
  const how = first ? `${first}${rest > 0 ? ` and ${rupees(rest)} online` : ''}.` : 'Payment received.';
  return { tone: 'good', text: `${how} Your order has gone to the shop.` };
}
