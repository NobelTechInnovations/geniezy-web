"use client";

import { useEffect, useState } from "react";
import { accountApi } from "../redux/services/apiService";
import { OrderService } from "../services/cart/orderPlaceService";
import { USER_KEY } from "../services/session";
import { rupees } from "../shared/payment";
import CardArt, { DESIGN, designOf } from "./CardArt";
import { amountProblem, buyBody, phoneProblem } from "./cards";

const AMOUNTS = [250, 500, 1000, 2000, 5000];
const FIELD = 'field mt-1 min-h-11 px-3 text-sm';
const CHOICE = 'relative cursor-pointer rounded-xl border border-gray-200 hover:border-brand has-[:checked]:border-brand has-[:checked]:bg-brand-faint has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand';

/** Choose a card, who it is for, and pay for it on PayU's page. */
export default function BuyCard({ data }) {
  const [form, setForm] = useState({ design: 'classic', amount: 500, to: 'phone', phone: '', name: '', from: '', message: '' });
  const [typed, setTyped] = useState(''); // an amount of their own, instead of the ones offered
  const [tried, setTried] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    try {
      const name = JSON.parse(localStorage.getItem(USER_KEY) || 'null')?.name?.trim();
      if (name) setForm((f) => ({ ...f, from: f.from || name.slice(0, 40) }));
    } catch {
      // no name kept: the buyer types it
    }
  }, []);

  const { limits } = data;
  const amount = typed ? Number(typed) : form.amount;
  const badAmount = amountProblem(amount, limits);
  const badPhone = form.to === 'phone' ? phoneProblem(form.phone) : '';

  const pay = async (e) => {
    e.preventDefault();
    setTried(true);
    setError('');
    if (badAmount || badPhone) return;
    setPaying(true);
    try {
      OrderService.goToGateway(await accountApi.buyGiftCard(buyBody({ ...form, amount })));
    } catch (err) {
      setError(err.response?.data?.message || 'We couldn’t start the payment. Please try again.');
      setPaying(false);
    }
  };

  return (
    <form onSubmit={pay} noValidate className="grid items-start gap-5 md:grid-cols-[1fr_300px]">
      <div className="card space-y-5 p-5">
        <fieldset>
          <legend className="text-sm font-semibold text-gray-900">Design</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {(data.designs?.length ? data.designs : Object.keys(DESIGN)).map((key) => {
              const { name, bg, Icon } = designOf(key);
              return (
                <label key={key} className={`${CHOICE} flex min-h-11 items-center gap-2 py-1.5 pl-1.5 pr-3 text-sm`}>
                  <input type="radio" name="design" value={key} checked={form.design === key} onChange={() => set('design', key)} className="sr-only" />
                  <span className="flex h-8 w-11 items-center justify-center rounded-lg" style={{ backgroundColor: bg }}><Icon className="h-4 w-4 text-lime" aria-hidden="true" /></span>
                  {name}
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-gray-900">Amount</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {AMOUNTS.filter((a) => a >= limits.min && a <= limits.max).map((a) => (
              <label key={a} className={`${CHOICE} flex min-h-11 items-center px-4 text-sm font-semibold`}>
                <input type="radio" name="amount" value={a} checked={!typed && form.amount === a} onChange={() => { set('amount', a); setTyped(''); }} className="sr-only" />
                {rupees(a)}
              </label>
            ))}
          </div>
          <label htmlFor="gift-amount" className="mt-3 block text-sm text-gray-700">Or another amount, from {rupees(limits.min)} to {rupees(limits.max)}</label>
          <input
            id="gift-amount" inputMode="numeric" value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="₹" aria-invalid={Boolean(typed && badAmount)} aria-describedby={typed && badAmount ? 'gift-amount-problem' : undefined}
            className={`${FIELD} sm:max-w-60`}
          />
          {typed && badAmount && <p id="gift-amount-problem" className="mt-1 text-xs text-red-700">{badAmount}</p>}
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-gray-900">Who is it for?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {[['phone', 'Send to someone', 'It goes to their Oykloom balance'], ['self', 'For me', 'You get a code to give or use']].map(([key, title, sub]) => (
              <label key={key} className={`${CHOICE} flex items-start gap-3 p-3`}>
                <input type="radio" name="to" value={key} checked={form.to === key} onChange={() => set('to', key)} className="radio-premium mt-0.5" />
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="block text-xs text-gray-600">{sub}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {form.to === 'phone' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="gift-phone" className="block text-sm text-gray-700">Their mobile number</label>
              <input
                id="gift-phone" type="tel" inputMode="tel" autoComplete="off" value={form.phone} onChange={(e) => set('phone', e.target.value.replace(/[^\d+ ]/g, '').slice(0, 14))}
                placeholder="10-digit number" aria-invalid={Boolean(tried && badPhone)} aria-describedby={tried && badPhone ? 'gift-phone-problem' : undefined} className={FIELD}
              />
              {tried && badPhone && <p id="gift-phone-problem" className="mt-1 text-xs text-red-700">{badPhone}</p>}
            </div>
            <div>
              <label htmlFor="gift-name" className="block text-sm text-gray-700">Their name (optional)</label>
              <input id="gift-name" autoComplete="off" maxLength={40} value={form.name} onChange={(e) => set('name', e.target.value)} className={FIELD} />
            </div>
          </div>
        )}
        <div>
          <label htmlFor="gift-from" className="block text-sm text-gray-700">From</label>
          <input id="gift-from" autoComplete="name" maxLength={40} value={form.from} onChange={(e) => set('from', e.target.value)} placeholder="Your name" className={`${FIELD} sm:max-w-60`} />
        </div>
        <div>
          <label htmlFor="gift-message" className="block text-sm text-gray-700">Message (optional)</label>
          <textarea id="gift-message" rows={2} maxLength={200} value={form.message} onChange={(e) => set('message', e.target.value)} className="field mt-1 px-3 py-2 text-sm" />
        </div>
      </div>

      <div className="space-y-3 md:sticky md:top-[calc(var(--header-h)+16px)]">
        <CardArt design={form.design} amount={badAmount ? 0 : amount} to={form.to === 'phone' ? form.name.trim() : ''} from={form.from.trim()} note={form.message.trim()} />
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {data.payu ? (
          <button type="submit" disabled={paying} className="btn min-h-12 w-full text-base">
            {paying ? 'Opening PayU…' : badAmount ? 'Pay' : `Pay ${rupees(amount)}`}
          </button>
        ) : (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Online payment isn’t set up yet, so gift cards can’t be bought right now.</p>
        )}
        <p className="text-xs text-gray-600">
          Paid online by UPI, card or net banking on PayU’s secure page. A card must be added within {limits.validity_days} days, and can’t be swapped for cash.
        </p>
      </div>
    </form>
  );
}
