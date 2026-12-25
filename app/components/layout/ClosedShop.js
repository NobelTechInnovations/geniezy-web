'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Store } from 'lucide-react';
import Logo from '../brand/Logo';
import { refreshSiteInfo } from '@/app/hooks/useSiteInfo';

/** In place of the shop's pages while staff have it closed as a whole: their message, and the way to orders already placed. */
export default function ClosedShop({ text }) {
  const [looking, setLooking] = useState(false);
  const look = async () => {
    setLooking(true);
    await refreshSiteInfo();
    setLooking(false);
  };
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10 text-center">
      <Logo className="mb-10 h-9 w-auto" />
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-brand-soft">
        <Store className="h-9 w-9 text-brand" strokeWidth={1.6} aria-hidden="true" />
      </div>
      <h1 className="mb-2 text-2xl font-semibold text-gray-900">We’ll be back soon</h1>
      <p role="status" className="mb-7 max-w-md text-[15px] text-gray-700">{text}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={look} disabled={looking} className="btn min-h-11 px-6 text-sm">{looking ? 'Looking…' : 'Look again'}</button>
        <Link href="/orders" className="btn-plain min-h-11 px-6 text-sm">Your orders</Link>
        <Link href="/help" className="btn-plain min-h-11 px-6 text-sm">Help</Link>
      </div>
    </div>
  );
}
