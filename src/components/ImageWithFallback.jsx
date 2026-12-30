import { useEffect, useState } from 'react';

// src が失敗したら fallbackSrc へ、それも失敗したらプレースホルダ表示。
export default function ImageWithFallback({ src, fallbackSrc, alt, className, loading = 'lazy', onClick }) {
  const [current, setCurrent] = useState(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrent(src);
    setFailed(false);
  }, [src]);

  if (failed || !current) {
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
      onError={() => {
        if (fallbackSrc && current !== fallbackSrc) setCurrent(fallbackSrc);
        else setFailed(true);
      }}
    />
  );
}
