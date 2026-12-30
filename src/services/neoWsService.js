import { fetchWithTimeout } from '../utils/cache.js';

export async function fetchAsteroids({ signal } = {}) {
  const res = await fetchWithTimeout('/api/neo', { timeoutMs: 20000, signal });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(json?.message || '小惑星データの取得に失敗しました');
    err.code = json?.error || 'neo_error';
    throw err;
  }
  return json;
}
