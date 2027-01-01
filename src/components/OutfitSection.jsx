import { useEffect, useState } from 'react';
import { outfitPhotoFallbackChain, msUntilNextOutfitPhotoSlot } from '../utils/outfitPhoto.js';
import ImageWithFallback from './ImageWithFallback.jsx';

const GENDERS = [
  ['unisex', 'ユニセックス'],
  ['male', 'メンズ'],
  ['female', 'レディース'],
];

export default function OutfitSection({ outfit, gender, setGender }) {
  // 服装写真は2時間ごとのスロットで切り替わる。ページを開いたままでも
  // 次の境界（偶数時ちょうど）で自動的に次の写真へ切り替える。
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setTimeout(() => setNow(new Date()), msUntilNextOutfitPhotoSlot(new Date()) + 100);
    return () => clearTimeout(timer);
  }, [now]);
  if (!outfit) return null;
  const photoChain = outfitPhotoFallbackChain(gender, outfit.level, now);
  return (
    <section className="card animate-panel" aria-label="服装提案">
      <div className="row-between">
        <div>
          <h2>👕 今日の服装提案</h2>
          <p className="muted">体感温度・直近の降水確率・風速・UV/AQI/花粉を反映（写真は性別×気温帯で切り替わり、2時間ごとに別のコーディネートになります）</p>
        </div>
        <div className="seg" role="group" aria-label="服装スタイル選択">
          {GENDERS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={gender === id} onClick={() => setGender(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="outfit-grid" style={{ marginTop: 16 }}>
        <figure style={{ margin: 0 }}>
          <ImageWithFallback
            key={photoChain[0]}
            src={photoChain[0]}
            fallbackSrcs={photoChain.slice(1)}
            alt={`${outfit.summary}の服装イメージ（${GENDERS.find(([id]) => id === gender)?.[1]}）`}
            className="outfit-img"
          />
          <figcaption className="small muted" style={{ marginTop: 6 }}>写真: Pexels（2時間ごとに切り替え）</figcaption>
        </figure>
        <div>
          <div className="outfit-summary">💡 {outfit.summary}</div>
          <div className="outfit-items">
            <div className="outfit-item"><div className="k">上半身（ベース）</div><strong>{outfit.base.join(' / ')}</strong></div>
            <div className="outfit-item"><div className="k">下半身</div><strong>{outfit.bottom}</strong></div>
            <div className="outfit-item"><div className="k">アウター</div><strong>{outfit.outer.length ? outfit.outer.join(' / ') : '不要（薄着でOK）'}</strong></div>
            <div className="outfit-item"><div className="k">靴・雨対策</div><strong>{outfit.shoes}{outfit.needUmbrella ? ' ・ 傘推奨' : ''}</strong></div>
          </div>
          {outfit.accessories.length > 0 && (
            <p className="small" style={{ marginTop: 12 }}><strong>持ち物・小物:</strong> {outfit.accessories.join(' / ')}</p>
          )}
          <div className="chips">
            {outfit.reasons.map((r) => <span key={r} className="chip">{r}</span>)}
          </div>
          {outfit.tips.length > 0 && (
            <ul className="tips">
              {outfit.tips.map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
