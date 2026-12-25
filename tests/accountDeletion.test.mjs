// What stands between a buyer and deleting their account, as the page says it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inTheWay, mayDelete } from '../app/delete-account/state.js';

const check = (over = {}) => ({ can_delete: true, waiting: [], balance: { gift: 0, earned: 0, total: 0 }, ...over });
const order = { code: 'order', text: '1 order is still on its way.' };

test('nothing in the way: it can be deleted', () => {
  assert.deepEqual(inTheWay(check(), []), []);
  assert.equal(mayDelete(check(), [], false), true);
});

test('an order, or a café order, on its way', () => {
  assert.deepEqual(inTheWay(check({ can_delete: false, waiting: [order] }), []), [{ text: order.text, href: '/orders' }]);
  assert.equal(mayDelete(check({ can_delete: false, waiting: [order] }), [], false), false);
  const cafe = [{ status: 'delivered' }, { status: 'cancelled' }, { status: 'picked_up' }, { status: 'placed' }];
  assert.deepEqual(inTheWay(check(), cafe), [{ text: '2 café orders are still on their way. Follow them in the Oykloom app.', href: null }]);
  assert.deepEqual(inTheWay(check(), cafe.slice(0, 3)), [{ text: '1 café order is still on its way. Follow it in the Oykloom app.', href: null }]);
  assert.equal(mayDelete(check(), cafe, true), false);
});

test('a balance has to be given up first', () => {
  const rich = check({ balance: { gift: 300, earned: 50, total: 350 } });
  assert.equal(mayDelete(rich, [], false), false);
  assert.equal(mayDelete(rich, [], true), true);
});

test('not known yet: not possible', () => assert.equal(mayDelete(null, [], true), false));
