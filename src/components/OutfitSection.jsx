import { getOutfitPhoto, OUTFIT_PHOTOS } from '../constants.js';
import ImageWithFallback from './ImageWithFallback.jsx';

const GENDERS = [
  ['unisex', 'ユニセックス'],
  ['male', 'メンズ'],
  ['female', 'レディース'],
];

export default function OutfitSection({ outfit, gender, setGender }) {
  if (!outfit) return null;
  const photo = getOutfitPhoto(gender, outfit.level);
  const fallback = OUTFIT_PHOTOS.unisex[outfit.level];
  return (
    <section className="card animate-panel" aria-label="服装提案">
      <div className="row-between">
        <div>
          <h2>👕 今日の服装提案</h2>
          <p className="muted">体感温度・直近の降水確率・風速・UV/AQI/花粉を反映（イラストは性別×気温帯で切り替わります）</p>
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
        <ImageWithFallback
          key={photo}
          src={photo}
          fallbackSrc={fallback}
          alt={`${outfit.summary}の服装イメージ（${GENDERS.find(([id]) => id === gender)?.[1]}）`}
          className="outfit-img"
        />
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
