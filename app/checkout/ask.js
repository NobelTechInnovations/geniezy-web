// The two questions behind the checkout's bill, for one address. Neither throws: `failed` says the shop didn't answer.

import api, { accountApi } from '../redux/services/apiService';

/** The cart with the delivery of this address. → { quote: { cart, items } | null, failed } */
export async function askQuote(addressId) {
  const quote = await api.get('/v1/shop/cart/checkout', { params: { address_id: addressId } }).then((r) => r.data?.data, () => null);
  return quote?.cart ? { quote, failed: false } : { quote: null, failed: true };
}

/** Oykloom's offers and the buyer's Oykloom balance for it, worked out by the server (it does so again when the order is placed). → { extras, failed } */
export async function askExtras(ask) {
  try {
    const extras = await accountApi.checkoutExtras(ask);
    return { extras: extras && !extras.empty ? extras : null, failed: false };
  } catch (err) {
    // 404: a server from before offers and balance; the plain bill is right there.
    return { extras: null, failed: err.response?.status !== 404 };
  }
}
