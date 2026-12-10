import Link from 'next/link';
import { FiChevronLeft } from 'react-icons/fi';

// Shared layout and text styles for the policy pages. The words describe what
// the site does today; amounts are left to checkout and the seller panel,
// where staff can change them.

export const UPDATED = '10 December 2026';

export function PolicyPage({ title, intro, updated = UPDATED, children }) {
  return (
    <main className="bg-white">
      <article className="container mx-auto max-w-3xl px-4 py-8 leading-relaxed text-gray-700">
        <Link href="/policies" className="inline-flex min-h-11 items-center gap-1 text-sm text-brand hover:underline">
          <FiChevronLeft aria-hidden="true" /> All policies
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">{title}</h1>
        <p className="mt-1 text-xs text-gray-500">Last updated {updated}</p>
        {intro && <p className="mt-3 text-gray-600">{intro}</p>}
        {children}
      </article>
    </main>
  );
}

export const H2 = ({ id, children }) => (
  <h2 id={id} className="mt-8 scroll-mt-32 text-lg font-semibold text-gray-900">{children}</h2>
);

export const H3 = ({ children }) => <h3 className="mt-4 font-semibold text-gray-900">{children}</h3>;

export const P = ({ children }) => <p className="mt-2">{children}</p>;

export const List = ({ children }) => <ul className="mt-2 list-disc space-y-1.5 pl-5">{children}</ul>;

export const A = ({ href, children }) => (
  <Link href={href} className="font-medium text-brand hover:underline">{children}</Link>
);

/** "On this page" links for the longer policies. */
export function Contents({ items }) {
  return (
    <nav aria-label="On this page" className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm">
      <p className="font-semibold text-gray-900">On this page</p>
      <ol className="mt-2 grid list-decimal gap-x-6 gap-y-1 pl-5 sm:grid-cols-2">
        {items.map(([id, label]) => (
          <li key={id}><a href={`#${id}`} className="text-brand hover:underline">{label}</a></li>
        ))}
      </ol>
    </nav>
  );
}
