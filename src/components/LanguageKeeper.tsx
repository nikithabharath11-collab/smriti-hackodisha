import { useMemo, useState } from 'react';
import type { GlossaryEntry, Memory, MemoryLang } from '../lib/types';
import { keeperLanguages } from '../lib/glossary';
import { langNative } from '../lib/i18n';
import { newId } from '../lib/db';
import { sanitizeGlossary } from '../lib/validate';
import Icon from './Icons';

export function preservationStats(memories: Memory[], glossary: GlossaryEntry[]) {
  const languages = new Set(memories.map((m) => m.language));
  const endangered = memories.filter((m) => m.language === 'kui' || m.language === 'ho').length;
  const recordedSec = memories.reduce((sum, m) => sum + (m.durationSec || 0), 0);
  const storySec = memories.reduce((sum, m) => {
    if (m.durationSec) return sum + m.durationSec;
    const words = `${m.transcript} ${m.translation}`.trim().split(/\s+/).filter(Boolean).length;
    return sum + Math.round((words / 130) * 60);
  }, 0);
  return {
    memories: memories.length,
    languages: languages.size,
    endangered,
    glossary: glossary.length,
    recordedMin: recordedSec / 60,
    storyMin: storySec / 60,
  };
}

export default function LanguageKeeper({ memories, glossary, onOpen, onClose, onChange }: {
  memories: Memory[];
  glossary: GlossaryEntry[];
  onOpen: (id: string) => void;
  onClose: () => void;
  onChange: (next: GlossaryEntry[]) => void;
}) {
  const [lang, setLang] = useState<MemoryLang | 'all'>('all');
  const stats = preservationStats(memories, glossary);
  const langs = keeperLanguages();
  const words = useMemo(() => glossary.filter((g) => lang === 'all' || g.language === lang), [glossary, lang]);

  function add(draft: { word: string; phonetic: string; meaning: string; language: MemoryLang }) {
    const entry = sanitizeGlossary({ ...draft, id: newId() });
    if (!entry) return false;
    if (glossary.some((g) => g.language === entry.language && g.word.toLowerCase() === entry.word.toLowerCase())) return false;
    onChange([...glossary, entry]);
    return true;
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/70 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label="Language Keeper">
      <div className="mx-auto max-w-3xl space-y-5 border border-rule bg-khadi p-5 sm:p-7">
        <header className="flex items-start justify-between gap-3 border-b border-rule pb-4">
          <div>
            <p className="kicker">Odisha · Language Keeper</p>
            <h2 className="font-serif text-3xl font-bold leading-tight">Words worth keeping</h2>
            <p className="mt-1 text-base text-ink/70">Odia, Kui, and Ho sit beside Hindi and Kannada. Endangered languages are kept in the elder’s real voice — never cloned, never guessed.</p>
          </div>
          <button onClick={onClose} className="flex h-12 w-12 shrink-0 items-center justify-center border border-indigo bg-indigo text-white" aria-label="Close"><Icon name="close" /></button>
        </header>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat k="Memories preserved" v={String(stats.memories)} />
          <Stat k="Languages documented" v={String(stats.languages)} />
          <Stat k="Endangered entries" v={String(stats.endangered)} />
          <Stat k="Story minutes" v={stats.recordedMin > 0 ? `${stats.recordedMin.toFixed(1)} rec` : `≈ ${Math.max(1, Math.round(stats.storyMin))}`} />
        </div>
        <p className="text-xs text-ink/55">
          {stats.recordedMin > 0
            ? `${stats.recordedMin.toFixed(1)} minutes of real recorded audio. Story minutes also count the words already written down.`
            : `≈ ${Math.max(1, Math.round(stats.storyMin))} minutes estimated from the words (about 130 a minute). Record an elder and the exact audio minutes replace the estimate. ${stats.glossary} glossary ${stats.glossary === 1 ? 'word' : 'words'}.`}
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {langs.map((l) => {
            const count = memories.filter((m) => m.language === l.code).length;
            const kept = glossary.filter((g) => g.language === l.code).length;
            return (
              <button key={l.code} onClick={() => setLang(l.code)} className={`relative overflow-hidden border p-4 text-left ${lang === l.code ? 'border-clay bg-paper' : 'border-rule bg-paper'}`}>
                <span aria-hidden className="pointer-events-none absolute -right-1 -top-2 font-serif text-5xl text-ink/[0.06]">{l.native.slice(0, 2)}</span>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-sans text-2xl font-bold" lang={l.code}>{l.native}</p>
                  {l.endangered && <span className="bg-leaf px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-white">Endangered</span>}
                </div>
                <p className="text-sm font-semibold text-ink/70">{l.name}</p>
                <p className="mt-1 text-sm leading-snug text-ink/75">{l.note}</p>
                <p className="mt-2 font-mono text-[11px] text-leaf">{count} {count === 1 ? 'memory' : 'memories'} · {kept} {kept === 1 ? 'word' : 'words'}</p>
              </button>
            );
          })}
        </div>

        <WordForm onAdd={add} />

        <div className="flex gap-2 overflow-x-auto pb-1">
          <Chip on={lang === 'all'} onClick={() => setLang('all')}>All words</Chip>
          {langs.map((l) => <Chip key={l.code} on={lang === l.code} onClick={() => setLang(l.code)}>{l.native}</Chip>)}
        </div>
        {words.length === 0 && <p className="border border-dashed border-rule bg-paper p-4 text-base">No words in this language yet. Add one a grandparent still says.</p>}
        <ul className="divide-y divide-rule border border-rule bg-paper">
          {words.map((g, i) => {
            const memory = g.memoryId ? memories.find((m) => m.id === g.memoryId) : undefined;
            return (
              <li key={g.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] tracking-[0.16em] text-ink/50">{String(i + 1).padStart(2, '0')}</p>
                    <p className="font-sans text-2xl font-bold leading-tight" lang={g.language}>{g.word}</p>
                    {g.phonetic && <p className="font-mono text-sm text-ink/70">{g.phonetic}</p>}
                  </div>
                  <span className="border border-rule px-2 py-0.5 text-xs font-semibold">{langNative(g.language)}</span>
                </div>
                <p className="mt-2 text-base leading-relaxed">{g.meaning}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                  {g.speaker && <span className="text-ink/60">Kept from {g.speaker}</span>}
                  {memory && <button onClick={() => { onOpen(memory.id); onClose(); }} className="font-semibold text-ink underline decoration-clay underline-offset-4">Open the memory</button>}
                  <button onClick={() => onChange(glossary.filter((x) => x.id !== g.id))} className="text-ink/60 underline">Remove</button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="border border-rule bg-paper px-3 py-3 text-center">
      <p className="font-serif text-2xl font-bold text-ink">{v}</p>
      <p className="text-[11px] font-semibold uppercase leading-tight tracking-wide text-ink/55">{k}</p>
    </div>
  );
}

function Chip({ children, on, onClick }: { children: string; on: boolean; onClick: () => void }) {
  return <button onClick={onClick} className={`min-h-[40px] shrink-0 border px-3 text-sm font-semibold ${on ? 'border-indigo bg-indigo text-white' : 'border-rule bg-paper text-ink'}`}>{children}</button>;
}

export function WordForm({ fixedLanguage, onAdd }: {
  fixedLanguage?: MemoryLang;
  onAdd: (draft: { word: string; phonetic: string; meaning: string; language: MemoryLang }) => boolean;
}) {
  const [word, setWord] = useState('');
  const [phonetic, setPhonetic] = useState('');
  const [meaning, setMeaning] = useState('');
  const [language, setLanguage] = useState<MemoryLang>(fixedLanguage ?? 'or');
  const [msg, setMsg] = useState('');
  return (
    <form className="space-y-2 border border-brass bg-sand p-4" onSubmit={(e) => {
      e.preventDefault();
      const ok = onAdd({ word, phonetic, meaning, language: fixedLanguage ?? language });
      if (!ok) { setMsg('Add the word and its English meaning. Duplicates are kept once.'); return; }
      setWord(''); setPhonetic(''); setMeaning(''); setMsg('Kept in the family glossary.');
    }}>
      <p className="font-serif text-lg font-bold">Add a word worth keeping</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <input value={word} onChange={(e) => setWord(e.target.value)} placeholder="Word, in their script" className="input" maxLength={80} aria-label="Word" />
        <input value={phonetic} onChange={(e) => setPhonetic(e.target.value)} placeholder="Pronunciation" className="input" maxLength={80} aria-label="Pronunciation" />
      </div>
      <input value={meaning} onChange={(e) => setMeaning(e.target.value)} placeholder="English meaning" className="input" maxLength={280} aria-label="English meaning" />
      {!fixedLanguage && (
        <select value={language} onChange={(e) => setLanguage(e.target.value as MemoryLang)} className="input" aria-label="Language of this word">
          <option value="or">Odia</option>
          <option value="kui">Kui</option>
          <option value="ho">Ho</option>
          <option value="hi">Hindi</option>
          <option value="kn">Kannada</option>
          <option value="en">English</option>
        </select>
      )}
      <button className="min-h-[48px] bg-indigo px-4 font-bold text-white">Keep this word</button>
      {msg && <p className="text-sm text-ink/70">{msg}</p>}
    </form>
  );
}

export function wordsForMemory(glossary: GlossaryEntry[], id: string) {
  return glossary.filter((g) => g.memoryId === id);
}
