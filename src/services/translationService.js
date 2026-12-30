import { fetchWithTimeout, readCache, writeCache } from '../utils/cache.js';

// 翻訳はサーバー側 /api/translate-apod 経由。未設定・失敗時は例外を投げ、
// 画面側は英語原文のみを表示する。
export async function translateApodText({ title, text, date }, { signal } = {}) {
  const key = `apod_ja_v1_${date || 'unknown'}`;
  const cached = readCache(key, 1000 * 60 * 60 * 24 * 7);
  if (cached?.data?.textJa) return cached.data;
  const res = await fetchWithTimeout('/api/translate-apod', {
    timeoutMs: 30000,
    signal,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, text }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(json?.message || '翻訳に失敗しました');
    err.code = json?.error || 'translation_error';
    throw err;
  }
  writeCache(key, json);
  return json;
}
