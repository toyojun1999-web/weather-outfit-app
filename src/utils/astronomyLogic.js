import {
  Body, Observer, Equator, Horizon, Illumination,
  SearchMoonPhase, SearchGlobalSolarEclipse, SearchLunarEclipse,
  NextGlobalSolarEclipse, NextLunarEclipse,
} from 'astronomy-engine';

export const METEOR_SHOWERS = [
  { name: 'しぶんぎ座流星群', peakMonth: 1, peakDay: 4, peak: '1月4日頃', zhr: 120, radiant: 'うしかい座付近', window: '深夜〜明け方', tip: '月明かりの影響を確認しつつ暗い空へ' },
  { name: 'みずがめ座η流星群', peakMonth: 5, peakDay: 6, peak: '5月6日頃', zhr: 50, radiant: 'みずがめ座付近', window: '2〜4時頃', tip: '南東の低空が開けた場所が有利' },
  { name: 'ペルセウス座流星群', peakMonth: 8, peakDay: 13, peak: '8月13日頃', zhr: 100, radiant: 'ペルセウス座付近', window: '22時〜明け方', tip: '放射点から離した広範囲を眺める' },
  { name: 'オリオン座流星群', peakMonth: 10, peakDay: 21, peak: '10月21日頃', zhr: 20, radiant: 'オリオン座付近', window: '深夜〜明け方', tip: '防寒対策をして寝転び観望がおすすめ' },
  { name: 'しし座流星群', peakMonth: 11, peakDay: 18, peak: '11月18日頃', zhr: 15, radiant: 'しし座付近', window: '0時〜明け方', tip: '当たり年の有無と月齢を事前確認' },
  { name: 'ふたご座流星群', peakMonth: 12, peakDay: 14, peak: '12月14日頃', zhr: 150, radiant: 'ふたご座付近', window: '21時〜翌4時', tip: '出現数が安定し初心者にも向きやすい' },
];

export const CONSTELLATIONS = {
  spring: ['おとめ座', 'しし座', 'おおぐま座'],
  summer: ['白鳥座', 'こと座', 'さそり座'],
  autumn: ['ペガスス座', 'アンドロメダ座', 'カシオペヤ座'],
  winter: ['オリオン座', 'おうし座', 'おおいぬ座'],
};

export const SEASON_PLANETS = {
  spring: [
    { name: '火星', query: 'Mars', note: '春の宵空で赤みを帯びた輝きを探しやすい時期' },
    { name: '木星', query: 'Jupiter', note: '双眼鏡でも衛星の動きを追いやすい' },
  ],
  summer: [
    { name: '土星', query: 'Saturn', note: '夏の夜更け〜未明にかけて環の観測が狙い目' },
    { name: '木星', query: 'Jupiter', note: '明け方前後の高度上昇に注目' },
  ],
  autumn: [
    { name: '土星', query: 'Saturn', note: '宵の南天で位置を把握しやすいシーズン' },
    { name: '金星', query: 'Venus', note: '日没後の西空で宵の明星として目立つ' },
  ],
  winter: [
    { name: '木星', query: 'Jupiter', note: '冬の澄んだ空気で明るく観察しやすい' },
    { name: '金星', query: 'Venus', note: '夕空または明け方の低空で存在感大' },
  ],
};

export const ALL_PLANETS = [
  { name: '水星', query: 'Mercury', body: Body.Mercury },
  { name: '金星', query: 'Venus', body: Body.Venus },
  { name: '火星', query: 'Mars', body: Body.Mars },
  { name: '木星', query: 'Jupiter', body: Body.Jupiter },
  { name: '土星', query: 'Saturn', body: Body.Saturn },
  { name: '天王星', query: 'Uranus', body: Body.Uranus },
  { name: '海王星', query: 'Neptune', body: Body.Neptune },
];

export function azimuthToDir(deg) {
  const dirs = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
}

function phaseNameForAge(age) {
  if (age < 1.85) return '新月';
  if (age < 7.38) return '三日月';
  if (age < 9.23) return '上弦';
  if (age < 14.77) return '十三夜・肥後月';
  if (age < 16.61) return '満月';
  if (age < 22.15) return '寝待月';
  if (age < 23.99) return '下弦';
  return '二十六夜月';
}

export function moonAge(date = new Date()) {
  // 直近の新月を過去方向に探索して月齢を求める
  const prev = SearchMoonPhase(0, date, -40);
  if (prev?.date) return (date.getTime() - prev.date.getTime()) / 86400000;
  const synodicMonth = 29.53058867;
  const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
  const daysSince = (date.getTime() - knownNewMoon) / 86400000;
  return ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;
}

export function nextMeteorPeak(shower, now = new Date()) {
  const year = now.getFullYear();
  let peak = new Date(year, shower.peakMonth - 1, shower.peakDay, 22, 0, 0);
  // 極大日の翌日までは「今季」として扱い、それを過ぎたら来年分
  if (peak.getTime() + 86400000 < now.getTime()) {
    peak = new Date(year + 1, shower.peakMonth - 1, shower.peakDay, 22, 0, 0);
  }
  let moonIllumination = null;
  try {
    moonIllumination = Math.round(Illumination(Body.Moon, peak).phase_fraction * 100);
  } catch { /* 計算失敗時はnull */ }
  return { ...shower, peakDate: peak, moonIllumination };
}

const ECLIPSE_KIND_JA = {
  penumbral: '半影月食', partial: '部分食', annular: '金環日食', total: '皆既食',
};

export function upcomingEclipses(now = new Date(), count = 2) {
  const list = [];
  try {
    let solar = SearchGlobalSolarEclipse(now);
    for (let i = 0; i < count && solar; i += 1) {
      list.push({
        kind: 'solar',
        type: `${ECLIPSE_KIND_JA[solar.kind] || solar.kind}（日食）`,
        peak: solar.peak.date,
        note: '地球上のどこかで見える日食です。日本での見え方は地域・時刻により異なります',
      });
      solar = NextGlobalSolarEclipse(solar.peak);
    }
  } catch { /* 計算失敗時は空 */ }
  try {
    let lunar = SearchLunarEclipse(now);
    for (let i = 0; i < count && lunar; i += 1) {
      list.push({
        kind: 'lunar',
        type: `${ECLIPSE_KIND_JA[lunar.kind] || lunar.kind}（月食）`,
        peak: lunar.peak.date,
        note: '月が地平線上にある地域で観測できます。天候と地域条件を確認してください',
      });
      lunar = NextLunarEclipse(lunar.peak);
    }
  } catch { /* 計算失敗時は空 */ }
  return list
    .filter((e) => e.peak && e.peak.getTime() >= now.getTime() - 86400000)
    .sort((a, b) => a.peak - b.peak);
}

export function calcAstroInfo(date = new Date(), lat = 35.68, lon = 139.76) {
  const age = moonAge(date);
  let illumination = Math.round(((1 - Math.cos((age / 29.53058867) * Math.PI * 2)) / 2) * 100);
  try {
    illumination = Math.round(Illumination(Body.Moon, date).phase_fraction * 100);
  } catch { /* 近似値のまま */ }

  const nextNew = SearchMoonPhase(0, date, 40)?.date || null;
  const nextFull = SearchMoonPhase(180, date, 40)?.date || null;

  const observer = new Observer(lat, lon, 0);
  const planets = ALL_PLANETS.map((p) => {
    try {
      const eq = Equator(p.body, date, observer, true, true);
      const hor = Horizon(date, observer, eq.ra, eq.dec, 'normal');
      const alt = Math.round(hor.altitude);
      const azDeg = Math.round(((hor.azimuth % 360) + 360) % 360);
      let mag = null;
      try { mag = Math.round(Illumination(p.body, date).mag * 10) / 10; } catch { /* ignore */ }
      return { name: p.name, query: p.query, alt, azDeg, az: azimuthToDir(azDeg), visible: hor.altitude > 0, mag };
    } catch {
      return { name: p.name, query: p.query, alt: null, azDeg: null, az: '—', visible: false, mag: null };
    }
  });

  const month = date.getMonth() + 1;
  const season = month >= 3 && month <= 5 ? 'spring' : month >= 6 && month <= 8 ? 'summer' : month >= 9 && month <= 11 ? 'autumn' : 'winter';
  const showers = METEOR_SHOWERS
    .map((s) => nextMeteorPeak(s, date))
    .sort((a, b) => a.peakDate - b.peakDate);
  const thisMonthShowers = showers.filter((s) => s.peakMonth === month);

  return {
    age: Math.round(age * 10) / 10,
    illumination,
    phaseName: phaseNameForAge(age),
    nextNew,
    nextFull,
    daysToNew: nextNew ? Math.round(((nextNew - date) / 86400000) * 10) / 10 : null,
    daysToFull: nextFull ? Math.round(((nextFull - date) / 86400000) * 10) / 10 : null,
    planets,
    constellations: CONSTELLATIONS[season],
    showers,
    thisMonthShowers,
    eclipses: upcomingEclipses(date),
    season,
  };
}
