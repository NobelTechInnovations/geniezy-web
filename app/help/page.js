import Link from 'next/link';
import { FiChevronDown } from 'react-icons/fi';
import { SELLER_PANEL_URL } from '../shared/site';

export const metadata = {
  title: 'Help & FAQs',
  description: 'How delivery, payment, orders and sign-in work on Oykloom.',
};

// Answers describe what the site actually does today. Fees, payment options
// and delivery types come from the live system, so amounts are not repeated
// here: the order summary at checkout is the source of truth.
const SECTIONS = [
  {
    id: 'delivery',
    title: 'Delivery',
    faqs: [
      {
        q: 'How does delivery work?',
        a: (
          <>
            <p>Oykloom shows products from shops near your delivery location.</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong>Same-day</strong>: a shop that delivers to your area brings it the same day.</li>
              <li><strong>Std delivery</strong> (standard): the item comes from a shop farther away through Oykloom’s delivery network and takes longer.</li>
            </ul>
            <p className="mt-2">Each product shows its badge, and your order confirmation says which delivery each order uses.</p>
          </>
        ),
      },
      {
        q: 'How do I change my delivery location?',
        a: (
          <p>
            Click <strong>Delivering to</strong> at the top of the page (on a phone, open the menu first). Use your current location, or type a
            6-digit pincode and click <strong>Apply</strong>. Products and delivery options update for the new location.
          </p>
        ),
      },
      {
        q: 'Why can’t I see a product I saw before?',
        a: (
          <p>
            Category pages first show what shops near you can deliver the same day. To see products from shops
            farther away, turn on the standard delivery option on that page. If you changed your location,
            the product may not be available there.
          </p>
        ),
      },
      {
        q: 'Why did my order become several orders?',
        a: (
          <p>
            When your cart has items from different shops, each shop packs and sends its own items. You’ll see one order
            per shop in <Link href="/orders" className="text-brand hover:underline">Your orders</Link>, each with its own status.
          </p>
        ),
      },
    ],
  },
  {
    id: 'orders',
    title: 'Orders and payment',
    faqs: [
      {
        q: 'How do I pay?',
        a: (
          <p>
            Pay online with UPI, cards or net banking on PayU’s secure page when checkout offers it, or choose cash on
            delivery and pay when your order arrives. Your Oykloom balance, from{' '}
            <Link href="/gift-card" className="text-brand underline">gift cards</Link> or refunds, pays first unless you
            switch it off at checkout.
          </p>
        ),
      },
      {
        q: 'What fees will I pay?',
        a: (
          <p>
            Before you place an order, the order summary at checkout lists the price of your items and every fee that
            applies (delivery, platform and handling fees). The total you see there is what you pay.
          </p>
        ),
      },
      {
        q: 'How do I track my order?',
        a: (
          <>
            <p>
              Open <Link href="/orders" className="text-brand hover:underline">Your orders</Link> and choose the order.
              It shows where your order is:
            </p>
            <p className="mt-2 font-medium text-gray-800">Order placed → Being packed → Packed → On the way → Delivered</p>
            <p className="mt-2">Below that, a list of updates shows when each step happened.</p>
          </>
        ),
      },
      {
        q: 'What does “Seller couldn’t accept” mean?',
        a: (
          <p>
            The shop couldn’t take your order, for example because an item ran out. That order won’t be delivered.
            If you paid online, the money is refunded to your original payment method; with cash on delivery nothing is charged.
          </p>
        ),
      },
    ],
  },
  {
    id: 'returns',
    title: 'Cancellations, returns and refunds',
    faqs: [
      {
        q: 'How do I cancel an order?',
        a: (
          <p>
            Open the order in <Link href="/orders" className="text-brand hover:underline">Your orders</Link> and choose
            <strong> Cancel order</strong>. You can cancel until the delivery partner picks it up. Once it is on its way, give the delivery partner your cancel code at the door; after delivery, return it instead.
          </p>
        ),
      },
      {
        q: 'How do I return an item?',
        a: (
          <p>
            Open the delivered order and choose <strong>Return items</strong>, then pick the items and the reason. Each item
            shows the date you can return it until. Groceries can be returned only if they arrive damaged, wrong, missing or expired.
            Add photos when something is wrong with the item.
          </p>
        ),
      },
      {
        q: 'How is my return collected?',
        a: (
          <p>
            For a same-day order, an Oykloom delivery partner comes to your door. They check the item, take photos of it and
            ask for the return code shown in your order. Give the code only when you hand over the item. For an order sent by
            courier, the seller arranges the pickup with you. If you want to keep the item, choose{' '}
            <strong>I’ll keep the item</strong> before it is collected.
          </p>
        ),
      },
      {
        q: 'When do I get my refund?',
        a: (
          <p>
            A cancelled online payment is refunded right away to your original payment method. For a return, the refund
            starts once the item is back with the seller. Follow it on{' '}
            <Link href="/returns" className="text-brand hover:underline">Returns &amp; refunds</Link>; the full rules are in the{' '}
            <Link href="/policies/returns" className="text-brand hover:underline">return &amp; refund policy</Link>.
          </p>
        ),
      },
    ],
  },
  {
    id: 'account',
    title: 'Your account',
    faqs: [
      {
        q: 'How do I sign in?',
        a: (
          <p>
            Go to <Link href="/login" className="text-brand hover:underline">Sign in</Link>, enter your mobile number and
            confirm it with the one-time code (OTP). The first time you sign in, your account is created.
          </p>
        ),
      },
      {
        q: 'Where do I add a delivery address?',
        a: (
          <p>
            At checkout. Your first address is saved to your account; next time choose <strong>Change</strong> to pick
            another saved address or <strong>Add new</strong> to add one. Change or remove them under
            {' '}<Link href="/account/addresses" className="text-brand hover:underline">Saved addresses</Link>.
          </p>
        ),
      },
      {
        q: 'How do I delete my account?',
        a: (
          <p>
            On the page <Link href="/delete-account" className="text-brand hover:underline">Delete your account</Link>, or in the app
            under Account. It happens at once. We keep only what the law asks for, such as the bills of your orders.
          </p>
        ),
      },
    ],
  },
  {
    id: 'shopping',
    title: 'Shopping on Oykloom',
    faqs: [
      {
        q: 'What does “Sponsored” mean?',
        a: (
          <p>
            Sellers can pay to show their products in a highlighted spot, and those products are labelled
            <strong> Sponsored</strong>. They’re real listings at the same price as anywhere else on Oykloom.
          </p>
        ),
      },
      {
        q: 'How do I save a product for later?',
        a: (
          <p>
            Sign in and click <strong>Add to wishlist</strong> (the heart) on the product page. Saved products are in your{' '}
            <Link href="/wishlist" className="text-brand hover:underline">Wishlist</Link>.
          </p>
        ),
      },
    ],
  },
];

function Faq({ q, a }) {
  return (
    <details className="group border-b border-gray-200 last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-medium text-gray-900 hover:text-brand [&::-webkit-details-marker]:hidden">
        {q}
        <FiChevronDown className="shrink-0 text-gray-500 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="pb-4 text-sm leading-relaxed text-gray-600">{a}</div>
    </details>
  );
}

export default function HelpPage() {
  return (
    <main className="bg-canvas min-h-screen">
      <div className="container mx-auto max-w-3xl px-4 py-8">
        <nav aria-label="Breadcrumb" className="text-xs text-gray-500 mb-2">
          <Link href="/" className="hover:text-brand">Home</Link>
          <span className="mx-1.5">/</span>
          <span className="text-gray-700">Help &amp; FAQs</span>
        </nav>
        <h1 className="text-xl font-semibold text-gray-900 sm:text-2xl">Help &amp; FAQs</h1>
        <p className="mt-1 text-sm text-gray-600">How delivery, payment, orders and your account work.</p>

        <div className="mt-5 flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-full border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-800 hover:border-brand hover:bg-brand-faint hover:text-brand">
              {s.title}
            </a>
          ))}
          {SELLER_PANEL_URL && (
            <a href="#selling" className="rounded-full border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-800 hover:border-brand hover:bg-brand-faint hover:text-brand">
              Selling on Oykloom
            </a>
          )}
        </div>

        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="mt-6 scroll-mt-24">
            <h2 className="mb-2 text-base font-semibold text-gray-900">{s.title}</h2>
            <div className="card px-4">
              {s.faqs.map((f) => <Faq key={f.q} {...f} />)}
            </div>
          </section>
        ))}

        {SELLER_PANEL_URL && (
          <section id="selling" className="card mt-6 scroll-mt-24 p-5">
            <h2 className="text-lg font-semibold text-gray-900">Selling on Oykloom</h2>
            <p className="mt-1 text-sm text-gray-600">
              Own a shop? List your products, get orders from buyers near you and manage it all from your seller account.
            </p>
            <a href={SELLER_PANEL_URL} className="btn mt-4 px-6 py-2 text-sm">
              Become a seller
            </a>
          </section>
        )}

        <section id="complaint" className="card mt-6 scroll-mt-24 p-5">
          <h2 className="text-lg font-semibold text-gray-900">Still need help?</h2>
          <p className="mt-1 text-sm text-gray-600">
            Raise a complaint and you get a reference number at once. We acknowledge it within 24 hours and decide within 15 days.
            For a problem with an order, open the order and choose Report a problem.
          </p>
          <Link href="/account/complaints?new=1" className="btn mt-4 px-6 py-2 text-sm">Raise a complaint</Link>
        </section>

        <div className="mt-8 flex flex-wrap gap-3 text-sm">
          <Link href="/orders" className="btn px-6 py-2">Your orders</Link>
          <Link href="/categories" className="btn-plain px-6 py-2">Start shopping</Link>
        </div>
      </div>
    </main>
  );
}
