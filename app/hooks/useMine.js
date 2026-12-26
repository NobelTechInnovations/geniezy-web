'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loginUrl, signedIn } from '../services/session';
import { reason } from '../shared/reason';

/**
 * Something of the buyer's own for a page: { data, setData, error, load }. `data` is undefined while it loads,
 * load() is another try. Not signed in (any more): to the sign-in page, and back here afterwards.
 * call: () => the server's { success, data, message }, the same function on every render. problem: what to say when it fails.
 */
export default function useMine(call, problem) {
  const router = useRouter();
  const [data, setData] = useState();
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const signIn = () => router.push(loginUrl(window.location.pathname + window.location.search));
    if (!signedIn()) return signIn();
    setError('');
    try {
      const answer = await call();
      if (answer?.success) setData(answer.data);
      else setError(answer?.message || problem);
    } catch (err) {
      if (err.response?.status === 401) return signIn();
      setError(reason(err, problem));
    }
  }, [call, problem, router]);

  useEffect(() => { load(); }, [load]);
  return { data, setData, error, load };
}
