'use client';

import Link from 'next/link';
import { FiX } from 'react-icons/fi';
import { ChevronDown } from 'lucide-react';
import { categoryIcon } from '@/app/shared/utils/categoryIcon';
import LocationDropdown from '../common/LocationDropdown';
import { getCategoryRoute } from '@/app/shared/utils/getCategoryRoute';
import { SELLER_PANEL_URL } from '@/app/shared/site';
import Logo from '../brand/Logo';

/**
 * Mobile hamburger menu (Phase 4, M8) — a real slide-in drawer instead of
 * the previous "just let everything wrap/hide" approach. Surfaces
 * LocationDropdown, which was previously `hidden md:block` (i.e.
 * completely unreachable on mobile — a buyer on a phone had no way to
 * change their delivery location at all), plus categories in a scannable
 * grid/card layout instead of the desktop nav row's cramped text-wrap.
 */
export default function MobileMenuDrawer({ isOpen, onClose, categories = [], loading }) {
  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 md:hidden" onClick={onClose} />
      )}

      <div
        className={`fixed top-0 left-0 h-full w-[85%] max-w-xs bg-white z-50 md:hidden transform transition-transform duration-300 ease-in-out scroll-premium ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <Logo className="h-6 w-auto" />
          <button onClick={onClose} aria-label="Close menu" className="text-gray-500 hover:text-gray-700">
            <FiX className="w-6 h-6" />
          </button>
        </div>

        {/* Delivery location — reachable on mobile now via this drawer,
            instead of being hidden entirely below md. Only mounted while
            the drawer is actually open (not just CSS-hidden) — the desktop
            LocationDropdown instance is always mounted elsewhere in the
            header, and mounting a second one unconditionally here double-
            loaded the Google Maps script on every page. */}
        <div className="p-4 border-b border-gray-200">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Deliver to</p>
          {isOpen && <LocationDropdown />}
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-gray-500 uppercase">Shop by Category</p>
            <Link href="/categories" onClick={onClose} className="text-xs font-semibold text-brand">See all</Link>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
              {categories.map((category) => {
                const Icon = categoryIcon(category);
                return (
                  <li key={category._id}>
                    <details className="group">
                      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-3 text-sm font-medium text-gray-800 [&::-webkit-details-marker]:hidden">
                        <Icon className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate">{category.name}</span>
                        <ChevronDown className="h-4 w-4 text-gray-400 transition-transform group-open:rotate-180" aria-hidden="true" />
                      </summary>
                      <ul className="pb-2 pl-10 pr-3">
                        <li>
                          <Link href={getCategoryRoute(category)} onClick={onClose} className="flex min-h-10 items-center text-sm font-semibold text-brand">
                            See all {category.name}
                          </Link>
                        </li>
                        {(category.children || []).map((sub) => (
                          <li key={sub._id}>
                            <Link href={getCategoryRoute(sub)} onClick={onClose} className="flex min-h-10 items-center text-sm text-gray-700">
                              {sub.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="p-4 border-t border-gray-200 flex flex-col gap-2">
          <Link href="/wishlist" onClick={onClose} className="text-sm font-medium text-gray-700 hover:text-brand">My Wishlist</Link>
          <Link href="/orders" onClick={onClose} className="text-sm font-medium text-gray-700 hover:text-brand">Track Your Order</Link>
          <Link href="/returns" onClick={onClose} className="text-sm font-medium text-gray-700 hover:text-brand">Returns &amp; Refunds</Link>
          <Link href="/complaints" onClick={onClose} className="text-sm font-medium text-gray-700 hover:text-brand">Complaints</Link>
          <Link href="/help" onClick={onClose} className="text-sm font-medium text-gray-700 hover:text-brand">Help &amp; FAQs</Link>
          {SELLER_PANEL_URL && (
            <a href={SELLER_PANEL_URL} className="text-sm font-medium text-gray-700 hover:text-brand">Become a Seller</a>
          )}
        </div>
      </div>
    </>
  );
}
