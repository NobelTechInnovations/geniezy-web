/**
 * Who is signed in on the website. The page never holds the key: that is a cookie which only the server reads.
 * Run: cd web/buyer-website && node --test tests/session.test.mjs
 */
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { endSession, moveOldSession, person, restoreSession, sessionOver, signedIn, signOut, startSession, whoIsSignedIn } from '../app/services/session.js';
import { sendTo } from '../app/services/signInPaths.js';
import nextConfig from '../next.config.mjs';

// The parts of a browser this needs: storage, and the cookies a script may see.
const kept = new Map();
const cookies = new Map();
const fake = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true });
fake('window', new EventTarget());
fake('localStorage', { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) });
fake('document', {
  get cookie() { return [...cookies].map((c) => c.join('=')).join('; '); },
  set cookie(line) {
    const [pair, ...rest] = line.split('; ');
    const [name, value] = pair.split('=');
    if (rest.some((r) => r.toLowerCase() === 'max-age=0')) cookies.delete(name);
    else cookies.set(name, value);
  },
});
let ended = 0;
window.addEventListener('authEnded', () => { ended += 1; });
beforeEach(() => { kept.clear(); cookies.clear(); ended = 0; });

/** The shop's server: its answer, and the cookie that comes with it. */
const answers = (status, data = {}) => {
  const ask = async (url, { method = 'GET', headers = {} } = {}) => {
    ask.calls.push([method, url, headers.Authorization]);
    if (status === 200 && method === 'POST') document.cookie = 'oyk_in=1; path=/';
    if (status === 200 && (method === 'DELETE' || data.signed_in === false)) document.cookie = 'oyk_in=; path=/; max-age=0';
    return { ok: status === 200, status, json: async () => ({ data }) };
  };
  ask.calls = [];
  return ask;
};
const noAnswer = async () => { throw new TypeError('Failed to fetch'); };
const SESSION = '/v1/shop/auth/session';

test('no page keeps or sends a sign-in key', () => {
  const files = readdirSync('app', { recursive: true }).filter((f) => /\.jsx?$/.test(f));
  assert.ok(files.length > 100);
  const bad = files.filter((f) => f !== 'services/session.js' && /geniezy_token|authDB|Authorization|document\.cookie/.test(readFileSync(`app/${f}`, 'utf8')));
  assert.deepEqual(bad, []);
});

test('the page keeps the name and the number, nothing else', () => {
  document.cookie = 'oyk_in=1; path=/'; // came with the server's answer
  startSession({ _id: 'c1', name: 'Asha', phone: '9000000001', email: 'asha@test.local', until: '2027-01-25' });
  assert.deepEqual([...kept], [['oyk_person', '{"name":"Asha","phone":"9000000001"}']]);
  assert.deepEqual([signedIn(), person()], [true, { name: 'Asha', phone: '9000000001' }]);
  cookies.clear(); // 30 days later
  assert.deepEqual([signedIn(), person()], [false, null]);
});

test('an old sign-in moves over once; a refused one signs out', async () => {
  kept.set('geniezy_token', 'old').set('geniezy_user', '{"name":"Asha"}').set('geniezy_token_expiry', '1');
  cookies.set('token', 'old').set('isLoggedIn', 'true');
  const ask = answers(200, { name: 'Asha', phone: '9000000001' });
  assert.equal(signedIn(), true); // not moved yet, and no page may send them to sign-in
  await Promise.all([moveOldSession(ask), moveOldSession(ask)]);
  await moveOldSession(ask);
  assert.deepEqual(ask.calls, [['POST', SESSION, 'Bearer old']]);
  assert.deepEqual([[...kept.keys()], [...cookies.keys()], signedIn(), ended], [['oyk_person'], ['oyk_in'], true, 0]);

  kept.set('geniezy_token', 'ended');
  cookies.clear();
  await moveOldSession(answers(401));
  assert.deepEqual([kept.size, signedIn(), ended], [0, false, 1]);
});

test('no answer while it moves over: the old key waits for the next call, nobody is signed out', async () => {
  kept.set('geniezy_token', 'old');
  for (const ask of [noAnswer, answers(502), answers(429)]) {
    await moveOldSession(ask);
    assert.deepEqual([kept.get('geniezy_token'), signedIn(), ended], ['old', true, 0]);
  }
  assert.equal(sessionOver({ response: { status: 401 }, config: { signedIn: true } }), false); // that call went out without the cookie
});

test('a page opens: the kept name is used, or the server is asked; nothing stays of a sign-in that ended', async () => {
  assert.equal(await restoreSession(noAnswer), null); // a guest: nobody is asked
  document.cookie = 'oyk_in=1; path=/'; // an iPhone empties a page's storage after a week without a visit
  assert.deepEqual(await restoreSession(noAnswer), {}); // signed in, name not known now
  const ask = answers(200, { signed_in: true, name: 'Asha', phone: '9000000001' });
  assert.equal((await restoreSession(ask)).name, 'Asha');
  assert.equal((await restoreSession(ask)).name, 'Asha');
  assert.deepEqual(ask.calls, [['GET', SESSION, undefined]]);

  kept.delete('oyk_person');
  assert.equal(await restoreSession(answers(200, { signed_in: false })), null);
  assert.deepEqual([signedIn(), ended], [false, 1]);
  kept.set('oyk_person', '{"name":"Asha"}');
  assert.equal(await restoreSession(noAnswer), null);
  assert.equal(kept.size, 0);
});

test('the server is asked who is signed in only after an old key moved over: before that it knows nobody', async () => {
  kept.set('geniezy_token', 'old');
  await assert.rejects(whoIsSignedIn(noAnswer));
  assert.deepEqual([kept.get('geniezy_token'), ended], ['old', 0]);
  const ask = answers(200, { signed_in: true, name: 'Asha', phone: '9000000001', email: 'asha@test.local' });
  assert.equal((await whoIsSignedIn(ask)).email, 'asha@test.local');
  assert.deepEqual(ask.calls.map(([method]) => method), ['POST', 'GET']);
  assert.deepEqual([signedIn(), ended, [...kept.keys()]], [true, 0, ['oyk_person']]);
});

test('signing out counts only with the server’s answer; a sign-in the server refused ends in any case', async () => {
  const signIn = () => { document.cookie = 'oyk_in=1; path=/'; startSession({ name: 'Asha', phone: '9000000001' }); };
  signIn();
  for (const ask of [noAnswer, answers(502)]) await assert.rejects(signOut(ask));
  assert.deepEqual([signedIn(), person().name, ended], [true, 'Asha', 0]); // the cookie is still there, so the page says so
  const ask = answers(200);
  await signOut(ask);
  assert.deepEqual([ask.calls, signedIn(), kept.size, ended], [[['DELETE', SESSION, undefined]], false, 0, 1]);
  signIn();
  await endSession(noAnswer);
  assert.deepEqual([signedIn(), kept.size, ended], [false, 0, 2]);
});

test('only a 401 for a call that went out signed in ends the sign-in', () => {
  const over = (status, sentSignedIn) => sessionOver({ response: { status }, config: { signedIn: sentSignedIn } });
  assert.equal(over(401, false), false); // a guest
  document.cookie = 'oyk_in=1; path=/';
  assert.equal(over(401, false), false); // sent before they signed in, answered after
  assert.deepEqual([over(500, true), over(403, true), sessionOver(new Error('no answer'))], [false, false, false]);
  assert.equal(over(401, true), true);
});

test('before a page opens: checkout and account need a sign-in, and the sign-in page lets a signed-in buyer go on', () => {
  const to = (path, search, all = {}) => sendTo(path, search, (name) => all[name]);
  assert.equal(to('/checkout', '?step=pay'), '/login?redirect=%2Fcheckout%3Fstep%3Dpay');
  assert.equal(to('/account/complaints', ''), '/login?redirect=%2Faccount%2Fcomplaints');
  assert.equal(to('/login', '?redirect=/checkout'), null);
  assert.equal(to('/checkout', '', { oyk_in: '1' }), null);
  assert.equal(to('/login', '?redirect=/checkout%3Fstep=pay', { oyk_in: '1' }), '/checkout?step=pay');
  for (const elsewhere of ['', '?redirect=//evil.test', '?redirect=https://evil.test', '?redirect=/%5Cevil.test']) assert.equal(to('/login', elsewhere, { oyk_in: '1' }), '/');
  // Signed in before the cookie: let in, the page moves the key over. Never sent away from the sign-in page: if the key is gone, that is where they belong.
  assert.equal(to('/checkout', '', { isLoggedIn: 'true' }), null);
  assert.equal(to('/login', '?redirect=/checkout', { isLoggedIn: 'true' }), null);
});

test('on a laptop the site hands its calls to the API itself', async () => {
  const [rule, ...more] = await nextConfig.rewrites();
  assert.deepEqual([rule.source, more], ['/v1/:path*', []]);
  assert.match(rule.destination, /^https?:\/\/[^/]+\/v1\/:path\*$/);
});
