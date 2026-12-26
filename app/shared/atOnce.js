/**
 * An on/off button that answers at once (the heart): the tap is shown first and
 * sent after it. Taps while a call is on its way wait for it; what counts in
 * the end is the last one.
 *   show(on)   what the button looks like now
 *   send()     switches it on the server, answers what is true there now
 *   failed()   the server refused: the button is back as it was
 *   done(on)   once, when it is on the server as the last tap wished
 * leave() when the page closes: the call goes on, nothing is shown or said any more.
 */
export function createSwitch({ on, show, send, failed, done = () => {} }) {
  let wished = on;
  let known = on;
  let touched = false;
  let here = true;
  let going = null;

  const catchUp = async () => {
    try {
      // Unchanged once: it was already so there (changed on another device). Twice: it doesn't work.
      for (let unchanged = 0; wished !== known && unchanged < 2;) {
        const now = await send();
        unchanged = now === known ? unchanged + 1 : 0;
        known = now;
      }
      if (wished !== known) throw new Error('not switched');
    } catch {
      wished = known;
      if (here) { show(known); failed(); }
      return;
    } finally {
      going = null;
    }
    if (here) done(known);
  };

  return {
    get on() { return wished; },
    get touched() { return touched; },
    leave() { here = false; },
    flip() {
      touched = true;
      wished = !wished;
      if (here) show(wished);
      going ??= catchUp();
      return going;
    },
  };
}

/**
 * What is on its way into the cart, counted from the tap until the shop has
 * answered. tell('coming') at the tap, then 'in' or, refused or lost, 'back'.
 */
export function createComing(tell) {
  let count = 0;
  return {
    get count() { return count; },
    async during(quantity, work) {
      count += quantity;
      tell('coming');
      let taken = false;
      try {
        const answer = await work();
        taken = Boolean(answer?.success);
        return answer;
      } finally {
        count -= quantity;
        tell(taken ? 'in' : 'back');
      }
    },
  };
}
