'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FiChevronLeft, FiMapPin, FiPlus } from 'react-icons/fi';
import AddressForm from '../../checkout/AddressForm';
import Dialog from '../../components/ui/Dialog';
import usePageTitle from '../../hooks/usePageTitle';
import { accountApi } from '../../redux/services/apiService';

const line = (a) => [a.address, a.landmark, a.city, a.state, a.pincode].filter(Boolean).join(', ');
const title = (a) => (a.addressType || 'home').replace(/^./, (c) => c.toUpperCase());

/** The buyer's saved addresses: add, change, remove, and which one checkout starts with. */
export default function AddressesPage() {
  usePageTitle('Saved addresses');
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null); // {} = a new one, { old } = one to change
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setList((await accountApi.profile())?.addresses || []);
      setError('');
    } catch {
      setError('We couldn’t load your addresses. Please try again.');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (work) => {
    setBusy(true);
    try {
      await work();
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'That didn’t work. Please try again.');
    } finally {
      setBusy(false);
      setRemoving(null);
    }
  };

  return (
    <main className="min-h-screen bg-canvas">
      <div className="container mx-auto max-w-3xl px-4 py-6">
        <Link href="/account" className="inline-flex min-h-11 items-center gap-1 text-sm text-brand hover:underline"><FiChevronLeft aria-hidden="true" /> Your account</Link>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold text-gray-900">Saved addresses</h1>
          {list && !form && <button type="button" onClick={() => setForm({})} className="btn h-10 px-4 text-sm"><FiPlus aria-hidden="true" /> Add an address</button>}
        </div>
        {error && (
          <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error} {!list && <button type="button" onClick={load} className="font-medium underline">Try again</button>}
          </p>
        )}

        {form ? (
          <section className="card p-5">
            <h2 className="mb-3 font-semibold text-gray-900">{form.old ? 'Change this address' : 'New address'}</h2>
            <AddressForm key={form.old?._id || 'new'} old={form.old} makeDefault={!list?.length} onCancel={() => setForm(null)} onSaved={() => { setForm(null); load(); }} />
          </section>
        ) : !list ? (
          !error && <div className="h-32 animate-pulse rounded-xl bg-gray-200" aria-label="Loading" />
        ) : list.length === 0 ? (
          <div className="card px-6 py-10 text-center">
            <FiMapPin className="mx-auto text-3xl text-brand" aria-hidden="true" />
            <p className="mt-3 font-medium text-gray-900">No saved addresses</p>
            <p className="mt-1 text-sm text-gray-600">Add one, and checkout takes a few seconds.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {list.map((a) => (
              <li key={a._id} className="card p-4 text-sm">
                <p className="font-medium text-gray-900">
                  {title(a)}
                  {a.isDefault && <span className="ml-2 rounded-sm bg-brand-soft px-1.5 py-0.5 text-xs font-medium text-brand">Default</span>}
                </p>
                <p className="mt-1 text-gray-600">{line(a)}</p>
                {a.name && <p className="mt-1 text-gray-600">{a.name} receives it{a.phone && `, ${a.phone}`}</p>}
                <div className="mt-2 flex flex-wrap gap-x-5">
                  <button type="button" onClick={() => setForm({ old: a })} className="min-h-9 font-medium text-brand hover:underline" aria-label={`Change ${title(a)}, ${a.address}`}>Change</button>
                  {!a.isDefault && <button type="button" disabled={busy} onClick={() => run(() => accountApi.makeDefaultAddress(a._id))} className="min-h-9 font-medium text-brand hover:underline" aria-label={`Make ${title(a)}, ${a.address} the default address`}>Make default</button>}
                  <button type="button" disabled={busy} onClick={() => setRemoving(a)} className="min-h-9 font-medium text-red-700 hover:underline" aria-label={`Remove ${title(a)}, ${a.address}`}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {removing && (
        <Dialog
          open
          title="Remove this address?"
          onClose={() => setRemoving(null)}
          footer={(
            <>
              <button type="button" onClick={() => setRemoving(null)} className="btn-plain min-h-11 px-5 text-sm">Keep it</button>
              <button type="button" disabled={busy} onClick={() => run(() => accountApi.removeAddress(removing._id))} className="btn min-h-11 px-5 text-sm">{busy ? 'Removing…' : 'Remove'}</button>
            </>
          )}
        >
          <p className="text-sm text-gray-700">{line(removing)}</p>
          <p className="mt-2 text-sm text-gray-600">Orders already placed still go there.</p>
        </Dialog>
      )}
    </main>
  );
}
