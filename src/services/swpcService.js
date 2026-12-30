import { fetchWithTimeout, readCache, writeCache } from '../utils/cache.js';
import {
  latestSwpcValue, geomagneticLabel, kpToGScaleGuide, auroraAssessment, parseJsonArrayHead,
} from '../utils/dataNormalize.js';

// 実接続確認結果（2026-12-30）:
// - products/solar-wind/plasma-5-minute.json 等は 404 になっていた
// - summary 系（速度・磁場）は軽量で取得可能
// - 密度は json/rtsw/rtsw_wind_1m.json（新しい順）に含まれる。全体は数MBあるため
//   Range で先頭だけ取得し、完全なレコードだけをパースする。
const ENDPOINTS = {
  speedSummary: 'https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json',
  magSummary: 'https://services.swpc.noaa.gov/products/summary/solar-wind-mag-field.json',
  rtswWind: 'https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json',
  kp: 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json',
  kp1m: 'https://services.swpc.noaa.gov/json/planetary_k_index_1m.json',
};

const CACHE_KEY = 'swpc_v2';
const CACHE_TTL_MS = 1000 * 60 * 5;

async function fetchJson(url, signal) {
  const res = await fetchWithTimeout(url, { timeoutMs: 10000, signal });
  if (!res.ok) throw new Error(`SWPC HTTP ${res.status}`);
  return res.json();
}

async function fetchRtswWindHead(signal) {
  const res = await fetchWithTimeout(ENDPOINTS.rtswWind, {
    timeoutMs: 15000,
    signal,
    headers: { Range: 'bytes=0-262143' },
  });
  if (!res.ok && res.status !== 206) throw new Error(`SWPC RTSW HTTP ${res.status}`);
  const text = await res.text();
  if (res.status === 200) {
    try { return JSON.parse(text); } catch { return parseJsonArrayHead(text); }
  }
  return parseJsonArrayHead(text);
}

export async function fetchSpaceWeather({ signal, force = false } = {}) {
  if (!force) {
    const cached = readCache(CACHE_KEY, CACHE_TTL_MS);
    if (cached?.data) return { ...cached.data, fromCache: true };
  }
  const [speedR, magR, windR, kp1mR, kpR] = await Promise.allSettled([
    fetchJson(ENDPOINTS.speedSummary, signal),
    fetchJson(ENDPOINTS.magSummary, signal),
    fetchRtswWindHead(signal),
    fetchJson(ENDPOINTS.kp1m, signal),
    fetchJson(ENDPOINTS.kp, signal),
  ]);

  let speed = speedR.status === 'fulfilled'
    ? latestSwpcValue(speedR.value, ['proton_speed', 'speed'])
    : { value: null, time: null };
  const density = windR.status === 'fulfilled'
    ? latestSwpcValue(windR.value, ['proton_density', 'density'])
    : { value: null, time: null };
  if (speed.value === null && windR.status === 'fulfilled') {
    speed = latestSwpcValue(windR.value, ['proton_speed', 'speed']);
  }
  const bz = magR.status === 'fulfilled'
    ? latestSwpcValue(magR.value, ['bz_gsm', 'bz'])
    : { value: null, time: null };
  const bt = magR.status === 'fulfilled'
    ? latestSwpcValue(magR.value, ['bt'])
    : { value: null, time: null };

  // Kpは1分推定値を優先し、無ければ3時間値をフォールバックにする
  let kp = kp1mR.status === 'fulfilled'
    ? latestSwpcValue(kp1mR.value, ['estimated_kp', 'kp_index'])
    : { value: null, time: null };
  if (kp.value === null && kpR.status === 'fulfilled') {
    kp = latestSwpcValue(kpR.value, ['Kp', 'kp']);
  }

  const times = [speed.time, density.time, bz.time, kp.time]
    .filter(Boolean).map((d) => d.getTime());
  const data = {
    speedKms: speed.value,
    densityPerCm3: density.value,
    bzNt: bz.value,
    btNt: bt.value,
    kp: kp.value,
    geomagnetic: geomagneticLabel(kp.value),
    gScaleGuide: kpToGScaleGuide(kp.value),
    aurora: auroraAssessment({ speed: speed.value, density: density.value, bz: bz.value, kp: kp.value }),
    observedAt: times.length ? new Date(Math.max(...times)).toISOString() : null,
    fetchedAt: new Date().toISOString(),
    available: speed.value !== null || bz.value !== null || kp.value !== null,
    fromCache: false,
  };
  if (data.available) writeCache(CACHE_KEY, data);
  return data;
}
