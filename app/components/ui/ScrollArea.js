'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * A vertical scroll area with no default scrollbar (see .scroll-premium in
 * globals.css). When there is more above or below, that edge fades out, so
 * the buyer can tell the list goes on.
 */
export default function ScrollArea({ children, className = '', ...rest }) {
  const ref = useRef(null);
  const [fade, setFade] = useState('none');

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => {
      const top = el.scrollTop > 4;
      const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 4;
      setFade(top && bottom ? 'both' : top ? 'top' : bottom ? 'bottom' : 'none');
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => { el.removeEventListener('scroll', update); observer.disconnect(); };
  }, []);

  return (
    <div ref={ref} data-fade={fade} className={`scroll-premium scroll-fade ${className}`} {...rest}>
      <div>{children}</div>
    </div>
  );
}
