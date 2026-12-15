import { redirect } from 'next/navigation';

/** My complaints moved under the account on 15 Dec 2026; the old address keeps its query (?new=1, ?order=…). */
export default async function OldComplaintsAddress({ searchParams }) {
  const pairs = Object.entries((await searchParams) || {}).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : v == null ? [] : [[k, v]]));
  const q = new URLSearchParams(pairs).toString();
  redirect(`/account/complaints${q ? `?${q}` : ''}`);
}
