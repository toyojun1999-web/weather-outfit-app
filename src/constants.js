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

// 服装写真（実写）。メンズ/レディース/ユニセックス × 気温帯6段階 × 各3枚 = 54枚。
// 出典はすべて Pexels（無料利用可）の CDN 直リンク。2027-01-01 に全54枚の実在（HTTP 200・画像）と
// 性別・気温帯への適合と、全身（頭頂〜靴）が写っていることをコンタクトシートで目視確認済み（2027-01-01に全身写真へ差し替え、40枚差し替え・14枚維持）。表示は2時間ごとのスロットで切り替わる
// （src/utils/outfitPhoto.js）。写真が読めない場合の最終フォールバックは下のローカルSVGイラスト。
export const OUTFIT_PHOTOS = {
  male: {
    hot: ['https://images.pexels.com/photos/18394309/pexels-photo-18394309.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/23849248/pexels-photo-23849248.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/5544124/pexels-photo-5544124.jpeg?auto=compress&cs=tinysrgb&w=900'],
    warm: ['https://images.pexels.com/photos/6447612/pexels-photo-6447612.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/5696836/pexels-photo-5696836.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/26824091/pexels-photo-26824091.jpeg?auto=compress&cs=tinysrgb&w=900'],
    mild: ['https://images.pexels.com/photos/13125062/pexels-photo-13125062.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/8518781/pexels-photo-8518781.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/28710326/pexels-photo-28710326.jpeg?auto=compress&cs=tinysrgb&w=900'],
    cool: ['https://images.pexels.com/photos/3754247/pexels-photo-3754247.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/30299388/pexels-photo-30299388.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/5892425/pexels-photo-5892425.jpeg?auto=compress&cs=tinysrgb&w=900'],
    cold: ['https://images.pexels.com/photos/7971600/pexels-photo-7971600.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/6667774/pexels-photo-6667774.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/6650070/pexels-photo-6650070.jpeg?auto=compress&cs=tinysrgb&w=900'],
    freezing: ['https://images.pexels.com/photos/11274780/pexels-photo-11274780.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/7026418/pexels-photo-7026418.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/4377182/pexels-photo-4377182.jpeg?auto=compress&cs=tinysrgb&w=900'],
  },
  female: {
    hot: ['https://images.pexels.com/photos/12572689/pexels-photo-12572689.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/1537497/pexels-photo-1537497.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/1918351/pexels-photo-1918351.jpeg?auto=compress&cs=tinysrgb&w=900'],
    warm: ['https://images.pexels.com/photos/7319044/pexels-photo-7319044.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/975008/pexels-photo-975008.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/13214671/pexels-photo-13214671.jpeg?auto=compress&cs=tinysrgb&w=900'],
    mild: ['https://images.pexels.com/photos/10057721/pexels-photo-10057721.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/6533876/pexels-photo-6533876.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/6218358/pexels-photo-6218358.jpeg?auto=compress&cs=tinysrgb&w=900'],
    cool: ['https://images.pexels.com/photos/20186047/pexels-photo-20186047.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/8989608/pexels-photo-8989608.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/19899536/pexels-photo-19899536.jpeg?auto=compress&cs=tinysrgb&w=900'],
    cold: ['https://images.pexels.com/photos/11428959/pexels-photo-11428959.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/10514832/pexels-photo-10514832.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/6131203/pexels-photo-6131203.jpeg?auto=compress&cs=tinysrgb&w=900'],
    freezing: ['https://images.pexels.com/photos/10757694/pexels-photo-10757694.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/6867211/pexels-photo-6867211.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/19876596/pexels-photo-19876596.jpeg?auto=compress&cs=tinysrgb&w=900'],
  },
  unisex: {
    hot: ['https://images.pexels.com/photos/31912525/pexels-photo-31912525.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/30954234/pexels-photo-30954234.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/19993639/pexels-photo-19993639.jpeg?auto=compress&cs=tinysrgb&w=900'],
    warm: ['https://images.pexels.com/photos/17542870/pexels-photo-17542870.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/11782823/pexels-photo-11782823.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/2326685/pexels-photo-2326685.jpeg?auto=compress&cs=tinysrgb&w=900'],
    mild: ['https://images.pexels.com/photos/34956390/pexels-photo-34956390.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/17633790/pexels-photo-17633790.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/15114415/pexels-photo-15114415.jpeg?auto=compress&cs=tinysrgb&w=900'],
    cool: ['https://images.pexels.com/photos/5929649/pexels-photo-5929649.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/18366179/pexels-photo-18366179.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/35270329/pexels-photo-35270329.jpeg?auto=compress&cs=tinysrgb&w=900'],
    cold: ['https://images.pexels.com/photos/7222953/pexels-photo-7222953.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/11039326/pexels-photo-11039326.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/1381551/pexels-photo-1381551.jpeg?auto=compress&cs=tinysrgb&w=900'],
    freezing: ['https://images.pexels.com/photos/15534547/pexels-photo-15534547.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/20520562/pexels-photo-20520562.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/6617690/pexels-photo-6617690.jpeg?auto=compress&cs=tinysrgb&w=900'],
  },
};

// 服装イラスト（ローカルSVG）。写真がすべて表示できない場合の最終フォールバック。
const outfitPath = (gender, level) => `/images/outfits/${gender}-${level}.svg`;
export const OUTFIT_ILLUSTRATIONS = {
  male: Object.fromEntries(['hot', 'warm', 'mild', 'cool', 'cold', 'freezing'].map((l) => [l, outfitPath('male', l)])),
  female: Object.fromEntries(['hot', 'warm', 'mild', 'cool', 'cold', 'freezing'].map((l) => [l, outfitPath('female', l)])),
  unisex: Object.fromEntries(['hot', 'warm', 'mild', 'cool', 'cold', 'freezing'].map((l) => [l, outfitPath('unisex', l)])),
};
