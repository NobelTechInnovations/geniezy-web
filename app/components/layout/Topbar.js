import Link from 'next/link';
import { SELLER_PANEL_URL } from '@/app/shared/site';

const Topbar = ({ isScrolled }) => {
  return (
    <div className={`w-full bg-[#004bad] text-white py-0 sm:py-2 transition-all duration-300 ${isScrolled ? 'h-0 overflow-hidden opacity-0' : 'h-auto opacity-100'}`}>
    {/* This bar is secondary/promotional content that doesn't fit a small
        viewport without wrapping or overflowing; hide it below sm and keep
        it exactly as-is from sm upward (unchanged desktop/tablet look). */}
    <div className="w-full hidden sm:flex justify-between items-center px-4 lg:px-6">
      <p className="text-sm">Welcome to Oykloom: shop from sellers near you</p>
      <div className="flex items-center space-x-6 text-sm">
        <Link href="/orders" className="hover:text-gray-300">Track Your Order</Link>
        <Link href="/help" className="hover:text-gray-300">Help</Link>
        {SELLER_PANEL_URL && (
          <a href={SELLER_PANEL_URL} className="whitespace-nowrap flex items-center text-sm font-medium hover:text-gray-300 mr-8">
            <span className="text-sm font-medium">Become a Seller</span>
          </a>
        )}

      </div>
    </div>
  </div>
  );
};

export default Topbar;
