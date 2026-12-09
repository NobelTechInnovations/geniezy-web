import { createElement, Fragment } from 'react';

/*
 * Seller-written product text, rendered without ever handing HTML to the
 * browser. Plain text keeps its line breaks. Older descriptions that contain
 * markup are rebuilt from a short allow-list of formatting tags, with every
 * attribute dropped and all text escaped by React, so a description can't run
 * script or load anything.
 */

const ALLOWED = new Set(['p', 'br', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'u', 'h3', 'h4', 'h5']);
const SKIP_CONTENT = new Set(['script', 'style', 'noscript', 'template', 'iframe', 'object', 'svg', 'math']);
const VOID = new Set(['br']);

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  const key = e.toLowerCase();
  if (ENTITIES[key]) return ENTITIES[key];
  if (key.startsWith('#x')) { const n = parseInt(key.slice(2), 16); return Number.isFinite(n) ? String.fromCodePoint(n) : m; }
  if (key.startsWith('#')) { const n = parseInt(key.slice(1), 10); return Number.isFinite(n) ? String.fromCodePoint(n) : m; }
  return m;
});

function parse(html) {
  const root = { tag: null, children: [] };
  const stack = [root];
  let skipping = null;
  for (const token of html.split(/(<!--[\s\S]*?-->|<\/?[a-zA-Z][a-zA-Z0-9]*\b[^>]*>)/g)) {
    if (!token || token.startsWith('<!--')) continue;
    const m = token.match(/^<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*?(\/?)>$/);
    if (!m) {
      if (!skipping) stack[stack.length - 1].children.push(decode(token));
      continue;
    }
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    if (skipping) {
      if (closing && tag === skipping) skipping = null;
      continue;
    }
    if (SKIP_CONTENT.has(tag)) {
      if (!closing && m[3] !== '/') skipping = tag;
      continue;
    }
    if (!ALLOWED.has(tag)) continue; // drop the tag, keep its text
    if (VOID.has(tag)) {
      if (!closing) stack[stack.length - 1].children.push({ tag, children: [] });
      continue;
    }
    if (closing) {
      const at = stack.map((n) => n.tag).lastIndexOf(tag);
      if (at > 0) stack.length = at;
      continue;
    }
    const node = { tag, children: [] };
    stack[stack.length - 1].children.push(node);
    if (m[3] !== '/') stack.push(node);
  }
  return root.children;
}

function render(nodes) {
  return nodes.map((n, i) => (typeof n === 'string'
    ? createElement(Fragment, { key: i }, n)
    : createElement(n.tag, { key: i }, n.children.length ? render(n.children) : undefined)));
}

export default function SafeRichText({ text, className = '' }) {
  const value = String(text || '');
  if (!/<\/?[a-zA-Z][^>]*>/.test(value)) {
    return <div className={`whitespace-pre-line ${className}`}>{value}</div>;
  }
  return <div className={className}>{render(parse(value))}</div>;
}
