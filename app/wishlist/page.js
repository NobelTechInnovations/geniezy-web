"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiHeart, FiX } from "react-icons/fi";
import { wishlistApi } from "../redux/services/apiService";
import { getProductRoute } from "../shared/utils/getProductRoute";
import { formatIndianPrice } from "../shared/utils/priceFormat";
import S3Image from "../shared/utils/S3Image";
import Skeleton from "../components/ui/Skeleton";
import { useToast } from "../components/ui/Toast";
import { loginUrl } from "../services/session";

/**
 * Minimal wishlist page (Phase 4, M9) — intentionally simple, per plan: a
 * grid of saved items with a remove action, not a full redesign. Renders
 * from Wishlist's own denormalized snapshot (title/image/price/sellerName)
 * rather than re-fetching each product, matching how the backend model
 * avoids a cross-database join on read.
 */
export default function WishlistPage() {
  const router = useRouter();
  const showToast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("geniezy_token") : null;
    if (!token) {
      router.push(loginUrl(window.location.pathname + window.location.search));
      return;
    }

    wishlistApi.list()
      .then((res) => {
        if (res.success) {
          setItems(res.data || []);
        } else {
          setError(res.message || "Failed to load wishlist");
        }
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          router.push(loginUrl(window.location.pathname + window.location.search));
        } else {
          setError("Failed to load wishlist");
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  const handleRemove = async (item) => {
    // Optimistic — a wishlist remove failing silently and leaving a stale
    // card is a much smaller problem than blocking the UI on it.
    setItems((prev) => prev.filter((i) => i._id !== item._id));
    try {
      await wishlistApi.toggle({ productId: item.productId });
    } catch (err) {
      showToast("Could not remove item, please retry", "error");
      setItems((prev) => [item, ...prev]);
    }
  };

  return (
    <main className="min-h-screen bg-canvas"><div className="w-full px-3 py-5 sm:px-4 sm:py-6 lg:px-6">
      <h1 className="mb-5 flex items-center gap-2 text-xl font-semibold text-gray-900 sm:text-2xl">
        <FiHeart className="text-brand" aria-hidden="true" /> Your wishlist
      </h1>

      {loading && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 2xl:grid-cols-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-64" rounded="rounded-2xl" />
          ))}
        </div>
      )}

      {!loading && error && (
        <p role="alert" className="card p-6 text-center text-sm text-red-700">{error}</p>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
          <FiHeart className="mb-3 h-10 w-10 text-gray-400" aria-hidden="true" />
          <p className="mb-5 text-sm text-gray-600">Your wishlist is empty. Tap the heart on a product to keep it here.</p>
          <Link href="/" className="btn min-h-11 px-6 text-sm">Continue shopping</Link>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 2xl:grid-cols-6">
          {items.map((item) => (
            <div key={item._id} className="relative flex flex-col rounded-xl border border-gray-200 bg-white p-2.5 transition-shadow hover:border-gray-300 hover:shadow-md">
              <button
                type="button"
                onClick={() => handleRemove(item)}
                aria-label={`Remove ${item.productDetails?.title || 'product'} from your wishlist`}
                className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-red-600"
              >
                <FiX className="w-4 h-4" />
              </button>
              <Link
                href={getProductRoute({
                  product_id: item.productId,
                  title: item.productDetails?.title,
                  _id: item.productId,
                  sku: item.sku,
                  type: item.type,
                })}
                className="flex flex-col flex-1"
              >
                <div className="mb-2.5 aspect-square overflow-hidden rounded-lg bg-tile">
                  <S3Image src={item.productDetails?.image} alt="" className="h-full w-full p-2.5" imgClassName="mix-blend-multiply" />
                </div>
                <h3 className="mb-1 line-clamp-2 text-[13.5px] leading-5 text-gray-800">
                  {item.productDetails?.title}
                </h3>
                {item.productDetails?.price != null && (
                  <span className="text-[17px] font-semibold tracking-tight text-gray-900">
                    {formatIndianPrice(item.productDetails.price)}
                  </span>
                )}
                {item.productDetails?.sellerName && (
                  <span className="mt-1 text-xs text-gray-600">Sold by {item.productDetails.sellerName}</span>
                )}
              </Link>
            </div>
          ))}
        </div>
      )}
    </div></main>
  );
}
