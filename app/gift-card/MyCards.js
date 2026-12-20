"use client";

import { FiGift } from "react-icons/fi";
import { useToast } from "../components/ui/Toast";
import { rupees } from "../shared/payment";
import CardArt from "./CardArt";
import { cardDate, cardTitle, groupCode } from "./cards";

const STATUS = {
  awaiting_payment: ['Waiting for payment', 'text-amber-800'],
  active: ['Ready', 'text-brand'],
  redeemed: ['Added to a balance', 'text-brand'],
  failed: ['Payment failed', 'text-red-700'],
  cancelled: ['Cancelled', 'text-gray-600'],
  expired: ['Expired', 'text-gray-600'],
};

function Card({ card, fresh }) {
  const showToast = useToast();
  const [label, tone] = STATUS[card.status] || STATUS.active;

  const share = async () => {
    const text = `Here’s an Oykloom gift card for you: ${rupees(card.amount)}. Add it at ${window.location.origin}/gift-card or in the Oykloom app: ${groupCode(card.code)}`;
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      showToast('Copied. Paste it to whoever it is for.');
    } catch (err) {
      if (err?.name !== 'AbortError') showToast('Couldn’t share it. Select the code and copy it.', 'error');
    }
  };

  return (
    <li className={`card flex flex-wrap items-center gap-4 p-3 ${fresh ? 'border-brand' : ''}`}>
      <CardArt design={card.design} amount={card.amount} small />
      <div className="min-w-0 flex-1 basis-48">
        <p className={`text-xs font-semibold ${tone}`}>{label}</p>
        <p className="truncate text-sm font-semibold text-gray-900">{cardTitle(card)}</p>
        <p className="text-xs text-gray-600">{cardDate(card)}</p>
        {card.code && card.status === 'active' && (
          <div className="mt-1 flex flex-wrap items-center gap-x-3">
            <code className="select-all font-mono text-sm font-semibold tracking-wide text-gray-900">{groupCode(card.code)}</code>
            <button type="button" onClick={share} className="min-h-11 text-sm font-semibold text-brand hover:underline">Share the code</button>
          </div>
        )}
      </div>
    </li>
  );
}

/** The cards that reached this buyer and the ones they bought. fresh: the id of the one just paid for. */
export default function MyCards({ data, fresh, onBuy }) {
  const lists = [['Received', data.received], ['Bought by you', data.bought]].filter(([, cards]) => cards?.length);
  if (!lists.length) {
    return (
      <div className="card flex flex-col items-center py-14 text-center">
        <FiGift className="mb-3 text-4xl text-gray-300" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-gray-700">No gift cards yet</h2>
        <p className="mt-1 max-w-sm px-4 text-sm text-gray-500">Cards you buy, send or receive show here.</p>
        <button type="button" onClick={onBuy} className="btn mt-5 min-h-11 px-6 text-sm">Buy a gift card</button>
      </div>
    );
  }
  return lists.map(([title, cards]) => (
    <section key={title} className="mb-6">
      <h2 className="mb-2 text-base font-semibold text-gray-900">{title}</h2>
      <ul className="space-y-3">
        {cards.map((c) => <Card key={c.id} card={c} fresh={c.id === fresh} />)}
      </ul>
    </section>
  ));
}
