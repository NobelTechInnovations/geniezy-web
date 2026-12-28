import test from 'node:test';
import assert from 'node:assert/strict';
import { exactFix, pinToSend } from '../app/services/deliveryLocation.js';

// Drivers mark a delivery only near an exact pin (owner, 28 Dec 2026), so an address says how it got its pin.
const old = { address: '12 Carter Road', pincode: '400050', exact: true, location: { coordinates: [72.83, 19.06] } };
const form = { address: '12 Carter Road', pincode: '400050' };

test('a fix counts as exact up to 100 m; a phone that doesn’t say how sure it is doesn’t', () => {
  assert.deepEqual([8, 100, 101, 2500, 0, undefined, null].map(exactFix), [true, true, false, false, false, false, false]);
});

test('the pin from the device goes out with how exact it was', () => {
  assert.deepEqual(pinToSend({ latitude: 19.07, longitude: 72.84, exact: true }, null, form), { latitude: 19.07, longitude: 72.84, exact: true });
  assert.deepEqual(pinToSend({ latitude: 19.07, longitude: 72.84, exact: false }, old, form), { latitude: 19.07, longitude: 72.84, exact: false });
});

test('a changed address keeps its pin inside the pincode, but a new line makes it only roughly right', () => {
  assert.deepEqual(pinToSend(null, old, form), { latitude: 19.06, longitude: 72.83, exact: true });
  assert.deepEqual(pinToSend(null, old, { ...form, address: ' 12  carter road ' }), { latitude: 19.06, longitude: 72.83, exact: true });
  assert.deepEqual(pinToSend(null, old, { ...form, address: '7 Hill Road' }), { latitude: 19.06, longitude: 72.83, exact: false });
  assert.deepEqual(pinToSend(null, old, { ...form, pincode: '400051' }), {}, 'the server finds the new place');
  assert.deepEqual(pinToSend(null, null, form), {});
});
