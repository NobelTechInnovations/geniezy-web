/**
 * What a page says while it loads, when it can't, and after a crash.
 * Run: cd web/buyer-website && node --test tests/states.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';

for (const page of ['returns', 'account/complaints', 'orders', 'orders/[orderId]', 'wishlist', 'order-success']) {
  test(`${page}: when it can't load, there is a way on`, () => assert.match(read(`app/${page}/page.js`), /<LoadProblem[^>]*onRetry=\{/));
}

test('a product that did not load can be tried again, and the reason is never a program\'s own words', () => {
  const page = read('app/gspin/[productId]/[slug]/GspinPage.js');
  assert.match(page, /window\.location\.reload\(\)/);
  assert.doesNotMatch(page, /setError\([^;]*error\.message/); // "timeout of 15000ms exceeded"
});

test('the order page shows its shape while it loads', () => assert.match(read('app/order-success/page.js'), /<Skeleton/));

test('a crash has its own page, with another try and a way home, also when the header is what crashed', () => {
  const page = read('app/error.js');
  assert.match(page, /window\.location\.reload\(\)/); // reset() would draw the same page again: no help when a file or an answer is missing
  assert.match(page, /href="\/"/);
  assert.match(read('app/global-error.js'), /<html[\s\S]*<PageCrashed/);
});
