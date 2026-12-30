import { useEffect, useId, useMemo, useState } from 'react';
import { calcAstroInfo, SEASON_PLANETS } from '../utils/astronomyLogic.js';
import { fetchPlanetImage } from '../services/nasaService.js';
import { formatJst } from '../utils/dateUtils.js';
import { METEOR_PHOTO } from '../constants.js';
import AsteroidCard from './AsteroidCard.jsx';
import EpicEarthCard from './EpicEarthCard.jsx';
import ExoplanetCard from './ExoplanetCard.jsx';
import ImageWithFallback from './ImageWithFallback.jsx';

function PlanetSvg({ name }) {
  const uid = useId().replace(/:/g, '');
  if (name === '土星') {
    return (
      <svg viewBox="0 0 48 32" width="36" height="24" aria-hidden="true">
        <ellipse cx="24" cy="17" rx="20" ry="5.5" fill="none" stroke="#eab308" strokeWidth="3" transform="rotate(-16 24 17)" />
        <circle cx="24" cy="16" r="9.5" fill="#fde047" />
      </svg>
    );
  }
  if (name === '木星') {
    return (
      <svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
        <defs><clipPath id={`jupiter-${uid}`}><circle cx="18" cy="18" r="14" /></clipPath></defs>
        <g clipPath={`url(#jupiter-${uid})`}>
          <rect x="0" y="0" width="36" height="36" fill="#e2b48a" />
          <rect x="0" y="7" width="36" height="5" fill="#b4693e" />
          <rect x="0" y="16" width="36" height="6" fill="#f5e1c8" />
          <rect x="0" y="25" width="36" height="5" fill="#9c522b" />
          <ellipse cx="23" cy="21" rx="4" ry="2.5" fill="#c2593f" />
        </g>
      </svg>
    );
  }
  const colors = { 火星: '#ea580c', 金星: '#eab308', 水星: '#9ca3af', 天王星: '#67e8f9', 海王星: '#3b82f6' };
  return (
    <svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
      <circle cx="18" cy="18" r="14" fill={colors[name] || '#eab308'} />
      <circle cx="13" cy="13" r="4" fill="#000" opacity="0.18" />
    </svg>
  );
}

function MoonSvg({ illumination, age }) {
  const ratio = illumination / 100;
  const isWaxing = Number(age) < 14.77;
  const offset = Math.max(4, Math.abs((ratio - 0.5) * 44));
  return (
    <svg viewBox="0 0 100 100" className="moon-svg" role="img" aria-label={`月齢${age}、輝度${illumination}%`}>
      <circle cx="50" cy="50" r="42" fill="#1e293b" stroke="#475569" strokeWidth="2" />
      <path
        d={`M 50 8 A 42 42 0 0 ${isWaxing ? 1 : 0} 50 92 A ${offset} 42 0 0 ${ratio >= 0.5 ? (isWaxing ? 1 : 0) : (isWaxing ? 0 : 1)} 50 8 Z`}
        fill="#fef08a"
      />
    </svg>
  );
}

function PlanetPhotoTile({ name, query }) {
  const [img, setImg] = useState(null);
  const [failed, setFailed] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  useEffect(() => {
    let active = true;
    const ctrl = new AbortController();
    fetchPlanetImage(query, { signal: ctrl.signal })
      .then((result) => { if (active) { setImg(result); setFailed(!result.url); } })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; ctrl.abort(); };
  }, [query, retryTick]);

  return (
    <div className="planet-tile">
      {img?.url && !failed ? (
        <img src={img.url} alt={img.title || name} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <div className="ph"><PlanetSvg name={name} /></div>
      )}
      <div style={{ minWidth: 0 }}>
        <div className="small" style={{ fontWeight: 800 }}>{name}</div>
        <div className="muted truncate">{img?.title || 'NASA Image Library'}</div>
        {failed && (
          <button type="button" className="btn" style={{ padding: '2px 8px', fontSize: '0.7rem' }} onClick={() => { setFailed(false); setRetryTick((n) => n + 1); }}>
            再試行
          </button>
        )}
      </div>
    </div>
  );
}

export default function AstronomySection({ coords, derived }) {
  const astro = useMemo(
    () => calcAstroInfo(new Date(), coords.lat, coords.lon),
    [coords.lat, coords.lon],
  );
  const obsScore = useMemo(() => {
    const code = derived?.weather?.current?.weather_code ?? 3;
    const moonPenalty = astro.illumination > 80 ? -20 : 0;
    const weatherScore = code === 0 ? 95 : code <= 3 ? 75 : 30;
    return Math.max(0, Math.min(100, weatherScore + moonPenalty));
  }, [derived, astro.illumination]);

  return (
    <div className="animate-panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="grid-2">
        <section className="card">
          <h2>🌕 月の満ち欠け・次の新月／満月</h2>
          <MoonSvg illumination={astro.illumination} age={astro.age} />
          <p style={{ textAlign: 'center', fontWeight: 800 }}>
            {astro.phaseName}（輝度 {astro.illumination}% / 月齢 {astro.age}）
          </p>
          <p className="muted" style={{ textAlign: 'center', lineHeight: 1.8 }}>
            次の満月: {astro.nextFull ? `${formatJst(astro.nextFull)}（約${astro.daysToFull}日後）` : '—'}<br />
            次の新月: {astro.nextNew ? `${formatJst(astro.nextNew)}（約${astro.daysToNew}日後）` : '—'}
          </p>
          <p className="small" style={{ borderTop: '1px solid var(--card-border)', paddingTop: 10 }}>
            日の出: {derived?.sunrise || '—'} / 日の入り: {derived?.sunset || '—'}
          </p>
        </section>

        <section className="card">
          <h2>🔭 観測適性（天気＋月齢）</h2>
          <div className="big-value" style={{ color: 'var(--astro)' }}>{obsScore}点</div>
          <p className="muted">
            {obsScore >= 75 ? '観測に好条件です。' : obsScore >= 50 ? '条件次第で観測可能です。' : '雲量や月明かりの影響が大きめです。'}
          </p>
          <h3>🪐 惑星の高度・方位（現在時刻・選択地点）</h3>
          <ul className="planet-list no-scrollbar">
            {astro.planets.map((p) => (
              <li key={p.name} className="planet-row">
                <span className="planet-name">
                  <PlanetSvg name={p.name} /> {p.name}
                  <span className="muted">（{p.az} {p.azDeg ?? '—'}°{p.mag !== null ? ` / ${p.mag}等` : ''}）</span>
                </span>
                <span className={p.visible ? 'visible' : 'below'}>
                  {p.alt === null ? '計算不可' : p.visible ? `高度 ${p.alt}°` : `地平線下（${p.alt}°）`}
                </span>
              </li>
            ))}
          </ul>
          <p className="muted">高度・方位は astronomy-engine による計算値です。</p>
        </section>

        <section className="card">
          <h2>☄️ 流星群・日食／月食</h2>
          <ImageWithFallback src={METEOR_PHOTO} alt="流星群イメージ" className="meteor-img" />
          <p className="muted">※写真はイメージであり、当日の観測状況を保証するものではありません。</p>
          {astro.showers.slice(0, 3).map((s) => (
            <div key={s.name} className="info-box">
              <div><strong>{s.name}</strong>（極大: {s.peak} / ZHR {s.zhr}）</div>
              <div className="muted">
                次回極大目安: {formatJst(s.peakDate, { hour: undefined, minute: undefined })}
                {s.moonIllumination !== null ? ` ・ 極大頃の月輝度 約${s.moonIllumination}%` : ''}
              </div>
              <div className="muted">放射点: {s.radiant} / 好適時間: {s.window}</div>
              <div>{s.tip}</div>
              <div className="muted">
                観測条件: {s.moonIllumination !== null && s.moonIllumination > 70
                  ? '月明かりが強めで、暗い流星は見えにくい可能性があります。月を背にして眺めるのがおすすめです。'
                  : '月明かりの影響は比較的小さめの見込みです。暗い場所で空全体を眺めてください。'}
              </div>
            </div>
          ))}
          <h3>今後の日食・月食</h3>
          {astro.eclipses.length ? astro.eclipses.map((e) => (
            <div key={`${e.kind}-${e.peak.toISOString()}`} className="small" style={{ margin: '6px 0' }}>
              <strong>{formatJst(e.peak)}</strong>：{e.type}
              <div className="muted">{e.note}</div>
            </div>
          )) : <p className="muted">日食・月食の計算結果を取得できませんでした。</p>}
        </section>

        <section className="card">
          <h2>🪐 惑星ギャラリー（NASA Image Library）</h2>
          <div className="gallery">
            {astro.planets.map((pl) => (
              <PlanetPhotoTile key={pl.name} name={pl.name} query={pl.query} />
            ))}
          </div>
          <h3>✨ 季節の惑星メモ＆主要星座</h3>
          {(SEASON_PLANETS[astro.season] || SEASON_PLANETS.winter).map((item) => (
            <p key={item.name} className="small"><strong>{item.name}:</strong> {item.note}</p>
          ))}
          <div className="chips">
            {astro.constellations.map((c) => <span key={c} className="chip">{c}</span>)}
          </div>
        </section>
      </div>

      <AsteroidCard />
      <EpicEarthCard />
      <ExoplanetCard />
    </div>
  );
}
