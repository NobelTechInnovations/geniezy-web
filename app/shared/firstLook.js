/**
 * What the product page can show while the rest loads: { title, photo }, or null.
 * info is the catalog's answer the server has kept for a few minutes, so no price from it.
 *   sku  the option the link names, if any: the page opens on its photo
 */
export function firstLook(info, sku) {
  const picked = info?.selected_combination;
  const other = sku && sku !== picked?.sku ? info?.variations?.find((v) => v.sku === sku) : null;
  const photo = (other ? other.image?.[0] : picked?.imageUrl?.[0]) || info?.main_image;
  return photo ? { title: other ? '' : info.title || '', photo } : null;
}
