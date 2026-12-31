import test from 'node:test';
import assert from 'node:assert/strict';
import { blockedText, mostOf, notesOf, savingOf, shipments } from '../app/services/cart/cartNotes.js';

const line = (over) => ({ id: 'l1', productId: 'p1', name: 'Basmati rice', price: 250, quantity: 2, stock: 40, mrp: null, priceWas: null, problem: null, saved: false, ...over });
const texts = (over) => notesOf(line(over)).map((n) => `${n.tone}: ${n.text}`);

test('an item with nothing to say has no notes', () => {
  assert.deepEqual(texts(), []);
  assert.deepEqual(texts({ stock: null }), [], 'a guest’s cart on this device knows no stock');
});

test('what stops an item, and how few are left', () => {
  assert.deepEqual(texts({ problem: 'gone' }), ['bad: Not sold any more']);
  assert.deepEqual(texts({ problem: 'gone', ownShop: true }), ['bad: From your own shop: you can’t buy it yourself']);
  assert.deepEqual(texts({ problem: 'out_of_stock', stock: 0, ownShop: true }), ['bad: Only your own shop has it near you right now']);
  assert.deepEqual(texts({ problem: 'out_of_stock', stock: 0 }), ['bad: Out of stock right now']);
  assert.deepEqual(texts({ problem: 'too_few', stock: 1 }), ['bad: Only 1 left']);
  assert.deepEqual(texts({ stock: 5 }), ['warn: Only 5 left']);
  assert.deepEqual(texts({ stock: 12, quantity: 12 }), ['warn: Only 12 left']);
});

test('a price that changed since it was added', () => {
  assert.deepEqual(texts({ priceWas: 230 }), ['warn: ₹20 more than when you added it']);
  assert.deepEqual(texts({ priceWas: 300, saved: true }), ['good: ₹50 less than when you saved it']);
});

test('no more than there are, and never above what one order can take', () => {
  assert.equal(mostOf(line({ stock: 3 })), 3);
  assert.equal(mostOf(line({ stock: 500 })), 99);
  assert.equal(mostOf(line({ stock: null })), 99);
  assert.equal(mostOf(line({ stock: 0 })), 1, 'the number on the line can always go down to one');
});

test('what the list price would have cost more', () => {
  assert.equal(savingOf(line({ mrp: 300 })), 100);
  assert.equal(savingOf(line({ mrp: 200 })), 0);
  assert.equal(savingOf(line()), 0);
});

test('one sentence for what stops the cart', () => {
  assert.equal(blockedText([line()]), '');
  assert.equal(blockedText([line({ problem: 'out_of_stock' }), line()]), 'One item can’t be ordered now. Delete it or save it for later to go on.');
  assert.equal(blockedText([line({ problem: 'too_few', stock: 1 })]), 'Only 1 of Basmati rice is left. Lower the number to go on.');
  assert.equal(blockedText([line({ problem: 'gone' }), line({ problem: 'too_few' })]), '2 items can’t be ordered as they are. Change them to go on.');
});

test('checkout lists the items by the delivery they come in', () => {
  const items = [{ product_id: 'p1' }, { product_id: 'p2' }, { product_id: 'p3' }];
  const { parts, rest } = shipments(items, [
    { seller_id: 'A', delivery_type: 'same_day', fee: 20, product_ids: ['p1'] },
    { seller_id: 'B', delivery_type: 'standard', fee: 0, by: '2026-12-28T06:30:00.000Z', product_ids: ['p2'] },
  ]);
  assert.deepEqual(parts.map((p) => [p.title, p.fee, p.items.length]), [['Today, from a shop nearby', 20, 1], ['Standard delivery, by Mon 28 Dec', 0, 1]]);
  assert.deepEqual(rest, [items[2]]);
  assert.deepEqual(shipments(items, undefined), { parts: [], rest: items }, 'an older server says nothing about it');
});
