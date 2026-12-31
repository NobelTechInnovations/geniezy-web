"use client";
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FiMinus, FiPlus, FiTrash2 } from 'react-icons/fi';
import S3Image from '@/app/shared/utils/S3Image';
import { CARD_SIZES } from '../shared/photo';
import { getProductRoute } from '../shared/utils/getProductRoute';
import { cartService } from '@/app/services/cart/cartService';
import { unitPrice } from '@/app/services/cart/cartLines';
import { blockedText, mostOf, notesOf, savingOf } from '@/app/services/cart/cartNotes';
import { formatIndianPrice } from '../shared/utils/priceFormat';
import RecommendationRail from '../components/common/RecommendationRail';
import ProductRow from '../components/common/products/ProductRow';
import { adApi, eventApi } from '../redux/services/apiService';
import { getLocationFromLocalStorage } from '../services/deliveryLocation';
import { getAnonymousId } from '../services/browsingHistory/anonymousId';
import Skeleton from '../components/ui/Skeleton';
import LoadProblem from '../components/ui/LoadProblem';
import { useToast } from '../components/ui/Toast';
import { loginUrl, signedIn as isSignedIn } from '../services/session';
import { cartStop } from '../shared/control';
import useSiteInfo from '../hooks/useSiteInfo';

// The grey page and the real one have the same frame, so nothing moves when the items come.
const PAGE = 'min-h-screen bg-canvas px-3 pt-4 sm:px-4 md:pb-10 md:pt-6';
const COLUMNS = 'mx-auto grid max-w-7xl grid-cols-1 items-start gap-4 lg:gap-x-5';
const WITH_BOX = 'lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]';

const NOTE_TONE = { bad: 'text-red-700', warn: 'text-amber-800', good: 'text-brand' };

/** Sponsored products from the categories in the cart: real seller campaigns, nothing when none run. */
function CartSponsored({ productIds }) {
  const key = productIds.join(',');
  const [ads, setAds] = useState([]);
  useEffect(() => {
    let alive = true;
    const loc = getLocationFromLocalStorage();
    adApi.cart(key ? key.split(',') : [], { lat: loc?.latitude, lng: loc?.longitude, anonId: getAnonymousId() })
      .then((list) => { if (alive) setAds(list); });
    return () => { alive = false; };
  }, [key]);
  if (!ads.length) return null;
  const track = (product) => eventApi.track({
    eventType: 'product_click', productId: product.product_id, source: 'cart', placement: 'sponsored', anonId: getAnonymousId(),
  });
  return <ProductRow title="Sponsored products" subtitle="Paid placements from sellers" products={ads} sponsored onCardClick={track} />;
}

/** A line's options ("Size", "M") from either cart's shape. */
const optionPairs = (list) => (Array.isArray(list) ? list : [])
  .map((a) => (a && 'key' in a && 'value' in a ? [a.key, a.value] : Object.entries(a || {})[0]))
  .filter((e) => e && e[0] && e[1] != null && e[1] !== '');

/** A line of the account cart (API). */
function fromApi(raw) {
  const price = Number(raw.price ?? raw.product_details?.product_price ?? 0) || 0;
  return {
    id: raw.id ?? raw._id,
    productId: raw.product_id,
    pid: '',
    sku: raw.p_sku,
    type: raw.product_type,
    name: raw.product_details?.product_name || '',
    image: raw.product_details?.product_images?.[0] || null,
    price,
    quantity: Number(raw.quantity ?? 1),
    options: optionPairs(raw.additional),
    seller: raw.seller_name || '',
    saved: Boolean(raw.saveForLater),
    stock: raw.stock ?? null,
    mrp: Number(raw.mrp) || null,
    priceWas: Number(raw.price_was) || null, // what it cost when it was added
    problem: raw.problem || (raw.on_sale === false ? 'gone' : null), // why it can't be ordered as it is
    ownShop: raw.own_shop === true, // because the buyer runs the shop
  };
}

/** A line of the cart kept on this device (guest). */
function fromDevice(raw) {
  // Older guest lines added from listing cards hold { selling_price, mrp } instead of a number.
  const price = unitPrice(raw.productData?.price) ?? 0;
  const extra = raw.productData?.additional;
  return {
    id: raw.id,
    productId: raw.gspin,
    pid: raw.pid || '',
    sku: raw.p_sku,
    type: raw.type,
    name: raw.productData?.title || '',
    image: raw.productData?.image || null,
    price,
    quantity: Number(raw.quantity ?? 1),
    options: extra ? Object.entries(extra).map(([k, v]) => [k, v?.value ?? v]).filter(([, v]) => v != null && v !== '') : [],
    seller: '',
    saved: Boolean(raw.saveForLater),
    stock: null, // this device only knows what was added
    mrp: null,
    priceWas: null,
    problem: null,
  };
}

/** The name without the "(Pink, M)" at its end: the options have their own line here. */
const plainName = (line) => {
  const tail = ` (${line.options.map(([, v]) => v).join(', ')})`;
  return line.options.length && line.name.endsWith(tail) ? line.name.slice(0, -tail.length) : line.name;
};

const itemsWord = (n) => `${n} item${n === 1 ? '' : 's'}`;
const lineHref = (l) => (l.productId ? getProductRoute({ product_id: l.productId, title: l.name, _id: l.pid, sku: l.sku, type: l.type }) : null);

/** The square photo used in the cart: fills a light grey box. */
function Photo({ line, size, sizes }) {
  return (
    <div className={`${size} shrink-0 overflow-hidden rounded-xl bg-tile`}>
      <S3Image src={line.image} alt="" sizes={sizes} className="h-full w-full p-1.5" objectFit="contain" imgClassName="mix-blend-multiply" />
    </div>
  );
}

function Notes({ line }) {
  return notesOf(line).map((n) => <p key={n.text} className={`mt-1 text-[13px] font-medium ${NOTE_TONE[n.tone]}`}>{n.text}</p>);
}

export default function CartPage() {
  const showToast = useToast();
  const control = useSiteInfo()?.control;
  const [signedIn, setSignedIn] = useState(false);
  const [state, setState] = useState({ loading: true, error: '', lines: [], cart: null });
  const [busy, setBusy] = useState({}); // line id → what it's doing

  const load = useCallback(async () => {
    const res = await cartService.getCartItems();
    if (!res?.success) {
      setState((s) => ({ ...s, loading: false, error: res?.message || 'We couldn’t load your cart.' }));
      return;
    }
    const device = Array.isArray(res.data);
    const lines = device ? res.data.map(fromDevice) : (res.data?.items || []).map(fromApi);
    setState({ loading: false, error: '', lines, cart: device ? null : res.data?.cart || null });
  }, []);

  useEffect(() => {
    setSignedIn(isSignedIn());
    load();
    // Every change (here, the header, another page) announces itself.
    window.addEventListener('cartUpdate', load);
    return () => window.removeEventListener('cartUpdate', load);
  }, [load]);

  const run = async (line, what, fn, failText) => {
    setBusy((b) => ({ ...b, [line.id]: what }));
    try {
      const res = await fn();
      if (res && res.success === false) throw new Error(res.message || failText);
    } catch (err) {
      showToast(err?.message || failText, 'error');
      await load();
    } finally {
      setBusy((b) => {
        const next = { ...b };
        delete next[line.id];
        return next;
      });
    }
  };

  const setQty = (line, qty) => {
    const quantity = Math.min(mostOf(line), Math.max(1, qty));
    if (quantity === line.quantity) return;
    setState((s) => ({ ...s, lines: s.lines.map((l) => (l.id === line.id ? { ...l, quantity } : l)) }));
    run(line, 'qty', () => cartService.updateQuantity(line.id, quantity), 'Could not change the quantity');
  };
  const remove = (line) => {
    setState((s) => ({ ...s, lines: s.lines.filter((l) => l.id !== line.id) }));
    run(line, 'delete', () => cartService.removeItem(line.id), 'Could not delete it');
  };
  const saveForLater = (line, saved) =>
    run(line, saved ? 'save' : 'move', async () => {
      const res = await cartService.setSavedForLater(line.id, saved);
      if (res.success) showToast(saved ? 'Saved for later' : 'Moved to cart');
      return res;
    }, saved ? 'Could not save it for later' : 'Could not move it to your cart');

  const [movingAll, setMovingAll] = useState(false);
  const moveAll = async (list) => {
    setMovingAll(true);
    const res = await cartService.moveAllToCart(list.map((l) => l.id));
    if (!res.success) showToast(res.message, 'error');
    else showToast(res.left ? `Moved to cart. ${itemsWord(res.left)} can’t be bought right now.` : 'Moved to cart');
    setMovingAll(false);
  };

  const { loading, error, lines, cart } = state;
  const active = lines.filter((l) => !l.saved);
  const saved = lines.filter((l) => l.saved);
  const count = active.reduce((n, l) => n + l.quantity, 0);
  const subtotal = active.reduce((n, l) => n + l.price * l.quantity, 0);
  // Delivery is per seller shipment; until checkout it is worked out for the default address.
  const deliveryLabel = cart?.delivery_estimated ? 'Delivery (estimate)' : 'Delivery';
  const fees = cart
    ? [
      ['Platform fee', Number(cart.platform_fee_amount) || 0],
      ['Handling fee', Number(cart.handling_fee_amount) || 0],
      [deliveryLabel, Number(cart.delivery_fee_amount) || 0, true],
    ]
    : null;
  const total = subtotal + (fees ? fees.reduce((n, [, v]) => n + v, 0) : 0);
  const buyHref = signedIn ? '/checkout' : loginUrl('/checkout');
  const saving = active.reduce((n, l) => n + savingOf(l), 0);
  const canMove = saved.filter((l) => !['gone', 'out_of_stock'].includes(l.problem));
  // Staff closed ordering, or only same-day delivery: then what comes by courier can still go.
  const stop = cartStop(control, active.map((l) => l.productId), cart?.delivery_quote);
  const blocked = stop?.text || blockedText(active);
  const [waiting, setWaiting] = useState(false);
  const orderRest = async () => {
    setWaiting(true);
    const failed = await cartService.saveAllForLater(active.filter((l) => stop.waits.includes(l.productId)).map((l) => l.id));
    if (failed) showToast(failed, 'error');
    setWaiting(false);
  };
  const rest = stop?.partly && (
    <button type="button" onClick={orderRest} disabled={waiting} className="btn-plain h-10 px-4 text-sm">{waiting ? 'Moving…' : 'Order the rest now'}</button>
  );

  if (loading) {
    return (
      <main className={PAGE}>
        <div className={`${COLUMNS} ${WITH_BOX}`}>
          <div className="card p-5">
            <Skeleton className="h-7 w-48" />
            {[1, 2, 3].map((i) => (
              <div key={i} className="mt-5 flex gap-4 border-t border-gray-200 pt-5">
                <Skeleton className="h-28 w-28 shrink-0" />
                <div className="flex flex-1 flex-col gap-2.5">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="mt-2 h-8 w-40" />
                </div>
              </div>
            ))}
          </div>
          {/* Not on a phone: how many items will be above it isn't known yet. */}
          <aside className="hidden lg:block">
            <div className="card flex flex-col gap-3 p-5">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-10 w-full" />
            </div>
          </aside>
        </div>
      </main>
    );
  }

  return (
    <main className={PAGE}>
      <div className={`${COLUMNS} ${active.length > 0 ? WITH_BOX : ''}`}>
        <div className="flex min-w-0 flex-col gap-4">
          {/* ── Shopping cart ─────────────────────────────────────────── */}
          <section aria-labelledby="cart-title" className="card px-4 pb-4 pt-5 sm:px-6">
            <div className="flex items-end justify-between border-b border-gray-200 pb-2">
              <h1 id="cart-title" className="text-xl font-semibold leading-tight text-gray-900 sm:text-2xl">
                {active.length ? 'Shopping cart' : 'Your cart is empty'}
              </h1>
              {active.length > 0 && <span className="hidden text-[13px] text-gray-600 sm:block">Price</span>}
            </div>

            {error && (
              <LoadProblem text={error} onRetry={load} className="mt-3" />
            )}

            {active.length === 0 ? (
              <div className="py-6 text-sm text-gray-700">
                {saved.length > 0 ? <p>Your saved items are below. Move one to your cart when you’re ready.</p> : <p>Find something you like and add it here.</p>}
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link href="/" className="btn h-10 px-5 text-sm">Continue shopping</Link>
                  {!signedIn && (
                    <Link href={loginUrl('/cart')} className="btn-plain h-10 px-5 text-sm">Sign in to see your cart</Link>
                  )}
                </div>
              </div>
            ) : (
              <ul>
                {active.map((line) => {
                  const href = lineHref(line);
                  const doing = busy[line.id];
                  return (
                    <li key={line.id} className="flex gap-4 border-b border-gray-200 py-4 last:border-b-0">
                      {href ? <Link href={href} tabIndex={-1} aria-hidden="true"><Photo line={line} size="h-24 w-24 sm:h-36 sm:w-36" sizes="(min-width: 640px) 144px, 96px" /></Link> : <Photo line={line} size="h-24 w-24 sm:h-36 sm:w-36" sizes="(min-width: 640px) 144px, 96px" />}
                      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:gap-4">
                        <div className="min-w-0 flex-1">
                          {href ? (
                            <Link href={href} className="line-clamp-2 text-[16px] leading-snug text-gray-900 hover:text-brand hover:underline">{plainName(line)}</Link>
                          ) : (
                            <p className="line-clamp-2 text-[16px] leading-snug text-gray-900">{plainName(line)}</p>
                          )}
                          {line.seller && <p className="mt-0.5 text-[12px] text-gray-600">Sold by {line.seller}</p>}
                          {stop?.partly && stop.waits.includes(line.productId) && <p className={`mt-1 text-[13px] font-medium ${NOTE_TONE.warn}`}>Same-day delivery is closed right now</p>}
                          <Notes line={line} />
                          {line.options.length > 0 && (
                            <p className="mt-1 text-[13px] text-gray-800">
                              {line.options.map(([k, v], i) => (
                                <span key={k}>{i > 0 && <span className="mx-1.5 text-gray-300" aria-hidden="true">|</span>}<span className="font-semibold">{k}:</span> {String(v)}</span>
                              ))}
                            </p>
                          )}

                          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 sm:hidden">
                            <span className="text-[17px] font-semibold text-gray-900">{formatIndianPrice(line.price * line.quantity)}</span>
                            {savingOf(line) > 0 && <span className="text-[13px] text-gray-500"><span className="sr-only">List price </span><s>{formatIndianPrice(line.price * line.quantity + savingOf(line))}</s></span>}
                            {line.quantity > 1 && <span className="text-[12px] text-gray-600">{formatIndianPrice(line.price)} each</span>}
                          </p>

                          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] sm:mt-3">
                            {/* Quantity: at 1 the minus becomes delete */}
                            <div className="inline-flex h-9 items-center rounded-[10px] border border-gray-300 bg-white" role="group" aria-label={`Quantity of ${line.name}`}>
                              {line.quantity <= 1 ? (
                                <button type="button" onClick={() => remove(line)} disabled={Boolean(doing)} aria-label={`Delete ${line.name}`} className="flex h-full w-9 items-center justify-center rounded-l-[9px] text-gray-800 hover:bg-gray-100 disabled:opacity-50">
                                  <FiTrash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              ) : (
                                <button type="button" onClick={() => setQty(line, line.quantity - 1)} disabled={Boolean(doing)} aria-label={`One less ${line.name}`} className="flex h-full w-9 items-center justify-center rounded-l-[9px] text-gray-800 hover:bg-gray-100 disabled:opacity-50">
                                  <FiMinus className="h-4 w-4" aria-hidden="true" />
                                </button>
                              )}
                              <span className="min-w-[28px] text-center text-sm font-semibold tabular-nums" aria-live="polite">{line.quantity}</span>
                              <button type="button" onClick={() => setQty(line, line.quantity + 1)} disabled={Boolean(doing) || line.quantity >= mostOf(line)} aria-label={`One more ${line.name}`} className="flex h-full w-9 items-center justify-center rounded-r-[9px] text-gray-800 hover:bg-gray-100 disabled:opacity-40">
                                <FiPlus className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                            <div className="flex items-center gap-4">
                              <button type="button" onClick={() => remove(line)} disabled={Boolean(doing)} className="min-h-9 text-brand hover:underline disabled:opacity-50">Delete</button>
                              <button type="button" onClick={() => saveForLater(line, true)} disabled={Boolean(doing)} className="min-h-9 text-brand hover:underline disabled:opacity-50">
                                {doing === 'save' ? 'Saving…' : 'Save for later'}
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="hidden shrink-0 text-right sm:block">
                          {savingOf(line) > 0 && (
                            <p className="text-[13px] text-gray-500"><span className="sr-only">List price </span><s>{formatIndianPrice(line.price * line.quantity + savingOf(line))}</s></p>
                          )}
                          <p className="text-[17px] font-semibold text-gray-900">{formatIndianPrice(line.price * line.quantity)}</p>
                          {line.quantity > 1 && <p className="text-[12px] text-gray-600">{formatIndianPrice(line.price)} each</p>}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {active.length > 0 && (
              <p className="border-t border-gray-200 pt-3 text-right text-[18px] text-gray-900">
                Subtotal ({itemsWord(count)}): <span className="font-semibold">{formatIndianPrice(subtotal)}</span>
              </p>
            )}
          </section>

          {/* ── Saved for later ───────────────────────────────────────── */}
          {saved.length > 0 && (
            <section aria-labelledby="saved-title" className="card px-4 pb-5 pt-5 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-gray-200 pb-2">
                <h2 id="saved-title" className="text-lg font-semibold text-gray-900 sm:text-xl">
                  Saved for later ({itemsWord(saved.length)})
                </h2>
                {canMove.length > 1 && (
                  <button type="button" onClick={() => moveAll(canMove)} disabled={movingAll} className="min-h-9 text-[13px] font-medium text-brand hover:underline disabled:opacity-50">
                    {movingAll ? 'Moving…' : 'Move all to cart'}
                  </button>
                )}
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
                {saved.map((line) => {
                  const href = lineHref(line);
                  const doing = busy[line.id];
                  return (
                    <li key={line.id} className="flex flex-col">
                      {href ? <Link href={href} tabIndex={-1} aria-hidden="true"><Photo line={line} size="aspect-square w-full" sizes={CARD_SIZES} /></Link> : <Photo line={line} size="aspect-square w-full" sizes={CARD_SIZES} />}
                      {href ? (
                        <Link href={href} className="mt-2 line-clamp-2 min-h-[2.5rem] text-[14px] leading-5 text-gray-900 hover:text-brand hover:underline">{line.name}</Link>
                      ) : (
                        <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-[14px] leading-5 text-gray-900">{line.name}</p>
                      )}
                      {line.problem !== 'gone' && <p className="mt-1 text-[16px] font-semibold text-gray-900">{formatIndianPrice(line.price)}</p>}
                      <Notes line={line} />
                      <button type="button" onClick={() => saveForLater(line, false)} disabled={Boolean(doing) || movingAll || !canMove.includes(line)} className="btn-plain mt-2 h-9 text-[13px]">
                        {doing === 'move' ? 'Moving…' : 'Move to cart'}
                      </button>
                      <button type="button" onClick={() => remove(line)} disabled={Boolean(doing)} className="mt-1 min-h-9 self-start text-[13px] text-brand hover:underline disabled:opacity-50">Delete</button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {/* ── Subtotal box ──────────────────────────────────────────────── */}
        {active.length > 0 && (
          <aside aria-label="Order summary" className="lg:sticky lg:top-[calc(var(--header-h)+16px)] lg:row-span-2">
            <div className="card p-5">
              <p className="text-[18px] text-gray-900">
                Subtotal ({itemsWord(count)}): <span className="font-semibold">{formatIndianPrice(subtotal)}</span>
              </p>
              {fees ? (
                <dl className="mt-3 space-y-1.5 border-t border-gray-200 pt-3 text-[13px] text-gray-700">
                  {fees.filter(([, v, always]) => v > 0 || always).map(([label, v]) => (
                    <div key={label} className="flex justify-between">
                      <dt>{label}</dt>
                      <dd className={v === 0 ? 'font-medium text-brand' : ''}>{v === 0 ? 'Free' : formatIndianPrice(v)}</dd>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-gray-200 pt-2 text-[15px] font-semibold text-gray-900">
                    <dt>Order total</dt>
                    <dd>{formatIndianPrice(total)}</dd>
                  </div>
                  {cart?.delivery_estimated && (
                    <p className="pt-1 text-[12px] text-gray-500">Delivery is worked out for each seller at checkout: same-day from stores near your address, otherwise standard by weight.</p>
                  )}
                </dl>
              ) : (
                <p className="mt-2 text-[13px] text-gray-600">Delivery and fees are added at checkout.</p>
              )}
              {saving > 0 && <p className="mt-3 rounded-lg bg-brand-soft px-3 py-2 text-[13px] font-medium text-brand">You save {formatIndianPrice(saving)} on the list price</p>}
              {blocked
                ? (
                  <div role="status" className={`mt-4 rounded-lg px-3 py-2.5 text-[13px] ${stop ? 'bg-amber-50 text-amber-900' : 'bg-red-50 text-red-800'}`}>
                    <p>{blocked}</p>
                    {rest && <div className="mt-2.5">{rest}<p className="mt-1.5 text-[12px]">What comes today is saved for later.</p></div>}
                  </div>
                )
                : <Link href={buyHref} className="btn mt-4 h-11 w-full text-sm">Proceed to buy</Link>}
              {!signedIn && <p className="mt-2 text-center text-[12px] text-gray-600">You sign in first. Your cart comes with you.</p>}
              <p className="mt-3 text-[12px] text-gray-600">
                Cancel free until it is on its way, return after delivery. <Link href="/policies/returns" className="text-brand hover:underline">Returns policy</Link>
              </p>
            </div>
          </aside>
        )}

        {/* ── Suggestions: under the box on a phone, under the items on a large screen ── */}
        {active.length > 0 && (
          <div className="flex min-w-0 flex-col gap-4 empty:hidden">
            <RecommendationRail context="cart" cartProductIds={active.map((l) => l.productId).filter(Boolean)} />
            <CartSponsored productIds={[...new Set(active.map((l) => l.productId).filter(Boolean))]} />
          </div>
        )}
      </div>

      {/* Phone: subtotal and the button stay in reach, up to the end of the cart */}
      {active.length > 0 && (
        <div className="sticky bottom-14 z-40 -mx-3 mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-gray-200 bg-white px-4 py-3 sm:-mx-4 md:hidden">
          {rest && <p className="w-full text-[13px] leading-snug text-amber-900">{blocked}</p>}
          <p className="text-[14px] text-gray-900">
            Subtotal: <span className="font-semibold">{formatIndianPrice(subtotal)}</span>
          </p>
          {blocked
            ? rest || <p className={`text-right text-[13px] leading-snug ${stop ? 'text-amber-900' : 'text-red-800'}`}>{blocked}</p>
            : <Link href={buyHref} className="btn h-11 shrink-0 px-6 text-sm">Proceed to buy ({count})</Link>}
        </div>
      )}
    </main>
  );
}
