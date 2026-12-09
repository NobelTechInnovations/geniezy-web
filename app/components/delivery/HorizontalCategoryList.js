import Link from 'next/link';
import CategoryThumb from '../common/CategoryThumb';

const TileSkeleton = () => (
  <div className="flex flex-col items-center w-20 shrink-0">
    <div className="w-16 h-16 rounded-full bg-gray-200 animate-pulse mb-2" />
    <div className="h-3 w-14 bg-gray-200 rounded animate-pulse" />
  </div>
);

/**
 * Round sub-category tiles for an aisle page (groceries, food…). The tile
 * for the category being shown is highlighted; hrefFor(category) builds
 * each tile's link.
 */
export default function HorizontalCategoryList({ categories, loading, activeId, hrefFor }) {
  if (loading) {
    return (
      <div className="flex gap-3 sm:gap-5 overflow-hidden py-2 mb-4">
        {Array.from({ length: 8 }).map((_, i) => <TileSkeleton key={i} />)}
      </div>
    );
  }
  if (!categories?.length) return null;

  return (
    <nav
      aria-label="Sub-categories"
      className="flex gap-3 sm:gap-5 overflow-x-auto py-2 mb-4 -mx-4 px-4"
      style={{ scrollbarWidth: 'none' }}
    >
      {categories.map((cat) => {
        const active = String(cat._id) === String(activeId);
        return (
          <Link
            key={cat._id}
            href={hrefFor(cat)}
            aria-current={active ? 'page' : undefined}
            className="group flex flex-col items-center w-20 shrink-0"
          >
            <span className={`rounded-full p-0.5 border-2 transition-colors ${active ? 'border-brand' : 'border-transparent group-hover:border-brand/40'}`}>
              <CategoryThumb category={cat} size="w-16 h-16" shape="rounded-full" />
            </span>
            <span className={`mt-1 text-xs text-center leading-tight line-clamp-2 ${active ? 'text-brand font-semibold' : 'text-gray-700 group-hover:text-brand'}`}>
              {cat.name}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
