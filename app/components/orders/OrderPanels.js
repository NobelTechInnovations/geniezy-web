'use client';

import { useState } from 'react';
import { FiCopy, FiCheck, FiTruck, FiRotateCcw, FiXCircle, FiExternalLink } from 'react-icons/fi';
import { fileUrl } from '@/app/redux/services/apiService';
import { CANCELLED_BY, DOOR_STATUSES, REFUND_REASON, dateTime, refundMethodText, returnStage, returnSteps, rupees, shortDate } from '@/app/shared/orderStatus';
import { refundTo } from '@/app/shared/payment';
import { returnNow } from '@/app/shared/returns';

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
/**
 * Same-day orders: the code the buyer gives the driver at the door, the driver, and (22 Dec 2026)
 * the cancel code that cancels it at the door instead. Hidden once the order is delivered or stopped.
 */
export function DoorCodesPanel({ order }) {
  // Cancelled in the app as the driver picked it up: only the cancel code matters now.
  if (order?.status === 'cancelled' && order.cancel_late && order.cancel_otp) {
    return (
      <section className={card} aria-labelledby="door-title">
        <h2 id="door-title" className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900">
          <FiTruck className="text-brand" aria-hidden="true" /> Your cancel code
        </h2>
        <p className="text-sm text-gray-600">The delivery partner had already picked up your order when you cancelled. If it reaches you, give them this code and they take it back.</p>
        <p className="mt-2 font-mono text-2xl font-semibold tracking-[0.3em] text-gray-900" aria-label={`Cancel code ${order.cancel_otp.split('').join(' ')}`}>{order.cancel_otp}</p>
      </section>
    );
  }
  if (!order?.delivery_otp || !DOOR_STATUSES.includes(order.status)) return null;
  const onTheWay = order.status === 'out_for_delivery';
  return (
    <section className={card} aria-labelledby="door-title">
      <h2 id="door-title" className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
        <FiTruck className="text-brand" aria-hidden="true" /> {onTheWay ? 'Your order is on its way' : 'Delivery'}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-sm font-medium text-gray-900">Delivery code</p>
          <p className="text-xs text-gray-500">Give it to the delivery partner only when your order reaches you.</p>
          <p className="mt-2 flex items-center gap-2 font-mono text-2xl font-semibold tracking-[0.3em] text-gray-900" aria-label={`Delivery code ${order.delivery_otp.split('').join(' ')}`}>
            {order.delivery_otp}
          </p>
        </div>
        {order.cancel_otp && (
          <div>
            <p className="text-sm font-medium text-gray-900">Cancel code</p>
            <p className="text-xs text-gray-500">
              {onTheWay
                ? "Don't want it any more? Give this code to the delivery partner at your door instead."
                : 'Once your order is on its way, this code cancels it at the door.'}
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-[0.3em] text-gray-500" aria-label={`Cancel code ${order.cancel_otp.split('').join(' ')}`}>
              {order.cancel_otp}
            </p>
          </div>
        )}
      </div>
      {order.driver?.name ? (
        <p className="mt-4 text-sm text-gray-600">
          {order.driver.name}{order.driver.vehicle_number ? ` (${order.driver.vehicle_number})` : ''} is your delivery partner.
          {order.driver.phone && <> <a href={`tel:${order.driver.phone}`} className="font-medium text-brand underline">Call</a></>}
        </p>
      ) : order.status !== 'out_for_delivery' ? (
        <p className="mt-4 text-sm text-gray-600">We are finding a delivery partner.</p>
      ) : null}
    </section>
  );
}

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

/** The steps of a return as a bar. */
export function ReturnSteps({ order }) {
  const steps = returnSteps(order);
  if (!steps.length) return null;
  return (
    <ol className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-label="Return progress">
      {steps.map((s) => (
        <li key={s.label} className="flex flex-col gap-1">
          <span className={`h-1.5 rounded-full ${s.done ? 'bg-brand' : 'bg-gray-200'}`} />
          <span className={`text-[11px] leading-tight ${s.done ? 'font-medium text-gray-900' : 'text-gray-500'}`}>
            {s.label}
            {s.current && <span className="sr-only"> (current)</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Photos({ title, photos }) {
  if (!photos?.length) return null;
  return (
    <div className="mt-4">
      <p className="text-sm text-gray-500">{title}</p>
      <ul className="mt-1 flex flex-wrap gap-2">
        {photos.map((p, i) => (
          <li key={p.url}>
            <a href={fileUrl(p.url)} target="_blank" rel="noopener noreferrer" className="block h-20 w-20 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fileUrl(p.url)} alt={p.label || `Photo ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The return request: what happens now, the code for the delivery partner, what they checked, and the request itself. */
export function ReturnPanel({ order, onKeep }) {
  const r = order.return_request;
  const stage = returnStage(order);
  if (!r || !stage) return null;
  const now = returnNow(order);
  const closed = stage.step < 0;
  const checks = r.pickup?.checks || [];
  return (
    <section className={card} aria-labelledby="return-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="return-title" className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <FiRotateCcw className="text-brand" aria-hidden="true" /> Return
        </h2>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stage.tone}`}>{stage.label}</span>
      </div>

      {!closed && <div className="mb-4"><ReturnSteps order={order} /></div>}

      {now && (
        <div className={`mb-4 rounded-lg px-4 py-3 ${stage.key === 'rejected' || stage.key === 'review' ? 'bg-amber-50' : 'bg-gray-50'}`} role="status">
          <p className="text-sm font-semibold text-gray-900">{now.title}</p>
          <p className="mt-0.5 text-sm text-gray-700">{now.text}</p>
          {now.code && (
            <>
              <p className="mt-3 text-xs font-medium text-gray-700">Return code</p>
              <p className="font-mono text-2xl font-semibold tracking-[0.3em] text-gray-900" aria-label={`Return code ${now.code.split('').join(' ')}`}>{now.code}</p>
            </>
          )}
          {now.driver?.name && (
            <p className="mt-2 text-sm text-gray-600">
              {now.driver.name}{now.driver.vehicle_number ? ` (${now.driver.vehicle_number})` : ''} is your delivery partner.
              {now.driver.phone && <> <a href={`tel:${now.driver.phone}`} className="font-medium text-brand underline">Call</a></>}
            </p>
          )}
        </div>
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
        {!closed && (
          <div>
            <dt className="text-gray-500">Refund</dt>
            <dd className="text-gray-900">{rupees(r.amount)} to {refundTo(order, r.refund_method)}</dd>
          </div>
        )}
        <div>
          <dt className="text-gray-500">Requested</dt>
          <dd className="text-gray-900">{dateTime(r.requested_at)}</dd>
        </div>
      </dl>

      <Photos title="Your photos" photos={(r.photos || []).map((url) => ({ url }))} />

      {checks.length > 0 && (
        <div className="mt-4">
          <p className="text-sm text-gray-500">Checked at your door</p>
          <ul className="mt-1 space-y-1 text-sm text-gray-900">
            {checks.map((c) => (
              <li key={c.key} className="flex items-start gap-2">
                {c.ok ? <FiCheck className="mt-0.5 shrink-0 text-brand" aria-hidden="true" /> : <FiXCircle className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />}
                <span>{c.question} <span className="font-medium">{c.ok ? 'Yes' : 'No'}</span></span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Photos title="Photos taken by the delivery partner" photos={r.pickup?.photos} />

      {!closed && r.note && <p className="mt-3 text-sm text-gray-600">Seller’s note: {r.note}</p>}
      {order.actions?.can_cancel_return && (
        <button type="button" onClick={onKeep} className="btn-plain mt-4 min-h-11 px-4 text-sm">I’ll keep the item</button>
      )}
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
