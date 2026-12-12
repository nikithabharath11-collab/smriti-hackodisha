import type { GlossaryEntry, Memory } from './types';
import { getAudio, saveAudio, saveMemories, sortMemories } from './db';
import { mergeGlossary, saveGlossary } from './glossary';
import { blobToBase64 } from './aiRoute';
import { cleanText, mergeById, sanitizeGlossary, sanitizeMemory } from './validate';

export interface VaultFile {
  format: 'smriti-vault';
  version: 1;
  exportedAt: string;
  familyName: string;
  app: 'smriti';
  memories: (Omit<Memory, 'audioDataUrl' | 'embedding'> & { audioBase64?: string })[];
  glossary: GlossaryEntry[];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export async function buildVaultFile(memories: Memory[], glossary: GlossaryEntry[], familyName: string): Promise<VaultFile> {
  const exported = [];
  for (const m of memories) {
    let audioBase64: string | undefined;
    if (m.hasAudio) {
      const blob = await getAudio(m.id);
      if (blob && blob.size <= 6_000_000) audioBase64 = await blobToBase64(blob);
    }
    const { audioDataUrl, embedding, ...rest } = m;
    void audioDataUrl;
    void embedding;
    exported.push({ ...rest, audioMime: rest.audioMime || (audioBase64 ? 'audio/webm' : undefined), audioBase64 });
  }
  return {
    format: 'smriti-vault',
    version: 1,
    exportedAt: new Date().toISOString(),
    familyName: cleanText(familyName, 60) || 'Family',
    app: 'smriti',
    memories: exported,
    glossary,
  };
}

export function downloadVault(file: VaultFile) {
  const safe = (file.familyName || 'family').replace(/[^\w\-]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'family';
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `smriti-vault-${safe}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export interface ParsedVault {
  memories: Memory[];
  glossary: GlossaryEntry[];
  familyName?: string;
}

export function parseVaultFile(raw: unknown): ParsedVault {
  if (!isRecord(raw) || raw.format !== 'smriti-vault' || raw.version !== 1) throw new Error('This is not a Smriti vault file.');
  if (raw.memories !== undefined && !Array.isArray(raw.memories)) throw new Error('That vault file is not a list of memories.');
  if (raw.glossary !== undefined && !Array.isArray(raw.glossary)) throw new Error('That vault file has an unreadable glossary.');
  const memoriesRaw = Array.isArray(raw.memories) ? raw.memories : [];
  const glossaryRaw = Array.isArray(raw.glossary) ? raw.glossary : [];
  if (memoriesRaw.length > 500 || glossaryRaw.length > 2000) throw new Error('That vault file is too large to import safely.');
  const memories = memoriesRaw.map((m) => sanitizeMemory(m)).filter((m): m is Memory => !!m);
  const glossary = glossaryRaw.map((g) => sanitizeGlossary(g)).filter((g): g is GlossaryEntry => !!g);
  if (!memories.length && !glossary.length) throw new Error('No valid memories or words were found in that file.');
  const familyName = cleanText(raw.familyName, 60);
  return { memories, glossary, familyName: familyName || undefined };
}

export interface ImportResult {
  memories: Memory[];
  glossary: GlossaryEntry[];
  added: number;
  skipped: number;
  glossaryAdded: number;
  familyName?: string;
}

export async function importVault(raw: unknown, existingMemories: Memory[], existingGlossary: GlossaryEntry[], currentFamily: string): Promise<ImportResult> {
  const parsed = parseVaultFile(raw);
  const mem = mergeById(existingMemories, parsed.memories);
  const gloss = mergeGlossary(existingGlossary, parsed.glossary);
  for (const m of parsed.memories) {
    if (!mem.next.includes(m) || !m.audioDataUrl) continue;
    const res = await fetch(m.audioDataUrl);
    await saveAudio(m.id, await res.blob());
  }
  const memories = sortMemories(mem.next);
  await saveMemories(memories);
  await saveGlossary(gloss.next);
  const familyName = currentFamily && currentFamily !== 'Bharath' ? undefined : parsed.familyName;
  return { memories, glossary: gloss.next, added: mem.added, skipped: mem.skipped, glossaryAdded: gloss.added, familyName };
}
