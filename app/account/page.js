"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { FiPackage, FiRotateCcw, FiHeart, FiShoppingBag, FiHelpCircle, FiFileText, FiTruck, FiLogOut, FiChevronRight, FiUser, FiMessageSquare, FiGift, FiShare2, FiMapPin, FiTrash2 } from "react-icons/fi";
import { logout } from "@/app/redux/features/authSlice";
import { clearAuthDB } from "@/app/services/authDB";
import { clearCart } from "@/app/services/indexedDB";
import usePageTitle from "@/app/hooks/usePageTitle";

const GROUPS = [
  {
    title: "Orders",
    links: [
      { href: "/orders", icon: FiPackage, label: "Your orders", sub: "Track, cancel or return" },
      { href: "/returns", icon: FiRotateCcw, label: "Returns & refunds", sub: "Where your return or refund is" },
      { href: "/account/complaints", icon: FiMessageSquare, label: "Your complaints", sub: "Raise one or follow its reference" },
    ],
  },
  {
    title: "Shopping",
    links: [
      { href: "/wishlist", icon: FiHeart, label: "Wishlist", sub: "Products you saved" },
      { href: "/cart", icon: FiShoppingBag, label: "Cart", sub: "Ready to check out" },
      { href: "/gift-card", icon: FiGift, label: "Gift cards & Oykloom balance", sub: "Buy, send or add a code" },
      { href: "/share-and-earn", icon: FiShare2, label: "Share & earn", sub: "Your link, and what each category earns" },
    ],
  },
  {
    title: "Your details",
    links: [
      { href: "/account/addresses", icon: FiMapPin, label: "Saved addresses", sub: "Add, change or remove one" },
      { href: "/delete-account", icon: FiTrash2, label: "Delete your account", sub: "Erase your account and your data" },
    ],
  },
  {
    title: "Help and policies",
    links: [
      { href: "/help", icon: FiHelpCircle, label: "Help & FAQs", sub: "Delivery, payment, sign-in" },
      { href: "/policies/returns", icon: FiFileText, label: "Cancellation, return & refund policy" },
      { href: "/policies/shipping", icon: FiTruck, label: "Shipping & delivery policy" },
    ],
  },
];

/** The signed-in buyer's hub: who they are and everything about their orders. */
export default function AccountPage() {
  usePageTitle("Your account");
  const router = useRouter();
  const dispatch = useDispatch();
  const [user, setUser] = useState(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("geniezy_token");
    if (!token) {
      router.replace("/login?redirect=/account");
      return;
    }
    try { setUser(JSON.parse(localStorage.getItem("geniezy_user") || "null") || {}); } catch { setUser({}); }
  }, [router]);

  const signOut = async () => {
    setSigningOut(true);
    try {
      ["geniezy_token", "geniezy_user", "geniezy_token_expiry"].forEach((k) => localStorage.removeItem(k));
      document.cookie = "isLoggedIn=; path=/; max-age=0";
      document.cookie = "token=; path=/; max-age=0";
      await clearAuthDB();
      await clearCart();
      dispatch(logout());
    } finally {
      window.location.href = "/";
    }
  };

  if (!user) {
    return <div className="container mx-auto max-w-3xl px-4 py-8"><div className="h-24 animate-pulse rounded-xl bg-gray-200" aria-label="Loading" /></div>;
  }

  return (
    <div className="bg-canvas min-h-screen">
      <div className="container mx-auto max-w-3xl px-4 py-6">
        <div className="card mb-5 flex items-center gap-4 p-5">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand" aria-hidden="true">
            <FiUser className="text-2xl" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold text-gray-900">{user.name ? `Hello, ${user.name}` : "Your account"}</h1>
            {user.phone && <p className="text-sm text-gray-600">+91 {user.phone}</p>}
            {user.email && <p className="truncate text-sm text-gray-600">{user.email}</p>}
          </div>
        </div>

        <div className="space-y-5">
          {GROUPS.map((g) => (
            <section key={g.title} aria-labelledby={`acc-${g.title}`}>
              <h2 id={`acc-${g.title}`} className="mb-2 px-1 text-sm font-semibold text-gray-900">{g.title}</h2>
              <ul className="card divide-y divide-gray-200 overflow-hidden">
                {g.links.map(({ href, icon: Icon, label, sub }) => (
                  <li key={href}>
                    <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-gray-50">
                      <Icon className="shrink-0 text-lg text-brand" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-gray-900">{label}</span>
                        {sub && <span className="block text-xs text-gray-600">{sub}</span>}
                      </span>
                      <FiChevronRight className="shrink-0 text-gray-400" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="btn-plain min-h-12 w-full text-sm text-red-700"
          >
            <FiLogOut aria-hidden="true" /> {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>
    </div>
  );
}
