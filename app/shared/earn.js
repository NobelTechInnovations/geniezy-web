// Affiliate commission is set per parent category (Admin ▸ Settings ▸ Fees), never per
// product. /menu sends it with each parent category, as affiliate_percent.

/** The parent category (one of /menu's departments) that a category sits under, or null. */
export function departmentOf(departments, categoryId) {
  if (!categoryId) return null;
  const holds = (c) => String(c._id) === String(categoryId) || (c.children || []).some(holds);
  return (departments || []).find(holds) || null;
}

/** What an affiliate earns in a parent category: "8%", or '' when nothing. */
export const earnPercent = (department) => (Number(department?.affiliate_percent) > 0 ? `${department.affiliate_percent}%` : '');
