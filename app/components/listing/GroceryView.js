'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpDown, BadgePercent, ChevronDown, ChevronRight, LayoutGrid, MapPin, Minus, PackageCheck, Plus,
  ShoppingBag, SlidersHorizontal, X, Zap,
} from 'lucide-react';
import S3Image from '@/app/shared/utils/S3Image';
import { CARD_SIZES } from '@/app/shared/photo';
import { formatRupees } from '@/app/shared/utils/priceFormat';
import { getProductRoute } from '@/app/shared/utils/getProductRoute';
import { getCategoryRoute } from '@/app/shared/utils/getCategoryRoute';
import { categoryIcon } from '@/app/shared/utils/categoryIcon';
import { categoryWords } from '@/app/shared/oyklaneAds';
import { cartService } from '@/app/services/cart/cartService';
import { readCartLines } from '@/app/services/cart/cartLines';
import { useToast } from '@/app/components/ui/Toast';
import { categoryApi, eventApi } from '@/app/redux/services/apiService';
import { getAnonymousId } from '@/app/services/browsingHistory/anonymousId';
import { cardPrice } from '../common/products/ProductCard';
import { AdStrip } from '../ads/SponsoredSpace';
import UnderResults from './UnderResults';
import { useAdClick } from '@/app/hooks/useAdClick';
import EarnStrip from '../common/EarnStrip';
import LocationPrompt from '../common/LocationPrompt';
import { locationLabel } from '../../services/deliveryLocation';
import ScrollArea from '../ui/ScrollArea';
import FilterPanel from './FilterPanel';
import Pagination from './Pagination';
import { SORT_OPTIONS, PAGE_SIZE, splitList, placeAds, withAds } from './listingQuery';

const GRID = 'grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6';
// Below the site's sticky header.
const STICKY = 'sticky top-[calc(var(--header-h)+12px)]';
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
        className={`card relative max-h-[calc(100dvh-129px)] overflow-y-auto overscroll-contain py-1 [scrollbar-width:none] md:max-h-[calc(100vh-var(--header-h)-24px)] md:pb-1 [&::-webkit-scrollbar]:hidden ${roomForCart ? 'pb-20' : ''}`}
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
        className={`group relative flex flex-col items-center gap-1.5 px-1.5 py-2.5 text-center transition-colors sm:flex-row sm:gap-3 sm:px-3 sm:py-2 sm:text-left ${active ? 'bg-brand-soft' : 'hover:bg-gray-50'}`}
      >
        <span aria-hidden="true" className={`absolute inset-y-2 right-0 w-1 rounded-l-full sm:left-0 sm:right-auto sm:rounded-l-none sm:rounded-r-full ${active ? 'bg-brand' : 'bg-transparent'}`} />
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl sm:h-11 sm:w-11 sm:rounded-xl ${active ? 'bg-white ring-2 ring-brand/30' : 'bg-tile'}`}>
          {photo
            ? <S3Image src={photo} alt="" sizes="48px" className="h-full w-full p-1" objectFit="contain" imgClassName="mix-blend-multiply" />
            : <Icon className={`h-5 w-5 ${active ? 'text-brand' : 'text-gray-500'}`} aria-hidden="true" />}
        </span>
        <span className={`line-clamp-2 text-[11px] leading-[1.2] sm:text-[13px] sm:leading-snug ${active ? 'font-semibold text-brand-dark' : 'font-medium text-gray-700 group-hover:text-gray-900'}`}>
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
function AddControl({ product, title, value, line, version, href, options, onOpen, onAdd }) {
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
    onAdd?.();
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

  // Phones: across the card, under the price (two columns leave no room beside it).
  const box = 'relative z-10 flex h-9 w-full shrink-0 items-center rounded-lg text-[13px] font-bold shadow-sm sm:h-8 sm:w-[72px]';
  const addLook = `${box} justify-center border border-brand bg-brand-faint text-brand hover:bg-brand-soft disabled:opacity-60`;

  if (options > 0) {
    return (
      <div className="flex flex-col items-center sm:shrink-0">
        <Link href={href} onClick={onOpen} aria-label={`Choose from ${options} options of ${title}`} className={addLook}>ADD</Link>
        <span className="mt-0.5 text-[11px] font-medium text-gray-600">{options} options</span>
      </div>
    );
  }
  if (qty > 0) {
    return (
      <div role="group" aria-label={`${title} in your cart`} className={`${box} justify-between bg-brand text-white ${busy ? 'opacity-80' : ''}`}>
        <button type="button" onClick={() => change(qty - 1)} disabled={busy || !line} aria-label={qty === 1 ? `Remove ${title} from cart` : `One less ${title}`} className="flex h-full w-10 items-center justify-center rounded-l-lg sm:w-6 hover:bg-brand-dark disabled:cursor-wait">
          <Minus className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={3} />
        </button>
        <span className="tabular-nums" aria-live="polite" aria-label={`${qty} in cart`}>{qty}</span>
        <button type="button" onClick={() => change(qty + 1)} disabled={busy || !line || atMax} aria-label={`One more ${title}`} className="flex h-full w-10 items-center justify-center rounded-r-lg sm:w-6 hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={3} />
        </button>
      </div>
    );
  }
  return <button type="button" onClick={add} disabled={busy} aria-label={`Add ${title} to cart`} className={addLook}>ADD</button>;
}

/** Quick-commerce card: whole photo with the discount, pack size, price and ADD. */
function GroceryCard({ product, line, version, onOpen, first }) {
  const { title } = product;
  const reportAdClick = useAdClick(product);
  const { value, mrp, discount } = cardPrice(product);
  const inStock = product.in_stock !== false;
  const options = Number(product.variant_count) > 1 ? Number(product.variant_count) : 0;
  const href = getProductRoute(product);
  const image = product.images?.[0]?.thumbnail_image || null;
  const opened = () => { reportAdClick(); onOpen?.(); };
  const tag = 'absolute top-1.5 rounded-md px-1.5 py-1 text-[11px] font-semibold leading-none';

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white p-2 transition-shadow hover:border-gray-300 hover:shadow-md sm:p-2.5">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-tile">
        <S3Image src={image} alt="" sizes={CARD_SIZES} first={first} className={`h-full w-full p-2 ${inStock ? '' : 'opacity-40 grayscale'}`} objectFit="contain" imgClassName="mix-blend-multiply" />
        {discount > 0 && <span className={`${tag} left-1.5 bg-brand text-white`}>{discount}% off</span>}
        {product.bestseller && <span className={`${tag} right-1.5 bg-lime text-gray-900`}>Bestseller</span>}
        {!inStock && (
          <span className="absolute inset-x-0 bottom-0 bg-white/90 py-1 text-center text-[12px] font-medium text-gray-700">Out of stock</span>
        )}
      </div>

      <p className="mt-1.5 flex h-4 items-center justify-between gap-1 text-[11px] leading-4">
        {product.delivery_type === 'same_day' && inStock
          ? <span className="flex items-center gap-0.5 font-medium text-brand"><Zap className="h-3 w-3" aria-hidden="true" /> Today</span>
          : <span />}
        {product.sponsored && <span className="text-gray-500">Sponsored</span>}
      </p>
      {/* Stretched link: the whole card opens the product; the cart control stays its own button. */}
      <h3 className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-[13px] font-medium leading-5 text-gray-900">
        <Link href={href} onClick={opened} className="after:absolute after:inset-0 after:content-[''] group-hover:text-brand focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-brand">
          {title}
        </Link>
      </h3>
      <p className="mt-0.5 h-4 truncate text-[12px] leading-4 text-gray-600">{product.pack || ''}</p>

      <div className="mt-auto flex flex-col gap-1.5 pt-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 leading-tight sm:block">
          {value != null ? (
            <>
              <p className="whitespace-nowrap text-[15px] font-semibold text-gray-900">
                {options > 0 && <span className="mr-0.5 text-[11px] font-normal text-gray-600">From</span>}
                {formatRupees(value)}
              </p>
              <p className="whitespace-nowrap text-[11.5px] leading-[14px] text-gray-500 sm:h-[14px]">
                {mrp ? <><span className="sr-only">M.R.P. </span><s>{formatRupees(mrp)}</s></> : null}
              </p>
            </>
          ) : (
            <p className="text-[12px] text-gray-600">Price not available</p>
          )}
        </div>
        {inStock && value != null && (
          <AddControl product={product} title={title} value={value} line={line} version={version} href={href} options={options} onOpen={opened} onAdd={reportAdClick} />
        )}
      </div>
    </article>
  );
}

function CardSkeleton() {
  return (
    <div className="flex flex-col rounded-xl border border-gray-200 bg-white p-2 sm:p-2.5" aria-hidden="true">
      <div className="aspect-square animate-pulse rounded-lg bg-gray-100" />
      <div className="mt-2 h-3 w-12 animate-pulse rounded bg-gray-100" />
      <div className="mt-2 h-3.5 w-full animate-pulse rounded bg-gray-100" />
      <div className="mt-1.5 h-3.5 w-2/3 animate-pulse rounded bg-gray-100" />
      <div className="mt-3 flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="h-4 w-12 animate-pulse rounded bg-gray-100" />
        <div className="h-9 w-full animate-pulse rounded-lg bg-gray-100 sm:h-8 sm:w-[72px]" />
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
        className="pointer-events-auto flex h-14 w-full max-w-md items-center gap-3 rounded-2xl bg-brand pl-2.5 pr-4 text-white shadow-lg hover:bg-brand-dark"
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

const chipLook = (on) => `flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-medium ${on ? 'border-brand bg-brand-soft text-brand' : 'border-gray-300 bg-white text-gray-800 hover:border-gray-400'}`;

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
      <button type="button" onClick={onOpenFilters} aria-haspopup="dialog" className={`${chipLook(applied > 0)}`}>
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filters
        {applied > 0 && <span className="rounded-full bg-brand px-1.5 text-[11px] font-bold leading-[18px] text-white">{applied}</span>}
      </button>
      <label className={`${chipLook(sort !== 'relevance')} relative cursor-pointer pr-8 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand`}>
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
        <button type="button" aria-pressed={dealOn} onClick={() => navigate({ discount: dealOn ? null : deal.min })} className={`${chipLook(dealOn)}`}>
          <BadgePercent className="h-4 w-4" aria-hidden="true" /> {deal.min}%+ off
        </button>
      )}
      {showStock && (
        <button type="button" aria-pressed={Boolean(params.inStock)} onClick={() => navigate({ inStock: params.inStock ? null : '1' })} className={`${chipLook(Boolean(params.inStock))}`}>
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
            className={`${chipLook(on)}`}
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
            <SlidersHorizontal className="h-4 w-4 text-brand" aria-hidden="true" /> Filters
            {applied > 0 && <span className="rounded-full bg-brand px-1.5 text-[11px] font-bold leading-[18px] text-white">{applied}</span>}
          </h2>
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <ScrollArea className="min-h-0 flex-1 px-4 pb-4">
          <FilterPanel mode="category" data={data} params={params} navigate={navigate} showCategory={false} />
        </ScrollArea>
        <div className="flex gap-2 border-t border-gray-200 p-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
          <button type="button" onClick={clearAll} disabled={applied === 0} className="btn-plain h-11 px-4 text-sm">Clear all</button>
          <button type="button" onClick={onClose} className="btn h-11 flex-1 text-sm">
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
  const ads = placeAds(data?.sponsored);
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
    <div className="w-full bg-canvas">
      <div className="w-full px-3 pb-8 pt-3 sm:px-4 lg:px-6">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-3 overflow-x-auto whitespace-nowrap text-xs text-gray-600 [scrollbar-width:none]">
            <Link href="/" className="hover:text-brand">Home</Link>
            {crumbs.map((c, i) => (
              <span key={c._id}>
                <span className="mx-1.5 text-gray-400" aria-hidden="true">›</span>
                {i === crumbs.length - 1
                  ? <span className="font-medium text-gray-800" aria-current="page">{c.name}</span>
                  : <Link href={getCategoryRoute(c)} className="hover:text-brand">{c.name}</Link>}
              </span>
            ))}
          </nav>
        )}

        {/* Same-day band */}
        <header className="rounded-2xl bg-brand px-4 py-3.5 text-white sm:px-6 sm:py-5">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-lime">
            <Zap className="h-3.5 w-3.5" aria-hidden="true" /> Same-day delivery
          </p>
          {title
            ? <h1 className="mt-0.5 truncate text-[22px] font-bold leading-tight tracking-tight sm:text-[28px]">{title}</h1>
            : <div className="mt-1.5 h-7 w-48 animate-pulse rounded bg-white/20" />}
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1 text-[12.5px] text-white/85 sm:text-[13px]">
            {location
              ? <><MapPin className="h-3.5 w-3.5" aria-hidden="true" /> From stores near {locationLabel(location)}</>
              : 'From stores near you'}
            {!firstLoad && <span aria-hidden="true">·</span>}
            {!firstLoad && <span>{total.toLocaleString('en-IN')} {total === 1 ? 'product' : 'products'}</span>}
          </p>
        </header>

        <EarnStrip categoryId={crumbs[0]?._id} className="mt-3" />

        {!location && (
          <LocationPrompt className="mt-3" message={`${title || 'Grocery'} is delivered the same day by stores near you. Set your location to see what’s available.`} />
        )}

        <div className="mt-3 flex items-start gap-2 sm:gap-4">
          {showRail && <Rail rail={rail} roomForCart={cart.count > 0} />}

          <section className="min-w-0 flex-1" aria-busy={loading}>
            <div ref={resultsTop} className="scroll-mt-[calc(var(--header-h)+14px)]">
              <QuickFilters data={data} params={params} sort={sort} navigate={navigate} applied={applied} onOpenFilters={() => setFiltersOpen(true)} />
            </div>

            {otherChips.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {otherChips.map((c) => (
                  <button key={c.id} type="button" onClick={c.remove} aria-label={`Remove filter ${c.label}`} className="inline-flex h-8 items-center gap-1 rounded-full border border-brand/25 bg-brand-soft px-3 text-xs font-medium text-brand hover:border-brand/50">
                    {c.label} <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ))}
                <button type="button" onClick={clearAll} className="h-8 rounded px-2 text-xs font-semibold text-gray-600 hover:text-brand">Clear all</button>
              </div>
            )}

            {error && error !== 'notfound' && (
              <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {error}{' '}
                <button type="button" onClick={onRetry} className="font-semibold underline">Try again</button>
              </div>
            )}

            {/* Sponsored: a strip above the results and a few labelled cards among them */}
            <AdStrip products={ads.top} className="mt-3" />

            <div className={`mt-3 transition-opacity duration-200 ${loading && data ? 'pointer-events-none opacity-60' : ''}`}>
              {firstLoad ? (
                <div className={GRID}>{Array.from({ length: 12 }).map((_, i) => <CardSkeleton key={i} />)}</div>
              ) : total > 0 ? (
                <div className={GRID}>
                  {withAds(data.products, ads.inGrid).map(({ product, position }, i) => (
                    <GroceryCard
                      key={`${position ? '' : 'ad-'}${product._id}-${product.sku || ''}`}
                      product={product}
                      line={cart.lines.get(`${product.product_id}|${product.sku}`)}
                      version={cart.version}
                      first={i < 4}
                      onOpen={() => (position ? trackClick(product, (page - 1) * PAGE_SIZE + position) : trackClick(product, null, 'sponsored'))}
                    />
                  ))}
                </div>
              ) : !error && data && (
                <div className="card px-4 py-12 text-center">
                  {applied > 0 ? (
                    <>
                      <p className="text-base font-semibold text-gray-900">No products match these filters</p>
                      <p className="mt-1 text-sm text-gray-600">Remove a filter or two to see more.</p>
                      <button type="button" onClick={clearAll} className="btn mt-4 h-10 px-5 text-sm">Clear all filters</button>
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
                  <Link href="/categories" className="mt-4 block text-sm font-semibold text-brand hover:underline">Browse all categories</Link>
                </div>
              )}
              {!firstLoad && <Pagination page={data?.page || page} pages={data?.pages || 0} onChange={goToPage} />}
            </div>

          </section>
        </div>

        {!firstLoad && <UnderResults categoryId={categoryId} words={categoryWords(crumbs)} shown={(data?.products || []).map((p) => p.product_id)} />}
        {cart.count > 0 && <div className="h-20" aria-hidden="true" />}
      </div>

      <CartBar cart={cart} />
      {filtersOpen && (
        <FilterDrawer onClose={closeFilters} data={data} params={params} navigate={navigate} applied={applied} clearAll={clearAll} loading={loading} total={total} />
      )}
    </div>
  );
}
