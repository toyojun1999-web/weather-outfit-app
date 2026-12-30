import { useState } from 'react';
import CollapsibleCard from './CollapsibleCard.jsx';
import { useExoplanets } from '../hooks/useExoplanets.js';
import { formatJst } from '../utils/dateUtils.js';

function num(v, digits = 2) {
  return v === null || v === undefined ? 'データなし' : Number(v).toLocaleString('ja-JP', { maximumFractionDigits: digits });
}

export default function ExoplanetCard() {
  const { data, loading, error, load } = useExoplanets();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('distance');

  const search = (page = 1, nextSort = sort, nextQ = q) => {
    load({ q: nextQ, sort: nextSort, page, pageSize: 20 }, true);
  };

  return (
    <CollapsibleCard
      title="🪐 系外惑星データ（NASA Exoplanet Archive）"
      subtitle="確認済み惑星のみ（pscomppars）"
      onFirstOpen={() => load()}
    >
      <div className="controls-row">
        <label className="muted" htmlFor="exo-q">惑星名・主星名で検索</label>
        <input
          id="exo-q" type="search" className="text-input" value={q} placeholder="例: TRAPPIST"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') search(1); }}
        />
        <label className="muted" htmlFor="exo-sort">並び替え</label>
        <select
          id="exo-sort" className="select" value={sort}
          onChange={(e) => { setSort(e.target.value); search(1, e.target.value); }}
        >
          <option value="distance">距離順（近い順）</option>
          <option value="period">公転周期順（短い順）</option>
          <option value="year">発見年順（新しい順）</option>
        </select>
        <button type="button" className="btn btn-primary" onClick={() => search(1)} disabled={loading}>検索</button>
      </div>

      {loading && <p className="muted animate-pulse-soft">系外惑星データを読み込み中…</p>}
      {error && <div className="notice notice-warn">⚠️ {error.message}</div>}

      {data && !loading && (
        <>
          <p className="muted">
            {data.items.length}件を表示（{data.page}ページ目・1回最大{data.pageSize}件、取得: {formatJst(data.fetchedAt)}）
          </p>
          {data.items.length === 0 ? (
            <p className="muted">条件に合う確認済み惑星が見つかりませんでした。</p>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>惑星名</th><th>主星名</th><th>距離</th><th>惑星半径</th>
                    <th>惑星質量</th><th>公転周期</th><th>発見方法</th><th>発見年</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((p) => (
                    <tr key={p.name}>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.host}</td>
                      <td>{p.distancePc !== null ? `${num(p.distancePc)} pc` : 'データなし'}
                        {p.distanceLy !== null && <div className="muted">約{num(p.distanceLy, 1)} 光年</div>}
                      </td>
                      <td>{p.radiusEarth !== null ? `${num(p.radiusEarth)} 地球半径` : 'データなし'}</td>
                      <td>{p.massEarth !== null ? `${num(p.massEarth)} 地球質量` : 'データなし'}</td>
                      <td>{p.periodDays !== null ? `${num(p.periodDays, 3)} 日` : 'データなし'}</td>
                      <td>{p.discoveryMethod || 'データなし'}</td>
                      <td>{p.discoveryYear ?? 'データなし'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="controls-row">
            <button type="button" className="btn" disabled={data.page <= 1 || loading} onClick={() => search(data.page - 1)}>← 前のページ</button>
            <span className="muted">{data.page} ページ目</span>
            <button type="button" className="btn" disabled={!data.hasNext || loading} onClick={() => search(data.page + 1)}>次のページ →</button>
          </div>
          <p className="muted" style={{ lineHeight: 1.7 }}>
            ※確認済み惑星のみを対象とし、候補天体は含みません。半径・質量は複数文献の複合値（pscomppars）で、項目により推定値を含みます。
          </p>
        </>
      )}
    </CollapsibleCard>
  );
}
