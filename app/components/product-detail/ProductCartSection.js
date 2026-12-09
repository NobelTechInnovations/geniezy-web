'use client';

import Link from 'next/link';
import { FiHeart, FiShare2, FiShoppingCart, FiTruck, FiMapPin, FiCheckCircle, FiRotateCcw } from 'react-icons/fi';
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
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">

        {/* Price */}
        <div className="px-5 py-4 border-b border-gray-100">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-2xl font-extrabold text-gray-900">
              {formatIndianPrice(productData.price)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-sm text-gray-400 line-through">
                  {formatIndianPrice(productData.originalPrice)}
                </span>
                {productData.discount && (
                  <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-lg">
                    {productData.discount} off
                  </span>
                )}
              </>
            )}
          </div>
          <p className="text-[11px] text-gray-400 mt-0.5">Inclusive of all taxes</p>
        </div>

        {/* Info rows */}
        <div className="px-5 py-3 flex flex-col gap-3 border-b border-gray-100">

          {/* Stock */}
          <div className="flex items-center gap-2">
            <FiCheckCircle size={14} className={productData.inStock ? 'text-green-500' : 'text-red-400'} />
            <span className={`text-xs font-semibold ${productData.inStock ? 'text-green-600' : 'text-red-500'}`}>
              {productData.inStock ? (productData.stock > 0 && productData.stock <= 5 ? `Only ${productData.stock} left` : 'In stock') : 'Out of stock'}
            </span>
          </div>

          {/* Same-day-only department (grocery) and no store near the buyer */}
          {notDeliverable && (
            <div role="alert" className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-3 py-2.5">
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
              <p className="text-xs font-semibold text-gray-800">{DELIVERY_TYPE[deliveryType]?.label || 'Delivery'}</p>
              <p className="text-xs text-gray-500 mt-0.5">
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
              <p className="text-xs font-semibold text-gray-800">
                {!policy ? 'Returns' : sameDayOnly
                  ? `Returnable within ${policy.same_day_only_return_hours} hours`
                  : `${policy.return_window_days}-day returns`}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                {sameDayOnly ? 'Only if it arrives damaged, wrong, missing or expired. ' : 'Return it from My Orders after delivery. '}
                <Link href="/policies/returns" className="text-brand hover:underline">Return policy</Link>
              </p>
            </div>
          </div>
          {/* Seller */}
          <div className="flex items-start gap-2.5">
            <FiMapPin size={14} className="text-brand mt-0.5 shrink-0" />
            <div>
              <p className="text-[11px] text-gray-500">Sold by</p>
              <p className="text-xs font-semibold text-gray-800">
                {productData.seller?.businessName || productData.seller?.name || 'Marketplace Seller'}
              </p>
              {productData.seller?.businessAddress && (
                <p className="text-[11px] text-gray-400 mt-0.5">{productData.seller.businessAddress}</p>
              )}
              <p className="text-[11px] text-gray-400 mt-0.5">Cash on Delivery available</p>
            </div>
          </div>
        </div>

        {/* Quantity + CTA */}
        <div className="px-5 py-4 flex flex-col gap-3">

          {/* Qty picker */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-gray-600 w-14 shrink-0">Quantity</span>
            <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="w-11 h-11 flex items-center justify-center text-gray-600 hover:bg-gray-100 text-base font-bold transition-colors disabled:opacity-40"
              >
                −
              </button>
              <span className="px-3 text-sm font-bold text-gray-900 min-w-[32px] text-center" aria-live="polite" aria-label={`Quantity ${quantity}`}>{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(q => Math.min(maxQty, q + 1))}
                disabled={quantity >= maxQty}
                aria-label="Increase quantity"
                className="w-11 h-11 flex items-center justify-center text-gray-600 hover:bg-gray-100 text-base font-bold transition-colors disabled:opacity-40"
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
            className="w-full bg-brand hover:bg-brand-dark disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-xl text-sm font-bold transition-colors"
          >
            Buy Now
          </LoadingButton>

          {/* Add to Cart */}
          <LoadingButton
            onClick={onAddToCart}
            disabled={!productData.inStock || notDeliverable}
            loadingText="Adding…"
            className="w-full bg-white border-2 border-brand hover:bg-brand/5 disabled:opacity-50 disabled:cursor-not-allowed text-brand py-3 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2"
          >
            <FiShoppingCart size={15} />
            Add to Cart
          </LoadingButton>
        </div>

        {/* Wishlist + Share */}
        <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex items-center gap-5">
          <LoadingButton
            onClick={onToggleWishlist}
            className={`flex items-center gap-1.5 text-xs font-semibold transition-colors
              ${isWishlisted ? 'text-red-500' : 'text-gray-500 hover:text-red-500'}`}
          >
            <FiHeart size={15} className={isWishlisted ? 'fill-current' : ''} />
            {isWishlisted ? 'Wishlisted' : 'Wishlist'}
          </LoadingButton>
          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-brand transition-colors"
          >
            <FiShare2 size={14} />
            Share
          </button>
        </div>
      </div>

      {/* Security note */}
      <p className="flex items-center justify-center gap-1.5 text-[11px] text-gray-500">
        <Lock className="h-3 w-3" aria-hidden="true" /> Secure checkout · Cash on delivery available
      </p>
    </div>
  );
};

export default ProductCartSection;
