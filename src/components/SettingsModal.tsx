import { useState } from 'react';
import type { Settings } from '../lib/types';

export default function SettingsModal({ settings, onSave, onClose, onResetSamples }: { settings: Settings; onSave: (s: Settings) => void; onClose: () => void; onResetSamples: () => void }) {
  const [s, setS] = useState(settings);
  const up = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: e.target.value });
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Settings">
      <div className="mx-auto max-w-lg space-y-4 rounded-[28px] bg-parchment p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-bold">Settings</h2>
          <button onClick={onClose} className="h-12 w-12 rounded-full bg-ink text-2xl text-parchment" aria-label="Close">×</button>
        </div>
        <p className="rounded-2xl bg-moss/10 p-3 text-base">Everything works without keys. Free keys add AI superpowers. Keys stay <b>only in this browser</b> (localStorage) and go straight to the provider — never to our code or git.</p>
        <label className="block">
          <span className="font-semibold">Family name (for the memoir cover)</span>
          <input value={s.familyName} onChange={up('familyName')} className="input mt-1" />
        </label>
        <label className="block">
          <span className="font-semibold">Sarvam AI API key</span> <a className="text-sm text-sindoor underline" href="https://dashboard.sarvam.ai/" target="_blank" rel="noreferrer">get one</a>
          <input type="password" autoComplete="off" value={s.sarvamKey} onChange={up('sarvamKey')} placeholder="sk_…" className="input mt-1" />
          <span className="text-sm text-ink/60">Speech-to-text for Odia, Hindi, Kannada & English (saarika).</span>
        </label>
        <label className="block">
          <span className="font-semibold">Gemini API key</span> <a className="text-sm text-sindoor underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">get one</a>
          <input type="password" autoComplete="off" value={s.geminiKey} onChange={up('geminiKey')} placeholder="AIza…" className="input mt-1" />
          <span className="text-sm text-ink/60">Adaptive interviewer follow-ups, translation and semantic “Ask Grandma” search.</span>
        </label>
        <label className="block">
          <span className="font-semibold">Gemini model</span>
          <input value={s.geminiModel} onChange={up('geminiModel')} className="input mt-1" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => { onSave(s); onClose(); }} className="min-h-[52px] flex-1 rounded-2xl bg-sindoor text-lg font-bold text-parchment">Save</button>
          <button onClick={() => { setS({ ...s, sarvamKey: '', geminiKey: '' }); }} className="min-h-[52px] rounded-2xl border border-ink/30 px-4">Clear keys</button>
        </div>
        <button onClick={onResetSamples} className="text-sm text-ink/60 underline">Restore the sample family memories</button>
      </div>
    </div>
  );
}
