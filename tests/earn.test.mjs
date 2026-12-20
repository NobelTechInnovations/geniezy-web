import assert from 'node:assert/strict';
import { test } from 'node:test';
import { departmentOf, earnPercent } from '../app/shared/earn.js';

// What an affiliate earns is set per parent category (Admin ▸ Settings ▸ Fees); /menu sends it with each one.
const menu = [
  { _id: 'd1', name: 'Fashion', affiliate_percent: 8, children: [{ _id: 's1', name: 'Men', children: [{ _id: 't1', name: 'Shirts' }] }] },
  { _id: 'd2', name: 'Grocery', affiliate_percent: 0, children: [] },
  { _id: 'd3', name: 'Books', affiliate_percent: 1.5 },
];

test('a category belongs to the parent category it sits under, however deep', () => {
  assert.equal(departmentOf(menu, 't1').name, 'Fashion');
  assert.equal(departmentOf(menu, 'd3').name, 'Books');
  assert.equal(departmentOf(menu, 'gone'), null);
  assert.equal(departmentOf(menu, undefined), null);
  assert.equal(departmentOf(undefined, 'd1'), null);
});

test('its commission as a percentage; nothing to show at 0% or before the menu has loaded', () => {
  assert.deepEqual(menu.map(earnPercent), ['8%', '', '1.5%']);
  assert.equal(earnPercent(null), '');
});
