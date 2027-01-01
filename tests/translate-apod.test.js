import test from 'node:test';
import assert from 'node:assert/strict';
import handler, { splitTextForMyMemory, translateWithMyMemory } from '../api/translate-apod.js';

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return { ok, status, json: async () => body };
}

function mockRes() {
  return {
    statusCode: null,
    body: null,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

async function withEnv(values, fn) {
  const keys = ['DEEPL_API_KEY', 'DEEPL_API_URL', 'LIBRETRANSLATE_URL', 'LIBRETRANSLATE_API_KEY', 'MYMEMORY_CONTACT_EMAIL'];
  const saved = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
  Object.assign(process.env, values);
  try {
    return await fn();
  } finally {
    for (const key of keys) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}

test('MyMemory text is split by sentences into chunks of at most 450 chars', () => {
  const sentence = 'The galaxy contains stars, gas, and dust. ';
  const chunks = splitTextForMyMemory(sentence.repeat(40));
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.length <= 450));
  assert.equal(chunks.join(' ').replace(/\s+/g, ' '), sentence.repeat(40).trim());
});

test('MyMemory translation sends title and chunks sequentially and joins them', async () => {
  const seen = [];
  const fetchImpl = async (url) => {
    const parsed = new URL(url);
    seen.push(parsed.searchParams.get('q'));
    assert.equal(parsed.searchParams.get('langpair'), 'en|ja');
    assert.equal(parsed.searchParams.has('de'), false);
    return jsonResponse({
      responseStatus: 200,
      quotaFinished: false,
      responseData: { translatedText: `訳:${parsed.searchParams.get('q')}` },
    });
  };

  await withEnv({}, async () => {
    const [titleJa, textJa] = await translateWithMyMemory(
      ['A Galaxy', 'First sentence. Second sentence.'],
      fetchImpl,
    );
    assert.equal(titleJa, '訳:A Galaxy');
    assert.equal(textJa, '訳:First sentence. Second sentence.');
  });
  assert.deepEqual(seen, ['A Galaxy', 'First sentence. Second sentence.']);
});

test('MyMemory HTTP 200 quota warning is treated as failure', async () => {
  const fetchImpl = async () => jsonResponse({
    responseStatus: 200,
    quotaFinished: true,
    responseData: {
      translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY.',
    },
  });
  await withEnv({}, async () => {
    await assert.rejects(() => translateWithMyMemory(['Hello.'], fetchImpl));
  });
});

test('handler falls back to MyMemory when DeepL fails', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const href = String(url);
    if (href.includes('api-free.deepl.com')) return jsonResponse({}, { ok: false, status: 500 });
    const parsed = new URL(href);
    return jsonResponse({
      responseStatus: '200',
      quotaFinished: false,
      responseData: { translatedText: `訳:${parsed.searchParams.get('q')}` },
    });
  };
  try {
    await withEnv({ DEEPL_API_KEY: 'test-key' }, async () => {
      const res = mockRes();
      await handler({ method: 'POST', body: { title: 'Title', text: 'Explanation.' } }, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.provider, 'MyMemory');
      assert.equal(res.body.titleJa, '訳:Title');
      assert.equal(res.body.textJa, '訳:Explanation.');
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('handler uses MyMemory without any translation key', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const parsed = new URL(String(url));
    return jsonResponse({
      responseStatus: 200,
      quotaFinished: false,
      responseData: { translatedText: `訳:${parsed.searchParams.get('q')}` },
    });
  };
  try {
    await withEnv({}, async () => {
      const res = mockRes();
      await handler({ method: 'POST', body: { title: 'Title', text: 'Explanation.' } }, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.provider, 'MyMemory');
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
