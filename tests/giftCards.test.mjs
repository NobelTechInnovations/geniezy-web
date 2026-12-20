import test from 'node:test';
import assert from 'node:assert/strict';
import { amountProblem, buyBody, cardDate, cardTitle, cleanCard, cleanPhone, groupCode, paymentResult, phoneProblem } from '../app/gift-card/cards.js';

const limits = { min: 100, max: 10000, validity_days: 365 };
const card = (over) => ({
  id: 'c1', amount: 500, status: 'active', to: 'self', to_phone: null, to_name: null, from_name: 'Asha', code: 'ABCD-EFGH-JKLM-NPQR', bought_by_you: true,
  created_at: '2026-12-20T10:00:00.000Z', expires_at: '2027-12-20T10:00:00.000Z', redeemed_at: null, ...over,
});
const sent = card({ to: 'phone', to_phone: '••••••3210', to_name: 'Ravi', code: null });

test('a code is typed in any way and shown in groups of four', () => {
  assert.equal(cleanCard(' abcd-efgh jklm.npqrXYZ '), 'ABCDEFGHJKLMNPQR');
  assert.equal(groupCode('ABCDEFGHJKLMNPQR'), 'ABCD-EFGH-JKLM-NPQR');
  assert.equal(groupCode('ABCD-EF'), 'ABCD-EF');
  assert.equal(groupCode(''), '');
});

test('the amount must be whole rupees inside the limits', () => {
  assert.equal(amountProblem(500, limits), '');
  assert.equal(amountProblem(99, limits), 'Choose an amount from ₹100 to ₹10,000.');
  assert.equal(amountProblem(10001, limits), 'Choose an amount from ₹100 to ₹10,000.');
  assert.equal(amountProblem(250.5, limits), 'Choose an amount in whole rupees.');
  assert.equal(amountProblem(0, limits), 'Choose an amount from ₹100 to ₹10,000.');
});

test('a number to send to is an Indian mobile number, however it is written', () => {
  assert.equal(cleanPhone('+91 98765 43210'), '9876543210');
  assert.equal(phoneProblem('+91 98765 43210'), '');
  assert.equal(phoneProblem('12345'), 'Enter a 10-digit mobile number.');
  assert.equal(phoneProblem('1234567890'), 'Enter a 10-digit mobile number.');
});

test('what is sent to buy a card', () => {
  const form = { amount: 500, to: 'phone', phone: '+91 98765 43210', name: ' Ravi ', from: ' Asha ', message: '  Happy birthday! ', design: 'birthday' };
  assert.deepEqual(buyBody(form), { amount: 500, to: 'phone', phone: '9876543210', name: 'Ravi', from_name: 'Asha', message: 'Happy birthday!', design: 'birthday' });
  assert.deepEqual(buyBody({ ...form, to: 'self', from: '', message: '' }), { amount: 500, to: 'self', design: 'birthday' });
});

test('who a card is for and its date', () => {
  assert.equal(cardTitle(sent), 'For Ravi');
  assert.equal(cardTitle({ ...sent, to_name: null }), 'For ••••••3210');
  assert.equal(cardTitle(card()), 'For you to give');
  assert.equal(cardTitle(card({ bought_by_you: false })), 'From Asha');
  assert.equal(cardTitle(card({ bought_by_you: false, from_name: null })), 'From a friend');
  assert.equal(cardDate(card()), 'Use by 20 Dec 2027');
  assert.equal(cardDate(card({ status: 'redeemed', redeemed_at: '2026-12-21T10:00:00.000Z' })), 'Added 21 Dec 2026');
  assert.equal(cardDate(card({ status: 'failed', expires_at: null })), 'Bought 20 Dec 2026');
});

test('back from PayU with the money: where the card is now', () => {
  assert.deepEqual(paymentResult('?paid=1&card=c1', card()), { tone: 'good', title: 'Payment received', text: 'Your ₹500 gift card is ready. Share its code, or add it to your own balance.' });
  assert.equal(paymentResult('?paid=1&card=c1', sent).text, '₹500 is waiting for Ravi. It is added to their balance when they sign in with their number.');
  assert.equal(paymentResult('?paid=1&card=c1', { ...sent, status: 'redeemed' }).text, '₹500 is in Ravi’s Oykloom balance now.');
  assert.equal(paymentResult('?paid=1&card=c1', { ...sent, to_name: null, status: 'redeemed' }).text, '₹500 is in the Oykloom balance of ••••••3210 now.');
  assert.equal(paymentResult('?paid=1&card=c1', null).text, 'Your gift card is under My cards.');
});

test('back from PayU without the money', () => {
  assert.deepEqual(paymentResult('?payment=failed&card=c1', card({ status: 'failed', code: null })), {
    tone: 'bad', title: 'Your payment didn’t go through', text: 'The gift card wasn’t made. Nothing was charged; try again when you’re ready.',
  });
  assert.equal(paymentResult('?payment=pending&card=c1', null).tone, 'wait');
  assert.match(paymentResult('?payment=amount_mismatch&card=c1', null).text, /Any money taken will be refunded/);
  assert.equal(paymentResult('?payment=something_new', null).tone, 'bad');
});

test('a payment the bank confirmed later: the card’s own status counts, not the old address', () => {
  assert.equal(paymentResult('?payment=pending&card=c1', card()).tone, 'good');
});

test('an ordinary visit has no result to show', () => {
  assert.equal(paymentResult('', null), null);
  assert.equal(paymentResult('?ref=ASHA2024', null), null);
});
