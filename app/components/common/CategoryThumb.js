'use client';

import { useState } from 'react';

/**
 * Category picture, or its first letter when there is no picture or it fails
 * to load (many category images on the server are missing).
 */
export default function CategoryThumb({ category, size = 'w-14 h-14', shape = 'rounded-lg' }) {
  const [failed, setFailed] = useState(false);
  const src = category.thumbnail || category.image || category.image_gallery?.[0];
  if (!src || failed) {
    return (
      <div className={`${size} ${shape} shrink-0 bg-brand-soft text-brand flex items-center justify-center text-lg font-semibold`} aria-hidden="true">
        {category.name?.[0]?.toUpperCase() || '?'}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" onError={() => setFailed(true)} className={`${size} ${shape} shrink-0 object-cover bg-gray-100`} />
  );
}
