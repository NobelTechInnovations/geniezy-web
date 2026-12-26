'use client';

import Link from 'next/link';
import { FiHeart, FiShare2, FiShoppingCart, FiTruck, FiMapPin, FiCheckCircle, FiXCircle, FiRotateCcw } from 'react-icons/fi';
import useOrderPolicy from '@/app/hooks/useOrderPolicy';
import { formatRupees as formatIndianPrice } from '../../shared/utils/priceFormat';
import { Lock, MapPinOff } from 'lucide-react';
import LoadingButton from '@/app/components/ui/LoadingButton';
import { DELIVERY_TYPE } from '@/app/shared/orderStatus';
import { useToast } from '@/app/components/ui/Toast';

const ProductCartSection = ({
  productData,
  quantity,
  exchange,
  setQuantity,
  setExchange,
  deliveryType,
  notDeliverable = false,
  sameDayOnly = false,
  locationText = null,
  onAddToCart,
  onBuyNow,
  isWishlisted,
  onToggleWishlist,
}) => {
  const showToast = useToast();
  const policy = useOrderPolicy();
  const maxQty = Math.max(1, Math.min(10, Number(productData.stock) || 10));

  const handleShare = async () => {
    const data = { title: productData.title, url: typeof window !== 'undefined' ? window.location.href : '' };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try { await navigator.share(data); } catch (_) {}
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(data.url);
      showToast('Link copied to clipboard');
    }
  };

  const hasDiscount = productData.originalPrice &&
    parseFloat(productData.originalPrice) > parseFloat(productData.price);

  return (
    <div className="lg:col-span-3 flex flex-col gap-3">

      {/* Price card */}
      <div className="card overflow-hidden shadow-none">

        {/* Price */}
        <div className="px-5 py-4 border-b border-gray-200">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-2xl font-semibold tracking-tight text-gray-900">
              {formatIndianPrice(productData.price)}
            </span>
            {hasDiscount && (
              <>
                <s className="text-sm text-gray-600">{formatIndianPrice(productData.originalPrice)}</s>
                {productData.discount && (
                  <span className="rounded-md bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">{productData.discount} off</span>
                )}
              </>
            )}
          </div>
          <p className="mt-0.5 text-xs text-gray-600">Inclusive of all taxes</p>
        </div>

        {/* Info rows */}
        <div className="px-5 py-4 flex flex-col gap-3.5 border-b border-gray-200">

          {/* Stock */}
          <div className="flex items-center gap-2">
            {productData.inStock
              ? <FiCheckCircle size={15} className="text-brand" aria-hidden="true" />
              : <FiXCircle size={15} className="text-red-600" aria-hidden="true" />}
            <span className={`text-sm font-semibold ${!productData.inStock ? 'text-red-700' : productData.stock > 0 && productData.stock <= 5 ? 'text-amber-700' : 'text-brand'}`}>
              {productData.inStock ? (productData.stock > 0 && productData.stock <= 5 ? `Only ${productData.stock} left` : 'In stock') : 'Out of stock'}
            </span>
          </div>

          {/* Same-day-only department (grocery) and no store near the buyer */}
          {notDeliverable && (
            <div role="alert" className="flex items-start gap-2.5 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2.5">
              <MapPinOff className="h-4 w-4 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
              <p className="text-xs text-red-800">
                <span className="block font-semibold">Not deliverable{locationText ? ` to ${locationText}` : ' here'}</span>
                This is sold for same-day delivery by nearby stores only, and none of them reach this address. Try another delivery location.
              </p>
            </div>
          )}

          {/* Delivery: same-day or standard for the buyer's saved location */}
          {!notDeliverable && <div className="flex items-start gap-2.5">
            <FiTruck size={14} className="text-brand mt-0.5 shrink-0" />
            <div>
              <p className="text-[13px] font-semibold text-gray-900">{DELIVERY_TYPE[deliveryType]?.label || 'Delivery'}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-gray-600">
                {DELIVERY_TYPE[deliveryType]?.help || (sameDayOnly
                  ? 'Delivered the same day by stores near you. Set your delivery location to check.'
                  : 'Set your delivery location (top of the page, or the menu on a phone) to check same-day delivery.')}
              </p>
            </div>
          </div>}

          {/* Returns: the live policy */}
          <div className="flex items-start gap-2.5">
            <FiRotateCcw size={14} className="text-brand mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-[13px] font-semibold text-gray-900">
                {!policy ? 'Returns' : sameDayOnly
                  ? `Returnable within ${policy.same_day_only_return_hours} hours`
                  : `${policy.return_window_days}-day returns`}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-gray-600">
                {sameDayOnly ? 'Only if it arrives damaged, wrong, missing or expired. ' : 'Return it from Your orders after delivery. '}
                <Link href="/policies/returns" className="text-brand hover:underline">Return policy</Link>
              </p>
            </div>
          </div>
          {/* Seller */}
          <div className="flex items-start gap-2.5">
            <FiMapPin size={14} className="text-brand mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-gray-600">Sold by</p>
              <p className="text-[13px] font-semibold text-gray-900">
                {productData.seller?.businessName || productData.seller?.name || 'Marketplace Seller'}
              </p>
              {productData.seller?.businessAddress && (
                <p className="mt-0.5 text-xs leading-relaxed text-gray-600">{productData.seller.businessAddress}</p>
              )}
            </div>
          </div>
        </div>

        {/* Quantity + CTA */}
        <div className="px-5 py-4 flex flex-col gap-3">

          {/* Qty picker */}
          <div className="flex items-center gap-3">
            <span className="w-16 shrink-0 text-[13px] text-gray-700">Quantity</span>
            <div className="flex items-center overflow-hidden rounded-[10px] border border-gray-300">
              <button
                type="button"
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="w-11 h-11 flex items-center justify-center text-lg text-gray-800 hover:bg-gray-100 disabled:opacity-40"
              >
                −
              </button>
              <span className="min-w-[32px] px-3 text-center text-sm font-semibold tabular-nums text-gray-900" aria-live="polite" aria-label={`Quantity ${quantity}`}>{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(q => Math.min(maxQty, q + 1))}
                disabled={quantity >= maxQty}
                aria-label="Increase quantity"
                className="w-11 h-11 flex items-center justify-center text-lg text-gray-800 hover:bg-gray-100 disabled:opacity-40"
              >
                +
              </button>
            </div>
          </div>

          {/* Buy Now */}
          <LoadingButton
            onClick={onBuyNow}
            disabled={!productData.inStock || notDeliverable}
            loadingText="Please wait…"
            className="btn w-full py-3 text-sm"
          >
            Buy now
          </LoadingButton>

          {/* Add to Cart */}
          <LoadingButton
            onClick={onAddToCart}
            disabled={!productData.inStock || notDeliverable}
            quiet
            className="btn-plain w-full py-3 text-sm"
          >
            <FiShoppingCart size={15} aria-hidden="true" />
            Add to cart
          </LoadingButton>
        </div>

        {/* Wishlist + Share */}
        <div className="flex items-center gap-6 border-t border-gray-200 px-5 py-1.5">
          <button
            type="button"
            onClick={onToggleWishlist}
            aria-pressed={isWishlisted}
            className={`inline-flex min-h-10 items-center gap-2 text-[13px] font-medium ${isWishlisted ? 'text-red-600' : 'text-gray-700 hover:text-brand'}`}
          >
            <FiHeart size={15} className={isWishlisted ? 'fill-current' : ''} />
            {isWishlisted ? 'In your wishlist' : 'Add to wishlist'}
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex min-h-10 items-center gap-2 text-[13px] font-medium text-gray-700 hover:text-brand"
          >
            <FiShare2 size={14} aria-hidden="true" />
            Share
          </button>
        </div>
      </div>

      {/* Security note */}
      <p className="flex items-center justify-center gap-1.5 text-xs text-gray-600">
        <Lock className="h-3 w-3" aria-hidden="true" /> Secure checkout
      </p>
    </div>
  );
};

export default ProductCartSection;
