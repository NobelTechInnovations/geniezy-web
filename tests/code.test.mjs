import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codeAfter } from '../app/login/code.js';

const D = 6, CODE = '482913';

test('typing leaves digits, never more than the code has', () => {
  let v = '';
  for (const c of CODE) v = codeAfter(v, v + c, D);
  assert.equal(v, CODE);
  assert.equal(codeAfter(CODE, CODE + '7', D), CODE);
  assert.equal(codeAfter(CODE, CODE.slice(0, -1), D), CODE.slice(0, -1));
  assert.equal(codeAfter('', 'a', D), '');
});

test('pasting takes the code out of whatever was copied', () => {
  assert.equal(codeAfter('', CODE, D), CODE);
  assert.equal(codeAfter('', `${CODE.slice(0, 2)} ${CODE.slice(2)}`, D), CODE);
  assert.equal(codeAfter('', `*${CODE}* is your verification code. For your security, do not share it.`, D), CODE);
  assert.equal(codeAfter('', `Order 12345678901: your code is ${CODE}`, D), CODE);
  assert.equal(codeAfter('1', `1${CODE}`, D), CODE, 'after a digit was typed');
});
