'use client';

import S3Image from '@/app/shared/utils/S3Image';
import { swatchColor } from '@/app/shared/utils/colorSwatch';

const LETTER_SIZES = { xxs: 0, xs: 1, s: 2, m: 3, l: 4, xl: 5, xxl: 6, '2xl': 6, xxxl: 7, '3xl': 7, '4xl': 8, '5xl': 9, '6xl': 10 };
const isColor = (name) => /colou?r/i.test(name);
const valueOf = (variation, name) => variation?.variant?.[name]?.value;

/** Letter sizes and plain numbers go small to large; anything else keeps the seller's order. */
function inOrder(values) {
  const letter = (v) => LETTER_SIZES[String(v).trim().toLowerCase()];
  if (values.every((v) => letter(v) !== undefined)) return [...values].sort((a, b) => letter(a) - letter(b));
  if (values.every((v) => /^\d+(\.\d+)?$/.test(String(v).trim()))) return [...values].sort((a, b) => Number(a) - Number(b));
  return values;
}

/** [['Color', ['Black', 'Pink']], ['Size', ['S', 'M']]]: colours first, they change the photo. */
function choicesOf(variations) {
  const found = new Map();
  variations.forEach((v) => Object.keys(v.variant || {}).forEach((name) => {
    const value = valueOf(v, name);
    if (value == null || value === '') return;
    if (!found.has(name)) found.set(name, []);
    if (!found.get(name).includes(value)) found.get(name).push(value);
  }));
  return [...found].map(([name, values]) => [name, inOrder(values)]).sort((a, b) => isColor(b[0]) - isColor(a[0]));
}

/**
 * A product's options, one row for each choice (colour photos, size
 * buttons). Picking a value keeps the other choices when that combination
 * exists, else it takes the nearest one in stock. Combinations that are
 * sold out stay selectable, dashed, so a buyer can still see them.
 */
export default function OptionPicker({ variations, selected, onSelect }) {
  const choices = choicesOf(variations);
  if (!choices.length) return null;

  const withChoice = (name, value) => variations.find((v) => choices.every(([n]) => (
    valueOf(v, n) === (n === name ? value : valueOf(selected, n))
  )));
  const pick = (name, value) => {
    const same = variations.filter((v) => valueOf(v, name) === value);
    const next = withChoice(name, value) || same.find((v) => v.stock > 0) || same[0];
    if (next && next.sku !== selected?.sku) onSelect(next);
  };

  return (
    <div className="flex flex-col gap-4 border-t border-gray-200 pt-3">
      {choices.map(([name, values]) => {
        const photos = isColor(name) ? values.map((value) => variations.find((v) => valueOf(v, name) === value && v.image?.[0])?.image[0]) : [];
        const asPhotos = photos.length > 0 && photos.every(Boolean);
        return (
          <div key={name} role="group" aria-label={name}>
            <p className="mb-2 text-sm text-gray-600">
              {name}: <span className="font-semibold text-gray-900">{valueOf(selected, name) || 'Choose one'}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {values.map((value, i) => {
                const on = valueOf(selected, name) === value;
                const soldOut = !((withChoice(name, value) || variations.find((v) => valueOf(v, name) === value && v.stock > 0))?.stock > 0);
                const look = `${on ? 'border-brand bg-brand-faint ring-1 ring-brand' : 'border-gray-300 bg-white hover:border-gray-500'} ${soldOut ? 'border-dashed' : ''}`;
                const label = `${name} ${value}${soldOut ? ', out of stock' : ''}`;
                if (asPhotos) {
                  return (
                    <button key={value} type="button" title={value} aria-label={label} aria-pressed={on} onClick={() => pick(name, value)} className={`h-16 w-14 overflow-hidden rounded-[10px] border p-0.5 ${look}`}>
                      <S3Image src={photos[i]} alt="" className={`h-full w-full ${soldOut ? 'opacity-50' : ''}`} imgClassName="rounded-lg" />
                    </button>
                  );
                }
                const dot = isColor(name) ? swatchColor(value) : null;
                return (
                  <button key={value} type="button" aria-label={label} aria-pressed={on} onClick={() => pick(name, value)} className={`inline-flex min-h-11 min-w-12 items-center justify-center gap-1.5 rounded-[10px] border px-3.5 text-sm font-medium ${look} ${soldOut ? 'text-gray-500' : 'text-gray-900'}`}>
                    {dot && <span className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ background: dot }} aria-hidden="true" />}
                    {value}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
