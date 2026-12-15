'use client';

import { useEffect, useId, useState } from 'react';
import { Briefcase, House, LocateFixed, MapPin, Search } from 'lucide-react';
import { findPlaces, locateBuyer, saveDeliveryPlace, savedAddresses, withPincode } from '../../services/deliveryLocation';

const ADDRESS_ICON = { home: House, work: Briefcase };

/** One place to pick: the area in bold, the rest of the address under it. */
function PlaceRow({ icon: Icon = MapPin, name, detail, onPick, disabled }) {
  return (
    <button
      type="button"
      onClick={onPick}
      disabled={disabled}
      className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-brand-faint disabled:opacity-60"
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-gray-900">{name}</span>
        <span className="line-clamp-2 text-xs text-gray-600">{detail}</span>
      </span>
    </button>
  );
}

/**
 * Picks the delivery location: current position, a search by area, street or
 * pincode, or one of the buyer's saved addresses. A found position whose
 * pincode isn't certain is shown for checking before it is saved.
 * onSaved(location) runs after it is stored.
 */
export default function LocationPicker({ onSaved, autoFocus = false }) {
  const [text, setText] = useState('');
  const [places, setPlaces] = useState(null); // null: not searched yet
  const [found, setFound] = useState(null);   // a position to check
  const [pin, setPin] = useState('');
  const [mine, setMine] = useState([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const inputId = useId();

  useEffect(() => {
    let alive = true;
    savedAddresses().then((list) => { if (alive) setMine(list.slice(0, 3)); });
    return () => { alive = false; };
  }, []);

  const run = async (what, fn) => {
    setBusy(what);
    setError('');
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(''); }
  };
  const keep = (place, source) => onSaved?.(saveDeliveryPlace(place, source));

  const locate = () => run('gps', async () => {
    setPlaces(null);
    const place = await locateBuyer();
    if (place.sure) { keep(place, 'gps'); return; }
    setFound(place);
    setPin(place.pincode || '');
  });
  const confirm = (e) => {
    e.preventDefault();
    run('confirm', async () => keep(await withPincode(found, pin), 'gps'));
  };
  const search = (e) => {
    e.preventDefault();
    run('search', async () => { setFound(null); setPlaces(null); setPlaces(await findPlaces(text)); });
  };

  return (
    <div className="text-left">
      {error && <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}

      {found ? (
        <form onSubmit={confirm} className="rounded-xl border border-gray-200 bg-brand-faint p-3">
          <p className="text-xs text-gray-600">{found.address ? 'You are near' : 'We found you, but this spot has no address on the map'}</p>
          {found.address && <p className="mt-0.5 text-sm font-semibold text-gray-900">{found.address}</p>}
          <p className="mt-1 text-xs text-gray-600">
            {found.rough
              ? `Your device could only place you within about ${found.rough} km. If the area is wrong, search for it instead.`
              : 'Check the pincode: your street may belong to the next one.'}
          </p>
          <label htmlFor={`${inputId}-pin`} className="mt-3 block text-xs font-medium text-gray-700">Your pincode</label>
          <div className="mt-1 flex gap-2">
            <input
              id={`${inputId}-pin`}
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              className="field h-10 min-w-0 flex-1 px-3 text-sm"
            />
            <button type="submit" disabled={!!busy} className="btn h-10 px-4 text-sm">{busy === 'confirm' ? 'Checking…' : 'Deliver here'}</button>
          </div>
          <button type="button" onClick={() => setFound(null)} className="mt-2 text-xs font-semibold text-brand hover:underline">Search for another area</button>
        </form>
      ) : (
        <>
          <button type="button" onClick={locate} disabled={!!busy} className="btn h-11 w-full px-4 text-sm">
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
            {busy === 'gps' ? 'Finding you…' : 'Use my current location'}
          </button>
          <form onSubmit={search} className="mt-3">
            <label htmlFor={inputId} className="mb-1 block text-xs font-medium text-gray-700">Or search your area, street or pincode</label>
            <div className="flex gap-2">
              <input
                id={inputId}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Nirman Nagar, Jaipur"
                maxLength={100}
                autoFocus={autoFocus}
                autoComplete="off"
                className="field h-10 min-w-0 flex-1 px-3 text-sm"
              />
              <button type="submit" disabled={!!busy} className="btn-plain h-10 px-3.5 text-sm">
                <Search className="h-4 w-4" aria-hidden="true" />
                {busy === 'search' ? 'Finding…' : 'Find'}
              </button>
            </div>
          </form>

          <div aria-live="polite">
            {places?.length === 0 && (
              <p className="mt-3 text-xs text-gray-600">No place found. Add the city (&ldquo;MG Road, Indore&rdquo;) or use the pincode.</p>
            )}
            {places?.length > 0 && (
              <ul className="mt-3 divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200">
                {places.map((p) => {
                  const [name, ...rest] = p.address.split(', ');
                  return (
                    <li key={`${p.latitude},${p.longitude}`}>
                      <PlaceRow name={name} detail={rest.join(', ') || p.label} disabled={!!busy} onPick={() => keep(p, 'search')} />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {!places && mine.length > 0 && (
            <div className="mt-4">
              <p className="mb-1.5 text-xs font-medium text-gray-700">Your saved addresses</p>
              <ul className="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200">
                {mine.map((a) => (
                  <li key={a.id}>
                    <PlaceRow
                      icon={ADDRESS_ICON[a.type] || MapPin}
                      name={`${a.type.replace(/^./, (c) => c.toUpperCase())}${a.isDefault ? ' (default)' : ''}`}
                      detail={a.address}
                      disabled={!!busy}
                      onPick={() => keep(a, 'address')}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
