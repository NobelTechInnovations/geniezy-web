'use client';

import S3Image from '@/app/shared/utils/S3Image';

/**
 * Category picture, or its first letter when there is no picture or it fails
 * to load (many category images on the server are missing).
 */
export default function CategoryThumb({ category, size = 'w-14 h-14', shape = 'rounded-lg' }) {
  return (
    <S3Image
      src={category.thumbnail || category.image || category.image_gallery?.[0]}
      alt=""
      sizes="64px"
      objectFit="cover"
      className={`${size} ${shape} shrink-0 overflow-hidden`}
      fallback={(
        <span className="flex h-full w-full items-center justify-center bg-brand-soft text-lg font-semibold text-brand" aria-hidden="true">
          {category.name?.[0]?.toUpperCase() || '?'}
        </span>
      )}
    />
  );
}
