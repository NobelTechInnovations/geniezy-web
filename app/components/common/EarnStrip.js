'use client';

import Link from 'next/link';
import { ChevronRight, Share2 } from 'lucide-react';
import { useMenu } from '../../hooks/useMenu';
import { departmentOf, earnPercent } from '../../shared/earn';

/** "Earn 8% when someone buys Fashion from your link": the affiliate commission of the parent category a page is in. */
export default function EarnStrip({ categoryId, className = '' }) {
  const { menu } = useMenu();
  const department = departmentOf(menu.departments, categoryId);
  const percent = earnPercent(department);
  if (!percent) return null;
  return (
    <Link href="/share-and-earn" className={`flex items-center gap-2 rounded-lg border border-gray-200 bg-brand-faint px-3 py-2 text-xs text-gray-800 hover:border-brand sm:text-[13px] ${className}`}>
      <Share2 className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
      <span className="min-w-0 flex-1"><strong className="font-semibold text-brand">Earn {percent}</strong> when someone buys {department.name} from your link</span>
      <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
    </Link>
  );
}
