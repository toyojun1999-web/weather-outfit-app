import { useState } from 'react';
import CollapsibleCard from './CollapsibleCard.jsx';
import { useEpic } from '../hooks/useEpic.js';
import { formatJst, formatUtc } from '../utils/dateUtils.js';
import ImageWithFallback from './ImageWithFallback.jsx';

export default function EpicEarthCard() {
  const { items, index, setIndex, loading, error, mode, load, loadByDate, refresh } = useEpic();
  const [dateInput, setDateInput] = useState('');
  const [zoom, setZoom] = useState(false);
  const current = items[index];

  return (
    <CollapsibleCard
      title="🌍 地球の衛星画像（NASA EPIC / DSCOVR）"
      subtitle="太陽‐地球L1点から撮影した地球全体"
      onFirstOpen={() => load()}
    >
      <div className="controls-row">
        <button type="button" className="btn" onClick={refresh} disabled={loading}>最新の画像</button>
        <label className="muted" htmlFor="epic-date">過去の日付</label>
        <input
          id="epic-date" type="date" className="text-input" value={dateInput}
          onChange={(e) => setDateInput(e.target.value)}
        />
        <button
          type="button" className="btn" disabled={!dateInput || loading}
          onClick={() => loadByDate(dateInput)}
        >
          その日を表示
        </button>
        {mode !== 'latest' && <span className="muted">{mode} の画像を表示中</span>}
      </div>

      {loading && <p className="muted animate-pulse-soft">EPIC画像を読み込み中…</p>}
      {error && <div className="notice notice-warn">⚠️ {error}</div>}

      {current && !loading && (
        <>
          <ImageWithFallback
            key={current.imageUrl}
            src={current.imageUrl}
            fallbackSrc={current.thumbUrl}
            alt={`EPICが撮影した地球（${formatJst(current.dateUtc)}）`}
            className="epic-img"
            onClick={() => setZoom(true)}
          />
          <p className="small" style={{ marginTop: 10, lineHeight: 1.7 }}>
            撮影日時: <strong>{formatJst(current.dateUtc)}</strong>（{formatUtc(current.dateUtc)}）
            {current.centroid ? ` ・ 画像中心: 緯度 ${Number(current.centroid.lat).toFixed(1)} / 経度 ${Number(current.centroid.lon).toFixed(1)}` : ''}
          </p>
          <p className="muted">{current.caption}</p>
          <p className="muted">EPICの最新画像は数日遅れて公開される場合があります。画像をクリックすると拡大表示します。</p>

          <div className="controls-row">
            <button type="button" className="btn" disabled={index <= 0} onClick={() => setIndex(index - 1)}>← 前の画像</button>
            <span className="muted">{index + 1} / {items.length}（同日内の撮影順）</span>
            <button type="button" className="btn" disabled={index >= items.length - 1} onClick={() => setIndex(index + 1)}>次の画像 →</button>
          </div>
          <div className="thumb-strip no-scrollbar">
            {items.map((item, i) => (
              <button
                key={item.identifier} type="button" aria-pressed={i === index}
                aria-label={`${formatJst(item.dateUtc)} 撮影の画像`}
                onClick={() => setIndex(i)}
              >
                <img src={item.thumbUrl} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </>
      )}

      {zoom && current && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="EPIC画像の拡大表示" onClick={() => setZoom(false)}>
          <button type="button" className="btn modal-close" onClick={() => setZoom(false)} aria-label="拡大表示を閉じる">✕ 閉じる</button>
          <img src={current.imageUrl} alt="EPICが撮影した地球（拡大）" className="modal-img" />
        </div>
      )}
    </CollapsibleCard>
  );
}
