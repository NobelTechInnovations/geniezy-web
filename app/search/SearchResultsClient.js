'use client';

import { useSearchParams } from 'next/navigation';
import ListingView from '../components/listing/ListingView';

/** /search?q=… (search) and /search?sort=… without q (browse deals, new arrivals…). */
export default function SearchResultsClient() {
  const searchParams = useSearchParams();
  const query = (searchParams.get('q') || '').trim();
  return <ListingView key={query} mode="search" query={query} />;
}
