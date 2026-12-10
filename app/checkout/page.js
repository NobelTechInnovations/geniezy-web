"use client";

import { formatIndianPrice } from "../shared/utils/priceFormat";
import { useContext, useState, useMemo, useEffect } from "react";
import S3Image from "../shared/utils/S3Image";
import { CheckoutContext } from "./CheckoutShell";
import { useRouter } from 'next/navigation';
import { OrderService } from "../services/cart/orderPlaceService";
import AddressForm from "./AddressForm";
import Link from "next/link";
import Dialog from "../components/ui/Dialog";
import api from "../redux/services/apiService";

const PAYMENT_PROBLEM = {
  failed: 'Your payment didn’t go through. Nothing was charged for this order, and your cart is still here — try again.',
  pending: 'Your bank hasn’t confirmed the payment yet. We’ll place the order as soon as it does; check My orders in a few minutes.',
  amount_mismatch: 'The payment amount didn’t match your order, so it wasn’t placed. Any money taken will be refunded.',
};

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
  const [methods, setMethods] = useState({ cod: true, payu: false });
  const [payMethod, setPayMethod] = useState('cod');
  const router = useRouter();

  useEffect(() => {
    OrderService.paymentMethods().then((m) => {
      setMethods(m);
      if (m.payu) setPayMethod('payu');
    });
    // Back from PayU without a successful payment.
    const problem = new URLSearchParams(window.location.search).get('payment');
    if (problem) setError(PAYMENT_PROBLEM[problem] || PAYMENT_PROBLEM.failed);
  }, []);

  // Delivery depends on the address (same-day from a nearby store, otherwise
  // standard by weight), so the fees are fetched again for the chosen address.
  const [quote, setQuote] = useState(null);
  const [quoting, setQuoting] = useState(false);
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
  }, [addressId]);

  // Normalize checkout data shape to support both older and newer payloads
  const normalized = useMemo(() => {
    if (!checkoutData) return { cart: null, items: [] };
    const data = checkoutData.data ? checkoutData.data : checkoutData;
    const cart = data.cart ?? data.cartDetails ?? null;
    const items = Array.isArray(data.items) ? data.items :
                  Array.isArray(data.cartItems) ? data.cartItems : [];
    return { cart, items };
  }, [checkoutData]);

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
      const placed = await OrderService.orderPlace({ address: selectedAddress, payment_method: payMethod });
      if (payMethod === 'payu') {
        // The orders wait for payment; sellers get them once PayU confirms it.
        const pay = await OrderService.payuStart(placed?.data?.order_group_id);
        OrderService.goToGateway(pay);
        return;
      }
      window.dispatchEvent(new Event('cartUpdate'));
      router.push('/order-success');
    } catch (err) {
      setError(err.message || 'We couldn’t place your order. Please try again.');
      setPlacingOrder(false);
    }
  };

  const items = normalized.items || [];
  const cart = { ...(normalized.cart || {}), ...(quote || {}) };
  const deliveryLines = Array.isArray(cart.delivery_quote) ? cart.delivery_quote : [];
  const subtotal = Number(cart.cart_subtotal ?? cart.subtotal ?? 0);
  const platformFee = Number(cart.platform_fee_amount || 0);
  const handlingFee = Number(cart.handling_fee_amount || 0);
  const deliveryFee = Number(cart.delivery_fee_amount || 0);
  const discount = Number(cart.cart_discount || 0);
  const total = Number(cart.cart_final_amount ?? subtotal) + platformFee + handlingFee + deliveryFee;
  const itemCount = cart.total_items ?? cart.totalItems ?? items.length;

  return (
    <>
      <div className="w-full lg:flex-1 min-w-0">
        {error && (
          <div role="alert" className="mb-4 border-l-4 border-red-600 bg-white px-4 py-3 text-sm text-red-800">{error}</div>
        )}

        {/* 1. Delivery address */}
        <section className="mb-4 bg-white px-5 py-4">
          <div className="flex items-center justify-between gap-3 mb-2">
            <h2 className="text-lg font-bold">1. Delivery address</h2>
            {!addingAddress && addresses.length > 0 && (
              <div className="flex gap-3 text-sm">
                {addresses.length > 1 && (
                  <button type="button" onClick={() => setShowAddressList(true)} className="text-blue-700 hover:underline">Change</button>
                )}
                <button type="button" onClick={() => setAddingAddress(true)} className="text-blue-700 hover:underline">Add new</button>
              </div>
            )}
          </div>

          {addingAddress ? (
            <>
              {addresses.length === 0 && <p className="text-sm text-gray-500 mb-3">Where should we deliver your order?</p>}
              <AddressForm
                onSaved={handleAddressSaved}
                onCancel={addresses.length > 0 ? () => setAddingAddress(false) : null}
                makeDefault={addresses.length === 0}
              />
            </>
          ) : selectedAddress ? (
            <div className="text-sm text-gray-700">
              <p className="font-medium">
                {addressData?.name || 'Deliver here'}
                {addressData?.phone && <span className="text-gray-500 font-normal">, {addressData.phone}</span>}
                <span className="ml-2 align-middle bg-gray-100 text-[12px] px-2 py-0.5 rounded">{(selectedAddress.addressType || 'home').replace(/^./, (c) => c.toUpperCase())}</span>
              </p>
              <p className="text-gray-600 mt-1">{addressLine(selectedAddress)}</p>
            </div>
          ) : null}
        </section>

        {/* Choose between saved addresses */}
        {showAddressList && (
          <Dialog
            open
            title="Choose a delivery address"
            onClose={() => setShowAddressList(false)}
            footer={(
              <button type="button" onClick={() => { setShowAddressList(false); setAddingAddress(true); }} className="min-h-11 rounded-full border border-gray-300 px-5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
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
                    className={`w-full text-left py-3 px-4 border rounded-lg hover:border-brand ${chosen ? 'border-brand bg-blue-50' : 'border-gray-200'}`}
                    onClick={() => { setSelectedAddress(address); setShowAddressList(false); }}
                  >
                    <span className="bg-gray-100 inline-block text-[12px] px-2 py-0.5 rounded mb-1">
                      {(address.addressType || 'home').replace(/^./, (c) => c.toUpperCase())}{address.isDefault ? ' (default)' : ''}
                    </span>
                    <span className="block text-sm text-gray-700">{addressLine(address)}</span>
                  </button>
                );
              })}
            </div>
          </Dialog>
        )}

        {/* 2. Payment */}
        <section className="mb-4 bg-white px-5 py-4">
          <h2 className="mb-3 text-lg font-bold">2. Payment</h2>
          <div className="space-y-2">
            {methods.payu && (
              <label className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer ${payMethod === 'payu' ? 'border-brand bg-blue-50' : 'border-gray-200'}`}>
                <input type="radio" name="paymentMethod" value="payu" checked={payMethod === 'payu'} onChange={() => setPayMethod('payu')} className="mt-1 h-4 w-4 accent-[var(--color-brand)]" />
                <span>
                  <span className="block text-sm font-semibold">Pay online{methods.payu_test_mode ? ' (test mode)' : ''}</span>
                  <span className="block text-xs text-gray-600">UPI, cards or net banking on PayU&apos;s secure page. Shops get your order once the payment is confirmed.</span>
                </span>
              </label>
            )}
            <label className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer ${payMethod === 'cod' ? 'border-brand bg-blue-50' : 'border-gray-200'}`}>
              <input type="radio" name="paymentMethod" value="cod" checked={payMethod === 'cod'} onChange={() => setPayMethod('cod')} className="mt-1 h-4 w-4 accent-[var(--color-brand)]" />
              <span>
                <span className="block text-sm font-semibold">Cash on delivery</span>
                <span className="block text-xs text-gray-600">Pay {formatIndianPrice(total)} when your order arrives.</span>
              </span>
            </label>
          </div>
        </section>

        {/* 3. Items */}
        <section className="mb-4 bg-white px-5 py-4">
          <h2 className="mb-1 text-lg font-bold">3. Review items</h2>
          <p className="text-xs text-gray-500 mb-4">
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
                <div className="h-20 w-20 flex-shrink-0 overflow-hidden bg-gray-100">
                  <S3Image src={thumbnail} alt="" className="h-full w-full" objectFit="cover" imgClassName="mix-blend-multiply" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[15px] text-gray-900 line-clamp-2">{title}</h3>
                  <p className="text-[13px] text-gray-700 mt-1">{formatIndianPrice(item.price ?? product.price ?? 0)} × {item.quantity ?? 1}</p>
                  {seller && <p className="text-[12px] text-gray-600 mt-0.5">Sold by {seller}</p>}
                </div>
                <div className="w-24 sm:w-28 text-right">
                  <div className="text-[15px] font-bold text-gray-900">{formatIndianPrice(item.total ?? (item.price * (item.quantity ?? 1)))}</div>
                </div>
              </div>
            );
          })}
        </section>
      </div>

      {/* Order summary */}
      <aside className="w-full lg:w-80 shrink-0 bg-white p-5 lg:sticky lg:top-4">
        <button
          type="button"
          className={`w-full min-h-12 py-2 bg-brand text-white rounded-full font-semibold text-base hover:bg-brand-dark flex items-center justify-center disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${placingOrder ? 'cursor-wait' : ''}`}
          onClick={handlePlaceOrder}
          disabled={placingOrder || !selectedAddress || addingAddress || items.length === 0}
        >
          {placingOrder ? (
            <>
              <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              {payMethod === 'payu' ? 'Opening PayU…' : 'Placing order…'}
            </>
          ) : (
            payMethod === 'payu' ? `Pay ${formatIndianPrice(total)}` : 'Place order'
          )}
        </button>
        {!selectedAddress && <p className="text-xs text-gray-500 mt-2 text-center">Add a delivery address to continue.</p>}
        <p className="text-xs text-gray-600 mt-3 leading-relaxed">
          You can cancel free until the seller packs your order, and return items after delivery under our{' '}
          <Link href="/policies/returns" className="text-brand hover:underline">return &amp; refund policy</Link>.
        </p>

        <h2 className="text-lg font-bold mb-3 mt-4">Order summary</h2>
        <div className="text-sm text-gray-700 space-y-1">
          <div className="flex justify-between">
            <span>Items ({itemCount})</span>
            <span>{formatIndianPrice(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-green-700">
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
          <div className="flex justify-between font-bold text-gray-900 pt-2 mt-2 border-t border-gray-200">
            <span>Order total</span>
            <span>{formatIndianPrice(total)}</span>
          </div>
        </div>
      </aside>

      {/* Phones: total and the place-order button stay in reach */}
      <div className="h-20 w-full lg:hidden" aria-hidden="true" />
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-gray-500">Order total</p>
          <p className="text-base font-bold text-gray-900">{formatIndianPrice(total)}</p>
        </div>
        <button
          type="button"
          onClick={handlePlaceOrder}
          disabled={placingOrder || !selectedAddress || addingAddress || items.length === 0}
          className="min-h-11 shrink-0 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {placingOrder ? 'Please wait…' : payMethod === 'payu' ? `Pay ${formatIndianPrice(total)}` : 'Place order'}
        </button>
      </div>
    </>
  );
}
