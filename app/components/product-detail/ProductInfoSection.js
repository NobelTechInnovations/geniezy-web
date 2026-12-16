'use client';

import Link from 'next/link';
import { Check, Tag } from 'lucide-react';
import { BsArrowCounterclockwise, BsTruck, BsLightningCharge, BsCashCoin, BsShieldLock } from 'react-icons/bs';
import { reviewApi } from '@/app/redux/services/apiService';
import Stars from '@/app/components/ui/Stars';
import useOrderPolicy, { returnLabel } from '@/app/hooks/useOrderPolicy';
import { formatRupees } from '../../shared/utils/priceFormat';
import { useEffect, useState } from 'react';
import OptionPicker from './OptionPicker';
import { OrderService } from '@/app/services/cart/orderPlaceService';

let methodsOnce = null; // payment options: one request per page load

/**
 * What this product really comes with, as offer boxes: the saving on the
 * MRP, the ways to pay that are switched on, the return window and the
 * delivery. Nothing here is a promise the shop doesn't keep.
 */
function offersFor(productData, { methods, policy }) {
  const price = parseFloat(productData.price);
  const mrp = parseFloat(productData.originalPrice);
  const out = [];
  if (mrp > price && price > 0) {
    const pct = Math.round(((mrp - price) / mrp) * 100);
    out.push({ title: `Save ${formatRupees(mrp - price)}`, text: `${pct}% off the M.R.P. of ${formatRupees(mrp)}.` });
  }
  if (productData.deliveryType === 'same_day') out.push({ title: 'Delivery today', text: 'From a store near you, when you order in time.' });
  else if (productData.deliveryType === 'standard') out.push({ title: 'Delivered to your door', text: 'Standard delivery. Follow it in Your orders.' });
  if (methods?.cod) out.push({ title: 'Pay on delivery', text: 'Pay in cash when your order arrives.' });
  if (methods?.payu) out.push({ title: 'Pay online', text: 'UPI, cards and net banking on a secure payment page.' });
  const returns = returnLabel(policy, productData.sameDayOnly);
  if (returns) out.push({ title: 'Easy returns', text: `${returns}.`, href: '/policies/returns', link: 'See the policy' });
  return out;
}

/** The services this product really has, as a row of icons (returns, delivery, ways to pay). */
function servicesFor(productData, { methods, policy }) {
  const out = [];
  if (policy) {
    out.push({ Icon: BsArrowCounterclockwise, label: productData.sameDayOnly ? 'Return if damaged' : `${policy.return_window_days}-day returns`, href: '/policies/returns' });
  }
  if (productData.deliveryType === 'same_day') out.push({ Icon: BsLightningCharge, label: 'Delivery today' });
  else out.push({ Icon: BsTruck, label: 'Oykloom delivery', href: '/policies/shipping' });
  if (methods?.cod) out.push({ Icon: BsCashCoin, label: 'Pay on delivery' });
  if (methods?.payu) out.push({ Icon: BsShieldLock, label: 'Secure payment' });
  return out;
}

/** The seller's own bullet lines ("• …") from the description; nothing made up. */
function aboutItem(description) {
  return String(description || '')
    .replace(/<\/(p|li|div)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^[•\-*]\s+\S/.test(line))
    .map((line) => line.replace(/^[•\-*]\s+/, ''))
    .slice(0, 8);
}

/** { count, average } for the product, or null while loading or when reviews can't be read. */
function useRatingSummary(productId) {
  const [summary, setSummary] = useState(null);
  useEffect(() => {
    if (!productId) return undefined;
    let alive = true;
    reviewApi.list(productId, { page: 1 })
      .then((r) => { if (alive) setSummary(r?.data?.summary || null); })
      .catch(() => { if (alive) setSummary(null); });
    return () => { alive = false; };
  }, [productId]);
  return summary;
}

const ProductInfoSection = ({ productData, productId, onVariationSelect }) => {
  const variations = productData.type === 'variable' ? productData.variations || [] : [];
  const [selectedVariation, setSelectedVariation] = useState(productData.selected_combination || null);
  const policy = useOrderPolicy();

  // The option on the page can also change from outside (a link to another colour).
  useEffect(() => { setSelectedVariation(productData.selected_combination || null); }, [productData.selected_combination]);

  const handleVariationSelect = (variation) => {
    setSelectedVariation(variation);
    onVariationSelect?.(variation);
  };

  const hasDiscount = productData.originalPrice &&
    parseFloat(productData.originalPrice) > parseFloat(productData.price);
  const pct = hasDiscount ? Math.round(((parseFloat(productData.originalPrice) - parseFloat(productData.price)) / parseFloat(productData.originalPrice)) * 100) : 0;

  const [methods, setMethods] = useState(null);
  useEffect(() => {
    let alive = true;
    methodsOnce ||= OrderService.paymentMethods();
    methodsOnce.then((m) => alive && setMethods(m));
    return () => { alive = false; };
  }, []);
  const offers = offersFor(productData, { methods, policy });
  const services = servicesFor(productData, { methods, policy });
  const about = aboutItem(productData.description);
  const rating = useRatingSummary(productId);

  return (
    <div className="flex flex-col gap-4">

      {/* Title + brand */}
      <div>
        <h1 className="text-xl font-semibold leading-snug text-gray-900 sm:text-[22px]">{productData.title}</h1>
        {productData.brand && (
          <p className="mt-1 text-sm text-gray-600">
            Brand: <span className="font-semibold text-gray-900">{productData.brand}</span>
          </p>
        )}
        {rating?.count > 0 ? (
          <a href="#pdp-reviews" aria-label={`Rated ${rating.average.toFixed(1)} out of 5, ${rating.count} rating${rating.count === 1 ? '' : 's'}`} className="mt-1.5 inline-flex items-center gap-2 text-sm group">
            <span className="font-semibold text-gray-900">{rating.average.toFixed(1)}</span>
            <Stars value={rating.average} className="text-sm" />
            <span className="text-brand group-hover:underline">{rating.count} rating{rating.count === 1 ? '' : 's'}</span>
          </a>
        ) : rating ? (
          <p className="mt-1.5 text-sm text-gray-600">No ratings yet</p>
        ) : null}
      </div>

      {/* Price: what it costs, the saving, then the M.R.P., as on the product cards */}
      <div className="border-t border-gray-200 pt-3">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="text-[28px] font-semibold leading-9 tracking-tight text-gray-900">{formatRupees(productData.price)}</span>
          {pct > 0 && <span className="text-[15px] font-semibold text-brand">{pct}% off</span>}
        </div>
        {hasDiscount && (
          <p className="mt-0.5 text-[13px] text-gray-600">
            M.R.P. <s>{formatRupees(productData.originalPrice)}</s>
          </p>
        )}
        <p className="text-[13px] text-gray-600">Inclusive of all taxes</p>
      </div>

      {/* Offers: a grid that wraps to the next row; nothing scrolls sideways */}
      {offers.length > 0 && (
        <section aria-labelledby="pdp-offers" className="border-t border-gray-200 pt-3">
          <h2 id="pdp-offers" className="flex items-center gap-1.5 text-[15px] font-semibold text-gray-900">
            <Tag className="h-4 w-4 text-brand" aria-hidden="true" /> Offers
          </h2>
          <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-2">
            {offers.map((o) => (
              <li key={o.title} className="flex min-w-0 flex-col rounded-lg border border-gray-200 bg-white px-2.5 py-2">
                <p className="text-[12.5px] font-semibold leading-4 text-gray-900">{o.title}</p>
                <p className="mt-0.5 text-[11.5px] leading-[1.35] text-gray-700">{o.text}</p>
                {o.href && (
                  <Link href={o.href} className="mt-auto pt-1 text-[11.5px] font-medium text-brand hover:underline">{o.link}</Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {variations.length > 0 && (
        <OptionPicker variations={variations} selected={selectedVariation} onSelect={handleVariationSelect} mainImage={productData.mainImage} />
      )}

      {/* Services: returns, delivery, ways to pay */}
      {services.length > 0 && (
        <ul aria-label="Services" className="grid grid-cols-4 gap-2 border-t border-gray-200 pt-3">
          {services.map(({ Icon, label, href }) => {
            const inner = (
              <>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-brand">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[12px] leading-tight text-gray-700">{label}</span>
              </>
            );
            return (
              <li key={label}>
                {href ? (
                  <Link href={href} className="flex flex-col items-center gap-1.5 text-center hover:[&>span:last-child]:text-brand">{inner}</Link>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-center">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* About this item: the seller's own bullet points */}
      {about.length > 0 && (
        <section aria-labelledby="pdp-about" className="border-t border-gray-200 pt-3">
          <h2 id="pdp-about" className="text-[15px] font-semibold text-gray-900">About this item</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700 marker:text-gray-400">
            {about.map((line, i) => <li key={i}>{line}</li>)}
          </ul>
        </section>
      )}

      {/* Key highlights */}
      {productData.features?.length > 0 && (
        <div>
          <h2 className="mb-2 text-[15px] font-semibold text-gray-900">Highlights</h2>
          <ul className="space-y-1.5">
            {productData.features.slice(0, 6).map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default ProductInfoSection;
