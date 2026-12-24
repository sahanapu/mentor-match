import { useEffect, useState } from 'react';

export type DataState = 'loading' | 'failed' | 'ready';

const GIVE_UP_MS = 8000;

/** Loading until the data arrives, then "failed" if it still has not come after 8 seconds. */
export function useDataState(isReady: boolean): DataState {
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    if (isReady) {
      setGaveUp(false);
      return;
    }
    const timer = setTimeout(() => setGaveUp(true), GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [isReady]);

  if (isReady) return 'ready';
  return gaveUp ? 'failed' : 'loading';
}
