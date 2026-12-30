import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchSpaceWeather } from '../services/swpcService.js';

export function useSpaceWeather() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  const load = useCallback(async (force = false) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    try {
      const result = await fetchSpaceWeather({ signal: ctrl.signal, force });
      if (ctrl.signal.aborted) return;
      setData(result);
      setError(result.available ? '' : '宇宙天気データを取得できませんでした');
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setError('宇宙天気データを取得できませんでした');
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(false);
    return () => abortRef.current?.abort();
  }, [load]);

  return { data, loading, error, refresh: () => load(true) };
}
