import { useCallback, useRef, useState } from 'react';
import { fetchAsteroids } from '../services/neoWsService.js';

// 折りたたみを開いた時に初回取得する遅延ロード用フック
export function useAsteroids() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const startedRef = useRef(false);
  const abortRef = useRef(null);

  const load = useCallback(async (force = false) => {
    if (startedRef.current && !force) return;
    startedRef.current = true;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAsteroids({ signal: ctrl.signal });
      if (!ctrl.signal.aborted) setData(result);
    } catch (err) {
      if (err?.name !== 'AbortError') setError(err);
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, []);

  return { data, loading, error, load, refresh: () => load(true) };
}
