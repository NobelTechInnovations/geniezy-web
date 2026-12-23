import HomePage from './components/home/HomePage';

const API = process.env.CATALOG_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || '';

export const revalidate = 60; // seconds: a site key saved in the admin panel is on the page within a minute or two

/** The shop's site key in Oyklane Ads (Admin ▸ Settings ▸ Oyklane Ads), or null. */
async function oyklaneSiteKey() {
  try {
    const res = await fetch(`${API}/v1/shop/gz/site`, { next: { revalidate }, signal: AbortSignal.timeout(4000) });
    return (await res.json())?.data?.oyklane?.site_key || null;
  } catch {
    return null;
  }
}

/**
 * Home. The tag is how Oyklane Ads checks that this website is ours. It looks
 * for it again every month, so the key stays in the settings. The ads
 * themselves are components/ads/OyklaneSpace.js.
 */
export default async function Page() {
  const key = await oyklaneSiteKey();
  return (
    <>
      {key && <meta name="oyklane-ads-site" content={key} />}
      <HomePage />
    </>
  );
}
