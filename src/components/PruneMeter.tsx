import { useEffect, useState } from 'react';
import type { ProviderMode } from '../lib/types';
import { formatTokens, formatUsd, loadPruneStats, type PruneStats } from '../lib/pruneStats';

export function usePruneStats() {
  const [stats, setStats] = useState<PruneStats>(loadPruneStats);
  useEffect(() => {
    const sync = () => setStats(loadPruneStats());
    window.addEventListener('smriti-prune', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('smriti-prune', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return stats;
}

export function PruneChip() {
  const stats = usePruneStats();
  if (stats.lastVia !== 'prune' && stats.requests === 0) return null;
  const label = stats.tokensSaved > 0 ? `Prune · ${formatTokens(stats.tokensSaved)} saved` : 'Prune on';
  return (
    <span className="inline-flex items-center gap-1 border border-brass/80 px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-wide text-khadi" title="Token savings from the Prune gateway">
      {label}
    </span>
  );
}

export default function PruneMeter({ provider }: { provider: ProviderMode }) {
  const stats = usePruneStats();
  const active = stats.requests > 0;
  return (
    <section className="border border-leaf/40 bg-leaf/10 p-4" aria-label="Prune efficiency">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-serif text-xl font-bold text-leaf">Prune efficiency</h3>
        <span className="font-mono text-[11px] uppercase tracking-wider text-leaf">{active ? 'Live' : 'Standing by'}</span>
      </div>
      {active ? (
        <>
          <p className="mt-1 text-sm text-ink/70">
            {provider === 'direct'
              ? 'Some calls on this device went through Prune before the current direct-key setting.'
              : 'Gemini text and embeddings on this device are counted here when they pass through Prune.'}
          </p>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
            <Stat k="Tokens saved" v={formatTokens(stats.tokensSaved)} />
            <Stat k="Cache hits" v={String(stats.cacheHits)} />
            <Stat k="Est. kept" v={formatUsd(stats.costSaved)} />
          </dl>
          <p className="mt-2 text-xs text-ink/60">
            {stats.requests} Prune {stats.requests === 1 ? 'request' : 'requests'}
            {stats.promptTokens > 0 ? ` · ${formatTokens(stats.promptTokens)} prompt tokens seen` : ''}
            {stats.directRequests > 0 ? ` · ${stats.directRequests} direct Gemini ${stats.directRequests === 1 ? 'call' : 'calls'} (no Prune savings)` : ''}
            {stats.lastVia === 'gemini' ? ' · last call skipped Prune' : ''}
          </p>
        </>
      ) : (
        <p className="mt-1 text-sm leading-relaxed text-ink/75">
          {provider === 'proxy' && stats.lastVia === 'builtin' && 'On-device archive search is active. The built-in interviewer is answering on this phone. A valid PRUNE_API_KEY or GEMINI_API_KEY on the site routes the next question through Prune or Gemini.'}
          {provider === 'proxy' && stats.lastVia !== 'builtin' && 'Server Proxy uses the Netlify function. With PRUNE_API_KEY set on the site, savings appear after the first follow-up, translation, or Ask Grandma search. With no server key and no personal key, Smriti stays on on-device archive search and spends zero tokens.'}
          {provider === 'prune' && 'Paste a Prune key to call https://api.withprune.com/v1. Each receipt’s tokens saved, cache hits, and estimated cost stay on this phone.'}
          {provider === 'direct' && 'Direct keys talk to Gemini and Sarvam themselves, so this meter stays quiet. Switch to Server Proxy or a Prune key to route Gemini through Prune.'}
        </p>
      )}
    </section>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="border border-rule bg-paper px-2 py-2">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink/50">{k}</dt>
      <dd className="font-serif text-xl font-bold text-ink">{v}</dd>
    </div>
  );
}
