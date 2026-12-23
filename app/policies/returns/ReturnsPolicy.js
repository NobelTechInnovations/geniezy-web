'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { orderApi } from '@/app/redux/services/apiService';

const H2 = ({ id, children }) => <h2 id={id} className="mt-8 scroll-mt-24 text-lg font-semibold text-gray-900">{children}</h2>;

/** A number from the live policy, or a short placeholder while it loads. */
const N = ({ v }) => (v == null ? <span className="inline-block h-4 w-6 animate-pulse rounded bg-gray-200 align-middle" aria-label="loading" /> : <strong>{v}</strong>);

/**
 * Cancellation, return and refund policy. The windows come from
 * /v1/shop/orders/options: the same values the order pages enforce.
 */
export default function ReturnsPolicy() {
  const [o, setO] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    orderApi.getOptions().then((r) => (r?.success ? setO(r.data) : setFailed(true))).catch(() => setFailed(true));
  }, []);

  const days = o?.return_window_days;
  const hours = o?.same_day_only_return_hours;
  const refundDays = o?.refund_days;
  const returnReasons = Object.values(o?.return_reasons || {});

  return (
    <div className="max-w-none text-gray-700">
      {failed && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          The current return windows could not be loaded. Your order page always shows the exact date you can return each item until.
        </p>
      )}

      <nav aria-label="On this page" className="mt-4 flex flex-wrap gap-2 text-sm">
        {[['cancel', 'Cancelling'], ['returns', 'Returns'], ['how', 'How to return'], ['refunds', 'Refunds']].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="inline-flex min-h-10 items-center rounded-full border border-gray-300 px-4 text-gray-700 hover:bg-gray-50">{label}</a>
        ))}
      </nav>

      <H2 id="cancel">Cancelling an order</H2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        <li>You can cancel free of charge until the delivery partner picks up your order. Open the order and choose <strong>Cancel order</strong>. Once a same-day order is on its way, you can still cancel at your door: give the delivery partner the cancel code shown in your order instead of the delivery code.</li>
        <li>An order sent by courier can no longer be cancelled once it has shipped. You can return it after delivery instead.</li>
        <li>If the seller cannot fulfil your order, or a same-day order is not shipped in time, the order is cancelled and you are told on the order page.</li>
        <li>If you paid online, the full amount is refunded to your original payment method within <N v={refundDays} /> days of the cancellation.</li>
      </ul>

      <H2 id="returns">Returns</H2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        <li>Most items can be returned within <N v={days} /> days of delivery.</li>
        <li>Groceries and other same-day-only items can be returned within <N v={hours} /> hours of delivery, and only if they arrive damaged, wrong, missing or expired.</li>
        <li>You can return part of an order: choose the items and how many of each.</li>
        <li>Each item on your order page shows the date you can return it until.</li>
      </ul>
      {returnReasons.length > 0 && (
        <p className="mt-3 text-sm">Reasons you can choose: {returnReasons.join(', ')}.</p>
      )}

      <H2 id="how">How to return</H2>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5">
        <li>Go to <Link href="/orders" className="font-medium text-brand hover:underline">Your orders</Link>, open the delivered order and choose <strong>Return items</strong>.</li>
        <li>Choose the items and the reason, and tell us what happened. If the item is damaged, wrong, expired or not as described, add photos that show it.</li>
        <li>If you paid in cash on delivery, enter the UPI ID where you want the refund.</li>
        <li>The seller reviews the request. If it is not approved, the reason is shown on your order.</li>
        <li>For a same-day order, an Oykloom delivery partner collects the item at your door. They check that it is the right item and in the condition you described, and take photos of it. When you hand it over, give them the return code shown in your order.</li>
        <li>For an order sent by courier, the seller arranges the pickup with you.</li>
        <li>If an item does not pass the check, it stays with you and Oykloom decides what happens next. If you miss the delivery partner, another one comes later.</li>
        <li>If something was missing, there is nothing to send back.</li>
        <li>Changed your mind? You can keep the item until it is collected: open the order and choose <strong>I’ll keep the item</strong>. The same return can’t be asked for again.</li>
      </ol>

      <H2 id="refunds">Refunds</H2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        <li>Your refund starts as soon as the returned item is back with the seller, or as soon as the request is approved when there is nothing to send back. It reaches you within <N v={refundDays} /> days.</li>
        <li>Orders paid online are refunded to the original payment method; cash-on-delivery orders to the UPI ID you gave.</li>
        <li>You get back the price you paid for the returned items.</li>
        <li>Follow every return and refund on <Link href="/returns" className="font-medium text-brand hover:underline">Returns &amp; refunds</Link>.</li>
      </ul>

      <p className="mt-8 rounded-lg bg-gray-50 px-4 py-3 text-sm">
        Something not right? See <Link href="/help" className="font-medium text-brand hover:underline">Help &amp; FAQs</Link> and quote your order number when you contact us.
      </p>
    </div>
  );
}
