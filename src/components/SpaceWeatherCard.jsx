import { useSpaceWeather } from '../hooks/useSpaceWeather.js';
import { formatJst, formatUtc } from '../utils/dateUtils.js';

function fmt(v, digits = 0) {
  return v === null || v === undefined ? '取得不能' : Number(v).toFixed(digits);
}

export default function SpaceWeatherCard() {
  const { data, loading, error, refresh } = useSpaceWeather();
  return (
    <section className="card space-weather" aria-label="宇宙天気">
      <div className="row-between">
        <div>
          <p className="eyebrow">NOAA SWPC Space Weather</p>
          <h2>🌌 宇宙天気ステータス</h2>
          <div className="muted">
            {data?.observedAt
              ? `観測時刻: ${formatJst(data.observedAt)}（${formatUtc(data.observedAt)}）`
              : '太陽風・地磁気の現在値'}
            {data?.fromCache ? ' ・ キャッシュ表示' : ''}
            {loading ? ' ・ 更新中…' : ''}
          </div>
        </div>
        <button type="button" className="btn" onClick={refresh} disabled={loading} aria-label="宇宙天気を更新">
          🔄 更新
        </button>
      </div>

      {error && !data?.available ? (
        <div className="notice notice-warn" style={{ marginTop: 12 }}>
          ⚠️ {error}。数値は表示しません。時間をおいて再試行してください。
        </div>
      ) : (
        <>
          <div className="sw-grid">
            <div className="sw-item">
              <div className="sw-label">太陽風速度</div>
              <div className="sw-value">{fmt(data?.speedKms)} <span className="sw-unit">km/s</span></div>
            </div>
            <div className="sw-item">
              <div className="sw-label">太陽風密度</div>
              <div className="sw-value">{fmt(data?.densityPerCm3, 1)} <span className="sw-unit">個/cm³</span></div>
            </div>
            <div className="sw-item">
              <div className="sw-label">惑星間磁場 Bz</div>
              <div className="sw-value">{fmt(data?.bzNt, 1)} <span className="sw-unit">nT</span></div>
            </div>
            <div className="sw-item">
              <div className="sw-label">Kp指数</div>
              <div className="sw-value">{fmt(data?.kp, 1)}</div>
            </div>
            <div className="sw-item">
              <div className="sw-label">地磁気活動</div>
              <div className="sw-value" style={{ fontSize: '0.95rem' }}>{data?.geomagnetic || '取得不能'}</div>
              {data?.gScaleGuide && <div className="sw-unit">NOAA {data.gScaleGuide}</div>}
            </div>
          </div>
          {data?.aurora && (
            <p className="small" style={{ marginTop: 12, lineHeight: 1.7 }}>
              <strong>オーロラ関係状況:</strong> {data.aurora.level}
              {data.aurora.factors.length > 0 && (
                <span className="muted">（{data.aurora.factors.join(' / ')}）</span>
              )}
            </p>
          )}
          <p className="muted" style={{ marginTop: 6 }}>
            Kp指数とNOAAのGスケールは別の指標です。G表示はKpからの換算目安であり、公式Gスケールではありません。
          </p>
        </>
      )}
    </section>
  );
}
