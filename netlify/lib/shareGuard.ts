import { clampStr, isRecord } from './http';

const LANGS = new Set(['en', 'or', 'hi', 'kn', 'kui', 'ho']);
const GENS = new Set(['grandparents', 'parents', 'youth']);
const SCENES = new Set(['rain', 'kitchen', 'coffee', 'lamp', 'train', 'village', 'letter', 'moon']);
const ID = /^[a-zA-Z0-9_-]{4,80}$/;
const PHOTO = /^data:image\/(?:jpeg|jpg|png|webp);base64,[a-z0-9+/=\r\n]+$/i;
const B64 = /^[a-z0-9+/=\r\n]+$/i;
const AUDIO = /^(audio\/(?:webm|mp4|ogg|mpeg|wav|x-m4a))(?:;.*)?$/i;

export interface StoredShare {
  v: 1;
  id: string;
  title: string;
  speaker: string;
  relation: string;
  generation: string;
  language: string;
  place: string;
  transcript: string;
  translation: string;
  tags: string[];
  createdAt: string;
  capsuleUnlock?: string;
  consent: true;
  sample: boolean;
  hasAudio: boolean;
  audioMime?: string;
  audioBase64?: string;
  durationSec?: number;
  photo?: string;
  scenes?: string[];
}

function dateOk(v: unknown): string | undefined {
  const s = clampStr(v, 40);
  if (!s) return undefined;
  const t = Date.parse(s);
  if (!Number.isFinite(t)) return undefined;
  return s;
}

function locked(unlock?: string): boolean {
  if (!unlock) return false;
  const t = Date.parse(unlock);
  return Number.isFinite(t) && t > Date.now();
}

/** Accept only a known memory shape. Future capsules are stored without their words, audio, or photo. */
export function sanitizeShare(raw: unknown): StoredShare | null {
  if (!isRecord(raw)) return null;
  const id = clampStr(raw.id, 80);
  if (!ID.test(id)) return null;
  if (raw.consent !== true) return null;
  const language = clampStr(raw.language, 8);
  const generation = clampStr(raw.generation, 20);
  if (!LANGS.has(language) || !GENS.has(generation)) return null;
  const title = clampStr(raw.title, 180);
  if (!title) return null;
  const capsuleUnlock = dateOk(raw.capsuleUnlock);
  const seal = locked(capsuleUnlock);
  const tags = Array.isArray(raw.tags) ? raw.tags.map((t) => clampStr(t, 40)).filter(Boolean).slice(0, 12) : [];
  const scenes = Array.isArray(raw.scenes) ? raw.scenes.map((s) => clampStr(s, 24)).filter((s) => SCENES.has(s)).slice(0, 8) : [];
  let photo = clampStr(raw.photo, 1_200_000);
  if (photo && !PHOTO.test(photo)) photo = '';
  let audioMime = clampStr(raw.audioMime, 80);
  const mimeMatch = audioMime.match(AUDIO);
  audioMime = mimeMatch ? mimeMatch[1].toLowerCase() : '';
  let audioBase64 = typeof raw.audioBase64 === 'string' ? raw.audioBase64.replace(/\s/g, '') : '';
  if (audioBase64.length > 3_200_000 || (audioBase64 && !B64.test(audioBase64))) audioBase64 = '';
  if (!audioMime) audioBase64 = '';
  const duration = typeof raw.durationSec === 'number' && Number.isFinite(raw.durationSec) ? Math.max(0, Math.min(86400, Math.round(raw.durationSec))) : undefined;
  const created = dateOk(raw.createdAt) ?? new Date().toISOString();
  const share: StoredShare = {
    v: 1,
    id,
    title,
    speaker: clampStr(raw.speaker, 80) || 'Family',
    relation: clampStr(raw.relation, 80),
    generation,
    language,
    place: clampStr(raw.place, 120),
    transcript: seal ? '' : clampStr(raw.transcript, 8000),
    translation: seal ? '' : clampStr(raw.translation, 8000),
    tags,
    createdAt: created,
    consent: true,
    sample: raw.sample === true,
    hasAudio: !seal && Boolean(audioBase64),
    durationSec: duration,
    scenes: scenes.length ? scenes : undefined,
  };
  if (capsuleUnlock) share.capsuleUnlock = capsuleUnlock;
  if (!seal && photo) share.photo = photo;
  if (!seal && audioBase64 && audioMime) {
    share.audioBase64 = audioBase64;
    share.audioMime = audioMime;
    share.hasAudio = true;
  }
  return share;
}
