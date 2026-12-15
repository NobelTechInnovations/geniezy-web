/** Holds the department row while the menu loads. */
export default function MenuSkeleton() {
  return (
    <div className="flex items-center gap-5 px-2.5" aria-hidden="true">
      {[56, 64, 104, 72, 112, 96, 120].map((width) => (
        <span key={width} style={{ width }} className="h-3.5 animate-pulse rounded bg-gray-200" />
      ))}
    </div>
  );
}
