import { useMemo, useState } from 'react';
import type { Generation, GlossaryEntry, Memory, MemoryLang, UiLang } from '../lib/types';
import { MEMORY_LANGS, t } from '../lib/i18n';
import { isLocked } from '../lib/util';
import SceneArt, { pickScene } from './SceneArt';
import { MemoryBadges } from './Badges';
import Timeline from './Timeline';
import VaultTransfer from './VaultTransfer';
import type { ImportResult } from '../lib/vaultFile';

export type VaultView = 'cards' | 'timeline';

type GenF = Generation | 'all';
type LangF = MemoryLang | 'all';

export default function Vault({ lang, memories, glossary, familyName, view, onView, onOpen, onRecord, onKeeper, onImported }: {
  lang: UiLang;
  memories: Memory[];
  glossary: GlossaryEntry[];
  familyName: string;
  view: VaultView;
  onView: (view: VaultView) => void;
  onOpen: (id: string) => void;
  onRecord: () => void;
  onKeeper: () => void;
  onImported: (result: ImportResult) => void;
}) {
  const [gen, setGen] = useState<GenF>('all');
  const [ml, setMl] = useState<LangF>('all');
  const [capsules, setCapsules] = useState(false);
  const list = useMemo(
    () => memories.filter((m) => (gen === 'all' || m.generation === gen) && (ml === 'all' || m.language === ml) && (!capsules || !!m.capsuleUnlock)),
    [memories, gen, ml, capsules],
  );
  const own = memories.filter((m) => !m.sample).length;

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-saffron/10 p-4 text-base ring-1 ring-saffron/30">
        <b>{own}</b> real {own === 1 ? 'memory' : 'memories'} recorded · cards marked <b>Sample memory</b> are demo stories to show how Smriti works.{' '}
        <button onClick={onRecord} className="font-bold text-sindoor underline">Record a real one →</button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => onView('cards')} className={`min-h-[44px] rounded-full px-4 text-base font-semibold ${view === 'cards' ? 'bg-sindoor text-parchment' : 'bg-white ring-1 ring-ink/15'}`}>Cards</button>
        <button onClick={() => onView('timeline')} className={`min-h-[44px] rounded-full px-4 text-base font-semibold ${view === 'timeline' ? 'bg-sindoor text-parchment' : 'bg-white ring-1 ring-ink/15'}`}>Family timeline</button>
        <button onClick={onKeeper} className="min-h-[44px] rounded-full bg-moss px-4 text-base font-semibold text-parchment">🪶 Language Keeper</button>
      </div>
      <VaultTransfer compact memories={memories} glossary={glossary} familyName={familyName} onImported={onImported} />
      <div className="space-y-2">
        <Chips value={gen} onChange={setGen} options={[['all', 'All generations'], ['grandparents', t(lang, 'grandparents')], ['parents', t(lang, 'parents')], ['youth', t(lang, 'youth')]]} />
        <Chips value={ml} onChange={setMl} options={[['all', 'All languages'], ...MEMORY_LANGS.map((l) => [l.code, l.keeper ? `🪶 ${l.native}` : l.native] as [LangF, string])]} />
        <button onClick={() => setCapsules((c) => !c)} className={`min-h-[44px] rounded-full px-4 text-base font-semibold ${capsules ? 'bg-ink text-parchment' : 'bg-white ring-1 ring-ink/15'}`}>⏳ Time capsules only</button>
      </div>
      {view === 'timeline' && <Timeline lang={lang} memories={list} onOpen={onOpen} />}
      {view === 'cards' && list.length === 0 && <p className="rounded-2xl bg-white/70 p-6 text-center text-lg">No memories match these filters yet.</p>}
      {view === 'cards' && <div className="grid gap-4 sm:grid-cols-2">
        {list.map((m) => {
          const locked = isLocked(m);
          return (
            <button key={m.id} onClick={() => onOpen(m.id)} className="overflow-hidden rounded-3xl bg-white text-left shadow-card ring-1 ring-ink/5 transition hover:-translate-y-0.5">
              <div className="relative">
                {m.photo && !locked ? <img src={m.photo} alt="" className="aspect-[5/3] w-full object-cover" /> : <SceneArt scene={locked ? 'letter' : m.scenes?.[0] ?? pickScene(m.transcript + m.translation + m.title, 0)} className={`aspect-[5/3] w-full ${locked ? 'opacity-40 grayscale' : ''}`} />}
                {locked && <span className="absolute inset-0 flex items-center justify-center text-5xl">🔒</span>}
              </div>
              <div className="space-y-2 p-4">
                <MemoryBadges m={m} />
                <h3 className="font-serif text-xl font-bold leading-snug">{m.title}</h3>
                {glossary.some((g) => g.memoryId === m.id) && <p className="text-xs font-semibold text-moss">{glossary.filter((g) => g.memoryId === m.id).length} words kept</p>}
                <p className="text-base text-ink/70">{m.speaker} · {t(lang, m.generation)}{m.place ? ` · ${m.place}` : ''}</p>
                {!locked && <p className="line-clamp-2 text-base text-ink/80">{m.translation || m.transcript}</p>}
              </div>
            </button>
          );
        })}
      </div>}
    </div>
  );
}

function Chips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {options.map(([v, label]) => (
        <button key={v} onClick={() => onChange(v)} className={`min-h-[44px] shrink-0 rounded-full px-4 text-base font-semibold ${value === v ? 'bg-sindoor text-parchment' : 'bg-white ring-1 ring-ink/15'}`}>{label}</button>
      ))}
    </div>
  );
}
