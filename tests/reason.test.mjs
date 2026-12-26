/**
 * What a buyer reads when something fails.
 * Run: cd web/buyer-website && node --test tests/reason.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError } from 'axios';
import { reason } from '../app/shared/reason.js';

const OURS = 'We couldn’t place your order. Please try again.';
const answered = (status, data) => new AxiosError(`Request failed with status code ${status}`, 'ERR_BAD_REQUEST', {}, {}, { status, data });

test('the server’s own words come first, then the words of this site', () => {
  assert.equal(reason(answered(409, { message: 'Only 2 left' }), OURS), 'Only 2 left');
  assert.equal(reason(new Error('Please sign in again to pay.'), OURS), 'Please sign in again to pay.');
});

test('never a program’s words', () => {
  for (const error of [new AxiosError('timeout of 15000ms exceeded', 'ECONNABORTED'), answered(502, '<html>'), new TypeError('x is undefined'), undefined]) {
    assert.equal(reason(error, OURS), OURS);
  }
});
