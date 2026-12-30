import { fetchWithTimeout, readCache, writeCache } from '../utils/cache.js';

const CACHE_TTL_MS = 1000 * 60 * 30;
const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 6;

export function weatherCacheKey(lat, lon) {
  return `weather_v2_${lat.toFixed(2)},${lon.toFixed(2)}`;
}

// 天気と大気質を同じ取得単位で扱う（キャッシュ表示時に片方だけ古い状態を防ぐ）
export async function fetchWeatherBundle(lat, lon, { signal } = {}) {
  const wUrl = new URL('https://api.open-meteo.com/v1/forecast');
  wUrl.searchParams.set('latitude', lat);
  wUrl.searchParams.set('longitude', lon);
  wUrl.searchParams.set('current', 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,is_day,precipitation');
  wUrl.searchParams.set('hourly', 'temperature_2m,apparent_temperature,weather_code,precipitation_probability,uv_index');
  wUrl.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset');
  wUrl.searchParams.set('timezone', 'auto');
  wUrl.searchParams.set('forecast_days', '7');

  const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  aqUrl.searchParams.set('latitude', lat);
  aqUrl.searchParams.set('longitude', lon);
  aqUrl.searchParams.set('current', 'european_aqi,pm2_5,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen');
  aqUrl.searchParams.set('timezone', 'auto');

  const [wRes, aqRes] = await Promise.allSettled([
    fetchWithTimeout(wUrl.toString(), { timeoutMs: 10000, signal }),
    fetchWithTimeout(aqUrl.toString(), { timeoutMs: 10000, signal }),
  ]);
  if (wRes.status !== 'fulfilled' || !wRes.value.ok) {
    throw new Error('天気データの取得に失敗しました');
  }
  const weather = await wRes.value.json();
  let airQuality = null;
  let airQualityError = '';
  if (aqRes.status === 'fulfilled' && aqRes.value.ok) {
    airQuality = await aqRes.value.json();
  } else {
    airQualityError = '大気質（AQI・花粉）データを取得できませんでした';
  }
  const bundle = {
    weather,
    airQuality,
    airQualityError,
    fetchedAt: new Date().toISOString(),
    source: 'live',
  };
  writeCache(weatherCacheKey(lat, lon), bundle);
  return bundle;
}

export function readWeatherCache(lat, lon) {
  const cached = readCache(weatherCacheKey(lat, lon), CACHE_MAX_AGE_MS);
  if (!cached?.data?.weather) return null;
  return { ...cached.data, source: 'cache', cacheAgeMs: Date.now() - cached.ts };
}

export { CACHE_TTL_MS };
