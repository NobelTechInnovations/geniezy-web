/**
 * One press of "Place order" is one order, however often it has to be sent.
 * Run: cd web/buyer-website && node --test tests/orderOnce.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderIds, untilAnswered } from '../app/checkout/orderOnce.js';

test('the same order keeps its id; a changed one, or the next after it was made, gets a new id', () => {
  const ids = orderIds();
  const cash = { address: { _id: 'A' }, payment_method: 'cod' };
  const first = ids.of(cash);
  assert.match(first, /^[A-Za-z0-9-]{8,40}$/);
  assert.equal(ids.of({ ...cash }), first);
  const online = ids.of({ ...cash, payment_method: 'payu' });
  assert.notEqual(online, first);
  ids.made();
  assert.notEqual(ids.of({ ...cash, payment_method: 'payu' }), online);
});

const answer = (status, data) => Object.assign(new Error(`HTTP ${status}`), { response: { status, data } });
const sends = (...replies) => {
  let n = 0;
  return { send: async () => { const r = replies[n]; n += 1; if (r instanceof Error) throw r; return r; }, times: () => n };
};
const now = { pause: async () => {} };

test('no answer, one that got cut off, or the first try still running: sent again until there is one', async () => {
  const s = sends(new Error('Network Error'), answer(502, {}), answer(409, { data: { placing: true } }), 'placed');
  assert.equal(await untilAnswered(s.send, now), 'placed');
  assert.equal(s.times(), 4);
});

test('a real “no” is shown at once', async () => {
  for (const no of [answer(400, { message: 'Cart is empty' }), answer(409, { message: 'Atta now costs ₹300', data: { price_changed: ['P1'] } }), answer(401, {}), answer(500, {}), answer(503, { message: 'Online payment is not set up yet.' })]) {
    const s = sends(no, 'placed');
    await assert.rejects(untilAnswered(s.send, now), no);
    assert.equal(s.times(), 1);
  }
});

test('it doesn’t try for ever', async () => {
  const gone = new Error('Network Error');
  const s = sends(gone, gone, gone, gone, gone, gone, gone, gone);
  await assert.rejects(untilAnswered(s.send, now), gone);
  assert.equal(s.times(), 4);
});
