// NASA NeoWs プロキシ。APIキーは環境変数 NASA_API_KEY のみで扱い、フロントに露出しない。
import { normalizeNeoFeed } from '../src/utils/dataNormalize.js';
import { toIsoDate, addDays } from '../src/utils/dateUtils.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'method_not_allowed', message: 'GETのみ対応しています' });
  }
  const apiKey = process.env.NASA_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'nasa_api_key_not_configured',
      message: 'NASA_API_KEY未設定のため取得できません。Vercelの環境変数にNASA_API_KEYを設定してください。',
    });
  }
  const start = new Date();
  const startDate = toIsoDate(start);
  const endDate = toIsoDate(addDays(start, 6)); // 今日から6日後まで＝7日分
  const url = new URL('https://api.nasa.gov/neo/rest/v1/feed');
  url.searchParams.set('start_date', startDate);
  url.searchParams.set('end_date', endDate);
  url.searchParams.set('api_key', apiKey);
  try {
    const upstream = await fetch(url.toString());
    if (!upstream.ok) {
      return res.status(502).json({
        error: 'neo_upstream_error',
        message: `NASA NeoWsの取得に失敗しました（HTTP ${upstream.status}）`,
      });
    }
    const json = await upstream.json();
    const items = normalizeNeoFeed(json);
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({
      startDate,
      endDate,
      count: items.length,
      items,
      fetchedAt: new Date().toISOString(),
      source: 'NASA NeoWs (JPL)',
    });
  } catch (err) {
    return res.status(502).json({
      error: 'neo_fetch_failed',
      message: 'NASA NeoWsへの接続に失敗しました',
    });
  }
}
