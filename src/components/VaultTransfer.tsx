import { useRef, useState } from 'react';
import type { GlossaryEntry, Memory } from '../lib/types';
import { buildVaultFile, downloadVault, importVault, type ImportResult } from '../lib/vaultFile';
import Icon from './Icons';

export default function VaultTransfer({ memories, glossary, familyName, onImported, compact }: {
  memories: Memory[];
  glossary: GlossaryEntry[];
  familyName: string;
  onImported: (result: ImportResult) => void;
  compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function onExport() {
    setBusy(true);
    setMsg('');
    try {
      downloadVault(await buildVaultFile(memories, glossary, familyName));
      setMsg('Vault downloaded. Keep the .json with the family — it holds the words, photos, and audio.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not export the vault.');
    }
    setBusy(false);
  }

  async function onFile(file: File) {
    if (file.size > 25_000_000) { setMsg('That file is larger than 25 MB.'); return; }
    if (!file.name.endsWith('.json') && file.type && file.type !== 'application/json') { setMsg('Choose a Smriti .json vault file.'); return; }
    setBusy(true);
    try {
      const text = await file.text();
      let parsed: unknown;
      try { parsed = JSON.parse(text) as unknown; } catch { throw new Error('That file is not valid JSON.'); }
      const result = await importVault(parsed, memories, glossary, familyName);
      onImported(result);
      setMsg(`Added ${result.added} ${result.added === 1 ? 'memory' : 'memories'}, kept ${result.skipped} already here${result.glossaryAdded ? `, and ${result.glossaryAdded} words` : ''}.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not read that vault file.');
    }
    setBusy(false);
    if (input.current) input.current.value = '';
  }

  return (
    <div className={compact ? 'flex flex-wrap gap-2' : 'space-y-2'}>
      <button type="button" disabled={busy} onClick={onExport} className="inline-flex min-h-[48px] items-center gap-2 bg-leaf px-4 text-base font-bold text-white"><Icon name="download" className="h-4 w-4" /> Export Family Vault</button>
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className="inline-flex min-h-[48px] items-center gap-2 border border-rule bg-paper px-4 text-base font-bold"><Icon name="upload" className="h-4 w-4" /> Import Family Vault</button>
      <input ref={input} type="file" accept="application/json,.json" className="hidden" aria-label="Import a Smriti vault JSON file" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); }} />
      {!compact && <p className="text-sm text-ink/65">A portable .json of every memory, photo, and recording. Import merges into this phone and never overwrites a memory that is already here.</p>}
      {msg && <p className={compact ? 'w-full text-sm text-ink/70' : 'text-sm text-ink/70'}>{msg}</p>}
    </div>
  );
}
