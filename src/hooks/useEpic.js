import { useCallback, useRef, useState } from 'react';
import { fetchEpicLatest, fetchEpicByDate } from '../services/epicService.js';

export function useEpic() {
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('latest');
  const startedRef = useRef(false);
  const abortRef = useRef(null);

  const run = useCallback(async (fn) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError('');
    try {
      const result = await fn(ctrl.signal);
      if (ctrl.signal.aborted) return;
      setItems(result.items);
      setIndex(result.items.length - 1); // 最新画像から表示
    } catch (err) {
      if (err?.name !== 'AbortError') setError(err.message || 'EPIC画像を取得できませんでした');
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, []);

  const load = useCallback((force = false) => {
    if (startedRef.current && !force) return;
    startedRef.current = true;
    setMode('latest');
    run((signal) => fetchEpicLatest({ signal, force }));
  }, [run]);

  const loadByDate = useCallback((dateStr) => {
    setMode(dateStr);
    run((signal) => fetchEpicByDate(dateStr, { signal }));
  }, [run]);

  return { items, index, setIndex, loading, error, mode, load, loadByDate, refresh: () => load(true) };
}
