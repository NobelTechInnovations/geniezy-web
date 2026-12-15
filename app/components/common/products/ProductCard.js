"use client"

import { useState } from 'react';
import Link from 'next/link';
import { Zap, Truck, Store } from 'lucide-react';
import { formatRupees } from '@/app/shared/utils/priceFormat';
import S3Image from '@/app/shared/utils/S3Image';
import { getProductRoute } from '@/app/shared/utils/getProductRoute';
import { swatchColor } from '@/app/shared/utils/colorSwatch';
import { cartService } from '@/app/services/cart/cartService';
import { useToast } from '@/app/components/ui/Toast';
import LoadingButton from '@/app/components/ui/LoadingButton';
import Stars from '@/app/components/ui/Stars';
import { eventApi } from '@/app/redux/services/apiService';
import { useAdClick } from '@/app/hooks/useAdClick';
import { getAnonymousId } from '@/app/services/browsingHistory/anonymousId';

const SWATCHES = 5;
const LOW_STOCK = 5;
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const day = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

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

/** "Free delivery today", "₹45 delivery by Fri, 19 Dec": fee and day only when they are known. */
function Delivery({ type, quote }) {
  if (!type) return null;
  const sameDay = type === 'same_day';
  const fee = toNum(quote?.fee);
  const what = fee == null ? (sameDay ? 'Delivery' : 'Standard delivery') : fee > 0 ? `${formatRupees(fee)} delivery` : 'Free delivery';
  const when = sameDay ? 'today' : quote?.by ? `by ${day.format(new Date(quote.by))}` : '';
  const Icon = sameDay ? Zap : Truck;
  return (
    <p className={`mt-1 flex items-center gap-1 text-[12.5px] leading-5 ${sameDay ? 'text-brand' : 'text-gray-600'}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{what}{when && <> <span className="font-semibold">{when}</span></>}</span>
    </p>
  );
}

/** Colour dots; picking one shows that colour's photo, price and page. */
function Colors({ colors, total, current, onPick, onPreview }) {
  return (
    <div className="relative z-10 mb-1.5 flex w-fit items-center gap-1" onMouseLeave={() => onPreview(null)}>
      {colors.slice(0, SWATCHES).map((c) => {
        const fill = swatchColor(c.value);
        const on = c === current;
        return (
          <button
            key={c.value}
            type="button"
            title={c.value}
            aria-label={`Show in ${c.value}`}
            aria-pressed={on}
            onClick={() => onPick(c)}
            onMouseEnter={() => onPreview(c)}
            className={`flex h-[22px] w-[22px] items-center justify-center rounded-full border ${on ? 'border-brand' : 'border-transparent hover:border-gray-400'}`}
          >
            <span className="h-4 w-4 overflow-hidden rounded-full border border-black/15 bg-white" style={fill ? { background: fill } : undefined}>
              {!fill && c.image && <S3Image src={c.image} alt="" className="h-full w-full" objectFit="cover" />}
            </span>
          </button>
        );
      })}
      {total > SWATCHES && <span className="pl-0.5 text-[12px] text-gray-600">+{total - SWATCHES}</span>}
    </div>
  );
}

/**
 * One product tile, the same everywhere. The photo is always shown whole on
 * a light tile (white photo backgrounds melt into it), then what the shop
 * really knows about the product, each line only when there is something to
 * say: colours, brand, title, rating, sold last month, price with M.R.P.,
 * delivery with its fee, shops nearby, low stock.
 *   framed  bordered card (grids); without it, for rows inside a section
 */
const ProductCard = ({ product, onCardClick, framed = true }) => {
  const { _id, product_id, images = [], type = 'simple', title, delivery_type } = product;
  const showToast = useToast();
  const [picked, setPicked] = useState(null);
  const [preview, setPreview] = useState(null);

  const colors = product.colors || [];
  const own = colors.find((c) => c.sku === product.sku) || null;
  const color = picked || own;
  const shown = preview || color;
  const other = picked && picked !== own; // another colour than the one the card came with
  const sku = other ? picked.sku : product.sku;

  const base = cardPrice(product);
  const value = other && toNum(picked.price) != null ? toNum(picked.price) : base.value;
  const sameDeal = value === base.value;
  const mrp = sameDeal ? base.mrp : null;
  const discount = sameDeal ? base.discount : 0;
  const ranges = !other && toNum(product.price_max) != null ? toNum(product.price_max) > value : false;
  const inStock = other ? picked.in_stock !== false : product.in_stock !== false;
  const options = Number(product.variant_count) > 1 ? Number(product.variant_count) : 0;
  const left = !options && inStock && product.stock > 0 && product.stock <= LOW_STOCK ? product.stock : 0;
  const href = getProductRoute({ product_id, title, _id, sku, type });
  const image = shown?.image || images[0]?.thumbnail_image || null;

  // Sponsored listing (paid placement): labelled, and an open is reported once.
  const reportAdClick = useAdClick(product);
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

  const button = 'relative z-10 h-9 w-full text-[13px]';

  return (
    <article className={`group/card relative flex h-full flex-col bg-white ${framed ? 'overflow-hidden rounded-xl border border-gray-200 transition-shadow duration-200 hover:border-gray-300 hover:shadow-md' : ''}`}>
      <div className={`relative aspect-square w-full overflow-hidden bg-tile ${framed ? '' : 'rounded-xl'}`}>
        <S3Image src={image} alt="" className="h-full w-full p-2.5" objectFit="contain" imgClassName="mix-blend-multiply" />
        {product.bestseller && (
          <span className="absolute left-2 top-2 rounded-md bg-lime px-1.5 py-0.5 text-[11px] font-semibold text-gray-900">Bestseller</span>
        )}
        {!inStock && (
          <span className="absolute inset-x-0 bottom-0 bg-white/90 py-1 text-center text-[12px] font-medium text-gray-700">Out of stock</span>
        )}
      </div>

      <div className={`flex flex-1 flex-col pt-2.5 ${framed ? 'px-2.5 pb-2.5 sm:px-3 sm:pb-3' : ''}`}>
        {colors.length > 1 && (
          <Colors colors={colors} total={Math.max(product.color_count || 0, colors.length)} current={color} onPick={setPicked} onPreview={setPreview} />
        )}

        {product.sponsored && <p className="text-[11px] leading-4 text-gray-500">Sponsored</p>}
        {product.brand && <p className="truncate text-[13px] font-semibold leading-5 text-gray-900">{product.brand}</p>}

        {/* Stretched link: the whole card opens the product; dots and button stay their own controls */}
        <h3 className="line-clamp-2 text-[13.5px] leading-5 text-gray-800">
          <Link
            href={href}
            onClick={opened}
            className="after:absolute after:inset-0 after:content-[''] group-hover/card:text-brand focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-brand"
          >
            {title}
          </Link>
        </h3>

        {product.rating && (
          <p className="mt-1 flex items-center gap-1 text-[12.5px] leading-5 text-gray-600" aria-label={`Rated ${product.rating.average} out of 5 by ${product.rating.count} buyers`}>
            <span className="font-semibold text-gray-900" aria-hidden="true">{Number(product.rating.average).toFixed(1)}</span>
            <Stars value={product.rating.average} className="text-[13px]" />
            <span aria-hidden="true">({compact.format(product.rating.count)})</span>
          </p>
        )}
        {product.bought_month > 0 && (
          <p className="text-[12px] leading-5 text-gray-600">{compact.format(product.bought_month)}+ bought in past month</p>
        )}

        {value != null ? (
          <div className="mt-1">
            <p className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-[18px] font-semibold leading-7 tracking-tight text-gray-900">
                {ranges && <span className="mr-1 text-[12px] font-normal tracking-normal text-gray-600">From</span>}
                {formatRupees(value)}
              </span>
              {discount > 0 && <span className="text-[12px] font-semibold text-brand">{discount}% off</span>}
            </p>
            {mrp && <p className="text-[12px] leading-4 text-gray-600">M.R.P. <s>{formatRupees(mrp)}</s></p>}
          </div>
        ) : (
          <p className="mt-1 text-[12px] leading-7 text-gray-600">Price not available</p>
        )}

        <Delivery type={delivery_type} quote={product.delivery} />
        {product.shops_near > 1 && (
          <p className="flex items-center gap-1 text-[12.5px] leading-5 text-gray-600">
            <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{product.shops_near} shops near you
          </p>
        )}
        {left > 0 && <p className="text-[12px] font-medium leading-5 text-amber-700">Only {left} left</p>}

        <div className="mt-auto pt-2.5">
          {!inStock || value == null ? (
            <button type="button" disabled className={`btn ${button}`}>{inStock ? 'Unavailable' : 'Out of stock'}</button>
          ) : options > 0 ? (
            <Link href={href} onClick={opened} className={`btn-plain ${button}`}>See {options} options</Link>
          ) : (
            <LoadingButton className={`btn ${button}`} loadingText="Adding…" onClick={handleAddToCart} aria-label={`Add ${title} to cart`}>
              Add to cart
            </LoadingButton>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
