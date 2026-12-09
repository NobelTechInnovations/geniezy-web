/**
 * Every category opens the same listing page. Same-day-only departments
 * (grocery) are handled there from the category's own flag, so no slug
 * needs a special page any more.
 */
export function getCategoryRoute(category) {
  if (!category || !category.slug || !category._id) {
    return "/";
  }
  return `/gc/${category.slug}?gc_id=${category._id}`;
}
