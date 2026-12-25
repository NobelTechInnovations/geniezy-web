import test from 'node:test';
import assert from 'node:assert/strict';
import { billLines, cancelRefundText, payLater, paymentLabel, paymentState, placedMoney, refundMethodText, refundTo, stoppedMoney, waitsForPayment } from '../app/shared/payment.js';

const order = (over = {}) => ({ status: 'confirmed', final_amount: 450, payment: { method: 'cod', status: 'pending' }, ...over });
const cod = order();
const codPart = order({ payment: { method: 'cod', status: 'pending', balance: { gift: 150, earned: 50 }, collect: 250 } });
const online = order({ payment: { method: 'payu', status: 'paid' } });
const onlinePart = order({ payment: { method: 'payu', status: 'paid', balance: { gift: 200, earned: 0 }, collect: 250 } });
const unpaid = order({ status: 'pending', payment: { method: 'payu', status: 'awaiting_payment' } });
const balance = order({ payment: { method: 'balance', status: 'paid', balance: { gift: 450, earned: 0 }, collect: 0 } });

test('how an order is paid', () => {
  assert.equal(paymentLabel(cod), 'Cash on delivery');
  assert.equal(paymentLabel(codPart), 'Oykloom balance and cash on delivery');
  assert.equal(paymentLabel(online), 'Online payment');
  assert.equal(paymentLabel(onlinePart), 'Oykloom balance and online payment');
  assert.equal(paymentLabel(balance), 'Oykloom balance');
});

test('an online order that isn’t paid yet is waiting for payment, not placed', () => {
  assert.equal(waitsForPayment(unpaid), true);
  assert.equal(waitsForPayment(order({ status: 'payment_failed', payment: { method: 'payu', status: 'failed' } })), false);
  for (const o of [cod, online, onlinePart, balance, order({ status: 'pending' })]) assert.equal(waitsForPayment(o), false);
});

test('where the payment stands', () => {
  assert.equal(paymentState(cod), 'Pay ₹450 when it arrives');
  assert.equal(paymentState(codPart), 'Pay ₹250 when it arrives');
  assert.equal(paymentState(order({ status: 'delivered' })), 'Paid in cash');
  assert.equal(paymentState(online), 'Paid');
  assert.equal(paymentState(balance), 'Paid');
  assert.equal(paymentState(unpaid), 'Awaiting payment');
  assert.equal(paymentState(order({ status: 'cancelled' })), 'Nothing to pay');
  assert.equal(paymentState(order({ status: 'cancelled', payment: online.payment, refund_info: { status: 'processed', amount: 450 } })), 'Refunded');
  assert.equal(paymentState(order({ payment: online.payment, refund_info: { status: 'processed', amount: 50 } })), '₹50 refunded');
});

test('the bill’s lines after the total: what the balance paid and what is left', () => {
  assert.deepEqual(billLines(cod), []);
  assert.deepEqual(billLines(codPart), [{ label: 'From your Oykloom balance', amount: -200 }, { label: 'To pay in cash', amount: 250, strong: true }]);
  assert.deepEqual(billLines({ ...codPart, status: 'delivered' })[1], { label: 'Paid in cash', amount: 250, strong: true });
  assert.deepEqual(billLines(onlinePart)[1], { label: 'Paid online', amount: 250, strong: true });
  assert.deepEqual(billLines(balance), [{ label: 'From your Oykloom balance', amount: -450 }]);
  assert.deepEqual(billLines({ ...codPart, status: 'cancelled' }), [{ label: 'From your Oykloom balance', amount: -200 }]);
});

test('what cancelling gives back', () => {
  assert.equal(cancelRefundText(cod, 7), 'This is a cash-on-delivery order, so there is nothing to refund.');
  assert.equal(cancelRefundText(online, 7), 'Your refund of ₹450 goes back to your original payment method within 7 days.');
  assert.equal(cancelRefundText(unpaid, 7), 'You haven’t paid for this order yet, so there is nothing to refund.');
  assert.equal(cancelRefundText(balance, 7), '₹450 goes back to your Oykloom balance right away.');
  assert.equal(cancelRefundText(codPart, 7), '₹200 goes back to your Oykloom balance right away. The rest was to be paid in cash, so there is nothing more to refund.');
  assert.equal(cancelRefundText(onlinePart, 7), '₹200 goes back to your Oykloom balance right away, and ₹250 to your original payment method within 7 days.');
});

test('where a refund goes', () => {
  assert.equal(refundMethodText('balance'), 'your Oykloom balance');
  assert.equal(refundMethodText('upi:asha@okbank'), 'UPI asha@okbank');
  assert.equal(refundMethodText('original'), 'your original payment method');
  assert.equal(refundTo(online), 'your original payment method');
  assert.equal(refundTo(balance), 'your Oykloom balance');
  assert.equal(refundTo(codPart, 'upi:asha@okbank'), 'your Oykloom balance (up to ₹200), and any more to UPI asha@okbank');
});

test('what a stopped order means for the buyer’s money', () => {
  assert.equal(stoppedMoney(cod), 'Nothing was charged.');
  assert.equal(stoppedMoney(online), 'Your online payment is refunded to the way you paid.');
  assert.equal(stoppedMoney(balance), 'What your Oykloom balance paid goes back to it.');
  assert.equal(stoppedMoney(codPart), 'What your Oykloom balance paid goes back to it.');
  assert.equal(stoppedMoney(onlinePart), 'What your Oykloom balance paid goes back to it, and the rest to the way you paid.');
});

test('the order placed page says how the whole checkout is paid', () => {
  assert.deepEqual(placedMoney([cod, cod]), { tone: 'plain', text: 'Cash on delivery: pay ₹900 when your order arrives.' });
  assert.deepEqual(placedMoney([codPart]), { tone: 'plain', text: '₹200 paid from your Oykloom balance. Pay ₹250 in cash when your order arrives.' });
  assert.deepEqual(placedMoney([online]), { tone: 'good', text: 'Payment received. Your order has gone to the shop.' });
  assert.deepEqual(placedMoney([onlinePart]), { tone: 'good', text: '₹200 paid from your Oykloom balance and ₹250 online. Your order has gone to the shop.' });
  assert.deepEqual(placedMoney([balance, balance]), { tone: 'good', text: '₹900 paid from your Oykloom balance. Your order has gone to the shop.' });
  assert.equal(placedMoney([online, unpaid]).tone, 'wait');
});

test('a shop that stopped its part is not asked to be paid', () => {
  assert.equal(placedMoney([cod, order({ status: 'rejected' })]).text, 'Cash on delivery: pay ₹450 when your order arrives.');
  assert.equal(placedMoney([order({ status: 'payment_failed', payment: { method: 'payu', status: 'failed' } })]), null);
});

test('paying later: orders placed together are one payment, and the buyer sees how much before the payment page', () => {
  assert.deepEqual(payLater({ ...unpaid, pay: { amount: 1396, orders: 3 } }), { button: 'Pay ₹1,396', note: 'You placed 3 orders together. One payment of ₹1,396 covers them all.' });
  assert.deepEqual(payLater({ ...unpaid, pay: { amount: 450, orders: 1 } }), { button: 'Pay ₹450', note: '' });
  assert.deepEqual(payLater(unpaid), { button: 'Pay now', note: '' });
});
