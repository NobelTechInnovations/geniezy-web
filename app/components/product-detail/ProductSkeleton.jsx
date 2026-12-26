import S3Image from '@/app/shared/utils/S3Image';
import { LARGE_SIZES } from '@/app/shared/photo';

const Bar = ({ className }) => <div className={`animate-pulse rounded-md bg-gray-100 ${className}`} />;

/**
 * Shown while a product loads: the same card and columns as the product page, so nothing jumps.
 *   first  { title, photo } when the server knows them (shared/firstLook.js): there from the first moment
 */
export default function ProductSkeleton({ first }) {
  return (
    <main className="flex min-h-screen flex-col bg-canvas" aria-busy="true" aria-label="Loading the product">
      <div className="px-3 pt-3 sm:px-4 lg:px-6"><Bar className="h-[19.5px] w-72" /></div>
      <div className="w-full py-3 sm:px-4 sm:py-4 lg:px-6">
        <div className="card grid grid-cols-1 gap-5 rounded-none border-x-0 p-3 sm:rounded-2xl sm:border-x sm:p-5 lg:grid-cols-12 lg:gap-6">
          <div className="flex flex-col-reverse gap-3 lg:col-span-5 lg:flex-row lg:items-start">
            <div className="flex gap-2 p-1 lg:flex-col">
              {[0, 1, 2, 3].map((i) => <Bar key={i} className="h-16 w-16" />)}
            </div>
            {first?.photo ? (
              <div className="aspect-square w-full overflow-hidden rounded-2xl border border-gray-200 bg-white lg:w-auto lg:flex-1">
                <S3Image src={first.photo} alt={first.title || 'Product photo'} sizes={LARGE_SIZES} first className="h-full w-full p-3 lg:p-4" />
              </div>
            ) : <Bar className="aspect-square w-full lg:w-auto lg:flex-1" />}
          </div>
          <div className="space-y-3 lg:col-span-4">
            {first?.title
              ? <p className="text-xl font-semibold leading-snug text-gray-900 sm:text-[22px]">{first.title}</p>
              : <><Bar className="h-6 w-full" /><Bar className="h-6 w-2/3" /></>}
            <Bar className="h-4 w-24" />
            <Bar className="h-4 w-40" />
            <Bar className="mt-5 h-8 w-36" />
            <div className="flex gap-2 pt-2">
              <Bar className="h-24 flex-1" />
              <Bar className="h-24 flex-1" />
            </div>
            <Bar className="h-4 w-full" />
            <Bar className="h-4 w-5/6" />
          </div>
          <div className="space-y-3 lg:col-span-3">
            <Bar className="h-8 w-28" />
            <Bar className="h-4 w-full" />
            <Bar className="h-4 w-3/4" />
            <Bar className="h-11 w-full" />
            <Bar className="h-11 w-full" />
          </div>
        </div>
      </div>
      <div className="w-full space-y-4 px-3 pb-6 sm:px-4 lg:px-6">
        <div className="card space-y-3 p-5">
          <Bar className="h-5 w-40" />
          <Bar className="h-4 w-full" />
          <Bar className="h-4 w-5/6" />
        </div>
      </div>
    </main>
  );
}
