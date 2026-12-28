import assert from 'node:assert/strict';
import { test } from 'node:test';
import { payRows, pickedRow } from '../app/checkout/ways.js';

// As buyer-service answers GET /v1/shop/payments/methods.
const WAYS = [{ id: 'upi' }, { id: 'card' }, { id: 'netbanking' }, { id: 'wallet', names: ['AmazonPay', 'Paytm'], more: true }, { id: 'emi', min: 2500 }, { id: 'paylater', names: ['LazyPay'] }];
const all = { cod: true, payu: true, payu_ways: WAYS };
const bill = (toPay, codMax = 20000) => ({ toPay, codMax, codTooBig: toPay > codMax });
const titles = (rows) => rows.map((r) => r.title);

test('every way the shop can take has its own row, cash on delivery last', () => {
  const rows = payRows({ methods: all, bill: bill(3000) });
  assert.deepEqual(titles(rows), ['UPI', 'Credit or debit card', 'Net banking', 'Wallet', 'EMI', 'Pay later', 'Cash on delivery']);
  assert.ok(rows.every((r) => !r.off && r.text));
  assert.equal(rows.find((r) => r.id === 'wallet').text, 'AmazonPay, Paytm and more.');
  assert.equal(rows.find((r) => r.id === 'paylater').text, 'LazyPay.');
  assert.equal(rows.at(-1).text, 'Pay ₹3,000 when your order arrives.');
});

test('EMI under its smallest amount can’t be picked and says from which amount', () => {
  const emi = payRows({ methods: all, bill: bill(812) }).find((r) => r.id === 'emi');
  assert.equal(emi.off, true);
  assert.equal(emi.text, 'For orders from ₹2,500.');
});

test('PayU hasn’t said what it takes: one row for all of it', () => {
  for (const payu_ways of [null, undefined, []]) assert.deepEqual(titles(payRows({ methods: { ...all, payu_ways }, bill: bill(100) })), ['Pay online', 'Cash on delivery']);
});

test('UPI missing in PayU’s answer: the last online row leads to PayU’s whole page', () => {
  const rows = payRows({ methods: { ...all, payu_ways: [{ id: 'card' }, { id: 'other' }] }, bill: bill(100) });
  assert.deepEqual(titles(rows), ['Credit or debit card', 'UPI or another way', 'Cash on delivery']);
});

test('a way this page doesn’t know is left out', () => {
  assert.deepEqual(titles(payRows({ methods: { ...all, payu_ways: [{ id: 'upi' }, { id: 'crypto' }, { id: 'constructor' }] }, bill: bill(100) })), ['UPI', 'Cash on delivery']);
});

test('cash over the limit can’t be picked while there is another way', () => {
  const cash = payRows({ methods: all, bill: bill(25000) }).at(-1);
  assert.equal(cash.off, true);
  assert.equal(cash.text, 'For orders up to ₹20,000. Please pay online.');
  const only = payRows({ methods: { cod: true, payu: false }, bill: bill(25000) });
  assert.equal(only.length, 1);
  assert.equal(only[0].off, false); // the server explains
});

test('the way used last comes first and says with what, unless this order can’t use it', () => {
  const used = [{ way: 'card', detail: 'Credit card ending 2346' }, { way: 'upi' }];
  const rows = payRows({ methods: all, bill: bill(3000), used });
  assert.deepEqual(titles(rows).slice(0, 3), ['Credit or debit card', 'UPI', 'Net banking']);
  assert.deepEqual([rows[0].last, rows[0].text], [true, 'Credit card ending 2346']);
  assert.equal(pickedRow(rows, '').id, 'card');
  assert.equal(rows.filter((r) => r.last).length, 1);
  assert.equal(pickedRow(payRows({ methods: all, bill: bill(3000), used: [{ way: 'cod', detail: '' }] }), '').id, 'cod');
  assert.equal(pickedRow(payRows({ methods: all, bill: bill(25000), used: [{ way: 'cod' }] }), '').id, 'upi');
});

test('no cash on delivery: only the online ways', () => {
  assert.deepEqual(titles(payRows({ methods: { cod: false, payu: true, payu_ways: [{ id: 'upi' }] }, bill: bill(100) })), ['UPI']);
});

test('the first way is chosen; the buyer’s choice stays while it can be used', () => {
  const rows = payRows({ methods: all, bill: bill(3000) });
  assert.equal(pickedRow(rows, '').id, 'upi');
  assert.equal(pickedRow(rows, 'cod').id, 'cod');
  assert.equal(pickedRow(payRows({ methods: all, bill: bill(25000) }), 'cod').id, 'upi');
  assert.equal(pickedRow(payRows({ methods: all, bill: bill(100) }), 'emi').id, 'upi');
  assert.equal(pickedRow([], 'cod'), null);
});
