'use client';

import { useEffect, useRef, useState } from 'react';
import { FiAlertCircle, FiCamera, FiX } from 'react-icons/fi';
import { orderApi } from '@/app/redux/services/apiService';
import { smallerPhoto } from '@/app/shared/returns';

const KINDS = 'image/jpeg,image/png,image/webp';

/**
 * The buyer's photos of what is wrong with an item. Each is made smaller and sent as soon as it is chosen;
 * the return request then only carries their links. photos: [{ id, src, url, failed, file }].
 */
export default function ReturnPhotos({ photos, onChange, max, needed, error }) {
  const input = useRef(null);
  const [full, setFull] = useState(false);
  const shown = useRef(new Set()); // previews to give back to the browser
  useEffect(() => {
    const links = shown.current;
    return () => links.forEach((src) => URL.revokeObjectURL(src));
  }, []);

  const send = async (photo) => {
    onChange((list) => list.map((p) => (p.id === photo.id ? { ...p, failed: null } : p)));
    try {
      const res = await orderApi.addReturnPhoto(await smallerPhoto(photo.file));
      if (!res?.data?.url) throw new Error();
      onChange((list) => list.map((p) => (p.id === photo.id ? { ...p, url: res.data.url } : p)));
    } catch (err) {
      onChange((list) => list.map((p) => (p.id === photo.id ? { ...p, failed: err.response?.data?.message || 'Not sent' } : p)));
    }
  };

  const add = (files) => {
    const free = max - photos.length;
    setFull(files.length > free);
    const added = [...files].slice(0, Math.max(0, free)).map((file) => {
      const src = URL.createObjectURL(file);
      shown.current.add(src);
      return { id: src, src, file, url: null, failed: null };
    });
    onChange((list) => [...list, ...added]);
    added.forEach(send);
  };

  return (
    <div>
      <p className="text-sm font-medium text-gray-800">
        Photos {needed > 0 ? `(at least ${needed})` : '(optional)'}
      </p>
      <p className="text-xs text-gray-600">
        {needed > 0 ? 'Show the problem clearly. Only the seller, the delivery partner and Oykloom can open them.' : 'Only the seller, the delivery partner and Oykloom can open them.'}
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {photos.map((p, i) => (
          <li key={p.id} className="relative h-20 w-20 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt={`Photo ${i + 1}`} loading="lazy" className={`h-full w-full object-cover ${p.url ? '' : 'opacity-50'}`} />
            {!p.url && !p.failed && (
              <span className="absolute inset-0 flex items-center justify-center" role="status" aria-label={`Sending photo ${i + 1}`}>
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand border-t-transparent" aria-hidden="true" />
              </span>
            )}
            {p.failed && (
              <button type="button" onClick={() => send(p)} title={p.failed} className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-white/80 text-[11px] font-semibold text-red-700">
                <FiAlertCircle aria-hidden="true" /> Send again
              </button>
            )}
            <button
              type="button"
              onClick={() => { onChange((list) => list.filter((x) => x.id !== p.id)); setFull(false); }}
              aria-label={`Remove photo ${i + 1}`}
              className="absolute right-0 top-0 flex h-7 w-7 items-center justify-center rounded-bl-lg bg-white/90 text-gray-700 hover:text-red-700"
            >
              <FiX aria-hidden="true" />
            </button>
          </li>
        ))}
        {photos.length < max && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className={`flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-xs text-gray-700 hover:bg-gray-50 ${error ? 'border-red-600' : 'border-gray-400'}`}
            >
              <FiCamera className="text-lg" aria-hidden="true" /> Add photo
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        accept={KINDS}
        multiple
        className="hidden"
        aria-label="Add photos"
        onChange={(e) => { add(e.target.files || []); e.target.value = ''; }}
      />
      {full && <p className="mt-1 text-xs text-gray-600">Up to {max} photos.</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
