/**
 * Our own photo links: …/img/<width>/<signature>/<original without https://, encoded>
 * (made in packages/events/src/photos.js). The signature covers the original only,
 * so a page may ask for the same photo in any of these widths.
 */
const WIDTHS = [160, 320, 480, 720, 1080, 1600];
// How wide a product's photo is on the screen, as measured: in a grid, and in a row that scrolls sideways.
export const CARD_SIZES = '(min-width: 1280px) 13vw, (min-width: 1024px) 20vw, (min-width: 640px) 28vw, 40vw';
export const ROW_SIZES = '(min-width: 1280px) 13vw, (min-width: 1024px) 15vw, (min-width: 640px) 20vw, 36vw';
// The large one on the product page.
export const LARGE_SIZES = '(min-width: 1024px) 36vw, 88vw';
const OURS = /^(.+\/img)\/\d+\/([\w-]{16}\/(.+))$/;

/** What a picture needs so that the browser takes the width it shows. */
export function photoSet(src) {
  const [, base, rest] = OURS.exec(src) || [];
  return base ? { src, srcSet: WIDTHS.map((w) => `${base}/${w}/${rest} ${w}w`).join(', ') } : { src };
}

/** The photo as it was uploaded: for when the photo service doesn't answer. */
export function originalPhoto(src) {
  const name = OURS.exec(src)?.[3];
  try { return name ? `https://${decodeURIComponent(name)}` : src; } catch { return src; }
}
