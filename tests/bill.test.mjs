import test from 'node:test';
import assert from 'node:assert/strict';
import { billOf, cleanCode, firstAddress, firstBill, offerLine, orderBody, otherOffers } from '../app/checkout/bill.js';

const cart = { cart_subtotal: 480, cart_final_amount: 480, platform_fee_amount: 5, handling_fee_amount: 5, delivery_fee_amount: 10 };
const balance = { gift: 0, earned: 0, total: 0 };
const extras = (over) => ({ total: 500, offer: null, offer_error: null, offers: [], balance, balance_used: balance, to_pay: 500, covered_by_balance: false, cod_max: 20000, ...over });
const offer = { id: 'o1', title: 'Welcome', code: 'HELLO50', amount: 50, typed: true };
const address = { _id: 'a1' };

test('without offers and balance the bill is the cart and its fees', () => {
  const b = billOf({ cart, extras: null, codMax: 20000 });
  assert.deepEqual([b.total, b.toPay, b.offerOff, b.fromBalance, b.nothingToPay, b.codTooBig], [500, 500, 0, 0, false, false]);
});

test('an offer and the balance come off what is left to pay', () => {
  const b = billOf({ cart, extras: extras({ offer, balance: { gift: 100, earned: 0, total: 100 }, balance_used: { gift: 100, earned: 0, total: 100 }, to_pay: 350 }) });
  assert.deepEqual([b.total, b.offerOff, b.fromBalance, b.toPay, b.nothingToPay], [500, 50, 100, 350, false]);
});

test('a balance that covers the order leaves no way to pay to choose', () => {
  const b = billOf({ cart, extras: extras({ balance_used: { gift: 500, earned: 0, total: 500 }, to_pay: 0, covered_by_balance: true }) });
  assert.equal(b.covered, true);
  assert.equal(b.nothingToPay, true);
  assert.equal(orderBody({ address, bill: b, method: 'cod' }).payment_method, 'balance');
});

test('an offer that takes off everything leaves nothing to pay', () => {
  const b = billOf({ cart, extras: extras({ offer: { ...offer, amount: 500 }, to_pay: 0 }) });
  assert.equal(b.nothingToPay, true);
  assert.equal(orderBody({ address, bill: b, method: 'payu', code: 'HELLO50' }).payment_method, 'cod');
});

test('the cash limit is on the cash to collect, not on the whole order', () => {
  const big = { ...cart, cart_subtotal: 20980, cart_final_amount: 20980 };
  assert.equal(billOf({ cart: big, extras: null, codMax: 20000 }).codTooBig, true);
  assert.equal(billOf({ cart: big, extras: extras({ total: 21000, balance_used: { gift: 1500, earned: 0, total: 1500 }, to_pay: 19500 }) }).codTooBig, false);
  assert.equal(billOf({ cart: big, extras: null, codMax: 0 }).codTooBig, false);
});

test('the order is sent with the code typed, the balance and the affiliate link', () => {
  const bill = billOf({ cart, extras: extras({ offer, balance_used: { gift: 100, earned: 0, total: 100 }, to_pay: 350 }) });
  assert.deepEqual(orderBody({ address, bill, method: 'payu', code: 'HELLO50', ref: { ref: 'ASHA2024', ref_at: '2026-12-20T10:00:00.000Z' } }), {
    address,
    payment_method: 'payu',
    offer_code: 'HELLO50',
    use_balance: true,
    ref: 'ASHA2024',
    ref_at: '2026-12-20T10:00:00.000Z',
  });
});

test('a code the server refused is not sent: the automatic offer stays', () => {
  const bill = billOf({ cart, extras: extras({ offer: { ...offer, code: '', typed: false }, offer_error: 'This code isn’t valid or has ended.', to_pay: 450 }) });
  assert.deepEqual(orderBody({ address, bill, method: 'cod', code: 'WRONG1' }), { address, payment_method: 'cod' });
});

const auto = (id, amount, over) => ({ id, title: id, code: '', amount, fits: true, why: null, ...over });

test('the other offers: the ones that fit first, then by what they save', () => {
  const list = otherOffers(extras({
    offer: { ...auto('used', 60), typed: false },
    offers: [auto('used', 60), auto('small', 10), auto('no', 0, { fits: false, why: 'Add ₹200 more' }), { ...auto('coded', 40), code: 'SAVE40' }],
  }));
  assert.deepEqual(list.map((o) => [o.id, o.use]), [['coded', 'SAVE40'], ['small', null], ['no', null]]);
});

test('after a typed code, the best automatic offer can be taken back', () => {
  const list = otherOffers(extras({ offer: { ...offer, id: 'typed' }, offers: [auto('best', 45), auto('less', 20), { ...auto('typed', 50), code: 'HELLO50' }] }));
  assert.deepEqual(list.map((o) => [o.id, o.use]), [['best', ''], ['less', null]]);
});

test('no offers at all, or the server didn’t say: nothing to list', () => {
  assert.deepEqual(otherOffers(null), []);
  assert.deepEqual(otherOffers(extras({})), []);
});

test('a code is compared in capitals and digits only', () => {
  assert.equal(cleanCode(' hello-50 '), 'HELLO50');
  assert.equal(cleanCode('abcdefghijklmnopqrstuvwxyz').length, 16);
});

test('an offer’s conditions in one line', () => {
  assert.equal(offerLine({ min_order: 999, category_ids: ['c'], first_order_only: true, ends: '2026-12-25T18:00:00.000Z' }), 'On orders over ₹999 · selected categories · first order only · till 25 Dec');
  assert.equal(offerLine({ min_order: 0, category_ids: [], first_order_only: false, ends: null }), 'On any order');
});

const answers = { askQuote: async (id) => ({ quote: id, failed: false }), askExtras: async (ask) => ({ extras: ask, failed: false }) };

test('the checkout starts with the buyer’s default address, else their first', () => {
  assert.equal(firstAddress([{ _id: 'a' }, { _id: 'b', isDefault: true }])._id, 'b');
  assert.equal(firstAddress([{ _id: 'a' }, { _id: 'b' }])._id, 'a');
  assert.equal(firstAddress([]), null);
  assert.equal(firstAddress(undefined), null);
});

test('the page opens with the bill of that address, so nothing on it moves afterwards', async () => {
  assert.deepEqual(await firstBill({ address, ...answers }), {
    quote: { quote: 'a1', failed: false },
    extras: { extras: { address_id: 'a1', use_balance: true }, failed: false },
  });
});

test('no address yet: nothing to work out', async () => {
  assert.deepEqual(await firstBill({ address: null, askQuote: assert.fail, askExtras: assert.fail }), {});
});

test('a slow bill keeps nobody waiting: the page opens and asks itself', async () => {
  assert.deepEqual(await firstBill({ address, ...answers, askExtras: () => new Promise(() => {}), ms: 20 }), {});
});
