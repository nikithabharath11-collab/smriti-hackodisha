import type { Memory } from './types';
import { sanitizeMemory } from './validate';
import { isLocked } from './util';

/** QR payloads stay inside a scannable budget. Longer stories are shortened, never dropped. */
const QR_BUDGET = 1500;

function clip(s: string, n: number) {
  const t = s.trim();
  if (t.length <= n) return t;
  return `${t.slice(0, Math.max(0, n - 1)).trimEnd()}…`;
}

export function pocketSnapshot(m: Memory, budget: number) {
  const sealed = isLocked(m);
  return {
    v: 1 as const,
    id: m.id,
    title: clip(m.title, 140),
    speaker: clip(m.speaker, 80),
    relation: clip(m.relation, 80),
    generation: m.generation,
    language: m.language,
    place: clip(m.place, 80),
    transcript: sealed ? '' : clip(m.transcript, budget),
    translation: sealed ? '' : clip(m.translation, budget),
    tags: m.tags.slice(0, 8).map((t) => clip(t, 32)),
    createdAt: m.createdAt,
    capsuleUnlock: m.capsuleUnlock,
    consent: true as const,
    sample: m.sample,
    hasAudio: false,
    durationSec: m.durationSec,
    scenes: (m.scenes ?? []).slice(0, 6),
  };
}

function bytesToB64url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64urlToBytes(s: string): Uint8Array {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function asBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

async function deflateB64(json: string): Promise<string> {
  if (typeof CompressionStream === 'undefined') return bytesToB64url(new TextEncoder().encode(json));
  const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('deflate'));
  const buf = new Uint8Array(await new Response(stream).arrayBuffer());
  return bytesToB64url(buf);
}

async function inflateB64(packed: string): Promise<string> {
  const bytes = b64urlToBytes(packed);
  if (typeof DecompressionStream === 'undefined') return new TextDecoder().decode(bytes);
  try {
    const stream = new Blob([asBuffer(bytes)]).stream().pipeThrough(new DecompressionStream('deflate'));
    return await new Response(stream).text();
  } catch {
    return new TextDecoder().decode(bytes);
  }
}

export async function encodeSnapshot(m: Memory): Promise<string> {
  let best = '';
  for (const budget of [1100, 700, 420, 220, 120]) {
    best = await deflateB64(JSON.stringify(pocketSnapshot(m, budget)));
    if (best.length <= QR_BUDGET) return best;
  }
  return best;
}

export async function decodeSnapshot(packed: string): Promise<Memory | null> {
  if (!packed || packed.length > 4000 || !/^[A-Za-z0-9_-]+$/.test(packed)) return null;
  try {
    const json = await inflateB64(packed);
    if (json.length > 20_000) return null;
    return sanitizeMemory(JSON.parse(json) as unknown, { stripSealed: true, maxText: 4000 });
  } catch {
    return null;
  }
}

export async function readHashSnapshot(): Promise<Memory | null> {
  const hash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
  if (!hash || hash.length > 8000) return null;
  const packed = new URLSearchParams(hash).get('s');
  if (!packed) return null;
  return decodeSnapshot(packed);
}

export function sharePageUrl(id: string, compact?: string): string {
  const base = `${window.location.origin}${window.location.pathname}?share=${encodeURIComponent(id)}`;
  return compact ? `${base}#s=${compact}` : base;
}
