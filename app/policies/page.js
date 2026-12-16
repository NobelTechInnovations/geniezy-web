import Link from 'next/link';
import { FiChevronRight } from 'react-icons/fi';
import { CompanyDetails } from '../components/legal/BusinessInfo';

export const metadata = {
  title: 'Policies',
  description: 'Oykloom’s terms of use, privacy, cookie, returns, shipping and grievance policies, and the seller terms.',
};

const POLICIES = [
  { href: '/policies/terms', title: 'Terms of use', text: 'Accounts, orders, prices, payments, reviews, and how results are ranked.' },
  { href: '/policies/privacy', title: 'Privacy policy', text: 'What personal data we collect, why, who sees it, and your rights.' },
  { href: '/policies/data-sharing', title: 'When we share your details', text: 'What a seller sees of your name, address and phone, when, and how you talk to a seller.' },
  { href: '/policies/cookies', title: 'Cookie policy', text: 'What we store on your device, and how to change your choice.' },
  { href: '/policies/returns', title: 'Cancellation, return & refund policy', text: 'When you can cancel or return, and how refunds reach you.' },
  { href: '/policies/shipping', title: 'Shipping & delivery policy', text: 'Same-day and standard delivery, fees and tracking.' },
  { href: '/policies/grievance', title: 'Grievance redressal', text: 'How to complain, our grievance officer, and the timelines we keep.' },
  { href: '/policies/seller-terms', title: 'Seller terms', text: 'For sellers: listings, orders, what Oykloom charges, GST and payouts.' },
];

export default function PoliciesPage() {
  return (
    <main className="bg-canvas">
      <div className="container mx-auto max-w-3xl px-3 py-6 text-gray-700 sm:px-4 sm:py-8">
        <h1 className="text-xl font-semibold text-gray-900 sm:text-2xl">Policies</h1>
        <p className="mt-2 text-gray-600">The rules for shopping and selling on Oykloom, in plain words.</p>
        <ul className="card mt-5 divide-y divide-gray-200 overflow-hidden">
          {POLICIES.map((p) => (
            <li key={p.href}>
              <Link href={p.href} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-brand-faint focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand">
                <span className="flex-1">
                  <span className="block text-[15px] font-semibold text-gray-900">{p.title}</span>
                  <span className="block text-sm text-gray-600">{p.text}</span>
                </span>
                <FiChevronRight aria-hidden="true" className="shrink-0 text-gray-400" />
              </Link>
            </li>
          ))}
        </ul>
        <CompanyDetails />
      </div>
    </main>
  );
}
