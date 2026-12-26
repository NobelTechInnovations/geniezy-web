'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { FiCheckCircle } from 'react-icons/fi';
import SponsoredSpace from '../components/ads/SponsoredSpace';
import { orderApi } from '../redux/services/apiService';
import useMine from '../hooks/useMine';
import LoadProblem from '../components/ui/LoadProblem';
import Skeleton from '../components/ui/Skeleton';
import { placedMoney } from '../shared/payment';
import { ORDER_STEPS, DeliveryBadge, stoppedHelp, isStopped, statusLabel, statusTone, stepIndex } from '../shared/orderStatus';

const TONE = { good: 'text-brand', wait: 'text-amber-800', plain: 'text-gray-600' };

/** One checkout can be several orders, one for each shop: those of the checkout just paid for (back from PayU), else of the newest. */
function ofOneCheckout(all) {
  const wanted = new URLSearchParams(window.location.search).get('group');
  const group = all.some((o) => o.order_group_id === wanted) ? wanted : all[0]?.order_group_id;
  return group ? all.filter((o) => o.order_group_id === group) : all.slice(0, 1);
}

export default function OrderSuccess() {
  const { data, error, load } = useMine(orderApi.getMyOrders, 'We couldn’t load your order. If you placed it, it is safe.');
  const orders = useMemo(() => data && ofOneCheckout(data), [data]);

  if (!orders?.length) {
    return (
      <main className="bg-canvas min-h-screen">
        {!orders && !error ? (
          <div className="container mx-auto max-w-5xl px-4 py-6" aria-busy="true" aria-label="Loading your order">
            <Skeleton className="mb-5 h-56" rounded="rounded-2xl" />
            <Skeleton className="h-48" rounded="rounded-2xl" />
          </div>
        ) : (
          <div className="container mx-auto max-w-5xl px-4 py-6">
            {error ? <LoadProblem text={error} onRetry={load} /> : <p className="card p-6 text-center text-sm text-gray-600">You have no orders yet.</p>}
            <Link href="/orders" className="btn-plain mt-4 min-h-11 px-5 text-sm">View your orders</Link>
          </div>
        )}
      </main>
    );
  }

  const totalAmount = orders.reduce((sum, o) => sum + Number(o.final_amount || 0), 0);
  const delivery = orders[0].orderCustomer;
  const money = placedMoney(orders);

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
          {money && <p className={`mb-2 text-[13px] ${TONE[money.tone]}`}>{money.text}</p>}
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
                  {stoppedHelp(order) && <p className="text-sm text-gray-500 mt-2">{stoppedHelp(order)}</p>}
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
