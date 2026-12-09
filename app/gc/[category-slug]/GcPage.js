"use client";

import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import ListingView from "../../components/listing/ListingView";
import { useBrowsingHistory } from "../../hooks/useBrowsingHistory";
import usePageTitle from "../../hooks/usePageTitle";

export default function CategoryPage() {
  const searchParams = useSearchParams();
  const categoryId = searchParams.get("gc_id");
  const [name, setName] = useState(null);
  const { addToHistory } = useBrowsingHistory();
  usePageTitle(name);

  // Runs once per category opened (ListingView de-duplicates filter changes).
  const onCategoryLoaded = useCallback((data) => {
    setName(data.category.name);
    const root = data.breadcrumb?.[0];
    addToHistory({
      type: "category",
      categoryId: btoa(String(data.category._id)),
      categoryName: data.category.name,
      categorySlug: data.category.slug,
      parentCategory: root && String(root._id) !== String(data.category._id) ? root.name : null,
    });
  }, [addToHistory]);

  return <ListingView key={categoryId} mode="category" categoryId={categoryId} onCategoryLoaded={onCategoryLoaded} />;
}
