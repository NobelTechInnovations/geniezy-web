'use client';

import { useMemo, useState } from 'react';
import { FiPackage } from 'react-icons/fi';
import Dialog from '../ui/Dialog';
import { orderApi } from '@/app/redux/services/apiService';
import { rupees, shortDate } from '@/app/shared/orderStatus';
import { balancePaid, refundTo } from '@/app/shared/payment';
import { pickupPlan } from '@/app/shared/returns';
import ReturnPhotos from './ReturnPhotos';

// Used until the reasons load from /v1/shop/orders/options (same keys).
export const DEFAULT_RETURN_REASONS = {
  damaged: 'Item arrived damaged',
  wrong_item: 'Wrong item delivered',
  missing_item: 'Item or part missing',
  expired: 'Expired or spoilt',
  not_as_described: 'Not as described',
  quality: 'Quality not as expected',
  size_fit: 'Size or fit issue',
  no_longer_needed: 'No longer needed',
};
const DEFAULT_SAME_DAY_ONLY = ['damaged', 'wrong_item', 'missing_item', 'expired'];
const UPI = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

const btn = 'min-h-11 px-5 text-sm';
const unitPrice = (it) => (Number(it.total) || 0) / Math.max(1, Number(it.qty) || 1);

/**
 * Return delivered items within their window: pick items and quantities,
 * a reason, photos of the problem, optional details, and a UPI ID when the
 * order was paid in cash.
 */
export default function ReturnRequestDialog({ order, options, onClose, onDone }) {
  const items = order.items || [];
  const returnable = items.filter((it) => it.returnable_qty > 0);
  const [qty, setQty] = useState(() => Object.fromEntries(returnable.map((it) => [String(it._id), returnable.length === 1 ? 1 : 0])));
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [photos, setPhotos] = useState([]);
  const [upi, setUpi] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});

  const allReasons = options?.return_reasons || DEFAULT_RETURN_REASONS;
  const sameDayOnlyReasons = options?.same_day_only_reasons || DEFAULT_SAME_DAY_ONLY;
  const photosNeeded = options?.return_photos?.min?.[reason] || 0;
  const photosMax = options?.return_photos?.max || 4;
  const chosen = returnable.filter((it) => (qty[String(it._id)] || 0) > 0);
  const groceryChosen = chosen.some((it) => it.same_day_only);
  const reasons = Object.entries(allReasons).filter(([key]) => !groceryChosen || sameDayOnlyReasons.includes(key));
  const refund = useMemo(() => chosen.reduce((t, it) => t + unitPrice(it) * (qty[String(it._id)] || 0), 0), [chosen, qty]);
  const needsUpi = !!order.actions?.needs_upi_for_refund;

  const setItemQty = (id, n) => {
    setQty((q) => ({ ...q, [id]: n }));
    setErrors((e) => ({ ...e, items: undefined }));
  };

  const submit = async (e) => {
    e?.preventDefault();
    const next = {};
    if (!chosen.length) next.items = 'Choose at least one item to return.';
    if (!reason || !reasons.some(([k]) => k === reason)) next.reason = groceryChosen ? 'Grocery items can be returned only if damaged, wrong, missing or expired.' : 'Choose why you are returning it.';
    if (photos.some((p) => !p.url)) next.photos = photos.some((p) => p.failed) ? 'A photo was not sent. Send it again or remove it.' : 'Wait until your photos are sent.';
    else if (reason && photos.length < photosNeeded) next.photos = photosNeeded === 1 ? 'Add a photo that shows the problem.' : `Add at least ${photosNeeded} photos that show the problem.`;
    if (needsUpi && !UPI.test(upi.trim())) next.upi = 'Enter a valid UPI ID, for example name@okbank.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const res = await orderApi.requestReturn(order._id, {
        items: chosen.map((it) => ({ item_id: it._id, qty: qty[String(it._id)] })),
        reason,
        details: details.trim() || undefined,
        photos: photos.map((p) => p.url),
        ...(needsUpi ? { upi: upi.trim() } : {}),
      });
      if (!res?.success) throw new Error(res?.message || 'Could not request the return');
      onDone(res.data);
    } catch (err) {
      setErrors({ form: err.response?.data?.message || err.message || 'Could not request the return. Try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      size="lg"
      title="Return items"
      description={`Order #${order.order_number}`}
      onClose={onClose}
      busy={busy}
      footer={(
        <>
          <button type="button" onClick={onClose} disabled={busy} className={`btn-plain ${btn}`}>
            Not now
          </button>
          <button type="submit" form="return-form" disabled={busy} className={`btn ${btn}`}>
            {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}
            {busy ? 'Sending…' : refund > 0 ? `Request return · ${rupees(Math.round(refund * 100) / 100)}` : 'Request return'}
          </button>
        </>
      )}
    >
      <form id="return-form" onSubmit={submit} noValidate className="space-y-6">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-gray-900">1. Which items?</legend>
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {items.map((it) => {
              const id = String(it._id);
              const max = it.returnable_qty || 0;
              const n = qty[id] || 0;
              const name = it.product_instance?.name || 'Item';
              const why = max > 0 ? `Return by ${shortDate(it.return_by)}`
                : (Number(it.returned_qty) || 0) >= (Number(it.qty) || 0) ? 'Already returned' : 'Return window closed';
              return (
                <li key={id} className={`flex items-center gap-3 p-3 ${max ? '' : 'opacity-60'}`}>
                  <input
                    type="checkbox"
                    id={`ret-${id}`}
                    disabled={!max}
                    checked={n > 0}
                    onChange={(e) => setItemQty(id, e.target.checked ? 1 : 0)}
                    className="h-5 w-5 shrink-0 accent-[var(--color-brand)]"
                  />
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-100 bg-gray-50">
                    {it.product_instance?.image
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={it.product_instance.image} alt="" className="h-full w-full object-contain" />
                      : <FiPackage className="text-xl text-gray-300" aria-hidden="true" />}
                  </div>
                  <label htmlFor={`ret-${id}`} className="min-w-0 flex-1 cursor-pointer">
                    <span className="block truncate text-sm font-medium text-gray-900">{name}</span>
                    <span className="block text-xs text-gray-600">{rupees(unitPrice(it))} each · {why}{it.same_day_only && max ? ' · damaged, wrong, missing or expired only' : ''}</span>
                  </label>
                  {max > 1 && n > 0 && (
                    <select
                      aria-label={`How many ${name} to return`}
                      value={n}
                      onChange={(e) => setItemQty(id, Number(e.target.value))}
                      className="field min-h-11 w-auto px-2 text-sm"
                    >
                      {Array.from({ length: max }, (_, i) => i + 1).map((v) => <option key={v} value={v}>{v}</option>)}
                    </select>
                  )}
                </li>
              );
            })}
          </ul>
          {errors.items && <p role="alert" className="mt-2 text-sm text-red-600">{errors.items}</p>}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-gray-900">2. Why are you returning it?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {reasons.map(([key, label]) => (
              <label key={key} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-[10px] border px-3 ${reason === key ? 'border-brand bg-brand-faint' : 'border-gray-200 hover:bg-gray-50'}`}>
                <input type="radio" name="return-reason" value={key} checked={reason === key} onChange={() => { setReason(key); setErrors((x) => ({ ...x, reason: undefined })); }} className="radio-premium" />
                <span className="text-sm text-gray-800">{label}</span>
              </label>
            ))}
          </div>
          {errors.reason && <p role="alert" className="mt-2 text-sm text-red-600">{errors.reason}</p>}
          <label htmlFor="return-details" className="mt-3 block text-sm font-medium text-gray-800">What happened? (optional)</label>
          <textarea
            id="return-details"
            rows={3}
            maxLength={500}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="For example: the box was crushed and the jar had cracked"
            className="field mt-1 px-3 py-2 text-base"
          />
          <div className="mt-3">
            <ReturnPhotos
              photos={photos}
              onChange={(change) => { setPhotos(change); setErrors((x) => ({ ...x, photos: undefined })); }}
              max={photosMax}
              needed={photosNeeded}
              error={errors.photos}
            />
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-gray-900">3. Your refund</legend>
          {needsUpi ? (
            <>
              <label htmlFor="return-upi" className="block text-sm text-gray-700">
                {balancePaid(order) > 0
                  ? `Up to ${rupees(balancePaid(order))} goes back to your Oykloom balance. You paid the rest in cash, so we refund that to your UPI ID`
                  : 'You paid in cash, so we refund to your UPI ID'}
              </label>
              <input
                id="return-upi"
                type="text"
                inputMode="email"
                autoComplete="off"
                spellCheck={false}
                value={upi}
                onChange={(e) => { setUpi(e.target.value); setErrors((x) => ({ ...x, upi: undefined })); }}
                placeholder="name@okbank"
                aria-invalid={!!errors.upi}
                aria-describedby={errors.upi ? 'return-upi-error' : undefined}
                className={`field mt-1 px-3 py-2 text-base ${errors.upi ? 'border-red-600' : ''}`}
              />
              {errors.upi && <p id="return-upi-error" role="alert" className="mt-1 text-sm text-red-600">{errors.upi}</p>}
            </>
          ) : (
            <p className="text-sm text-gray-700">The refund goes back to {refundTo(order)}.</p>
          )}
          <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
            {refund > 0 ? <>Refund of <strong>{rupees(Math.round(refund * 100) / 100)}</strong>. </> : null}
            {pickupPlan(order, reason, options)}
          </p>
        </fieldset>

        {errors.form && <p role="alert" className="text-sm text-red-600">{errors.form}</p>}
      </form>
    </Dialog>
  );
}
