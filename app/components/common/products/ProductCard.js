"use client"

import { useRef } from 'react';
import Link from 'next/link';
import { Zap, Truck } from 'lucide-react';
import { formatRupees } from '@/app/shared/utils/priceFormat';
import S3Image from '@/app/shared/utils/S3Image';
import { getProductRoute } from '@/app/shared/utils/getProductRoute';
import { cartService } from '@/app/services/cart/cartService';
import { useToast } from '@/app/components/ui/Toast';
import LoadingButton from '@/app/components/ui/LoadingButton';
import { eventApi, adApi } from '@/app/redux/services/apiService';
import { getAnonymousId } from '@/app/services/browsingHistory/anonymousId';

/** Decimal128 ({ $numberDecimal }), number or numeric string → number, else null. */
function toNum(val) {
  if (val == null) return null;
  if (typeof val === 'object' && val.$numberDecimal != null) return parseFloat(val.$numberDecimal);
  const n = parseFloat(val);
  return Number.isFinite(n) ? n : null;
}

/**
 * { value, mrp, discount } for a product. Listing cards carry
 * price_value / mrp_value / discount_pct; older payloads (cart, wishlist)
 * carry a ProductPrice doc or a bare Decimal128 in `price`.
 */
export function cardPrice(product) {
  const value = toNum(product?.price_value);
  if (value != null) {
    const mrp = toNum(product.mrp_value);
    const pct = Number(product.discount_pct);
    const discount = pct > 0 ? Math.round(pct) : (mrp && mrp > value ? Math.round(((mrp - value) / mrp) * 100) : 0);
    return { value, mrp: mrp && mrp > value ? mrp : null, discount };
  }
  const price = product?.price;
  if (price && typeof price === 'object' && price.selling_price != null) {
    const sp = toNum(price.selling_price);
    const mrp = toNum(price.mrp);
    if (sp != null) {
      return { value: sp, mrp: mrp && mrp > sp ? mrp : null, discount: mrp && mrp > sp ? Math.round(((mrp - sp) / mrp) * 100) : 0 };
    }
  }
  return { value: toNum(price), mrp: null, discount: 0 };
}

/**
 * One product tile, the same size everywhere (grids and rows), in the
 * classic marketplace style: no card border or shadow, the photo fills a
 * light grey square (white photo backgrounds and cut-out PNGs look the same),
 * then brand, a two-line title, price, delivery and the button, each line at
 * a fixed height so cards in a row line up.
 */
const ProductCard = ({ product, onCardClick }) => {
  const { _id, product_id, sku, images = [], type = 'simple', title, delivery_type } = product;
  const showToast = useToast();
  const { value, mrp, discount } = cardPrice(product);
  const inStock = product.in_stock !== false;
  const options = Number(product.variant_count) > 1 ? Number(product.variant_count) : 0;
  const href = getProductRoute({ product_id, title, _id, sku, type });
  const image = images[0]?.thumbnail_image || null;

  // Sponsored listing (paid placement): labelled, and an open is reported once per card.
  const ad = product.sponsored ? product.ad : null;
  const adClickSent = useRef(false);
  const reportAdClick = () => {
    if (!ad?.token || adClickSent.current) return;
    adClickSent.current = true;
    adApi.click(ad.token, getAnonymousId());
  };
  const opened = () => { reportAdClick(); onCardClick?.(product); };

  const handleAddToCart = async () => {
    reportAdClick();
    const response = await cartService.addToCart({
      gspin: product_id,
      pid: _id,
      p_sku: sku,
      type,
      quantity: 1,
      title,
      price: product.price,
      images,
      brand: product.brand,
    });
    if (response?.success) {
      showToast(`"${title}" added to cart`);
      eventApi.track({
        eventType: 'add_to_cart',
        productId: product_id,
        categoryId: product.category_id?._id,
        price: value,
        quantity: 1,
        value,
        anonId: getAnonymousId(),
      }).catch(() => {});
    } else {
      showToast(response?.message || 'Could not add to cart', 'error');
    }
  };

  const buttonBase = 'relative z-10 mt-2 h-9 w-full rounded-md text-[13px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

  return (
    <article className="relative flex h-full flex-col bg-white">
      {/* Photo: fills the square on light grey */}
      <div className="relative aspect-square w-full overflow-hidden bg-gray-100">
        <S3Image src={image} alt="" className="h-full w-full" objectFit="cover" imgClassName="mix-blend-multiply" />
        {product.bestseller && (
          <span className="absolute left-0 top-2 bg-orange-700 px-1.5 py-0.5 text-[11px] font-semibold text-white">Bestseller</span>
        )}
        {!inStock && (
          <span className="absolute inset-x-0 bottom-0 bg-white/90 py-1 text-center text-[12px] font-medium text-gray-700">Out of stock</span>
        )}
      </div>

      <div className="flex flex-1 flex-col pt-2">
        <p className="h-4 truncate text-[12px] leading-4 text-gray-500">
          {ad ? <span className="font-medium text-gray-600">Sponsored</span> : null}
          {ad && product.brand ? ' · ' : null}
          {product.brand || (ad ? null : ' ')}
        </p>

        {/* Stretched link: the whole card opens the product, the button stays its own control */}
        <h3 className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-[14px] leading-5 text-gray-900">
          <Link
            href={href}
            onClick={opened}
            className="after:absolute after:inset-0 after:content-[''] hover:text-brand hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-brand"
          >
            {title}
          </Link>
        </h3>

        <div className="mt-1 flex h-7 items-baseline gap-1.5 overflow-hidden whitespace-nowrap">
          {value != null ? (
            <>
              {options > 0 && <span className="text-[12px] text-gray-500">From</span>}
              <span className="text-[18px] font-semibold leading-7 text-gray-900">{formatRupees(value)}</span>
              {mrp && <span className="text-[12px] text-gray-500 line-through">{formatRupees(mrp)}</span>}
              {discount > 0 && <span className="text-[12px] font-semibold text-green-700">{discount}% off</span>}
            </>
          ) : (
            <span className="text-xs text-gray-500">Price not available</span>
          )}
        </div>

        <p className="flex h-5 items-center gap-1 truncate text-[12px]">
          {delivery_type === 'same_day' && (
            <><Zap className="h-3.5 w-3.5 shrink-0 text-green-700" aria-hidden="true" /><span className="font-medium text-green-700">Delivery today</span></>
          )}
          {delivery_type === 'standard' && (
            <><Truck className="h-3.5 w-3.5 shrink-0 text-gray-500" aria-hidden="true" /><span className="text-gray-600">Standard delivery</span></>
          )}
          {!delivery_type && options > 0 && <span className="text-gray-500">{options} options</span>}
        </p>

        <div className="mt-auto">
          {!inStock || value == null ? (
            <button type="button" disabled className={`${buttonBase} cursor-not-allowed bg-gray-100 text-gray-500`}>
              {inStock ? 'Unavailable' : 'Out of stock'}
            </button>
          ) : options > 0 ? (
            <Link href={href} onClick={opened} className={`${buttonBase} flex items-center justify-center border border-gray-300 bg-white text-gray-900 hover:bg-gray-50`}>
              See {options} options
            </Link>
          ) : (
            <LoadingButton
              className={`${buttonBase} bg-brand text-white hover:bg-brand-dark`}
              loadingText="Adding…"
              onClick={handleAddToCart}
              aria-label={`Add ${title} to cart`}
            >
              Add to cart
            </LoadingButton>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
