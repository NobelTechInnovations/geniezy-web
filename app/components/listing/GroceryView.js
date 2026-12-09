'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpDown, BadgePercent, ChevronDown, ChevronRight, LayoutGrid, MapPin, Minus, PackageCheck, Plus,
  ShoppingBag, SlidersHorizontal, X, Zap,
} from 'lucide-react';
import S3Image from '@/app/shared/utils/S3Image';
import { formatRupees } from '@/app/shared/utils/priceFormat';
import { getProductRoute } from '@/app/shared/utils/getProductRoute';
import { getCategoryRoute } from '@/app/shared/utils/getCategoryRoute';
import { categoryIcon } from '@/app/shared/utils/categoryIcon';
import { cartService } from '@/app/services/cart/cartService';
import { readCartLines } from '@/app/services/cart/cartLines';
import { useToast } from '@/app/components/ui/Toast';
import { categoryApi, eventApi } from '@/app/redux/services/apiService';
import { getAnonymousId } from '@/app/services/browsingHistory/anonymousId';
import { cardPrice } from '../common/products/ProductCard';
import ProductRow from '../common/products/ProductRow';
import RecommendationRail from '../common/RecommendationRail';
import LocationPrompt from '../common/LocationPrompt';
import { locationLabel } from '../common/LocationDropdown';
import ScrollArea from '../ui/ScrollArea';
import FilterPanel from './FilterPanel';
import Pagination from './Pagination';
import { SORT_OPTIONS, PAGE_SIZE, splitList } from './listingQuery';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700';
const GRID = 'grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4 xl:grid-cols-5';
// The site header is sticky: 57px tall on phones, 126px from md up once the page scrolls.
const STICKY = 'sticky top-[65px] md:top-[134px]';
const RAIL_TTL_MS = 5 * 60 * 1000;

/** Root → … → category in the header menu (three levels deep), or null. */
export function menuPathOf(departments, id) {
  const want = String(id || '');
  if (!want) return null;
  const walk = (nodes, trail) => {
    for (const node of nodes || []) {
      const path = [...trail, node];
      if (String(node._id) === want) return path;
      const hit = walk(node.children, path);
      if (hit) return hit;
    }
    return null;
  };
  return walk(departments, []);
}

// ── Side rail ──────────────────────────────────────────────────────────

/**
 * What the side rail lists: the open category's own sections ("All"
 * active) or, on a section with none of its own, its siblings with it
 * active. Read from the menu, so it is known before the products load.
 */
function railSpec(menuPath, data) {
  const node = menuPath?.[menuPath.length - 1];
  if (node) {
    if (node.children?.some((c) => c.count > 0)) return { parent: node, activeId: null };
    const up = menuPath[menuPath.length - 2];
    return up ? { parent: up, activeId: String(node._id) } : null;
  }
  const cat = data?.category;
  if (!cat) return null;
  if (data.facets?.categories?.length) return { parent: cat, activeId: null };
  const up = data.breadcrumb?.[data.breadcrumb.length - 2];
  return up ? { parent: up, activeId: String(cat._id) } : null;
}

// Sections that have products near the buyer, each with its best product
// photo: the rail parent's subcategory facet, without the page's filters.
const railCache = new Map();
const railKey = (id, loc) => `${id}|${loc?.latitude ?? ''}|${loc?.longitude ?? ''}`;

function peekRail(id, loc) {
  const hit = railCache.get(railKey(id, loc));
  return hit?.value && Date.now() - hit.at < RAIL_TTL_MS ? hit.value : null;
}

function loadRail(id, loc) {
  const key = railKey(id, loc);
  const hit = railCache.get(key);
  if (hit && Date.now() - hit.at < RAIL_TTL_MS) return hit.promise;
  const entry = { at: Date.now(), value: null, promise: null };
  entry.promise = categoryApi.getCategoryProducts(id, { limit: 1, lat: loc?.latitude, lng: loc?.longitude, includeOutOfRange: true })
    .then((res) => (res?.success ? res.data?.facets?.categories || [] : null))
    .catch(() => null)
    .then((value) => {
      if (value) entry.value = value;
      else railCache.delete(key);
      return value;
    });
  railCache.set(key, entry);
  return entry.promise;
}

/** { parent, activeId, items } — items is null while loading. */
function useRail(spec, location) {
  const parentId = spec ? String(spec.parent._id) : null;
  const [loaded, setLoaded] = useState({ id: null, list: null });
  useEffect(() => {
    if (!parentId) return undefined;
    let alive = true;
    loadRail(parentId, location).then((list) => { if (alive) setLoaded({ id: parentId, list }); });
    return () => { alive = false; };
  }, [parentId, location]);
  if (!spec) return null;

  const done = loaded.id === parentId;
  const list = (done ? loaded.list : null) || peekRail(parentId, location);
  if (!list && !done) return { ...spec, items: null };
  // Menu order; when the local list is known, only sections with products near the buyer.
  const local = list ? new Map(list.map((c) => [String(c._id), c])) : null;
  const base = spec.parent.children?.filter((c) => c.count > 0) || list || [];
  const items = base
    .filter((c) => !local || local.has(String(c._id)) || String(c._id) === spec.activeId)
    .map((c) => {
      const hit = local?.get(String(c._id));
      return { _id: c._id, name: c.name, slug: c.slug, photo: c.thumbnail || hit?.thumbnail || hit?.image || null };
    });
  return { ...spec, items };
}

function Rail({ rail, roomForCart }) {
  const box = useRef(null);
  const ready = rail.items !== null;
  // Keep the open section in view (the rail is rebuilt on every section change).
  useEffect(() => {
    const list = box.current;
    const active = list?.querySelector('[aria-current="page"]');
    if (list && active) list.scrollTop = Math.max(0, active.offsetTop - (list.clientHeight - active.offsetHeight) / 2);
  }, [rail.activeId, ready]);

  return (
    <nav aria-label={`${rail.parent.name} sections`} className={`${STICKY} w-[76px] shrink-0 self-start sm:w-44 md:w-52 lg:w-60`}>
      <ul
        ref={box}
        className={`relative max-h-[calc(100dvh-129px)] overflow-y-auto overscroll-contain border-r border-gray-200 bg-white py-1 [scrollbar-width:none] md:max-h-[calc(100vh-150px)] md:pb-1 [&::-webkit-scrollbar]:hidden ${roomForCart ? 'pb-20' : ''}`}
      >
        {rail.items
          ? [{ all: true, ...rail.parent }, ...rail.items].map((item) => (
            <RailItem key={item.all ? 'all' : item._id} item={item} active={item.all ? !rail.activeId : String(item._id) === rail.activeId} />
          ))
          : Array.from({ length: 7 }).map((_, i) => (
            <li key={i} className="flex flex-col items-center gap-1.5 px-1.5 py-2.5 sm:flex-row sm:gap-3 sm:px-3 sm:py-2" aria-hidden="true">
              <span className="h-12 w-12 shrink-0 animate-pulse rounded-2xl bg-gray-100 sm:h-11 sm:w-11 sm:rounded-xl" />
              <span className="h-3 w-12 animate-pulse rounded bg-gray-100 sm:w-24" />
            </li>
          ))}
      </ul>
    </nav>
  );
}

function RailItem({ item, active }) {
  const Icon = item.all ? LayoutGrid : categoryIcon(item);
  const photo = item.all ? null : item.photo;
  return (
    <li>
      <Link
        href={getCategoryRoute(item)}
        aria-current={active ? 'page' : undefined}
        className={`group relative flex flex-col items-center gap-1.5 px-1.5 py-2.5 text-center transition-colors sm:flex-row sm:gap-3 sm:px-3 sm:py-2 sm:text-left ${active ? 'bg-green-50' : 'hover:bg-gray-50'} ${FOCUS}`}
      >
        <span aria-hidden="true" className={`absolute inset-y-2 right-0 w-1 rounded-l-full sm:left-0 sm:right-auto sm:rounded-l-none sm:rounded-r-full ${active ? 'bg-green-700' : 'bg-transparent'}`} />
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl sm:h-11 sm:w-11 sm:rounded-xl ${active ? 'bg-white ring-2 ring-green-600/40' : 'bg-[#f1f5f2]'}`}>
          {photo
            ? <S3Image src={photo} alt="" className="h-full w-full p-1 transition-transform duration-200 group-hover:scale-105" objectFit="contain" />
            : <Icon className={`h-5 w-5 ${active ? 'text-green-700' : 'text-gray-500'}`} aria-hidden="true" />}
        </span>
        <span className={`line-clamp-2 text-[11px] leading-[1.2] sm:text-[13px] sm:leading-snug ${active ? 'font-bold text-green-900' : 'font-medium text-gray-700 group-hover:text-gray-900'}`}>
          {item.all ? 'All' : item.name}
        </span>
      </Link>
    </li>
  );
}

// ── Cart ───────────────────────────────────────────────────────────────

/** Cart lines keyed "productId|sku", kept in step with every cart change on the site. */
function useCartLines() {
  const [cart, setCart] = useState({ lines: new Map(), count: 0, total: 0, version: 0 });
  useEffect(() => {
    let alive = true;
    let seq = 0;
    const load = async () => {
      const mine = ++seq;
      const next = await readCartLines().catch(() => null);
      if (!alive || mine !== seq) return;
      setCart((c) => (next ? { ...next, version: c.version + 1 } : { ...c, version: c.version + 1 }));
    };
    load();
    window.addEventListener('cartUpdate', load);
    return () => { alive = false; window.removeEventListener('cartUpdate', load); };
  }, []);
  return cart;
}

/** ADD, then − qty + in place: the cart changes without leaving the page. */
function AddControl({ product, title, value, line, version, href, options, onOpen }) {
  const showToast = useToast();
  const [optimistic, setOptimistic] = useState(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  // A fresh read of the cart replaces the guess, unless a change is still on its way.
  useEffect(() => { if (!busyRef.current) setOptimistic(null); }, [version]);

  const qty = optimistic ?? (line?.qty || 0);
  const stock = Number(product.stock);
  const atMax = Number.isFinite(stock) && stock > 0 && qty >= stock;

  const run = async (guess, request, failMessage) => {
    busyRef.current = true;
    setBusy(true);
    setOptimistic(guess);
    const res = await request().catch(() => null);
    busyRef.current = false;
    setBusy(false);
    if (!res?.success) {
      setOptimistic(null);
      showToast(res?.message || failMessage, 'error');
    }
    return res;
  };

  const add = async () => {
    const res = await run(1, () => cartService.addToCart({
      gspin: product.product_id, pid: product._id, p_sku: product.sku, type: product.type,
      quantity: 1, title: product.title, price: value, images: product.images, brand: product.brand,
    }), 'Could not add to cart');
    if (res?.success) {
      eventApi.track({
        eventType: 'add_to_cart', productId: product.product_id, categoryId: product.category_id?._id,
        price: value, quantity: 1, value, anonId: getAnonymousId(),
      }).catch(() => {});
    }
  };
  const change = (next) => line && run(next, () => (next > 0 ? cartService.updateQuantity(line.id, next) : cartService.removeItem(line.id)), 'Could not update your cart');

  const box = 'relative z-10 flex h-8 w-[72px] shrink-0 items-center rounded-lg text-[13px] font-bold shadow-sm';
  const addLook = `${box} justify-center border border-green-700 bg-green-50 tracking-wide text-green-800 transition-colors hover:bg-green-100 disabled:opacity-60 ${FOCUS}`;

  if (options > 0) {
    return (
      <div className="flex shrink-0 flex-col items-center">
        <Link href={href} onClick={onOpen} aria-label={`Choose from ${options} options of ${title}`} className={addLook}>ADD</Link>
        <span className="mt-0.5 text-[10px] font-medium text-gray-500">{options} options</span>
      </div>
    );
  }
  if (qty > 0) {
    return (
      <div role="group" aria-label={`${title} in your cart`} className={`${box} justify-between bg-green-700 text-white ${busy ? 'opacity-80' : ''}`}>
        <button type="button" onClick={() => change(qty - 1)} disabled={busy || !line} aria-label={qty === 1 ? `Remove ${title} from cart` : `One less ${title}`} className={`flex h-full w-6 items-center justify-center rounded-l-lg hover:bg-green-800 disabled:cursor-wait ${FOCUS}`}>
          <Minus className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={3} />
        </button>
        <span className="tabular-nums" aria-live="polite" aria-label={`${qty} in cart`}>{qty}</span>
        <button type="button" onClick={() => change(qty + 1)} disabled={busy || !line || atMax} aria-label={`One more ${title}`} className={`flex h-full w-6 items-center justify-center rounded-r-lg hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={3} />
        </button>
      </div>
    );
  }
  return <button type="button" onClick={add} disabled={busy} aria-label={`Add ${title} to cart`} className={addLook}>ADD</button>;
}

/** Quick-commerce card: photo with the discount, pack size, price and ADD. */
function GroceryCard({ product, line, version, onOpen }) {
  const { title } = product;
  const { value, mrp, discount } = cardPrice(product);
  const inStock = product.in_stock !== false;
  const options = Number(product.variant_count) > 1 ? Number(product.variant_count) : 0;
  const href = getProductRoute(product);
  const image = product.images?.[0]?.thumbnail_image || null;

  return (
    <article className="group relative flex h-full flex-col bg-white">
      <div className="relative aspect-square overflow-hidden bg-gray-100">
        <S3Image src={image} alt="" className={`h-full w-full ${inStock ? '' : 'opacity-40 grayscale'}`} objectFit="cover" imgClassName="mix-blend-multiply" />
        {discount > 0 && (
          <span className="absolute left-0 top-0 bg-brand px-1.5 py-1 text-[11px] font-bold leading-none text-white">{discount}% off</span>
        )}
        {product.bestseller && (
          <span className="absolute right-0 top-0 bg-orange-700 px-1.5 py-1 text-[11px] font-semibold leading-none text-white">Bestseller</span>
        )}
        {!inStock && (
          <span className="absolute inset-x-0 bottom-0 bg-white/90 py-1 text-center text-[12px] font-medium text-gray-700">Out of stock</span>
        )}
      </div>

      {product.delivery_type === 'same_day' && inStock && (
        <span className="mt-2 inline-flex w-fit items-center gap-0.5 rounded-md bg-gray-100 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-gray-700">
          <Zap className="h-3 w-3 text-green-700" aria-hidden="true" /> Today
        </span>
      )}
      {/* Stretched link: the whole card opens the product; the cart control stays its own button. */}
      <h3 className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-[13px] font-semibold leading-5 text-gray-900">
        <Link href={href} onClick={onOpen} className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none group-hover:text-green-800">
          {title}
        </Link>
      </h3>
      <p className="mt-0.5 h-4 truncate text-[12px] leading-4 text-gray-500">{product.pack || ''}</p>

      <div className="mt-auto flex items-end justify-between gap-1.5 pt-2">
        <div className="min-w-0 leading-tight">
          {value != null ? (
            <>
              <p className="truncate text-[14px] font-bold text-gray-900">
                {options > 0 && <span className="mr-0.5 text-[10px] font-medium text-gray-500">From</span>}
                {formatRupees(value)}
              </p>
              <p className="h-[14px] truncate text-[11px] leading-[14px] text-gray-400">
                {mrp ? <><span className="sr-only">MRP </span><span className="line-through">{formatRupees(mrp)}</span></> : null}
              </p>
            </>
          ) : (
            <p className="text-[11px] text-gray-500">Price not available</p>
          )}
        </div>
        {inStock && value != null && (
          <AddControl product={product} title={title} value={value} line={line} version={version} href={href} options={options} onOpen={onOpen} />
        )}
      </div>
    </article>
  );
}

function CardSkeleton() {
  return (
    <div className="flex flex-col bg-white" aria-hidden="true">
      <div className="aspect-square animate-pulse bg-gray-100" />
      <div className="mt-2 h-3 w-12 animate-pulse rounded bg-gray-100" />
      <div className="mt-2 h-3.5 w-full animate-pulse rounded bg-gray-100" />
      <div className="mt-1.5 h-3.5 w-2/3 animate-pulse rounded bg-gray-100" />
      <div className="mt-3 flex items-end justify-between">
        <div className="h-4 w-12 animate-pulse rounded bg-gray-100" />
        <div className="h-8 w-[72px] animate-pulse rounded-lg bg-gray-100" />
      </div>
    </div>
  );
}

/** Fixed bar while the cart has something in it: phones above the tab bar, wider screens a floating pill. */
function CartBar({ cart }) {
  if (!cart.count) return null;
  return (
    <div data-cart-bar className="pointer-events-none fixed inset-x-3 bottom-[calc(4rem_+_env(safe-area-inset-bottom))] z-40 flex justify-center md:inset-x-0 md:bottom-6">
      <Link
        href="/cart"
        className="pointer-events-auto flex h-14 w-full max-w-md items-center gap-3 rounded-2xl bg-green-700 pl-2.5 pr-4 text-white shadow-[0_10px_28px_rgba(21,128,61,0.35)] transition-colors hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-[13px] font-bold">{cart.count} {cart.count === 1 ? 'item' : 'items'}</span>
          {cart.total > 0 && <span className="block text-[12px] text-white/85">{formatRupees(cart.total)}</span>}
        </span>
        <span className="flex items-center gap-0.5 text-[14px] font-bold">View cart <ChevronRight className="h-4 w-4" aria-hidden="true" /></span>
      </Link>
    </div>
  );
}

// ── Filters ────────────────────────────────────────────────────────────

const chipLook = (on) => `flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${on ? 'border-green-700 bg-green-50 text-green-800' : 'border-gray-300 bg-white text-gray-800 hover:border-gray-400'}`;

/** Filters drawer (sheet on phones, side panel on larger screens), sort, and one-tap chips. */
function QuickFilters({ data, params, sort, navigate, applied, onOpenFilters }) {
  const facets = data?.facets;
  const deal = facets?.discounts?.find((d) => d.count > 0) || null;
  const dealOn = Boolean(deal) && Number(params.discount) === deal.min;
  const brands = splitList(params.brand);
  const topBrands = (facets?.brands || []).slice(0, 6);
  const showStock = Boolean(facets) && (facets.availability?.out_of_stock > 0 || Boolean(params.inStock));

  return (
    <div role="toolbar" aria-label="Sort and filter" className="-mx-3 flex items-center gap-2 overflow-x-auto px-3 py-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
      <button type="button" onClick={onOpenFilters} aria-haspopup="dialog" className={`${chipLook(applied > 0)} ${FOCUS}`}>
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filters
        {applied > 0 && <span className="rounded-full bg-green-700 px-1.5 text-[11px] font-bold leading-[18px] text-white">{applied}</span>}
      </button>
      <label className={`${chipLook(sort !== 'relevance')} relative cursor-pointer pr-8 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-green-700`}>
        <ArrowUpDown className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="sr-only">Sort by</span>
        <select
          value={sort}
          onChange={(e) => navigate({ sort: e.target.value === 'relevance' ? null : e.target.value })}
          className="cursor-pointer appearance-none bg-transparent font-semibold focus:outline-none"
        >
          {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4" aria-hidden="true" />
      </label>
      {deal && (
        <button type="button" aria-pressed={dealOn} onClick={() => navigate({ discount: dealOn ? null : deal.min })} className={`${chipLook(dealOn)} ${FOCUS}`}>
          <BadgePercent className="h-4 w-4" aria-hidden="true" /> {deal.min}%+ off
        </button>
      )}
      {showStock && (
        <button type="button" aria-pressed={Boolean(params.inStock)} onClick={() => navigate({ inStock: params.inStock ? null : '1' })} className={`${chipLook(Boolean(params.inStock))} ${FOCUS}`}>
          <PackageCheck className="h-4 w-4" aria-hidden="true" /> In stock
        </button>
      )}
      {topBrands.map((b) => {
        const on = brands.includes(b.key);
        return (
          <button
            key={b.key}
            type="button"
            aria-pressed={on}
            onClick={() => navigate({ brand: (on ? brands.filter((k) => k !== b.key) : [...brands, b.key]).join(',') })}
            className={`${chipLook(on)} ${FOCUS}`}
          >
            {b.value}
          </button>
        );
      })}
    </div>
  );
}

function FilterDrawer({ onClose, data, params, navigate, applied, clearAll, loading, total }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Filter products">
      <button type="button" tabIndex={-1} aria-label="Close filters" className="absolute inset-0 h-full w-full cursor-default bg-black/40" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-2xl bg-white shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[380px] sm:rounded-none sm:rounded-l-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
            <SlidersHorizontal className="h-4 w-4 text-green-700" aria-hidden="true" /> Filters
            {applied > 0 && <span className="rounded-full bg-green-700 px-1.5 text-[11px] font-bold leading-[18px] text-white">{applied}</span>}
          </h2>
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className={`flex h-10 w-10 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 ${FOCUS}`}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <ScrollArea className="min-h-0 flex-1 px-4 pb-4">
          <FilterPanel mode="category" data={data} params={params} navigate={navigate} showCategory={false} />
        </ScrollArea>
        <div className="flex gap-2 border-t border-gray-200 p-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
          <button type="button" onClick={clearAll} disabled={applied === 0} className={`h-11 rounded-lg border border-gray-300 px-4 text-sm font-semibold text-gray-800 disabled:opacity-40 ${FOCUS}`}>Clear all</button>
          <button type="button" onClick={onClose} className={`h-11 flex-1 rounded-lg bg-green-700 text-sm font-semibold text-white hover:bg-green-800 ${FOCUS}`}>
            {loading ? 'Updating…' : `Show ${total.toLocaleString('en-IN')} ${total === 1 ? 'product' : 'products'}`}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────

/**
 * Grocery (any same-day-only department): a quick-commerce page instead of
 * the usual results page. A side rail of sections with photos, compact
 * cards with the pack size and an ADD button that turns into − qty +, a
 * filter drawer and one-tap chips, and a cart bar while the cart has items.
 * Data, URL state and tracking come from ListingView.
 */
export default function GroceryView({
  data, loading, error, onRetry, params, sort, page, navigate, goToPage, chips, applied, clearAll,
  location, categoryId, menuPath, trackClick, resultsTop,
}) {
  const cart = useCartLines();
  const rail = useRail(railSpec(menuPath, data), location);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const closeFilters = useRef(() => setFiltersOpen(false)).current;

  const firstLoad = loading && !data;
  const total = data?.total ?? 0;
  const title = data?.category?.name || menuPath?.[menuPath.length - 1]?.name || '';
  const sponsored = page === 1 ? (data?.sponsored || []) : [];
  const showRail = Boolean(rail) && (rail.items === null || rail.items.length > 0);

  // Chips already shown as pressed quick filters aren't repeated in the "applied" list.
  const facets = data?.facets;
  const deal = facets?.discounts?.find((d) => d.count > 0);
  const quick = new Set((facets?.brands || []).slice(0, 6).map((b) => `brand:${b.key}`));
  if (deal && Number(params.discount) === deal.min) quick.add('discount');
  if (facets && (facets.availability?.out_of_stock > 0 || params.inStock)) quick.add('stock');
  const otherChips = chips.filter((c) => !quick.has(c.id));

  const crumbs = data?.breadcrumb || menuPath || [];

  return (
    <div className="w-full bg-gray-50">
      <div className="w-full px-3 pb-8 pt-3 sm:px-4 lg:px-6">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-2 overflow-x-auto whitespace-nowrap text-xs text-gray-500 [scrollbar-width:none]">
            <Link href="/" className="hover:text-green-800">Home</Link>
            {crumbs.map((c, i) => (
              <span key={c._id}>
                <span className="mx-1.5 text-gray-400" aria-hidden="true">›</span>
                {i === crumbs.length - 1
                  ? <span className="font-medium text-gray-800" aria-current="page">{c.name}</span>
                  : <Link href={getCategoryRoute(c)} className="hover:text-green-800">{c.name}</Link>}
              </span>
            ))}
          </nav>
        )}

        {/* Same-day band */}
        <header className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0c5a34] via-[#0f6d3f] to-[#15864f] px-4 py-3.5 text-white sm:px-6 sm:py-5">
          <div className="pointer-events-none absolute -right-10 -top-20 h-52 w-52 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-24 right-28 h-44 w-44 rounded-full bg-lime-300/20 blur-2xl" aria-hidden="true" />
          <p className="relative flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-lime-200">
            <Zap className="h-3.5 w-3.5" aria-hidden="true" /> Same-day delivery
          </p>
          {title
            ? <h1 className="relative mt-0.5 truncate text-[22px] font-extrabold leading-tight tracking-tight sm:text-[28px]">{title}</h1>
            : <div className="relative mt-1.5 h-7 w-48 animate-pulse rounded bg-white/20" />}
          <p className="relative mt-0.5 flex flex-wrap items-center gap-x-1 text-[12.5px] text-white/85 sm:text-[13px]">
            {location
              ? <><MapPin className="h-3.5 w-3.5" aria-hidden="true" /> From stores near {locationLabel(location)}</>
              : 'From stores near you'}
            {!firstLoad && <span aria-hidden="true">·</span>}
            {!firstLoad && <span>{total.toLocaleString('en-IN')} {total === 1 ? 'product' : 'products'}</span>}
          </p>
        </header>

        {!location && (
          <LocationPrompt className="mt-3" message={`${title || 'Grocery'} is delivered the same day by stores near you. Set your location to see what’s available.`} />
        )}

        <div className="mt-3 flex items-start gap-2 sm:gap-4">
          {showRail && <Rail rail={rail} roomForCart={cart.count > 0} />}

          <section className="min-w-0 flex-1" aria-busy={loading}>
            <div ref={resultsTop} className="scroll-mt-[72px] md:scroll-mt-[140px]">
              <QuickFilters data={data} params={params} sort={sort} navigate={navigate} applied={applied} onOpenFilters={() => setFiltersOpen(true)} />
            </div>

            {otherChips.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {otherChips.map((c) => (
                  <button key={c.id} type="button" onClick={c.remove} aria-label={`Remove filter ${c.label}`} className={`inline-flex h-8 items-center gap-1 rounded-full border border-green-700/30 bg-green-50 px-3 text-xs font-medium text-green-800 hover:bg-green-100 ${FOCUS}`}>
                    {c.label} <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ))}
                <button type="button" onClick={clearAll} className="h-8 rounded px-2 text-xs font-semibold text-gray-600 hover:text-green-800">Clear all</button>
              </div>
            )}

            {error && error !== 'notfound' && (
              <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {error}{' '}
                <button type="button" onClick={onRetry} className="font-semibold underline">Try again</button>
              </div>
            )}

            {/* Sponsored: its own labelled row, never mixed into the results */}
            {sponsored.length > 0 && (
              <ProductRow className="mt-3" title="Sponsored products" sponsored products={sponsored} onCardClick={(p, position) => trackClick(p, position, 'sponsored')} />
            )}

            <div className={`mt-3 transition-opacity duration-200 ${loading && data ? 'pointer-events-none opacity-60' : ''}`}>
              {firstLoad ? (
                <div className={GRID}>{Array.from({ length: 12 }).map((_, i) => <CardSkeleton key={i} />)}</div>
              ) : total > 0 ? (
                <div className={GRID}>
                  {data.products.map((product, i) => (
                    <GroceryCard
                      key={`${product._id}-${product.sku || ''}`}
                      product={product}
                      line={cart.lines.get(`${product.product_id}|${product.sku}`)}
                      version={cart.version}
                      onOpen={() => trackClick(product, (page - 1) * PAGE_SIZE + i + 1)}
                    />
                  ))}
                </div>
              ) : !error && data && (
                <div className="rounded-2xl border border-gray-200/80 bg-white px-4 py-12 text-center">
                  {applied > 0 ? (
                    <>
                      <p className="text-base font-semibold text-gray-900">No products match these filters</p>
                      <p className="mt-1 text-sm text-gray-600">Remove a filter or two to see more.</p>
                      <button type="button" onClick={clearAll} className="mt-4 inline-flex h-10 items-center rounded-lg bg-green-700 px-5 text-sm font-semibold text-white hover:bg-green-800">Clear all filters</button>
                    </>
                  ) : location ? (
                    <>
                      <p className="text-base font-semibold text-gray-900">No store near {locationLabel(location)} sells this yet</p>
                      <p className="mt-1 text-sm text-gray-600">Try another section, a different delivery location, or other departments.</p>
                    </>
                  ) : (
                    <>
                      <p className="text-base font-semibold text-gray-900">No products here yet</p>
                      <p className="mt-1 text-sm text-gray-600">Sellers haven’t listed anything in this section so far.</p>
                    </>
                  )}
                  <Link href="/categories" className="mt-4 block text-sm font-semibold text-green-800 hover:underline">Browse all categories</Link>
                </div>
              )}
              {!firstLoad && <Pagination page={data?.page || page} pages={data?.pages || 0} onChange={goToPage} />}
            </div>

            {!firstLoad && <RecommendationRail className="mt-4" context="category" categoryId={categoryId} />}
            {cart.count > 0 && <div className="h-20" aria-hidden="true" />}
          </section>
        </div>
      </div>

      <CartBar cart={cart} />
      {filtersOpen && (
        <FilterDrawer onClose={closeFilters} data={data} params={params} navigate={navigate} applied={applied} clearAll={clearAll} loading={loading} total={total} />
      )}
    </div>
  );
}
