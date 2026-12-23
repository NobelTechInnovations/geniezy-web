"use client";

import { formatIndianPrice } from "../shared/utils/priceFormat";
import { useContext, useState, useMemo, useEffect } from "react";
import S3Image from "../shared/utils/S3Image";
import { CheckoutContext } from "./CheckoutShell";
import { useRouter } from 'next/navigation';
import { Banknote, CalendarDays, CircleEllipsis, Clock, CreditCard, Landmark, Smartphone, Wallet } from 'lucide-react';
import { OrderService } from "../services/cart/orderPlaceService";
import AddressForm from "./AddressForm";
import Link from "next/link";
import Dialog from "../components/ui/Dialog";
import api, { accountApi } from "../redux/services/apiService";
import { getLocationFromLocalStorage } from "../services/deliveryLocation";
import { deviceStorage, savedRef } from "../shared/referral";
import { billOf, orderBody } from "./bill";
import { payRows, pickedRow } from "./ways";
import CheckoutOffers from "./CheckoutOffers";

const PAYMENT_PROBLEM = {
  failed: 'Your payment didn’t go through. Nothing was charged for this order, and your cart is still here — try again.',
  pending: 'Your bank hasn’t confirmed the payment yet. We’ll place the order as soon as it does; check Your orders in a few minutes.',
  amount_mismatch: 'The payment amount didn’t match your order, so it wasn’t placed. Any money taken will be refunded.',
};

const WAY_ICON = { upi: Smartphone, card: CreditCard, netbanking: Landmark, wallet: Wallet, emi: CalendarDays, paylater: Clock, cod: Banknote };

/** One step of the checkout: a plain white box with its heading in a grey bar. */
function Step({ title, action, children }) {
  return (
    <section className="mb-4 rounded-sm border border-gray-300 bg-white">
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-gray-300 bg-gray-100 px-4 py-1">
        <h2 className="text-[15px] font-semibold text-gray-900">{title}</h2>
        {action}
      </div>
      <div className="px-4 py-3">{children}</div>
    </section>
  );
}

const linkClass = 'text-gray-900 underline underline-offset-2 hover:no-underline';

const addressLine = (a) => [a.address, a.landmark, a.city, a.state, a.pincode].filter(Boolean).join(', ');

export default function CheckoutPage() {
  const { checkoutData, addressData, setAddressData } = useContext(CheckoutContext);
  const addresses = addressData?.addresses || [];
  const [selectedAddress, setSelectedAddress] = useState(
    addresses.find((addr) => addr.isDefault) || addresses[0] || null
  );
  const [showAddressList, setShowAddressList] = useState(false);
  const [addingAddress, setAddingAddress] = useState(addresses.length === 0);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState('');
  const [methods, setMethods] = useState(null); // null until the shop says which ways to pay it takes
  const [way, setWay] = useState(''); // the row the buyer chose
  const router = useRouter();

  useEffect(() => {
    OrderService.paymentMethods().then(setMethods);
    // Back from PayU without a successful payment.
    const problem = new URLSearchParams(window.location.search).get('payment');
    if (problem) setError(PAYMENT_PROBLEM[problem] || PAYMENT_PROBLEM.failed);
  }, []);

  // Delivery depends on the address (same-day from a nearby store, otherwise
  // standard by weight), so the fees are fetched again for the chosen address.
  const [quote, setQuote] = useState(null);
  const [quoting, setQuoting] = useState(false);
  const [tries, setTries] = useState(0); // counts up to work the bill out again
  const addressId = selectedAddress?._id || null;
  useEffect(() => {
    if (!addressId) { setQuote(null); return undefined; }
    let alive = true;
    setQuoting(true);
    const token = localStorage.getItem('geniezy_token');
    api.get('/v1/shop/cart/checkout', { params: { address_id: addressId }, headers: { Authorization: `Bearer ${token}` } })
      .then((r) => { if (alive) setQuote(r.data?.data?.cart || null); })
      .catch(() => { if (alive) setQuote(null); })
      .finally(() => { if (alive) setQuoting(false); });
    return () => { alive = false; };
  }, [addressId, tries]);

  // Oykloom's offers and the buyer's Oykloom balance for this cart, worked out
  // by the server (it does so again when the order is placed).
  const [extras, setExtras] = useState(null);
  const [checking, setChecking] = useState(false);
  const [extrasFailed, setExtrasFailed] = useState(false);
  const [code, setCode] = useState(''); // the offer code asked for; '' = the best automatic offer
  const [useBalance, setUseBalance] = useState(true); // pays first when there is some
  useEffect(() => {
    if (!addressId) { setExtras(null); return undefined; }
    let alive = true;
    setChecking(true);
    accountApi.checkoutExtras({ address_id: addressId, offer_code: code || undefined, use_balance: useBalance })
      .then((r) => { if (alive) { setExtras(r && !r.empty ? r : null); setExtrasFailed(false); } })
      .catch((err) => {
        if (!alive) return;
        setExtras(null);
        // 404: a server from before offers and balance; the plain bill is right there.
        setExtrasFailed(err.response?.status !== 404);
      })
      .finally(() => { if (alive) setChecking(false); });
    return () => { alive = false; };
  }, [addressId, code, useBalance, tries]);

  // Normalize checkout data shape to support both older and newer payloads
  const normalized = useMemo(() => {
    if (!checkoutData) return { cart: null, items: [] };
    const data = checkoutData.data ? checkoutData.data : checkoutData;
    const cart = data.cart ?? data.cartDetails ?? null;
    const items = Array.isArray(data.items) ? data.items :
                  Array.isArray(data.cartItems) ? data.cartItems : [];
    return { cart, items };
  }, [checkoutData]);

  const items = normalized.items || [];
  const cart = { ...(normalized.cart || {}), ...(quote || {}) };
  const deliveryLines = Array.isArray(cart.delivery_quote) ? cart.delivery_quote : [];
  const itemCount = cart.total_items ?? cart.totalItems ?? items.length;
  const bill = billOf({ cart, extras, codMax: methods?.cod_max });
  const { subtotal, platformFee, handlingFee, deliveryFee, discount, toPay, nothingToPay } = bill;
  const rows = methods ? payRows({ methods, bill }) : [];
  const picked = pickedRow(rows, way);
  const balance = Number(extras?.balance?.total) || 0;
  const showOffers = (extras?.offers?.length || 0) > 0;

  // Not while the amounts are still being worked out: the buyer agrees to the bill on the screen.
  const working = quoting || checking;
  const ready = !placingOrder && !working && selectedAddress && !addingAddress && items.length > 0 && (picked || nothingToPay);
  const online = Boolean(picked) && picked.id !== 'cod' && !nothingToPay;
  const buttonText = online ? `Pay ${formatIndianPrice(toPay)}` : 'Place order';

  const handleAddressSaved = (saved) => {
    const list = saved.isDefault ? addresses.map((a) => ({ ...a, isDefault: false })) : addresses;
    setAddressData({ ...addressData, addresses: [...list, saved] });
    setSelectedAddress(saved);
    setAddingAddress(false);
    setShowAddressList(false);
  };

  const handlePlaceOrder = async () => {
    setError('');
    if (!selectedAddress) {
      setError('Add a delivery address first.');
      return;
    }
    setPlacingOrder(true);
    try {
      const body = orderBody({ address: selectedAddress, bill, method: online ? 'payu' : 'cod', code, ref: savedRef(deviceStorage()) });
      const placed = await OrderService.orderPlace(body);
      if (body.payment_method === 'payu' && placed?.data?.payment_required !== false) {
        // The orders wait for payment; sellers get them once PayU confirms it.
        const pay = await OrderService.payuStart(placed?.data?.order_group_id, picked.id);
        OrderService.goToGateway(pay);
        return;
      }
      window.dispatchEvent(new Event('cartUpdate'));
      router.push('/order-success');
    } catch (err) {
      setError(err.message || 'We couldn’t place your order. Please try again.');
      setPlacingOrder(false);
      setTries((n) => n + 1); // the bill may be what changed
    }
  };


  return (
    <>
      <div className="w-full lg:flex-1 min-w-0">
        {error && (
          <div role="alert" className="mb-4 rounded-sm border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
        )}

        {/* 1. Delivery address */}
        <Step
          title="1. Delivery address"
          action={!addingAddress && addresses.length > 0 && (
            <div className="flex gap-4 text-sm">
              {addresses.length > 1 && (
                <button type="button" onClick={() => setShowAddressList(true)} className={`min-h-9 ${linkClass}`}>Change</button>
              )}
              <button type="button" onClick={() => setAddingAddress(true)} className={`min-h-9 ${linkClass}`}>Add new</button>
            </div>
          )}
        >
          {addingAddress ? (
            <>
              {addresses.length === 0 && <p className="mb-3 text-sm text-gray-600">Where should we deliver your order?</p>}
              <AddressForm
                onSaved={handleAddressSaved}
                onCancel={addresses.length > 0 ? () => setAddingAddress(false) : null}
                makeDefault={addresses.length === 0}
                near={addresses.length === 0 ? getLocationFromLocalStorage() : null}
              />
            </>
          ) : selectedAddress ? (
            <div className="text-sm text-gray-700">
              <p className="font-medium">
                {addressData?.name || 'Deliver here'}
                {addressData?.phone && <span className="text-gray-500 font-normal">, {addressData.phone}</span>}
                <span className="ml-2 align-middle border border-gray-300 text-[12px] px-1.5 rounded-sm">{(selectedAddress.addressType || 'home').replace(/^./, (c) => c.toUpperCase())}</span>
              </p>
              <p className="text-gray-600 mt-1">{addressLine(selectedAddress)}</p>
            </div>
          ) : null}
        </Step>

        {/* Choose between saved addresses */}
        {showAddressList && (
          <Dialog
            open
            title="Choose a delivery address"
            onClose={() => setShowAddressList(false)}
            footer={(
              <button type="button" onClick={() => { setShowAddressList(false); setAddingAddress(true); }} className="btn-plain min-h-11 px-5 text-sm">
                Add a new address
              </button>
            )}
          >
            <div className="space-y-3" role="radiogroup" aria-label="Saved addresses">
              {addresses.map((address) => {
                const chosen = selectedAddress?._id === address._id;
                return (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    key={address._id}
                    className={`w-full text-left py-3 px-4 border rounded-sm hover:border-gray-900 ${chosen ? 'border-gray-900 bg-gray-50' : 'border-gray-300'}`}
                    onClick={() => { setSelectedAddress(address); setShowAddressList(false); }}
                  >
                    <span className="border border-gray-300 inline-block text-[12px] px-1.5 rounded-sm mb-1">
                      {(address.addressType || 'home').replace(/^./, (c) => c.toUpperCase())}{address.isDefault ? ' (default)' : ''}
                    </span>
                    <span className="block text-sm text-gray-700">{addressLine(address)}</span>
                  </button>
                );
              })}
            </div>
          </Dialog>
        )}

        {/* 2. Oykloom's offers */}
        {showOffers && (
          <Step title="2. Offers">
            <CheckoutOffers extras={extras} code={code} onCode={setCode} busy={checking} />
          </Step>
        )}

        {/* 3. Payment: the Oykloom balance first, then a row for each way to pay */}
        <Step title={`${showOffers ? 3 : 2}. Payment`}>
          {balance > 0 && (
            <label className="mb-3 flex cursor-pointer items-start gap-3 border-b border-gray-200 pb-3">
              <input type="checkbox" checked={useBalance} disabled={placingOrder} onChange={(e) => setUseBalance(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-gray-900" />
              <span>
                <span className="block text-sm font-medium text-gray-900">Use your Oykloom balance</span>
                <span className="block text-[13px] text-gray-600">
                  {bill.fromBalance > 0 ? `${formatIndianPrice(bill.fromBalance)} of ${formatIndianPrice(balance)} pays first.` : `You have ${formatIndianPrice(balance)}.`}
                </span>
              </span>
            </label>
          )}
          {nothingToPay ? (
            <p className="text-sm text-gray-900">{bill.covered ? 'Your balance pays for all of it. Nothing more to pay.' : 'Nothing to pay for this order.'}</p>
          ) : !methods ? (
            <p role="status" className="py-3 text-sm text-gray-600">Loading the ways to pay…</p>
          ) : (
            <>
              <fieldset disabled={placingOrder} className="divide-y divide-gray-200 rounded-sm border border-gray-300">
                <legend className="sr-only">How do you want to pay?</legend>
                {rows.map((r) => {
                  const Icon = WAY_ICON[r.id] || CircleEllipsis;
                  const on = r.id === picked?.id;
                  return (
                    <label key={r.id} className={`flex min-h-14 items-center gap-3 px-4 py-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-gray-900 ${on ? 'bg-gray-100' : r.off ? '' : 'hover:bg-gray-50'} ${r.off ? '' : 'cursor-pointer'}`}>
                      <input type="radio" name="paymentMethod" value={r.id} checked={on} disabled={r.off} onChange={() => setWay(r.id)} className="h-4 w-4 shrink-0 cursor-pointer accent-gray-900 outline-none disabled:cursor-not-allowed" />
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm ${r.off ? 'text-gray-500' : 'text-gray-900'} ${on ? 'font-semibold' : 'font-medium'}`}>{r.title}</span>
                        <span className="block text-[13px] text-gray-600">{r.text}</span>
                      </span>
                      <Icon className={`h-5 w-5 shrink-0 ${r.off ? 'text-gray-400' : 'text-gray-600'}`} strokeWidth={1.6} aria-hidden="true" />
                    </label>
                  );
                })}
              </fieldset>
              {methods.payu && (
                <p className="mt-2.5 text-[13px] text-gray-600">
                  Online payments open on PayU’s secure page. Shops get your order once the payment is confirmed.
                  {methods.payu_test_mode && ' Test mode: no real money is taken.'}
                </p>
              )}
            </>
          )}
        </Step>

        {/* 4. Items */}
        <Step title={`${showOffers ? 4 : 3}. Review items`}>
          <p className="mb-2 text-[13px] text-gray-600">
            Items from shops that deliver to your address arrive the same day; the rest come by standard delivery.
            Your order confirmation shows which is which.
          </p>

          {items.length === 0 && (
            <div className="text-sm text-gray-600">No items in the cart</div>
          )}

          {items.map((item, index) => {
            const product = item.productDetails || {};
            const thumbnail = product.thumbnail || product.image || product.images?.[0] || '';
            const title = product.title || product.product_name || product.name || 'Product';
            const seller = product?.seller?.business_name || product?.seller?.businessName;

            return (
              <div key={`${product.gspin || index}-${item.sku || ''}`} className="flex gap-4 items-start border-t border-gray-200 py-3 first-of-type:border-t-0">
                <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-sm border border-gray-200 bg-white">
                  <S3Image src={thumbnail} alt="" className="h-full w-full p-1" objectFit="contain" imgClassName="mix-blend-multiply" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[15px] text-gray-900 line-clamp-2">{title}</h3>
                  <p className="text-[13px] text-gray-700 mt-1">{formatIndianPrice(item.price ?? product.price ?? 0)} × {item.quantity ?? 1}</p>
                  {seller && <p className="text-[12px] text-gray-600 mt-0.5">Sold by {seller}</p>}
                </div>
                <div className="w-24 sm:w-28 text-right">
                  <div className="text-[15px] font-semibold text-gray-900">{formatIndianPrice(item.total ?? (item.price * (item.quantity ?? 1)))}</div>
                </div>
              </div>
            );
          })}
        </Step>
      </div>

      {/* Order summary */}
      <aside className="w-full shrink-0 rounded-sm border border-gray-300 bg-white p-4 lg:sticky lg:top-4 lg:w-[340px]">
        <button
          type="button"
          className="btn min-h-12 w-full py-2 text-base"
          onClick={handlePlaceOrder}
          disabled={!ready}
        >
          {placingOrder ? (
            <>
              <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              {online ? 'Opening PayU…' : 'Placing order…'}
            </>
          ) : buttonText}
        </button>
        {!selectedAddress && <p className="text-xs text-gray-500 mt-2 text-center">Add a delivery address to continue.</p>}
        <p className="text-xs text-gray-600 mt-3 leading-relaxed">
          You can cancel free until the delivery partner picks up your order, and return items after delivery under our{' '}
          <Link href="/policies/returns" className={linkClass}>return &amp; refund policy</Link>.
        </p>

        <h2 className="mb-3 mt-4 border-t border-gray-300 pt-3 text-[15px] font-semibold text-gray-900">Order summary</h2>
        <div className="text-sm text-gray-700 space-y-1">
          <div className="flex justify-between">
            <span>Items ({itemCount})</span>
            <span>{formatIndianPrice(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between">
              <span>Discount</span>
              <span>−{formatIndianPrice(discount)}</span>
            </div>
          )}
          {deliveryLines.length > 1 ? (
            deliveryLines.map((q, i) => (
              <div key={q.seller_id || i} className="flex justify-between">
                <span>{q.delivery_type === 'same_day' ? 'Same-day delivery' : 'Standard delivery'} · shipment {i + 1}</span>
                <span>{q.fee ? formatIndianPrice(q.fee) : 'Free'}</span>
              </div>
            ))
          ) : (
            <div className="flex justify-between">
              <span>{deliveryLines[0]?.delivery_type === 'same_day' ? 'Same-day delivery' : deliveryLines[0] ? 'Standard delivery' : 'Delivery fee'}</span>
              <span>{quoting ? '…' : deliveryFee ? formatIndianPrice(deliveryFee) : 'Free'}</span>
            </div>
          )}
          {platformFee > 0 && (
            <div className="flex justify-between">
              <span>Platform fee</span>
              <span>{formatIndianPrice(platformFee)}</span>
            </div>
          )}
          {handlingFee > 0 && (
            <div className="flex justify-between">
              <span>Handling fee</span>
              <span>{formatIndianPrice(handlingFee)}</span>
            </div>
          )}
          {bill.offerOff > 0 && (
            <div className="flex justify-between gap-3">
              <span>Oykloom offer{bill.offer.typed ? ` (${bill.offer.code})` : ''}</span>
              <span className="shrink-0">−{formatIndianPrice(bill.offerOff)}</span>
            </div>
          )}
          {bill.fromBalance > 0 && (
            <div className="flex justify-between gap-3">
              <span>From your Oykloom balance</span>
              <span className="shrink-0">−{formatIndianPrice(bill.fromBalance)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold text-gray-900 pt-2 mt-2 border-t border-gray-300 text-base" aria-live="polite">
            <span>To pay</span>
            <span>{working ? '…' : formatIndianPrice(toPay)}</span>
          </div>
        </div>
        {extrasFailed && (
          <p className="mt-3 flex flex-wrap items-center justify-between gap-x-3 text-xs text-gray-700">
            Couldn’t check offers and your balance.
            <button type="button" onClick={() => setTries((n) => n + 1)} disabled={checking} className={`min-h-11 ${linkClass}`}>Try again</button>
          </p>
        )}
      </aside>

      {/* Phones: total and the place-order button stay in reach */}
      <div className="h-20 w-full lg:hidden" aria-hidden="true" />
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-300 px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-gray-500">To pay</p>
          <p className="text-base font-semibold text-gray-900">{working ? '…' : formatIndianPrice(toPay)}</p>
        </div>
        <button
          type="button"
          onClick={handlePlaceOrder}
          disabled={!ready}
          className="btn min-h-11 shrink-0 px-6 text-sm"
        >
          {placingOrder ? 'Please wait…' : buttonText}
        </button>
      </div>
    </>
  );
}
