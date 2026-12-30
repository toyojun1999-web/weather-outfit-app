export function toIsoDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  return d.toISOString().slice(0, 10);
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

export function formatJst(value, options = {}) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric', month: 'numeric', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
    ...options,
  }).format(d);
}

export function formatUtc(value) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

// Open-Meteo の hourly/daily 時刻は地点ローカルの壁時計時刻（timezone=auto）。
// ブラウザTZで解釈せず、壁時計として比較できるよう UTC としてパースする。
export function parseWallTime(str) {
  if (!str) return NaN;
  const s = String(str);
  const normalized = s.length === 16 ? `${s}:00Z` : s.endsWith('Z') ? s : `${s}Z`;
  return Date.parse(normalized);
}

// 地点の現在壁時計時刻（ms, 壁時計をUTCとして表現）
export function locationNowMs(utcOffsetSeconds = 0, now = Date.now()) {
  return now + Number(utcOffsetSeconds || 0) * 1000;
}

// 現在時刻に最も近い時間別データの index を返す
export function findNearestHourlyIndex(times, utcOffsetSeconds = 0, now = Date.now()) {
  if (!Array.isArray(times) || times.length === 0) return -1;
  const target = locationNowMs(utcOffsetSeconds, now);
  let best = 0;
  let bestDiff = Infinity;
  times.forEach((t, i) => {
    const diff = Math.abs(parseWallTime(t) - target);
    if (diff < bestDiff) { bestDiff = diff; best = i; }
  });
  return best;
}

// 現在時刻を含む（直前の）時間の index。時間別リストの開始位置用。
export function findCurrentHourlyIndex(times, utcOffsetSeconds = 0, now = Date.now()) {
  if (!Array.isArray(times) || times.length === 0) return -1;
  const target = locationNowMs(utcOffsetSeconds, now);
  let idx = 0;
  times.forEach((t, i) => {
    if (parseWallTime(t) <= target) idx = i;
  });
  return idx;
}

export function locationDateString(utcOffsetSeconds = 0, now = Date.now()) {
  return new Date(locationNowMs(utcOffsetSeconds, now)).toISOString().slice(0, 10);
}

export function daysUntil(date, now = new Date()) {
  return Math.max(0, (new Date(date).getTime() - now.getTime()) / 86400000);
}
