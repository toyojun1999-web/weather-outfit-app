// APOD画像の取得プロキシ（ブラウザOCR用）。
// 画像ドメインのCORS事情に左右されずcanvasへ描けるよう、NASAドメインの画像だけを中継する。
// SSRF防止のため許可ホストを nasa.gov 配下に限定し、サイズ上限も設ける。

const MAX_BYTES = 15 * 1024 * 1024;

export function isAllowedApodImageUrl(raw) {
  try {
    const u = new URL(String(raw || ''));
    if (u.protocol !== 'https:') return false;
    return u.hostname === 'nasa.gov' || u.hostname.endsWith('.nasa.gov');
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'method_not_allowed', message: 'GETのみ対応しています' });
  }
  const url = req.query?.url || '';
  if (!isAllowedApodImageUrl(url)) {
    return res.status(400).json({
      error: 'url_not_allowed',
      message: 'NASAドメインの画像URLのみ取得できます。',
    });
  }
  try {
    const upstream = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!upstream.ok) throw new Error(`upstream HTTP ${upstream.status}`);
    const contentType = upstream.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) throw new Error('not an image');
    const declared = Number(upstream.headers.get('content-length') || 0);
    if (declared > MAX_BYTES) throw new Error('image too large');
    const buffer = Buffer.from(await upstream.arrayBuffer());
    if (buffer.byteLength > MAX_BYTES) throw new Error('image too large');
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.statusCode = 200;
    return res.end(buffer);
  } catch {
    return res.status(502).json({
      error: 'image_fetch_failed',
      message: '画像を取得できませんでした。',
    });
  }
}
