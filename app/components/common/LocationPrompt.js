'use client';

import { MapPin } from 'lucide-react';
import LocationPicker from './LocationPicker';

/**
 * Inline "where should we deliver?" box for pages that need a location
 * (grocery, nearby rows). Saving fires the location event, so lists on the
 * page refresh by themselves.
 */
export default function LocationPrompt({ message = 'Set your delivery location to see what can reach you today.', className = '' }) {
  return (
    <div className={`card p-4 ${className}`}>
      <p className="mb-3 flex items-start gap-2 text-sm font-medium text-gray-900">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
        {message}
      </p>
      <div className="max-w-md"><LocationPicker /></div>
    </div>
  );
}
