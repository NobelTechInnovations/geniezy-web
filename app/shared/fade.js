/** A new page appears softly: only light, no movement. Nothing for people who asked their device for less of it. */
export function fadeIn(el, { reduced }) {
  if (reduced || !el?.animate) return;
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
}
