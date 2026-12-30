import { findNearestHourlyIndex, findCurrentHourlyIndex, locationDateString } from './dateUtils.js';
import { getWeatherInfo, getPollenSummary } from './outfitLogic.js';

// Open-Meteo バンドルから画面表示用の派生値を地点タイムゾーン基準で計算する。
export function deriveWeather(bundle, now = Date.now()) {
  if (!bundle?.weather) return null;
  const weather = bundle.weather;
  const airQuality = bundle.airQuality;
  const utcOffset = weather.utc_offset_seconds ?? 0;
  const times = weather.hourly?.time || [];
  const nearestIdx = findNearestHourlyIndex(times, utcOffset, now);
  const currentIdx = findCurrentHourlyIndex(times, utcOffset, now);

  const nearestPrecipProb = nearestIdx >= 0
    ? (weather.hourly.precipitation_probability?.[nearestIdx] ?? null)
    : null;
  const nearestTimeLabel = nearestIdx >= 0 ? times[nearestIdx].slice(11, 16) : null;

  const todayStr = locationDateString(utcOffset, now);
  const todayIdx = Math.max(0, (weather.daily?.time || []).indexOf(todayStr));
  const dailyMaxPrecipProb = weather.daily?.precipitation_probability_max?.[todayIdx] ?? null;
  const sunrise = weather.daily?.sunrise?.[todayIdx]?.slice(11, 16) || null;
  const sunset = weather.daily?.sunset?.[todayIdx]?.slice(11, 16) || null;

  const currentUv = nearestIdx >= 0 && typeof weather.hourly.uv_index?.[nearestIdx] === 'number'
    ? weather.hourly.uv_index[nearestIdx]
    : (weather.daily?.uv_index_max?.[todayIdx] ?? null);

  const hourlyItems = [];
  for (let i = Math.max(0, currentIdx); i < times.length && hourlyItems.length < 24; i += 1) {
    hourlyItems.push({
      time: times[i],
      label: times[i].slice(11, 16),
      dateLabel: times[i].slice(5, 10).replace('-', '/'),
      temp: weather.hourly.temperature_2m[i],
      weatherCode: weather.hourly.weather_code[i],
      precipProb: weather.hourly.precipitation_probability?.[i] ?? null,
    });
  }

  const dailyItems = (weather.daily?.time || []).map((dateStr, idx) => ({
    date: dateStr,
    label: idx === todayIdx ? '今日' : idx === todayIdx + 1 ? '明日'
      : new Date(`${dateStr}T00:00:00Z`).toLocaleDateString('ja-JP', { weekday: 'short', timeZone: 'UTC' }),
    dateLabel: dateStr.slice(5).replace('-', '/'),
    weatherCode: weather.daily.weather_code[idx],
    max: weather.daily.temperature_2m_max[idx],
    min: weather.daily.temperature_2m_min[idx],
    precipProbMax: weather.daily.precipitation_probability_max?.[idx] ?? null,
    uvMax: weather.daily.uv_index_max?.[idx] ?? null,
    sunrise: weather.daily.sunrise?.[idx]?.slice(11, 16) || null,
    sunset: weather.daily.sunset?.[idx]?.slice(11, 16) || null,
  }));

  return {
    weather,
    airQuality,
    utcOffset,
    timezone: weather.timezone || null,
    info: getWeatherInfo(weather.current?.weather_code ?? 0),
    isDay: weather.current?.is_day !== 0,
    nearestPrecipProb,
    nearestTimeLabel,
    dailyMaxPrecipProb,
    sunrise,
    sunset,
    currentUv,
    aqiValue: airQuality?.current?.european_aqi ?? null,
    pollen: getPollenSummary(airQuality),
    hourlyItems,
    dailyItems,
    todayIdx,
  };
}
