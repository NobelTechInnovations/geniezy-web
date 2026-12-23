import test from 'node:test';
import assert from 'node:assert/strict';
import { fitWithin, pickupPlan, returnIsLive, returnNow, returnStage, returnSteps } from '../app/shared/returns.js';

const NOW = new Date('2026-12-23T06:00:00Z'); // 11:30 am in India
const asked = (rr = {}, over = {}) => ({
  status: 'return_requested', delivery_type: 'same_day', payment: { method: 'payu', status: 'paid' },
  return_request: { reason: 'damaged', amount: 250, decision: null, items: [], ...rr }, ...over,
});
const approved = (pickup, rr = {}) => asked({ decision: 'approved', pickup, ...rr }, { status: 'return_in_process' });
const labels = (o) => returnSteps(o).map((s) => s.label);
const reached = (o) => returnSteps(o).filter((s) => s.done).at(-1)?.label;

test('a return goes from asked to refunded, one step at a time', () => {
  const steps = [
    [asked(), 'requested', 'Requested'],
    [approved({ by: 'driver', attempt: 1, stage: 'searching' }), 'approved', 'Approved'],
    [approved({ by: 'driver', attempt: 1, stage: 'assigned', driver: { name: 'Ravi' } }), 'pickup', 'Approved'],
    [approved({ by: 'driver', attempt: 1, stage: 'collected' }), 'collected', 'Item picked up'],
    [asked({ decision: 'approved', received_at: NOW }, { status: 'returned' }), 'received', 'Item picked up'],
    [asked({ decision: 'approved' }, { status: 'returned', refunds: [{ reason: 'return', status: 'initiated' }] }), 'refund_started', 'Refund started'],
    [asked({ decision: 'approved' }, { status: 'refunded', refunds: [{ reason: 'return', status: 'processed' }] }), 'refunded', 'Refunded'],
  ];
  for (const [o, key, step] of steps) {
    assert.equal(returnStage(o).key, key);
    assert.equal(reached(o), step, key);
  }
});

test('nothing to send back: no pickup step', () => {
  const o = asked({ reason: 'missing_item', decision: 'approved', received_at: NOW, pickup: { by: 'none' } }, { status: 'returned', refunds: [{ reason: 'return', status: 'initiated' }] });
  assert.deepEqual(labels(o), ['Requested', 'Approved', 'Refund started', 'Refunded']);
  assert.equal(reached(o), 'Refund started');
});

test('a refund for a missing item is not a return', () => {
  assert.equal(returnStage({ status: 'delivered', refunds: [{ reason: 'missing_item', status: 'processed' }] , refund_info: { reason: 'missing_item', status: 'processed' } }), null);
  assert.equal(returnStage({ status: 'cancelled', refund_info: { reason: 'cancellation', status: 'initiated' } }).key, 'refund_started');
});

test('the code for the delivery partner shows while one is being found or on the way', () => {
  const looking = returnNow(approved({ by: 'driver', attempt: 1, stage: 'searching', code: '4821' }), NOW);
  assert.match(looking.title, /finding a delivery partner/i);
  assert.equal(looking.code, '4821');
  assert.match(looking.text, /only when you hand over the item/i);
  const coming = returnNow(approved({ by: 'driver', attempt: 1, stage: 'assigned', code: '4821', driver: { name: 'Ravi', phone: '98765' } }), NOW);
  assert.equal(coming.title, 'Ravi is coming to collect it');
  assert.deepEqual(coming.driver, { name: 'Ravi', phone: '98765' });
  const gone = returnNow(approved({ by: 'driver', attempt: 1, stage: 'collected', driver: { name: 'Ravi' } }), NOW);
  assert.equal(gone.title, 'Ravi has the item');
  assert.equal(gone.code, null);
});

test('when the next one comes, in Indian time', () => {
  const later = returnNow(approved({ by: 'driver', attempt: 1, stage: 'waiting', next_try_at: '2026-12-24T03:30:00Z' }), NOW);
  assert.match(later.title, /from 9:00 am, 24 Dec/);
  const again = returnNow(approved({ by: 'driver', attempt: 2, stage: 'waiting', reason: 'customer_unreachable', next_try_at: '2026-12-23T09:00:00Z' }), NOW);
  assert.match(again.title, /from 2:30 pm, 23 Dec/);
  assert.match(again.text, /could not reach you/);
  assert.match(returnNow(approved({ by: 'driver', attempt: 1, stage: 'waiting', next_try_at: '2026-12-23T05:59:00Z' }), NOW).title, /finding a delivery partner/i);
});

test('a person decides after a failed check', () => {
  const o = approved({ by: 'driver', attempt: 1, stage: 'not_collected', reason: 'check_failed' }, { review: { reason: 'check_failed', text: 'The item did not pass the check at your door', at: NOW } });
  assert.equal(returnStage(o).key, 'review');
  assert.match(returnNow(o, NOW).text, /The item did not pass the check at your door\. Oykloom looks at it/);
  assert.equal(returnNow(o, NOW).code, null);
});

test('the shop collects it itself, or has not answered yet', () => {
  assert.match(returnNow(approved({ by: 'seller', stage: null }), NOW).title, /shop arranges the pickup/i);
  assert.match(returnNow(asked(), NOW).title, /shop is checking your request/i);
});

test('kept after all', () => {
  assert.match(returnNow(asked({ cancel_asked_at: NOW }), NOW).title, /asked to keep it/i);
  const kept = asked({ decision: 'cancelled' }, { status: 'return_rejected' });
  assert.equal(returnStage(kept).key, 'cancelled');
  assert.equal(returnSteps(kept).length, 0);
  assert.match(returnNow(kept, NOW).title, /You kept the item/);
});

test('not accepted: the reason and no steps', () => {
  const o = asked({ decision: 'rejected', note: 'Used' }, { status: 'return_rejected' });
  assert.equal(returnStage(o).key, 'rejected');
  assert.match(returnNow(o, NOW).text, /Used/);
});

test('nothing more to tell once the item is back', () => {
  assert.equal(returnNow(asked({ decision: 'approved', received_at: NOW }, { status: 'returned' }), NOW), null);
  assert.equal(returnNow({ status: 'delivered' }, NOW), null);
});

test('the order page looks again by itself only while something can still change', () => {
  assert.equal(returnIsLive(asked()), true);
  assert.equal(returnIsLive(approved({ by: 'driver', attempt: 1, stage: 'collected' })), true);
  assert.equal(returnIsLive(asked({ decision: 'approved' }, { status: 'returned' })), false);
  assert.equal(returnIsLive({ status: 'delivered' }), false);
});

test('what the buyer is told before asking', () => {
  const options = { return_driver_pickup: true, no_pickup_reasons: ['missing_item'], refund_days: 7 };
  const sameDay = { delivery_type: 'same_day' };
  assert.match(pickupPlan(sameDay, 'damaged', options), /delivery partner collects it at your door/i);
  assert.match(pickupPlan(sameDay, 'missing_item', options), /nothing to send back/i);
  assert.match(pickupPlan({ delivery_type: 'standard' }, 'damaged', options), /seller arranges the pickup/i);
  assert.match(pickupPlan(sameDay, 'damaged', { ...options, return_driver_pickup: false }), /seller arranges the pickup/i);
  assert.match(pickupPlan(sameDay, 'damaged', options), /within 7 days/);
});

test('a photo is made smaller, never larger, before it is sent', () => {
  assert.deepEqual(fitWithin(4000, 3000, 1600), [1600, 1200]);
  assert.deepEqual(fitWithin(900, 1200, 1600), [900, 1200]);
  assert.deepEqual(fitWithin(3000, 4000, 1600), [1200, 1600]);
});
