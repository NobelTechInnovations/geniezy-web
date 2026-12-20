'use client';

import Link from 'next/link';
import { FiX } from 'react-icons/fi';
import { ChevronDown, MapPin } from 'lucide-react';
import { categoryIcon } from '@/app/shared/utils/categoryIcon';
import LocationDropdown from '../common/LocationDropdown';
import { getCategoryRoute } from '@/app/shared/utils/getCategoryRoute';
import { SELLER_PANEL_URL } from '@/app/shared/site';
import Logo from '../brand/Logo';
import SponsoredSpace from '../ads/SponsoredSpace';

/**
 * Phone menu: delivery location, every department with its subcategories,
 * and the shortcuts the desktop header keeps in its top strip.
 */
export default function MobileMenuDrawer({ isOpen, onClose, categories = [], loading }) {
  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 md:hidden" onClick={onClose} />
      )}

      <div
        className={`fixed top-0 left-0 h-full w-[85%] max-w-xs bg-white z-50 md:hidden transform transition-[transform,visibility] duration-300 ease-out scroll-premium ${
          isOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <Logo className="h-9 w-auto" />
          <button type="button" onClick={onClose} aria-label="Close menu" className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100">
            <FiX className="w-6 h-6" />
          </button>
        </div>

        <details className="group border-b border-gray-200">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium text-gray-800 [&::-webkit-details-marker]:hidden">
            <MapPin className="h-4 w-4 text-brand" aria-hidden="true" />
            <span className="flex-1">Change delivery location</span>
            <ChevronDown className="h-4 w-4 text-gray-500 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="px-4 pb-4">{isOpen && <LocationDropdown variant="menu" />}</div>
        </details>

        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-gray-900">Shop by category</p>
            <Link href="/categories" onClick={onClose} className="text-xs font-semibold text-brand">See all</Link>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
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

        {isOpen && <SponsoredSpace space="menu" className="px-4 pb-4" />}

        <div className="p-4 border-t border-gray-200 flex flex-col gap-2">
          <Link href="/wishlist" onClick={onClose} className="text-sm font-medium text-gray-700 hover:text-brand">Wishlist</Link>
          <Link href="/orders" onClick={onClose} className="text-sm font-medium text-gray-700 hover:text-brand">Your orders</Link>
          <Link href="/returns" onClick={onClose} className="text-sm font-medium text-gray-700 hover:text-brand">Returns &amp; refunds</Link>
          <Link href="/gift-card" onClick={onClose} className="text-sm font-medium text-gray-700 hover:text-brand">Gift cards</Link>
          <Link href="/share-and-earn" onClick={onClose} className="text-sm font-medium text-gray-700 hover:text-brand">Share &amp; earn</Link>
          <Link href="/account/complaints" onClick={onClose} className="text-sm font-medium text-gray-700 hover:text-brand">Complaints</Link>
          <Link href="/help" onClick={onClose} className="text-sm font-medium text-gray-700 hover:text-brand">Help &amp; FAQs</Link>
          {SELLER_PANEL_URL && (
            <a href={SELLER_PANEL_URL} className="text-sm font-medium text-gray-700 hover:text-brand">Become a seller</a>
          )}
        </div>
      </div>
    </>
  );
}
