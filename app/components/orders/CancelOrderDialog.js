'use client';

import { useState } from 'react';
import Dialog from '../ui/Dialog';
import { orderApi } from '@/app/redux/services/apiService';
import { rupees } from '@/app/shared/orderStatus';

// Used until the reasons load from /v1/shop/orders/options (same keys).
export const DEFAULT_CANCEL_REASONS = {
  changed_mind: 'I changed my mind',
  ordered_by_mistake: 'Ordered by mistake',
  better_price: 'Found a better price',
  delivery_too_late: 'Delivery is too late',
  wrong_address: 'Wrong address or details',
  other: 'Other',
};

const btn = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60';

/** Asks why, then cancels the order before the seller packs it. */
export default function CancelOrderDialog({ order, options, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const reasons = Object.entries(options?.cancel_reasons || DEFAULT_CANCEL_REASONS);
  const refundDays = options?.refund_days || 7;
  const paidOnline = order.payment?.method === 'payu' && order.payment?.status === 'paid';

  const submit = async (e) => {
    e?.preventDefault();
    if (!reason) return setError('Choose a reason to cancel.');
    if (reason === 'other' && !note.trim()) return setError('Tell us briefly why you are cancelling.');
    setBusy(true);
    setError('');
    try {
      const res = await orderApi.cancelOrder(order._id, { reason, note: note.trim() || undefined });
      if (!res?.success) throw new Error(res?.message || 'Could not cancel the order');
      onDone(res.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not cancel the order. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      title="Cancel this order?"
      description={`Order #${order.order_number} · ${rupees(order.final_amount)}`}
      onClose={onClose}
      busy={busy}
      footer={(
        <>
          <button type="button" onClick={onClose} disabled={busy} className={`${btn} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
            Keep order
          </button>
          <button type="submit" form="cancel-order-form" disabled={busy} className={`${btn} bg-red-600 text-white hover:bg-red-700`}>
            {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}
            {busy ? 'Cancelling…' : 'Cancel order'}
          </button>
        </>
      )}
    >
      <form id="cancel-order-form" onSubmit={submit} noValidate>
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-gray-800">Why are you cancelling?</legend>
          <div className="space-y-1">
            {reasons.map(([key, label]) => (
              <label key={key} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 ${reason === key ? 'border-brand bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                <input type="radio" name="cancel-reason" value={key} checked={reason === key} onChange={() => { setReason(key); setError(''); }} className="h-4 w-4 accent-[var(--color-brand)]" />
                <span className="text-sm text-gray-800">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label htmlFor="cancel-note" className="mt-4 block text-sm font-medium text-gray-800">
          {reason === 'other' ? 'Tell us why' : 'Anything else? (optional)'}
        </label>
        <textarea
          id="cancel-note"
          rows={2}
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base focus:border-brand focus:outline-none focus:ring-2 focus:ring-blue-100"
        />

        <p className="mt-4 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
          {paidOnline
            ? `Your refund of ${rupees(order.final_amount)} goes back to your original payment method within ${refundDays} days.`
            : 'This is a cash-on-delivery order, so there is nothing to refund.'}
        </p>
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      </form>
    </Dialog>
  );
}
