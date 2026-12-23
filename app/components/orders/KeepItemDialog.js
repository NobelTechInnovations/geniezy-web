'use client';

import { useState } from 'react';
import Dialog from '../ui/Dialog';
import { orderApi } from '@/app/redux/services/apiService';

/** The buyer changes their mind about a return: it is closed, once and for all. */
export default function KeepItemDialog({ order, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const keep = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await orderApi.cancelReturn(order._id);
      if (!res?.success) throw new Error(res?.message);
      onDone(res.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not stop the return. Try again.');
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      title="Keep the item?"
      description={`Order #${order.order_number}`}
      onClose={onClose}
      busy={busy}
      footer={(
        <>
          <button type="button" onClick={onClose} disabled={busy} className="btn-plain min-h-11 px-5 text-sm">Go on with the return</button>
          <button type="button" onClick={keep} disabled={busy} className="btn min-h-11 px-5 text-sm">{busy ? 'Stopping…' : 'Keep the item'}</button>
        </>
      )}
    >
      <p className="text-sm text-gray-700">The return stops, nobody comes to collect the item and there is no refund for it. You can’t ask for this return again.</p>
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
    </Dialog>
  );
}
