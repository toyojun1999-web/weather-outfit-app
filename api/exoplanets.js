// NASA Exoplanet Archive TAP プロキシ（確認済み惑星 pscomppars のみ）。
import { buildExoplanetQuery, normalizeExoplanetRows } from '../src/utils/dataNormalize.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'method_not_allowed', message: 'GETのみ対応しています' });
  }
  const q = req.query?.q || '';
  const sort = req.query?.sort || 'distance';
  const page = req.query?.page || 1;
  const pageSize = req.query?.pageSize || 20;
  const built = buildExoplanetQuery({ q, sort, page, pageSize });

  const url = new URL('https://exoplanetarchive.ipac.caltech.edu/TAP/sync');
  url.searchParams.set('query', built.query);
  url.searchParams.set('format', 'json');
  url.searchParams.set('MAXREC', String(built.fetchLimit));
  try {
    const upstream = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => '');
      return res.status(502).json({
        error: 'exoplanet_upstream_error',
        message: `Exoplanet Archiveの取得に失敗しました（HTTP ${upstream.status}）`,
        detail: detail.slice(0, 300),
      });
    }
    const rows = await upstream.json();
    const pageRows = Array.isArray(rows) ? rows.slice(built.offset, built.offset + built.pageSize) : [];
    const items = normalizeExoplanetRows(pageRows);
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).json({
      items,
      page: built.page,
      pageSize: built.pageSize,
      sort: built.sort,
      q: String(q).slice(0, 80),
      hasNext: Array.isArray(rows) && rows.length > built.offset + built.pageSize,
      fetchedAt: new Date().toISOString(),
      source: 'NASA Exoplanet Archive (pscomppars, confirmed planets)',
    });
  } catch (err) {
    return res.status(502).json({
      error: 'exoplanet_fetch_failed',
      message: 'Exoplanet Archiveへの接続に失敗しました',
    });
  }
}
