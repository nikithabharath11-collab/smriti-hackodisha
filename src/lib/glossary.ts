import { get, set } from 'idb-keyval';
import type { GlossaryEntry, MemoryLang } from './types';
import { store } from './db';

const GLOSS_KEY = 'glossary';
const GLOSS_VER = 'glossary-seed';
const GLOSS_SEED_VERSION = 1;

/** Pre-seeded from the sample memories. Only words attested in everyday Odia, Kannada, Hindi, Kui, and Ho use. */
export const GLOSSARY_SEEDS: GlossaryEntry[] = [
  { id: 'gloss-pakhala', word: 'ପଖାଳ', phonetic: 'pakhāḷa', meaning: 'Rice soaked in water overnight until it turns gently sour — the monsoon meal of Odisha.', language: 'or', memoryId: 'sample-pakhala', speaker: 'Dadi' },
  { id: 'gloss-badi', word: 'ବଡ଼ି ଚୁରା', phonetic: 'baḍi churā', meaning: 'Fried sun-dried lentil dumplings crushed with onion, garlic, green chilli and mustard oil.', language: 'or', memoryId: 'sample-pakhala', speaker: 'Dadi' },
  { id: 'gloss-sorisa', word: 'ସୋରିଷ ତେଲ', phonetic: 'sorisa tela', meaning: 'Mustard oil — the sharp, fragrant finish on Badi Chura.', language: 'or', memoryId: 'sample-pakhala', speaker: 'Dadi' },
  { id: 'gloss-davara', word: 'ದವರ', phonetic: 'davara', meaning: 'The wide brass saucer of a South Indian filter-coffee set, often given at a wedding.', language: 'kn', memoryId: 'sample-davara', speaker: 'Ajji' },
  { id: 'gloss-lota', word: 'ಲೋಟ', phonetic: 'lōṭa', meaning: 'The brass tumbler. Coffee is poured from a height between davara and lōṭa until it froths.', language: 'kn', memoryId: 'sample-davara', speaker: 'Ajji' },
  { id: 'gloss-sattu', word: 'सत्तू', phonetic: 'sattū', meaning: 'Roasted gram flour, tied in a cloth bundle as food for a long train journey.', language: 'hi', memoryId: 'sample-train', speaker: 'Nanaji' },
  { id: 'gloss-achar', word: 'अचार', phonetic: 'achār', meaning: 'Pickle packed beside the sattu so the road still tastes of home.', language: 'hi', memoryId: 'sample-train', speaker: 'Nanaji' },
  { id: 'gloss-potli', word: 'पोटली', phonetic: 'poṭlī', meaning: 'A small cloth bundle. Nanaji\'s mother tied sattu and pickle in one for the 1974 train.', language: 'hi', memoryId: 'sample-train', speaker: 'Nanaji' },
  { id: 'gloss-darni', word: 'Darni Penu', phonetic: 'dar-nee pay-noo', meaning: 'Earth goddess of the Kandha people. The name is spoken in Kui, a Dravidian language of Kandhamal with no widely used script of its own.', language: 'kui', memoryId: 'sample-kui-lullaby', speaker: 'Bou Jema' },
  { id: 'gloss-penu', word: 'Penu', phonetic: 'pay-noo', meaning: 'A deity or spirit in Kui belief. The names of penu are carried in prayer and lullaby.', language: 'kui', memoryId: 'sample-kui-lullaby', speaker: 'Bou Jema' },
  { id: 'gloss-singbonga', word: 'Singbonga', phonetic: 'sing-bong-ah', meaning: 'The supreme deity of the Ho people, associated with the sun.', language: 'ho', memoryId: 'sample-ho-mage', speaker: 'Ho Elder' },
  { id: 'gloss-mage', word: 'Mage', phonetic: 'mah-gay', meaning: 'Mage Parab, the Ho harvest festival, when songs thank Singbonga and the fields.', language: 'ho', memoryId: 'sample-ho-mage', speaker: 'Ho Elder' },
];

export async function loadGlossary(): Promise<GlossaryEntry[]> {
  return (await get<GlossaryEntry[]>(GLOSS_KEY, store)) ?? [];
}

export async function saveGlossary(list: GlossaryEntry[]) {
  await set(GLOSS_KEY, list, store);
}

/** Adds any missing seed words once. Words a family deleted stay deleted until the seed version changes. */
export async function ensureGlossary(): Promise<GlossaryEntry[]> {
  const version = await get<number>(GLOSS_VER, store);
  let list = await loadGlossary();
  if (version !== GLOSS_SEED_VERSION) {
    const merged = mergeGlossary(list, GLOSSARY_SEEDS);
    list = merged.next;
    await saveGlossary(list);
    await set(GLOSS_VER, GLOSS_SEED_VERSION, store);
  }
  return list;
}

export function mergeGlossary(existing: GlossaryEntry[], incoming: GlossaryEntry[]) {
  const ids = new Set(existing.map((g) => g.id));
  const words = new Set(existing.map((g) => `${g.language}|${g.word.toLowerCase()}`));
  const add: GlossaryEntry[] = [];
  let skipped = 0;
  for (const g of incoming) {
    const key = `${g.language}|${g.word.toLowerCase()}`;
    if (ids.has(g.id) || words.has(key)) { skipped += 1; continue; }
    ids.add(g.id);
    words.add(key);
    add.push(g);
  }
  return { next: [...existing, ...add], added: add.length, skipped };
}

export function keeperLanguages(): { code: MemoryLang; name: string; native: string; note: string; endangered?: boolean }[] {
  return [
    { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', note: 'The language of Odisha — kitchens, monsoon, and the everyday words a family actually says.' },
    { code: 'kui', name: 'Kui', native: 'Kui', note: 'Dravidian language of the Kandha community in Kandhamal. It has no widely used script, so the voice is the archive.', endangered: true },
    { code: 'ho', name: 'Ho', native: 'Ho', note: 'Munda language of northern Odisha, including Mayurbhanj and Keonjhar. Harvest songs and Singbonga live with elders.', endangered: true },
    { code: 'hi', name: 'Hindi', native: 'हिन्दी', note: 'The train journeys, the cloth bundles, the advice carried across stations.' },
    { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', note: 'Filter coffee, the brass davara, and the morning a house still remembers.' },
  ];
}
