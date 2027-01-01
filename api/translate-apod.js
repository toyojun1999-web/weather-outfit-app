// APOD説明文の日本語訳（サーバー側実行）。
// DeepL → LibreTranslate → MyMemory の順に試し、設定済みの上位が失敗した場合も
// 次の provider へフォールバックする。MyMemory はキー不要のため、通常は未設定にならない。

const MYMEMORY_MAX_CHARS = 450;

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

function splitLongSegment(segment, maxChars) {
  const parts = [];
  let rest = segment.trim();
  while (rest.length > maxChars) {
    const window = rest.slice(0, maxChars + 1);
    let cut = Math.max(
      window.lastIndexOf('. '),
      window.lastIndexOf('; '),
      window.lastIndexOf(', '),
      window.lastIndexOf(' '),
    );
    if (cut < Math.floor(maxChars * 0.5)) cut = maxChars;
    else cut += 1;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

// MyMemory の1回あたり上限に収まるよう、段落・文単位で分割する。
export function splitTextForMyMemory(text, maxChars = MYMEMORY_MAX_CHARS) {
  const normalized = String(text || '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const sentences = [];
  for (const paragraph of normalized.split(/\n{2,}/)) {
    const compact = paragraph.replace(/\s+/g, ' ').trim();
    if (!compact) continue;
    const matched = compact.match(/[^.!?]+(?:[.!?]+["')\]]*)?/g) || [compact];
    for (const sentence of matched) {
      const trimmed = sentence.trim();
      if (trimmed) sentences.push(...splitLongSegment(trimmed, maxChars));
    }
  }

  const chunks = [];
  let current = '';
  for (const sentence of sentences) {
    if (!current) {
      current = sentence;
    } else if (`${current} ${sentence}`.length <= maxChars) {
      current = `${current} ${sentence}`;
    } else {
      chunks.push(current);
      current = sentence;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function assertMyMemoryResponse(json) {
  const status = Number(json?.responseStatus);
  const translated = String(json?.responseData?.translatedText || '').trim();
  const warningPattern = /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID (?:EMAIL|SOURCE|TARGET|LANGUAGE)|NO QUERY SPECIFIED|YOU USED ALL AVAILABLE FREE TRANSLATIONS/i;
  if (
    !Number.isFinite(status)
    || status !== 200
    || json?.quotaFinished
    || !translated
    || warningPattern.test(translated)
  ) {
    throw new Error('MyMemory translation failed');
  }
  return translated;
}

export async function translateWithMyMemory(texts, fetchImpl = fetch) {
  const contactEmail = String(process.env.MYMEMORY_CONTACT_EMAIL || '').trim();
  const results = [];

  for (const text of texts) {
    const chunks = splitTextForMyMemory(text);
    if (chunks.length === 0) {
      results.push('');
      continue;
    }
    const translatedChunks = [];
    for (const chunk of chunks) {
      const params = new URLSearchParams({ q: chunk, langpair: 'en|ja' });
      if (contactEmail) params.set('de', contactEmail);
      const res = await fetchImpl(`https://api.mymemory.translated.net/get?${params.toString()}`);
      if (!res.ok) throw new Error(`MyMemory HTTP ${res.status}`);
      const json = await res.json();
      translatedChunks.push(assertMyMemoryResponse(json));
    }
    results.push(translatedChunks.join(''));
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

  const providers = [];
  if (process.env.DEEPL_API_KEY) providers.push(['DeepL', translateWithDeepL]);
  if (process.env.LIBRETRANSLATE_URL) providers.push(['LibreTranslate', translateWithLibre]);
  providers.push(['MyMemory', translateWithMyMemory]);

  for (const [provider, translate] of providers) {
    try {
      const [titleJa, textJa] = await translate([title, text]);
      if (!String(textJa || '').trim()) throw new Error(`${provider} returned empty translation`);
      res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
      return res.status(200).json({
        titleJa: titleJa || '',
        textJa: textJa || '',
        provider,
      });
    } catch {
      // 次の provider を試す。キーや連絡用メールなどの設定値はログへ出さない。
    }
  }

  return res.status(502).json({
    error: 'translation_failed',
    message: '翻訳に失敗しました。英語原文をご覧ください。',
  });
}
