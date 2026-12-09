'use client';

import Link from 'next/link';
import { FiTag } from 'react-icons/fi';
import useOrderPolicy, { returnLabel } from '@/app/hooks/useOrderPolicy';
import { formatRupees } from '../../shared/utils/priceFormat';
import { useEffect, useState } from 'react';
import S3Image from "@/app/shared/utils/S3Image";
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
  else if (productData.deliveryType === 'standard') out.push({ title: 'Delivered to your door', text: 'Standard delivery. Follow it in My orders.' });
  if (methods?.cod) out.push({ title: 'Pay on delivery', text: 'Pay in cash when your order arrives.' });
  if (methods?.payu) out.push({ title: 'Pay online', text: 'UPI, cards and net banking on a secure payment page.' });
  const returns = returnLabel(policy, productData.sameDayOnly);
  if (returns) out.push({ title: 'Easy returns', text: `${returns}.`, href: '/policies/returns', link: 'See the policy' });
  return out;
}

const ProductInfoSection = ({ productData, onVariationSelect }) => {
  const variations = productData.type === 'variable' ? productData.variations || [] : [];
  const [selectedVariation, setSelectedVariation] = useState(productData.selected_combination || null);
  const policy = useOrderPolicy();

  const isVariationSelected = (variation) => {
    if (!selectedVariation) return false;
    const selEntries = Object.entries(selectedVariation.variant);
    const varEntries = Object.entries(variation.variant);
    if (selEntries.length !== varEntries.length) return false;
    return selEntries.every(([k, v]) => {
      const match = varEntries.find(([vk]) => vk === k);
      return match && match[1]?.value === v?.value;
    });
  };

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

  return (
    <div className="flex flex-col gap-4">

      {/* Title + brand */}
      <div>
        <h1 className="text-[22px] font-medium text-gray-900 leading-snug">{productData.title}</h1>
        {productData.brand && (
          <p className="text-sm text-gray-500 mt-1">
            Brand: <span className="font-semibold text-gray-700">{productData.brand}</span>
          </p>
        )}
      </div>

      {/* Price: the saving, the price, then the M.R.P. */}
      <div className="border-t border-gray-200 pt-3">
        <div className="flex items-baseline gap-2 flex-wrap">
          {pct > 0 && <span className="text-2xl font-light text-red-700">-{pct}%</span>}
          <span className="text-3xl font-medium text-gray-900">{formatRupees(productData.price)}</span>
        </div>
        {hasDiscount && (
          <p className="mt-0.5 text-[13px] text-gray-600">
            M.R.P.: <span className="line-through">{formatRupees(productData.originalPrice)}</span>
          </p>
        )}
        <p className="text-[13px] text-gray-600">Inclusive of all taxes</p>
      </div>

      {/* Offers: side by side, scroll on a phone */}
      {offers.length > 0 && (
        <section aria-labelledby="pdp-offers" className="border-t border-gray-200 pt-3">
          <h2 id="pdp-offers" className="flex items-center gap-1.5 text-[15px] font-bold text-gray-900">
            <FiTag className="text-gray-700" aria-hidden="true" /> Offers
          </h2>
          <ul className="mt-2 -mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
            {offers.map((o) => (
              <li key={o.title} className="flex w-[160px] shrink-0 snap-start flex-col rounded-md bg-gray-50 p-3">
                <p className="text-[13px] font-bold text-gray-900">{o.title}</p>
                <p className="mt-1 text-[12px] leading-[1.35] text-gray-700">{o.text}</p>
                {o.href && (
                  <Link href={o.href} className="mt-auto pt-1.5 text-[12px] font-medium text-brand hover:underline">{o.link}</Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Variation selector */}
      {productData.type === 'variable' && variations.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-gray-800 mb-2">Available Options</p>
          <div className="flex flex-wrap gap-2">
            {variations.map((variation, index) => (
              <button
                key={index}
                onClick={() => handleVariationSelect(variation)}
                className={`border-2 rounded-xl p-2 transition-all flex flex-col items-start gap-1.5
                  ${isVariationSelected(variation)
                    ? 'border-brand bg-brand/5 shadow-[0_0_0_3px_rgba(0,75,173,0.1)]'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
              >
                {variation.image?.[0] && (
                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-gray-100 bg-white">
                    <S3Image src={variation.image[0]} alt={`Option ${index + 1}`} className="object-contain w-full h-full" />
                  </div>
                )}
                {Object.entries(variation.variant).map(([key, value]) => (
                  <div key={key} className="text-xs flex items-center gap-1">
                    {key.toLowerCase() === 'color' ? (
                      <>
                        <span className="font-medium text-gray-600">{key}:</span>
                        <span
                          className="w-4 h-4 rounded-full border border-gray-200 inline-block"
                          style={{ backgroundColor: value.value }}
                        />
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-gray-600">{key}:</span>
                        <span className="font-semibold text-gray-900">{value.value}</span>
                      </>
                    )}
                  </div>
                ))}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Key highlights */}
      {productData.features?.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-gray-800 mb-2">Highlights</p>
          <ul className="space-y-1.5">
            {productData.features.slice(0, 6).map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-brand mt-0.5 shrink-0">✓</span>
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
