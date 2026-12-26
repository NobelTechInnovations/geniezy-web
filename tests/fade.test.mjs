/**
 * The soft change from page to page.
 * Run: cd web/buyer-website && node --test tests/fade.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fadeIn } from '../app/shared/fade.js';

test('a page fades in; not for people who asked for less movement, and never on an old browser', () => {
  const calls = []; const el = { animate: (...a) => calls.push(a) };
  fadeIn(el, { reduced: true }); fadeIn({}, { reduced: false });
  assert.deepEqual(calls, []);
  fadeIn(el, { reduced: false });
  assert.deepEqual(calls, [[[{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }]]);
});
