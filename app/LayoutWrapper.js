"use client";

import { Suspense, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
import MobileBottomNav from "./components/layout/MobileBottomNav";
import NoticeBar from "./components/layout/NoticeBar";
import ClosedShop from "./components/layout/ClosedShop";
import NavigationProgress from "./components/common/NavigationProgress";
import AffiliateLink from "./components/common/AffiliateLink";
import CookieBanner from "./components/legal/CookieBanner";
import SponsoredSpace from "./components/ads/SponsoredSpace";
import useSiteInfo, { useFreshSiteInfo } from "./hooks/useSiteInfo";
import { closedIn, staysOpen } from "./shared/control";
import { fadeIn } from "./shared/fade";

// Shopping pages end with a sponsored space above the footer; a buyer's own
// pages (account, orders, returns, complaints) and the policies carry no ads.
const SHOPPING = /^\/($|search|gc\/|gspin\/|categories|delivery-now|cart|wishlist|help)/;

export default function LayoutWrapper({ children }) {
  const pathname = usePathname();
  useFreshSiteInfo();
  // Staff closed the whole shop (Admin ▸ App & website): only their message, and what orders on their way need.
  const closed = closedIn(useSiteInfo()?.control, "all");
  const shut = closed && !staysOpen(pathname);
  const hasCustomLayout = shut || pathname.startsWith("/login") || pathname.startsWith("/checkout");

  // From page to page only: the first one is shown at once, and a filter in the address is no new page.
  const main = useRef(null);
  const shown = useRef(pathname);
  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    fadeIn(main.current, { reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches });
  }, [pathname]);

  return (
    // Room for the phone's bottom menu after the footer, so nothing ends behind it.
    <div className={`flex min-h-screen flex-col ${hasCustomLayout ? '' : 'pb-14 md:pb-0'}`}>
      {/* Navigation progress bar — uses useSearchParams inside so it must be
          wrapped in Suspense (Next.js App Router requirement). Sits at the top
          of the rendering tree so it's always visible regardless of layout. */}
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>

      {!hasCustomLayout && <NoticeBar />}
      {!hasCustomLayout && <Header />}
      <main ref={main} className="flex-grow">{shut ? <ClosedShop text={closed.text} /> : children}</main>
      {!shut && SHOPPING.test(pathname) && (
        <div className="bg-canvas">
          <SponsoredSpace key={pathname} space="footer" className="px-3 pb-8 sm:px-4 lg:px-6" />
        </div>
      )}
      {!hasCustomLayout && <Footer />}
      {!hasCustomLayout && <MobileBottomNav />}
      <AffiliateLink />
      {/* Shown on every page, sign-in and checkout too, until the visitor chooses. */}
      <CookieBanner aboveBottomNav={!hasCustomLayout} />
    </div>
  );
}
