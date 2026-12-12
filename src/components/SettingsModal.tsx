import { useState } from 'react';
import type { GlossaryEntry, Memory, ProviderMode, Settings } from '../lib/types';
import { PRUNE_PUBLIC_BASE } from '../lib/settings';
import type { ImportResult } from '../lib/vaultFile';
import Icon from './Icons';
import PruneMeter from './PruneMeter';
import VaultTransfer from './VaultTransfer';

const MODES: { id: ProviderMode; title: string; body: string }[] = [
  { id: 'proxy', title: 'Server Proxy (Zero-Setup)', body: 'Netlify holds the Prune, Gemini, and Sarvam keys. This phone sends no secrets. If the site has none, Smriti stays fully on-device.' },
  { id: 'prune', title: 'Prune API', body: `Your own Prune key calls ${PRUNE_PUBLIC_BASE}. Savings show in the meter below. The key stays in this browser.` },
  { id: 'direct', title: 'Direct Gemini & Sarvam', body: 'Personal keys go straight to Google and Sarvam. They never go through Prune, and they never leave this browser except to those providers.' },
];

export default function SettingsModal({ settings, memories, glossary, onSave, onClose, onResetSamples, onImported, onReopenTour }: {
  settings: Settings;
  memories: Memory[];
  glossary: GlossaryEntry[];
  onSave: (s: Settings) => void;
  onClose: () => void;
  onResetSamples: () => void;
  onImported: (result: ImportResult) => void;
  onReopenTour: () => void;
}) {
  const [s, setS] = useState(settings);
  const up = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: e.target.value });
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Settings">
      <div className="mx-auto max-w-lg space-y-4 border border-rule bg-khadi p-6">
        <div className="flex items-center justify-between border-b border-rule pb-3">
          <div>
            <p className="kicker">Catalog</p>
            <h2 className="font-serif text-2xl font-bold">Settings</h2>
          </div>
          <button onClick={onClose} className="flex h-12 w-12 items-center justify-center border border-indigo bg-indigo text-white" aria-label="Close"><Icon name="close" /></button>
        </div>
        <p className="border border-leaf/40 bg-leaf/10 p-3 text-base">Everything works without keys. Keys you paste stay <b>only in this browser</b>. Server keys stay on Netlify and are never written into the app.</p>

        <label className="block">
          <span className="font-semibold">Family name (for the memoir cover)</span>
          <input value={s.familyName} onChange={up('familyName')} maxLength={60} className="input mt-1" />
        </label>

        <fieldset className="space-y-2">
          <legend className="font-semibold">How Smriti reaches AI</legend>
          {MODES.map((mode) => (
            <label key={mode.id} className={`block cursor-pointer border p-3 ${s.provider === mode.id ? 'border-clay bg-paper' : 'border-rule bg-paper/60'}`}>
              <span className="flex items-start gap-2">
                <input type="radio" name="provider" className="mt-1 h-5 w-5 accent-[#16263B]" checked={s.provider === mode.id} onChange={() => setS({ ...s, provider: mode.id })} />
                <span>
                  <span className="block font-bold">{mode.title}</span>
                  <span className="block text-sm text-ink/70">{mode.body}</span>
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        {s.provider === 'prune' && (
          <label className="block">
            <span className="font-semibold">Prune API key</span>{' '}
            <a className="text-sm text-ink underline decoration-brass" href="https://app.withprune.com" target="_blank" rel="noreferrer">dashboard</a>
            <input type="password" autoComplete="off" spellCheck={false} value={s.pruneKey} onChange={up('pruneKey')} placeholder="prune_…" className="input mt-1" />
            <span className="text-sm text-ink/60">Base URL {PRUNE_PUBLIC_BASE}. If the browser cannot reach Prune directly, Smriti relays this one request through the Netlify function and does not store the key there.</span>
          </label>
        )}
        {s.provider === 'direct' && (
          <>
            <label className="block">
              <span className="font-semibold">Sarvam AI API key</span>{' '}
              <a className="text-sm text-ink underline decoration-brass" href="https://dashboard.sarvam.ai/" target="_blank" rel="noreferrer">get one</a>
              <input type="password" autoComplete="off" spellCheck={false} value={s.sarvamKey} onChange={up('sarvamKey')} placeholder="sk_…" className="input mt-1" />
              <span className="text-sm text-ink/60">Speech-to-text for Odia, Hindi, Kannada and English (saarika). Kui and Ho are typed by hand, on purpose.</span>
            </label>
            <label className="block">
              <span className="font-semibold">Gemini API key</span>{' '}
              <a className="text-sm text-ink underline decoration-brass" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">get one</a>
              <input type="password" autoComplete="off" spellCheck={false} value={s.geminiKey} onChange={up('geminiKey')} placeholder="AIza…" className="input mt-1" />
              <span className="text-sm text-ink/60">Follow-up questions, translation, and semantic Ask Grandma search.</span>
            </label>
          </>
        )}
        {s.provider === 'proxy' && (
          <p className="border border-rule bg-paper p-3 text-sm text-ink/70">
            On Netlify, set <b>PRUNE_API_KEY</b> (preferred) or <b>GEMINI_API_KEY</b>, optional <b>PRUNE_BASE_URL</b> (defaults to {PRUNE_PUBLIC_BASE}), and <b>SARVAM_API_KEY</b> for transcription. When a key is missing or the provider turns it away, Smriti keeps <b>on-device archive search</b>, the built-in interviewer, and typed captions.
          </p>
        )}
        <label className="block">
          <span className="font-semibold">Gemini model</span>
          <input value={s.geminiModel} onChange={up('geminiModel')} maxLength={64} className="input mt-1" />
        </label>

        <PruneMeter provider={s.provider} />

        <div className="border border-rule bg-paper p-4">
          <h3 className="font-serif text-xl font-bold">Family vault</h3>
          <p className="mb-2 text-sm text-ink/65">One file for the next generation. Import adds what this phone does not already have.</p>
          <VaultTransfer memories={memories} glossary={glossary} familyName={s.familyName} onImported={onImported} />
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={() => { onSave(s); onClose(); }} className="min-h-[52px] flex-1 bg-clay text-lg font-bold text-white">Save</button>
          <button onClick={() => setS({ ...s, sarvamKey: '', geminiKey: '', pruneKey: '' })} className="min-h-[52px] border border-rule bg-paper px-4">Clear keys</button>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <button onClick={onResetSamples} className="text-sm text-ink/60 underline">Restore the sample family memories</button>
          <button onClick={onReopenTour} className="text-sm text-ink/60 underline">Show the judge quick start</button>
        </div>
      </div>
    </div>
  );
}
