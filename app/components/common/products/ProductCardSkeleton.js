/** Placeholder with the footprint of ProductCard, so nothing jumps when data lands. */
const bar = 'animate-pulse rounded bg-gray-100 motion-reduce:animate-none';

const ProductCardSkeleton = ({ framed = true }) => (
  <div className={`flex h-full flex-col bg-white ${framed ? 'overflow-hidden rounded-xl border border-gray-200' : ''}`} aria-hidden="true">
    <div className={`aspect-square w-full animate-pulse bg-gray-100 motion-reduce:animate-none ${framed ? '' : 'rounded-xl'}`} />
    <div className={`flex flex-1 flex-col gap-2 pt-3 ${framed ? 'px-3 pb-3' : ''}`}>
      <div className={`h-3.5 w-1/3 ${bar}`} />
      <div className={`h-3.5 w-full ${bar}`} />
      <div className={`h-3.5 w-2/3 ${bar}`} />
      <div className={`h-3.5 w-1/2 ${bar}`} />
      <div className={`h-6 w-3/5 ${bar}`} />
      <div className={`h-3.5 w-1/2 ${bar}`} />
      <div className={`mt-auto h-9 w-full ${bar} rounded-[10px]`} />
    </div>
  </div>
);

export default ProductCardSkeleton;
