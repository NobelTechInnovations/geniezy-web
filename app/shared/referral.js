// An affiliate's link (?ref=CODE on any page): the code and when it was opened
// are kept on this device and sent with an order. The server decides whether
// the order still counts (Admin ▸ Settings ▸ Fees: days after opening the link).

const KEY = 'oykloom_ref';
/** The longest window staff can set (affiliate_window_days). Also on the Cookie policy page: keep the two in step. */
export const KEEP_DAYS = 90;
const SAME_VISIT_MS = 30 * 60 * 1000;

/** This browser's storage, or null when it is blocked. */
export function deviceStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** A code as the server compares it. */
const cleanRef = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);

function read(storage) {
  try {
    const r = JSON.parse(storage.getItem(KEY) || 'null');
    return r?.code && Number.isFinite(r.at) ? r : null;
  } catch {
    return null;
  }
}

const fresh = (r, now) => now - r.at < KEEP_DAYS * 86400e3;

/**
 * Keeps the code of the link this page was opened with (the last one opened
 * wins), and forgets an old one.
 * → the code when it is a new click to count, null on a reload or without a code.
 */
export function noteRef(search, storage, now = Date.now()) {
  const code = cleanRef(new URLSearchParams(search).get('ref'));
  const had = read(storage);
  if (code.length < 4) {
    if (had && !fresh(had, now)) storage.removeItem(KEY);
    return null;
  }
  if (had?.code === code && now - had.at < SAME_VISIT_MS) return null;
  try {
    storage.setItem(KEY, JSON.stringify({ code, at: now }));
  } catch {
    // storage blocked: the click still counts, an order later can't
  }
  return code;
}

/** { ref, ref_at } to send with an order, or {} when no link was opened lately. */
export function savedRef(storage, now = Date.now()) {
  const r = read(storage);
  return r && fresh(r, now) ? { ref: r.code, ref_at: new Date(r.at).toISOString() } : {};
}
