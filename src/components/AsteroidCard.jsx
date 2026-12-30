import CollapsibleCard from './CollapsibleCard.jsx';
import { useAsteroids } from '../hooks/useAsteroids.js';
import { formatJst, formatUtc } from '../utils/dateUtils.js';

function num(v, digits = 0) {
  return v === null || v === undefined ? 'データなし' : Number(v).toLocaleString('ja-JP', { maximumFractionDigits: digits });
}

export default function AsteroidCard() {
  const { data, loading, error, load, refresh } = useAsteroids();
  return (
    <CollapsibleCard
      title="☄️ 地球接近小惑星（NASA NeoWs）"
      subtitle="今後7日間・接近距離が近い順"
      onFirstOpen={() => load()}
    >
      <div className="row-between">
        <p className="muted">
          {data ? `${data.startDate} 〜 ${data.endDate} に地球へ接近する天体 ${data.count}件（取得: ${formatJst(data.fetchedAt)}）` : 'NASA JPL の接近データ'}
        </p>
        <button type="button" className="btn" onClick={refresh} disabled={loading}>🔄 再取得</button>
      </div>

      {loading && <p className="muted animate-pulse-soft">小惑星データを読み込み中…</p>}
      {error && (
        <div className="notice notice-warn">
          ⚠️ {error.code === 'nasa_api_key_not_configured'
            ? 'NASA_API_KEY未設定のため取得できません。Vercelの環境変数にNASA_API_KEYを設定してください。'
            : error.message}
        </div>
      )}
      {data && !loading && (
        <>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>小惑星名</th><th>NASA ID</th><th>最接近日時</th><th>最接近距離</th>
                  <th>相対速度</th><th>推定直径</th><th>PHA</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={`${item.id}-${item.closeApproachEpoch}`}>
                    <td>
                      {item.nasaJplUrl
                        ? <a href={item.nasaJplUrl} target="_blank" rel="noopener noreferrer">{item.name}</a>
                        : item.name}
                    </td>
                    <td>{item.id}</td>
                    <td>
                      {item.closeApproachEpoch ? formatJst(new Date(item.closeApproachEpoch)) : item.closeApproachDate}
                      {item.closeApproachEpoch && <div className="muted">{formatUtc(new Date(item.closeApproachEpoch))}</div>}
                    </td>
                    <td>{num(item.missDistanceKm)} km<div className="muted">{num(item.missDistanceLunar, 1)} LD（月距離）</div></td>
                    <td>{num(item.velocityKps, 1)} km/s<div className="muted">{num(item.velocityKph)} km/h</div></td>
                    <td>{item.diameterMinM !== null ? `${num(item.diameterMinM)}〜${num(item.diameterMaxM)} m` : 'データなし'}</td>
                    <td>{item.hazardous ? <span className="pha">該当</span> : '非該当'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ marginTop: 10, lineHeight: 1.7 }}>
            ※「接近」は地球の近くを通過することで、衝突を意味しません。
            PHA（Potentially Hazardous Asteroid）該当は軌道と大きさによる分類であり、直ちに衝突するという意味ではありません。
          </p>
        </>
      )}
    </CollapsibleCard>
  );
}
