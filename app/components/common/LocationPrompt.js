'use client';

import { useState } from 'react';
import { MapPin, LocateFixed } from 'lucide-react';
import { detectAndSaveLocation, resolveAndSavePincode } from './LocationDropdown';

/**
 * Inline "where should we deliver?" box for pages that need a location
 * (grocery, nearby rows). Saving fires the location event, so lists on the
 * page refresh by themselves.
 */
export default function LocationPrompt({ message = 'Set your delivery location to see what can reach you today.', className = '' }) {
  const [pincode, setPincode] = useState('');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  const run = async (kind, fn) => {
    setBusy(kind);
    setError(null);
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(null); }
  };

  return (
    <div className={`rounded-lg border border-brand/20 bg-brand/5 p-3 sm:p-4 ${className}`}>
      <p className="flex items-start gap-2 text-sm text-gray-800">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
        {message}
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => run('detect', detectAndSaveLocation)}
          disabled={!!busy}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <LocateFixed className="h-4 w-4" aria-hidden="true" />
          {busy === 'detect' ? 'Finding you…' : 'Use my current location'}
        </button>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run('pincode', () => resolveAndSavePincode(pincode)); }}>
          <label htmlFor="prompt-pincode" className="sr-only">Pincode</label>
          <input
            id="prompt-pincode"
            inputMode="numeric"
            maxLength={6}
            placeholder="Enter pincode"
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
            className="h-10 w-36 rounded-md border border-gray-300 bg-white px-3 text-sm focus:border-brand focus:outline-none"
          />
          <button type="submit" disabled={!!busy} className="h-10 rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:border-brand hover:text-brand disabled:opacity-60">
            {busy === 'pincode' ? 'Checking…' : 'Apply'}
          </button>
        </form>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
    </div>
  );
}
