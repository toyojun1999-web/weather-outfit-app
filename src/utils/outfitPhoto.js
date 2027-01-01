import { OUTFIT_PHOTOS, OUTFIT_ILLUSTRATIONS } from '../constants.js';

// 服装写真はローカル時刻の2時間スロットで切り替わる。
// 0-2時=1枚目、2-4時=2枚目、4-6時=3枚目、6-8時=1枚目…（floor(hour/2) % 枚数）
export function outfitPhotoIndex(date = new Date(), count = 3) {
  if (!count || count < 1) return 0;
  return Math.floor(date.getHours() / 2) % count;
}

// 次の2時間境界までのミリ秒（境界ちょうどなら次の境界まで）。
export function msUntilNextOutfitPhotoSlot(date = new Date()) {
  const next = new Date(date);
  next.setMinutes(0, 0, 0);
  next.setHours(date.getHours() + (2 - (date.getHours() % 2)));
  return Math.max(1000, next.getTime() - date.getTime());
}

function photosFor(gender, level) {
  return OUTFIT_PHOTOS[gender]?.[level] || OUTFIT_PHOTOS.unisex[level] || OUTFIT_PHOTOS.unisex.mild;
}

// 現在スロットの写真URL。性別/気温帯が変わっても同じスロットの写真を返す。
export function getOutfitPhoto(gender, level, date = new Date()) {
  const photos = photosFor(gender, level);
  return photos[outfitPhotoIndex(date, photos.length)];
}

// 画像エラー時のフォールバック連鎖（重複なし・表示順）:
// 同じ組み合わせの残りの写真（次のスロット順）→ ユニセックスの同スロット写真
// → ローカルSVGイラスト（同性別→ユニセックス）。
export function outfitPhotoFallbackChain(gender, level, date = new Date()) {
  const photos = photosFor(gender, level);
  const idx = outfitPhotoIndex(date, photos.length);
  const rotated = photos.map((_, i) => photos[(idx + i) % photos.length]);
  const unisexPhotos = photosFor('unisex', level);
  const unisexSameSlot = unisexPhotos[outfitPhotoIndex(date, unisexPhotos.length)];
  const illustration =
    OUTFIT_ILLUSTRATIONS[gender]?.[level] || OUTFIT_ILLUSTRATIONS.unisex[level] || OUTFIT_ILLUSTRATIONS.unisex.mild;
  const unisexIllustration = OUTFIT_ILLUSTRATIONS.unisex[level] || OUTFIT_ILLUSTRATIONS.unisex.mild;
  return [...new Set([...rotated, unisexSameSlot, illustration, unisexIllustration])];
}
