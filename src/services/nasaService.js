import { fetchWithTimeout, readCache, writeCache, isSafeHttpUrl } from '../utils/cache.js';
import { stripHtmlToText } from '../utils/dataNormalize.js';

// ---- NASA Image Library（惑星写真） ----
export async function fetchPlanetImage(query, { signal } = {}) {
  const key = `nasa_img_v2_${query}`;
  const cached = readCache(key, 1000 * 60 * 60 * 24 * 7);
  if (cached?.data?.url) return cached.data;
  const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=image`;
  const res = await fetchWithTimeout(url, { timeoutMs: 8000, signal });
  if (!res.ok) throw new Error(`NASA Image Library HTTP ${res.status}`);
  const json = await res.json();
  const items = json?.collection?.items || [];
  const hit = items.find((it) => {
    const t = (it?.data?.[0]?.title || '').toLowerCase();
    return isSafeHttpUrl(it?.links?.[0]?.href) && t.includes(query.toLowerCase());
  }) || items.find((it) => isSafeHttpUrl(it?.links?.[0]?.href));
  const result = {
    url: hit?.links?.[0]?.href || '',
    title: stripHtmlToText(hit?.data?.[0]?.title || query),
  };
  // 空結果はキャッシュしない（次回再試行できるようにする）
  if (result.url) writeCache(key, result);
  return result;
}

// ---- NASA APOD ----
export function normalizeApod(item) {
  if (!item) return null;
  const explanation = stripHtmlToText(item.explanation || '')
    .replace(/^Explanation:\s*/i, '')
    .replace(/\s*Tomorrow'?s picture:.*$/is, '')
    .trim();
  const mediaType = item.media_type || 'image';
  const imageUrl = mediaType === 'video'
    ? ''
    : [item.hdurl, item.image_url, item.url].find((u) => isSafeHttpUrl(u) && /\.(jpe?g|png|gif|webp)(\?|$)/i.test(u)) || '';
  const videoUrl = mediaType === 'video'
    ? [item.url, item.hdurl].find((u) => isSafeHttpUrl(u)) || ''
    : '';
  return {
    date: item.date || '',
    title: stripHtmlToText(item.title || ''),
    explanation,
    copyright: stripHtmlToText(item.copyright || item.credit || ''),
    alt: stripHtmlToText(item.alt || ''),
    mediaType,
    imageUrl,
    videoUrl,
    permalink: isSafeHttpUrl(item.permalink) ? item.permalink : 'https://apod.nasa.gov/',
  };
}

export async function fetchApod({ signal, force = false } = {}) {
  const todayKey = `nasa_apod_v2_${new Date().toISOString().slice(0, 10)}`;
  if (!force) {
    const cached = readCache(todayKey, 1000 * 60 * 60 * 12);
    if (cached?.data) return { apod: cached.data, fromCache: true };
  }
  const res = await fetchWithTimeout(
    'https://science.nasa.gov/wp-json/wp/v2/apod-basic?per_page=1',
    { timeoutMs: 12000, signal },
  );
  if (!res.ok) throw new Error(`NASA APOD HTTP ${res.status}`);
  const data = await res.json();
  const item = Array.isArray(data) ? data[0] : data;
  const apod = normalizeApod(item);
  if (!apod) throw new Error('NASA APODのデータが空です');
  writeCache(todayKey, apod);
  return { apod, fromCache: false };
}
