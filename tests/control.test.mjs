import test from 'node:test';
import assert from 'node:assert/strict';
import { cartStop, closedIn, noticeHref, noticesToShow, staysOpen, webSections } from '../app/shared/control.js';

const NOW = Date.parse('2026-12-25T10:00:00Z');
const rain = { text: 'Heavy rain. You can order again today at 4 pm.', opens_at: '2026-12-25T10:30:00Z' };
const control = (closed) => ({ closed: { all: null, shop: null, same_day: null, cafe: null, ...closed } });
const quote = [{ seller_id: 's1', delivery_type: 'same_day', product_ids: ['milk'] }, { seller_id: 's2', delivery_type: 'standard', product_ids: ['lamp'] }];

test('open unless staff closed it, and again once its time comes', () => {
  assert.equal(closedIn(null, 'shop', NOW), null);
  assert.equal(closedIn({}, 'shop', NOW), null, 'a server that doesn’t know this yet');
  assert.equal(closedIn(control({ shop: rain }), 'shop', NOW), rain);
  assert.equal(closedIn(control({ shop: rain }), 'shop', NOW + 3600e3), null);
  assert.ok(closedIn(control({ shop: { text: 'Closed.', opens_at: null } }), 'shop', NOW));
});

test('ordering closed stops the whole cart; same-day delivery closed only what a shop nearby brings', () => {
  assert.equal(cartStop(control({}), ['milk', 'lamp'], quote, NOW), null);
  assert.deepEqual(cartStop(control({ shop: rain, same_day: rain }), ['milk', 'lamp'], quote, NOW), { text: rain.text, waits: ['milk', 'lamp'], partly: false });
  assert.deepEqual(cartStop(control({ same_day: rain }), ['milk', 'lamp'], quote, NOW), { text: rain.text, waits: ['milk'], partly: true });
  assert.deepEqual(cartStop(control({ same_day: rain }), ['milk'], quote, NOW), { text: rain.text, waits: ['milk'], partly: false });
  assert.equal(cartStop(control({ same_day: rain }), ['lamp'], quote, NOW), null);
  assert.equal(cartStop(control({ same_day: rain }), ['milk'], null, NOW), null, 'a guest’s cart: checkout says it');
});

test('a hidden notice stays hidden until staff change its words', () => {
  const notices = [{ id: 'n1', text: 'Hello' }, { id: 'n2', text: 'Holi hours' }];
  assert.deepEqual(noticesToShow({ notices }, ['n1:Hello']).map((n) => n.id), ['n2']);
  assert.deepEqual(noticesToShow({ notices }, ['n1:Hello, old']).map((n) => n.id), ['n1', 'n2']);
  assert.deepEqual(noticesToShow(null, []), []);
});

test('where a notice leads; what only the app has leads nowhere here', () => {
  assert.equal(noticeHref({ kind: 'search', value: 'dry fruits' }), '/search?q=dry%20fruits');
  assert.equal(noticeHref({ kind: 'url', value: 'https://oykloom.test/x' }), 'https://oykloom.test/x');
  assert.equal(noticeHref({ kind: 'url', value: 'javascript:alert(1)' }), null);
  assert.match(noticeHref({ kind: 'category', value: 'a'.repeat(24) }), new RegExp('a{24}'));
  for (const kind of ['none', 'cafe', 'offer']) assert.equal(noticeHref({ kind, value: '' }), null);
  assert.equal(noticeHref(undefined), null);
});

test('while the whole shop is closed, orders, help, the account and the policies stay', () => {
  for (const path of ['/orders', '/orders/abc', '/returns', '/complaints/1', '/account/addresses', '/help', '/policies/privacy', '/login', '/order-success', '/delete-account']) assert.equal(staysOpen(path), true, path);
  for (const path of ['/', '/cart', '/checkout', '/gspin/P1', '/search', '/wishlist', '/gift-card', '/orderslike']) assert.equal(staysOpen(path), false, path);
});

test('the home shows everything unless staff switched a part off', () => {
  assert.deepEqual(webSections(null), { slides: true, cards: true, mosaic: true });
  assert.deepEqual(webSections({ sections: ['cards'] }), { slides: false, cards: true, mosaic: false });
});
