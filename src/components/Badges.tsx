import type { Memory } from '../lib/types';
import { MEMORY_LANGS, langNative } from '../lib/i18n';
import { countdown, isLocked } from '../lib/util';

export function SampleBadge() {
  return <span className="rounded-full bg-saffron/15 px-2 py-0.5 text-xs font-semibold text-saffron ring-1 ring-saffron/40">Sample memory</span>;
}
export function RealVoiceBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-moss/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-moss ring-1 ring-moss/40">
      ● Real Voice Only — No Voice Cloning
    </span>
  );
}
export function MemoryBadges({ m }: { m: Memory }) {
  const keeper = MEMORY_LANGS.find((l) => l.code === m.language)?.keeper;
  return (
    <div className="flex flex-wrap gap-1.5 text-xs">
      <span className="rounded-full bg-ink/5 px-2 py-0.5 font-semibold text-ink">{langNative(m.language)}</span>
      {keeper && <span className="rounded-full bg-sindoor px-2 py-0.5 font-semibold text-parchment">Language Keeper</span>}
      {m.capsuleUnlock && (
        <span className={`rounded-full px-2 py-0.5 font-semibold ${isLocked(m) ? 'bg-ink text-parchment' : 'bg-saffron/20 text-ink'}`}>
          ⏳ {isLocked(m) ? countdown(m.capsuleUnlock) : 'Time capsule opened'}
        </span>
      )}
      {m.hasAudio && <span className="rounded-full bg-moss/15 px-2 py-0.5 font-semibold text-moss">🎙 Real voice</span>}
      {m.sample && <SampleBadge />}
    </div>
  );
}
