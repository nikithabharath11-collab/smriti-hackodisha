import { useCallback, useEffect, useState } from 'react';
import type { Memory, Settings, UiLang } from './lib/types';
import { UI_LANGS, t } from './lib/i18n';
import { deleteMemoryData, loadMemories, resetSamples, saveMemories, sortMemories } from './lib/db';
import { loadSettings, storeSettings } from './lib/settings';
import Recorder from './components/Recorder';
import Vault from './components/Vault';
import AskGrandma from './components/AskGrandma';
import Memoir from './components/Memoir';
import Storybook from './components/Storybook';
import QRCard from './components/QRCard';
import SettingsModal from './components/SettingsModal';

type Tab = 'record' | 'vault' | 'ask' | 'memoir';
const LANG_KEY = 'smriti.uiLang';

export default function App() {
  const [lang, setLang] = useState<UiLang>(() => (localStorage.getItem(LANG_KEY) as UiLang) || 'en');
  const [tab, setTab] = useState<Tab>('vault');
  const [memories, setMemories] = useState<Memory[]>([]);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [openId, setOpenId] = useState<string | null>(null);
  const [qrId, setQrId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState<string>();

  useEffect(() => {
    loadMemories().then((list) => {
      setMemories(list);
      const deep = new URLSearchParams(window.location.search).get('memory');
      if (deep && list.some((m) => m.id === deep)) setOpenId(deep);
      else if (deep) setToast('That memory is not on this device yet — memories are stored privately on the phone that recorded them.');
    });
  }, []);
  useEffect(() => { localStorage.setItem(LANG_KEY, lang); document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { if (toast) { const id = setTimeout(() => setToast(undefined), 4500); return () => clearTimeout(id); } }, [toast]);

  const persist = useCallback((list: Memory[]) => { const s = sortMemories(list); setMemories(s); saveMemories(s); }, []);

  const openMemory = (id: string | null) => {
    setOpenId(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('memory', id); else url.searchParams.delete('memory');
    window.history.replaceState(null, '', url);
  };

  const open = memories.find((m) => m.id === openId);
  const qrMem = memories.find((m) => m.id === qrId);
  const tabs: [Tab, string, string][] = [['record', '🎙', t(lang, 'record')], ['vault', '🏺', t(lang, 'vault')], ['ask', '🔎', t(lang, 'ask')], ['memoir', '📖', t(lang, 'memoir')]];

  return (
    <div className="min-h-screen pb-28">
      <header className="no-print sticky top-0 z-30 border-b border-ink/10 bg-parchment/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <img src="/icon.svg" alt="" className="h-10 w-10" />
            <div>
              <h1 className="font-serif text-2xl font-bold leading-none text-sindoor">Smriti</h1>
              <p className="hidden text-xs text-ink/60 sm:block">{t(lang, 'tagline')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select value={lang} onChange={(e) => setLang(e.target.value as UiLang)} aria-label="Language" className="min-h-[44px] rounded-xl border border-ink/20 bg-white px-2 text-base font-semibold">
              {UI_LANGS.map((l) => <option key={l.code} value={l.code}>{l.native}</option>)}
            </select>
            <button onClick={() => setShowSettings(true)} aria-label={t(lang, 'settings')} className="h-11 w-11 rounded-xl bg-ink text-xl text-parchment">⚙</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-5">
        <p className="no-print mb-4 font-serif text-lg italic text-ink/70 sm:hidden">{t(lang, 'tagline')}</p>
        {tab === 'record' && <Recorder lang={lang} settings={settings} onSaved={(m) => { persist([m, ...memories]); setToast(t(lang, 'saved')); setTab('vault'); openMemory(m.id); }} />}
        {tab === 'vault' && <Vault lang={lang} memories={memories} onOpen={openMemory} onRecord={() => setTab('record')} />}
        {tab === 'ask' && <AskGrandma lang={lang} memories={memories} settings={settings} onOpen={openMemory} onEmbedded={(l) => persist(l)} />}
        {tab === 'memoir' && <Memoir memories={memories} familyName={settings.familyName} />}
      </main>

      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-parchment/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid max-w-3xl grid-cols-4">
          {tabs.map(([k, icon, label]) => (
            <button key={k} onClick={() => setTab(k)} className={`flex min-h-[68px] flex-col items-center justify-center gap-0.5 text-sm font-semibold ${tab === k ? 'text-sindoor' : 'text-ink/60'}`} aria-current={tab === k}>
              <span className={`text-2xl ${k === 'record' ? 'flex h-11 w-11 items-center justify-center rounded-full bg-sindoor text-parchment' : ''}`}>{icon}</span>
              <span className="leading-tight">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {open && (
        <Storybook m={open} onClose={() => { window.speechSynthesis?.cancel(); openMemory(null); }} onQr={() => setQrId(open.id)}
          onDelete={() => { deleteMemoryData(open.id); persist(memories.filter((x) => x.id !== open.id)); openMemory(null); }} />
      )}
      {qrMem && <QRCard m={qrMem} onClose={() => setQrId(null)} />}
      {showSettings && (
        <SettingsModal settings={settings} onClose={() => setShowSettings(false)}
          onSave={(s) => { setSettings(s); storeSettings(s); setToast('Settings saved on this device'); }}
          onResetSamples={async () => { setMemories(await resetSamples(memories)); setToast('Sample memories restored'); }} />
      )}
      {toast && <div className="no-print fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-2xl bg-ink p-4 text-center text-lg text-parchment shadow-2xl" role="status">{toast}</div>}
    </div>
  );
}
