/*
 * One press of "Place order" is one order, however often it has to be sent: the server knows it by its id
 * (request_id) and gives a repeat the same order again.
 */
const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

/** of(body): its id, the same as long as nothing in it changes. made(): it is an order now; the next one gets a new id. */
export function orderIds() {
  let last = null;
  return {
    of(body) {
      const key = JSON.stringify(body);
      if (last?.key !== key) last = { key, id: newId() };
      return last.id;
    },
    made() { last = null; },
  };
}

const PAUSES = [1000, 2000, 4000];
const GIVE_UP_AFTER = 20000; // no new try later than this
const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });

/** The order may have been placed all the same: no answer, one that got cut off or takes too long, or the first try is still running. */
export const noAnswer = (error) => !error.response || [502, 504].includes(error.response.status) || Boolean(error.response.data?.data?.placing);

/** Sends an order again until there is an answer. A real "no" (out of stock, a new price) is one. */
export async function untilAnswered(send, { pause = sleep } = {}) {
  const until = Date.now() + GIVE_UP_AFTER;
  for (let i = 0; ; i += 1) {
    try {
      return await send();
    } catch (error) {
      if (!noAnswer(error) || i === PAUSES.length || Date.now() > until) throw error;
      await pause(PAUSES[i]);
    }
  }
}
