'use client';

import { useState } from 'react';
import api from '../redux/services/apiService';

const EMPTY = { address: '', landmark: '', city: '', state: '', pincode: '', addressType: 'home', isDefault: true };

const inputClass =
  'w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004bad] focus:border-transparent';

/**
 * New delivery address. Saves to the buyer's account (the server also finds
 * the address on the map, which decides same-day vs standard delivery) and
 * hands the saved address back through onSaved.
 */
export default function AddressForm({ onSaved, onCancel, makeDefault = true }) {
  const [form, setForm] = useState({ ...EMPTY, isDefault: makeDefault });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.address.trim() || !form.city.trim() || !form.state.trim()) {
      setError('Fill in the address, city and state.');
      return;
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      setError('Enter a 6-digit pincode.');
      return;
    }
    setSaving(true);
    try {
      const token = localStorage.getItem('geniezy_token');
      const response = await api.post(
        '/v1/shop/auth/add-address',
        { ...form, pincode: form.pincode.trim(), country: 'India' },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!response.data?.success) throw new Error(response.data?.message);
      onSaved(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'We couldn’t save this address. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      {error && <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-md px-3 py-2">{error}</p>}

      <div>
        <label htmlFor="addr-line" className="block text-xs font-medium text-gray-700 mb-1">Flat, house no., building, street, area</label>
        <textarea id="addr-line" rows={2} value={form.address} onChange={set('address')} className={inputClass} autoComplete="street-address" required />
      </div>
      <div>
        <label htmlFor="addr-landmark" className="block text-xs font-medium text-gray-700 mb-1">Landmark <span className="text-gray-400">(optional)</span></label>
        <input id="addr-landmark" value={form.landmark} onChange={set('landmark')} className={inputClass} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="addr-city" className="block text-xs font-medium text-gray-700 mb-1">City</label>
          <input id="addr-city" value={form.city} onChange={set('city')} className={inputClass} autoComplete="address-level2" required />
        </div>
        <div>
          <label htmlFor="addr-state" className="block text-xs font-medium text-gray-700 mb-1">State</label>
          <input id="addr-state" value={form.state} onChange={set('state')} className={inputClass} autoComplete="address-level1" required />
        </div>
        <div>
          <label htmlFor="addr-pin" className="block text-xs font-medium text-gray-700 mb-1">Pincode</label>
          <input
            id="addr-pin"
            inputMode="numeric"
            maxLength={6}
            value={form.pincode}
            onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value.replace(/\D/g, '') }))}
            className={inputClass}
            autoComplete="postal-code"
            required
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2" role="radiogroup" aria-label="Address type">
          {['home', 'work', 'other'].map((t) => (
            <label key={t} className={`text-xs px-3 py-1 rounded-full border cursor-pointer capitalize ${form.addressType === t ? 'border-[#004bad] bg-blue-50 text-[#004bad]' : 'border-gray-200 text-gray-600'}`}>
              <input type="radio" name="addressType" value={t} checked={form.addressType === t} onChange={set('addressType')} className="sr-only" />
              {t}
            </label>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-gray-600">
          <input type="checkbox" checked={form.isDefault} onChange={set('isDefault')} />
          Use as my default address
        </label>
      </div>
      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={saving} className="bg-[#004bad] text-white px-6 py-2 rounded-full text-sm font-semibold hover:bg-[#003a8c] disabled:opacity-60">
          {saving ? 'Saving…' : 'Save address'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded-full text-sm text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
