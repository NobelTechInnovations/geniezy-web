'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FiChevronRight } from 'react-icons/fi';
import { categoryApi } from '../redux/services/apiService';
import { getCategoryRoute } from '../shared/utils/getCategoryRoute';
import CategoryThumb from '../components/common/CategoryThumb';
import { useMenu } from '../hooks/useMenu';
import { departmentOf, earnPercent } from '../shared/earn';

const isActive = (c) => !c.status || c.status === 'active';

function CategoryCard({ category, earns }) {
  const children = (category.children || []).filter(isActive);
  return (
    <section className="card p-4 flex flex-col">
      <Link href={getCategoryRoute(category)} className="flex items-center gap-3 group">
        <CategoryThumb category={category} />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-gray-900 group-hover:text-brand truncate">{category.name}</h2>
          <p className="text-xs text-gray-600">
            {children.length ? `${children.length} sub-categor${children.length === 1 ? 'y' : 'ies'}` : 'Shop all products'}
            {earns && <> · <span className="font-semibold text-brand">Earn {earns}</span></>}
          </p>
        </div>
        <FiChevronRight className="text-gray-400 group-hover:text-brand shrink-0" />
      </Link>

      {children.length > 0 && (
        <ul className="mt-3 pt-3 border-t border-gray-200 flex flex-wrap gap-2">
          {children.map((child) => (
            <li key={child._id}>
              <Link
                href={getCategoryRoute(child)}
                className="inline-block rounded-full border border-gray-300 px-3 py-1.5 text-xs text-gray-800 hover:border-brand hover:bg-brand-faint hover:text-brand"
              >
                {child.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function CategoriesClient() {
  const [categories, setCategories] = useState(null);
  const { menu } = useMenu(); // what an affiliate earns in each
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    setCategories(null);
    try {
      const response = await categoryApi.getCategoryTree();
      setCategories((response?.data || []).filter(isActive));
    } catch (err) {
      setError(err.response?.data?.message || 'We could not load categories. Check your connection and try again.');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <main className="bg-canvas min-h-screen">
      <div className="container mx-auto max-w-6xl px-4 py-6">
        <nav className="text-xs text-gray-500 mb-2" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-brand">Home</Link> <span className="mx-1">/</span> <span className="text-gray-700">All categories</span>
        </nav>
        <h1 className="text-xl font-semibold text-gray-900 md:text-2xl">All categories</h1>
        <p className="mb-5 mt-1 text-sm text-gray-600">
          Pick a category to see what sellers near you have in stock. “Earn” is what you get when someone buys from your link: <Link href="/share-and-earn" className="font-medium text-brand hover:underline">Share &amp; earn</Link>.
        </p>

        {error ? (
          <div className="card p-6 text-center">
            <p className="text-sm text-red-600 mb-3">{error}</p>
            <button type="button" onClick={load} className="btn px-6 py-2 text-sm">
              Try again
            </button>
          </div>
        ) : categories === null ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true" aria-label="Loading categories">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card p-4 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl bg-gray-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-100 rounded w-2/3" />
                    <div className="h-3 bg-gray-100 rounded w-1/3" />
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <div className="h-6 w-16 bg-gray-100 rounded-full" />
                  <div className="h-6 w-20 bg-gray-100 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="card p-10 text-center text-sm text-gray-600">
            No categories yet. Check back soon.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((category) => <CategoryCard key={category._id} category={category} earns={earnPercent(departmentOf(menu.departments, category._id))} />)}
          </div>
        )}
      </div>
    </main>
  );
}
