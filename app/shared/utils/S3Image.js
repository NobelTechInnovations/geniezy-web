'use client';

import { useState, useEffect } from 'react';
import { ImageOff } from 'lucide-react';

/**
 * A product photo by its public link. Uploads are stored by the API and come back
 * as public URLs, so nothing here signs links or needs storage keys.
 * A missing or broken photo shows fallbackSrc, or a quiet placeholder.
 */
const S3Image = ({
    src: rawSrc,
    alt,
    width = '',
    height = '',
    className = '',
    fallbackSrc = null,
    // How the photo fills its box. "contain" shows all of it; "cover" fills
    // the box edge to edge (product cards).
    objectFit = 'contain',
    imgClassName = '',
  }) => {
  // Some callers pass an image record ({ url, is_primary }) instead of a URL;
  // rendering that as-is requests "/[object Object]".
  const src = typeof rawSrc === 'string' ? rawSrc.trim() : (rawSrc?.url || rawSrc?.src || rawSrc?.imageUrl || '');
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [failedSrc, setFailedSrc] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const failed = !src || failedSrc === src;
  const loading = !failed && loadedSrc !== src;
  const pulse = <div className="absolute inset-0 bg-gray-100 animate-pulse motion-reduce:animate-none" aria-hidden="true" />;

  // While the photo loads: a quiet grey box the size of the photo, no spinner.
  if (!mounted) {
    return (
      <div className={`relative ${className}`} style={{ width, height }}>
        {pulse}
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {loading && pulse}
      {/* No picture, or it failed to load: a quiet placeholder, never an empty box. */}
      {failed && !fallbackSrc && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 text-gray-300">
          <ImageOff className="h-8 w-8" aria-hidden="true" />
        </div>
      )}
      {(!failed || fallbackSrc) && (
        <img
          src={failed ? fallbackSrc : src}
          alt={alt ?? 'Product image'}
          loading="lazy"
          decoding="async"
          width={width}
          height={height}
          className={`${loading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-200 ${imgClassName}`}
          style={{
            objectFit,
            width: '100%',
            height: '100%'
          }}
          onError={() => setFailedSrc(src)}
          onLoad={() => setLoadedSrc(src)}
        />
      )}
    </div>
  );
};

export default S3Image;
