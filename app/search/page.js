import { Suspense } from "react";
import SearchResultsClient from "./SearchResultsClient";

export async function generateMetadata({ searchParams }) {
  const q = String((await searchParams)?.q || '').trim();
  return { title: q ? `Results for “${q.slice(0, 60)}”` : 'Search' };
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] w-full bg-gray-50" aria-busy="true" />}>
      <SearchResultsClient />
    </Suspense>
  );
}
