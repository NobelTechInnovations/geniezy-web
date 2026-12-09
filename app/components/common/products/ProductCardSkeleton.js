/** Placeholder with the exact footprint of ProductCard, so nothing jumps when data lands. */
const ProductCardSkeleton = () => (
  <div className="flex h-full flex-col bg-white" aria-hidden="true">
    <div className="aspect-square w-full animate-pulse bg-gray-100 motion-reduce:animate-none" />
    <div className="flex flex-1 flex-col gap-2 pt-2">
      <div className="h-3 w-1/3 animate-pulse rounded bg-gray-100" />
      <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
      <div className="h-4 w-2/3 animate-pulse rounded bg-gray-100" />
      <div className="h-6 w-1/2 animate-pulse rounded bg-gray-100" />
      <div className="mt-auto h-9 w-full animate-pulse rounded-md bg-gray-100" />
    </div>
  </div>
);

export default ProductCardSkeleton;
