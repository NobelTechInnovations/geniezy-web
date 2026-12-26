"use client"

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import S3Image from '@/app/shared/utils/S3Image';
import { useSearchParams } from 'next/navigation';
import { FiCheckCircle, FiShoppingCart, FiArrowRight, FiHome } from 'react-icons/fi';
import RecentViewProducts from '@/app/components/home/RecentViewProducts';
import SponsoredSpace from '@/app/components/ads/SponsoredSpace';
import usePageTitle from '@/app/hooks/usePageTitle';
import { getAdding } from './adding';

export default function ThankYouPage() {
  const searchParams = useSearchParams();
  const itemName = searchParams.get('itemName');
  const itemImage = searchParams.get('itemImage');

  // The product page sends the item and opens this page in the same moment;
  // `adding` is that item. Without it (a reload) the address says how it went.
  const [adding] = useState(getAdding);
  const [answer, setAnswer] = useState(() => (adding ? adding.answer : { success: !searchParams.get('error') }));
  const refused = Boolean(answer && !answer.success);
  usePageTitle(refused ? 'Not added to your cart' : null);

  useEffect(() => {
    let here = true;
    adding?.sending.then((said) => {
      if (!here) return;
      setAnswer(said);
      if (!said.success) window.history.replaceState(null, '', '/gp/cart?error=1'); // so a reload doesn't say "Added"
    });
    return () => { here = false; };
  }, [adding]);

  /* ── Refused ────────────────────────────────────────────────────────── */
  if (refused) {
    return (
      <main className="min-h-screen bg-canvas flex items-center justify-center px-4 py-16">
        <div className="card p-10 max-w-sm w-full text-center">
          <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <FiShoppingCart className="w-7 h-7 text-red-600" />
          </div>
          <h1 className="mb-2 text-lg font-semibold text-gray-900">We couldn&apos;t add it to your cart</h1>
          <p className="mb-7 text-sm text-gray-600" role="alert">{answer.message || 'Something went wrong. Please go back and try again.'}</p>
          <Link href={adding?.back || '/'} className="btn w-full py-3 text-sm">
            {adding ? 'Back to the product' : 'Back to home'}
          </Link>
        </div>
      </main>
    );
  }

  /* ── On its way, then added ─────────────────────────────────────────── */
  return (
    <>
      <main className="bg-canvas flex items-center justify-center px-4 py-10">
        <div className="card p-8 max-w-md w-full">

          {/* The tick comes when the shop has answered */}
          <div className="flex items-center justify-center mb-6">
            <div className={`flex h-14 w-14 items-center justify-center rounded-full ${answer ? 'bg-brand-soft' : 'bg-gray-100'}`}>
              {answer
                ? <FiCheckCircle className="h-7 w-7 text-brand" aria-hidden="true" />
                : <FiShoppingCart className="h-6 w-6 text-gray-500" aria-hidden="true" />}
            </div>
          </div>

          <h1 role="status" className="text-center text-lg font-semibold text-gray-900">{answer ? 'Added to your cart' : 'Adding to your cart…'}</h1>

          {/* Product preview */}
          {itemImage && itemName && (
            <div className="my-5 flex items-center gap-4 rounded-xl border border-gray-200 p-3">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-tile p-1">
                <S3Image src={itemImage} alt="" sizes="64px" className="h-full w-full" imgClassName="mix-blend-multiply" />
              </div>
              <p className="line-clamp-2 text-sm font-medium leading-snug text-gray-900">{itemName}</p>
            </div>
          )}

          {!itemImage && itemName && (
            <p className="my-4 text-center text-sm font-medium text-gray-900">{itemName}</p>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-3 mt-6">
            <Link href="/cart" className="btn w-full py-3 text-sm">
              <FiShoppingCart size={15} />
              View cart and check out
            </Link>
            <Link href="/" className="btn-plain w-full py-3 text-sm">
              <FiHome size={14} />
              Continue shopping
            </Link>
          </div>
        </div>
      </main>

      <div className="flex flex-col gap-4 bg-canvas px-3 pb-8 sm:px-4 lg:px-6">
        <SponsoredSpace space="row" />
        <RecentViewProducts />
      </div>
    </>
  );
}
