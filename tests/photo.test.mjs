/**
 * Photos in the size they are shown.
 * Run: cd web/buyer-website && node --test tests/photo.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { photoSet, originalPhoto } from '../app/shared/photo.js';
import { files, read } from './files.mjs';

const P = 'https://api.test.local/img/480/AbCdEfGhIjKlMnOp/cdn.test.local%2Fa%2520b.jpg';

test('one of our photos comes in six widths', () => {
  const { src, srcSet } = photoSet(P);
  const set = srcSet.split(', ');
  assert.equal(src, P);
  assert.deepEqual(set.map((s) => s.split(' ')[1]), ['160w', '320w', '480w', '720w', '1080w', '1600w']);
  assert.equal(set[0], `${P.replace('/480/', '/160/')} 160w`);
});

test('any other picture stays as it is', () => {
  assert.deepEqual(photoSet('https://x.test/a.jpg'), { src: 'https://x.test/a.jpg' });
  assert.deepEqual(photoSet('https://x.test/img/480/short/a.jpg'), { src: 'https://x.test/img/480/short/a.jpg' });
});

test('when ours fails, the original is asked for', () => {
  assert.equal(originalPhoto(P), 'https://cdn.test.local/a%20b.jpg');
  assert.equal(originalPhoto('https://x.test/a.jpg'), 'https://x.test/a.jpg');
  const broken = P.replace('%2520', '%ZZ');
  assert.equal(originalPhoto(broken), broken);
});

test('every picture on the site says when it loads', () => {
  const bad = files('app').flatMap((f) => (read(f).match(/<img\s[\s\S]*?\/>/g) || []).filter((t) => !/loading=/.test(t)).map(() => f));
  assert.deepEqual(bad, []);
});

test('every photo says how wide it is shown, else a phone loads the largest one', () => {
  const bad = files('app').flatMap((f) => (read(f).match(/<S3Image\s[\s\S]*?\/>/g) || []).filter((t) => !/\ssizes=/.test(t)).map(() => f));
  assert.deepEqual(bad, []);
});
