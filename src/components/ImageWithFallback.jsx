import { useEffect, useState } from 'react';

// src が失敗したら fallbackSrcs（配列、順に試す）または fallbackSrc へ、
// すべて失敗したらプレースホルダ表示。従来の fallbackSrc 単体指定もそのまま使える。
export default function ImageWithFallback({ src, fallbackSrc, fallbackSrcs, alt, className, loading = 'lazy', onClick }) {
  const chain = [...new Set([src, ...(fallbackSrcs || []), ...(fallbackSrc ? [fallbackSrc] : [])].filter(Boolean))];
  const chainKey = chain.join('|');
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [chainKey]);

  const current = chain[index];
  if (!current) {
    return (
      <div className={className} role="img" aria-label={alt} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, textAlign: 'center' }}>
        <span className="muted">画像を表示できませんでした</span>
      </div>
    );
  }
  return (
    <img
      src={current}
      alt={alt}
      loading={loading}
      className={className}
      onClick={onClick}
      onError={() => setIndex((i) => i + 1)}
    />
  );
}
