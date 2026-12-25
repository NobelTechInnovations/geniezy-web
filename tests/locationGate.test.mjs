import test from 'node:test';
import assert from 'node:assert/strict';
import { worksWithoutLocation } from '../app/shared/locationGate.js';

test('policies, help, deleting an account, signing in, gift cards and Share & earn open without choosing a delivery location', () => {
  for (const path of ['/policies', '/policies/cookies', '/help', '/delete-account', '/login', '/auth/google', '/gift-card', '/share-and-earn']) {
    assert.equal(worksWithoutLocation(path), true, path);
  }
});

test('pages with products ask for the location first', () => {
  for (const path of ['/', '/categories', '/gc/fashion', '/search', '/gspin/P-1/shirt', '/checkout', '/gift-cards-for-kids', '/helpers']) {
    assert.equal(worksWithoutLocation(path), false, path);
  }
});
