'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiCheckCircle } from 'react-icons/fi';
import SponsoredSpace from '../components/ads/SponsoredSpace';
import { orderApi } from '../redux/services/apiService';
import { loginUrl } from '../services/session';
import { ORDER_STEPS, DeliveryBadge, STOPPED_HELP, isStopped, statusLabel, statusTone, stepIndex } from '../shared/orderStatus';

export default function OrderSuccess() {
  const router = useRouter();
  const [orders, setOrders] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('geniezy_token') : null;
    if (!token) {
      router.push(loginUrl(window.location.pathname + window.location.search));
      return;
    }

    const fetchLatestOrder = async () => {
      try {
        setLoading(true);
        const response = await orderApi.getMyOrders();
        if (response.success && response.data?.length > 0) {
          // getMyOrders is sorted newest-first. A single checkout can split
          // into several orders (one per seller) — show every order that
          // shares the most recent order_group_id together.
          // Back from PayU: show the checkout that was just paid for.
          const wanted = new URLSearchParams(window.location.search).get('group');
          const latestGroupId = (wanted && response.data.some((o) => o.order_group_id === wanted)) ? wanted : response.data[0].order_group_id;
          const latestOrders = latestGroupId
            ? response.data.filter((o) => o.order_group_id === latestGroupId)
            : [response.data[0]];
          setOrders(latestOrders);
        } else {
          setError('No recent order found');
        }
      } catch (err) {
        if (err.response?.status === 401) {
          router.push(loginUrl(window.location.pathname + window.location.search));
          return;
        }
        setError(err.response?.data?.message || 'Could not load your order');
      } finally {
        setLoading(false);
      }
    };

    fetchLatestOrder();
  }, [router]);

  if (loading) {
    return (
      <main className="bg-canvas min-h-screen flex items-center justify-center">
        <div role="status" className="text-sm text-gray-600">Loading your order…</div>
      </main>
    );
  }

  if (error || !orders) {
    return (
      <main className="bg-canvas min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="mb-4 text-sm text-gray-600">{error}</p>
          <Link href="/orders" className="btn-plain min-h-11 px-5 text-sm">View your orders</Link>
        </div>
      </main>
    );
  }

  const totalAmount = orders.reduce((sum, o) => sum + Number(o.final_amount || 0), 0);
  const delivery = orders[0].orderCustomer;

  return (
    <main className="bg-canvas min-h-screen">
      <div className="container mx-auto max-w-5xl px-4 py-6">

        {/* Confirmation banner */}
        <div className="card p-6 mb-5">
          <div className="flex items-center gap-2 mb-2">
            <FiCheckCircle className="text-2xl text-brand" aria-hidden="true" />
            <h1 className="text-lg font-semibold text-gray-900">
              {orders.length > 1 ? 'Your orders are placed' : 'Your order is placed'}
            </h1>
          </div>
          <p className="mb-1 text-sm text-gray-600">
            {orders.length > 1 ? 'Each shop will confirm its order shortly.' : 'The shop will confirm your order shortly.'} You can follow it in Your orders.
          </p>
          {delivery?.address && (
            <p className="mb-1 text-sm text-gray-600">
              Delivering to: {delivery.address}{delivery.pincode ? ` - ${delivery.pincode}` : ''}
            </p>
          )}
          <p className="mb-1 mt-3 text-lg font-semibold text-gray-900">
            Total ₹{totalAmount.toLocaleString('en-IN')}
          </p>
          {orders.every((o) => o.payment?.status === 'paid') && (
            <p className="text-[13px] text-brand mb-2">Payment received. Your order has gone to the shop.</p>
          )}
          {orders.some((o) => o.payment?.status === 'awaiting_payment') && (
            <p className="text-[13px] text-amber-800 mb-2">Waiting for the bank to confirm your payment. We send the order to the shop as soon as it does.</p>
          )}
          {orders.every((o) => (o.payment?.method || 'cod') === 'cod') && (
            <p className="text-[13px] text-gray-600 mb-2">Cash on delivery: pay when your order arrives.</p>
          )}
          {orders.length > 1 && (
            <p className="text-[13px] text-gray-600 mb-2">
              Split into {orders.length} shipments: each seller packs and sends their items separately.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/orders" className="btn min-h-11 px-5 text-sm">View your orders</Link>
            <Link href="/" className="btn-plain min-h-11 px-5 text-sm">Continue shopping</Link>
          </div>
        </div>

        {/* One status card per order (usually one, but a multi-seller
            checkout produces several independent orders) */}
        {orders.map((order) => {
          const doneCount = stepIndex(order.status) + 1;
          const isCancelled = isStopped(order.status);
          return (
            <div key={order._id} className="card p-6 mb-5">
              <div className="flex items-center justify-between mb-1">
                <p className="font-semibold text-gray-900">Order #{order.order_number}</p>
                <span className="text-sm font-medium text-gray-700">
                  ₹{Number(order.final_amount || 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 mb-5">
                <DeliveryBadge type={order.delivery_type} />
                <Link href={`/orders/${order._id}`} className="text-xs text-brand hover:underline">Follow this order</Link>
              </div>

              {isCancelled ? (
                <div>
                  <span className={`inline-block text-sm font-semibold px-3 py-1 rounded-full ${statusTone(order.status)}`}>
                    {statusLabel(order.status)}
                  </span>
                  {STOPPED_HELP[order.status] && <p className="text-sm text-gray-500 mt-2">{STOPPED_HELP[order.status]}</p>}
                </div>
              ) : (
                <div className="flex items-start justify-between relative">
                  <div className="absolute top-4 left-0 right-0 h-0.5 bg-gray-200" />
                  <div
                    className="absolute top-4 left-0 h-0.5 bg-brand transition-all"
                    style={{ width: `${((doneCount - 1) / (ORDER_STEPS.length - 1)) * 100}%` }}
                  />
                  {ORDER_STEPS.map((step, idx) => {
                    const done = idx < doneCount;
                    return (
                      <div key={step.key} className="flex flex-col items-center z-10 flex-1">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                            done ? 'bg-brand border-brand text-white' : 'bg-white border-gray-300 text-gray-500'
                          }`}
                        >
                          {done ? <FiCheckCircle className="text-sm" /> : <span className="text-xs">{idx + 1}</span>}
                        </div>
                        <p className={`text-xs mt-2 text-center font-medium leading-tight ${done ? 'text-brand' : 'text-gray-500'}`}>
                          {step.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        <SponsoredSpace space="row" />
      </div>
    </main>
  );
}
