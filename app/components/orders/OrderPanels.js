'use client';

import { useState } from 'react';
import { FiCopy, FiCheck, FiTruck, FiRotateCcw, FiXCircle, FiExternalLink } from 'react-icons/fi';
import { CANCELLED_BY, REFUND_REASON, RETURN_STEPS, dateTime, refundMethodText, returnStage, rupees, shortDate } from '@/app/shared/orderStatus';
import { refundTo } from '@/app/shared/payment';

const card = 'card p-5';

function CopyButton({ text, label }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch { /* clipboard blocked: the ID is still visible to copy by hand */ }
  };
  return (
    <button type="button" onClick={copy} className="btn-plain min-h-9 gap-1 px-3 text-xs" aria-label={label}>
      {done ? <FiCheck className="text-brand" aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
      {done ? 'Copied' : 'Copy'}
    </button>
  );
}

/** Courier and tracking ID the seller added when shipping a standard order. */
export function TrackingPanel({ tracking }) {
  if (!tracking?.tracking_id) return null;
  return (
    <section className={card} aria-labelledby="tracking-title">
      <h2 id="tracking-title" className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
        <FiTruck className="text-brand" aria-hidden="true" /> Shipment tracking
      </h2>
      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-gray-500">Courier</dt>
          <dd className="font-medium text-gray-900">{tracking.courier || '—'}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Tracking ID</dt>
          <dd className="flex flex-wrap items-center gap-2 font-mono font-medium text-gray-900">
            {tracking.tracking_id}
            <CopyButton text={tracking.tracking_id} label="Copy tracking ID" />
          </dd>
        </div>
        <div>
          <dt className="text-gray-500">Shipped</dt>
          <dd className="font-medium text-gray-900">{dateTime(tracking.at) || '—'}</dd>
        </div>
      </dl>
      {tracking.url && (
        <a href={tracking.url} target="_blank" rel="noopener noreferrer" className="btn mt-4 min-h-11 px-5 text-sm">
          Track on courier site <FiExternalLink aria-hidden="true" />
        </a>
      )}
    </section>
  );
}

/** Who cancelled and why. */
export function CancellationPanel({ order }) {
  const c = order.cancellation;
  if (order.status !== 'cancelled' || !c) return null;
  return (
    <section className={`${card} border-red-200`} aria-labelledby="cancel-title">
      <h2 id="cancel-title" className="mb-1 flex items-center gap-2 text-sm font-semibold text-gray-900">
        <FiXCircle className="text-red-600" aria-hidden="true" /> {CANCELLED_BY[c.by] || 'This order was cancelled'}
      </h2>
      <p className="text-sm text-gray-600">
        {c.reason ? <>Reason: {c.reason}. </> : null}
        {c.at ? `Cancelled on ${dateTime(c.at)}.` : ''}
      </p>
    </section>
  );
}

/** The return request and where it stands. */
export function ReturnPanel({ order }) {
  const r = order.return_request;
  const stage = returnStage(order);
  if (!r || !stage) return null;
  const rejected = stage.step < 0;
  return (
    <section className={card} aria-labelledby="return-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="return-title" className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <FiRotateCcw className="text-brand" aria-hidden="true" /> Return
        </h2>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stage.tone}`}>{stage.label}</span>
      </div>

      {!rejected && (
        <ol className="mb-4 grid grid-cols-5 gap-1" aria-label="Return progress">
          {RETURN_STEPS.map((label, i) => (
            <li key={label} className="flex flex-col gap-1">
              <span className={`h-1.5 rounded-full ${i <= stage.step ? 'bg-brand' : 'bg-gray-200'}`} />
              <span className={`text-[11px] leading-tight ${i <= stage.step ? 'font-medium text-gray-900' : 'text-gray-500'}`}>
                {label}
                {i === stage.step && <span className="sr-only"> (current)</span>}
              </span>
            </li>
          ))}
        </ol>
      )}

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-gray-500">Items</dt>
          <dd className="text-gray-900">{(r.items || []).map((l) => `${l.name || 'Item'} × ${l.qty}`).join(', ')}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Reason</dt>
          <dd className="text-gray-900">{r.reason_text || r.reason}{r.details ? ` · “${r.details}”` : ''}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Refund</dt>
          <dd className="text-gray-900">{rupees(r.amount)} to {refundTo(order, r.refund_method)}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Requested</dt>
          <dd className="text-gray-900">{dateTime(r.requested_at)}</dd>
        </div>
      </dl>

      {rejected && (
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          The seller did not accept this return{r.note ? `: ${r.note}` : '.'} If you think this is wrong, contact us from Help and quote order #{order.order_number}.
        </p>
      )}
      {!rejected && r.note && <p className="mt-3 text-sm text-gray-600">Seller’s note: {r.note}</p>}
    </section>
  );
}

/** Refund status: started (with the date it should arrive by) or done. */
/** One panel per refund: an order can have several (a missing item, then a return). */
export function RefundPanels({ order }) {
  const list = order.refunds?.length ? order.refunds : order.refund_info ? [order.refund_info] : [];
  return list.map((r, i) => <RefundPanel key={`${r.reason}-${i}`} refund={r} id={`refund-title-${i}`} about={list.length > 1 ? REFUND_REASON[r.reason] : null} />);
}

function RefundPanel({ refund, id, about }) {
  if (!refund?.status) return null;
  const done = refund.status === 'processed';
  return (
    <section className={`${card} ${done ? 'border-brand/30' : 'border-info-200'}`} aria-labelledby={id}>
      <h2 id={id} className="mb-1 text-sm font-semibold text-gray-900">
        {done ? `Refunded ${rupees(refund.amount)}` : `Refund of ${rupees(refund.amount)} started`}{about ? ` · ${about}` : ''}
      </h2>
      <p className="text-sm text-gray-600">
        {done
          ? `Sent to ${refundMethodText(refund.method)} on ${shortDate(refund.processed_at)}.`
          : `It goes to ${refundMethodText(refund.method)}${refund.expected_by ? ` and should reach you by ${shortDate(refund.expected_by)}` : ''}.`}
      </p>
    </section>
  );
}
