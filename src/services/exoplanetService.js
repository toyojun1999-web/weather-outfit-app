import { fetchWithTimeout } from '../utils/cache.js';

export async function fetchExoplanets({ q = '', sort = 'distance', page = 1, pageSize = 20, signal } = {}) {
  const params = new URLSearchParams({ q, sort, page: String(page), pageSize: String(pageSize) });
  const res = await fetchWithTimeout(`/api/exoplanets?${params.toString()}`, { timeoutMs: 30000, signal });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(json?.message || '系外惑星データの取得に失敗しました');
    err.code = json?.error || 'exoplanet_error';
    throw err;
  }
  return json;
}
