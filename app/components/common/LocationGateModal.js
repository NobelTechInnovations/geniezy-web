'use client';

import { useState } from 'react';
import { detectAndSaveLocation, resolveAndSavePincode } from './LocationDropdown';

// Blocking, one-time location capture — same UX pattern as Zomato/Blinkit:
// buyers must set a location before browsing, captured once via the browser
// geolocation API (or a manual pincode fallback) and cached (see
// LocationDropdown's 30-day localStorage cache), never polled continuously.
const LocationGateModal = ({ onResolved }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [pincode, setPincode] = useState('');

  const run = async (fn, { manualOnError = false } = {}) => {
    setLoading(true);
    setError(null);
    try {
      onResolved(await fn());
    } catch (e) {
      setError(e.message);
      if (manualOnError) setShowManualEntry(true);
    } finally {
      setLoading(false);
    }
  };

  const handleDetectLocation = () => run(detectAndSaveLocation, { manualOnError: true });
  const handleManualResolve = () => run(() => resolveAndSavePincode(pincode));

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-1">Set your delivery location</h2>
        <p className="text-sm text-gray-500 mb-5">
          We only show products from sellers who can deliver to you.
        </p>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-md px-3 py-2 mb-4">
            {error}
          </p>
        )}

        {!showManualEntry ? (
          <>
            <button
              onClick={handleDetectLocation}
              disabled={loading}
              className="w-full bg-[#004bad] text-white font-semibold py-2.5 rounded-full text-sm hover:bg-blue-800 transition disabled:opacity-60"
            >
              {loading ? 'Detecting…' : 'Use my current location'}
            </button>
            <button
              onClick={() => setShowManualEntry(true)}
              className="w-full text-[#004bad] text-sm font-medium py-2.5 mt-2 hover:underline"
            >
              Enter pincode manually
            </button>
          </>
        ) : (
          <>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter your 6-digit pincode"
              aria-label="Pincode"
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
              onKeyDown={(e) => { if (e.key === 'Enter') handleManualResolve(); }}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-[#004bad]"
            />
            <button
              onClick={handleManualResolve}
              disabled={loading}
              className="w-full bg-[#004bad] text-white font-semibold py-2.5 rounded-full text-sm hover:bg-blue-800 transition disabled:opacity-60"
            >
              {loading ? 'Setting location…' : 'Continue'}
            </button>
            <button
              onClick={() => { setShowManualEntry(false); setError(null); }}
              className="w-full text-gray-500 text-sm py-2.5 mt-1 hover:underline"
            >
              Back
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default LocationGateModal;
