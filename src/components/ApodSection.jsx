import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchApod } from '../services/nasaService.js';
import { translateApodText } from '../services/translationService.js';
import ImageWithFallback from './ImageWithFallback.jsx';
import ApodLabels from './ApodLabels.jsx';

function embedUrl(url) {
  if (!url) return '';
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtube.com') && u.pathname === '/watch') {
      return `https://www.youtube.com/embed/${u.searchParams.get('v')}`;
    }
    if (u.hostname === 'youtu.be') return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    if (u.hostname.includes('youtube.com') && u.pathname.startsWith('/embed/')) return url;
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean)[0];
      return id ? `https://player.vimeo.com/video/${id}` : '';
    }
  } catch { /* ignore */ }
  return '';
}

export default function ApodSection() {
  const [apod, setApod] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(false);
  const [translation, setTranslation] = useState(null);
  const [translationError, setTranslationError] = useState('');
  const [translating, setTranslating] = useState(false);
  const abortRef = useRef(null);

  const load = useCallback(async (force = false) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError('');
    setTranslation(null);
    setTranslationError('');
    try {
      const { apod: data } = await fetchApod({ signal: ctrl.signal, force });
      if (ctrl.signal.aborted) return;
      setApod(data);
      // 日本語訳を試みる（失敗しても英語原文は表示する）
      setTranslating(true);
      try {
        const ja = await translateApodText(
          { title: data.title, text: data.explanation, date: data.date },
          { signal: ctrl.signal },
        );
        if (!ctrl.signal.aborted) setTranslation(ja);
      } catch (err) {
        if (err?.name !== 'AbortError' && !ctrl.signal.aborted) {
          setTranslationError('日本語訳を取得できませんでした。英語原文を表示しています。');
        }
      } finally {
        if (!ctrl.signal.aborted) setTranslating(false);
      }
    } catch (err) {
      if (err?.name !== 'AbortError') setError(err.message || 'NASA APODの通信に失敗しました');
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(false);
    return () => abortRef.current?.abort();
  }, [load]);

  const videoEmbed = apod?.mediaType === 'video' ? embedUrl(apod.videoUrl) : '';

  return (
    <section className="card animate-panel" aria-label="NASA APOD">
      <div className="row-between">
        <div>
          <p className="eyebrow">Astronomy Picture of the Day</p>
          <h2>🛰️ 今日の天体写真（NASA APOD）</h2>
          <p className="muted">NASA公式データ{apod?.date ? ` ・ 撮影日: ${apod.date}` : ''}</p>
        </div>
        <button type="button" className="btn" onClick={() => load(true)} disabled={loading}>🔄 再取得</button>
      </div>

      {loading && <div className="loading-box animate-pulse-soft">NASA APOD を読み込み中…</div>}
      {error && (
        <div className="notice notice-warn">
          ⚠️ {error}{' '}
          <a href="https://apod.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA公式ページを開く</a>
        </div>
      )}

      {!loading && apod && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 12 }}>
          <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{apod.title}</h3>
          {translation?.titleJa && <p className="muted" style={{ margin: 0 }}>日本語訳タイトル: {translation.titleJa}</p>}

          {apod.mediaType === 'video' ? (
            videoEmbed ? (
              <iframe
                className="video-frame" src={videoEmbed} title={apod.title}
                allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen
              />
            ) : (
              <div className="info-box">
                <p>本日は動画コンテンツです。</p>
                <a href={apod.videoUrl || apod.permalink} target="_blank" rel="noopener noreferrer">
                  NASA APOD で動画を見る →
                </a>
              </div>
            )
          ) : apod.imageUrl ? (
            <ImageWithFallback
              src={apod.imageUrl}
              alt={apod.alt || apod.title}
              className="apod-img"
              onClick={() => setZoom(true)}
            />
          ) : (
            <div className="info-box">
              画像URLを取得できませんでした。
              <a href={apod.permalink} target="_blank" rel="noopener noreferrer"> NASA公式ページを開く</a>
            </div>
          )}
          {apod.mediaType !== 'video' && apod.imageUrl && (
            <p className="muted" style={{ margin: 0 }}>画像をクリックすると拡大表示します。</p>
          )}
          {apod.mediaType !== 'video' && apod.imageUrl && (
            <ApodLabels imageUrl={apod.imageUrl} date={apod.date} />
          )}

          {translating && <p className="muted animate-pulse-soft">日本語訳を取得中…</p>}
          {translation?.textJa && (
            <div>
              <h3>日本語訳{translation.provider ? `（${translation.provider}）` : ''}</h3>
              <p className="apod-text">{translation.textJa}</p>
            </div>
          )}
          {translationError && <p className="muted">{translationError}</p>}

          <div>
            <h3>英語原文（Explanation）</h3>
            <p className="apod-text apod-text-en">{apod.explanation}</p>
          </div>

          <div className="row-between" style={{ borderTop: '1px solid var(--card-border)', paddingTop: 12 }}>
            <span className="muted">{apod.copyright ? `© ${apod.copyright}` : 'NASA Public Domain / 出典確認推奨'}</span>
            <a href={apod.permalink} target="_blank" rel="noopener noreferrer">NASA公式ページへ →</a>
          </div>
        </div>
      )}

      {zoom && apod?.imageUrl && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="APOD画像の拡大表示" onClick={() => setZoom(false)}>
          <button type="button" className="btn modal-close" onClick={() => setZoom(false)} aria-label="拡大表示を閉じる">✕ 閉じる</button>
          <img src={apod.imageUrl} alt={apod.alt || apod.title} className="modal-img" />
        </div>
      )}
    </section>
  );
}
