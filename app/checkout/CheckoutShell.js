'use client';

import Link from 'next/link';
import React, { createContext, useState, useEffect } from 'react';
import { FiShoppingBag } from 'react-icons/fi';
import api from '../redux/services/apiService';
import Logo from '../components/brand/Logo';
import { useRouter } from 'next/navigation';
import { loginUrl, signedIn } from '../services/session';
import { at } from '../services/cart/cartService';
import { OrderService } from '../services/cart/orderPlaceService';
import { reason } from '../shared/reason';
import { askExtras, askQuote } from './ask';
import { firstAddress, firstBill } from './bill';

// Create context for checkout data
export const CheckoutContext = createContext();

// Loads what the checkout shows and shares it through CheckoutContext (layout.js
// wraps the route in this): the cart, the saved addresses, the ways to pay and the
// bill of the first address. The page opens in one piece; nothing moves afterwards.
export default function CheckoutShell({ children }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [checkoutData, setCheckoutData] = useState(null);
  const [addressData, setAddressData] = useState(null);
  const [start, setStart] = useState(null); // { methods, quote, extras } as the page opens
  const router = useRouter();

  useEffect(() => {
    // On the way to another page the grey boxes stay until that one is there.
    const load = async () => {
      // Not signed in (or the sign-in ended): sign in, then straight back here.
      const signInFirst = () => router.replace(loginUrl(`/checkout${window.location.search}`));
      if (!signedIn()) { signInFirst(); return; }
      try {
        const [checkoutResponse, addressResponse, methods] = await Promise.all([
          api.get('/v1/shop/cart/checkout', {
            params: at(), // until an address is saved
          }),
          api.get('/v1/shop/cart/checkout/addressinfo'),
          OrderService.paymentMethods(),
        ]);

        if (checkoutResponse.data.success && addressResponse.data.success) {
          const checkoutData = checkoutResponse.data.data;
          const c = checkoutData.cart;
          const count = c?.total_items ?? c?.totalItems ?? (checkoutData.items || []).length;
          if (!c || !count) { router.push('/cart'); return; }

          const address = firstAddress(addressResponse.data.data?.addresses);
          setStart({ methods, ...await firstBill({ address, askQuote, askExtras }) });
          setCheckoutData(checkoutData);
          setAddressData(addressResponse.data.data);
        } else {
          setError('Please try again in a moment.');
        }
      } catch (err) {
        if (err.response?.status === 401) { signInFirst(); return; }
        setError(reason(err, 'Check your connection and try again.'));
      }
      setLoading(false);
    };

    load();
  }, [router]);

  if (loading) {
    return (
      <div className="classic bg-canvas min-h-screen">
        <header className="bg-white py-2.5 border-b border-gray-200">
          <div className="max-w-screen-xl mx-auto px-4 flex items-center justify-between">
            <Link href="/" className="mr-5" aria-label="Oykloom home">
              <Logo className="h-9 w-auto" />
            </Link>
            <h1 className="text-base sm:text-xl font-semibold">Checkout</h1>
            <Link href={'/cart'}>
              <div className='flex items-center gap-2'>
                <FiShoppingBag />
                <h2 className="text-md font-semibold">Cart</h2>
              </div>
            </Link>
          </div>
        </header>

        <div className="max-w-screen-xl mx-auto mt-5 p-2">
          <main className="flex flex-col lg:flex-row gap-5 items-start">
            {/* Skeleton loading UI */}
            <div className="w-full lg:flex-1">
              <div className="animate-pulse">
                <div className="h-32 bg-gray-100 rounded-2xl mb-4"></div>
                <div className="h-64 bg-gray-100 rounded-2xl mb-4"></div>
                <div className="h-96 bg-gray-100 rounded-2xl"></div>
              </div>
            </div>
            <div className="w-full lg:w-80">
              <div className="animate-pulse">
                <div className="h-48 bg-gray-100 rounded-2xl"></div>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="classic bg-canvas min-h-screen flex items-center justify-center px-4">
        <div className="card text-center p-6 max-w-sm">
          <h2 className="text-lg font-semibold mb-2 text-gray-900">We couldn&apos;t load checkout</h2>
          <p className="text-sm text-gray-600 mb-4">{error}</p>
          <div className="flex justify-center gap-3">
            <button type="button" onClick={() => window.location.reload()} className="btn px-5 py-2 text-sm">Try again</button>
            <Link href="/cart" className="btn-plain px-5 py-2 text-sm">Back to cart</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <CheckoutContext.Provider value={{ checkoutData, addressData, setAddressData, start }}>
      <div className="classic bg-canvas min-h-screen">
        <header className="bg-white py-2.5 border-b border-gray-200">
          <div className="max-w-screen-xl mx-auto px-4 flex items-center justify-between">
            <Link href="/" className="mr-5" aria-label="Oykloom home">
              <Logo className="h-9 w-auto" />
            </Link>
            <h1 className="text-base sm:text-xl font-semibold">Checkout</h1>
            <Link href={'/cart'}>
              <div className='flex items-center gap-2'>
                <FiShoppingBag />
                <h2 className="text-md font-semibold">Cart</h2>
              </div>
            </Link>
          </div>
        </header>

        <div className="max-w-screen-xl mx-auto mt-5 p-2">
          <main className="flex flex-col lg:flex-row gap-5 items-start">
            {children}
          </main>
        </div>

        <footer className="mt-10 border-t border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
          <p className="mb-2">
            Questions about delivery or payment? <Link href="/help" className="font-medium text-brand underline">Help &amp; FAQs</Link>
          </p>
          <p>© {new Date().getFullYear()} Oykloom</p>
        </footer>
      </div>
    </CheckoutContext.Provider>
  );
}
