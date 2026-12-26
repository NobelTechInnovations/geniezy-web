'use client';

import { useSyncExternalStore } from 'react';
import { cartService } from '@/app/services/cart/cartService';

/**
 * What is in the cart, read once for every place that shows it, and the number
 * on it. An item on its way there counts from the tap ("cartComing"); once the
 * shop has it the cart is read again ("cartUpdate").
 */
const EMPTY = { items: [], coming: 0 };
let cart = EMPTY;
let newest = 0;
const watchers = new Set();

const set = (change) => { cart = { ...cart, ...change }; watchers.forEach((tell) => tell()); };
const onComing = () => set({ coming: cartService.coming() });
const load = async () => {
  const mine = ++newest;
  const res = await cartService.getCartItems().catch(() => null);
  if (mine !== newest || !res?.success) return;
  const all = Array.isArray(res.data) ? res.data : (res.data?.items || []);
  // Items saved for later are not in the cart.
  set({ items: all.filter((item) => !item.saveForLater), coming: cartService.coming() });
};

const watch = (tell) => {
  if (!watchers.size) {
    window.addEventListener('cartUpdate', load);
    window.addEventListener('cartComing', onComing);
    load();
  }
  watchers.add(tell);
  return () => {
    watchers.delete(tell);
    if (watchers.size) return;
    window.removeEventListener('cartUpdate', load);
    window.removeEventListener('cartComing', onComing);
  };
};

export default function useCart() {
  const { items, coming } = useSyncExternalStore(watch, () => cart, () => EMPTY);
  return { items, count: items.reduce((n, item) => n + (Number(item.quantity) || 1), coming) };
}
