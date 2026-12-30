// 服装判定。気温帯の閾値・プリセット文言は既存実装を維持する。
// 性別で気温に対する基本判断基準は変えない（見た目・アイテムのみ切り替える）。

export function outfitLevelForTemp(t) {
  if (t >= 28) return 'hot';
  if (t >= 23) return 'warm';
  if (t >= 18) return 'mild';
  if (t >= 12) return 'cool';
  if (t >= 5) return 'cold';
  return 'freezing';
}

const PRESETS = {
  male: {
    hot: { base: ['半袖Tシャツ', 'オープンカラーシャツ'], bottom: 'ハーフパンツ', shoes: 'サンダル or 通気性スニーカー', outer: [], accessories: ['キャップ'] },
    warm: { base: ['半袖Tシャツ or ポロシャツ'], bottom: 'チノパン', shoes: 'スニーカー', outer: ['薄手シャツ羽織り'], accessories: [] },
    mild: { base: ['長袖シャツ', 'ロンT'], bottom: 'スラックス or デニム', shoes: '革靴 or スニーカー', outer: ['ライトジャケット'], accessories: [] },
    cool: { base: ['スウェット', 'クルーネックニット'], bottom: 'ウールパンツ or デニム', shoes: 'レザースニーカー', outer: ['ステンカラーコート'], accessories: [] },
    cold: { base: ['厚手ニット', '裏起毛インナー'], bottom: '厚手パンツ', shoes: 'ブーツ or スニーカー', outer: ['ウールコート or ダウン'], accessories: ['マフラー'] },
    freezing: { base: ['発熱インナー', 'タートルネック'], bottom: '裏起毛パンツ', shoes: '防滑ブーツ', outer: ['厚手ダウンコート'], accessories: ['マフラー', '手袋', 'ニット帽'] },
  },
  female: {
    hot: { base: ['ノースリーブ・ブラウス'], bottom: 'リネンワンピ or ショートパンツ', shoes: 'サンダル', outer: ['UVカーディガン'], accessories: ['日傘', 'つば広帽子'] },
    warm: { base: ['半袖ブラウス'], bottom: 'ロングスカート', shoes: 'パンプス or スニーカー', outer: ['薄手カーディガン'], accessories: [] },
    mild: { base: ['長袖ブラウス', '薄手ニット'], bottom: 'テーパードパンツ or スカート', shoes: 'ローファー', outer: ['トレンチコート'], accessories: [] },
    cool: { base: ['ニット', 'リブトップス'], bottom: 'ミディスカート or パンツ', shoes: 'ショートブーツ', outer: ['ジャケット or コート'], accessories: ['薄手ストール'] },
    cold: { base: ['厚手ニット'], bottom: 'タイツ＋スカート', shoes: 'ブーツ', outer: ['ウールコート or ロングダウン'], accessories: ['ストール'] },
    freezing: { base: ['発熱インナー', 'タートル'], bottom: '裏起毛タイツ＋ボトム', shoes: '防寒ブーツ', outer: ['ロングダウン'], accessories: ['大判マフラー', '手袋', 'ニット帽'] },
  },
  unisex: {
    hot: { base: ['半袖Tシャツ', '薄いシャツ'], bottom: '薄手ボトム', shoes: 'スニーカー or サンダル', outer: [], accessories: [] },
    warm: { base: ['半袖 or 薄い長袖'], bottom: 'チノパン', shoes: 'スニーカー', outer: ['薄い羽織り'], accessories: [] },
    mild: { base: ['長袖シャツ', '薄手ニット'], bottom: 'スラックス or デニム', shoes: 'スニーカー', outer: ['ライトジャケット'], accessories: [] },
    cool: { base: ['セーター', '厚手シャツ'], bottom: 'ロングパンツ', shoes: 'スニーカー or ブーツ', outer: ['ジャケット or コート'], accessories: [] },
    cold: { base: ['厚手ニット', '長袖インナー'], bottom: '防風パンツ', shoes: 'ブーツ', outer: ['コート or ダウン'], accessories: ['マフラー推奨'] },
    freezing: { base: ['厚手インナー', 'セーター'], bottom: '裏起毛ボトム', shoes: '防滑ブーツ', outer: ['しっかりしたダウン'], accessories: ['マフラー', '手袋', 'ニット帽'] },
  },
};

export function getOutfitSuggestion({ temp, apparentTemp, humidity, weatherCode, precipProb = 0, windSpeed = 0, uvIndex = null, aqi = null, pollenTotal = null, gender = 'unisex' }) {
  const t = apparentTemp ?? temp;
  const level = outfitLevelForTemp(t);
  const selected = (PRESETS[gender] || PRESETS.unisex)[level];
  const base = [...selected.base];
  const outer = [...selected.outer];
  const accessories = [...selected.accessories];
  const reasons = [`体感温度 ${Math.round(t)}℃ 基準`];
  const tips = [];

  if (t >= 28) { tips.push('熱中症に注意。こまめに水分補給をしましょう'); reasons.push('高温・暑さ対策'); }
  if (t < 5) { tips.push('冷え込みが厳しいです。防寒を徹底してください'); reasons.push('強冷え・防寒重視'); }
  const isRain = (weatherCode >= 51 && weatherCode < 70) || (weatherCode >= 80 && weatherCode <= 82);
  const isSnow = (weatherCode >= 71 && weatherCode <= 77) || weatherCode === 85 || weatherCode === 86;
  const needUmbrella = precipProb >= 40 || isRain || weatherCode >= 95;
  if (needUmbrella) {
    accessories.push('折りたたみ傘');
    outer.push('撥水ジャケット');
    tips.push('直近の降水確率が高めです。雨具を持っていきましょう');
    reasons.push(`直近の降水確率 ${precipProb}%`);
  }
  if (isSnow) {
    accessories.push('防水ブーツ or 長靴');
    tips.push('雪の予報です。足元に注意してください');
    reasons.push('降雪注意');
  }
  if (windSpeed >= 8) { tips.push('風が強めです。飛ばされやすい小物に注意'); reasons.push(`風速 ${windSpeed}m/s`); }
  if (humidity >= 75 && t >= 22) tips.push('ムレやすい湿度です。通気性重視で');
  else if (humidity <= 40 && t < 15) tips.push('空気が乾燥しています。保湿ケアを');
  if (typeof uvIndex === 'number' && uvIndex >= 6) {
    accessories.push('日焼け止め', 'サングラス');
    if (gender === 'female') accessories.push('日傘');
    tips.push(`UV指数 ${uvIndex.toFixed(1)}：紫外線対策を忘れずに`);
  }
  if (typeof aqi === 'number' && aqi >= 61) {
    accessories.push('マスク');
    tips.push('AQIがやや高めです。屋外運動は控えめに');
  } else if (typeof pollenTotal === 'number' && pollenTotal >= 30) {
    accessories.push('花粉対策マスク');
    tips.push('花粉が多めです。上着を払ってから入室を');
  }

  return {
    level,
    needUmbrella,
    base,
    bottom: selected.bottom,
    shoes: isSnow ? '防水ブーツ' : needUmbrella ? '撥水シューズ' : selected.shoes,
    outer: [...new Set(outer)],
    accessories: [...new Set(accessories)],
    reasons,
    tips,
    summary: t >= 25 ? '暑め。涼しい服装がおすすめ' : t >= 18 ? '過ごしやすい気温' : t >= 10 ? '少し肌寒い一日' : '寒い一日。しっかり防寒を',
  };
}

export function getWeatherInfo(code) {
  if (code === 0) return { label: '快晴', emoji: '☀️', type: 'sunny' };
  if (code >= 1 && code <= 3) return { label: '晴れ時々曇り', emoji: '🌤️', type: 'partly' };
  if (code === 45 || code === 48) return { label: '霧', emoji: '🌫️', type: 'cloudy' };
  if (code >= 51 && code <= 57) return { label: '霧雨', emoji: '🌦️', type: 'rain' };
  if (code >= 61 && code <= 65) return { label: '雨', emoji: '🌧️', type: 'rain' };
  if (code === 66 || code === 67) return { label: 'みぞれ・凍雨', emoji: '🌧️', type: 'rain' };
  if (code >= 71 && code <= 77) return { label: '雪', emoji: '❄️', type: 'snow' };
  if (code >= 80 && code <= 82) return { label: 'にわか雨', emoji: '🌦️', type: 'rain' };
  if (code === 85 || code === 86) return { label: 'にわか雪', emoji: '🌨️', type: 'snow' };
  if (code >= 95) return { label: '雷雨', emoji: '⛈️', type: 'thunder' };
  return { label: '曇り', emoji: '☁️', type: 'cloudy' };
}

export function windDegToDir(deg) {
  if (!Number.isFinite(Number(deg))) return '—';
  const dirs = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'];
  return dirs[Math.round((((Number(deg) % 360) + 360) % 360) / 22.5) % 16];
}

export function getUvInfo(uv) {
  const v = Number(uv);
  if (!Number.isFinite(v)) return { label: '—', tone: 'muted', advice: 'UVデータを取得できませんでした' };
  if (v >= 11) return { label: '極めて強い', tone: 'purple', advice: '日中の外出は極力控え、UV対策を徹底' };
  if (v >= 8) return { label: '非常に強い', tone: 'rose', advice: '日焼け止め・サングラス・帽子が必須' };
  if (v >= 6) return { label: '強い', tone: 'orange', advice: '日焼け止めと帽子・日傘を推奨' };
  if (v >= 3) return { label: '中程度', tone: 'amber', advice: '長時間外にいるなら日焼け止めを' };
  return { label: '弱い', tone: 'green', advice: 'UV対策の優先度は低め' };
}

export function getAqiInfo(aqi) {
  const v = Number(aqi);
  if (!Number.isFinite(v)) return { label: '取得対象外', tone: 'muted' };
  if (v <= 20) return { label: '非常に良好', tone: 'green' };
  if (v <= 40) return { label: '良好', tone: 'teal' };
  if (v <= 60) return { label: 'やや悪い', tone: 'amber' };
  if (v <= 80) return { label: '悪い', tone: 'orange' };
  return { label: '非常に悪い', tone: 'rose' };
}

export function getPollenSummary(airQuality) {
  const c = airQuality?.current;
  if (!c) return { total: null, label: '対象外', note: 'Open-Meteoの花粉データは地域により未提供です' };
  const fields = [c.alder_pollen, c.birch_pollen, c.grass_pollen, c.mugwort_pollen, c.olive_pollen, c.ragweed_pollen]
    .filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (fields.length === 0) return { total: null, label: '地域データなし', note: '国内は欠損となる場合があります' };
  const total = Math.round(fields.reduce((a, b) => a + b, 0));
  if (total >= 80) return { total, label: '非常に多い', note: 'マスク・メガネ推奨' };
  if (total >= 30) return { total, label: '多い', note: '対策グッズを用意' };
  if (total >= 10) return { total, label: 'やや多い', note: '敏感な方は対策を' };
  return { total, label: '少ない', note: '飛散は控えめ' };
}
