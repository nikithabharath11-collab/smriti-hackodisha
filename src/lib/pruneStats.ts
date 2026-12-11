export interface PruneReceipt {
  active: boolean;
  cacheHit: boolean;
  tokensSaved: number;
  costSaved: number;
  optimizations: string[];
  promptTokens: number;
  completionTokens: number;
}

export interface PruneStats {
  requests: number;
  tokensSaved: number;
  costSaved: number;
  cacheHits: number;
  promptTokens: number;
  completionTokens: number;
  directRequests: number;
  lastVia: 'prune' | 'gemini' | 'builtin' | 'none';
  updatedAt: string;
}

const KEY = 'smriti.pruneStats';
export const EMPTY_STATS: PruneStats = {
  requests: 0, tokensSaved: 0, costSaved: 0, cacheHits: 0, promptTokens: 0, completionTokens: 0, directRequests: 0, lastVia: 'none', updatedAt: '',
};

function num(v: unknown, max = 1_000_000): number {
  const n = typeof v === 'number' ? v : 0;
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, max);
}

export function loadPruneStats(): PruneStats {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<PruneStats>;
    const last = raw.lastVia;
    return {
      requests: num(raw.requests),
      tokensSaved: num(raw.tokensSaved),
      costSaved: num(raw.costSaved, 100_000),
      cacheHits: num(raw.cacheHits),
      promptTokens: num(raw.promptTokens, 50_000_000),
      completionTokens: num(raw.completionTokens, 50_000_000),
      directRequests: num(raw.directRequests),
      lastVia: last === 'prune' || last === 'gemini' || last === 'builtin' ? last : 'none',
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
    };
  } catch {
    return { ...EMPTY_STATS };
  }
}

export function noteAiRoute(via: 'prune' | 'gemini' | 'builtin', receipt?: PruneReceipt) {
  const s = loadPruneStats();
  s.lastVia = via;
  s.updatedAt = new Date().toISOString();
  if (via === 'prune' && receipt?.active) {
    s.requests += 1;
    s.tokensSaved += num(receipt.tokensSaved);
    s.costSaved += num(receipt.costSaved, 10_000);
    s.promptTokens += num(receipt.promptTokens);
    s.completionTokens += num(receipt.completionTokens);
    if (receipt.cacheHit) s.cacheHits += 1;
  } else if (via === 'gemini') {
    s.directRequests += 1;
  }
  localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event('smriti-prune'));
}

export function receiptFromBody(data: unknown): PruneReceipt {
  const empty: PruneReceipt = { active: false, cacheHit: false, tokensSaved: 0, costSaved: 0, optimizations: [], promptTokens: 0, completionTokens: 0 };
  if (!data || typeof data !== 'object') return empty;
  const root = data as Record<string, unknown>;
  const nested = root.prune && typeof root.prune === 'object' ? root.prune as Record<string, unknown> : undefined;
  const meta = (root.prune_metadata && typeof root.prune_metadata === 'object'
    ? root.prune_metadata
    : root.pruneMetadata && typeof root.pruneMetadata === 'object'
      ? root.pruneMetadata
      : nested) as Record<string, unknown> | undefined;
  const usage = root.usage && typeof root.usage === 'object' ? root.usage as Record<string, unknown> : {};
  if (!meta && !nested) return empty;
  const src = meta ?? {};
  const opts = Array.isArray(src.optimizations) ? src.optimizations : Array.isArray(src.optimizations_applied) ? src.optimizations_applied : [];
  return {
    active: src.active !== false,
    cacheHit: src.cacheHit === true || src.cache_hit === true,
    tokensSaved: num(src.tokensSaved ?? src.tokens_saved),
    costSaved: num(src.costSaved ?? src.cost_saved, 10_000),
    optimizations: opts.filter((x): x is string => typeof x === 'string').slice(0, 8),
    promptTokens: num(src.promptTokens ?? usage.prompt_tokens),
    completionTokens: num(src.completionTokens ?? usage.completion_tokens),
  };
}

export function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k`;
  return String(Math.round(n));
}

export function formatUsd(n: number): string {
  if (n <= 0) return '$0';
  if (n < 0.01) return '< $0.01';
  return `$${n.toFixed(n < 1 ? 3 : 2)}`;
}
