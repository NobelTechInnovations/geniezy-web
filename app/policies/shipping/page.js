import Link from 'next/link';
import { FiChevronLeft } from 'react-icons/fi';

export const metadata = {
  title: 'Shipping & delivery policy',
  description: 'Same-day and standard delivery on Oykloom, delivery fees and tracking.',
};

// Describes what the system does today; no amounts here: the checkout
// summary is the source of truth for fees.
export default function ShippingPolicyPage() {
  return (
    <main className="bg-white">
      <div className="container mx-auto max-w-3xl px-4 py-8 text-gray-700">
        <Link href="/help" className="inline-flex min-h-11 items-center gap-1 text-sm text-brand hover:underline">
          <FiChevronLeft aria-hidden="true" /> Help &amp; FAQs
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">Shipping &amp; delivery policy</h1>
        <p className="mt-2 text-gray-600">Oykloom is a marketplace: each order is packed by the seller and delivered in one of two ways.</p>

        <h2 className="mt-8 text-lg font-semibold text-gray-900">Same-day delivery</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>For shops that deliver to your location. The seller packs your order and a local delivery partner brings it the same day.</li>
          <li>Products show a <strong>Same-day</strong> badge, based on the delivery location you choose at the top of the page.</li>
          <li>If the seller does not ship in time, the order is cancelled and any online payment is refunded.</li>
        </ul>

        <h2 className="mt-8 text-lg font-semibold text-gray-900">Standard delivery</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>For shops farther away. The seller packs your order and hands it to a courier through Oykloom’s delivery network; it takes longer than same-day.</li>
          <li>When it ships, the courier name and tracking ID appear on your order.</li>
        </ul>

        <h2 className="mt-8 text-lg font-semibold text-gray-900">Fees and payment</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Any delivery or platform fee is shown in the order summary at checkout, before you pay.</li>
          <li>A basket with items from several shops becomes one order per shop, each delivered on its own.</li>
          <li>You can pay online or, where it is offered, in cash on delivery.</li>
        </ul>

        <h2 className="mt-8 text-lg font-semibold text-gray-900">Following your order</h2>
        <p className="mt-2">
          Every step, from packing to delivery, is shown on <Link href="/orders" className="font-medium text-brand hover:underline">Your orders</Link>.
          To cancel or return, see the <Link href="/policies/returns" className="font-medium text-brand hover:underline">cancellation, return &amp; refund policy</Link>.
        </p>
      </div>
    </main>
  );
}
