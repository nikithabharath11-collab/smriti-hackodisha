import type { Memory } from './types';
import { getAudio } from './db';
import { blobToBase64 } from './aiRoute';
import { encodeSnapshot, readHashSnapshot, sharePageUrl } from './snapshot';
import { sanitizeMemory } from './validate';
import { isLocked } from './util';

export interface PublishedShare { url: string; mode: 'vault' | 'pocket' }
export interface GuestMemory { memory: Memory; mode: 'vault' | 'pocket' }

function audioMime(blob: Blob, fallback?: string): string {
  const raw = (blob.type || fallback || 'audio/webm').split(';')[0].toLowerCase();
  return /^audio\/(webm|mp4|ogg|mpeg|wav|x-m4a)$/.test(raw) ? raw : 'audio/webm';
}

async function buildUpload(m: Memory) {
  const sealed = isLocked(m);
  let audioBase64: string | undefined;
  let mime: string | undefined;
  if (!sealed && m.hasAudio) {
    const blob = await getAudio(m.id);
    if (blob && blob.size > 0 && blob.size <= 2_800_000) {
      audioBase64 = await blobToBase64(blob);
      mime = audioMime(blob, m.audioMime);
    }
  }
  if (!sealed && !audioBase64 && m.audioDataUrl?.startsWith('data:audio/')) {
    const comma = m.audioDataUrl.indexOf(',');
    const header = m.audioDataUrl.slice(5, m.audioDataUrl.indexOf(';'));
    if (comma > 0 && /^audio\/(webm|mp4|ogg|mpeg|wav|x-m4a)$/.test(header)) {
      audioBase64 = m.audioDataUrl.slice(comma + 1);
      mime = header;
    }
  }
  let photo = !sealed && m.photo && m.photo.length <= 1_200_000 ? m.photo : undefined;
  if (photo && !photo.startsWith('data:image/')) photo = undefined;
  return {
    id: m.id,
    title: m.title,
    speaker: m.speaker,
    relation: m.relation,
    generation: m.generation,
    language: m.language,
    place: m.place,
    transcript: sealed ? '' : m.transcript,
    translation: sealed ? '' : m.translation,
    tags: m.tags,
    createdAt: m.createdAt,
    capsuleUnlock: m.capsuleUnlock,
    consent: m.consent === true,
    sample: m.sample,
    hasAudio: Boolean(audioBase64),
    audioMime: mime,
    audioBase64,
    durationSec: m.durationSec,
    photo,
    scenes: m.scenes,
  };
}

/** Publish to Netlify Blobs when the function is configured, and always carry a pocket snapshot in the link. */
export async function publishShare(m: Memory): Promise<PublishedShare> {
  const compact = await encodeSnapshot(m);
  const pocket = sharePageUrl(m.id, compact);
  try {
    const res = await fetch('/api/share', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(await buildUpload(m)),
    });
    const raw = await res.text();
    if (res.ok && raw.trim().startsWith('{')) {
      const data = JSON.parse(raw) as { id?: string; fallback?: boolean };
      if (data.fallback === true) return { url: pocket, mode: 'pocket' };
      if (data.id) return { url: sharePageUrl(data.id, compact), mode: 'vault' };
    }
  } catch { /* the pocket card still opens on any phone */ }
  return { url: pocket, mode: 'pocket' };
}

export async function fetchShare(id: string): Promise<Memory | null> {
  if (!/^[a-zA-Z0-9_-]{4,80}$/.test(id)) return null;
  try {
    const res = await fetch(`/api/share?id=${encodeURIComponent(id)}`);
    const raw = await res.text();
    if (!res.ok || !raw.trim().startsWith('{')) return null;
    const data = JSON.parse(raw) as { memory?: unknown; fallback?: boolean };
    if (data.fallback === true) return null;
    return sanitizeMemory(data.memory, { stripSealed: true, maxText: 8000 });
  } catch {
    return null;
  }
}

/**
 * The QR snapshot is the story text (it cannot be swapped out from the server).
 * Audio and photo are taken from Blobs only when they belong to the same title.
 */
export function preferShare(remote: Memory | null, snap: Memory | null): GuestMemory | null {
  if (remote && snap && remote.id === snap.id) {
    const same = remote.title.trim() === snap.title.trim();
    const withMedia = same && Boolean(remote.audioDataUrl || remote.photo);
    const memory: Memory = withMedia
      ? { ...snap, hasAudio: Boolean(remote.audioDataUrl), audioDataUrl: remote.audioDataUrl, audioMime: remote.audioMime, photo: remote.photo || snap.photo, durationSec: remote.durationSec ?? snap.durationSec }
      : snap;
    return { memory, mode: withMedia ? 'vault' : 'pocket' };
  }
  if (remote) return { memory: remote, mode: remote.audioDataUrl || remote.photo ? 'vault' : 'pocket' };
  if (snap) return { memory: snap, mode: 'pocket' };
  return null;
}

export async function resolveIncomingShare(shareId: string | null): Promise<GuestMemory | null> {
  const snap = await readHashSnapshot();
  const remote = shareId ? await fetchShare(shareId) : null;
  return preferShare(remote, snap);
}
