'use client';

import { useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { originalPhoto, photoSet } from '../photo';

/**
 * A photo by its public link, in the width it is shown.
 *   sizes      how wide it is shown (the picture's own `sizes`)
 *   first      seen as soon as the page opens: loaded before everything else
 *   objectFit  "contain" shows all of it; "cover" fills the box edge to edge
 *   fallback   what stands there when no picture comes (else a quiet placeholder)
 * When our small photo doesn't come, the original is asked for once.
 */
const S3Image = ({ src: given, alt = 'Product image', sizes, first = false, className = '', objectFit = 'contain', imgClassName = '', fallback }) => {
  // Some callers pass an image record ({ url, is_primary }) instead of a URL;
  // rendering that as-is requests "/[object Object]".
  const src = typeof given === 'string' ? given.trim() : (given?.url || given?.src || given?.imageUrl || '');
  const original = originalPhoto(src);
  const img = useRef(null);
  const [loaded, setLoaded] = useState(null);
  const [broken, setBroken] = useState([]);

  const shown = [src, original].find((url) => url && !broken.includes(url)) || null;

  // A picture can be there, or be broken, before the page's scripts run: then no event comes any more.
  useEffect(() => {
    const el = img.current;
    if (!el?.complete) return undefined;
    let here = true;
    el.decode().then(() => here && setLoaded(shown), () => here && setBroken((all) => [...all, shown]));
    return () => { here = false; };
  }, [shown]);

  if (!shown) {
    return (
      <div className={`relative ${className}`}>
        <div className={`absolute inset-0 flex items-center justify-center ${fallback ? '' : 'bg-gray-50 text-gray-300'}`}>
          {fallback || <ImageOff className="h-8 w-8" aria-hidden="true" />}
        </div>
      </div>
    );
  }
  return (
    <div className={`relative ${className}`}>
      {/* Until it is there: a quiet grey box behind it, no spinner. */}
      {loaded !== shown && <div className="absolute inset-0 bg-gray-100 animate-pulse motion-reduce:animate-none" aria-hidden="true" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={img}
        key={shown}
        {...(sizes ? { sizes, ...photoSet(shown) } : { src: shown })}
        alt={alt}
        loading={first ? 'eager' : 'lazy'}
        fetchPriority={first ? 'high' : undefined}
        decoding="async"
        className={`relative ${imgClassName}`}
        style={{ objectFit, width: '100%', height: '100%' }}
        onLoad={() => setLoaded(shown)}
        onError={() => setBroken((all) => [...all, shown])}
      />
    </div>
  );
};

export default S3Image;
