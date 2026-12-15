const STAR = 'M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z';

function Row({ className }) {
  return (
    <span className={`flex ${className}`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 20 20" className="h-[1em] w-[1em] shrink-0" fill="currentColor"><path d={STAR} /></svg>
      ))}
    </span>
  );
}

/** Five stars filled to the rating (4.2 → four and a bit). The number next to it carries the meaning. */
export default function Stars({ value = 0, className = 'text-[14px]' }) {
  const pct = Math.max(0, Math.min(100, (Number(value) / 5) * 100));
  return (
    <span className={`relative inline-flex ${className}`} aria-hidden="true">
      <Row className="text-gray-300" />
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pct}%` }}><Row className="text-amber-500" /></span>
    </span>
  );
}
