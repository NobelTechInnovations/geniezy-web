'use client';

import { useEffect, useState, use } from "react";
import usePageTitle from "../../hooks/usePageTitle";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiChevronLeft, FiPackage, FiMapPin, FiCreditCard, FiHelpCircle, FiRotateCcw, FiXCircle, FiMessageSquare } from "react-icons/fi";
import { orderApi } from "@/app/redux/services/apiService";
import { DOOR_STATUSES, ORDER_STEPS, DELIVERY_TYPE, DeliveryBadge, stoppedHelp, isStopped, orderNow, rupees, statusLabel, stepIndex, shortDate, dateTime, waitsForPayment } from "@/app/shared/orderStatus";
import { billLines, payLater, paymentLabel, paymentState } from "@/app/shared/payment";
import { TrackingPanel, CancellationPanel, ReturnPanel, RefundPanels, DoorCodesPanel } from "@/app/components/orders/OrderPanels";
import CancelOrderDialog from "@/app/components/orders/CancelOrderDialog";
import ReturnRequestDialog from "@/app/components/orders/ReturnRequestDialog";
import KeepItemDialog from "@/app/components/orders/KeepItemDialog";
import { useToast } from "@/app/components/ui/Toast";
import { returnIsLive } from "@/app/shared/returns";
import { loginUrl } from "@/app/services/session";
import { OrderService } from "@/app/services/cart/orderPlaceService";

const pill = "min-h-11 px-5 text-sm";

export default function OrderDetailPage({ params }) {
  const { orderId } = use(params);
  const router = useRouter();
  const showToast = useToast();
  const [order, setOrder] = useState(null);
  usePageTitle(order ? `Order #${order.order_number}` : null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [options, setOptions] = useState(null);
  const [dialog, setDialog] = useState(null); // 'cancel' | 'return' | 'keep'
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("geniezy_token") : null;
    if (!token) {
      router.push(`/login?redirect=${encodeURIComponent(`/orders/${orderId}`)}`);
      return;
    }

    const fetchOrder = async () => {
      try {
        setLoading(true);
        const response = await orderApi.getOrderDetail(orderId);
        if (response.success) {
          setOrder(response.data);
        } else {
          setError(response.message || "Order not found");
        }
      } catch (err) {
        if (err.response?.status === 401) {
          router.push(loginUrl(window.location.pathname + window.location.search));
          return;
        }
        setError(err.response?.data?.message || "Order not found");
      } finally {
        setLoading(false);
      }
    };

    if (orderId) fetchOrder();
    orderApi.getOptions().then((r) => r?.success && setOptions(r.data)).catch(() => {});
  }, [orderId, router]);

  // On its way to the buyer or back to the shop: the page follows by itself while it is being looked at.
  const live = DOOR_STATUSES.includes(order?.status) || returnIsLive(order);
  useEffect(() => {
    if (!live) return undefined;
    const look = () => {
      if (document.visibilityState !== "visible") return;
      orderApi.getOrderDetail(orderId).then((r) => r?.success && setOrder(r.data)).catch(() => { /* the next look */ });
    };
    const timer = setInterval(look, 30000);
    document.addEventListener("visibilitychange", look);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", look); };
  }, [live, orderId]);

  // ?action=return from the orders list opens the return form straight away.
  useEffect(() => {
    if (!order) return;
    const action = new URLSearchParams(window.location.search).get("action");
    if (action === "return" && order.actions?.can_return) setDialog("return");
    if (action === "cancel" && order.actions?.can_cancel) setDialog("cancel");
  }, [order]);

  if (loading) {
    return (
      <main className="bg-canvas min-h-screen">
        <div className="container mx-auto max-w-5xl px-4 py-6 animate-pulse" aria-busy="true" aria-label="Loading order">
          <div className="h-4 w-32 bg-gray-200 rounded mb-5" />
          <div className="h-40 bg-gray-100 rounded-2xl mb-5" />
          <div className="h-32 bg-gray-100 rounded-2xl" />
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="bg-canvas min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p role="alert" className="mb-4 text-sm text-red-700">{error || "Order not found"}</p>
          <Link href="/orders" className="btn-plain min-h-11 px-5 text-sm">Back to orders</Link>
        </div>
      </main>
    );
  }

  const stepIdx = stepIndex(order.status);
  const delivery = order.delivery; // populated OrderCustomer snapshot
  const subtotal = Number(order.sub_total_amount || 0);
  const fees = order.extra?.fees || {};
  const deliveryFee = Number(fees.delivery ?? order.shipping ?? 0);
  const platformFee = Number(fees.platform || 0);
  const handlingFee = Number(fees.handling || 0);
  const tax = Number(order.tax || 0);
  const discount = Number(order.discount || 0);
  const total = Number(order.final_amount || 0);
  const offer = order.extra?.offer?.amount ? order.extra.offer : null;
  const updates = [...(order.timeline || [])].reverse();
  const actions = order.actions || {};
  const deliveredAt = order.delivered_at;

  const onChanged = (updated, message) => {
    // The action's answer is the bare order; keep the address already shown.
    setOrder((prev) => ({ ...updated, delivery: typeof updated.delivery === "object" && updated.delivery ? updated.delivery : prev.delivery }));
    setDialog(null);
    showToast(message, "success");
    window.history.replaceState(null, "", `/orders/${order._id}`);
  };

  // The payment that was not finished, started again. Paid or closed meanwhile: the order shows how it is now.
  const payNow = async () => {
    setPaying(true);
    try {
      OrderService.goToGateway(await OrderService.payuStart(order.order_group_id));
    } catch (err) {
      showToast(err.message, "error");
      setPaying(false);
      orderApi.getOrderDetail(orderId).then((r) => r?.success && setOrder(r.data)).catch(() => { /* the page stays as it is */ });
    }
  };

  return (
    <main className="bg-canvas min-h-screen">
      <div className="container mx-auto max-w-5xl px-4 py-6">
        <Link
          href="/orders"
          className="inline-flex min-h-11 items-center gap-1 text-sm text-brand mb-3 hover:underline"
        >
          <FiChevronLeft aria-hidden="true" /> Back to orders
        </Link>

        {/* Header card */}
        <div className="card mb-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-6 py-4 border-b border-gray-200">
            <div>
              <p className="mb-0.5 text-[13px] text-gray-600">Order number</p>
              <h1 className="text-lg font-semibold text-gray-900">#{order.order_number}</h1>
            </div>
            <div className="text-sm text-gray-500 md:text-right">
              Placed on{" "}
              <span className="font-medium text-gray-700">
                {new Date(order.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric", month: "long", year: "numeric",
                })}
              </span>
              {DELIVERY_TYPE[order.delivery_type] && (
                <div className="mt-1 flex md:justify-end items-center gap-2">
                  <DeliveryBadge type={order.delivery_type} />
                  <span className="text-xs text-gray-500">{DELIVERY_TYPE[order.delivery_type].help}</span>
                </div>
              )}
            </div>
          </div>

          {/* Status stepper */}
          <div className="px-6 py-6 border-b border-gray-200">
            {isStopped(order.status) ? (
              <div>
                <span className={`inline-block text-sm font-semibold px-3 py-1 rounded-full ${orderNow(order).tone}`}>
                  {orderNow(order).label}
                </span>
                {stoppedHelp(order) && <p className="text-sm text-gray-500 mt-2">{stoppedHelp(order)}</p>}
              </div>
            ) : waitsForPayment(order) ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className={`inline-block text-sm font-semibold px-3 py-1 rounded-full ${orderNow(order).tone}`}>{orderNow(order).label}</span>
                  <p className="mt-2 max-w-xl text-sm text-gray-600">Your order goes to the shop once it’s paid. If it isn’t paid within about half an hour it closes by itself, and nothing is charged.</p>
                  {payLater(order).note && <p className="mt-1 max-w-xl text-sm font-medium text-gray-900">{payLater(order).note}</p>}
                </div>
                {actions.can_pay && (
                  <button type="button" onClick={payNow} disabled={paying} className={`btn ${pill} shrink-0`}>
                    <FiCreditCard aria-hidden="true" /> {paying ? "Opening…" : payLater(order).button}
                  </button>
                )}
              </div>
            ) : (
              <ol className="flex items-center" aria-label="Order progress">
                {ORDER_STEPS.map((step, idx) => (
                  <li key={step.key} className="flex items-center flex-1 last:flex-none">
                    <div className="flex flex-col items-center z-10">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                          idx <= stepIdx
                            ? "bg-brand border-brand text-white"
                            : "bg-white border-gray-300 text-gray-500"
                        }`}
                        aria-hidden="true"
                      >
                        <span className="text-xs">{idx + 1}</span>
                      </div>
                      <p
                        className={`text-xs mt-2 font-medium text-center max-w-16 ${
                          idx <= stepIdx ? "text-brand" : "text-gray-500"
                        }`}
                      >
                        {step.label}
                        {idx === stepIdx && <span className="sr-only"> (current step)</span>}
                      </p>
                    </div>
                    {idx < ORDER_STEPS.length - 1 && (
                      <div className={`flex-1 h-0.5 mb-5 ${idx < stepIdx ? "bg-brand" : "bg-gray-200"}`} aria-hidden="true" />
                    )}
                  </li>
                ))}
              </ol>
            )}
            {!isStopped(order.status) && !waitsForPayment(order) && stepIdx < 4 && (
              <p className="mt-4 text-sm text-gray-600">
                Now: <span className="font-medium text-gray-900">{orderNow(order).label}</span>
              </p>
            )}
            {deliveredAt && (
              <p className="mt-4 text-sm text-gray-600">Delivered on <span className="font-medium text-gray-900">{dateTime(deliveredAt)}</span></p>
            )}
          </div>

          {/* What the buyer can do now */}
          <div className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-600">
              {actions.can_return && actions.return_open_until
                ? <>You can return items until <span className="font-medium text-gray-900">{shortDate(actions.return_open_until)}</span>.</>
                : actions.can_cancel
                  ? "You can cancel until the delivery partner picks up your order."
                  : actions.cancel_at_door
                    ? "On its way: to cancel, give the delivery partner your cancel code at the door."
                    : order.status === "delivered"
                    ? "The return window for this order has closed."
                    : "Need help with this order?"}
            </p>
            <div className="flex flex-wrap gap-2">
              {actions.can_cancel && (
                <button type="button" onClick={() => setDialog("cancel")} className={`btn-plain ${pill} text-red-700`}>
                  <FiXCircle aria-hidden="true" /> Cancel order
                </button>
              )}
              {actions.can_return && (
                <button type="button" onClick={() => setDialog("return")} className={`btn ${pill}`}>
                  <FiRotateCcw aria-hidden="true" /> Return items
                </button>
              )}
              <Link href={`/account/complaints?order=${encodeURIComponent(order.order_number)}`} className={`btn-plain ${pill}`}>
                <FiMessageSquare aria-hidden="true" /> Report a problem
              </Link>
              <Link href="/help" className={`btn-plain ${pill}`}>
                <FiHelpCircle aria-hidden="true" /> Get help
              </Link>
            </div>
          </div>
        </div>

        <div className="space-y-4 mb-5">
          <DoorCodesPanel order={order} />
          <CancellationPanel order={order} />
          <RefundPanels order={order} />
          <ReturnPanel order={order} onKeep={() => setDialog("keep")} />
          <TrackingPanel tracking={order.tracking} />
        </div>

        {/* Info grid */}
        <div className="grid md:grid-cols-3 gap-4 mb-5">
          {/* Delivery address */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <FiMapPin className="text-brand" aria-hidden="true" />
              <h2 className="font-semibold text-sm text-gray-900">Delivery address</h2>
            </div>
            {delivery ? (
              <>
                <p className="text-sm font-medium text-gray-800">{delivery.name}</p>
                <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                  {delivery.address}
                  {delivery.pincode && <><br />{delivery.pincode}</>}
                  {delivery.phone && <><br />{delivery.phone}</>}
                </p>
              </>
            ) : (
              <p className="text-sm text-gray-500">Address not available</p>
            )}
          </div>

          {/* Payment */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <FiCreditCard className="text-brand" aria-hidden="true" />
              <h2 className="font-semibold text-sm text-gray-900">Payment</h2>
            </div>
            <p className="text-sm text-gray-700">{paymentLabel(order)}</p>
            <p className="text-sm text-gray-500 mt-3">Payment status</p>
            <p className="text-sm font-medium text-gray-800">{paymentState(order)}</p>
          </div>

          {/* Order overview */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <FiPackage className="text-brand" aria-hidden="true" />
              <h2 className="font-semibold text-sm text-gray-900">Order summary</h2>
            </div>
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-500">Items</dt>
                <dd>{rupees(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">Delivery fee</dt>
                <dd className={deliveryFee === 0 ? "text-brand" : ""}>
                  {deliveryFee === 0 ? "Free" : rupees(deliveryFee)}
                </dd>
              </div>
              {platformFee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Platform fee</dt>
                  <dd>{rupees(platformFee)}</dd>
                </div>
              )}
              {handlingFee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Handling fee</dt>
                  <dd>{rupees(handlingFee)}</dd>
                </div>
              )}
              {tax > 0 && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Tax</dt>
                  <dd>{rupees(tax)}</dd>
                </div>
              )}
              {discount > 0 && (
                <div className="flex justify-between text-brand">
                  <dt>Discount</dt>
                  <dd>−{rupees(discount)}</dd>
                </div>
              )}
              {offer && (
                <div className="flex justify-between gap-3 text-brand">
                  <dt>Oykloom offer{offer.code ? ` (${offer.code})` : ""}</dt>
                  <dd className="shrink-0">−{rupees(offer.amount)}</dd>
                </div>
              )}
              <div className="flex justify-between font-semibold text-gray-900 pt-2 border-t border-gray-100 mt-2">
                <dt>Total</dt>
                <dd>{rupees(total)}</dd>
              </div>
              {billLines(order).map((l) => (
                <div key={l.label} className={`flex justify-between gap-3 ${l.strong ? "font-semibold text-gray-900" : "text-brand"}`}>
                  <dt>{l.label}</dt>
                  <dd className="shrink-0">{l.amount < 0 ? `−${rupees(-l.amount)}` : rupees(l.amount)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Product items */}
        <section className="card mb-5" aria-labelledby="items-title">
          <div className="px-5 py-4 border-b border-gray-200">
            <h2 id="items-title" className="font-semibold text-gray-900">Items in this order</h2>
          </div>
          <ul>
            {(order.items || []).map((item, idx) => {
              const returned = Number(item.returned_qty) || 0;
              return (
                <li
                  key={item._id || idx}
                  className="flex items-center justify-between gap-4 px-5 py-4 border-b border-gray-100 last:border-b-0"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-16 shrink-0 rounded-xl bg-tile flex items-center justify-center overflow-hidden">
                      {item.product_instance?.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.product_instance.image} alt="" className="w-full h-full object-contain" />
                      ) : (
                        <FiPackage className="text-2xl text-gray-300" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 text-sm">{item.product_instance?.name || "Product"}</p>
                      <p className="text-xs text-gray-500 mt-0.5">SKU: {item.sku}</p>
                      <p className="text-sm text-gray-700 mt-1">
                        {rupees(item.product_instance?.order_price)} × {item.qty}
                      </p>
                      {returned > 0 && <p className="text-xs font-medium text-gray-600 mt-1">{returned} returned</p>}
                      {order.status === "delivered" && (
                        <p className="text-xs text-gray-500 mt-1">
                          {item.returnable_qty > 0 ? `Returnable until ${shortDate(item.return_by)}` : returned >= item.qty ? "" : "Return window closed"}
                          {item.same_day_only && item.returnable_qty > 0 ? " · only if damaged, wrong, missing or expired" : ""}
                        </p>
                      )}
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-gray-900 shrink-0">{rupees(item.total)}</p>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Status updates, newest first */}
        {updates.length > 0 && (
          <section className="card mb-8" aria-labelledby="updates-title">
            <div className="px-5 py-4 border-b border-gray-200">
              <h2 id="updates-title" className="font-semibold text-gray-900">Updates</h2>
            </div>
            <ol className="px-5 py-3">
              {updates.map((u, i) => (
                <li key={`${u.status}-${u.at}-${i}`} className="flex gap-3 py-2">
                  <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${i === 0 ? "bg-brand" : "bg-gray-300"}`} aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-gray-800">{u.status === "return_rejected" ? orderNow(order).label : statusLabel(u.status)}</p>
                    {u.note && <p className="text-sm text-gray-600">{u.note}</p>}
                    <p className="text-xs text-gray-500">{dateTime(u.at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      {dialog === "cancel" && (
        <CancelOrderDialog
          order={order}
          options={options}
          onClose={() => setDialog(null)}
          onDone={(updated) => onChanged(updated, "Order cancelled")}
        />
      )}
      {dialog === "return" && (
        <ReturnRequestDialog
          order={order}
          options={options}
          onClose={() => setDialog(null)}
          onDone={(updated) => onChanged(updated, "Return requested. The seller will review it.")}
        />
      )}
      {dialog === "keep" && (
        <KeepItemDialog
          order={order}
          onClose={() => setDialog(null)}
          onDone={(updated) => onChanged(updated, "The return stops. Keep the item.")}
        />
      )}
    </main>
  );
}
