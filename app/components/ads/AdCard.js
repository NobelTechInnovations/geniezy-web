'use client';

import Link from 'next/link';
import S3Image from '@/app/shared/utils/S3Image';
import Stars from '@/app/components/ui/Stars';
import { cardPrice } from '@/app/components/common/products/ProductCard';
import { useAdClick } from '@/app/hooks/useAdClick';
import { formatRupees } from '@/app/shared/utils/priceFormat';
import { getProductRoute } from '@/app/shared/utils/getProductRoute';

const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const hrefOf = (p) => getProductRoute({ product_id: p.product_id, title: p.title, _id: p._id, sku: p.sku, type: p.type });

function Rating({ rating, className = '' }) {
  if (!rating) return null;
  return (
    <span className={`flex items-center gap-1 text-[12px] text-gray-600 ${className}`} aria-label={`Rated ${rating.average} out of 5 by ${rating.count} buyers`}>
      <span className="font-semibold text-gray-900" aria-hidden="true">{Number(rating.average).toFixed(1)}</span>
      <Stars value={rating.average} className="text-[12px]" />
      <span aria-hidden="true">({compact.format(rating.count)})</span>
    </span>
  );
}

/** One sponsored product, photo beside the text; the whole card opens it. small: side menu and filter column. */
export function AdCard({ product, small = false }) {
  const report = useAdClick(product);
  const { value, mrp, discount } = cardPrice(product);
  return (
    <Link href={hrefOf(product)} onClick={report} className={`group flex h-full min-w-0 gap-3 rounded-xl border border-gray-200 bg-white hover:border-gray-300 hover:shadow-md ${small ? 'p-2' : 'p-2.5'}`}>
      <span className={`block shrink-0 overflow-hidden rounded-lg bg-tile ${small ? 'h-[68px] w-[68px]' : 'h-24 w-24 xl:h-[104px] xl:w-[104px]'}`}>
        <S3Image src={product.images?.[0]?.thumbnail_image} alt="" className="h-full w-full p-1.5" objectFit="contain" imgClassName="mix-blend-multiply" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center">
        {!small && product.brand && <span className="truncate text-[12.5px] font-semibold leading-5 text-gray-900">{product.brand}</span>}
        <span className={`line-clamp-2 text-gray-800 group-hover:text-brand ${small ? 'text-[12.5px] leading-[17px]' : 'text-[13px] leading-[18px]'}`}>{product.title}</span>
        {!small && <Rating rating={product.rating} className="mt-0.5" />}
        {value != null && (
          <span className="mt-0.5 flex items-baseline gap-1.5 truncate">
            <span className={`font-semibold text-gray-900 ${small ? 'text-[14px]' : 'text-[16px]'}`}>{formatRupees(value)}</span>
            {!small && mrp && <s className="text-[12px] text-gray-600">{formatRupees(mrp)}</s>}
            {discount > 0 && <span className="text-[12px] font-semibold text-brand">{discount}% off</span>}
          </span>
        )}
      </span>
    </Link>
  );
}

/** One sponsored product across the full width, with what buyers say about it and a Shop now button. */
export function AdSpotlight({ product }) {
  const report = useAdClick(product);
  const { value, mrp, discount } = cardPrice(product);
  return (
    <Link href={hrefOf(product)} onClick={report} className="card group flex flex-wrap items-center gap-x-5 gap-y-3 p-3.5 hover:border-gray-300 hover:shadow-md sm:flex-nowrap sm:p-5">
      <span className="block h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-tile sm:h-36 sm:w-36">
        <S3Image src={product.images?.[0]?.thumbnail_image} alt="" className="h-full w-full p-2" objectFit="contain" imgClassName="mix-blend-multiply" />
      </span>
      <span className="min-w-0 flex-1 basis-40">
        <span className="block text-[12px] text-gray-500">Sponsored</span>
        {product.brand && <span className="mt-0.5 block truncate text-sm font-semibold text-gray-900">{product.brand}</span>}
        <span className="line-clamp-2 text-[15px] leading-snug text-gray-900 group-hover:text-brand sm:text-lg">{product.title}</span>
        <Rating rating={product.rating} className="mt-1.5" />
        {product.bought_month > 0 && <span className="mt-0.5 block text-[12.5px] text-gray-600">{compact.format(product.bought_month)}+ bought in past month</span>}
      </span>
      <span className="flex w-full shrink-0 items-center justify-between gap-4 sm:w-auto sm:flex-col sm:items-end sm:gap-3">
        {value != null && (
          <span className="sm:text-right">
            <span className="text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl">{formatRupees(value)}</span>
            {(mrp || discount > 0) && (
              <span className="ml-2 text-[12.5px] text-gray-600 sm:ml-0 sm:block">
                {mrp && <>M.R.P. <s>{formatRupees(mrp)}</s></>} {discount > 0 && <span className="font-semibold text-brand">{discount}% off</span>}
              </span>
            )}
          </span>
        )}
        <span className="btn h-10 px-5 text-sm group-hover:bg-brand-dark">Shop now</span>
      </span>
    </Link>
  );
}

/** One line for the department row of the header. */
export function AdChip({ product }) {
  const report = useAdClick(product);
  const { value } = cardPrice(product);
  return (
    <Link href={hrefOf(product)} onClick={report} title={product.title} className="group flex h-9 w-64 items-center gap-2 rounded-lg border border-gray-200 bg-white pl-1 pr-2.5 hover:border-gray-300 hover:bg-gray-50">
      <span className="block h-7 w-7 shrink-0 overflow-hidden rounded-md bg-tile">
        <S3Image src={product.images?.[0]?.thumbnail_image} alt="" className="h-full w-full p-0.5" objectFit="contain" imgClassName="mix-blend-multiply" />
      </span>
      <span className="min-w-0 flex-1 leading-none">
        <span className="block text-[10px] leading-3 text-gray-500">Sponsored</span>
        <span className="block truncate text-[12.5px] leading-4 text-gray-900 group-hover:text-brand">{product.title}</span>
      </span>
      {value != null && <span className="shrink-0 text-[12.5px] font-semibold text-gray-900">{formatRupees(value)}</span>}
    </Link>
  );
}
