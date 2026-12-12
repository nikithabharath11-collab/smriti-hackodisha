import { useMemo, useState } from 'react';
import type { Generation, GlossaryEntry, Memory, MemoryLang, UiLang } from '../lib/types';
import { MEMORY_LANGS, t } from '../lib/i18n';
import { catalogNo, isLocked, scriptMark } from '../lib/util';
import SceneArt, { pickScene } from './SceneArt';
import { MemoryBadges } from './Badges';
import Icon from './Icons';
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
      <div className="border border-rule border-l-4 border-l-brass bg-paper px-4 py-3 text-base">
        <span className="font-mono text-xs text-ink/70">{String(own).padStart(2, '0')} recorded</span>
        <span className="mx-2 text-rule">/</span>
        Cards marked Sample are demonstration plates.{' '}
        <button onClick={onRecord} className="font-semibold text-ink underline decoration-clay decoration-2 underline-offset-4">Record a real one</button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => onView('cards')} className={`min-h-[44px] border px-4 text-base font-semibold ${view === 'cards' ? 'border-indigo bg-indigo text-white' : 'border-rule bg-paper text-ink'}`}>Cards</button>
        <button onClick={() => onView('timeline')} className={`min-h-[44px] border px-4 text-base font-semibold ${view === 'timeline' ? 'border-indigo bg-indigo text-white' : 'border-rule bg-paper text-ink'}`}>Family timeline</button>
        <button onClick={onKeeper} className="inline-flex min-h-[44px] items-center gap-2 border border-leaf bg-leaf px-4 text-base font-semibold text-white"><Icon name="leaf" className="h-4 w-4" /> Language Keeper</button>
      </div>
      <VaultTransfer compact memories={memories} glossary={glossary} familyName={familyName} onImported={onImported} />
      <div className="space-y-2">
        <Chips value={gen} onChange={setGen} options={[['all', 'All generations'], ['grandparents', t(lang, 'grandparents')], ['parents', t(lang, 'parents')], ['youth', t(lang, 'youth')]]} />
        <Chips value={ml} onChange={setMl} options={[['all', 'All languages'], ...MEMORY_LANGS.map((l) => [l.code, l.native] as [LangF, string])]} />
        <button onClick={() => setCapsules((c) => !c)} className={`inline-flex min-h-[44px] items-center gap-2 border px-4 text-base font-semibold ${capsules ? 'border-indigo bg-indigo text-white' : 'border-rule bg-paper text-ink'}`}><Icon name="clock" className="h-4 w-4" /> Time capsules only</button>
      </div>
      {view === 'timeline' && <Timeline lang={lang} memories={list} onOpen={onOpen} />}
      {view === 'cards' && list.length === 0 && <p className="border border-dashed border-rule bg-paper p-6 text-center text-lg">No memories match these filters yet.</p>}
      {view === 'cards' && <div className="grid gap-4 sm:grid-cols-2">
        {list.map((m) => {
          const locked = isLocked(m);
          return (
            <button key={m.id} onClick={() => onOpen(m.id)} className="card relative overflow-hidden text-left">
              <span aria-hidden className="pointer-events-none absolute right-3 top-2 z-10 font-serif text-3xl text-ink/[0.07]">{scriptMark(m.language)}</span>
              <div className="relative">
                {m.photo && !locked ? <img src={m.photo} alt="" className="aspect-[5/3] w-full object-cover" /> : <SceneArt scene={locked ? 'letter' : m.scenes?.[0] ?? pickScene(m.transcript + m.translation + m.title, 0)} className={`aspect-[5/3] w-full ${locked ? 'opacity-40 grayscale' : ''}`} />}
                {locked && <span className="absolute inset-0 flex items-center justify-center bg-indigo/35 text-white"><Icon name="lock" className="h-10 w-10" /></span>}
              </div>
              <div className="space-y-2 p-4">
                <p className="font-mono text-[11px] tracking-[0.18em] text-ink/60">{catalogNo(m.id)}</p>
                <MemoryBadges m={m} />
                <h3 className="font-serif text-xl font-bold leading-snug">{m.title}</h3>
                {glossary.some((g) => g.memoryId === m.id) && <p className="font-mono text-[11px] font-medium text-leaf">{glossary.filter((g) => g.memoryId === m.id).length} words kept</p>}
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
        <button key={v} onClick={() => onChange(v)} className={`min-h-[44px] shrink-0 border px-4 text-base font-semibold ${value === v ? 'border-indigo bg-indigo text-white' : 'border-rule bg-paper text-ink'}`}>{label}</button>
      ))}
    </div>
  );
}
