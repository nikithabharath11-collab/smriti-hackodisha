import { createStore, del, get, set } from 'idb-keyval';
import type { Memory } from './types';
import { SAMPLE_MEMORIES, SEED_VERSION } from './seed';
import { isLocked } from './util';

// IndexedDB: memory metadata + raw audio blobs survive reloads and work offline.
export const store = createStore('smriti-db', 'vault');
const MEM_KEY = 'memories';
const SEED_KEY = 'seed-version';

export async function loadMemories(): Promise<Memory[]> {
  const seeded = await get<number>(SEED_KEY, store);
  let list = (await get<Memory[]>(MEM_KEY, store)) ?? [];
  if (seeded !== SEED_VERSION) {
    const own = list.filter((m) => !m.sample);
    list = [...own, ...SAMPLE_MEMORIES];
    await set(MEM_KEY, list, store);
    await set(SEED_KEY, SEED_VERSION, store);
  }
  return sortMemories(list);
}

export const sortMemories = (list: Memory[]) =>
  [...list].sort((a, b) => Number(a.sample) - Number(b.sample) || Number(isLocked(a)) - Number(isLocked(b)) || b.createdAt.localeCompare(a.createdAt));

export async function saveMemories(list: Memory[]) {
  await set(MEM_KEY, list.map(stripEphemeral), store);
}

function stripEphemeral(m: Memory): Memory {
  if (!m.audioDataUrl) return m;
  const next = { ...m };
  delete next.audioDataUrl;
  return next;
}

export async function saveAudio(id: string, blob: Blob) {
  await set(`audio:${id}`, blob, store);
}

export async function getAudio(id: string): Promise<Blob | undefined> {
  return get<Blob>(`audio:${id}`, store);
}

export async function deleteMemoryData(id: string) {
  await del(`audio:${id}`, store);
}

export async function resetSamples(list: Memory[]): Promise<Memory[]> {
  const own = list.filter((m) => !m.sample);
  const next = sortMemories([...own, ...SAMPLE_MEMORIES]);
  await saveMemories(next);
  return next;
}

export const newId = () =>
  (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/-/g, '').slice(0, 12);
