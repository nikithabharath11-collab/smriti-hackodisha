import type { Memory, UiLang } from '../lib/types';
import { t } from '../lib/i18n';
import { isLocked } from '../lib/util';
import SceneArt, { pickScene } from './SceneArt';
import { MemoryBadges } from './Badges';

const ERAS: { id: string; title: string; kicker: string; match: (m: Memory) => boolean }[] = [
  { id: 'grandparents', title: 'Grandparents', kicker: 'The first shelf of the chronicle', match: (m) => !m.capsuleUnlock && m.generation === 'grandparents' },
  { id: 'parents', title: 'Parents', kicker: 'The bridge generation', match: (m) => !m.capsuleUnlock && m.generation === 'parents' },
  { id: 'youth', title: 'Children', kicker: 'What the young ones keep now', match: (m) => !m.capsuleUnlock && m.generation === 'youth' },
  { id: 'future', title: 'Future time capsules', kicker: 'Sealed for a day that has not arrived', match: (m) => !!m.capsuleUnlock },
];

export default function Timeline({ lang, memories, onOpen }: { lang: UiLang; memories: Memory[]; onOpen: (id: string) => void }) {
  return (
    <ol className="relative space-y-8 border-l-2 border-sindoor/40 pl-5 sm:pl-8">
      {ERAS.map((era) => {
        const items = memories.filter(era.match);
        return (
          <li key={era.id} className="relative">
            <span className="absolute -left-[1.65rem] top-1 flex h-5 w-5 items-center justify-center rounded-full bg-sindoor ring-4 ring-parchment sm:-left-[2.4rem]" aria-hidden />
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-sindoor">{era.kicker}</p>
            <h3 className="font-serif text-2xl font-bold">{era.title}</h3>
            {era.id !== 'future' && <p className="text-sm text-ink/50">{t(lang, era.id === 'youth' ? 'youth' : era.id)}</p>}
            {items.length === 0 ? (
              <p className="mt-2 rounded-2xl bg-white/70 p-4 text-base text-ink/70">This shelf is waiting for a voice.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {items.map((m) => {
                  const locked = isLocked(m);
                  return (
                    <button key={m.id} onClick={() => onOpen(m.id)} className="flex w-full gap-3 overflow-hidden rounded-2xl bg-white p-3 text-left shadow-card ring-1 ring-ink/5">
                      <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl">
                        {m.photo && !locked ? <img src={m.photo} alt="" className="h-full w-full object-cover" /> : <SceneArt scene={locked ? 'letter' : m.scenes?.[0] ?? pickScene(m.title, 0)} className="h-full w-full" />}
                        {locked && <span className="absolute inset-0 flex items-center justify-center bg-ink/30 text-2xl">🔒</span>}
                      </div>
                      <div className="min-w-0">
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
