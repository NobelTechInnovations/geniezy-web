"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiPackage, FiChevronRight, FiSearch, FiRotateCcw, FiXCircle, FiExternalLink } from "react-icons/fi";
import { orderApi } from "../redux/services/apiService";
import { DeliveryBadge, isStopped, rupees, shortDate, statusLabel, statusTone, returnStage } from "../shared/orderStatus";
import usePageTitle from "../hooks/usePageTitle";

const RETURN_STATUSES = ["return_requested", "return_in_process", "return_rejected", "returned", "refunded"];
const TABS = [
  { key: "all", label: "All", match: () => true },
  { key: "open", label: "In progress", match: (o) => !isStopped(o.status) && o.status !== "delivered" && !RETURN_STATUSES.includes(o.status) },
  { key: "delivered", label: "Delivered", match: (o) => o.status === "delivered" },
  { key: "returns", label: "Returns", match: (o) => RETURN_STATUSES.includes(o.status) || !!o.return_request },
  { key: "cancelled", label: "Cancelled", match: (o) => isStopped(o.status) },
];

const chip = "inline-flex min-h-10 items-center gap-1 rounded-full px-4 text-xs font-semibold transition";

/** One line on where the order stands, under the items. */
function statusLine(order) {
  const stage = returnStage(order);
  if (stage) return stage.label;
  if (order.status === "delivered") {
    const until = order.actions?.return_open_until;
    return `Delivered${order.delivered_at ? ` on ${shortDate(order.delivered_at)}` : ""}${until ? ` · return until ${shortDate(until)}` : ""}`;
  }
  if (order.status === "cancelled") return order.cancellation?.by === "buyer" ? "You cancelled this order" : "Cancelled";
  if (order.tracking?.tracking_id) return `Shipped with ${order.tracking.courier || "courier"} · ${order.tracking.tracking_id}`;
  return statusLabel(order.status);
}

export default function OrdersPage() {
  usePageTitle("Your orders");
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("geniezy_token") : null;
    if (!token) {
      router.push("/login?redirect=/orders");
      return;
    }

    const fetchOrders = async () => {
      try {
        setLoading(true);
        const response = await orderApi.getMyOrders();
        if (response.success) {
          setOrders(response.data || []);
        } else {
          setError(response.message || "Failed to load orders");
        }
      } catch (err) {
        if (err.response?.status === 401) {
          router.push("/login?redirect=/orders");
          return;
        }
        setError(err.response?.data?.message || "Failed to load orders");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [router]);

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.key, orders.filter(t.match).length])), [orders]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = TABS.find((t) => t.key === tab)?.match || (() => true);
    return orders.filter((o) => match(o) && (!q
      || String(o.order_number || "").toLowerCase().includes(q)
      || (o.items || []).some((it) => String(it.product_instance?.name || "").toLowerCase().includes(q))));
  }, [orders, tab, query]);

  return (
    <main className="bg-gray-50 min-h-screen">
      <div className="container mx-auto max-w-4xl px-4 py-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-xl font-semibold text-gray-900">Your orders</h1>
          <Link href="/returns" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand hover:underline">
            <FiRotateCcw aria-hidden="true" /> Returns &amp; refunds
          </Link>
        </div>

        {!loading && !error && orders.length > 0 && (
          <div className="mb-4 space-y-3">
            <div className="relative">
              <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by product or order number"
                aria-label="Search your orders"
                className="w-full min-h-11 rounded-full border border-gray-300 bg-white pl-10 pr-4 text-base focus:border-brand focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter orders">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className={`${chip} shrink-0 border ${tab === t.key ? "border-brand bg-brand text-white" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"}`}
                >
                  {t.label}
                  <span className={tab === t.key ? "text-white/80" : "text-gray-500"}>{counts[t.key]}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading orders">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 animate-pulse">
                <div className="h-4 w-1/3 bg-gray-200 rounded mb-3" />
                <div className="flex gap-3">
                  <div className="h-16 w-16 bg-gray-200 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-2/3 bg-gray-200 rounded" />
                    <div className="h-3 w-1/3 bg-gray-200 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white rounded-xl border border-red-100 shadow-sm p-6 text-center text-red-600 text-sm" role="alert">
            {error}
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm flex flex-col items-center py-16 text-center">
            <FiPackage className="text-5xl text-gray-300 mb-4" aria-hidden="true" />
            <h2 className="text-xl font-semibold text-gray-700 mb-2">No orders yet</h2>
            <p className="text-gray-500 text-sm mb-6">When you buy something, you can follow it here.</p>
            <Link href="/" className="inline-flex min-h-11 items-center bg-brand text-white px-6 rounded-full font-semibold text-sm hover:bg-brand-dark transition">
              Start shopping
            </Link>
          </div>
        ) : shown.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-8 text-center">
            <p className="text-sm text-gray-600">No orders match{query ? ` “${query}”` : " this filter"}.</p>
            <button type="button" onClick={() => { setQuery(""); setTab("all"); }} className="mt-3 min-h-11 text-sm font-medium text-brand hover:underline">
              Show all orders
            </button>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {shown.map((order) => {
              const items = order.items || [];
              const first = items[0]?.product_instance;
              const extra = Math.max(items.length - 1, 0);
              const actions = order.actions || {};
              return (
                <li key={order._id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between gap-3 px-5 py-3 bg-gray-50 border-b border-gray-100">
                    <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-gray-600">
                      <div className="flex gap-1">
                        <dt className="text-gray-500 uppercase tracking-wide font-medium">Placed</dt>
                        <dd>{shortDate(order.createdAt)}</dd>
                      </div>
                      <div className="flex gap-1">
                        <dt className="text-gray-500 uppercase tracking-wide font-medium">Total</dt>
                        <dd>{rupees(order.final_amount)}</dd>
                      </div>
                      <div className="flex gap-1">
                        <dt className="text-gray-500 uppercase tracking-wide font-medium">Order</dt>
                        <dd>#{order.order_number}</dd>
                      </div>
                    </dl>
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full shrink-0 ${statusTone(order.status)}`}>
                      {statusLabel(order.status)}
                    </span>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center gap-4 px-5 py-4">
                    <Link href={`/orders/${order._id}`} className="flex items-start gap-3 flex-1 min-w-0 group">
                      <div className="flex -space-x-3 shrink-0">
                        {items.slice(0, 3).map((it, i) => (
                          <div key={it._id || i} className="w-16 h-16 rounded-lg bg-white border border-gray-200 overflow-hidden flex items-center justify-center">
                            {it.product_instance?.image
                              // eslint-disable-next-line @next/next/no-img-element
                              ? <img src={it.product_instance.image} alt="" className="w-full h-full object-contain" />
                              : <FiPackage className="text-brand text-xl" aria-hidden="true" />}
                          </div>
                        ))}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 text-sm group-hover:underline line-clamp-2">
                          {first?.name || "Order item"}
                          {extra > 0 && <span className="text-gray-500 font-normal"> +{extra} more</span>}
                        </p>
                        <p className="text-xs text-gray-600 mt-1">{statusLine(order)}</p>
                        <DeliveryBadge type={order.delivery_type} className="mt-1.5" />
                      </div>
                    </Link>

                    <div className="flex flex-wrap gap-2 md:justify-end">
                      {actions.can_return && (
                        <Link href={`/orders/${order._id}?action=return`} className={`${chip} bg-brand text-white hover:bg-brand-dark`}>
                          <FiRotateCcw aria-hidden="true" /> Return
                        </Link>
                      )}
                      {actions.can_cancel && (
                        <Link href={`/orders/${order._id}?action=cancel`} className={`${chip} border border-red-300 text-red-700 hover:bg-red-50`}>
                          <FiXCircle aria-hidden="true" /> Cancel
                        </Link>
                      )}
                      {order.tracking?.url && (
                        <a href={order.tracking.url} target="_blank" rel="noopener noreferrer" className={`${chip} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
                          Track <FiExternalLink aria-hidden="true" />
                        </a>
                      )}
                      <Link href={`/orders/${order._id}`} className={`${chip} border border-brand text-brand hover:bg-brand hover:text-white`}>
                        Details <FiChevronRight aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
