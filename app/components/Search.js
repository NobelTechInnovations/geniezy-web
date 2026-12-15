'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiSearch } from 'react-icons/fi';
import { searchApi } from '../redux/services/apiService';
import { getProductRoute } from '../shared/utils/getProductRoute';
import { getLocationFromLocalStorage } from '../services/deliveryLocation';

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
    <div ref={containerRef} className="relative w-full ">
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
          placeholder="Search for kurtas, storage jars, groceries…"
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
          className="field h-10 pl-3 pr-12 text-base md:h-11 md:pl-4 md:text-sm"
        />
        <button type="submit" aria-label="Search" className="absolute bottom-1 right-1 top-1 flex w-10 items-center justify-center rounded-[7px] bg-brand text-white hover:bg-brand-dark">
          <FiSearch className="h-[18px] w-[18px]" />
        </button>
      </form>

      {showList && (
        <ul
          id="search-suggestions"
          role="listbox"
          className="card absolute left-0 top-full z-50 mt-1.5 max-h-80 w-full py-1.5 shadow-lg scroll-premium"
        >
          {suggestions.map((s, i) => (
            <li key={`${s.product_id}-${s.sku || ''}`} id={`search-suggestion-${i}`} role="option" aria-selected={i === active}>
              <Link
                href={getProductRoute(s)}
                onClick={() => setOpen(false)}
                onMouseEnter={() => setActive(i)}
                className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-gray-800 ${i === active ? 'bg-gray-100' : ''}`}
              >
                <span className="truncate">{s.title}</span>
                {s.delivery_type === 'same_day' && (
                  <span className="shrink-0 rounded-md bg-brand-soft px-1.5 py-0.5 text-[11px] font-medium text-brand">Same-day</span>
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
