/**
 * What the code field holds after typing or pasting: a pasted message leaves only its code ("482 913 is your
 * code" → 482913), typing leaves only digits. The same file in the shop and the seller website.
 */
export function codeAfter(before, text, digits) {
  const added = text.startsWith(before) ? text.slice(before.length) : text;
  const code = new RegExp(`(?:^|\\D)(\\d{${digits}})(?!\\d)`);
  const pasted = added.length > 1 && (added.match(code) || added.replace(/(\d)[ -](?=\d)/g, '$1').match(code));
  return pasted ? pasted[1] : text.replace(/\D/g, '').slice(0, digits);
}
