import { clampStr, env, finite, isRecord, json } from './http';

export interface PruneReceipt {
  active: boolean;
  cacheHit: boolean;
  tokensSaved: number;
  costSaved: number;
  optimizations: string[];
  promptTokens: number;
  completionTokens: number;
}

const EMPTY: PruneReceipt = {
  active: false, cacheHit: false, tokensSaved: 0, costSaved: 0, optimizations: [], promptTokens: 0, completionTokens: 0,
};

const FEATURES = new Set(['smriti_interviewer', 'smriti_translate', 'smriti_embed', 'smriti_ask']);

export function pruneBase(): string {
  const raw = env('PRUNE_BASE_URL') || 'https://api.withprune.com/v1';
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return 'https://api.withprune.com/v1';
    const host = u.hostname.toLowerCase();
    if (host !== 'api.withprune.com' && !host.endsWith('.withprune.com')) return 'https://api.withprune.com/v1';
    return `${u.origin}${u.pathname}`.replace(/\/$/, '');
  } catch {
    return 'https://api.withprune.com/v1';
  }
}

/** A browser-supplied Prune key is used only for this request and never stored or echoed. */
export function headerPruneKey(req: Request): string {
  const raw = req.headers.get('x-smriti-prune-key')?.trim() ?? '';
  if (!/^prune_[A-Za-z0-9_-]{8,180}$/.test(raw)) return '';
  return raw;
}

export function featureId(raw: unknown): string {
  const id = clampStr(raw, 40);
  return FEATURES.has(id) ? id : 'smriti_interviewer';
}

export function geminiModel(raw: unknown, fallback = 'gemini-2.5-flash'): string {
  const fromEnv = env('GEMINI_MODEL');
  const want = fromEnv || clampStr(raw, 64) || fallback;
  return /^gemini-[a-z0-9.\-]{1,60}$/i.test(want) ? want : fallback;
}

export function receiptOf(data: unknown, headers?: Headers): PruneReceipt {
  if (!isRecord(data)) return { ...EMPTY, active: true };
  const meta = isRecord(data.prune_metadata) ? data.prune_metadata : isRecord(data.pruneMetadata) ? data.pruneMetadata : {};
  const usage = isRecord(data.usage) ? data.usage : {};
  const usageMeta = isRecord(data.usageMetadata) ? data.usageMetadata : {};
  const opts = Array.isArray(meta.optimizations_applied) ? meta.optimizations_applied : [];
  const cacheHeader = headers?.get('x-prune-cache-hit')?.toLowerCase();
  return {
    active: true,
    cacheHit: meta.cache_hit === true || cacheHeader === 'true' || cacheHeader === '1',
    tokensSaved: finite(meta.tokens_saved),
    costSaved: finite(meta.cost_saved, 10_000),
    optimizations: opts.filter((x): x is string => typeof x === 'string').slice(0, 8).map((x) => x.slice(0, 40)),
    promptTokens: finite(usage.prompt_tokens ?? usageMeta.promptTokenCount),
    completionTokens: finite(usage.completion_tokens ?? usageMeta.candidatesTokenCount),
  };
}

function messageText(data: unknown): string {
  if (!isRecord(data)) return '';
  const choices = Array.isArray(data.choices) ? data.choices : [];
  const first = choices[0];
  if (!isRecord(first) || !isRecord(first.message)) return '';
  const content = first.message.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((p) => (isRecord(p) && typeof p.text === 'string' ? p.text : '')).join('');
  }
  return '';
}

function embeddingValues(data: unknown): number[] {
  if (!isRecord(data)) return [];
  const rows = Array.isArray(data.data) ? data.data : [];
  const first = rows[0];
  if (isRecord(first) && Array.isArray(first.embedding)) {
    return first.embedding.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)).slice(0, 2048);
  }
  if (isRecord(data.embedding) && Array.isArray(data.embedding.values)) {
    return data.embedding.values.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)).slice(0, 2048);
  }
  return [];
}

async function postJson(url: string, headers: Record<string, string>, body: unknown, ms = 25000): Promise<{ status: number; data: unknown; headers: Headers; shield?: string }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(ms),
  });
  const shieldRaw = res.headers.get('x-prune-shield-code') ?? '';
  const shield = /^[a-z0-9_]{1,40}$/i.test(shieldRaw) ? shieldRaw : undefined;
  let data: unknown = {};
  try { data = await res.json(); } catch { data = {}; }
  return { status: res.status, data, headers: res.headers, shield };
}

export async function generateText(req: Request, prompt: string, modelRaw: unknown, feature: string): Promise<Response> {
  const model = geminiModel(modelRaw);
  const userKey = headerPruneKey(req);
  const pruneKey = userKey || env('PRUNE_API_KEY');
  const geminiKey = env('GEMINI_API_KEY');
  if (!pruneKey && !geminiKey) return json(503, { error: 'no_provider' });

  if (pruneKey) {
    try {
      const up = await postJson(`${pruneBase()}/chat/completions`, {
        authorization: `Bearer ${pruneKey}`,
        'x-prune-key': pruneKey,
        'x-prune-feature-id': feature,
      }, {
        model,
        temperature: 0.7,
        messages: [{ role: 'user', content: prompt }],
      });
      const text = messageText(up.data);
      if (up.status >= 200 && up.status < 300 && text) {
        return json(200, { text, via: 'prune', prune: receiptOf(up.data, up.headers) });
      }
      if (!geminiKey) return json(502, { error: 'upstream', status: up.status, shield: up.shield });
    } catch {
      if (!geminiKey) return json(502, { error: 'upstream_unreachable' });
    }
  }

  try {
    const up = await postJson(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      { 'x-goog-api-key': geminiKey },
      { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7 } },
    );
    if (up.status < 200 || up.status >= 300 || !isRecord(up.data)) return json(502, { error: 'upstream', status: up.status });
    const candidates = Array.isArray(up.data.candidates) ? up.data.candidates : [];
    const cand = candidates[0];
    const parts = isRecord(cand) && isRecord(cand.content) && Array.isArray(cand.content.parts) ? cand.content.parts : [];
    const text = parts.map((p) => (isRecord(p) && typeof p.text === 'string' ? p.text : '')).join('');
    if (!text) return json(502, { error: 'empty_upstream' });
    const receipt = receiptOf(up.data);
    receipt.active = false;
    return json(200, { text, via: 'gemini', prune: receipt });
  } catch {
    return json(502, { error: 'upstream_unreachable' });
  }
}

export async function generateEmbedding(req: Request, text: string): Promise<Response> {
  const userKey = headerPruneKey(req);
  const pruneKey = userKey || env('PRUNE_API_KEY');
  const geminiKey = env('GEMINI_API_KEY');
  if (!pruneKey && !geminiKey) return json(503, { error: 'no_provider' });

  if (pruneKey) {
    try {
      const up = await postJson(`${pruneBase()}/embeddings`, {
        authorization: `Bearer ${pruneKey}`,
        'x-prune-key': pruneKey,
        'x-prune-feature-id': 'smriti_embed',
      }, { model: 'gemini-embedding-001', input: text, dimensions: 768 });
      const values = embeddingValues(up.data);
      if (up.status >= 200 && up.status < 300 && values.length) {
        return json(200, { values, via: 'prune', prune: receiptOf(up.data, up.headers) });
      }
      if (!geminiKey) return json(502, { error: 'upstream', status: up.status, shield: up.shield });
    } catch {
      if (!geminiKey) return json(502, { error: 'upstream_unreachable' });
    }
  }

  try {
    const up = await postJson(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent',
      { 'x-goog-api-key': geminiKey },
      { content: { parts: [{ text }] }, outputDimensionality: 768 },
    );
    const values = embeddingValues(up.data);
    if (up.status < 200 || up.status >= 300 || !values.length) return json(502, { error: 'upstream', status: up.status });
    const receipt = receiptOf(up.data);
    receipt.active = false;
    return json(200, { values, via: 'gemini', prune: receipt });
  } catch {
    return json(502, { error: 'upstream_unreachable' });
  }
}
