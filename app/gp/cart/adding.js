/**
 * What the product page has just sent to the cart. "/gp/cart" opens before the
 * shop has answered, and shows the answer when it comes.
 *   sending  promise of { success, message }
 *   back     the product's address, for when it is refused
 */
let last = null;

export const getAdding = () => last;
export const setAdding = ({ sending, back }) => {
  const mine = { sending, back, answer: null };
  sending.then((answer) => { mine.answer = answer; });
  last = mine;
};
