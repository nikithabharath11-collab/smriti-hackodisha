import type { Memory } from '../src/lib/types';
import { mergeById, sanitizeMemory } from '../src/lib/validate';
import { parseVaultFile } from '../src/lib/vaultFile';
import { decodeSnapshot, encodeSnapshot } from '../src/lib/snapshot';

export function parseSafe() {
  let threw = false;
  try { parseVaultFile({ format: 'other', version: 1, memories: [] }); } catch { threw = true; }
  if (!threw) throw new Error('a non-vault file should be rejected');
  const file = parseVaultFile({
    format: 'smriti-vault',
    version: 1,
    familyName: 'Bharath',
    memories: [
      { id: 'mem_ok_01', title: 'Real', consent: true, language: 'or', generation: 'grandparents', transcript: 'ପଖାଳ', speaker: 'Dadi', createdAt: '2026-11-02T09:30:00.000Z' },
      { id: 'no', title: 'Missing consent', consent: false, language: 'en', generation: 'parents', transcript: 'no' },
      { id: 'mem_ok_02', title: 'Second', consent: true, language: 'en', generation: 'youth', transcript: 'second' },
    ],
    glossary: [{ id: 'gloss_word_1', word: 'ପଖାଳ', phonetic: 'pakhala', meaning: 'Fermented rice', language: 'or' }],
  });
  if (file.memories.length !== 2) throw new Error(`expected 2 valid memories, got ${file.memories.length}`);
  if (file.glossary.length !== 1) throw new Error('glossary word was dropped');
  const poisoned = sanitizeMemory({ id: 'mem_ok_03', title: 'x', consent: true, language: 'en', generation: 'parents', transcript: 'hi', embedding: new Array(5000).fill(1) });
  if (!poisoned || poisoned.embedding) throw new Error('imported embeddings must be dropped');
}

export function mergeKeepsExisting(): boolean {
  const existing = [{ id: 'keep-me' }, { id: 'also' }];
  const incoming = [{ id: 'keep-me' }, { id: 'fresh-01' }];
  const merged = mergeById(existing, incoming);
  return merged.added === 1 && merged.skipped === 1 && merged.next[0] === existing[0] && merged.next.length === 3;
}

export async function roundTrip() {
  const memory: Memory = {
    id: 'sample-pakhala',
    title: "Dadi's monsoon Pakhala",
    speaker: 'Dadi (Sample)',
    relation: 'Grandmother',
    generation: 'grandparents',
    language: 'or',
    place: 'Cuttack, Odisha',
    transcript: 'ବର୍ଷା ଦିନେ ଆମ ଘରେ ସବୁବେଳେ ପଖାଳ ହେଉଥିଲା। ରାତିରୁ ଭାତରେ ପାଣି ଦେଇ ରଖୁଥିଲୁ।',
    translation: 'On rainy days our house always had Pakhala. We soaked the rice overnight.',
    tags: ['recipe', 'pakhala'],
    createdAt: '2026-11-02T09:30:00.000Z',
    consent: true,
    sample: true,
    hasAudio: false,
    scenes: ['rain', 'kitchen'],
  };
  const packed = await encodeSnapshot(memory);
  if (packed.length > 1500) throw new Error(`pocket QR is too long (${packed.length})`);
  const back = await decodeSnapshot(packed);
  if (!back) throw new Error('snapshot did not decode');
  return back;
}

export function sealedStrips() {
  const decoded = sanitizeMemory({
    id: 'capsule2099',
    title: 'Letter',
    consent: true,
    language: 'en',
    generation: 'parents',
    transcript: 'secret',
    capsuleUnlock: '2099-01-01',
    speaker: 'Amma',
  }, { stripSealed: true });
  return decoded?.transcript ?? 'missing';
}
