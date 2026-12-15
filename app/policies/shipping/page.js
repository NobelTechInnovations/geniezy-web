import Link from 'next/link';
import { H2, List, PolicyPage } from '../_components/Policy';

export const metadata = {
  title: 'Shipping & delivery policy',
  description: 'Same-day and standard delivery on Oykloom, delivery fees and tracking.',
};

// Describes what the system does today; no amounts here: the checkout
// summary is the source of truth for fees.
export default function ShippingPolicyPage() {
  return (
    <PolicyPage title="Shipping & delivery policy" intro="Oykloom is a marketplace: each order is packed by the seller and delivered in one of two ways." updated={null}>
      <H2>Same-day delivery</H2>
      <List>
        <li>For shops that deliver to your location. The seller packs your order and a local delivery partner brings it the same day.</li>
        <li>Products show a <strong>Same-day</strong> badge, based on the delivery location you choose at the top of the page.</li>
        <li>If the seller does not ship in time, the order is cancelled and any online payment is refunded.</li>
      </List>

      <H2>Standard delivery</H2>
      <List>
        <li>For shops farther away. The seller packs your order and hands it to a courier through Oykloom’s delivery network; it takes longer than same-day.</li>
        <li>When it ships, the courier name and tracking ID appear on your order.</li>
      </List>

      <H2>Fees and payment</H2>
      <List>
        <li>Any delivery or platform fee is shown in the order summary at checkout, before you pay.</li>
        <li>A basket with items from several shops becomes one order per shop, each delivered on its own.</li>
        <li>You can pay online or, where it is offered, in cash on delivery.</li>
      </List>

      <H2>Following your order</H2>
      <p className="mt-2">
        Every step, from packing to delivery, is shown on <Link href="/orders" className="font-medium text-brand hover:underline">Your orders</Link>.
        To cancel or return, see the <Link href="/policies/returns" className="font-medium text-brand hover:underline">cancellation, return &amp; refund policy</Link>.
      </p>
    </PolicyPage>
  );
}
