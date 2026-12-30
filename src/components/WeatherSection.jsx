import { useState } from 'react';
import { WEATHER_HERO_PHOTOS, WEATHER_HERO_FALLBACKS } from '../constants.js';
import { getWeatherInfo, getUvInfo, getAqiInfo, windDegToDir } from '../utils/outfitLogic.js';
import ImageWithFallback from './ImageWithFallback.jsx';

function LineChart({ series, labels, subLabels }) {
  // series: [{ values, color, labelPos: 'above'|'below' }]
  const all = series.flatMap((s) => s.values).filter((v) => typeof v === 'number');
  if (!all.length || labels.length < 2) return null;
  const maxVal = Math.max(...all) + 2;
  const minVal = Math.min(...all) - 2;
  const range = Math.max(1, maxVal - minVal);
  const width = 640; const height = 170; const padX = 30; const padTop = 26; const padBottom = 38;
  const getX = (i) => padX + (i / (labels.length - 1)) * (width - padX * 2);
  const getY = (v) => padTop + ((maxVal - v) / range) * (height - padTop - padBottom);
  const step = labels.length > 12 ? 3 : 1;
  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="気温推移グラフ">
        {series.map((s, si) => (
          <g key={si}>
            <path
              d={s.values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(v)}`).join(' ')}
              fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round"
            />
            {s.values.map((v, i) => (
              <g key={i}>
                <circle cx={getX(i)} cy={getY(v)} r="3.5" fill={s.color} />
                {i % step === 0 && (
                  <text x={getX(i)} y={getY(v) + (s.labelPos === 'below' ? 16 : -9)} textAnchor="middle" fill={s.color} fontSize="11" fontWeight="bold">
                    {Math.round(v)}°
                  </text>
                )}
              </g>
            ))}
          </g>
        ))}
        {labels.map((label, i) => i % step === 0 && (
          <g key={i}>
            <text x={getX(i)} y={height - 16} textAnchor="middle" fill="var(--text-sub)" fontSize="11">{label}</text>
            {subLabels?.[i] && (
              <text x={getX(i)} y={height - 3} textAnchor="middle" fill="var(--text-faint)" fontSize="9">{subLabels[i]}</text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function WeatherSection({ derived, cityLabel, bundle }) {
  const [chartMode, setChartMode] = useState('hourly');
  if (!derived) return null;
  const { weather, info, isDay } = derived;
  const heroKey = !isDay ? 'night' : info.type;
  const uvInfo = getUvInfo(derived.currentUv);
  const aqiInfo = getAqiInfo(derived.aqiValue);
  const current = weather.current;

  return (
    <div className="animate-panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="hero" style={{ background: WEATHER_HERO_FALLBACKS[heroKey] }} aria-label="現在の天気">
        <ImageWithFallback
          src={WEATHER_HERO_PHOTOS[heroKey]}
          fallbackSrc="/images/weather/cloudy.svg"
          alt={`${info.label}の風景`}
          className="hero-img"
        />
        <div className="hero-shade" />
        <div className="hero-content">
          <div className="hero-main">
            <span className="hero-emoji" aria-hidden="true">{info.emoji}</span>
            <div>
              <div className="hero-meta">{isDay ? 'Daytime' : 'Night'} ・ {cityLabel}{derived.timezone ? `（${derived.timezone}）` : ''}</div>
              <div className="hero-temp">{Math.round(current.temperature_2m)}°C</div>
              <div>{info.label}</div>
              <div className="small" style={{ color: '#cbd5e1' }}>
                {bundle?.source === 'cache' ? 'キャッシュ表示' : '最新データ'}
                {derived.sunrise ? ` ・ 日の出 ${derived.sunrise} / 日の入り ${derived.sunset}` : ''}
              </div>
            </div>
          </div>
          <div className="hero-stats">
            <div className="hero-stat"><div className="sw-label">体感</div><div className="sw-value">{Math.round(current.apparent_temperature)}°C</div></div>
            <div className="hero-stat"><div className="sw-label">湿度</div><div className="sw-value">{current.relative_humidity_2m}%</div></div>
            <div className="hero-stat"><div className="sw-label">風速・風向</div><div className="sw-value">{current.wind_speed_10m}m/s {windDegToDir(current.wind_direction_10m)}</div></div>
            <div className="hero-stat">
              <div className="sw-label">直近の降水確率{derived.nearestTimeLabel ? `（${derived.nearestTimeLabel}）` : ''}</div>
              <div className="sw-value">{derived.nearestPrecipProb ?? '—'}%</div>
            </div>
            <div className="hero-stat"><div className="sw-label">1日の最大降水確率</div><div className="sw-value">{derived.dailyMaxPrecipProb ?? '—'}%</div></div>
            <div className="hero-stat"><div className="sw-label">UV指数</div><div className="sw-value">{derived.currentUv !== null ? Number(derived.currentUv).toFixed(1) : '—'}</div></div>
            <div className="hero-stat"><div className="sw-label">気圧</div><div className="sw-value">{current.pressure_msl ? `${Math.round(current.pressure_msl)}hPa` : '—'}</div></div>
            <div className="hero-stat"><div className="sw-label">日の出 / 日の入り</div><div className="sw-value">{derived.sunrise || '—'} / {derived.sunset || '—'}</div></div>
          </div>
        </div>
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="row-between">
            <h2>🕶️ UV指数</h2>
            <span className={`badge badge-${uvInfo.tone}`}>{uvInfo.label}</span>
          </div>
          <div className="big-value">{derived.currentUv !== null ? Number(derived.currentUv).toFixed(1) : '—'}</div>
          <p className="muted">{uvInfo.advice}</p>
        </div>
        <div className="card">
          <div className="row-between">
            <h2>🍃 空気質（AQI）＋花粉</h2>
            <span className={`badge badge-${aqiInfo.tone}`}>{aqiInfo.label}</span>
          </div>
          <div className="big-value">
            {derived.aqiValue !== null ? Math.round(derived.aqiValue) : '—'} <span className="muted">AQI（欧州基準）</span>
          </div>
          <p className="muted">
            花粉: {derived.pollen.total !== null ? `${derived.pollen.total}（${derived.pollen.label}）` : derived.pollen.label} / {derived.pollen.note}
          </p>
        </div>
      </section>

      <section className="card">
        <div className="row-between">
          <h2>{chartMode === 'hourly' ? '🕒 1時間ごとの予報・気温推移（直近24時間）' : '📅 7日間の予報・気温推移'}</h2>
          <div className="seg" role="group" aria-label="予報表示切替">
            <button type="button" aria-pressed={chartMode === 'hourly'} onClick={() => setChartMode('hourly')}>時間別</button>
            <button type="button" aria-pressed={chartMode === 'daily'} onClick={() => setChartMode('daily')}>7日間</button>
          </div>
        </div>
        {chartMode === 'hourly' ? (
          <>
            <div className="strip no-scrollbar" style={{ marginTop: 14 }}>
              {derived.hourlyItems.map((item) => {
                const itemInfo = getWeatherInfo(item.weatherCode);
                return (
                  <div key={item.time} className="strip-item">
                    <div className="t">{item.label}</div>
                    <div className="e" aria-hidden="true">{itemInfo.emoji}</div>
                    <div className="v">{Math.round(item.temp)}°</div>
                    <div className="p">💧 {item.precipProb ?? '—'}%</div>
                  </div>
                );
              })}
            </div>
            <LineChart
              series={[{ values: derived.hourlyItems.map((i) => i.temp), color: '#38bdf8', labelPos: 'above' }]}
              labels={derived.hourlyItems.map((i) => i.label)}
              subLabels={derived.hourlyItems.map((i) => `💧${i.precipProb ?? '—'}%`)}
            />
          </>
        ) : (
          <>
            <div className="strip no-scrollbar" style={{ marginTop: 14 }}>
              {derived.dailyItems.map((item) => {
                const itemInfo = getWeatherInfo(item.weatherCode);
                return (
                  <div key={item.date} className="strip-item">
                    <div className="t">{item.label} {item.dateLabel}</div>
                    <div className="e" aria-hidden="true">{itemInfo.emoji}</div>
                    <div className="v">
                      <span style={{ color: '#fb923c' }}>{Math.round(item.max)}°</span>
                      {' / '}
                      <span style={{ color: '#38bdf8' }}>{Math.round(item.min)}°</span>
                    </div>
                    <div className="p">💧最大 {item.precipProbMax ?? '—'}%</div>
                    <div className="p">🌅{item.sunrise || '—'} 🌇{item.sunset || '—'}</div>
                  </div>
                );
              })}
            </div>
            <LineChart
              series={[
                { values: derived.dailyItems.map((i) => i.max), color: '#fb923c', labelPos: 'above' },
                { values: derived.dailyItems.map((i) => i.min), color: '#38bdf8', labelPos: 'below' },
              ]}
              labels={derived.dailyItems.map((i) => i.label)}
              subLabels={derived.dailyItems.map((i) => i.dateLabel)}
            />
          </>
        )}
        <p className="muted">降水確率は「直近の時間別」と「1日の最大」を区別して表示しています。服装・傘の判断には直近の値を使います。</p>
      </section>
    </div>
  );
}
