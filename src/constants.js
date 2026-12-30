export const CITIES = [
  { id: 'geo', name: '現在地（自動取得）', lat: null, lon: null },
  { id: 'tokyo', name: '東京', lat: 35.68, lon: 139.76 },
  { id: 'osaka', name: '大阪', lat: 34.69, lon: 135.50 },
  { id: 'sapporo', name: '札幌', lat: 43.06, lon: 141.35 },
  { id: 'fukuoka', name: '福岡', lat: 33.59, lon: 130.40 },
  { id: 'naha', name: '那覇', lat: 26.21, lon: 127.68 },
];

export const TABS = [
  { id: 'weather', label: '天気' },
  { id: 'outfit', label: '服装' },
  { id: 'astro', label: '天体' },
  { id: 'apod', label: 'NASA APOD' },
];

export const WEATHER_HERO_FALLBACKS = {
  night: 'linear-gradient(135deg, #080B14 0%, #1e1b4b 55%, #0f172a 100%)',
  sunny: 'linear-gradient(135deg, #0c4a6e 0%, #0369a1 55%, #1e293b 100%)',
  partly: 'linear-gradient(135deg, #1e293b 0%, #334155 55%, #0f172a 100%)',
  cloudy: 'linear-gradient(135deg, #1f2937 0%, #374151 60%, #111827 100%)',
  rain: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 60%, #080B14 100%)',
  snow: 'linear-gradient(135deg, #1e293b 0%, #475569 55%, #0f172a 100%)',
  thunder: 'linear-gradient(135deg, #090d16 0%, #312e81 55%, #080B14 100%)',
};

export const WEATHER_HERO_PHOTOS = {
  night: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1400&q=80',
  sunny: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80',
  partly: 'https://images.unsplash.com/photo-1534088568595-a066f410bcda?auto=format&fit=crop&w=1400&q=80',
  // cloudy / thunder は既存Unsplash URLが404だったためローカルSVGに差し替え（2026-12-30確認）
  cloudy: '/images/weather/cloudy.svg',
  rain: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=1400&q=80',
  snow: 'https://images.unsplash.com/photo-1491002052546-bf38f186af56?auto=format&fit=crop&w=1400&q=80',
  thunder: '/images/weather/thunder.svg',
};

export const METEOR_PHOTO = '/images/weather/meteor.svg';

// 服装イラスト（ローカルSVG）。性別×気温帯で切り替える。
// 外部写真は性別×気温帯の全組み合わせで実在確認できる素材を揃えられなかったため、
// 確実に表示できるローカルイラストを採用した（README・報告書に理由を明記）。
const outfitPath = (gender, level) => `/images/outfits/${gender}-${level}.svg`;
export const OUTFIT_PHOTOS = {
  male: Object.fromEntries(['hot', 'warm', 'mild', 'cool', 'cold', 'freezing'].map((l) => [l, outfitPath('male', l)])),
  female: Object.fromEntries(['hot', 'warm', 'mild', 'cool', 'cold', 'freezing'].map((l) => [l, outfitPath('female', l)])),
  unisex: Object.fromEntries(['hot', 'warm', 'mild', 'cool', 'cold', 'freezing'].map((l) => [l, outfitPath('unisex', l)])),
};

export function getOutfitPhoto(gender, level) {
  return OUTFIT_PHOTOS[gender]?.[level] || OUTFIT_PHOTOS.unisex[level] || OUTFIT_PHOTOS.unisex.mild;
}
