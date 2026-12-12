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

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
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
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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

  // Only auto-open the drawer on desktop (/gp/cart route)
  useEffect(() => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    if (!isMobile && pathname === '/gp/cart' && cartItems.length > 0) {
      setIsCartDrawerOpen(true);
    } else {
      setIsCartDrawerOpen(false);
    }
  }, [pathname, cartItems.length]);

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

  return (
    <header className="w-full bg-white border-b border-gray-100 sticky top-0 z-40 shadow-sm">
      {/* Top promo bar — hidden on mobile to save vertical space */}
      <div className="hidden md:block">
        <TopBar isScrolled={isScrolled} />
      </div>

      {/* ── Main header row ─────────────────────────────────────────── */}
      <div className="w-full bg-white">
        <div className="w-full px-3 md:px-4 lg:px-6 flex items-center gap-2 md:gap-4 h-14 md:h-16">

          {/* Hamburger (mobile only) */}
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Open menu"
            className="md:hidden flex items-center justify-center w-9 h-9 text-gray-700 shrink-0"
          >
            <FiMenu className="w-5 h-5" />
          </button>

          {/* Logo */}
          <Link href="/" className="shrink-0" aria-label="Oykloom home">
            <Logo className="h-6 md:h-7 w-auto" />
          </Link>

          {/* Location — desktop only */}
          <div className="hidden md:block shrink-0">
            <LocationDropdown />
          </div>

          {/* Search — takes remaining space */}
          <div className="flex-1 min-w-0">
            <Search />
          </div>

          {/* Right icons */}
          <div className="flex items-center gap-3 md:gap-5 shrink-0">
            {/* Wishlist */}
            <Link href="/wishlist" aria-label="Wishlist" className="relative hidden sm:block">
              <FiHeart className="w-5 h-5 md:w-6 md:h-6 text-gray-700" />
            </Link>

            {/* Cart */}
            <button onClick={handleCartClick} aria-label="Cart" className="relative">
              <FiShoppingBag className="w-5 h-5 md:w-6 md:h-6 text-gray-700" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-brand text-white rounded-full w-4 h-4 md:w-5 md:h-5 flex items-center justify-center text-[10px] md:text-xs font-bold">
                  {cartCount > 9 ? '9+' : cartCount}
                </span>
              )}
            </button>

            {/* User */}
            <div className="flex items-center gap-1">
              {isAuthenticated ? (
                <div
                  className="relative flex items-center cursor-pointer"
                  onClick={() => setShowMenu(v => !v)}
                  ref={menuRef}
                >
                  <FiUser className="w-5 h-5 md:w-6 md:h-6 text-gray-700" />
                  <span className="hidden md:inline ml-1 text-sm font-semibold text-gray-900 max-w-[80px] truncate">
                    {user?.name || user?.phone}
                  </span>
                  {showMenu && (
                    <div className="absolute top-full right-0 mt-2 w-52 bg-white border border-gray-100 rounded-xl shadow-lg z-50 py-1 overflow-hidden">
                      <Link href="/account" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">Your account</Link>
                      <Link href="/orders" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">My Orders</Link>
                      <Link href="/returns" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">Returns &amp; refunds</Link>
                      <Link href="/complaints" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">Complaints</Link>
                      <Link href="/wishlist" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">Wishlist</Link>
                      <div className="border-t border-gray-100 my-1" />
                      <button onClick={handleLogout} className="block w-full text-left px-4 py-2.5 text-sm text-red-500 hover:bg-gray-50">
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href={`/login?redirect=${encodeURIComponent(pathname)}`}
                  className="flex items-center gap-1 text-sm font-semibold text-gray-700 hover:text-brand transition-colors"
                >
                  <FiUser className="w-5 h-5 md:w-6 md:h-6" />
                  <span className="hidden sm:inline">Sign In</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Desktop category nav bar ─────────────────────────────────── */}
      {/* Hidden on mobile — categories are in the hamburger drawer instead */}
      <div className="hidden md:block w-full bg-white border-t border-gray-100">
        <div className="w-full px-4 lg:px-6 flex items-center gap-1 py-1">
          <MegaMenu departments={departments} />
          <nav aria-label="Departments" className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
            {loading ? (
              <MenuSkeleton />
            ) : (
              departments.map((category) => (
                <Link
                  key={category._id}
                  href={getCategoryRoute(category)}
                  className="whitespace-nowrap px-3 py-1.5 text-sm font-medium text-gray-700 rounded-md hover:bg-gray-100 hover:text-brand transition-colors shrink-0"
                >
                  {category.name}
                </Link>
              ))
            )}
          </nav>
        </div>
      </div>

      {/* Cart drawer (desktop only) */}
      <SideDrawer isOpen={isCartDrawerOpen} onClose={() => setIsCartDrawerOpen(false)} cartItems={cartItems} />

      {/* Mobile menu drawer */}
      <MobileMenuDrawer
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        categories={departments}
        loading={loading}
      />
    </header>
  );
};

export default Header;
