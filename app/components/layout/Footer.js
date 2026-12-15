'use client';

import Link from 'next/link';
import { FiTruck, FiPackage, FiRotateCcw, FiMapPin, FiArrowUp } from 'react-icons/fi';
import Logo from '../brand/Logo';
import { useMenu } from '../../hooks/useMenu';
import { getCategoryRoute } from '@/app/shared/utils/getCategoryRoute';
import { SELLER_PANEL_URL } from '@/app/shared/site';
import { FooterCare, FooterCompanyLine, CookieSettingsButton } from '../legal/BusinessInfo';

// Only promises the site actually keeps: delivery type comes from the
// seller's zone, returns follow the live policy, and every order has a status page.
const TRUST = [
  { icon: FiTruck, title: 'Same-day delivery', sub: 'From shops that deliver to your area' },
  { icon: FiPackage, title: 'Standard delivery', sub: 'For everything else, wherever you are' },
  { icon: FiRotateCcw, title: 'Easy returns', sub: 'Cancel before packing, return after delivery' },
  { icon: FiMapPin, title: 'Track every order', sub: 'Live status in Your orders' },
];

const SHOP_LINKS = [
  { label: 'All categories', href: '/categories' },
  { label: 'Top deals', href: '/search?sort=discount' },
  { label: 'New arrivals', href: '/search?sort=newest' },
  { label: 'Trending now', href: '/search?sort=trending' },
  { label: 'Help & FAQs', href: '/help' },
];

const SELL_LINKS = SELLER_PANEL_URL
  ? [
      { label: 'Become a seller', href: SELLER_PANEL_URL },
      { label: 'Seller sign-in', href: `${SELLER_PANEL_URL}/seller/login` },
    ]
  : [];

const ACCOUNT_LINKS = [
  { label: 'Sign in', href: '/login' },
  { label: 'Your orders', href: '/orders' },
  { label: 'Returns & refunds', href: '/returns' },
  { label: 'Wishlist', href: '/wishlist' },
  { label: 'Cart', href: '/cart' },
];

const POLICY_LINKS = [
  { label: 'Terms of use', href: '/policies/terms' },
  { label: 'Privacy policy', href: '/policies/privacy' },
  { label: 'Cookie policy', href: '/policies/cookies' },
  { label: 'Cancellation, return & refund policy', href: '/policies/returns' },
  { label: 'Shipping & delivery policy', href: '/policies/shipping' },
  { label: 'Grievance redressal', href: '/policies/grievance' },
  { label: 'All policies', href: '/policies' },
];

const linkClass = 'text-xs text-gray-500 hover:text-brand transition-colors';

/** "a | b | c" keyword line (popular searches, brands). */
function KeywordLine({ title, items }) {
  if (!items.length) return null;
  return (
    <div className="text-xs leading-6">
      <span className="mr-2 font-semibold text-gray-800">{title}:</span>
      {items.map(({ label, href }, i) => (
        <span key={href}>
          {i > 0 && <span className="mx-1.5 text-gray-300" aria-hidden="true">|</span>}
          <Link href={href} className="text-gray-500 hover:text-brand">{label}</Link>
        </span>
      ))}
    </div>
  );
}

const Footer = () => {
  const { menu } = useMenu();
  const departments = menu.departments || [];
  const searches = (menu.popular_searches || []).map((q) => ({ label: q, href: `/search?q=${encodeURIComponent(q)}` }));
  const brands = (menu.top_brands || []).map((b) => ({ label: b.name, href: `/search?q=${encodeURIComponent(b.name)}` }));
  return (
    <footer className="w-full bg-white border-t border-gray-200">

      {/* ── Trust strip ──────────────────────────────────────────────── */}
      <div className="w-full py-5 border-b border-gray-100">
        <div className="w-full px-4 lg:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {TRUST.map(({ icon: Icon, title, sub }) => (
              <div key={title} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-brand-soft flex items-center justify-center shrink-0">
                  <Icon className="text-brand" size={16} />
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-gray-900">{title}</p>
                  <p className="text-[11px] text-gray-500 mt-0.5">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Every department and its subcategories ────────────────────── */}
      {departments.length > 0 && (
        <nav aria-label="Shop by category" className="w-full border-b border-gray-100 px-4 py-8 lg:px-6">
          <h2 className="mb-4 text-sm font-semibold text-gray-900">Shop by category</h2>
          <div className="columns-2 gap-6 sm:columns-3 lg:columns-5 2xl:columns-7">
            {departments.map((d) => (
              <div key={d._id} className="mb-5 break-inside-avoid">
                <Link href={getCategoryRoute(d)} className="text-[13px] font-semibold text-gray-800 hover:text-brand">{d.name}</Link>
                <ul className="mt-1.5 space-y-1">
                  {(d.children || []).map((c) => (
                    <li key={c._id}><Link href={getCategoryRoute(c)} className={linkClass}>{c.name}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>
      )}

      {/* ── What shoppers search for, and the brands they buy ──────────── */}
      {(searches.length > 0 || brands.length > 0) && (
        <div className="w-full space-y-2 border-b border-gray-100 px-4 py-5 lg:px-6">
          <KeywordLine title="Popular searches" items={searches} />
          <KeywordLine title="Top brands" items={brands} />
        </div>
      )}

      {/* ── Main footer columns ───────────────────────────────────────── */}
      <div className="w-full px-4 lg:px-6 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 max-w-6xl">

          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" aria-label="Oykloom home" className="inline-block mb-2">
              <Logo className="h-10 w-auto" />
            </Link>
            <p className="text-xs text-gray-500 leading-relaxed">
              Your local marketplace for fast delivery of everyday essentials and more.
            </p>
            <FooterCare />
          </div>

          {/* Shop */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Shop</h3>
            <ul className="space-y-2">
              {SHOP_LINKS.map(({ label, href }) => (
                <li key={label}><Link href={href} className={linkClass}>{label}</Link></li>
              ))}
            </ul>
          </div>

          {/* Sell — the seller panel is a separate site */}
          {SELL_LINKS.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Sell on Oykloom</h3>
              <ul className="space-y-2">
                {SELL_LINKS.map(({ label, href }) => (
                  <li key={label}><a href={href} className={linkClass}>{label}</a></li>
                ))}
              </ul>
            </div>
          )}

          {/* My Account */}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-gray-900">Your account</h3>
            <ul className="space-y-2">
              {ACCOUNT_LINKS.map(({ label, href }) => (
                <li key={label}><Link href={href} className={linkClass}>{label}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ── Bottom bar ────────────────────────────────────────────────── */}
      <div className="border-t border-gray-100">
        <div className="w-full px-4 lg:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-center sm:text-left">
            <p className="text-[11px] text-gray-500">
              © {new Date().getFullYear()} Oykloom. All rights reserved.
            </p>
            <FooterCompanyLine />
          </div>
          <nav aria-label="Policies" className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            {POLICY_LINKS.map(({ label, href }) => (
              <Link key={href} href={href} className="text-[11px] text-gray-500 hover:text-brand">{label}</Link>
            ))}
            <CookieSettingsButton className="text-[11px] text-gray-500 hover:text-brand" />
          </nav>
        </div>
      </div>

      {/* Back-to-top button — sits above MobileBottomNav on small screens */}
      <div data-back-to-top className="fixed bottom-20 md:bottom-8 right-4 z-30">
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-800 shadow-lg hover:bg-gray-100"
        >
          <FiArrowUp size={16} />
        </button>
      </div>
    </footer>
  );
};

export default Footer;
