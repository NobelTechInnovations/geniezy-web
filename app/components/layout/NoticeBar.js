'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CircleAlert, Info, Sparkles, X } from 'lucide-react';
import useSiteInfo from '@/app/hooks/useSiteInfo';
import { noticeHref, noticeKey, noticesToShow } from '@/app/shared/control';
import { deviceStorage } from '@/app/shared/referral';

const KEY = 'oykloom_notices_closed';
const LOOKS = {
  info: ['bg-brand-soft text-brand', Info],
  good: ['bg-[#f3fad2] text-brand-dark', Sparkles],
  warn: ['bg-[#fff4e0] text-[#8a4b00]', CircleAlert],
};

function closedBefore() {
  try {
    const list = JSON.parse(deviceStorage()?.getItem(KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** Staff's notices (Admin ▸ App & website), above the page. A closed one stays closed until its words change. */
export default function NoticeBar() {
  const control = useSiteInfo()?.control;
  const [hidden, setHidden] = useState([]);
  useEffect(() => setHidden(closedBefore()), []);
  const hide = (key) => {
    const next = [key, ...hidden].slice(0, 30);
    setHidden(next);
    try { deviceStorage()?.setItem(KEY, JSON.stringify(next)); } catch { /* closed for this visit only */ }
  };
  return noticesToShow(control, hidden).map((n) => {
    const [look, Icon] = LOOKS[n.look] || LOOKS.info;
    const href = noticeHref(n.link);
    return (
      <div key={noticeKey(n)} role="note" className={`flex items-center gap-2 px-3 text-[13px] font-medium md:px-6 ${look}`}>
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="min-w-0 flex-1 py-2.5">
          {href ? <Link href={href} className="underline underline-offset-2 hover:no-underline">{n.text}</Link> : n.text}
        </p>
        <button type="button" onClick={() => hide(noticeKey(n))} aria-label={`Hide: ${n.text}`} className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  });
}
