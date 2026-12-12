import { mergeKeepsExisting, parseSafe, roundTrip, sealedStrips } from './smoke-checks';
import gemini from '../netlify/functions/gemini';
import embed from '../netlify/functions/embed';
import sarvam from '../netlify/functions/sarvam';
import share from '../netlify/functions/share';
import { sanitizeShare } from '../netlify/lib/shareGuard';
import { pruneBase } from '../netlify/lib/upstream';

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const saved = {
  PRUNE_API_KEY: process.env.PRUNE_API_KEY,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  SARVAM_API_KEY: process.env.SARVAM_API_KEY,
  PRUNE_BASE_URL: process.env.PRUNE_BASE_URL,
  NETLIFY: process.env.NETLIFY,
};
function clearEnv() {
  delete process.env.PRUNE_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.SARVAM_API_KEY;
  delete process.env.PRUNE_BASE_URL;
  delete process.env.NETLIFY;
  delete process.env.NETLIFY_BLOBS_CONTEXT;
  delete process.env.SITE_ID;
}
function restoreEnv() {
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
}

clearEnv();
parseSafe();
assert(mergeKeepsExisting(), 'merge kept an existing memory id');
const pocket = await roundTrip();
assert(pocket.title === "Dadi's monsoon Pakhala", 'snapshot round-trip lost the title');
assert(pocket.transcript.includes('ପଖାଳ'), 'snapshot round-trip lost Odia text');
assert(sealedStrips() === '', 'a future capsule must not travel inside a pocket QR');

const sealed = sanitizeShare({
  id: 'capsule2099',
  title: 'For later',
  consent: true,
  language: 'en',
  generation: 'parents',
  transcript: 'secret letter',
  photo: 'data:image/jpeg;base64,aaaa',
  capsuleUnlock: '2099-01-01',
});
assert(sealed && sealed.transcript === '' && !sealed.photo, 'blobs must store a sealed capsule without its words or photo');
assert(sanitizeShare({ id: 'bad', title: 'x', consent: false, language: 'en', generation: 'parents' }) === null, 'consent is required to publish');

process.env.PRUNE_BASE_URL = 'http://evil.example/v1';
assert(pruneBase() === 'https://api.withprune.com/v1', 'PRUNE_BASE_URL must stay on https withprune');
process.env.PRUNE_BASE_URL = 'https://api.withprune.com/v1';
assert(pruneBase() === 'https://api.withprune.com/v1', 'the default Prune base URL should be accepted');
delete process.env.PRUNE_BASE_URL;

const originalFetch = globalThis.fetch;
let upstreamCalls = 0;
globalThis.fetch = (async () => {
  upstreamCalls += 1;
  return new Response('should-not-be-called', { status: 500 });
}) as typeof fetch;

const badJson = await gemini(new Request('http://local/api/gemini', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: '{',
}));
assert(badJson.status === 400, 'malformed JSON stays 400');

const noKey = await gemini(new Request('http://local/api/gemini', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: 'Hello', feature: 'smriti_interviewer' }),
}));
const noKeyRaw = await noKey.text();
const noKeyBody = JSON.parse(noKeyRaw) as { fallback?: boolean; mode?: string; error?: string };
assert(noKey.status === 200, `gemini without keys should be 200, got ${noKey.status}`);
assert(noKeyBody.fallback === true && noKeyBody.mode === 'on-device', 'missing provider should be an on-device fallback');
assert(!noKeyRaw.includes('no_provider'), 'missing provider must not look like a proxy failure');
assert(upstreamCalls === 0, 'missing keys must not call upstream');

const embedQuiet = await embed(new Request('http://local/api/embed', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'pakhala' }),
}));
const embedQuietBody = await embedQuiet.json() as { fallback?: boolean; mode?: string };
assert(embedQuiet.status === 200 && embedQuietBody.fallback === true && embedQuietBody.mode === 'on-device', 'embed without keys should fall back on-device');
assert(upstreamCalls === 0, 'embed without keys must not call upstream');

const embedMiss = await embed(new Request('http://local/api/embed', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: '' }),
}));
assert(embedMiss.status === 400, 'empty embed text should be 400');

const sarvamBad = await sarvam(new Request('http://local/api/sarvam', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ audioBase64: '!!!', mime: 'audio/webm', languageCode: 'od-IN' }),
}));
assert(sarvamBad.status === 400, 'malformed audio stays 400 even when Sarvam is unconfigured');
const sarvamMiss = await sarvam(new Request('http://local/api/sarvam', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ audioBase64: 'aaaa', mime: 'audio/webm', languageCode: 'od-IN' }),
}));
const sarvamMissBody = await sarvamMiss.json() as { fallback?: boolean; mode?: string };
assert(sarvamMiss.status === 200 && sarvamMissBody.fallback === true && sarvamMissBody.mode === 'on-device', 'sarvam without a key should fall back on-device');
assert(upstreamCalls === 0, 'sarvam without a key must not call upstream');

process.env.PRUNE_API_KEY = 'prune_test_key_12345678';
globalThis.fetch = (async (url: string | URL) => {
  upstreamCalls += 1;
  assert(String(url).startsWith('https://api.withprune.com/v1/chat/completions'), `unexpected upstream ${url}`);
  return new Response(JSON.stringify({
    choices: [{ message: { content: '["Who cooked it?"]' } }],
    prune_metadata: { cache_hit: true, tokens_saved: 42, cost_saved: 0.002, optimizations_applied: ['exact_cache'] },
    usage: { prompt_tokens: 10, completion_tokens: 4 },
  }), { status: 200, headers: { 'content-type': 'application/json', 'x-prune-cache-hit': 'true' } });
}) as typeof fetch;
const proxied = await gemini(new Request('http://local/api/gemini', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ prompt: 'Ask a gentle question', model: 'not-a-model', feature: 'drop-table' }),
}));
const proxiedBody = await proxied.json() as { text?: string; via?: string; fallback?: boolean; prune?: { tokensSaved?: number; cacheHit?: boolean } };
assert(proxied.status === 200 && proxiedBody.via === 'prune' && proxiedBody.fallback !== true, 'Prune proxy should return via prune');
assert(proxiedBody.text?.includes('Who cooked'), 'Prune text was not passed through');
assert(proxiedBody.prune?.tokensSaved === 42 && proxiedBody.prune?.cacheHit === true, 'Prune receipt was not kept');

globalThis.fetch = (async (url: string | URL) => {
  const href = String(url);
  if (href.includes('/embeddings')) {
    return new Response(JSON.stringify({
      data: [{ embedding: [0.1, 0.2, 0.3] }],
      prune_metadata: { cache_hit: false, tokens_saved: 7, cost_saved: 0.001, optimizations_applied: [] },
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  return new Response(JSON.stringify({ error: 'unauthorized', key: 'prune_test_key_12345678' }), { status: 401 });
}) as typeof fetch;
const embedded = await embed(new Request('http://local/api/embed', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'monsoon pakhala' }),
}));
const embeddedRaw = await embedded.text();
const embeddedBody = JSON.parse(embeddedRaw) as { via?: string; values?: number[]; fallback?: boolean };
assert(embedded.status === 200 && embeddedBody.via === 'prune' && embeddedBody.values?.length === 3, 'Prune embeddings should pass through when the key is accepted');
assert(!embeddedRaw.includes('prune_test_key'), 'embedding response must not echo the key');

delete process.env.PRUNE_API_KEY;
process.env.PRUNE_API_KEY = 'prune_rejected_key_abcdef';
globalThis.fetch = (async () => new Response(JSON.stringify({
  error: 'invalid api key prune_rejected_key_abcdef',
}), { status: 401, headers: { 'content-type': 'application/json' } })) as typeof fetch;
const rejected = await gemini(new Request('http://local/api/gemini', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: 'Hello', feature: 'smriti_interviewer' }),
}));
const rejectedRaw = await rejected.text();
const rejectedBody = JSON.parse(rejectedRaw) as { fallback?: boolean; mode?: string };
assert(rejected.status === 200 && rejectedBody.fallback === true && rejectedBody.mode === 'on-device', 'a rejected Prune key should fall back on-device');
assert(!rejectedRaw.includes('prune_rejected_key_abcdef'), 'a rejected key must not be returned');
delete process.env.PRUNE_API_KEY;

process.env.PRUNE_API_KEY = 'prune_rejected_key_zzzzzz';
process.env.GEMINI_API_KEY = 'gemini-live-key-should-stay-server-side';
globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
  const href = String(url);
  const headers = new Headers(init?.headers);
  if (href.startsWith('https://api.withprune.com/')) {
    assert(headers.get('authorization') === 'Bearer prune_rejected_key_zzzzzz', 'Prune should be tried first');
    return new Response(JSON.stringify({ error: 'forbidden', token: 'prune_rejected_key_zzzzzz' }), { status: 403 });
  }
  assert(href.startsWith('https://generativelanguage.googleapis.com/'), `gemini fallback hit ${href}`);
  assert(!href.includes('gemini-live-key'), 'the Gemini key must stay in a header');
  assert(headers.get('x-goog-api-key') === 'gemini-live-key-should-stay-server-side', 'Gemini header key should be sent');
  return new Response(JSON.stringify({
    candidates: [{ content: { parts: [{ text: 'Gemini still answers' }] } }],
  }), { status: 200, headers: { 'content-type': 'application/json' } });
}) as typeof fetch;
const rescued = await gemini(new Request('http://local/api/gemini', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: 'Ask about the rain', feature: 'smriti_ask' }),
}));
const rescuedRaw = await rescued.text();
const rescuedBody = JSON.parse(rescuedRaw) as { text?: string; via?: string; fallback?: boolean };
assert(rescued.status === 200 && rescuedBody.via === 'gemini' && rescuedBody.text === 'Gemini still answers', 'a valid Gemini key should answer after Prune rejects the call');
assert(rescuedBody.fallback !== true, 'a successful Gemini answer is not a fallback');
assert(!rescuedRaw.includes('prune_rejected_key_zzzzzz') && !rescuedRaw.includes('gemini-live-key'), 'neither key may appear in the response');
delete process.env.PRUNE_API_KEY;
delete process.env.GEMINI_API_KEY;

process.env.SARVAM_API_KEY = 'sarvam-secret-key';
let sarvamCalls = 0;
globalThis.fetch = (async () => {
  sarvamCalls += 1;
  return new Response('no', { status: 500 });
}) as typeof fetch;
const sarvamLang = await sarvam(new Request('http://local/api/sarvam', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ audioBase64: 'aaaa', mime: 'audio/webm', languageCode: 'kui' }),
}));
assert(sarvamLang.status === 400, 'Kui must not be sent to Sarvam');
assert(sarvamCalls === 0, 'an unsupported language must not reach Sarvam');
globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
  assert(String(url) === 'https://api.sarvam.ai/speech-to-text', `unexpected sarvam url ${url}`);
  const headers = new Headers(init?.headers);
  assert(headers.get('api-subscription-key') === 'sarvam-secret-key', 'Sarvam key should be sent as a header');
  return new Response(JSON.stringify({ error: 'forbidden', apiKey: 'sarvam-secret-key' }), { status: 403 });
}) as typeof fetch;
const sarvamDenied = await sarvam(new Request('http://local/api/sarvam', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ audioBase64: 'aaaa', mime: 'audio/webm', languageCode: 'od-IN' }),
}));
const sarvamDeniedRaw = await sarvamDenied.text();
const sarvamDeniedBody = JSON.parse(sarvamDeniedRaw) as { fallback?: boolean; mode?: string };
assert(sarvamDenied.status === 200 && sarvamDeniedBody.fallback === true && sarvamDeniedBody.mode === 'on-device', 'a rejected Sarvam key should fall back on-device');
assert(!sarvamDeniedRaw.includes('sarvam-secret-key'), 'the Sarvam key must not be returned');
globalThis.fetch = (async () => new Response(JSON.stringify({ transcript: 'ପଖାଳ' }), { status: 200, headers: { 'content-type': 'application/json' } })) as typeof fetch;
const sarvamOk = await sarvam(new Request('http://local/api/sarvam', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ audioBase64: 'aaaa', mime: 'audio/webm', languageCode: 'od-IN' }),
}));
const sarvamOkBody = await sarvamOk.json() as { transcript?: string; via?: string; fallback?: boolean };
assert(sarvamOk.status === 200 && sarvamOkBody.via === 'sarvam' && sarvamOkBody.transcript === 'ପଖାଳ' && sarvamOkBody.fallback !== true, 'a valid Sarvam key should return the transcript');
delete process.env.SARVAM_API_KEY;

const shareBad = await share(new Request('http://local/api/share', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: 'nope', consent: true }),
}));
assert(shareBad.status === 400, 'a malformed share should be rejected before storage');
const shareLocal = await share(new Request('http://local/api/share', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ id: 'memory1234', title: 'Pakhala', consent: true, language: 'or', generation: 'grandparents', transcript: 'ପଖାଳ', speaker: 'Dadi' }),
}));
assert(shareLocal.status === 200, 'without Netlify Blobs the share function should still answer 200');
const shareLocalBody = await shareLocal.json() as { fallback?: boolean; mode?: string };
assert(shareLocalBody.fallback === true && shareLocalBody.mode === 'pocket', 'without Netlify Blobs the share function should offer a pocket QR');
const shareGet = await share(new Request('http://local/api/share?id=bad id'));
assert(shareGet.status === 400, 'share ids are a tight allowlist');

globalThis.fetch = originalFetch;
restoreEnv();
console.log('smriti smoke ok');
