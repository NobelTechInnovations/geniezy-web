/**
 * "shop oykloom" wordmark (same artwork as the seller panel and the admin
 * console). Plain <img> so the SVG keeps its own sizing; set the height with
 * className. tone="dark" is the light version for dark backgrounds.
 */
export default function Logo({ className = 'h-9 w-auto', tone = 'light' }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={tone === 'dark' ? '/oykloom-logo-white.svg' : '/oykloom-logo.svg'} alt="shop oykloom" width="1700" height="519" loading="eager" className={className} />;
}
