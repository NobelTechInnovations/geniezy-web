import Link from 'next/link';
import { SELLER_PANEL_URL } from '@/app/shared/site';

const LINK = 'text-white/85 hover:text-lime';

/** Slim line above the header (tablet and up). It scrolls away with the page. */
export default function Topbar() {
  return (
    <div className="hidden w-full bg-brand-dark text-[13px] text-white sm:block">
      <div className="flex h-9 items-center justify-between gap-6 px-4 lg:px-6">
        <p className="truncate text-white/85">Shop from sellers near you</p>
        <nav aria-label="Shortcuts" className="flex shrink-0 items-center gap-6">
          <Link href="/orders" className={LINK}>Track your order</Link>
          <Link href="/help" className={LINK}>Help</Link>
          {SELLER_PANEL_URL && <a href={SELLER_PANEL_URL} className="font-medium text-lime hover:text-white">Become a seller</a>}
        </nav>
      </div>
    </div>
  );
}
