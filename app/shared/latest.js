/**
 * Only the newest answer counts, as in a search box: starting new work cancels
 * the one before, whose answer becomes `undefined`. stop() cancels it without
 * new work (the page is left).
 *   const latest = createLatest();
 *   const answer = await latest((signal) => api.get('…', { signal }));
 */
export function createLatest() {
  let current = null;
  const latest = async (work) => {
    current?.abort();
    const mine = new AbortController();
    current = mine;
    try {
      const answer = await work(mine.signal);
      return mine.signal.aborted ? undefined : answer;
    } catch (error) {
      if (mine.signal.aborted) return undefined;
      throw error;
    }
  };
  latest.stop = () => current?.abort();
  return latest;
}
