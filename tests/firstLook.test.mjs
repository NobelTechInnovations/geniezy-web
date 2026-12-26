/**
 * The product page's grey shape already carries the photo and the name the server knows.
 * Run: cd web/buyer-website && node --test tests/firstLook.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstLook } from '../app/shared/firstLook.js';
import { read } from './files.mjs';

const soap = { title: 'Fresh Soap – 125 g', main_image: 'soap.png', sku: 'S-1', price: 40 };
const shirt = {
  title: 'Crew T-Shirt (S, Black)', main_image: 'shirt.png', sku: 'T-SB',
  selected_combination: { sku: 'T-SB', imageUrl: ['black.png', 'black-back.png'] },
  variations: [{ sku: 'T-SB', image: ['black.png'] }, { sku: 'T-MW', image: ['white.png'] }, { sku: 'T-LR', image: [] }],
};

test('the photo and the name; never the price, it may have changed since', () => {
  assert.deepEqual(firstLook(soap), { title: 'Fresh Soap – 125 g', photo: 'soap.png' });
  assert.deepEqual(firstLook(soap, 'SNPZ-1'), { title: 'Fresh Soap – 125 g', photo: 'soap.png' }); // a card's link names the seller's code
});

test('options: the photo the page will open on', () => {
  assert.deepEqual(firstLook(shirt), { title: 'Crew T-Shirt (S, Black)', photo: 'black.png' });
  assert.deepEqual(firstLook(shirt, 'T-SB'), { title: 'Crew T-Shirt (S, Black)', photo: 'black.png' });
  assert.deepEqual(firstLook(shirt, 'T-MW'), { title: '', photo: 'white.png' }); // its name has its own size and colour: not known here
  assert.deepEqual(firstLook(shirt, 'T-LR'), { title: '', photo: 'shirt.png' }); // no photo of its own
  assert.deepEqual(firstLook(shirt, 'gone'), { title: 'Crew T-Shirt (S, Black)', photo: 'black.png' }); // the server opens on its own pick
});

test('nothing known, or no photo: the grey shape as before', () => {
  assert.equal(firstLook(null), null);
  assert.equal(firstLook({ title: 'Soap' }), null);
});

test('the photo is asked for in the same width as in the page, so it is not loaded twice', () => {
  assert.match(read('app/components/product-detail/ProductSkeleton.jsx'), /sizes=\{LARGE_SIZES\}/);
  assert.match(read('app/components/product-detail/ProductGallerySection.js'), /sizes=\{LARGE_SIZES\}/);
});
