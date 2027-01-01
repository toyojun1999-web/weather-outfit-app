import { extractLabels } from '../utils/apodLabels.js';
import { readCache, writeCache, fetchWithTimeout } from '../utils/cache.js';

// APOD画像内の英語ラベルをブラウザ内OCR（Tesseract.js、遅延読み込み）で読み取り、
// 日本語名の一覧にする。有料API・キーは不要。結果は日付ごとにキャッシュする。

const CACHE_TTL = 1000 * 60 * 60 * 24 * 30;

export function labelCacheKey(date) {
  return `apod_labels_v1_${date || 'unknown'}`;
}

export function readCachedLabels(date) {
  const cached = readCache(labelCacheKey(date), CACHE_TTL);
  return Array.isArray(cached?.data?.labels) ? cached.data.labels : null;
}

async function fetchImageBitmap(imageUrl, signal) {
  // まず直接取得（CORS許可ドメインなら速い）、失敗したらNASA限定プロキシ経由
  const attempts = [
    imageUrl,
    `/api/apod-image?url=${encodeURIComponent(imageUrl)}`,
  ];
  let lastError = null;
  for (const url of attempts) {
    try {
      const res = await fetchWithTimeout(url, { timeoutMs: 30000, signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      if (!blob.type.startsWith('image/')) throw new Error('画像ではありません');
      return await createImageBitmap(blob);
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      lastError = err;
    }
  }
  throw new Error(`画像を取得できませんでした（${lastError?.message || '通信エラー'}）`);
}

// 白文字ラベルを読みやすくするため、グレースケール＋しきい値二値化したcanvasを作る。
// invert=true は黒文字・明背景の図版向け。
function binarizedCanvas(bitmap, { threshold = 170, invert = false, crop = null } = {}) {
  const sx = crop ? Math.floor(bitmap.width * crop.x) : 0;
  const sy = crop ? Math.floor(bitmap.height * crop.y) : 0;
  const sw = crop ? Math.floor(bitmap.width * crop.w) : bitmap.width;
  const sh = crop ? Math.floor(bitmap.height * crop.h) : bitmap.height;
  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, sw, sh);
  const image = ctx.getImageData(0, 0, sw, sh);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const bright = gray > threshold;
    const value = (invert ? !bright : bright) ? 0 : 255;
    d[i] = value;
    d[i + 1] = value;
    d[i + 2] = value;
    d[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

// 辞書で訳せなかったラベルだけ、既存翻訳経路でまとめて補う（失敗時は未訳のまま）
async function supplementTranslations(labels, signal) {
  const targets = labels.filter((l) => l.status === 'partial' || l.status === 'untranslated');
  if (targets.length === 0 || targets.length > 12) return labels;
  try {
    const res = await fetchWithTimeout('/api/translate-apod', {
      timeoutMs: 30000,
      signal,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: '',
        text: targets.map((l) => l.english).join('. ') + '.',
      }),
    });
    if (!res.ok) return labels;
    const json = await res.json().catch(() => null);
    const parts = String(json?.textJa || '')
      .split(/。|\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length !== targets.length) return labels;
    targets.forEach((label, i) => {
      if (parts[i] && parts[i] !== label.english) {
        label.japanese = parts[i];
        label.status = 'translated';
      }
    });
  } catch { /* 補訳失敗時は辞書結果のまま */ }
  return labels;
}

export async function analyzeApodLabels({ imageUrl, date }, { signal, onProgress } = {}) {
  const report = (message, ratio) => onProgress?.({ message, ratio });
  report('画像を取得しています…', 0.05);
  const bitmap = await fetchImageBitmap(imageUrl, signal);

  report('文字読み取りの準備をしています…', 0.12);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    await worker.setParameters({ tessedit_pageseg_mode: '11' }); // 疎なラベル向け
    // 全体（しきい値2種）＋四分割タイルで読み取り、結果を統合する。
    // 実画像検証：しきい値190で明るい背景上の白文字、150で暗い空の白文字が読めた。
    const passes = [
      { label: '全体を読み取り中（1/6）', canvas: () => binarizedCanvas(bitmap, { threshold: 190 }) },
      { label: '全体を読み取り中（2/6）', canvas: () => binarizedCanvas(bitmap, { threshold: 150 }) },
      ...[0, 1].flatMap((r) => [0, 1].map((c) => ({
        label: `部分を読み取り中（${3 + r * 2 + c}/6）`,
        canvas: () => binarizedCanvas(bitmap, {
          threshold: 170,
          crop: { x: c * 0.42, y: r * 0.42, w: 0.58, h: 0.58 },
        }),
      }))),
    ];
    const texts = [];
    for (let i = 0; i < passes.length; i++) {
      if (signal?.aborted) throw new DOMException('aborted', 'AbortError');
      report(`${passes[i].label}…`, 0.15 + (i / passes.length) * 0.7);
      const { data } = await worker.recognize(passes[i].canvas());
      texts.push(data.text || '');
    }
    let labels = extractLabels(texts);
    // ほとんど取れない場合は黒文字・明背景の図版とみなして反転でも試す
    if (labels.length < 3) {
      report('明るい背景向けにもう一度読み取り中…', 0.88);
      const { data } = await worker.recognize(binarizedCanvas(bitmap, { threshold: 110, invert: true }));
      labels = extractLabels([...texts, data.text || '']);
    }
    report('日本語名に変換しています…', 0.93);
    labels = await supplementTranslations(labels, signal);
    writeCache(labelCacheKey(date), { labels });
    report('完了', 1);
    return labels;
  } finally {
    await worker.terminate().catch(() => {});
    bitmap.close?.();
  }
}
