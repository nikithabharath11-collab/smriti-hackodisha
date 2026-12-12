import type { MemoryLang, Settings } from './types';
import { SARVAM_LANG } from './i18n';
import { noteAiRoute, receiptFromBody, type PruneReceipt } from './pruneStats';
import { PRUNE_PUBLIC_BASE } from './settings';

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models';
const INACTIVE: PruneReceipt = { active: false, cacheHit: false, tokensSaved: 0, costSaved: 0, optimizations: [], promptTokens: 0, completionTokens: 0 };

export function canTryText(s: Settings): boolean {
  if (s.provider === 'proxy') return true;
  if (s.provider === 'prune') return Boolean(s.pruneKey.trim());
  return Boolean(s.geminiKey.trim());
}

export function canTrySarvam(s: Settings): boolean {
  if (s.provider === 'direct') return Boolean(s.sarvamKey.trim());
  return true;
}

export interface TextResult { text: string; via: 'prune' | 'gemini'; receipt: PruneReceipt }

export interface OnDeviceFallback { fallback: true; mode: 'on-device' }

export function isOnDeviceFallback(v: unknown): v is OnDeviceFallback {
  return !!v && typeof v === 'object' && (v as { fallback?: unknown }).fallback === true;
}

function onDevice(): OnDeviceFallback {
  noteAiRoute('builtin');
  return { fallback: true, mode: 'on-device' };
}

function messageText(data: Record<string, unknown>): string {
  const choices = Array.isArray(data.choices) ? data.choices : [];
  const first = choices[0] as { message?: { content?: unknown } } | undefined;
  const content = first?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((p) => (p && typeof p === 'object' && typeof (p as { text?: string }).text === 'string' ? (p as { text: string }).text : '')).join('');
  }
  return '';
}

function readEmbedding(data: Record<string, unknown>): number[] {
  const rows = Array.isArray(data.data) ? data.data : [];
  const first = rows[0] as { embedding?: unknown } | undefined;
  const direct = Array.isArray(first?.embedding) ? first.embedding : [];
  const nested = data.embedding && typeof data.embedding === 'object' ? (data.embedding as { values?: unknown }).values : undefined;
  const values = direct.length ? direct : Array.isArray(nested) ? nested : [];
  return values.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)).slice(0, 2048);
}

async function readBody(res: Response): Promise<Record<string, unknown>> {
  const raw = await res.text();
  if (!raw.trim().startsWith('{')) throw new Error('Server proxy unreachable');
  const data = JSON.parse(raw) as unknown;
  if (!data || typeof data !== 'object') throw new Error('Server proxy unreachable');
  return data as Record<string, unknown>;
}

async function geminiDirect(model: string, key: string, prompt: string): Promise<string> {
  const res = await fetch(`${GEMINI}/${encodeURIComponent(model || 'gemini-2.5-flash')}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7 } }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}`);
  const data = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return (data?.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
}

async function geminiEmbed(text: string, key: string): Promise<number[]> {
  const res = await fetch(`${GEMINI}/gemini-embedding-001:embedContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ content: { parts: [{ text }] }, outputDimensionality: 768 }),
  });
  if (!res.ok) throw new Error(`Gemini embeddings ${res.status}`);
  const data = await res.json() as Record<string, unknown>;
  const values = readEmbedding(data);
  if (!values.length) throw new Error('Empty embedding');
  return values;
}

async function pruneDirect(key: string, path: string, body: unknown, feature: string): Promise<Record<string, unknown>> {
  const res = await fetch(`${PRUNE_PUBLIC_BASE}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${key}`,
      'x-prune-key': key,
      'x-prune-feature-id': feature,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Prune ${res.status}`);
  return readBody(res);
}

async function proxyText(prompt: string, model: string, feature: string, pruneKey?: string): Promise<TextResult | OnDeviceFallback> {
  try {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (pruneKey) headers['x-smriti-prune-key'] = pruneKey;
    const res = await fetch('/api/gemini', { method: 'POST', headers, body: JSON.stringify({ prompt, model, feature }) });
    const data = await readBody(res);
    if (isOnDeviceFallback(data) || !res.ok) return onDevice();
    const text = typeof data.text === 'string' ? data.text : '';
    if (!text) return onDevice();
    const via = data.via === 'gemini' ? 'gemini' : 'prune';
    const receipt = receiptFromBody(data);
    if (via === 'prune') receipt.active = true;
    noteAiRoute(via, receipt);
    return { text, via, receipt };
  } catch {
    return onDevice();
  }
}

export async function generateText(s: Settings, prompt: string, feature: string): Promise<TextResult | OnDeviceFallback> {
  const model = s.geminiModel || 'gemini-2.5-flash';
  if (s.provider === 'direct') {
    if (!s.geminiKey.trim()) return onDevice();
    try {
      const text = await geminiDirect(model, s.geminiKey.trim(), prompt);
      if (!text) return onDevice();
      noteAiRoute('gemini', INACTIVE);
      return { text, via: 'gemini', receipt: INACTIVE };
    } catch {
      return onDevice();
    }
  }
  if (s.provider === 'prune') {
    const key = s.pruneKey.trim();
    if (!key) return onDevice();
    try {
      const data = await pruneDirect(key, '/chat/completions', {
        model, temperature: 0.7, messages: [{ role: 'user', content: prompt }],
      }, feature);
      const text = messageText(data);
      if (text) {
        const receipt = receiptFromBody(data);
        receipt.active = true;
        noteAiRoute('prune', receipt);
        return { text, via: 'prune', receipt };
      }
    } catch { /* one relay through the server proxy */ }
    return proxyText(prompt, model, feature, key);
  }
  return proxyText(prompt, model, feature);
}

async function proxyEmbed(text: string, pruneKey?: string): Promise<{ values: number[]; via: 'prune' | 'gemini' } | OnDeviceFallback> {
  try {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (pruneKey) headers['x-smriti-prune-key'] = pruneKey;
    const res = await fetch('/api/embed', { method: 'POST', headers, body: JSON.stringify({ text }) });
    const data = await readBody(res);
    if (isOnDeviceFallback(data) || !res.ok) return onDevice();
    const values = Array.isArray(data.values) ? data.values.filter((n): n is number => typeof n === 'number') : [];
    if (!values.length) return onDevice();
    const via = data.via === 'gemini' ? 'gemini' : 'prune';
    const receipt = receiptFromBody(data);
    if (via === 'prune') receipt.active = true;
    noteAiRoute(via, receipt);
    return { values, via };
  } catch {
    return onDevice();
  }
}

export async function embed(text: string, s: Settings): Promise<{ values: number[]; via: 'prune' | 'gemini' } | OnDeviceFallback> {
  const sliced = text.slice(0, 6000);
  if (s.provider === 'direct') {
    if (!s.geminiKey.trim()) return onDevice();
    try {
      const values = await geminiEmbed(sliced, s.geminiKey.trim());
      noteAiRoute('gemini', INACTIVE);
      return { values, via: 'gemini' };
    } catch {
      return onDevice();
    }
  }
  if (s.provider === 'prune') {
    const key = s.pruneKey.trim();
    if (!key) return onDevice();
    try {
      const data = await pruneDirect(key, '/embeddings', { model: 'gemini-embedding-001', input: sliced, dimensions: 768 }, 'smriti_embed');
      const values = readEmbedding(data);
      if (values.length) {
        const receipt = receiptFromBody(data);
        receipt.active = true;
        noteAiRoute('prune', receipt);
        return { values, via: 'prune' };
      }
    } catch { /* one relay through the server proxy */ }
    return proxyEmbed(sliced, key);
  }
  return proxyEmbed(sliced);
}

function audioExt(mime: string) {
  if (mime.includes('mp4')) return 'm4a';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('mpeg')) return 'mp3';
  return 'webm';
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const s = String(reader.result || '');
      const i = s.indexOf(',');
      resolve(i >= 0 ? s.slice(i + 1) : s);
    };
    reader.onerror = () => reject(new Error('Could not read audio'));
    reader.readAsDataURL(blob);
  });
}

async function sarvamDirect(blob: Blob, languageCode: string, key: string): Promise<string> {
  if (!key) throw new Error('No Sarvam key');
  const fd = new FormData();
  fd.append('file', blob, `memory.${audioExt(blob.type)}`);
  fd.append('model', 'saarika:v2.5');
  fd.append('language_code', languageCode);
  const res = await fetch('https://api.sarvam.ai/speech-to-text', { method: 'POST', headers: { 'api-subscription-key': key }, body: fd });
  if (!res.ok) throw new Error(`Sarvam ${res.status}`);
  const data = await res.json() as { transcript?: string };
  return data.transcript ?? '';
}

async function sarvamProxy(blob: Blob, languageCode: string): Promise<{ transcript: string } | OnDeviceFallback> {
  try {
    const res = await fetch('/api/sarvam', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ audioBase64: await blobToBase64(blob), mime: blob.type || 'audio/webm', languageCode }),
    });
    const data = await readBody(res);
    if (isOnDeviceFallback(data) || !res.ok) return onDevice();
    const transcript = typeof data.transcript === 'string' ? data.transcript : '';
    if (!transcript) return onDevice();
    return { transcript };
  } catch {
    return onDevice();
  }
}

export async function sarvamTranscribe(blob: Blob, lang: MemoryLang, s: Settings): Promise<{ transcript: string } | OnDeviceFallback> {
  const code = SARVAM_LANG[lang];
  if (!code || code === 'unknown') return onDevice();
  if (s.provider === 'direct') {
    if (!s.sarvamKey.trim()) return onDevice();
    try {
      const transcript = await sarvamDirect(blob, code, s.sarvamKey.trim());
      return transcript ? { transcript } : onDevice();
    } catch {
      return onDevice();
    }
  }
  if (s.provider === 'prune' && s.sarvamKey.trim()) {
    try {
      const transcript = await sarvamDirect(blob, code, s.sarvamKey.trim());
      if (transcript) return { transcript };
    } catch { /* try the server key */ }
  }
  const proxied = await sarvamProxy(blob, code);
  if (!isOnDeviceFallback(proxied)) return proxied;
  if (s.sarvamKey.trim()) {
    try {
      const transcript = await sarvamDirect(blob, code, s.sarvamKey.trim());
      if (transcript) return { transcript };
    } catch { /* on-device captions */ }
  }
  return proxied;
}
