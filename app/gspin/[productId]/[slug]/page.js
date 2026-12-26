import { Suspense } from "react";
import GspinPage from "./GspinPage";
import ProductSkeleton from "@/app/components/product-detail/ProductSkeleton";
import { firstLook } from "@/app/shared/firstLook";

// Search engines and link previews read this: the seller's search title and
// description (written by the seller or by AI), else the product's own title
// and description. On the server the catalog is read inside the network.
const CATALOG = (process.env.CATALOG_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

const plain = (s) => String(s || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

async function productInfo(gspin) {
  if (!CATALOG || !gspin) return null;
  try {
    const res = await fetch(`${CATALOG}/v1/shop/gz/catalog/listing/${encodeURIComponent(gspin)}/info`, {
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { productId } = await params;
  const d = await productInfo(productId);
  if (!d) return { title: "Product" };
  const desc = d.description || {};
  const title = clip(plain(desc.meta_title) || plain(d.title) || "Product", 70);
  const description = clip(plain(desc.meta_description) || plain(desc.description), 160) || undefined;
  const keywords = Array.isArray(desc.meta_details) && desc.meta_details.length ? desc.meta_details.slice(0, 20) : undefined;
  return {
    title,
    description,
    keywords,
    openGraph: { title, description, type: "website", siteName: "Oykloom" },
  };
}

/** The photo and the name come with the page itself; the rest once its program runs. */
async function Product({ params, searchParams }) {
  const [{ productId }, { p_sku }] = await Promise.all([params, searchParams]);
  return <GspinPage params={params} first={firstLook(await productInfo(productId), p_sku)} />;
}

export default function Page({ params, searchParams }) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <Product params={params} searchParams={searchParams} />
    </Suspense>
  );
}
