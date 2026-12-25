// What stands between a buyer and deleting their account.

const CAFE_ON_THE_WAY = ['awaiting_payment', 'placed', 'preparing', 'ready', 'picked_up'];

/** check: the server's answer (GET /v1/shop/auth/delete-account); cafe: the buyer's café orders (kept by the café service). */
export function inTheWay(check, cafe = []) {
  const n = cafe.filter((o) => CAFE_ON_THE_WAY.includes(o.status)).length;
  return [
    ...check.waiting.map((w) => ({ text: w.text, href: w.code === 'return' ? '/returns' : '/orders' })),
    ...(n ? [{ text: n === 1 ? '1 café order is still on its way. Follow it in the Oykloom app.' : `${n} café orders are still on their way. Follow them in the Oykloom app.`, href: null }] : []),
  ];
}

export const mayDelete = (check, cafe, givesUpBalance) => Boolean(check) && !inTheWay(check, cafe).length && (check.balance.total <= 0 || givesUpBalance);
