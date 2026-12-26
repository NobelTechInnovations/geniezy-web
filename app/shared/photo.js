/**
 * Our own photo links: …/img/<width>/<signature>/<original without https://, encoded>
 * (made in packages/events/src/photos.js). The signature covers the original only,
 * so a page may ask for the same photo in any of these widths.
 */
const WIDTHS = [160, 320, 480, 720, 1080, 1600];
/** A product tile: 2 in a row on a phone, 3 on a tablet, 5 to 7 on a computer. */
export const CARD_SIZES = '(min-width: 1280px) 16vw, (min-width: 640px) 30vw, 46vw';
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
