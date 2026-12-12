import type { Memory } from './types';

export const isLocked = (m: Memory, now = new Date()) => !!m.capsuleUnlock && new Date(m.capsuleUnlock) > now;

export function daysUntil(iso: string, now = new Date()) {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now.getTime()) / 86400000));
}

export function countdown(iso: string) {
  const d = daysUntil(iso);
  const y = Math.floor(d / 365);
  const rest = d % 365;
  return y > 0 ? `Opens in ${y}y ${rest}d` : `Opens in ${d} day${d === 1 ? '' : 's'}`;
}

/** Split text into sentences, handling Odia/Hindi danda (। ॥) and Latin punctuation. */
export function sentences(text: string): string[] {
  return (text.match(/[^.!?।॥]+[.!?।॥]?/g) ?? []).map((s) => s.trim()).filter(Boolean);
}

export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Two-digit archival timecode, e.g. 00:14. */
export const timecode = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const CATALOG: Record<string, string> = {
  'sample-pakhala': 'SMR-01',
  'sample-davara': 'SMR-02',
  'sample-train': 'SMR-03',
  'sample-capsule-2030': 'SMR-04',
  'sample-kui-lullaby': 'SMR-05',
  'sample-ho-mage': 'SMR-06',
};

/** Stable catalog stamp. Sample memories are SMR-01 … SMR-06; family recordings get a fixed SMR-1xx. */
export function catalogNo(id: string) {
  if (CATALOG[id]) return CATALOG[id];
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `SMR-${((h >>> 0) % 800) + 100}`;
}

const SCRIPT: Record<string, string> = { en: 'EN', or: 'ଓ', hi: 'हि', kn: 'ಕ', kui: 'Kui', ho: 'Ho' };
export const scriptMark = (lang: string) => SCRIPT[lang] ?? '';

export const memoryUrl = (id: string) => `${window.location.origin}${window.location.pathname}?memory=${encodeURIComponent(id)}`;

export function fileToDataUrl(file: File, maxSide = 1200): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = reject;
    img.src = url;
  });
}
