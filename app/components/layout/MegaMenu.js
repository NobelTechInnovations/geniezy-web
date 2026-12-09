'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, ChevronRight, Zap } from 'lucide-react';
import { getCategoryRoute } from '@/app/shared/utils/getCategoryRoute';
import { categoryIcon } from '@/app/shared/utils/categoryIcon';

/**
 * "All categories" mega menu: departments on the left, the focused
 * department's subcategories (and their own subcategories) on the right.
 * Opens on hover or click, works with the keyboard (Tab / Escape).
 */
export default function MegaMenu({ departments = [] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef(null);
  const button = useRef(null);
  const closeTimer = useRef(null);
  const pathname = usePathname();

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const enter = () => { clearTimeout(closeTimer.current); setOpen(true); };
  const leave = () => { closeTimer.current = setTimeout(() => setOpen(false), 150); };
  const current = departments[active] || departments[0];

  return (
    <div ref={box} className="relative shrink-0" onMouseEnter={enter} onMouseLeave={leave}>
      <button
        ref={button}
        type="button"
        // Hover has already opened it for a mouse, so a click keeps it open;
        // the keyboard (Enter / Space: detail 0) toggles it.
        onClick={(e) => setOpen((v) => (e.detail === 0 ? !v : true))}
        aria-expanded={open}
        aria-haspopup="true"
        className="flex h-9 items-center gap-2 rounded-md px-3 text-sm font-semibold text-brand hover:bg-brand/5 focus-visible:outline-2 focus-visible:outline-brand"
      >
        <Menu className="h-4 w-4" aria-hidden="true" /> All categories
      </button>

      {open && departments.length > 0 && (
        <div className="absolute left-0 top-full z-50 mt-1 flex w-[min(1000px,calc(100vw-3rem))] overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl">
          <ul className="scroll-premium max-h-[70vh] w-60 shrink-0 border-r border-gray-100 py-2">
            {departments.map((d, i) => {
              const Icon = categoryIcon(d);
              return (
                <li key={d._id}>
                  <Link
                    href={getCategoryRoute(d)}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    className={`flex items-center gap-2.5 px-4 py-2 text-sm ${i === active ? 'bg-brand/5 font-semibold text-brand' : 'text-gray-800 hover:bg-gray-50'}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{d.name}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>

          {current && (
            <div className="scroll-premium max-h-[70vh] min-w-0 flex-1 p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-base font-semibold text-gray-900">
                  {current.name}
                  {current.same_day_only && (
                    <span className="inline-flex items-center gap-1 rounded bg-green-50 px-1.5 py-0.5 text-[11px] font-medium text-green-800">
                      <Zap className="h-3 w-3" aria-hidden="true" /> Same-day only
                    </span>
                  )}
                </p>
                <Link href={getCategoryRoute(current)} className="text-sm font-semibold text-brand hover:underline">
                  See all {current.name}
                </Link>
              </div>
              <div className="columns-2 gap-8 xl:columns-3">
                {(current.children || []).map((sub) => (
                  <div key={sub._id} className="mb-4 break-inside-avoid">
                    <Link href={getCategoryRoute(sub)} className="text-[13px] font-semibold text-gray-900 hover:text-brand">
                      {sub.name}
                    </Link>
                    {sub.children?.length > 0 && (
                      <ul className="mt-1 space-y-0.5">
                        {sub.children.map((leaf) => (
                          <li key={leaf._id}>
                            <Link href={getCategoryRoute(leaf)} className="text-[13px] text-gray-600 hover:text-brand">{leaf.name}</Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
