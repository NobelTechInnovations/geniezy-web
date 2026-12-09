import Link from 'next/link';
import { FiChevronLeft } from 'react-icons/fi';
import ReturnsPolicy from './ReturnsPolicy';

export const metadata = {
  title: 'Cancellation, return & refund policy',
  description: 'When you can cancel or return an Oykloom order, and how refunds work.',
};

export default function ReturnsPolicyPage() {
  return (
    <main className="bg-white">
      <div className="container mx-auto max-w-3xl px-4 py-8">
        <Link href="/help" className="inline-flex min-h-11 items-center gap-1 text-sm text-brand hover:underline">
          <FiChevronLeft aria-hidden="true" /> Help &amp; FAQs
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">Cancellation, return &amp; refund policy</h1>
        <p className="mt-2 text-gray-600">How cancelling, returning and getting your money back works on Oykloom.</p>
        <ReturnsPolicy />
      </div>
    </main>
  );
}
