/**
 * What keeps a page from jumping while it loads. The real check is in the main
 * repository (tests/screens, in a browser); these keep what it found from coming back.
 * Run: cd web/buyer-website && node --test tests/steady.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';

test('a list keeps a full screen of height, so the footer is not seen and pushed away again', () => {
  for (const f of ['components/listing/ListingView.js', 'components/listing/GroceryView.js', 'gc/[category-slug]/page.js', 'search/page.js']) {
    assert.match(read(`app/${f}`), /min-h-screen/, f);
  }
});

test('cart: "Proceed to buy" comes right after the items, before the suggestions that load later', () => {
  const page = read('app/cart/page.js');
  const at = (what) => { const i = page.indexOf(what); assert.notEqual(i, -1, what); return i; };
  assert.ok(at('id="saved-title"') < at('aria-label="Order summary"'));
  assert.ok(at('aria-label="Order summary"') < at('<RecommendationRail'));
});

test('cart: on a phone the grey page has no box, because how many items come above it is not known yet', () => {
  const grey = read('app/cart/page.js').match(/if \(loading\) \{[\s\S]*?\n  \}/)[0];
  assert.match(grey, /<aside className="[^"]*\bhidden\b[^"]*\blg:block\b/);
});

test('home: the row of departments has its place before the departments are there', () => {
  const page = read('app/components/home/HomePage.js');
  assert.match(page, /<Departments[^>]*loading=\{loading\}/);
});
