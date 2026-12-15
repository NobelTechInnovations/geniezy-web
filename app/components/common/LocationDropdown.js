'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import LocationPicker from './LocationPicker';
import { useDeliveryLocation } from '../../hooks/useDeliveryLocation';
import { locationLabel, refreshSavedLocation } from '../../services/deliveryLocation';

/**
 * "Delivering to" in the header, with the location picker under it.
 *   variant  header (two lines), strip (one line, phones), menu (opened in the side menu)
 */
export default function LocationDropdown({ variant = 'header' }) {
  const { ready, location } = useDeliveryLocation();
  const [fresh, setFresh] = useState(null);
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => { refreshSavedLocation().then((next) => { if (next) setFresh(next); }); }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const current = fresh && location?.latitude === fresh.latitude ? fresh : location;
  // The space is held before the browser's saved place is read, so the header doesn't shift.
  const label = ready ? locationLabel(current) : ' ';

  const panel = (
    <>
      <p className="text-xs text-gray-600">Products and delivery times are shown for</p>
      <p className="mb-3 text-sm font-semibold text-gray-900">{label}</p>
      {/* Every list on the page was loaded for the old place, so reload. */}
      <LocationPicker onSaved={() => { setOpen(false); window.location.reload(); }} />
    </>
  );
  if (variant === 'menu') return panel;

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={ready ? current?.address || label : undefined}
        className={variant === 'strip'
          ? 'flex h-9 w-full items-center gap-1.5 px-3 text-left text-[13px] text-gray-800'
          : 'flex h-11 items-center gap-1.5 rounded-lg px-2 text-left hover:bg-gray-100'}
      >
        <MapPin className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
        {variant === 'strip' ? (
          <span className="min-w-0 truncate">Delivering to <span className="font-semibold">{label}</span></span>
        ) : (
          <span className="w-36 leading-tight lg:w-52">
            <span className="block text-[11px] text-gray-600">Delivering to</span>
            <span className="block truncate text-[13px] font-semibold text-gray-900">{label}</span>
          </span>
        )}
        <ChevronDown className={`h-4 w-4 shrink-0 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Delivery location"
          className={`card absolute top-full z-50 mt-1.5 p-4 shadow-lg ${variant === 'strip' ? 'left-3 right-3' : 'left-0 w-[22rem]'}`}
        >
          {panel}
        </div>
      )}
    </div>
  );
}
