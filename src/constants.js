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
// 性別・気温帯への適合をコンタクトシートで目視確認済み。表示は2時間ごとのスロットで切り替わる
// （src/utils/outfitPhoto.js）。写真が読めない場合の最終フォールバックは下のローカルSVGイラスト。
export const OUTFIT_PHOTOS = {
  male: {
    hot: ['https://images.pexels.com/photos/18991002/pexels-photo-18991002.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/32435810/pexels-photo-32435810.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/5544124/pexels-photo-5544124.jpeg?auto=compress&cs=tinysrgb&w=900'],
    warm: ['https://images.pexels.com/photos/8350404/pexels-photo-8350404.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/30945821/pexels-photo-30945821.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/27358418/pexels-photo-27358418.jpeg?auto=compress&cs=tinysrgb&w=900'],
    mild: ['https://images.pexels.com/photos/8367718/pexels-photo-8367718.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/7129177/pexels-photo-7129177.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/21619160/pexels-photo-21619160.jpeg?auto=compress&cs=tinysrgb&w=900'],
    cool: ['https://images.pexels.com/photos/14558637/pexels-photo-14558637.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/30299388/pexels-photo-30299388.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/14574106/pexels-photo-14574106.jpeg?auto=compress&cs=tinysrgb&w=900'],
    cold: ['https://images.pexels.com/photos/10654058/pexels-photo-10654058.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/6667774/pexels-photo-6667774.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/3836818/pexels-photo-3836818.jpeg?auto=compress&cs=tinysrgb&w=900'],
    freezing: ['https://images.pexels.com/photos/11274748/pexels-photo-11274748.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/7037421/pexels-photo-7037421.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/30290328/pexels-photo-30290328.jpeg?auto=compress&cs=tinysrgb&w=900'],
  },
  female: {
    hot: ['https://images.pexels.com/photos/13780818/pexels-photo-13780818.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/16757136/pexels-photo-16757136.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/1918351/pexels-photo-1918351.jpeg?auto=compress&cs=tinysrgb&w=900'],
    warm: ['https://images.pexels.com/photos/7319044/pexels-photo-7319044.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/975008/pexels-photo-975008.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/14806324/pexels-photo-14806324.jpeg?auto=compress&cs=tinysrgb&w=900'],
    mild: ['https://images.pexels.com/photos/10057721/pexels-photo-10057721.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/7311209/pexels-photo-7311209.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/1997387/pexels-photo-1997387.jpeg?auto=compress&cs=tinysrgb&w=900'],
    cool: ['https://images.pexels.com/photos/18925371/pexels-photo-18925371.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/7050880/pexels-photo-7050880.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/17042334/pexels-photo-17042334.jpeg?auto=compress&cs=tinysrgb&w=900'],
    cold: ['https://images.pexels.com/photos/11428959/pexels-photo-11428959.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/10514832/pexels-photo-10514832.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/19285597/pexels-photo-19285597.jpeg?auto=compress&cs=tinysrgb&w=900'],
    freezing: ['https://images.pexels.com/photos/10966144/pexels-photo-10966144.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/10757625/pexels-photo-10757625.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/19793679/pexels-photo-19793679.jpeg?auto=compress&cs=tinysrgb&w=900'],
  },
  unisex: {
    hot: ['https://images.pexels.com/photos/31912525/pexels-photo-31912525.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/8162654/pexels-photo-8162654.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/17570090/pexels-photo-17570090.jpeg?auto=compress&cs=tinysrgb&w=900'],
    warm: ['https://images.pexels.com/photos/5701705/pexels-photo-5701705.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/2096476/pexels-photo-2096476.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/2326685/pexels-photo-2326685.jpeg?auto=compress&cs=tinysrgb&w=900'],
    mild: ['https://images.pexels.com/photos/24287024/pexels-photo-24287024.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/10106082/pexels-photo-10106082.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/2229490/pexels-photo-2229490.jpeg?auto=compress&cs=tinysrgb&w=900'],
    cool: ['https://images.pexels.com/photos/31278450/pexels-photo-31278450.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/7834515/pexels-photo-7834515.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/31155906/pexels-photo-31155906.jpeg?auto=compress&cs=tinysrgb&w=900'],
    cold: ['https://images.pexels.com/photos/7222953/pexels-photo-7222953.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/11039326/pexels-photo-11039326.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/1381551/pexels-photo-1381551.jpeg?auto=compress&cs=tinysrgb&w=900'],
    freezing: ['https://images.pexels.com/photos/7026789/pexels-photo-7026789.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/7494681/pexels-photo-7494681.jpeg?auto=compress&cs=tinysrgb&w=900', 'https://images.pexels.com/photos/3839589/pexels-photo-3839589.jpeg?auto=compress&cs=tinysrgb&w=900'],
  },
};

// 服装イラスト（ローカルSVG）。写真がすべて表示できない場合の最終フォールバック。
const outfitPath = (gender, level) => `/images/outfits/${gender}-${level}.svg`;
export const OUTFIT_ILLUSTRATIONS = {
  male: Object.fromEntries(['hot', 'warm', 'mild', 'cool', 'cold', 'freezing'].map((l) => [l, outfitPath('male', l)])),
  female: Object.fromEntries(['hot', 'warm', 'mild', 'cool', 'cold', 'freezing'].map((l) => [l, outfitPath('female', l)])),
  unisex: Object.fromEntries(['hot', 'warm', 'mild', 'cool', 'cold', 'freezing'].map((l) => [l, outfitPath('unisex', l)])),
};
