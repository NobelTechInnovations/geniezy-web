'use client';

import { useRef, useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { accountApi } from '../redux/services/apiService';
import { locateBuyer, placeOfPincode } from '../services/deliveryLocation';

const EMPTY = { address: '', landmark: '', city: '', state: '', pincode: '', addressType: 'home', isDefault: true, name: '', phone: '' };
const digits = (v) => String(v).replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '').slice(0, 12);

const inputClass = 'field px-3 py-2 text-sm';

/**
 * New delivery address, or a saved one to change (old). "Use my current
 * location" fills it in and keeps the exact point; a pincode fills in the city
 * and state. Saves to the buyer's account (the server checks the point, or
 * finds the address on the map: that decides same-day vs standard delivery)
 * and hands it back through onSaved.
 *   near  the place chosen in the header: its city, state and pincode are the
 *         starting point of a first address
 */
export default function AddressForm({ onSaved, onCancel, makeDefault = true, near = null, old = null }) {
  const start = near?.pincode && near.city ? { city: near.city, state: near.state || '', pincode: near.pincode } : null;
  const [form, setForm] = useState(() => (old
    ? Object.fromEntries(Object.keys(EMPTY).map((k) => [k, old[k] ?? EMPTY[k]]))
    : { ...EMPTY, isDefault: makeDefault, ...start }));
  const [other, setOther] = useState(Boolean(old?.name || old?.phone)); // someone else receives it
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState(start ? 'City and pincode are from your delivery location. Change them if this order goes somewhere else.' : '');
  const [point, setPoint] = useState(null); // from the device, for this pincode only
  const lastPin = useRef(old?.pincode || start?.pincode || '');

  const locate = async () => {
    setLocating(true);
    setError('');
    setNote('');
    try {
      const p = await locateBuyer();
      if (!p.address) throw new Error('We found you, but this spot has no address on the map. Type it below.');
      // City, state and pincode have their own boxes.
      const street = p.address.replace(/\s*\d{6}$/, '').split(', ').filter((x) => x !== p.city && x !== p.state).join(', ');
      lastPin.current = p.pincode || '';
      setForm((f) => ({ ...f, address: street || f.address, city: p.city || f.city, state: p.state || f.state, pincode: p.pincode || f.pincode }));
      setPoint(p.rough ? null : { latitude: p.latitude, longitude: p.longitude, pincode: p.pincode || '' });
      setNote(p.rough
        ? `Your device could only place you within about ${p.rough} km. Check every line.`
        : `Add your flat or house number${p.sure ? '' : ' and check the pincode'}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLocating(false);
    }
  };

  const setPincode = async (value) => {
    const pincode = value.replace(/\D/g, '');
    setForm((f) => ({ ...f, pincode }));
    if (pincode.length !== 6 || pincode === lastPin.current) return;
    lastPin.current = pincode;
    const place = await placeOfPincode(pincode).catch(() => null);
    if (!place || lastPin.current !== pincode) return;
    setForm((f) => ({ ...f, city: f.city.trim() || place.city, state: f.state.trim() || place.state }));
  };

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
    if (other && (form.name.trim().length < 2 || !/^[6-9]\d{9}$/.test(form.phone))) {
      setError('Enter the name and the 10-digit mobile number of the person who receives it.');
      return;
    }
    setSaving(true);
    try {
      // The place on the map stays as it was saved, unless the address moved to another pincode.
      const was = old?.location?.coordinates;
      const at = point || (was && form.pincode.trim() === old.pincode ? { latitude: was[1], longitude: was[0] } : null);
      onSaved(await accountApi.saveAddress({
        ...form,
        pincode: form.pincode.trim(),
        country: 'India',
        name: other ? form.name.trim() : '',
        phone: other ? form.phone : '',
        ...(at && { latitude: at.latitude, longitude: at.longitude }),
      }, old?._id));
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'We couldn’t save this address. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      {error && <p role="alert" className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <button type="button" onClick={locate} disabled={locating || saving} className="btn-plain h-10 px-4 text-sm">
          <LocateFixed className="h-4 w-4 text-brand" aria-hidden="true" />
          {locating ? 'Finding you…' : 'Use my current location'}
        </button>
        {note && <p role="status" className="text-xs text-gray-600">{note}</p>}
      </div>

      <div>
        <label htmlFor="addr-line" className="mb-1 block text-[13px] font-medium text-gray-800">Flat, house no., building, street, area</label>
        <textarea id="addr-line" rows={2} value={form.address} onChange={set('address')} className={inputClass} autoComplete="street-address" required />
      </div>
      <div>
        <label htmlFor="addr-landmark" className="mb-1 block text-[13px] font-medium text-gray-800">Landmark <span className="text-gray-500">(optional)</span></label>
        <input id="addr-landmark" value={form.landmark} onChange={set('landmark')} className={inputClass} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="addr-city" className="mb-1 block text-[13px] font-medium text-gray-800">City</label>
          <input id="addr-city" value={form.city} onChange={set('city')} className={inputClass} autoComplete="address-level2" required />
        </div>
        <div>
          <label htmlFor="addr-state" className="mb-1 block text-[13px] font-medium text-gray-800">State</label>
          <input id="addr-state" value={form.state} onChange={set('state')} className={inputClass} autoComplete="address-level1" required />
        </div>
        <div>
          <label htmlFor="addr-pin" className="mb-1 block text-[13px] font-medium text-gray-800">Pincode</label>
          <input
            id="addr-pin"
            inputMode="numeric"
            maxLength={6}
            value={form.pincode}
            onChange={(e) => setPincode(e.target.value)}
            className={inputClass}
            autoComplete="postal-code"
            required
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2" role="radiogroup" aria-label="Address type">
          {['home', 'work', 'other'].map((t) => (
            <label key={t} className={`cursor-pointer rounded-sm border px-3.5 py-1.5 text-xs font-medium capitalize has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${form.addressType === t ? 'border-brand bg-brand-soft text-brand' : 'border-gray-300 text-gray-700 hover:border-gray-400'}`}>
              <input type="radio" name="addressType" value={t} checked={form.addressType === t} onChange={set('addressType')} className="sr-only" />
              {t}
            </label>
          ))}
        </div>
        <label className="flex items-center gap-2 text-[13px] text-gray-700">
          <input type="checkbox" checked={form.isDefault} onChange={set('isDefault')} className="check-premium" />
          Use as my default address
        </label>
      </div>
      <label className="flex items-center gap-2 text-[13px] text-gray-700">
        <input type="checkbox" checked={other} onChange={(e) => { setOther(e.target.checked); if (e.target.checked && !old) setForm((f) => ({ ...f, isDefault: false })); }} className="check-premium" />
        Someone else receives it there
      </label>
      {other && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="addr-name" className="mb-1 block text-[13px] font-medium text-gray-800">Their name</label>
            <input id="addr-name" value={form.name} onChange={set('name')} maxLength={60} className={inputClass} autoComplete="off" />
          </div>
          <div>
            <label htmlFor="addr-phone" className="mb-1 block text-[13px] font-medium text-gray-800">Their mobile number</label>
            <input id="addr-phone" inputMode="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: digits(e.target.value) }))} className={inputClass} autoComplete="off" />
          </div>
          <p className="text-xs text-gray-600 sm:col-span-2">The delivery partner calls them, not you.</p>
        </div>
      )}
      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={saving} className="btn h-10 px-6 text-sm">
          {saving ? 'Saving…' : 'Save address'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-plain h-10 px-5 text-sm">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
