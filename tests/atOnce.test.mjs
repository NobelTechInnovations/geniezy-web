/**
 * What a tap shows at once, and takes back when the shop says no.
 * Run: cd web/buyer-website && node --test tests/atOnce.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createComing, createSwitch } from '../app/shared/atOnce.js';

const tick = () => new Promise((ok) => { setTimeout(ok, 5); });

test('the heart turns at once, and back when the server refuses', async () => {
  const seen = [];
  const heart = createSwitch({ on: false, show: (v) => seen.push(v), send: async () => { throw new Error('no'); }, failed: () => seen.push('sorry') });
  const done = heart.flip();
  assert.deepEqual(seen, [true]);
  await done;
  assert.deepEqual(seen, [true, false, 'sorry']);
});

test('three quick taps end as the last one wished, with one call', async () => {
  let server = false; let calls = 0;
  const heart = createSwitch({ on: false, show: () => {}, failed: assert.fail, send: async () => { calls += 1; server = !server; await tick(); return server; } });
  await Promise.all([heart.flip(), heart.flip(), heart.flip()]);
  assert.deepEqual([server, heart.on, calls], [true, true, 1]);
});

test('a change of mind while the first call is on its way is sent after it', async () => {
  let server = false; let calls = 0;
  const heart = createSwitch({ on: false, show: () => {}, failed: assert.fail, send: async () => { calls += 1; server = !server; await tick(); return server; } });
  await Promise.all([heart.flip(), heart.flip()]);
  assert.deepEqual([server, heart.on, calls], [false, false, 2]);
});

test('changed on another device meanwhile: it still ends as this tap wished', async () => {
  let server = true; // saved elsewhere, this page doesn't know
  const heart = createSwitch({ on: false, show: () => {}, failed: assert.fail, send: async () => { server = !server; return server; } });
  await heart.flip();
  assert.deepEqual([server, heart.on], [true, true]);
});

test('a server that never switches is not asked for ever', async () => {
  const seen = []; let calls = 0;
  const heart = createSwitch({ on: false, show: (v) => seen.push(v), send: async () => { calls += 1; return false; }, failed: () => seen.push('sorry') });
  await heart.flip();
  assert.deepEqual([seen, calls], [[true, false, 'sorry'], 2]);
});

test('it says once what is true now, when the shop has answered', async () => {
  let server = false; const said = [];
  const heart = createSwitch({ on: false, show: () => {}, failed: assert.fail, done: (on) => said.push(on), send: async () => { await tick(); server = !server; return server; } });
  await Promise.all([heart.flip(), heart.flip(), heart.flip()]);
  assert.deepEqual(said, [true]);
  await heart.flip();
  assert.deepEqual(said, [true, false]);
});

for (const [how, send] of [['took it', async () => { await tick(); return true; }], ['refused', async () => { await tick(); throw new Error('no'); }]]) {
  test(`after the page is left nothing is shown or said any more (the shop ${how})`, async () => {
    const seen = [];
    const heart = createSwitch({ on: false, show: (v) => seen.push(v), send, failed: () => seen.push('sorry'), done: () => seen.push('added') });
    const answered = heart.flip(); heart.leave(); await answered;
    assert.deepEqual(seen, [true]);
  });
}

test('the number on the cart counts what is on its way, until the shop has answered', async () => {
  const told = [];
  const coming = createComing((what) => told.push(`${what} ${coming.count}`));
  const added = coming.during(2, async () => { await tick(); return { success: true }; });
  assert.deepEqual(told, ['coming 2']);
  assert.deepEqual(await added, { success: true });
  assert.deepEqual(told, ['coming 2', 'in 0']);
});

test('a refusal, or no connection, takes it off the number again', async () => {
  const told = [];
  const coming = createComing((what) => told.push(`${what} ${coming.count}`));
  const both = [coming.during(3, async () => ({ success: false, message: 'Only 2 left' })), coming.during(1, async () => { throw new Error('offline'); })];
  assert.equal(coming.count, 4);
  await Promise.allSettled(both);
  assert.equal(coming.count, 0);
  assert.deepEqual(told.map((t) => t.split(' ')[0]), ['coming', 'coming', 'back', 'back']);
});
