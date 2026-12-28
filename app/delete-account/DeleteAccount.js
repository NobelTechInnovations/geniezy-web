'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FiAlertCircle, FiCheckCircle, FiFileText, FiTrash2 } from 'react-icons/fi';
import api, { accountApi } from '../redux/services/apiService';
import { endSession, loginUrl, signedIn } from '../services/session';
import { clearCart } from '../services/indexedDB';
import { inTheWay, mayDelete } from './state';

// The same lists the server gives a signed-in buyer (buyer-service accountDeletion.js).
const GOES = [
  'Your name, mobile number, email and Google sign-in',
  'Your addresses, UPI IDs and saved cards',
  'Your cart, saved items and wishlist',
  'What you searched for and looked at, your chats with support and your notifications',
];
const STAYS = [
  'Your orders with their bills and payments: tax law asks us to keep them',
  'Complaints you made about an order',
  'Your reviews, without your name',
];
const REASONS = ['I don’t use it any more', 'I have another account', 'Too many messages', 'Worried about my data', 'Something else'];
const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function DeleteAccount() {
  const [view, setView] = useState('loading'); // loading | guest | failed | ready | done
  const [check, setCheck] = useState(null);
  const [cafe, setCafe] = useState([]);
  const [giveUp, setGiveUp] = useState(false);
  const [reason, setReason] = useState('');
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!signedIn()) return setView('guest');
    try {
      const [mine, food] = await Promise.all([accountApi.deletionCheck(), api.get('/v1/cafe/shop/orders').then((r) => r.data?.data?.orders || []).catch(() => [])]);
      setCheck(mine);
      setCafe(food);
      return setView('ready');
    } catch (err) {
      return setView(err.response?.status === 401 ? 'guest' : 'failed');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const remove = async (e) => {
    e.preventDefault();
    if (busy || !sure || !mayDelete(check, cafe, giveUp)) return;
    setBusy(true);
    setError('');
    try {
      await accountApi.deleteAccount({ ...(giveUp && { give_up_balance: true }), ...(reason && { reason }) });
      await endSession();
      await clearCart().catch(() => {});
      setView('done');
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err.response?.data?.message || 'We couldn’t delete your account just now. Please try again.');
      setSure(false);
      load(); // something came in between: what is in the way now
    } finally {
      setBusy(false);
    }
  };

  const waiting = check ? inTheWay(check, cafe) : [];

  if (view === 'done') {
    return (
      <Shell>
        <div className="card px-6 py-10 text-center">
          <FiCheckCircle className="mx-auto text-4xl text-brand" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-semibold text-gray-900">Your account is deleted</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-600">
            You are signed out everywhere. You can go on looking around, and start again with a new account at any time.
          </p>
          <Link href="/" className="btn mt-6 inline-flex min-h-11 items-center px-6 text-sm">Go to the home page</Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="text-2xl font-semibold text-gray-900">Delete your account</h1>
      <p className="mt-2 text-sm text-gray-600">
        You can delete your Oykloom account and the data in it yourself, here or in the Oykloom app under
        {' '}<strong>Account ▸ Delete account</strong>. It happens at once and can’t be undone.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Lines icon={<FiTrash2 className="text-red-700" aria-hidden="true" />} title="What is erased" lines={check?.goes || GOES} />
        <Lines icon={<FiFileText className="text-brand" aria-hidden="true" />} title="What stays" lines={check?.stays || STAYS} />
      </div>
      <p className="mt-3 text-xs text-gray-500">
        Order and payment records are kept for as long as tax and accounting laws require. A one-way code of your number
        is kept for a year, so that first-order offers can’t be used twice. More in the <Link href="/policies/privacy#keep" className="text-brand hover:underline">privacy policy</Link>.
      </p>

      {view === 'loading' && <div className="mt-6 h-40 animate-pulse rounded-xl bg-gray-200" aria-label="Loading" />}

      {view === 'guest' && (
        <section className="card mt-6 p-5">
          <h2 className="font-semibold text-gray-900">Sign in to delete it</h2>
          <p className="mt-1 text-sm text-gray-600">We need to know it’s your account. Sign in with your mobile number, and you come straight back to this page.</p>
          <Link href={loginUrl('/delete-account')} className="btn mt-4 inline-flex min-h-11 items-center px-6 text-sm">Sign in</Link>
          <p className="mt-4 text-sm text-gray-600">
            Lost the number? Write to our <Link href="/policies/grievance" className="text-brand hover:underline">grievance officer</Link>.
          </p>
        </section>
      )}

      {view === 'failed' && (
        <section className="card mt-6 p-5" role="alert">
          <p className="text-sm text-gray-700">We couldn’t load your account just now.</p>
          <button type="button" onClick={() => { setView('loading'); load(); }} className="btn-plain mt-3 min-h-11 px-5 text-sm">Try again</button>
        </section>
      )}

      {view === 'ready' && (
        <form onSubmit={remove} className="mt-6 space-y-4">
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

          {waiting.length > 0 && (
            <section className="rounded-xl border border-amber-300 bg-amber-50 p-5">
              <h2 className="flex items-center gap-2 font-semibold text-gray-900"><FiAlertCircle aria-hidden="true" /> Not possible yet</h2>
              <ul className="mt-2 space-y-2 text-sm text-gray-700">
                {waiting.map((w) => (
                  <li key={w.text}>{w.text} {w.href && <Link href={w.href} className="font-medium text-brand hover:underline">See them</Link>}</li>
                ))}
              </ul>
            </section>
          )}

          {check.refund_coming > 0 && (
            <p className="rounded-xl bg-brand-faint px-4 py-3 text-sm text-gray-700">
              {rupees(check.refund_coming)} is on its way back to how you paid. It still arrives after the account is deleted.
            </p>
          )}

          {check.balance.total > 0 && (
            <label className="card flex cursor-pointer gap-3 p-4 text-sm">
              <input type="checkbox" checked={giveUp} onChange={(e) => setGiveUp(e.target.checked)} className="check-premium mt-0.5" />
              <span>
                <span className="block font-medium text-gray-900">I give up my balance of {rupees(check.balance.total)}</span>
                <span className="text-gray-600">Gift cards {rupees(check.balance.gift)}, earned {rupees(check.balance.earned)}. It can’t be paid out or moved to a new account.</span>
              </span>
            </label>
          )}

          {waiting.length === 0 && (
            <>
              <div>
                <label htmlFor="why" className="mb-1 block text-sm font-medium text-gray-800">Why are you leaving? <span className="font-normal text-gray-500">(optional)</span></label>
                <select id="why" value={reason} onChange={(e) => setReason(e.target.value)} className="field px-3 py-2 text-sm sm:max-w-xs">
                  <option value="">Choose a reason</option>
                  {REASONS.map((r) => <option key={r}>{r}</option>)}
                </select>
              </div>
              <label className="flex cursor-pointer gap-3 text-sm text-gray-800">
                <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="check-premium mt-0.5" />
                I understand that my account is deleted for good.
              </label>
            </>
          )}

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy || !sure || !mayDelete(check, cafe, giveUp)} className="inline-flex min-h-11 items-center justify-center rounded-sm bg-red-700 px-6 text-sm font-medium text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? 'Deleting…' : 'Delete my account'}
            </button>
            <Link href="/account" className="btn-plain inline-flex min-h-11 items-center px-5 text-sm">Keep my account</Link>
          </div>
        </form>
      )}

      <section className="card mt-6 p-5">
        <h2 className="font-semibold text-gray-900">Restaurant partners</h2>
        <p className="mt-1 text-sm text-gray-600">
          Your login in the Oykloom Partner app is a separate account. Delete it there, under <strong>Restaurant ▸ Your profile ▸ Delete your login</strong>. Your restaurants are
          closed with it; their orders, payouts and tax papers stay on record, and what they are still owed is paid out.
        </p>
      </section>
    </Shell>
  );
}

const Shell = ({ children }) => (
  <main className="min-h-screen bg-canvas"><div className="container mx-auto max-w-3xl px-4 py-6">{children}</div></main>
);

const Lines = ({ icon, title, lines }) => (
  <section className="card p-5">
    <h2 className="flex items-center gap-2 font-semibold text-gray-900">{icon} {title}</h2>
    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-gray-700">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
  </section>
);
