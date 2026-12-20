"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FiAlertCircle, FiCheckCircle, FiClock, FiGift } from "react-icons/fi";
import usePageTitle from "../hooks/usePageTitle";
import { accountApi } from "../redux/services/apiService";
import { currentToken, loginUrl, tokenLive } from "../services/session";
import { rupees } from "../shared/payment";
import AddCode from "./AddCode";
import BuyCard from "./BuyCard";
import MyCards from "./MyCards";
import { paymentResult } from "./cards";

const TABS = [['buy', 'Buy and send'], ['mine', 'My cards'], ['add', 'Add a code']];
const LOOK = {
  good: { Icon: FiCheckCircle, box: 'border-brand bg-brand-faint', icon: 'text-brand' },
  wait: { Icon: FiClock, box: 'border-amber-200 bg-amber-50', icon: 'text-amber-700' },
  bad: { Icon: FiAlertCircle, box: 'border-red-200 bg-red-50', icon: 'text-red-700' },
};

/**
 * Gift cards: buy one for someone or yourself, see yours, add a code. PayU sends
 * the buyer back here: ?paid=1&card=<id>, or ?payment=<status>&card=<id>.
 */
export default function GiftCardPage() {
  usePageTitle("Gift cards");
  const [signIn, setSignIn] = useState(''); // where to sign in, when they aren't
  const [tab, setTab] = useState('buy');
  const [data, setData] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [paidCard, setPaidCard] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      // Cards first: opening them adds the ones sent to this number to the balance.
      setData(await accountApi.giftCards());
      setWallet(await accountApi.wallet().catch(() => null));
    } catch (err) {
      setError(err.response?.data?.message || 'We couldn’t load your gift cards.');
    }
  }, []);

  useEffect(() => {
    const { pathname, search } = window.location;
    if (!tokenLive(currentToken())) {
      setSignIn(loginUrl(pathname + search));
      return;
    }
    load();
    if (!paymentResult(search, null)) return;
    const id = new URLSearchParams(search).get('card');
    (id ? accountApi.giftCard(id).catch(() => null) : Promise.resolve(null)).then((card) => {
      const r = paymentResult(search, card);
      setResult(r);
      setPaidCard(id);
      if (r.tone !== 'bad') setTab('mine');
    });
  }, [load]);

  const look = result && LOOK[result.tone];

  return (
    <div className="bg-canvas min-h-screen">
      <div className="container mx-auto max-w-4xl px-4 py-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Gift cards</h1>
            <p className="mt-1 text-sm text-gray-600">Give one, or use one to pay for your own orders.</p>
          </div>
          {wallet && (
            <div className="card px-4 py-2.5" aria-live="polite">
              <p className="text-xs text-gray-600">Your Oykloom balance</p>
              <p className="text-lg font-semibold text-gray-900">{rupees(wallet.total)}</p>
            </div>
          )}
        </div>

        {result && (
          <div role={result.tone === 'bad' ? 'alert' : 'status'} className={`mb-5 flex items-start gap-3 rounded-xl border px-4 py-3 ${look.box}`}>
            <look.Icon className={`mt-0.5 shrink-0 text-lg ${look.icon}`} aria-hidden="true" />
            <div className="text-sm text-gray-900">
              <p className="font-semibold">{result.title}</p>
              <p className="mt-0.5 text-gray-700">{result.text}</p>
            </div>
          </div>
        )}

        {signIn ? (
          <div className="card flex flex-col items-center py-14 text-center">
            <FiGift className="mb-3 text-4xl text-brand" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-gray-900">Sign in to use gift cards</h2>
            <p className="mt-1 max-w-sm px-4 text-sm text-gray-600">Buy a card, send one to a mobile number, or add a code to your Oykloom balance.</p>
            <Link href={signIn} className="btn mt-5 min-h-11 px-6 text-sm">Sign in</Link>
          </div>
        ) : error ? (
          <div className="card p-6 text-center">
            <p role="alert" className="text-sm text-red-700">{error}</p>
            <button type="button" onClick={load} className="btn-plain mt-4 min-h-11 px-5 text-sm">Try again</button>
          </div>
        ) : !data ? (
          <div className="grid gap-5 md:grid-cols-[1fr_300px]" aria-busy="true" aria-label="Loading gift cards">
            <div className="h-80 animate-pulse rounded-2xl bg-gray-100" />
            <div className="h-48 animate-pulse rounded-2xl bg-gray-100" />
          </div>
        ) : (
          <>
            <div role="group" aria-label="Gift cards" className="mb-5 flex gap-2 overflow-x-auto">
              {TABS.map(([key, label]) => (
                <button
                  key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
                  className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${tab === key ? 'border-brand bg-brand text-white' : 'border-gray-300 bg-white text-gray-700 hover:border-brand'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {tab === 'buy' && <BuyCard data={data} />}
            {tab === 'mine' && <MyCards data={data} fresh={paidCard} onBuy={() => setTab('buy')} />}
            {tab === 'add' && <AddCode onAdded={load} />}
          </>
        )}
      </div>
    </div>
  );
}
