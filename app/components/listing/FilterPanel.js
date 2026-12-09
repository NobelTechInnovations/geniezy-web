'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronLeft, Search as SearchIcon } from 'lucide-react';
import { getCategoryRoute } from '@/app/shared/utils/getCategoryRoute';
import { splitList, parseAttrPairs, serializeAttrs } from './listingQuery';

const ROW = 'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-[13.5px] text-gray-700 transition-colors hover:bg-gray-50 has-[:checked]:font-medium has-[:checked]:text-gray-900 lg:min-h-9';
const INPUT = 'h-9 w-full min-w-0 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand';

function Section({ title, children, defaultOpen = true, selected = 0 }) {
  return (
    <details open={defaultOpen} className="group border-b border-gray-100 py-3.5 last:border-b-0">
      <summary className={`flex cursor-pointer list-none items-center justify-between gap-2 rounded-md text-[14px] font-semibold text-gray-900 ${FOCUS} [&::-webkit-details-marker]:hidden`}>
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate">{title}</span>
          {selected > 0 && <span className="shrink-0 rounded-full bg-brand px-1.5 text-[11px] font-semibold leading-[18px] text-white">{selected}</span>}
        </span>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors group-hover:bg-gray-100 group-hover:text-gray-700">
          <ChevronDown className="h-4 w-4 transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
        </span>
      </summary>
      <div className="mt-2.5 space-y-0.5">{children}</div>
    </details>
  );
}

function Count({ n }) {
  return <span className="ml-auto pl-2 text-[11.5px] tabular-nums text-gray-400">{n}</span>;
}

function CheckRow({ label, count, checked, onChange }) {
  return (
    <label className={ROW}>
      <input type="checkbox" className="check-premium" checked={checked} onChange={onChange} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count != null && <Count n={count} />}
    </label>
  );
}

function RadioRow({ name, label, count, checked, onChange }) {
  return (
    <label className={ROW}>
      <input type="radio" name={name} className="radio-premium" checked={checked} onChange={onChange} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count != null && <Count n={count} />}
    </label>
  );
}

function MoreButton({ open, hidden, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-expanded={open} className={`mt-1 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[13px] font-semibold text-brand transition-colors hover:bg-brand/5 ${FOCUS}`}>
      {open ? 'Show less' : `Show ${hidden} more`}
      <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
  );
}

function Rupee({ id, label, value, onChange, placeholder }) {
  return (
    <div className="relative min-w-0 flex-1">
      <label className="sr-only" htmlFor={id}>{label}</label>
      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[13px] text-gray-400" aria-hidden="true">₹</span>
      <input id={id} inputMode="numeric" value={value} onChange={onChange} placeholder={placeholder} className={`${INPUT} pl-6 pr-2`} />
    </div>
  );
}

function PriceSection({ price, params, navigate }) {
  const [min, setMin] = useState(params.minPrice || '');
  const [max, setMax] = useState(params.maxPrice || '');
  useEffect(() => { setMin(params.minPrice || ''); setMax(params.maxPrice || ''); }, [params.minPrice, params.maxPrice]);
  const apply = (e) => {
    e.preventDefault();
    const lo = Number(min) > 0 ? Math.floor(Number(min)) : null;
    const hi = Number(max) > 0 ? Math.ceil(Number(max)) : null;
    navigate(lo != null && hi != null && lo > hi ? { minPrice: hi, maxPrice: lo } : { minPrice: lo, maxPrice: hi });
  };
  const buckets = price?.buckets || [];
  const anySelected = Boolean(params.minPrice || params.maxPrice);
  return (
    <Section title="Price" selected={anySelected ? 1 : 0}>
      {anySelected && (
        <RadioRow name="price" label="Any price" checked={false} onChange={() => navigate({ minPrice: null, maxPrice: null })} />
      )}
      {buckets.map((b) => (
        <RadioRow
          key={`${b.min}-${b.max}`}
          name="price"
          label={b.label}
          count={b.count}
          checked={b.selected}
          onChange={() => navigate({ minPrice: b.min > 0 ? b.min : null, maxPrice: b.max ?? null })}
        />
      ))}
      <form onSubmit={apply} className="flex items-center gap-1.5 px-0.5 pt-2.5">
        <Rupee id="price-min" label="Minimum price" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} placeholder={price?.min != null ? String(Math.floor(price.min)) : 'Min'} />
        <span className="text-gray-300" aria-hidden="true">–</span>
        <Rupee id="price-max" label="Maximum price" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} placeholder={price?.max != null ? String(Math.ceil(price.max)) : 'Max'} />
        <button type="submit" className={`h-9 shrink-0 rounded-lg bg-brand px-3 text-sm font-semibold text-white transition-colors hover:bg-brand-dark ${FOCUS}`}>Go</button>
      </form>
    </Section>
  );
}

function BrandSection({ brands, params, navigate }) {
  const [term, setTerm] = useState('');
  const [all, setAll] = useState(false);
  const selected = splitList(params.brand);
  const toggle = (key) => navigate({ brand: (selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key]).join(',') });
  const ordered = [...brands].sort((a, b) => Number(b.selected) - Number(a.selected));
  const filtered = term ? ordered.filter((b) => b.value.toLowerCase().includes(term.toLowerCase())) : ordered;
  const shown = all || term ? filtered : filtered.slice(0, 8);
  return (
    <Section title="Brand" selected={selected.length}>
      {brands.length > 10 && (
        <div className="relative mb-1.5 px-0.5">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search brands" aria-label="Search brands" className={`${INPUT} pl-8 pr-2`} />
        </div>
      )}
      {shown.map((b) => <CheckRow key={b.key} label={b.value} count={b.count} checked={b.selected} onChange={() => toggle(b.key)} />)}
      {!term && filtered.length > 8 && <MoreButton open={all} hidden={filtered.length - 8} onClick={() => setAll((v) => !v)} />}
      {term && filtered.length === 0 && <p className="px-2 py-1 text-xs text-gray-500">No brand matches “{term}”.</p>}
    </Section>
  );
}

function AttributeSection({ group, params, navigate, open }) {
  const [all, setAll] = useState(false);
  const pairs = parseAttrPairs(params.attrs);
  const toggle = (v) => {
    const has = pairs.some((p) => p.k === group.name && p.v === v);
    const next = has ? pairs.filter((p) => !(p.k === group.name && p.v === v)) : [...pairs, { k: group.name, v }];
    navigate({ attrs: serializeAttrs(next) });
  };
  const shown = all ? group.values : group.values.slice(0, 6);
  return (
    <Section title={group.name} defaultOpen={open || group.values.some((v) => v.selected)} selected={group.values.filter((v) => v.selected).length}>
      {shown.map((v) => <CheckRow key={v.value} label={v.value} count={v.count} checked={v.selected} onChange={() => toggle(v.value)} />)}
      {group.values.length > 6 && <MoreButton open={all} hidden={group.values.length - 6} onClick={() => setAll((x) => !x)} />}
    </Section>
  );
}

/**
 * Every filter the listing engine offers, built from the facets the API
 * returned for the current results (counts already respect the other
 * filters). Changes apply at once through `navigate` (URL state).
 * showCategory=false leaves out the Category section.
 */
export default function FilterPanel({ mode, data, params, navigate, showCategory = true }) {
  const facets = data?.facets;
  if (!facets) {
    return (
      <div className="space-y-3 py-3" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded bg-gray-100" />)}
      </div>
    );
  }

  const sameDayOnly = Boolean(data.category?.same_day_only);
  const breadcrumb = data.breadcrumb || [];
  const parent = breadcrumb.length > 1 ? breadcrumb[breadcrumb.length - 2] : null;
  const subs = splitList(params.sub);
  const discountSelected = Number(params.discount) || 0;

  return (
    <div>
      {/* Categories: a category page links down the tree; search/browse filters by department.
          The grocery page has its own side rail for this. */}
      {!showCategory ? null : mode === 'category' && data.category ? (
        <Section title="Category">
          {parent && (
            <Link href={getCategoryRoute(parent)} className={`flex min-h-11 items-center gap-1 rounded-lg px-2 text-[13px] text-gray-500 transition-colors hover:text-brand lg:min-h-8 ${FOCUS}`}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" /> {parent.name}
            </Link>
          )}
          <p className="px-2 py-1 text-[13.5px] font-semibold text-brand">{data.category.name}</p>
          <ul className="ml-3 border-l-2 border-gray-100 pl-1.5">
            {facets.categories.map((c) => (
              <li key={c._id}>
                <Link href={getCategoryRoute(c)} className={`flex min-h-11 items-center gap-2 rounded-lg px-2 text-[13px] text-gray-700 transition-colors hover:bg-gray-50 hover:text-brand lg:min-h-8 ${FOCUS}`}>
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  <Count n={c.count} />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : facets.categories.length > 0 && (
        <Section title="Category" selected={subs.length}>
          {facets.categories.map((c) => (
            <CheckRow
              key={c._id}
              label={c.name}
              count={c.count}
              checked={subs.includes(String(c._id))}
              onChange={() => navigate({ sub: (subs.includes(String(c._id)) ? subs.filter((id) => id !== String(c._id)) : [...subs, String(c._id)]).join(',') })}
            />
          ))}
        </Section>
      )}

      {facets.delivery && (
        <Section title="Delivery" selected={params.delivery ? 1 : 0}>
          {sameDayOnly ? (
            <p className="px-2 py-1 text-[13px] text-gray-600">Same-day only: delivered today by stores near you.</p>
          ) : (
            <>
              <RadioRow name="delivery" label="Any delivery" checked={!params.delivery} onChange={() => navigate({ delivery: null })} />
              <RadioRow name="delivery" label="Delivery today" count={facets.delivery.same_day} checked={params.delivery === 'same_day'} onChange={() => navigate({ delivery: 'same_day' })} />
              <RadioRow name="delivery" label="Standard delivery" count={facets.delivery.standard} checked={params.delivery === 'standard'} onChange={() => navigate({ delivery: 'standard' })} />
            </>
          )}
        </Section>
      )}

      {(facets.price?.buckets?.length > 0 || params.minPrice || params.maxPrice) && (
        <PriceSection price={facets.price} params={params} navigate={navigate} />
      )}

      {facets.brands.length > 0 && <BrandSection brands={facets.brands} params={params} navigate={navigate} />}

      {(facets.discounts.length > 0 || discountSelected > 0) && (
        <Section title="Discount" selected={discountSelected > 0 ? 1 : 0}>
          {discountSelected > 0 && <RadioRow name="discount" label="Any discount" checked={false} onChange={() => navigate({ discount: null })} />}
          {facets.discounts.map((d) => (
            <RadioRow key={d.min} name="discount" label={d.label} count={d.count} checked={d.selected} onChange={() => navigate({ discount: d.min })} />
          ))}
        </Section>
      )}

      {(facets.availability.out_of_stock > 0 || params.inStock) && (
        <Section title="Availability" selected={params.inStock ? 1 : 0}>
          <CheckRow label="In stock only" count={facets.availability.in_stock} checked={Boolean(params.inStock)} onChange={() => navigate({ inStock: params.inStock ? null : '1' })} />
        </Section>
      )}

      {facets.attributes.map((group, i) => (
        <AttributeSection key={group.name} group={group} params={params} navigate={navigate} open={i < 3} />
      ))}
    </div>
  );
}
