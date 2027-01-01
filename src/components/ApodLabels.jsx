import { useEffect, useRef, useState } from 'react';
import { analyzeApodLabels, readCachedLabels } from '../services/apodLabelService.js';

// 画像内の英語ラベルを日本語解説する一覧。押したときだけOCRを実行し、結果は日付ごとに保存する。
export default function ApodLabels({ imageUrl, date }) {
  const [labels, setLabels] = useState(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  useEffect(() => {
    setLabels(readCachedLabels(date));
    setError('');
    setProgress(null);
    return () => abortRef.current?.abort();
  }, [date, imageUrl]);

  const run = async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRunning(true);
    setError('');
    try {
      const result = await analyzeApodLabels(
        { imageUrl, date },
        { signal: ctrl.signal, onProgress: setProgress },
      );
      if (!ctrl.signal.aborted) setLabels(result);
    } catch (err) {
      if (err?.name !== 'AbortError' && !ctrl.signal.aborted) {
        setError(`画像内の文字を読み取れませんでした。${err?.message || ''} 写真と説明文の日本語訳はそのままご覧いただけます。`);
      }
    } finally {
      if (!ctrl.signal.aborted) {
        setRunning(false);
        setProgress(null);
      }
    }
  };

  const confirmed = (labels || []).filter((l) => l.status !== 'candidate');
  const candidates = (labels || []).filter((l) => l.status === 'candidate');

  return (
    <div className="apod-labels">
      <div className="row-between">
        <h3 style={{ margin: 0 }}>画像内の英語ラベル</h3>
        <button type="button" className="btn" onClick={run} disabled={running || !imageUrl}>
          {running ? '読み取り中…' : labels ? '🔄 再解析' : '🔤 画像内の英語を日本語解説'}
        </button>
      </div>

      {running && progress && (
        <div className="apod-labels-progress" aria-live="polite">
          <p className="muted animate-pulse-soft" style={{ margin: '8px 0 4px' }}>{progress.message}</p>
          <div className="apod-labels-bar">
            <div style={{ width: `${Math.round((progress.ratio || 0) * 100)}%` }} />
          </div>
        </div>
      )}
      {error && <p className="muted">{error}</p>}

      {labels && !running && labels.length === 0 && (
        <p className="muted">画像内から天体名らしい英語ラベルを読み取れませんでした。文字のない写真や、小さすぎる文字の場合は読み取れないことがあります。</p>
      )}

      {confirmed.length > 0 && (
        <ul className="apod-label-list">
          {confirmed.map((label) => (
            <li key={label.english}>
              <span className="apod-label-en">{label.english}</span>
              <span className="apod-label-arrow" aria-hidden="true">→</span>
              <span className="apod-label-ja">
                {label.japanese || '（未訳）'}
                {label.status === 'partial' && <span className="muted">（一部未訳）</span>}
              </span>
            </li>
          ))}
        </ul>
      )}

      {candidates.length > 0 && (
        <div>
          <p className="muted" style={{ margin: '10px 0 4px' }}>読み取り候補（番号だけ読めたもの・誤読の可能性あり）</p>
          <ul className="apod-label-list apod-label-candidates">
            {candidates.map((label) => (
              <li key={label.english}>
                <span className="apod-label-en">{label.english}</span>
                <span className="apod-label-arrow" aria-hidden="true">→</span>
                <span className="apod-label-ja">{label.japanese || '（天体名は特定できませんでした）'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {labels && labels.length > 0 && (
        <p className="muted" style={{ margin: '8px 0 0', fontSize: '0.78rem' }}>
          画像の文字を自動で読み取った一覧です。小さい文字は読み落とし・誤読の可能性があります。
        </p>
      )}
    </div>
  );
}
