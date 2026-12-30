// APOD説明文の日本語訳（サーバー側実行）。
// DEEPL_API_KEY があればDeepL、無ければ LIBRETRANSLATE_URL があればLibreTranslate、
// どちらも無ければ「翻訳未設定」を返し、画面は英語原文のみ表示する。

async function translateWithDeepL(texts) {
  const apiUrl = process.env.DEEPL_API_URL || 'https://api-free.deepl.com/v2/translate';
  const body = new URLSearchParams();
  texts.forEach((t) => body.append('text', t));
  body.append('source_lang', 'EN');
  body.append('target_lang', 'JA');
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      Authorization: `DeepL-Auth-Key ${process.env.DEEPL_API_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });
  if (!res.ok) throw new Error(`DeepL HTTP ${res.status}`);
  const json = await res.json();
  return (json.translations || []).map((t) => t.text || '');
}

async function translateWithLibre(texts) {
  const url = process.env.LIBRETRANSLATE_URL;
  const results = [];
  for (const text of texts) {
    const payload = { q: text, source: 'en', target: 'ja', format: 'text' };
    if (process.env.LIBRETRANSLATE_API_KEY) payload.api_key = process.env.LIBRETRANSLATE_API_KEY;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`LibreTranslate HTTP ${res.status}`);
    const json = await res.json();
    results.push(json.translatedText || '');
  }
  return results;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'method_not_allowed', message: 'POSTのみ対応しています' });
  }
  const title = String(req.body?.title || '').slice(0, 500);
  const text = String(req.body?.text || '').slice(0, 8000);
  if (!text) {
    return res.status(400).json({ error: 'empty_text', message: '翻訳対象のテキストがありません' });
  }
  const hasDeepL = Boolean(process.env.DEEPL_API_KEY);
  const hasLibre = Boolean(process.env.LIBRETRANSLATE_URL);
  if (!hasDeepL && !hasLibre) {
    return res.status(503).json({
      error: 'translation_not_configured',
      message: '翻訳未設定のため日本語訳を表示できません。Vercelの環境変数にDEEPL_API_KEY等を設定してください。',
    });
  }
  try {
    const [titleJa, textJa] = hasDeepL
      ? await translateWithDeepL([title, text])
      : await translateWithLibre([title, text]);
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).json({
      titleJa: titleJa || '',
      textJa: textJa || '',
      provider: hasDeepL ? 'DeepL' : 'LibreTranslate',
    });
  } catch (err) {
    return res.status(502).json({
      error: 'translation_failed',
      message: '翻訳に失敗しました。英語原文をご覧ください。',
    });
  }
}
