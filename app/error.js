'use client';

import { FiAlertCircle } from 'react-icons/fi';

/** Instead of a page that crashed. A plain load for both ways on: after a new version the old page's files are gone. */
export default function PageCrashed() {
  return (
    <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-brand-soft">
        <FiAlertCircle className="text-4xl text-brand" aria-hidden="true" />
      </div>
      <h1 className="mb-2 text-2xl font-semibold text-gray-900">Something went wrong on this page</h1>
      <p className="mb-7 max-w-xs text-sm text-gray-600">Your cart and your orders are safe.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => window.location.reload()} className="btn min-h-11 px-7 text-sm">Try again</button>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="btn-plain min-h-11 px-7 text-sm">Back to home</a>
      </div>
    </div>
  );
}
