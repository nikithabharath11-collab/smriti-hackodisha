import { useCallback, useEffect, useState } from 'react';
import type { GlossaryEntry, Memory, Settings, UiLang } from './lib/types';
import { UI_LANGS, t } from './lib/i18n';
import { deleteMemoryData, loadMemories, resetSamples, saveAudio, saveMemories, sortMemories } from './lib/db';
import { ensureGlossary, saveGlossary } from './lib/glossary';
import { loadSettings, storeSettings } from './lib/settings';
import { resolveIncomingShare, type GuestMemory } from './lib/shareClient';
import type { ImportResult } from './lib/vaultFile';
import Recorder from './components/Recorder';
import Vault, { type VaultView } from './components/Vault';
import AskGrandma from './components/AskGrandma';
import Memoir from './components/Memoir';
import Storybook from './components/Storybook';
import QRCard from './components/QRCard';
import SettingsModal from './components/SettingsModal';
import LanguageKeeper from './components/LanguageKeeper';
import JudgeTour, { dismissTour, reopenTour, tourDismissed } from './components/JudgeTour';
import { PruneChip } from './components/PruneMeter';
import Icon, { type IconName } from './components/Icons';

type Tab = 'record' | 'vault' | 'ask' | 'memoir';
const LANG_KEY = 'smriti.uiLang';

export default function App() {
  const [lang, setLang] = useState<UiLang>(() => (localStorage.getItem(LANG_KEY) as UiLang) || 'en');
  const [tab, setTab] = useState<Tab>('vault');
  const [memories, setMemories] = useState<Memory[]>([]);
  const [glossary, setGlossary] = useState<GlossaryEntry[]>([]);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [openId, setOpenId] = useState<string | null>(null);
  const [guest, setGuest] = useState<GuestMemory | null>(null);
  const [qrId, setQrId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showKeeper, setShowKeeper] = useState(false);
  const [showTour, setShowTour] = useState(() => !tourDismissed());
  const [vaultView, setVaultView] = useState<VaultView>('cards');
  const [askSeed, setAskSeed] = useState('');
  const [askKey, setAskKey] = useState(0);
  const [toast, setToast] = useState<string>();

  useEffect(() => {
    let alive = true;
    (async () => {
      const [list, words] = await Promise.all([loadMemories(), ensureGlossary()]);
      if (!alive) return;
      setMemories(list);
      setGlossary(words);
      const params = new URLSearchParams(window.location.search);
      const shareId = params.get('share');
      const memoryId = params.get('memory');
      const hasPocket = window.location.hash.includes('s=');
      if (shareId || hasPocket) {
        const incoming = await resolveIncomingShare(shareId);
        if (!alive) return;
        if (incoming) {
          if (!list.some((m) => m.id === incoming.memory.id)) setGuest(incoming);
          setOpenId(incoming.memory.id);
          return;
        }
        setToast('This share link could not be opened. If it was a pocket QR, the code may have been damaged.');
        return;
      }
      if (memoryId && list.some((m) => m.id === memoryId)) { setOpenId(memoryId); return; }
      if (memoryId) {
        const incoming = await resolveIncomingShare(memoryId);
        if (!alive) return;
        if (incoming) {
          if (!list.some((m) => m.id === incoming.memory.id)) setGuest(incoming);
          setOpenId(incoming.memory.id);
          return;
        }
        setToast('That memory is not on this device yet. A shared QR card carries the words inside the code itself.');
      }
    })().catch(() => { if (alive) setToast('Smriti could not open the family vault on this phone.'); });
    return () => { alive = false; };
  }, []);

  useEffect(() => { localStorage.setItem(LANG_KEY, lang); document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { if (toast) { const id = setTimeout(() => setToast(undefined), 4500); return () => clearTimeout(id); } }, [toast]);

  const persist = useCallback((list: Memory[]) => { const s = sortMemories(list); setMemories(s); void saveMemories(s); }, []);
  const writeGlossary = useCallback((next: GlossaryEntry[]) => { setGlossary(next); void saveGlossary(next); }, []);

  const openMemory = (id: string | null) => {
    setOpenId(id);
    const url = new URL(window.location.href);
    url.searchParams.delete('share');
    url.hash = '';
    if (!id) {
      setGuest(null);
      url.searchParams.delete('memory');
    } else {
      url.searchParams.set('memory', id);
      setGuest((current) => (current && current.memory.id === id ? current : null));
    }
    window.history.replaceState(null, '', url);
  };

  async function keepGuest() {
    if (!guest) return;
    if (memories.some((m) => m.id === guest.memory.id)) { setToast('Already in this vault'); return; }
    try {
      if (guest.memory.audioDataUrl) {
        const res = await fetch(guest.memory.audioDataUrl);
        await saveAudio(guest.memory.id, await res.blob());
      }
      const stored: Memory = { ...guest.memory };
      delete stored.audioDataUrl;
      persist([stored, ...memories]);
      setGuest(null);
      setToast('Kept in this family vault');
    } catch {
      setToast('Could not keep that recording. The words are still on screen.');
    }
  }

  function onImported(result: ImportResult) {
    setMemories(result.memories);
    setGlossary(result.glossary);
    if (result.familyName && result.familyName !== settings.familyName) {
      const next = { ...settings, familyName: result.familyName };
      setSettings(next);
      storeSettings(next);
    }
    setToast(`Vault merged: ${result.added} added, ${result.skipped} already kept.`);
  }

  const localOpen = memories.find((m) => m.id === openId);
  const open = localOpen ?? (guest && guest.memory.id === openId ? guest.memory : undefined);
  const shared = !localOpen && guest && guest.memory.id === openId ? guest : undefined;
  const qrMem = memories.find((m) => m.id === qrId) ?? (guest && guest.memory.id === qrId ? guest.memory : undefined);
  const tabs: [Tab, IconName, string][] = [['record', 'mic', t(lang, 'record')], ['vault', 'archive', t(lang, 'vault')], ['ask', 'search', t(lang, 'ask')], ['memoir', 'book', t(lang, 'memoir')]];

  return (
    <div className="min-h-screen pb-28">
      <header className="no-print sticky top-0 z-30 border-b border-brass/50 bg-indigo text-khadi">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-3">
            <img src="/icon.svg" alt="" className="h-10 w-10 border border-brass/70" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-brass">Family archive</p>
              <h1 className="font-serif text-2xl font-bold leading-none text-white">Smriti</h1>
              <p className="hidden text-xs text-khadi/75 sm:block">{t(lang, 'tagline')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <PruneChip />
            <button onClick={() => setShowKeeper(true)} aria-label="Language Keeper" className="flex h-11 w-11 items-center justify-center border border-khadi/30 text-khadi"><Icon name="leaf" /></button>
            <select value={lang} onChange={(e) => setLang(e.target.value as UiLang)} aria-label="Language" className="min-h-[44px] max-w-[34vw] border border-khadi/30 bg-indigo px-2 text-base font-semibold text-white sm:max-w-none">
              {UI_LANGS.map((l) => <option key={l.code} value={l.code}>{l.native}</option>)}
            </select>
            <button onClick={() => setShowSettings(true)} aria-label={t(lang, 'settings')} className="flex h-11 w-11 items-center justify-center border border-khadi/30 text-khadi"><Icon name="settings" /></button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 py-5">
        <p className="no-print font-serif text-lg italic text-ink/70 sm:hidden">{t(lang, 'tagline')}</p>
        {showTour && (
          <JudgeTour
            onDismiss={() => { dismissTour(); setShowTour(false); }}
            onOdia={() => { setTab('vault'); openMemory('sample-pakhala'); }}
            onKui={() => { setTab('vault'); openMemory('sample-kui-lullaby'); }}
            onAsk={() => { setAskSeed('How did Dadi make Pakhala?'); setAskKey((n) => n + 1); setTab('ask'); }}
            onTimeline={() => { setVaultView('timeline'); setTab('vault'); }}
            onQr={() => setQrId('sample-pakhala')}
          />
        )}
        {tab === 'record' && <Recorder lang={lang} settings={settings} onSaved={(m) => { persist([m, ...memories]); setToast(t(lang, 'saved')); setTab('vault'); openMemory(m.id); }} />}
        {tab === 'vault' && (
          <Vault lang={lang} memories={memories} glossary={glossary} familyName={settings.familyName} view={vaultView} onView={setVaultView}
            onOpen={openMemory} onRecord={() => setTab('record')} onKeeper={() => setShowKeeper(true)} onImported={onImported} />
        )}
        {tab === 'ask' && <AskGrandma lang={lang} memories={memories} settings={settings} onOpen={openMemory} onEmbedded={(l) => persist(l)} seed={askSeed} seedKey={askKey} />}
        {tab === 'memoir' && <Memoir memories={memories} familyName={settings.familyName} />}
      </main>

      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-khadi pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-3xl grid-cols-4">
          {tabs.map(([k, icon, label]) => (
            <button key={k} onClick={() => setTab(k)} className={`flex min-h-[68px] flex-col items-center justify-center gap-1 border-t-2 text-xs font-semibold uppercase tracking-wide ${tab === k ? 'border-clay text-ink' : 'border-transparent text-ink/70'}`} aria-current={tab === k}>
              <span className={k === 'record' ? 'flex h-10 w-10 items-center justify-center rounded-full bg-clay text-white ring-2 ring-brass/80 ring-offset-2 ring-offset-khadi' : ''}>
                <Icon name={icon} className="h-5 w-5" />
              </span>
              <span className="leading-tight">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {open && (
        <Storybook m={open} glossary={glossary} onAddWord={(entry) => writeGlossary([...glossary, entry])}
          shared={shared ? { mode: shared.mode, kept: false, onKeep: () => void keepGuest() } : undefined}
          onClose={() => { window.speechSynthesis?.cancel(); openMemory(null); }} onQr={() => setQrId(open.id)}
          onDelete={localOpen && !localOpen.sample ? () => { deleteMemoryData(open.id); persist(memories.filter((x) => x.id !== open.id)); openMemory(null); } : undefined} />
      )}
      {qrMem && <QRCard m={qrMem} onClose={() => setQrId(null)} />}
      {showKeeper && (
        <LanguageKeeper memories={memories} glossary={glossary} onChange={writeGlossary} onOpen={openMemory} onClose={() => setShowKeeper(false)} />
      )}
      {showSettings && (
        <SettingsModal settings={settings} memories={memories} glossary={glossary} onClose={() => setShowSettings(false)}
          onSave={(s) => { setSettings(s); storeSettings(s); setToast('Settings saved on this device'); }}
          onResetSamples={async () => { setMemories(await resetSamples(memories)); setToast('Sample memories restored'); }}
          onImported={onImported}
          onReopenTour={() => { reopenTour(); setShowTour(true); setShowSettings(false); setTab('vault'); }} />
      )}
      {toast && <div className="no-print fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md border border-brass bg-indigo p-4 text-center text-lg text-white" role="status">{toast}</div>}
    </div>
  );
}
