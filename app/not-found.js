'use client';

import Link from 'next/link';
import { FiAlertCircle } from 'react-icons/fi';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="w-20 h-20 rounded-full bg-brand-soft flex items-center justify-center mb-5">
        <FiAlertCircle className="text-4xl text-brand" aria-hidden="true" />
      </div>
      <h1 className="mb-2 text-2xl font-semibold text-gray-900">Page not found</h1>
      <p className="mb-7 max-w-xs text-sm text-gray-600">
        Sorry, we couldn&apos;t find the page you&apos;re looking for. It may have moved or no longer exists.
      </p>
      <Link
        href="/"
        className="btn px-7 py-2.5 text-sm"
      >
        Back to home
      </Link>
    </div>
  );
}
