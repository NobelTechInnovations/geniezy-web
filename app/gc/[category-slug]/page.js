import { Suspense } from "react";
import GcPage from "./GcPage";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] w-full bg-gray-50" aria-busy="true" />}>
      <GcPage />
    </Suspense>
  );
}


