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

const noKey = await gemini(new Request('http://local/api/gemini', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: 'Hello', feature: 'smriti_interviewer' }),
}));
assert(noKey.status === 503, `gemini without keys should be 503, got ${noKey.status}`);
const noKeyBody = await noKey.json() as { error?: string };
assert(noKeyBody.error === 'no_provider', 'missing provider error should be no_provider');

const originalFetch = globalThis.fetch;
process.env.PRUNE_API_KEY = 'prune_test_key_12345678';
globalThis.fetch = (async (url: string | URL) => {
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
const proxiedBody = await proxied.json() as { text?: string; via?: string; prune?: { tokensSaved?: number; cacheHit?: boolean } };
assert(proxied.status === 200 && proxiedBody.via === 'prune', 'Prune proxy should return via prune');
assert(proxiedBody.text?.includes('Who cooked'), 'Prune text was not passed through');
assert(proxiedBody.prune?.tokensSaved === 42 && proxiedBody.prune?.cacheHit === true, 'Prune receipt was not kept');
delete process.env.PRUNE_API_KEY;

const embedMiss = await embed(new Request('http://local/api/embed', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: '' }),
}));
assert(embedMiss.status === 400, 'empty embed text should be 400');

const sarvamMiss = await sarvam(new Request('http://local/api/sarvam', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ audioBase64: 'aaaa', mime: 'audio/webm', languageCode: 'od-IN' }),
}));
assert(sarvamMiss.status === 503, 'sarvam without a key should be 503');
process.env.SARVAM_API_KEY = 'test-sarvam';
const sarvamLang = await sarvam(new Request('http://local/api/sarvam', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ audioBase64: 'aaaa', mime: 'audio/webm', languageCode: 'kui' }),
}));
assert(sarvamLang.status === 400, 'Kui must not be sent to Sarvam');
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
assert(shareLocal.status === 503, 'without Netlify Blobs the share function should ask the client to use a pocket QR');
const shareGet = await share(new Request('http://local/api/share?id=bad id'));
assert(shareGet.status === 400, 'share ids are a tight allowlist');

globalThis.fetch = originalFetch;
restoreEnv();
console.log('smriti smoke ok');
