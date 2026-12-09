'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiSearch } from 'react-icons/fi';
import { searchApi } from '../redux/services/apiService';
import { getProductRoute } from '../shared/utils/getProductRoute';
import { getLocationFromLocalStorage } from './common/LocationDropdown';

const MIN_CHARS = 2;

/**
 * Header search box. While typing it suggests products from Oykloom's own
 * catalog (GET /catalog/suggest: title matches, same-day products first).
 * Enter or the search button opens the full, tracked results page.
 * (It used to call Algolia, whose app no longer exists.)
 */
export default function Search() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const containerRef = useRef(null);
  const latest = useRef(0);

  // Close the list on a click outside.
  useEffect(() => {
    const onDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // Suggestions once typing pauses; only the latest request may update the list.
  useEffect(() => {
    const q = input.trim();
    if (q.length < MIN_CHARS) {
      setSuggestions([]);
      return undefined;
    }
    const id = ++latest.current;
    const timer = setTimeout(async () => {
      try {
        const loc = getLocationFromLocalStorage();
        const res = await searchApi.suggest({ q, lat: loc?.latitude, lng: loc?.longitude });
        if (id === latest.current) {
          setSuggestions(res?.data?.suggestions || []);
          setActive(-1);
        }
      } catch {
        if (id === latest.current) setSuggestions([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [input]);

  const searchFor = (text) => {
    const q = text.trim();
    if (!q) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const showList = open && input.trim().length >= MIN_CHARS && suggestions.length > 0;

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (!showList) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      setOpen(false);
      router.push(getProductRoute(suggestions[active]));
    }
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-3xl mx-auto">
      <form
        role="search"
        className="relative"
        onSubmit={(e) => {
          e.preventDefault();
          searchFor(input);
        }}
      >
        <input
          type="text"
          placeholder="I'm shopping for... Tshirts, Washing Machines, or Daily Essentials"
          aria-label="Search products"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls="search-suggestions"
          aria-activedescendant={showList && active >= 0 ? `search-suggestion-${active}` : undefined}
          autoComplete="off"
          value={input}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setInput(e.target.value);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className="w-full h-10 px-2 pr-10 border rounded-md border-gray-300 text-sm text-black focus:outline-none"
        />
        <button type="submit" aria-label="Search" className="absolute right-3 top-1/2 transform -translate-y-1/2">
          <FiSearch className="text-gray-500 w-5 h-5" />
        </button>
      </form>

      {showList && (
        <ul
          id="search-suggestions"
          role="listbox"
          className="absolute top-11 left-0 w-full bg-white shadow-lg border rounded-md z-50 max-h-72 scroll-premium"
        >
          {suggestions.map((s, i) => (
            <li key={`${s.product_id}-${s.sku || ''}`} id={`search-suggestion-${i}`} role="option" aria-selected={i === active}>
              <Link
                href={getProductRoute(s)}
                onClick={() => setOpen(false)}
                onMouseEnter={() => setActive(i)}
                className={`flex items-center justify-between gap-3 px-4 py-2 text-sm text-gray-800 ${i === active ? 'bg-gray-100' : ''}`}
              >
                <span className="truncate">{s.title}</span>
                {s.delivery_type === 'same_day' && (
                  <span className="shrink-0 text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">Same-day</span>
                )}
              </Link>
            </li>
          ))}
          <li role="presentation" className="border-t border-gray-100">
            <button
              type="button"
              onClick={() => searchFor(input)}
              className="w-full text-left px-4 py-2 text-sm font-medium text-brand hover:bg-gray-50"
            >
              See all results for “{input.trim()}”
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
