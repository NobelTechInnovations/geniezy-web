'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FiHome, FiGrid, FiShoppingBag, FiUser } from 'react-icons/fi';
import { useSelector } from 'react-redux';
import useCart from '@/app/hooks/useCart';

// Fixed bottom tab bar shown only on small screens (< md). Mirrors the
// same nav destinations already reachable from the desktop Header so it
// doesn't introduce new pages/flows — just a faster, thumb-reachable way
// to get to them on mobile, where there's no room for the full header.
const MobileBottomNav = () => {
  const pathname = usePathname();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const { count: cartCount } = useCart();

  const tabs = [
    { href: '/', label: 'Home', icon: FiHome, match: (p) => p === '/' },
    { href: '/categories', label: 'Categories', icon: FiGrid, match: (p) => p.startsWith('/categories') || p.startsWith('/gc') || p.startsWith('/delivery-now') },
    { href: '/cart', label: 'Cart', icon: FiShoppingBag, match: (p) => p.startsWith('/cart'), badge: cartCount },
    { href: isAuthenticated ? '/account' : '/login', label: isAuthenticated ? 'Account' : 'Sign in', icon: FiUser, match: (p) => ['/account', '/orders', '/returns', '/login'].some((x) => p.startsWith(x)) },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 flex items-stretch"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Primary"
    >
      {tabs.map(({ href, label, icon: Icon, match, badge }) => {
        const active = match(pathname);
        return (
          <Link
            key={label}
            href={href}
            className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium ${
              active ? 'text-brand' : 'text-gray-600'
            }`}
          >
            <span className="relative">
              <Icon className="w-5 h-5" />
              {badge > 0 && (
                <span className="absolute -top-1.5 -right-2 bg-brand text-white rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center text-[10px] leading-none">
                  {badge}
                </span>
              )}
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
};

export default MobileBottomNav;
