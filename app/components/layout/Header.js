'use client';

import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { FiHeart, FiShoppingBag, FiUser, FiMenu } from 'react-icons/fi';
import TopBar from './Topbar';
import LocationDropdown from '../common/LocationDropdown';
import { useMenu } from '../../hooks/useMenu';
import MegaMenu from './MegaMenu';
import Search from '../Search';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '@/app/redux/features/authSlice';
import { clearAuthDB } from '../../services/authDB';
import { cartService } from '@/app/services/cart/cartService';
import SideDrawer from '../common/SideDrawer';
import MobileMenuDrawer from './MobileMenuDrawer';
import { usePathname, useRouter } from 'next/navigation';
import { clearCart } from '../../services/indexedDB';
import { getCategoryRoute } from '@/app/shared/utils/getCategoryRoute';
import MenuSkeleton from '../skeletons/MenuSkeleton';
import Logo from '../brand/Logo';
import HeaderAd from '../ads/HeaderAd';

const ACCOUNT_MENU = [
  ['/account', 'Your account'],
  ['/orders', 'Your orders'],
  ['/returns', 'Returns & refunds'],
  ['/account/complaints', 'Complaints'],
  ['/wishlist', 'Wishlist'],
];

const Header = () => {
  const { menu, loading } = useMenu();
  const departments = menu.departments;
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);
  const [cartItems, setCartItems] = useState([]);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) setShowMenu(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchCartItems = async () => {
      try {
        const response = await cartService.getCartItems();
        const items = !response.success ? [] : (Array.isArray(response.data) ? response.data : (response.data?.items || []));
        // Items saved for later are not in the cart.
        setCartItems(items.filter((item) => !item.saveForLater));
      } catch {
        setCartItems([]);
      }
    };
    fetchCartItems();
    const handleCartUpdate = () => fetchCartItems();
    window.addEventListener('cartUpdate', handleCartUpdate);
    return () => window.removeEventListener('cartUpdate', handleCartUpdate);
  }, []);

  // The drawer closes when the page changes ("Added to your cart" has its own buttons).
  useEffect(() => { setIsCartDrawerOpen(false); }, [pathname]);

  const handleLogout = async () => {
    try {
      ['geniezy_token', 'geniezy_user', 'geniezy_token_expiry'].forEach(k => localStorage.removeItem(k));
      document.cookie = 'isLoggedIn=; path=/; max-age=0';
      document.cookie = 'token=; path=/; max-age=0';
      await clearAuthDB();
      await clearCart();
      dispatch(logout());
      window.location.href = '/';
    } catch (error) {
      console.error('Logout failed:', error);
    }
    setShowMenu(false);
  };

  // Cart icon: on mobile → go to /cart page; on desktop → open drawer
  const handleCartClick = () => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    if (isMobile) {
      router.push('/cart');
    } else {
      setIsCartDrawerOpen(true);
    }
  };

  const cartCount = cartItems.reduce((n, item) => n + (Number(item.quantity) || 1), 0);

  const iconButton = 'relative flex h-10 items-center justify-center rounded-lg px-2 text-gray-800 hover:bg-gray-100';

  return (
    <>
      {/* Not part of the sticky header: it used to collapse while scrolling, which made the page jump. */}
      <TopBar />

      <header className="sticky top-0 z-40 w-full border-b border-gray-200 bg-white">
        <div className="flex h-14 items-center gap-2 px-3 md:h-16 md:gap-3 md:px-4 lg:gap-4 lg:px-6">
          <button type="button" onClick={() => setIsMobileMenuOpen(true)} aria-label="Open menu" className={`${iconButton} -ml-1.5 w-10 shrink-0 md:hidden`}>
            <FiMenu className="h-5 w-5" />
          </button>

          <Link href="/" className="shrink-0" aria-label="Oykloom home">
            <Logo className="h-8 w-auto md:h-10" />
          </Link>

          <div className="hidden shrink-0 md:block">
            <LocationDropdown />
          </div>

          <div className="min-w-0 flex-1">
            <Search />
          </div>

          <div className="flex shrink-0 items-center gap-0.5 md:gap-1">
            <Link href="/wishlist" aria-label="Wishlist" className={`${iconButton} hidden sm:flex`}>
              <FiHeart className="h-5 w-5" />
            </Link>

            <button type="button" onClick={handleCartClick} aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`} className={iconButton}>
              <FiShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute right-0 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[11px] font-semibold leading-none text-white ring-2 ring-white">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </button>

            {isAuthenticated ? (
              <div className="relative" ref={menuRef}>
                <button type="button" onClick={() => setShowMenu((v) => !v)} aria-expanded={showMenu} aria-haspopup="menu" aria-label="Your account" className={iconButton}>
                  <FiUser className="h-5 w-5" />
                  <span className="ml-1.5 hidden max-w-[96px] truncate text-sm font-semibold lg:inline">{user?.name || user?.phone}</span>
                </button>
                {showMenu && (
                  <div role="menu" className="card absolute right-0 top-full z-50 mt-1.5 w-56 overflow-hidden py-1.5 shadow-lg">
                    {ACCOUNT_MENU.map(([href, label]) => (
                      <Link key={href} role="menuitem" href={href} onClick={() => setShowMenu(false)} className="block px-4 py-2.5 text-sm text-gray-800 hover:bg-gray-100">{label}</Link>
                    ))}
                    <div className="my-1.5 border-t border-gray-200" />
                    <button type="button" role="menuitem" onClick={handleLogout} className="block w-full px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50">Sign out</button>
                  </div>
                )}
              </div>
            ) : (
              <Link href={`/login?redirect=${encodeURIComponent(pathname)}`} className={iconButton}>
                <FiUser className="h-5 w-5" />
                <span className="ml-1.5 hidden text-sm font-semibold sm:inline">Sign in</span>
              </Link>
            )}
          </div>
        </div>

        {/* Departments; on phones they are in the side menu */}
        <div className="hidden border-t border-gray-100 md:block">
          <div className="flex h-11 items-center gap-1 px-4 lg:px-6">
            <MegaMenu departments={departments} />
            {/* Ad strip right after the menu: real seller campaigns only, empty without one */}
            <HeaderAd />
            <nav aria-label="Departments" className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto pr-6 [mask-image:linear-gradient(to_right,#000_calc(100%-28px),transparent)] [scrollbar-width:none]">
              {loading ? (
                <MenuSkeleton />
              ) : (
                departments.map((category) => (
                  <Link
                    key={category._id}
                    href={getCategoryRoute(category)}
                    className="shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-gray-700 hover:bg-gray-100 hover:text-brand"
                  >
                    {category.name}
                  </Link>
                ))
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* Where it is delivered, in sight on phones too; scrolls away with the page */}
      <div className="border-b border-gray-200 bg-brand-faint md:hidden">
        <LocationDropdown variant="strip" />
      </div>

      <SideDrawer isOpen={isCartDrawerOpen} onClose={() => setIsCartDrawerOpen(false)} cartItems={cartItems} />
      <MobileMenuDrawer
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        categories={departments}
        loading={loading}
      />
    </>
  );
};

export default Header;
