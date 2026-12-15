import Link from 'next/link';
import { FiChevronLeft } from 'react-icons/fi';

// Shared layout and text styles for the policy pages. The words describe what
// the site does today; amounts are left to checkout and the seller panel,
// where staff can change them.

export const UPDATED = '10 December 2026';

/** updated={null} for pages whose numbers come live from the settings. */
export function PolicyPage({ title, intro, updated = UPDATED, children }) {
  return (
    <main className="bg-canvas">
      <div className="container mx-auto max-w-3xl px-3 py-5 sm:px-4 sm:py-6">
      <Link href="/policies" className="inline-flex min-h-11 items-center gap-1 text-sm text-brand hover:underline">
        <FiChevronLeft aria-hidden="true" /> All policies
      </Link>
      <article className="card px-5 py-6 leading-relaxed text-gray-700 sm:px-8 sm:py-8">
        <h1 className="text-xl font-semibold text-gray-900 sm:text-2xl">{title}</h1>
        {updated && <p className="mt-1 text-xs text-gray-500">Last updated {updated}</p>}
        {intro && <p className="mt-3 text-gray-600">{intro}</p>}
        {children}
      </article>
      </div>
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
    <nav aria-label="On this page" className="mt-5 rounded-xl border border-gray-200 bg-brand-faint p-4 text-sm">
      <p className="font-semibold text-gray-900">On this page</p>
      <ol className="mt-2 grid list-decimal gap-x-6 gap-y-1 pl-5 sm:grid-cols-2">
        {items.map(([id, label]) => (
          <li key={id}><a href={`#${id}`} className="text-brand hover:underline">{label}</a></li>
        ))}
      </ol>
    </nav>
  );
}
