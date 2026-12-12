import type { Memory } from '../lib/types';
import { MEMORY_LANGS, langNative } from '../lib/i18n';
import { countdown, isLocked } from '../lib/util';
import Icon from './Icons';

export function SampleBadge() {
  return <span className="border border-brass px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink">Sample</span>;
}
export function RealVoiceBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 border border-leaf bg-leaf px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-white">
      <Icon name="mic" className="h-3.5 w-3.5" /> Real voice only — no cloning
    </span>
  );
}
export function MemoryBadges({ m }: { m: Memory }) {
  const keeper = MEMORY_LANGS.find((l) => l.code === m.language)?.keeper;
  return (
    <div className="flex flex-wrap gap-1.5 text-xs">
      <span className="border border-rule bg-sand px-2 py-0.5 font-semibold text-ink">{langNative(m.language)}</span>
      {keeper && <span className="inline-flex items-center gap-1 bg-leaf px-2 py-0.5 font-semibold text-white"><Icon name="leaf" className="h-3.5 w-3.5" /> Language Keeper</span>}
      {m.capsuleUnlock && (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 font-semibold ${isLocked(m) ? 'bg-indigo text-white' : 'border border-brass bg-brass/15 text-ink'}`}>
          <Icon name="clock" className="h-3.5 w-3.5" /> {isLocked(m) ? countdown(m.capsuleUnlock) : 'Time capsule opened'}
        </span>
      )}
      {m.hasAudio && <span className="inline-flex items-center gap-1 border border-leaf px-2 py-0.5 font-semibold text-leaf"><Icon name="mic" className="h-3.5 w-3.5" /> Real voice</span>}
      {m.sample && <SampleBadge />}
    </div>
  );
}
