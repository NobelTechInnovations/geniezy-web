"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Copy, Share2 } from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import { accountApi, siteApi } from "../redux/services/apiService";
import { currentToken, loginUrl, tokenLive } from "../services/session";
import { getCategoryRoute } from "../shared/utils/getCategoryRoute";
import { rupees } from "../shared/payment";

const STATUS = { pending: ['Unsettled', 'text-amber-700'], settled: ['Earned', 'text-brand'], cancelled: ['Not counted', 'text-gray-500'] };
const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/**
 * Share & earn, the affiliate program: what every parent category earns (open
 * to everyone), and for a signed-in buyer their link, clicks and earnings.
 */
export default function ShareAndEarnPage() {
  usePageTitle("Share & earn");
  const [rules, setRules] = useState(null);
  const [mine, setMine] = useState(null); // the buyer's own account, once signed in
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setError('');
    const live = tokenLive(currentToken());
    setSignedIn(live);
    try {
      const [open, own] = await Promise.all([siteApi.affiliateRules(), live ? accountApi.affiliate().catch(() => null) : null]);
      setRules(open);
      setMine(own);
    } catch (err) {
      setError(err.response?.data?.message || 'We couldn’t load Share & earn.');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const join = async () => {
    setBusy(true);
    setError('');
    try {
      setMine(await accountApi.joinAffiliate());
    } catch (err) {
      setError(err.response?.data?.message || 'We couldn’t add you just now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    if (navigator.share) {
      await navigator.share({ title: 'Oykloom', url: mine.link }).catch(() => {});
      return;
    }
    await navigator.clipboard?.writeText(mine.link).then(() => setCopied(true), () => {});
  };

  return (
    <main className="min-h-screen bg-canvas">
      <div className="container mx-auto max-w-4xl px-4 py-6">
        <nav className="mb-2 text-xs text-gray-500" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-brand">Home</Link> <span className="mx-1">/</span> <span className="text-gray-700">Share &amp; earn</span>
        </nav>

        <section className="rounded-2xl bg-brand px-5 py-6 text-white sm:px-8">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Share Oykloom. Earn on every order.</h1>
          <p className="mt-2 max-w-xl text-sm text-white/85">
            Share your link anywhere. When someone shops from it, you earn {rules ? `up to ${rules.up_to_percent}%` : 'a share'} of the price. Every category has its own commission.
          </p>
          {mine?.joined ? (
            <div className="mt-4 max-w-xl">
              <p className="text-xs text-white/75">Your code</p>
              <p className="text-2xl font-bold tracking-widest text-lime">{mine.code}</p>
              {mine.status === 'blocked' ? (
                <p className="mt-2 text-sm">Your link is paused. New orders from it don’t earn. Write to us from Help if you think this is a mistake.</p>
              ) : mine.link && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input readOnly value={mine.link} aria-label="Your link" onFocus={(e) => e.target.select()} className="h-10 min-w-0 flex-1 rounded-lg border-0 bg-white/10 px-3 text-sm text-white" />
                  <button type="button" onClick={share} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-lime px-4 text-sm font-semibold text-gray-900">
                    {copied ? <Copy className="h-4 w-4" aria-hidden="true" /> : <Share2 className="h-4 w-4" aria-hidden="true" />} {copied ? 'Link copied' : 'Share my link'}
                  </button>
                </div>
              )}
            </div>
          ) : rules && (
            <div className="mt-4">
              {signedIn
                ? <button type="button" onClick={join} disabled={busy} className="inline-flex h-11 items-center rounded-lg bg-lime px-5 text-sm font-semibold text-gray-900 disabled:opacity-60">{busy ? 'Adding you…' : 'Join and get my link'}</button>
                : <Link href={loginUrl('/share-and-earn')} className="inline-flex h-11 items-center rounded-lg bg-lime px-5 text-sm font-semibold text-gray-900">Sign in to get your link</Link>}
              <p className="mt-2 text-xs text-white/75">Free to join. Your own orders don’t count.</p>
            </div>
          )}
        </section>

        {error && (
          <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error} <button type="button" onClick={load} className="font-semibold underline">Try again</button>
          </div>
        )}

        {mine?.joined && (
          <section className="mt-4 grid grid-cols-3 gap-2 sm:gap-3" aria-label="Your earnings">
            {[['Link opens', mine.clicks || 0], ['Unsettled', rupees(mine.unsettled?.amount || 0)], ['Earned', rupees(mine.settled?.amount || 0)]].map(([label, value]) => (
              <div key={label} className="card p-3 sm:p-4">
                <p className="text-xs text-gray-600">{label}</p>
                <p className="mt-0.5 text-lg font-bold text-gray-900 sm:text-xl">{value}</p>
              </div>
            ))}
          </section>
        )}

        <section className="card mt-4 p-4 sm:p-5">
          <h2 className="text-base font-semibold text-gray-900">Commission by category</h2>
          <p className="mt-0.5 text-sm text-gray-600">Everything in a category earns the same. Open one to find something to share.</p>
          {rules ? (
            <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
              {rules.rates.map((r) => (
                <li key={r.id} className="border-b border-gray-200">
                  <Link href={getCategoryRoute({ _id: r.id, name: r.name, slug: r.slug })} className="flex items-center gap-2 py-2.5 text-sm text-gray-800 hover:text-brand">
                    <span className="min-w-0 flex-1 truncate">{r.name}</span>
                    {r.rate_percent > 0 ? <strong className="font-semibold text-brand">{r.rate_percent}%</strong> : <span className="text-xs text-gray-500">No commission</span>}
                    <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : !error && (
            <div className="mt-3 space-y-2" aria-busy="true" aria-label="Loading">{[0, 1, 2, 3].map((i) => <div key={i} className="h-9 animate-pulse rounded bg-gray-100" />)}</div>
          )}
        </section>

        {mine?.orders?.length > 0 && (
          <section className="card mt-4 p-4 sm:p-5">
            <h2 className="text-base font-semibold text-gray-900">Orders from your link</h2>
            <ul className="mt-2">
              {mine.orders.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 border-b border-gray-200 py-2.5 text-sm last:border-0">
                  <span className="min-w-0">
                    <span className="font-semibold text-gray-900">{rupees(o.amount)}</span>
                    <span className="block text-xs text-gray-600">
                      On {rupees(o.base)}{o.lines?.length ? ` (${o.lines.map((l) => `${l.category || 'Other'} ${l.rate_percent}%`).join(', ')})` : ''} · {day(o.at)}{o.reason ? ` · ${o.reason}` : ''}
                    </span>
                  </span>
                  <span className={`shrink-0 text-xs font-semibold ${STATUS[o.status]?.[1] || ''}`}>{STATUS[o.status]?.[0] || o.status}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {rules && (
          <section className="card mt-4 p-4 sm:p-5">
            <h2 className="text-base font-semibold text-gray-900">How it works</h2>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-gray-700">
              <li>Share your link. Orders placed within {rules.window_days} days of opening it count.</li>
              <li>You earn the commission of each item’s category, up to {rupees(rules.max_per_order)} per order.</li>
              <li>It shows as unsettled until the order is delivered and its {rules.return_window_days}-day return window closes without a return.</li>
              <li>Then it goes to your <Link href="/gift-card" className="font-medium text-brand hover:underline">Oykloom balance</Link> and pays for anything in the shop. Payouts to a bank or UPI will launch soon.</li>
            </ol>
          </section>
        )}
      </div>
    </main>
  );
}
