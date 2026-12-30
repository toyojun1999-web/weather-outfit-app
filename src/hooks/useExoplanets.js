import { useCallback, useRef, useState } from 'react';
import { fetchExoplanets } from '../services/exoplanetService.js';

export function useExoplanets() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const startedRef = useRef(false);
  const abortRef = useRef(null);
  const paramsRef = useRef({ q: '', sort: 'distance', page: 1, pageSize: 20 });

  const load = useCallback(async (params = {}, force = false) => {
    if (startedRef.current && !force && Object.keys(params).length === 0) return;
    startedRef.current = true;
    paramsRef.current = { ...paramsRef.current, ...params };
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchExoplanets({ ...paramsRef.current, signal: ctrl.signal });
      if (!ctrl.signal.aborted) setData(result);
    } catch (err) {
      if (err?.name !== 'AbortError') setError(err);
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, []);

  return { data, loading, error, load, params: paramsRef.current };
}
