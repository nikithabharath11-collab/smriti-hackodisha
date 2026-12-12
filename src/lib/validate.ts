import type { Generation, GlossaryEntry, Memory, MemoryLang } from './types';
import { isLocked } from './util';

const LANGS = new Set<MemoryLang>(['en', 'or', 'hi', 'kn', 'kui', 'ho']);
const GENS = new Set<Generation>(['grandparents', 'parents', 'youth']);
const SCENES = new Set(['rain', 'kitchen', 'coffee', 'lamp', 'train', 'village', 'letter', 'moon']);
const ID = /^[a-zA-Z0-9_-]{4,80}$/;
const PHOTO = /^data:image\/(?:jpeg|jpg|png|webp);base64,[a-z0-9+/=\r\n]+$/i;
const B64 = /^[a-z0-9+/=\r\n]+$/i;

export function cleanText(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function validDate(v: unknown): string | undefined {
  const s = cleanText(v, 40);
  if (!s || !Number.isFinite(Date.parse(s))) return undefined;
  return s;
}

export function sanitizeMemory(raw: unknown, opts?: { stripSealed?: boolean; maxText?: number }): Memory | null {
  if (!isRecord(raw)) return null;
  const id = cleanText(raw.id, 80);
  if (!ID.test(id)) return null;
  if (raw.consent !== true) return null;
  const language = cleanText(raw.language, 8) as MemoryLang;
  const generation = cleanText(raw.generation, 20) as Generation;
  if (!LANGS.has(language) || !GENS.has(generation)) return null;
  const title = cleanText(raw.title, 180);
  if (!title) return null;
  const maxText = opts?.maxText ?? 20_000;
  const capsuleUnlock = validDate(raw.capsuleUnlock);
  const draft: Memory = {
    id,
    title,
    speaker: cleanText(raw.speaker, 80) || 'Family',
    relation: cleanText(raw.relation, 80),
    generation,
    language,
    place: cleanText(raw.place, 120),
    transcript: cleanText(raw.transcript, maxText),
    translation: cleanText(raw.translation, maxText),
    tags: Array.isArray(raw.tags) ? raw.tags.map((t) => cleanText(t, 40)).filter(Boolean).slice(0, 24) : [],
    createdAt: validDate(raw.createdAt) ?? new Date().toISOString(),
    capsuleUnlock,
    consent: true,
    sample: raw.sample === true,
    hasAudio: raw.hasAudio === true,
    durationSec: typeof raw.durationSec === 'number' && Number.isFinite(raw.durationSec) ? Math.max(0, Math.min(86_400, Math.round(raw.durationSec))) : undefined,
    scenes: Array.isArray(raw.scenes) ? raw.scenes.map((s) => cleanText(s, 24)).filter((s) => SCENES.has(s)).slice(0, 8) : undefined,
  };
  const photo = cleanText(raw.photo, 1_500_000);
  if (photo && PHOTO.test(photo)) draft.photo = photo;
  const mime = cleanText(raw.audioMime, 80).split(';')[0].toLowerCase();
  const audioB64 = typeof raw.audioBase64 === 'string' ? raw.audioBase64.replace(/\s/g, '') : '';
  if (/^audio\/(webm|mp4|ogg|mpeg|wav|x-m4a)$/.test(mime) && audioB64 && audioB64.length <= 8_000_000 && B64.test(audioB64)) {
    draft.audioMime = mime;
    draft.audioDataUrl = `data:${mime};base64,${audioB64}`;
    draft.hasAudio = true;
  }
  if (opts?.stripSealed && isLocked(draft)) {
    draft.transcript = '';
    draft.translation = '';
    draft.photo = undefined;
    draft.hasAudio = false;
    draft.audioDataUrl = undefined;
    draft.audioMime = undefined;
  }
  if (!draft.scenes?.length) delete draft.scenes;
  if (draft.durationSec === undefined) delete draft.durationSec;
  return draft;
}

export function sanitizeGlossary(raw: unknown): GlossaryEntry | null {
  if (!isRecord(raw)) return null;
  const language = cleanText(raw.language, 8) as MemoryLang;
  if (!LANGS.has(language)) return null;
  const word = cleanText(raw.word, 80);
  const meaning = cleanText(raw.meaning, 280);
  if (!word || !meaning) return null;
  let id = cleanText(raw.id, 80);
  if (!ID.test(id)) id = `g-${tinyHash(`${language}|${word.toLowerCase()}`)}`;
  const memoryId = cleanText(raw.memoryId, 80);
  const entry: GlossaryEntry = {
    id,
    word,
    phonetic: cleanText(raw.phonetic, 80),
    meaning,
    language,
  };
  if (memoryId && ID.test(memoryId)) entry.memoryId = memoryId;
  const speaker = cleanText(raw.speaker, 80);
  if (speaker) entry.speaker = speaker;
  return entry;
}

function tinyHash(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): { next: T[]; added: number; skipped: number } {
  const seen = new Set(existing.map((x) => x.id));
  const add: T[] = [];
  let skipped = 0;
  for (const item of incoming) {
    if (seen.has(item.id)) { skipped += 1; continue; }
    seen.add(item.id);
    add.push(item);
  }
  return { next: [...existing, ...add], added: add.length, skipped };
}
