/** Something didn't load: what happened, and another try. */
export default function LoadProblem({ text, onRetry, className = '' }) {
  return (
    <div role="alert" className={`flex flex-wrap items-center justify-between gap-x-4 rounded-lg border border-red-200 bg-red-50 px-4 py-1 text-sm text-red-800 ${className}`}>
      <span className="py-2">{text}</span>
      <button type="button" onClick={() => onRetry()} className="min-h-11 font-semibold underline">Try again</button>
    </div>
  );
}
