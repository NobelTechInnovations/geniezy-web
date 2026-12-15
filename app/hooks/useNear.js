'use client';

import { useEffect, useState } from 'react';

/** True once the element is within `margin` px of the screen (stays true). For loading things further down the page. */
export function useNear(ref, margin = 600) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (near || !el) return undefined;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setNear(true);
    }, { rootMargin: `${margin}px 0px` });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, near]);
  return near;
}
