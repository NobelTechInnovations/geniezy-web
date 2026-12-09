/**
 * Oykloom wordmark (same artwork as the seller panel). Plain <img> so the
 * SVG keeps its own sizing; set the height with className.
 */
export default function Logo({ className = 'h-7 w-auto' }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/oykloom-logo.svg" alt="Oykloom" className={className} />;
}
