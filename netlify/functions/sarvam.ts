import { clampStr, env, isRecord, json, readJson, softFallback } from '../lib/http';

const LANGS = new Set(['en-IN', 'od-IN', 'hi-IN', 'kn-IN']);
const B64 = /^[a-z0-9+/=\r\n]+$/i;

function extFor(mime: string): string {
  if (mime.includes('mp4')) return 'm4a';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('mpeg')) return 'mp3';
  if (mime.includes('wav')) return 'wav';
  return 'webm';
}

/** Speech-to-text proxy. The Sarvam key stays in SARVAM_API_KEY and is never returned. */
export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const body = await readJson(req, 4_500_000);
  if (!body.ok) return body.response;
  if (!isRecord(body.value)) return json(400, { error: 'invalid_body' });
  const language = clampStr(body.value.languageCode, 16);
  if (!LANGS.has(language)) return json(400, { error: 'unsupported_language' });
  const mime = clampStr(body.value.mime, 80).toLowerCase();
  const baseMime = mime.split(';')[0];
  if (!/^audio\/(webm|mp4|ogg|mpeg|wav|x-m4a)$/.test(baseMime)) return json(400, { error: 'unsupported_audio' });
  const audioBase64 = typeof body.value.audioBase64 === 'string' ? body.value.audioBase64.replace(/\s/g, '') : '';
  if (!audioBase64 || audioBase64.length > 4_000_000 || !B64.test(audioBase64)) return json(400, { error: 'invalid_audio' });

  let bytes: Uint8Array;
  try {
    const bin = atob(audioBase64);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } catch {
    return json(400, { error: 'invalid_audio' });
  }

  const key = env('SARVAM_API_KEY');
  if (!key) return softFallback('on-device');

  try {
    const fd = new FormData();
    const audio = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    fd.append('file', new Blob([audio], { type: baseMime }), `memory.${extFor(baseMime)}`);
    fd.append('model', 'saarika:v2.5');
    fd.append('language_code', language);
    const res = await fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST',
      headers: { 'api-subscription-key': key },
      body: fd,
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      return softFallback('on-device');
    }
    const data = await res.json() as unknown;
    const transcript = isRecord(data) && typeof data.transcript === 'string' ? data.transcript.slice(0, 8000) : '';
    if (!transcript) return softFallback('on-device');
    return json(200, { transcript, via: 'sarvam' });
  } catch {
    return softFallback('on-device');
  }
}
