"use client";

import { useState } from "react";
import { accountApi } from "../redux/services/apiService";
import { rupees } from "../shared/payment";
import { cleanCard, groupCode } from "./cards";

/** A code someone gave: its amount goes to the buyer's Oykloom balance. */
export default function AddCode({ onAdded }) {
  const [code, setCode] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(0);

  const add = async (e) => {
    e.preventDefault();
    setError('');
    setAdded(0);
    if (code.length !== 16) return setError('A gift card code has 16 letters and digits.');
    setAdding(true);
    try {
      const r = await accountApi.redeemGiftCard(code);
      setAdded(r.added);
      setCode('');
      onAdded();
    } catch (err) {
      setError(err.response?.data?.message || 'We couldn’t add the card. Please try again.');
    } finally {
      setAdding(false);
    }
    return undefined;
  };

  return (
    <form onSubmit={add} className="card max-w-xl p-5">
      <h2 className="text-base font-semibold text-gray-900">Add a gift card</h2>
      <p className="mt-1 text-sm text-gray-600">Cards sent to your mobile number are added by themselves; you don’t need a code for those.</p>
      <label htmlFor="gift-code" className="mt-4 block text-sm text-gray-700">Gift card code</label>
      <div className="mt-1 flex flex-wrap gap-2">
        <input
          id="gift-code" value={groupCode(code)} onChange={(e) => { setCode(cleanCard(e.target.value)); setError(''); }}
          placeholder="XXXX-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false}
          aria-invalid={Boolean(error)} aria-describedby={error ? 'gift-code-problem' : undefined}
          className="field min-h-11 min-w-0 flex-1 basis-56 px-3 font-mono text-sm tracking-wide"
        />
        <button type="submit" disabled={adding || !code} className="btn min-h-11 px-5 text-sm">{adding ? 'Adding…' : 'Add to balance'}</button>
      </div>
      {error && <p id="gift-code-problem" role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {added > 0 && <p role="status" className="mt-2 text-sm font-medium text-brand">{rupees(added)} added to your Oykloom balance. It pays first at checkout.</p>}
    </form>
  );
}
