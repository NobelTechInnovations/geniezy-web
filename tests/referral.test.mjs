import test from 'node:test';
import assert from 'node:assert/strict';
import { noteRef, savedRef } from '../app/shared/referral.js';

const DAY = 86400e3;
const NOW = Date.parse('2026-12-20T10:00:00Z');
const storage = (seed = {}) => {
  const data = new Map(Object.entries(seed));
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: (k) => data.delete(k) };
};

test('opening an affiliate link keeps its code and when it was opened', () => {
  const s = storage();
  assert.equal(noteRef('?ref=asha-2024&p_sku=A', s, NOW), 'ASHA2024');
  assert.deepEqual(savedRef(s, NOW + DAY), { ref: 'ASHA2024', ref_at: '2026-12-20T10:00:00.000Z' });
});

test('a page without a code changes nothing', () => {
  const s = storage();
  noteRef('?ref=ASHA2024', s, NOW);
  assert.equal(noteRef('?q=rice', s, NOW + DAY), null);
  assert.equal(savedRef(s, NOW + DAY).ref, 'ASHA2024');
});

test('a reload in the same visit is not a second click, and does not restart the time', () => {
  const s = storage();
  noteRef('?ref=ASHA2024', s, NOW);
  assert.equal(noteRef('?ref=ASHA2024', s, NOW + 5 * 60e3), null);
  assert.equal(savedRef(s, NOW).ref_at, '2026-12-20T10:00:00.000Z');
});

test('the same link opened again later counts and starts the time again', () => {
  const s = storage();
  noteRef('?ref=ASHA2024', s, NOW);
  assert.equal(noteRef('?ref=ASHA2024', s, NOW + DAY), 'ASHA2024');
  assert.equal(savedRef(s, NOW + DAY).ref_at, '2026-12-21T10:00:00.000Z');
});

test('the last link opened is the one that counts', () => {
  const s = storage();
  noteRef('?ref=ASHA2024', s, NOW);
  assert.equal(noteRef('?ref=RAVI7788', s, NOW + 60e3), 'RAVI7788');
  assert.equal(savedRef(s, NOW + 60e3).ref, 'RAVI7788');
});

test('too short to be a code, or an old one, is not sent with the order', () => {
  const s = storage();
  assert.equal(noteRef('?ref=A1', s, NOW), null);
  assert.deepEqual(savedRef(s, NOW), {});
  noteRef('?ref=ASHA2024', s, NOW);
  assert.equal(savedRef(s, NOW + 89 * DAY).ref, 'ASHA2024'); // staff can set the window to 90 days; the server decides
  assert.deepEqual(savedRef(s, NOW + 91 * DAY), {});
});

test('a browser that blocks storage still counts the click, and the shop goes on', () => {
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
  assert.equal(noteRef('?ref=ASHA2024', blocked, NOW), 'ASHA2024');
  assert.deepEqual(savedRef(blocked, NOW), {});
  assert.deepEqual(savedRef(storage({ oykloom_ref: 'not json' }), NOW), {});
});

test('no storage at all (blocked by the browser) is like blocked storage', () => {
  assert.equal(noteRef('?ref=ASHA2024', null, NOW), 'ASHA2024');
  assert.deepEqual(savedRef(null, NOW), {});
});

test('an old link is deleted from the device on the next page opened', () => {
  const s = storage();
  noteRef('?ref=ASHA2024', s, NOW);
  noteRef('', s, NOW + 89 * DAY);
  assert.ok(s.getItem('oykloom_ref'));
  noteRef('', s, NOW + 91 * DAY);
  assert.equal(s.getItem('oykloom_ref'), null);
});
