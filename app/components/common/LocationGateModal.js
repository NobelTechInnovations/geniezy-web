'use client';

import LocationPicker from './LocationPicker';

// Blocking, one-time location capture: buyers set a location before browsing
// (current position, a search, or a saved address); it is kept for 30 days.
export default function LocationGateModal({ onResolved }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 sm:items-center sm:px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-gate-title"
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-2xl sm:p-6"
      >
        <h2 id="location-gate-title" className="text-lg font-semibold text-gray-900">Where should we deliver?</h2>
        <p className="mb-4 mt-1 text-sm text-gray-600">You&rsquo;ll see products from shops that can reach you, with the right delivery times.</p>
        <LocationPicker onSaved={onResolved} />
      </div>
    </div>
  );
}
