import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adRequest, categoryWords, clearOfBars, outOfDate, readAds, viewCounter, visitorId } from '../app/shared/oyklaneAds.js';

const AD = {
  id: 'a1', headline: 'Fresh masala from Rajasthan', text: 'Ground to order', description: 'Long text', advertiser: 'Sukirti', displayUrl: 'sukirti.example',
  cta: 'Shop now', image: 'https://cdn.example/a.jpg', images: { square: 'https://cdn.example/s.jpg', landscape: 'https://cdn.example/l.jpg' },
  clickUrl: 'https://ads-api.oyklane.com/v1/network/click/a1', impressionUrl: 'https://ads-api.oyklane.com/v1/network/imp/a1', viewableUrl: 'https://ads-api.oyklane.com/v1/network/view/a1',
};

test('the request carries the unit, a visitor number, the category, the page and the width, and nothing else', () => {
  const body = adRequest({ unit: 'UNIT-AAAA1111', visitor: 'v-1', words: ' Powdered Spices  & Masala ', url: 'https://shop.example/gspin/AB12/masala?ref=ASHA2024&lat=26.9#reviews', width: 390.4 });
  assert.deepEqual(body, { u: 'UNIT-AAAA1111', v: 'v-1', kw: 'Powdered Spices & Masala', url: 'https://shop.example/gspin/AB12/masala', vw: 390 });
});

test('what the visitor typed is sent only when they allowed personalisation', () => {
  const ask = { unit: 'UNIT-AAAA1111', visitor: 'v-1', words: 'Grocery', query: 'sharbati atta 5kg', url: 'https://shop.example/search?q=sharbati+atta+5kg', width: 1200 };
  assert.equal(adRequest(ask).kw, 'Grocery');
  assert.equal(adRequest({ ...ask, personal: true }).kw, 'sharbati atta 5kg');
  assert.ok(!JSON.stringify(adRequest(ask)).includes('atta'), 'not in the page address either');
  assert.equal(adRequest({ ...ask, words: 'x'.repeat(500) }).kw.length, 120);
});

test('only ads we can draw ourselves are kept, at most four', () => {
  const { impressionUrl, viewableUrl, clickUrl } = AD;
  assert.deepEqual(readAds({ format: 'native_feed', ads: [AD] }), [{
    id: 'a1', headline: 'Fresh masala from Rajasthan', text: 'Ground to order', advertiser: 'Sukirti', site: 'sukirti.example', cta: 'Shop now',
    image: 'https://cdn.example/s.jpg', clickUrl, impressionUrl, viewableUrl,
  }]);
  assert.deepEqual(readAds({ ads: [{ ...AD, markup: { html: '<b>x</b>' } }] }), [], 'outside code never runs on our pages');
  assert.deepEqual(readAds({ ads: [{ ...AD, trackers: ['https://tracker.example/p'] }] }), [], 'nor does an outside tracker hear about our visitors');
  assert.equal(readAds({ ads: [{ ...AD, trackers: [] }] }).length, 1);
  assert.deepEqual(readAds({ ads: [{ ...AD, clickUrl: 'javascript:alert(1)' }, { ...AD, clickUrl: 'http://ads-api.oyklane.com/x' }, { ...AD, headline: ' ' }] }), []);
  assert.equal(readAds({ ads: [{ ...AD, images: null }] })[0].image, 'https://cdn.example/a.jpg');
  assert.equal(readAds({ ads: [{ ...AD, images: null, image: 'data:text/html,x' }] })[0].image, '');
  assert.equal(readAds({ ads: Array.from({ length: 9 }, (_, i) => ({ ...AD, id: `a${i}` })) }).length, 4);
  for (const odd of [null, undefined, {}, { ads: null }, { ads: [null, 'x'] }, 'nope']) assert.deepEqual(readAds(odd), []);
});

test('views are reported to Oyklane only', () => {
  const [ad] = readAds({ ads: [{ ...AD, impressionUrl: 'https://tracker.example/pixel', viewableUrl: 'http://ads-api.oyklane.com/v' }] });
  assert.equal(ad.impressionUrl, '');
  assert.equal(ad.viewableUrl, '');
});

test('a view counts once when half the card shows, and once more after it stayed for a second', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const hits = [];
  const c = viewCounter(AD, (url) => hits.push(url.split('/').at(-2)));
  c.shown(0.4);
  assert.deepEqual(hits, [], 'less than half is no view');
  c.shown(0.5);
  assert.deepEqual(hits, ['imp']);
  t.mock.timers.tick(900);
  c.shown(0.2); // scrolled away before the second was over
  t.mock.timers.tick(5000);
  assert.deepEqual(hits, ['imp']);
  c.shown(1);
  t.mock.timers.tick(1000);
  assert.deepEqual(hits, ['imp', 'view']);
  c.shown(0); c.shown(1);
  t.mock.timers.tick(5000);
  assert.deepEqual(hits, ['imp', 'view'], 'never counted twice');
});

test('a card behind the header or the phone menu is not on screen', () => {
  assert.equal(clearOfBars(' 57px', 390), '-57px 0px -56px', 'phone: header above, menu below');
  assert.equal(clearOfBars('110px', 1280), '-110px 0px 0px', 'computer: header only');
  assert.equal(clearOfBars('', 1280), '0px 0px 0px');
});

test('an ad is replaced before its links run out (views: one hour)', () => {
  const asked = Date.UTC(2026, 11, 20, 12);
  assert.equal(outOfDate(asked, asked + 5 * 60_000), false);
  assert.equal(outOfDate(asked, asked + 31 * 60_000), true);
  assert.equal(outOfDate(asked, asked + 26 * 3600_000), true);
});

test('leaving the page stops the count', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const hits = [];
  const c = viewCounter(AD, (url) => hits.push(url));
  c.shown(1);
  c.stop();
  t.mock.timers.tick(5000);
  assert.equal(hits.length, 1);
});

test('the visitor number lasts for the tab only and is not our own ID', () => {
  const data = new Map([['tab_anon_id', 'anon_ours']]);
  const s = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const id = visitorId(s);
  assert.match(id, /^[\w-]{8,64}$/);
  assert.notEqual(id, 'anon_ours');
  assert.equal(visitorId(s), id, 'same in the tab');
  assert.notEqual(visitorId({ getItem: () => null, setItem: () => {} }), id);
  assert.match(visitorId({ getItem() { throw new Error('blocked'); }, setItem() {} }), /^[\w-]{8,64}$/, 'storage blocked: still works');
});

test('a page is described by its own category and its department', () => {
  const path = [{ name: 'Grocery' }, { name: 'Spices' }, { name: 'Powdered Spices & Masala' }];
  assert.equal(categoryWords(path), 'Powdered Spices & Masala, Grocery');
  assert.equal(categoryWords([{ name: 'Grocery' }]), 'Grocery');
  assert.equal(categoryWords([]), '');
  assert.equal(categoryWords(undefined), '');
});
