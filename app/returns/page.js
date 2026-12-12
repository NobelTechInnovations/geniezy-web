"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiChevronLeft, FiChevronRight, FiPackage, FiRotateCcw } from "react-icons/fi";
import { orderApi } from "../redux/services/apiService";
import { RETURN_STEPS, refundMethodText, returnStage, rupees, shortDate } from "../shared/orderStatus";
import usePageTitle from "../hooks/usePageTitle";

/** The buyer's returns and refunds (cancellation refunds included), newest first. */
export default function ReturnsPage() {
  usePageTitle("Returns & refunds");
  const router = useRouter();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);
  const [options, setOptions] = useState(null);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("geniezy_token") : null;
    if (!token) {
      router.push("/login?redirect=/returns");
      return;
    }
    orderApi.getMyReturns()
      .then((r) => (r?.success ? setOrders(r.data || []) : setError(r?.message || "Could not load your returns")))
      .catch((err) => {
        if (err.response?.status === 401) return router.push("/login?redirect=/returns");
        setError(err.response?.data?.message || "Could not load your returns");
      });
    orderApi.getOptions().then((r) => r?.success && setOptions(r.data)).catch(() => {});
  }, [router]);

  return (
    <main className="bg-gray-50 min-h-screen">
      <div className="container mx-auto max-w-4xl px-4 py-6">
        <Link href="/orders" className="inline-flex min-h-11 items-center gap-1 text-sm text-brand hover:underline">
          <FiChevronLeft aria-hidden="true" /> Your orders
        </Link>
        <h1 className="mt-1 text-xl font-semibold text-gray-900">Returns &amp; refunds</h1>
        <p className="mt-1 text-sm text-gray-600">
          {options
            ? `Return most items within ${options.return_window_days} days of delivery, and groceries within ${options.same_day_only_return_hours} hours if they arrive damaged, wrong, missing or expired. Refunds reach you within ${options.refund_days} days once the item is back with the seller.`
            : "Follow your returns and refunds here."}{" "}
          <Link href="/policies/returns" className="font-medium text-brand hover:underline">Return policy</Link>
        </p>

        <div className="mt-5">
          {error ? (
            <p role="alert" className="rounded-xl border border-red-100 bg-white p-6 text-center text-sm text-red-600">{error}</p>
          ) : !orders ? (
            <div className="space-y-4" aria-busy="true" aria-label="Loading returns">
              {[0, 1].map((i) => <div key={i} className="h-36 animate-pulse rounded-xl bg-gray-200" />)}
            </div>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-gray-100 bg-white py-14 text-center shadow-sm">
              <FiRotateCcw className="mb-3 text-4xl text-gray-300" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-gray-700">No returns or refunds</h2>
              <p className="mt-1 max-w-sm text-sm text-gray-500">To return something, open a delivered order and choose Return items.</p>
              <Link href="/orders" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-dark">
                Go to your orders
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {orders.map((o) => {
                const r = o.return_request;
                const stage = returnStage(o);
                const refund = o.refund_info;
                const first = (r?.items?.[0]?.name) || o.items?.[0]?.product_instance?.name || "Order";
                const img = o.items?.[0]?.product_instance?.image;
                return (
                  <li key={o._id} className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
                    <Link href={`/orders/${o._id}`} className="flex items-start gap-4 p-5 hover:bg-gray-50">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {img ? <img src={img} alt="" className="h-full w-full object-contain" /> : <FiPackage className="text-2xl text-gray-300" aria-hidden="true" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="truncate text-sm font-medium text-gray-900">
                            {r ? `Return: ${first}${(r.items?.length || 0) > 1 ? ` +${r.items.length - 1} more` : ""}` : `Refund for cancelled order`}
                          </p>
                          {stage && <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stage.tone}`}>{stage.label}</span>}
                        </div>
                        <p className="mt-0.5 text-xs text-gray-500">Order #{o.order_number}{r?.requested_at ? ` · requested ${shortDate(r.requested_at)}` : ""}</p>

                        {stage && stage.step >= 0 && r && (
                          <ol className="mt-3 grid grid-cols-5 gap-1" aria-label="Return progress">
                            {RETURN_STEPS.map((label, i) => (
                              <li key={label}>
                                <span className={`block h-1.5 rounded-full ${i <= stage.step ? "bg-brand" : "bg-gray-200"}`} />
                                <span className={`mt-1 block text-[11px] leading-tight ${i <= stage.step ? "text-gray-900" : "text-gray-400"}`}>{label}</span>
                              </li>
                            ))}
                          </ol>
                        )}

                        <p className="mt-3 text-sm text-gray-700">
                          {refund?.status === "processed"
                            ? `${rupees(refund.amount)} refunded to ${refundMethodText(refund.method)} on ${shortDate(refund.processed_at)}.`
                            : ["initiated", "processing", "failed"].includes(refund?.status)
                              ? `${rupees(refund.amount)} on its way to ${refundMethodText(refund.method)}${refund.expected_by ? `, by ${shortDate(refund.expected_by)}` : ""}.`
                              : stage?.key === "rejected"
                                ? `The seller did not accept this return${r?.note ? `: ${r.note}` : "."}`
                                : r ? `Refund of ${rupees(r.amount)} to ${refundMethodText(r.refund_method)} once the item is back with the seller.` : ""}
                        </p>
                      </div>
                      <FiChevronRight className="mt-1 shrink-0 text-gray-400" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
