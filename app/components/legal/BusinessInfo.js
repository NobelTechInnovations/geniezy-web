'use client';

import Link from 'next/link';
import useSiteInfo from '@/app/hooks/useSiteInfo';
import { openCookieSettings } from '@/app/services/consent';

// Who runs the shop, from admin ▸ Settings ▸ Business. A field staff have not
// filled in yet is left out rather than shown as a placeholder.

const LINK = 'font-medium text-brand hover:underline';
const oneLine = (s) => String(s || '').split('\n').join(', ');
const tel = (s) => `tel:${String(s || '').replace(/[^\d+]/g, '')}`;

/** "Oykloom Private Limited" once set, else the fallback. */
export function LegalName({ fallback = 'Oykloom' }) {
  const info = useSiteInfo();
  return <>{info?.business?.legal_name || fallback}</>;
}

/** Legal name, registered office, CIN and GSTIN. */
export function CompanyDetails() {
  const b = useSiteInfo()?.business;
  if (!b?.legal_name && !b?.registered_address) return null;
  return (
    <dl className="mt-3 grid gap-x-6 gap-y-2 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm sm:grid-cols-[max-content_1fr]">
      {b.legal_name && (<><dt className="text-gray-500">Company</dt><dd className="font-medium text-gray-900">{b.legal_name}</dd></>)}
      {b.registered_address && (<><dt className="text-gray-500">Registered office</dt><dd className="whitespace-pre-line text-gray-900">{b.registered_address}</dd></>)}
      {b.cin && (<><dt className="text-gray-500">CIN</dt><dd className="text-gray-900">{b.cin}</dd></>)}
      {b.gstin && (<><dt className="text-gray-500">GSTIN</dt><dd className="text-gray-900">{b.gstin}</dd></>)}
    </dl>
  );
}

/** Customer care email, phone and hours; Help & FAQs when none are set yet. */
export function CustomerCare() {
  const b = useSiteInfo()?.business;
  if (!b?.support_email && !b?.support_phone) {
    return <p className="mt-2">Reach customer care from <Link href="/help" className={LINK}>Help &amp; FAQs</Link>.</p>;
  }
  return (
    <ul className="mt-2 space-y-1">
      {b.support_email && <li>Email: <a href={`mailto:${b.support_email}`} className={LINK}>{b.support_email}</a></li>}
      {b.support_phone && <li>Phone: <a href={tel(b.support_phone)} className={LINK}>{b.support_phone}</a>{b.support_hours ? ` (${b.support_hours})` : ''}</li>}
    </ul>
  );
}

/** The grievance officer's name, designation and contact. */
export function GrievanceOfficer() {
  const b = useSiteInfo()?.business;
  if (!b?.grievance_name || (!b?.grievance_email && !b?.grievance_phone)) {
    return (
      <p className="mt-2 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm">
        Write to customer care from <Link href="/help" className={LINK}>Help &amp; FAQs</Link> and ask for your complaint to go to the grievance officer.
      </p>
    );
  }
  return (
    <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm">
      <p className="font-semibold text-gray-900">{b.grievance_name}</p>
      {b.grievance_designation && <p className="text-gray-600">{b.grievance_designation}{b.legal_name ? `, ${b.legal_name}` : ''}</p>}
      <ul className="mt-2 space-y-1">
        {b.grievance_email && <li>Email: <a href={`mailto:${b.grievance_email}`} className={LINK}>{b.grievance_email}</a></li>}
        {b.grievance_phone && <li>Phone: <a href={tel(b.grievance_phone)} className={LINK}>{b.grievance_phone}</a></li>}
        {b.registered_address && <li>Post: {oneLine(b.registered_address)}</li>}
      </ul>
    </div>
  );
}

/** Footer line: who operates the shop, with GSTIN and CIN when set. */
export function FooterCompanyLine() {
  const b = useSiteInfo()?.business;
  if (!b?.legal_name) return null;
  const parts = [
    `Operated by ${b.legal_name}${b.registered_address ? `, ${oneLine(b.registered_address)}` : ''}`,
    b.gstin && `GSTIN ${b.gstin}`,
    b.cin && `CIN ${b.cin}`,
  ].filter(Boolean);
  return <p className="text-[11px] leading-5 text-gray-400">{parts.join(' · ')}</p>;
}

/** Footer: customer care contact under the logo. */
export function FooterCare() {
  const b = useSiteInfo()?.business;
  if (!b?.support_email && !b?.support_phone) return null;
  return (
    <ul className="mt-2 space-y-0.5 text-xs text-gray-500">
      <li className="font-semibold text-gray-700">Customer care{b.support_hours ? ` (${b.support_hours})` : ''}</li>
      {b.support_phone && <li><a href={tel(b.support_phone)} className="hover:text-brand">{b.support_phone}</a></li>}
      {b.support_email && <li><a href={`mailto:${b.support_email}`} className="hover:text-brand">{b.support_email}</a></li>}
    </ul>
  );
}

/** Opens the cookie banner on its choices. */
export function CookieSettingsButton({ className = '', children = 'Cookie settings' }) {
  return (
    <button type="button" onClick={openCookieSettings} className={className}>
      {children}
    </button>
  );
}
