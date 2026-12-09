import { Suspense } from 'react';
import DeliveryCategoryClient from '../DeliveryCategoryClient';

export const metadata = { title: 'Food' };

// Real products from the top-level "food" category; until that category
// exists the page says food isn't available yet (it used to show made-up
// products with pictures taken from other shopping sites).
export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
      <DeliveryCategoryClient slug="food" title="Food" />
    </Suspense>
  );
}
