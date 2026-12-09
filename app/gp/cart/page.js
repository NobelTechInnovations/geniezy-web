import { Suspense } from "react";
import ThankYouClient from "./ThankYouClient";

export const dynamic = "force-dynamic";
export const metadata = { title: 'Added to cart' };

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ThankYouClient />
    </Suspense>
  );
}


