import { fetchWithTimeout, readCache, writeCache } from '../utils/cache.js';
import { normalizeEpicItems } from '../utils/dataNormalize.js';

export async function fetchEpicLatest({ signal, force = false } = {}) {
  const key = 'epic_latest_v1';
  if (!force) {
    const cached = readCache(key, 1000 * 60 * 60 * 3);
    if (cached?.data?.length) return { items: cached.data, fromCache: true };
  }
  const res = await fetchWithTimeout('https://epic.gsfc.nasa.gov/api/natural', { timeoutMs: 15000, signal });
  if (!res.ok) throw new Error(`EPIC HTTP ${res.status}`);
  const items = normalizeEpicItems(await res.json());
  if (!items.length) throw new Error('EPICの最新画像メタデータが空です');
  writeCache(key, items);
  return { items, fromCache: false };
}

export async function fetchEpicByDate(dateStr, { signal } = {}) {
  const res = await fetchWithTimeout(
    `https://epic.gsfc.nasa.gov/api/natural/date/${encodeURIComponent(dateStr)}`,
    { timeoutMs: 15000, signal },
  );
  if (!res.ok) throw new Error(`EPIC HTTP ${res.status}（その日の画像が無い可能性があります）`);
  const items = normalizeEpicItems(await res.json());
  if (!items.length) throw new Error('指定日のEPIC画像が見つかりませんでした');
  return { items, fromCache: false };
}
