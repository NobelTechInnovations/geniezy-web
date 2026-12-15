// Colour names sellers type → the dot shown for them.
const COLORS = {
  black: '#1c1c1c', charcoal: '#36393d', graphite: '#4a4d52', grey: '#8d9196', silver: '#c5c9cd', white: '#ffffff',
  'off white': '#faf6ec', ivory: '#fbf6e3', cream: '#f7edd0', beige: '#e4d3b2', nude: '#e3bfa3', tan: '#cfa372', khaki: '#b3a36b',
  camel: '#bf8f55', brown: '#74482c', coffee: '#543726', chocolate: '#4a2a18', copper: '#b4693a', bronze: '#93672f', gold: '#cfa63f', golden: '#cfa63f',
  'rose gold': '#cf9389', red: '#cc2027', 'dark red': '#8f1620', maroon: '#70172a', wine: '#5e1a30', burgundy: '#661a2d', rust: '#a6482a', brick: '#a34735',
  coral: '#f0745c', peach: '#f9c2a2', orange: '#ee7b22', mustard: '#d09d27', yellow: '#f3cf39', lemon: '#f6e66f',
  green: '#2d8446', 'dark green': '#164f33', 'bottle green': '#164534', olive: '#6a6f2d', lime: '#a9c73b', mint: '#b0e0c7', 'sea green': '#3c9377',
  'parrot green': '#4cad3b', teal: '#176c70', turquoise: '#35b6ad', aqua: '#7fdbdf', cyan: '#26b3cc',
  blue: '#2a62bd', 'dark blue': '#163a78', 'light blue': '#9fc9ea', 'sky blue': '#85c4ec', 'royal blue': '#2748ad', 'navy blue': '#1b2a4e', navy: '#1b2a4e',
  denim: '#48689b', indigo: '#3a3c8c', purple: '#6c3691', violet: '#7a46ab', lavender: '#c5b4e1', lilac: '#cdb2dd', mauve: '#a97d94', magenta: '#b62072',
  pink: '#f093b1', 'light pink': '#f9c8d5', 'hot pink': '#e23c86', 'rani pink': '#c81864', rani: '#c81864', 'baby pink': '#f7cbd5', fuchsia: '#c72e8c',
};
const MANY = 'conic-gradient(#d7443e, #efb73e, #53a653, #3f7fcf, #9455b8, #d7443e)';

/** CSS background for a colour name ("Dark Maroon" → maroon), or null when we don't know it. */
export function swatchColor(name) {
  const key = String(name || '').toLowerCase().replace(/gray/g, 'grey').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!key) return null;
  if (/\b(multi|multi ?colou?r(?:ed)?|assorted|mix(?:ed)?|rainbow)\b/.test(key)) return MANY;
  if (COLORS[key]) return COLORS[key];
  const words = key.split(' ');
  for (let i = words.length - 2; i >= 0; i -= 1) {
    const pair = COLORS[`${words[i]} ${words[i + 1]}`];
    if (pair) return pair;
  }
  const last = [...words].reverse().find((w) => COLORS[w]);
  return last ? COLORS[last] : null;
}
