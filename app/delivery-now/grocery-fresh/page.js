import { Suspense } from 'react';
import DeliveryCategoryClient from '../DeliveryCategoryClient';

export const metadata = { title: 'Fresh groceries' };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <DeliveryCategoryClient slug="grocery-fresh" title="Fresh groceries" />
    </Suspense>
  );
}
