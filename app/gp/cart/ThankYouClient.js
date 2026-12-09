"use client"

import React from 'react';
import Link from 'next/link';
import S3Image from '@/app/shared/utils/S3Image';
import { useSearchParams } from 'next/navigation';
import { FiCheckCircle, FiShoppingCart, FiArrowRight, FiHome } from 'react-icons/fi';
import RecentViewProducts from '@/app/components/home/RecentViewProducts';

export default function ThankYouPage() {
  const searchParams = useSearchParams();
  const itemName = searchParams.get('itemName');
  const itemImage = searchParams.get('itemImage');
  const error = searchParams.get('error');

  /* ── Error state ────────────────────────────────────────────────────── */
  if (error) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-16">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-10 max-w-sm w-full text-center">
          <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <FiShoppingCart className="w-7 h-7 text-red-400" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-2">Couldn't add to cart</h2>
          <p className="text-sm text-gray-500 mb-7">Something went wrong. Please go back and try again.</p>
          <Link href="/" className="w-full bg-brand hover:bg-brand-dark text-white py-3 rounded-xl font-semibold text-sm transition-colors text-center block">
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  /* ── Success state ──────────────────────────────────────────────────── */
  return (
    <>
      <main className="min-h-[70vh] bg-gray-50 flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 max-w-md w-full">

          {/* Success icon */}
          <div className="flex items-center justify-center mb-6">
            <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center">
              <FiCheckCircle className="w-8 h-8 text-green-500" />
            </div>
          </div>

          <p className="text-center text-sm font-semibold text-green-600 mb-1 uppercase tracking-wide">Added to cart!</p>

          {/* Product preview */}
          {itemImage && itemName && (
            <div className="flex items-center gap-4 my-5 p-4 bg-gray-50 rounded-2xl border border-gray-100">
              <div className="w-16 h-16 rounded-xl border border-gray-200 bg-white overflow-hidden shrink-0 flex items-center justify-center">
                <S3Image src={itemImage} alt={itemName} className="w-full h-full object-contain" />
              </div>
              <p className="text-sm font-semibold text-gray-900 line-clamp-2 leading-snug">{itemName}</p>
            </div>
          )}

          {!itemImage && itemName && (
            <p className="text-center text-base font-semibold text-gray-900 my-4">{itemName}</p>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-3 mt-6">
            <Link href="/cart" className="w-full bg-brand hover:bg-brand-dark text-white py-3 rounded-xl font-semibold text-sm transition-colors text-center flex items-center justify-center gap-2">
              <FiShoppingCart size={15} />
              View Cart & Checkout
            </Link>
            <Link href="/" className="w-full bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 py-3 rounded-xl font-semibold text-sm transition-colors text-center flex items-center justify-center gap-2">
              <FiHome size={14} />
              Continue Shopping
            </Link>
          </div>

          <p className="text-[11px] text-gray-400 text-center mt-5">
            🔒 Your cart is saved securely
          </p>
        </div>
      </main>

      <div className="bg-gray-50 pb-8">
        <RecentViewProducts />
      </div>
    </>
  );
}
