import type { Memory, UiLang } from '../lib/types';
import { t } from '../lib/i18n';
import { catalogNo, isLocked, scriptMark } from '../lib/util';
import SceneArt, { pickScene } from './SceneArt';
import { MemoryBadges } from './Badges';
import Icon from './Icons';

const ERAS: { id: string; title: string; kicker: string; match: (m: Memory) => boolean }[] = [
  { id: 'grandparents', title: 'Grandparents', kicker: 'The first shelf of the chronicle', match: (m) => !m.capsuleUnlock && m.generation === 'grandparents' },
  { id: 'parents', title: 'Parents', kicker: 'The bridge generation', match: (m) => !m.capsuleUnlock && m.generation === 'parents' },
  { id: 'youth', title: 'Children', kicker: 'What the young ones keep now', match: (m) => !m.capsuleUnlock && m.generation === 'youth' },
  { id: 'future', title: 'Future time capsules', kicker: 'Sealed for a day that has not arrived', match: (m) => !!m.capsuleUnlock },
];

export default function Timeline({ lang, memories, onOpen }: { lang: UiLang; memories: Memory[]; onOpen: (id: string) => void }) {
  return (
    <ol className="relative space-y-8 border-l border-brass pl-5 sm:pl-8">
      {ERAS.map((era, eraIndex) => {
        const items = memories.filter(era.match);
        return (
          <li key={era.id} className="relative">
            <span className="absolute -left-[1.4rem] top-1.5 h-2.5 w-2.5 border border-brass bg-khadi sm:-left-[2.15rem]" aria-hidden />
            <p className="font-mono text-[11px] tracking-[0.18em] text-ink/60">{String(eraIndex + 1).padStart(2, '0')} — {era.kicker}</p>
            <h3 className="font-serif text-2xl font-bold">{era.title}</h3>
            {era.id !== 'future' && <p className="text-sm text-ink/50">{t(lang, era.id === 'youth' ? 'youth' : era.id)}</p>}
            {items.length === 0 ? (
              <p className="mt-2 border border-dashed border-rule bg-paper p-4 text-base text-ink/70">This shelf is waiting for a voice.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {items.map((m) => {
                  const locked = isLocked(m);
                  return (
                    <button key={m.id} onClick={() => onOpen(m.id)} className="card relative flex w-full gap-3 overflow-hidden p-3 text-left">
                      <span aria-hidden className="pointer-events-none absolute right-2 top-1 font-serif text-2xl text-ink/[0.07]">{scriptMark(m.language)}</span>
                      <div className="relative h-20 w-24 shrink-0 overflow-hidden border border-rule">
                        {m.photo && !locked ? <img src={m.photo} alt="" className="h-full w-full object-cover" /> : <SceneArt scene={locked ? 'letter' : m.scenes?.[0] ?? pickScene(m.title, 0)} className="h-full w-full" />}
                        {locked && <span className="absolute inset-0 flex items-center justify-center bg-indigo/40 text-white"><Icon name="lock" className="h-6 w-6" /></span>}
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] tracking-[0.16em] text-ink/60">{catalogNo(m.id)}</p>
                        <MemoryBadges m={m} />
                        <p className="mt-1 font-serif text-lg font-bold leading-snug">{m.title}</p>
                        <p className="truncate text-sm text-ink/65">{m.speaker}{m.place ? ` · ${m.place}` : ''}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
