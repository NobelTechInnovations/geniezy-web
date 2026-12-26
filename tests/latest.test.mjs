/**
 * Only the newest search counts.
 * Run: cd web/buyer-website && node --test tests/latest.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLatest } from '../app/shared/latest.js';
import { read } from './files.mjs';

const later = (ms, answer) => new Promise((ok) => { setTimeout(() => ok(answer), ms); });

test('a new search cancels the one before, and its late answer changes nothing', async () => {
  const latest = createLatest(); let cancelled = false;
  const old = latest((signal) => { signal.addEventListener('abort', () => { cancelled = true; }); return later(20, 'mil'); });
  const now = latest(async () => 'milk');
  assert.deepEqual([await now, await old, cancelled], ['milk', undefined, true]);
});

test('a cancelled one that breaks off with an error is no error; a real one is', async () => {
  const latest = createLatest();
  const old = latest((signal) => new Promise((_, no) => { signal.addEventListener('abort', () => no(new Error('canceled'))); }));
  const now = latest(async () => { throw new Error('offline'); });
  await assert.rejects(now, /offline/);
  assert.equal(await old, undefined);
});

test('stop: the page is left, or the box was emptied', async () => {
  const latest = createLatest();
  const old = latest(() => later(5, 'mil'));
  latest.stop();
  assert.equal(await old, undefined);
  assert.equal(await latest(async () => 'rice'), 'rice');
});

test('no call of the site waits for ever; photos may take longer', () => {
  const api = read('app/redux/services/apiService.js');
  assert.match(api, /axios\.create\(\{[^}]*timeout: 15_?000/);
  assert.match(api, /'return-photos'\), form,[^;]*timeout: 60_?000/);
});
