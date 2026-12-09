'use client';

import Link from 'next/link';
import { ChevronRight, Zap } from 'lucide-react';
import S3Image from '@/app/shared/utils/S3Image';
import { formatRupees } from '@/app/shared/utils/priceFormat';
import { getCategoryRoute } from '@/app/shared/utils/getCategoryRoute';
import { getProductRoute } from '@/app/shared/utils/getProductRoute';
import { cardPrice } from '@/app/components/common/products/ProductCard';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
// Photos fill a light grey square: white backgrounds and cut-outs look the same.
const PHOTO = 'relative aspect-square overflow-hidden bg-gray-100';
const ZOOM = 'h-full w-full';

const tileHref = (tile) => tile.href || (tile.category ? getCategoryRoute(tile.category) : '/');
const productHref = (p) => getProductRoute({ product_id: p.product_id, title: p.title, _id: p._id, sku: p.sku, type: p.type });

/** Category / price-band tile: photo, name, "From ₹X". */
function Tile({ tile }) {
  return (
    <Link href={tileHref(tile)} className={`group block min-w-0 rounded-lg ${FOCUS}`}>
      <div className={PHOTO}>
        <S3Image src={tile.image} alt="" className={ZOOM} objectFit="cover" imgClassName="mix-blend-multiply" />
      </div>
      <p className="mt-1.5 truncate text-[12.5px] font-medium leading-5 text-gray-900 group-hover:text-brand">{tile.label}</p>
      {tile.sublabel && <p className="truncate text-[11.5px] leading-4 text-gray-500">{tile.sublabel}</p>}
    </Link>
  );
}

/** Product tile: photo, name, price (deals add the MRP and the saving). */
function ProductTile({ product, deal, onOpen }) {
  const { value, mrp, discount } = cardPrice(product);
  return (
    <Link href={productHref(product)} onClick={() => onOpen?.(product)} className={`group block min-w-0 rounded-lg ${FOCUS}`}>
      <div className={PHOTO}>
        <S3Image src={product.images?.[0]?.thumbnail_image} alt="" className={ZOOM} objectFit="cover" imgClassName="mix-blend-multiply" />
        {deal && discount > 0 && (
          <span className="absolute left-0 top-1.5 bg-red-700 px-1.5 py-0.5 text-[11px] font-semibold leading-4 text-white">{discount}% off</span>
        )}
      </div>
      <p className="mt-1.5 truncate text-[12.5px] leading-5 text-gray-800 group-hover:text-brand">{product.title}</p>
      {value != null && (
        <p className="flex items-baseline gap-1.5 truncate leading-5">
          <span className="text-[13px] font-semibold text-gray-900">{formatRupees(value)}</span>
          {deal && mrp && <span className="text-[11px] text-gray-500 line-through">{formatRupees(mrp)}</span>}
        </p>
      )}
    </Link>
  );
}

/** One card of four tiles (Amazon-style "4-box"): title, 2×2 tiles, a link out. */
export function GridCard({ card, onProductOpen }) {
  const href = card.link?.href || (card.category ? getCategoryRoute(card.category) : null);
  return (
    <section
      aria-label={card.title}
      className="flex h-full flex-col bg-white p-3.5 sm:p-4"
    >
      {/* two lines reserved side by side, so the tiles of a row line up */}
      <div className="mb-3 flex items-start justify-between gap-2 sm:min-h-[2.75rem]">
        <h2 className="line-clamp-2 text-[16px] font-bold leading-snug text-gray-900 sm:text-[17px]">{card.title}</h2>
        {card.badge && (
          <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-brand/[0.08] px-2 py-0.5 text-[11px] font-semibold text-brand">
            {card.same_day_only && <Zap className="h-3 w-3" aria-hidden="true" />}
            {card.badge}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-3">
        {card.type === 'tiles'
          ? card.tiles.map((tile) => <Tile key={tile.label} tile={tile} />)
          : card.products.map((p, i) => (
            <ProductTile key={`${p._id}-${p.sku || ''}`} product={p} deal={card.type === 'deals'} onOpen={(product) => onProductOpen?.(card, product, i + 1)} />
          ))}
      </div>

      {href && card.link?.label && (
        <Link href={href} className={`mt-auto inline-flex items-center gap-0.5 self-start rounded pt-3 text-[13px] font-semibold text-brand hover:text-brand-dark hover:underline ${FOCUS}`}>
          {card.link.label} <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}

function CardSkeleton() {
  return (
    <div className="h-full bg-white p-4" aria-hidden="true">
      <div className="mb-4 h-5 w-2/3 animate-pulse rounded bg-gray-100" />
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i}>
            <div className="aspect-square animate-pulse bg-gray-100" />
            <div className="mt-2 h-3 w-3/4 animate-pulse rounded bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * A row of up to four cards: a swipeable strip on phones, two columns on
 * tablets, four on desktop.
 */
export function GridRow({ cards = [], loading = false, onProductOpen, className = '' }) {
  const items = loading ? Array.from({ length: 4 }, (_, i) => ({ key: `skeleton-${i}` })) : cards;
  if (!items.length) return null;
  return (
    <div
      className={`-mx-3 flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {items.map((card) => (
        <div key={card.key} className="w-[80%] max-w-[330px] shrink-0 snap-start sm:w-auto sm:max-w-none">
          {loading ? <CardSkeleton /> : <GridCard card={card} onProductOpen={onProductOpen} />}
        </div>
      ))}
    </div>
  );
}
