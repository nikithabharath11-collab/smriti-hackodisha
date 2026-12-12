import type { Memory, Settings } from './types';
import { langLabel } from './i18n';
import { canTryText, embed, isOnDeviceFallback } from './ai';
import { isLocked, sentences } from './util';

/** Cross-language synonym bridges so "monsoon" also finds ବର୍ଷା / बारिश / ಮಳೆ, etc. */
const SYNONYMS: string[][] = [
  ['rain', 'monsoon', 'rainy', 'barsat', 'baarish', 'ବର୍ଷା', 'बारिश', 'बरसात', 'ಮಳೆ'],
  ['recipe', 'cook', 'cooking', 'food', 'dish', 'kitchen', 'ରୋଷେଇ', 'खाना', 'रसोई', 'ಅಡುಗೆ'],
  ['pakhala', 'ପଖାଳ', 'water rice', 'fermented rice'],
  ['badi', 'chura', 'ବଡ଼ି', 'ଚୁରା'],
  ['wedding', 'marriage', 'married', 'shaadi', 'ବାହାଘର', 'शादी', 'ಮದುವೆ'],
  ['coffee', 'filter', 'decoction', 'ಕಾಫಿ', 'ಡಿಕಾಕ್ಷನ್'],
  ['brass', 'davara', 'tumbler', 'heirloom', 'ಹಿತ್ತಾಳೆ', 'ದವರ', 'पीतल'],
  ['train', 'railway', 'journey', 'travel', 'रेलगाड़ी', 'यात्रा', 'ರೈಲು', 'ଟ୍ରେନ'],
  ['calcutta', 'kolkata', 'howrah', 'कलकत्ता', 'हावड़ा'],
  ['bengaluru', 'bangalore', 'basavanagudi', 'ಬೆಂಗಳೂರು'],
  ['cuttack', 'odisha', 'orissa', 'କଟକ'],
  ['mother', 'amma', 'maa', 'ମା', 'माँ', 'ಅಮ್ಮ'],
  ['lullaby', 'song', 'sleep', 'baby', 'kui', 'kandha', 'kandhamal', 'penu', 'darni'],
  ['ho', 'mage', 'singbonga', 'harvest', 'mayurbhanj'],
  ['advice', 'lesson', 'learn', 'learned', 'remember', 'सीखा', 'ଶିଖ'],
  ['grandmother', 'dadi', 'ajji', 'nani', 'grandma', 'ଜେଜେମା', 'दादी', 'ಅಜ್ಜಿ'],
  ['grandfather', 'nanaji', 'dada', 'ajja', 'grandpa', 'नानाजी', 'ಅಜ್ಜ'],
];

const tokenize = (s: string) => s.toLowerCase().split(/[\s,.;:!?()"'।॥—\-–/→]+/u).filter((w) => w.length > 1);
const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'what', 'how', 'did', 'do', 'is', 'was', 'about', 'tell', 'me', 'my', 'her', 'his', 'for', 'with', 'grandma', 'ask']);

function expand(q: string): string[] {
  const toks = tokenize(q).filter((t) => !STOP.has(t));
  const out = new Set(toks);
  for (const t of toks) for (const g of SYNONYMS) if (g.some((w) => w.toLowerCase().startsWith(t) || t.startsWith(w.toLowerCase()))) g.forEach((w) => out.add(w.toLowerCase()));
  return [...out];
}

export const memoryText = (m: Memory) =>
  [m.title, m.speaker, m.relation, m.place, langLabel(m.language), m.generation, m.tags.join(' '), m.transcript, m.translation].join(' \n ');

function keywordScore(m: Memory, terms: string[]) {
  const fields: [string, number][] = [
    [m.title, 3], [m.tags.join(' '), 3], [m.place, 2.5], [m.speaker + ' ' + m.relation, 2], [langLabel(m.language) + ' ' + m.generation, 2], [m.transcript, 1], [m.translation, 1],
  ];
  let score = 0;
  for (const term of terms) for (const [f, w] of fields) if (f.toLowerCase().includes(term)) score += w;
  return score;
}

const cosine = (a: number[], b: number[]) => {
  let d = 0, na = 0, nb = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? d / Math.sqrt(na * nb) : 0;
};

export interface SearchHit { memory: Memory; score: number; quote: string; quoteEn?: string; mode: 'semantic' | 'keyword' }

/** Picks the exact sentence(s) from the real transcript that best match — never generates text. */
function bestQuote(m: Memory, terms: string[]) {
  const orig = sentences(m.transcript);
  const en = sentences(m.translation);
  let best = 0, bestScore = -1;
  orig.forEach((s, i) => {
    const hay = (s + ' ' + (en[i] ?? '')).toLowerCase();
    const sc = terms.filter((t) => hay.includes(t)).length;
    if (sc > bestScore) { bestScore = sc; best = i; }
  });
  return { quote: orig[best] ?? m.transcript.slice(0, 200), quoteEn: en[best] };
}

export async function askGrandma(query: string, memories: Memory[], s: Settings, onEmbedded?: (m: Memory[]) => void): Promise<{ hits: SearchHit[]; mode: 'semantic' | 'keyword'; note?: string }> {
  const open = memories.filter((m) => !isLocked(m) && m.consent);
  const terms = expand(query);
  let mode: 'semantic' | 'keyword' = 'keyword';
  let note: string | undefined;
  let sem = new Map<string, number>();
  if (canTryText(s)) {
    try {
      const qv = await embed(query, s);
      if (!isOnDeviceFallback(qv) && qv.values.length) {
        let via = qv.via;
        let changed = false;
        let ready = true;
        for (const m of open) {
          if (!m.embedding?.length) {
            const embedded = await embed(memoryText(m), s);
            if (isOnDeviceFallback(embedded) || !embedded.values.length) { ready = false; break; }
            m.embedding = embedded.values;
            via = embedded.via;
            changed = true;
          }
          sem.set(m.id, cosine(qv.values, m.embedding));
        }
        if (ready) {
          if (changed) onEmbedded?.(memories);
          mode = 'semantic';
          if (via === 'prune') note = 'Embeddings routed through Prune.';
        } else {
          sem = new Map();
        }
      }
    } catch {
      sem = new Map();
    }
  }
  const hits = open
    .map((m) => {
      const kw = keywordScore(m, terms);
      const sv = sem.get(m.id) ?? 0;
      const score = mode === 'semantic' ? sv * 10 + kw * 0.5 : kw;
      return { memory: m, score, ...bestQuote(m, terms), mode };
    })
    .filter((h) => (mode === 'semantic' ? (sem.get(h.memory.id) ?? 0) > 0.55 || keywordScore(h.memory, terms) > 0 : h.score > 0))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  return { hits, mode, note };
}
