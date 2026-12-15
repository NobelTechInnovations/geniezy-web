'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

/** 1 … 4 5 [6] 7 8 … 20 */
function pageList(current, total) {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 1, total - 2, total - 3].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(`gap-${p}`);
    out.push(p);
  });
  return out;
}

export default function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  const base = 'h-10 min-w-10 px-3 text-sm';
  return (
    <nav aria-label="Pages" className="mt-6 flex flex-wrap items-center justify-center gap-1.5">
      <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} className={`btn-plain ${base} gap-1`}>
        <ChevronLeft className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">Previous</span>
      </button>
      {pageList(page, pages).map((p) => (typeof p === 'string' ? (
        <span key={p} className="px-1 text-gray-400" aria-hidden="true">…</span>
      ) : (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={`${p === page ? 'btn' : 'btn-plain'} ${base}`}
        >
          {p}
        </button>
      )))}
      <button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)} className={`btn-plain ${base} gap-1`}>
        <span className="hidden sm:inline">Next</span> <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
