import type { ProviderMode, Settings } from './types';

// API keys live only in this browser's localStorage. They are never committed.
// Server env keys (PRUNE_API_KEY, GEMINI_API_KEY, SARVAM_API_KEY) never reach this file.
const KEY = 'smriti.settings';
const MODES: ProviderMode[] = ['proxy', 'prune', 'direct'];
export const PRUNE_PUBLIC_BASE = 'https://api.withprune.com/v1';
export const DEFAULT_SETTINGS: Settings = {
  sarvamKey: '', geminiKey: '', geminiModel: 'gemini-2.5-flash', familyName: 'Bharath', provider: 'proxy', pruneKey: '',
};

export function loadSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Settings>;
    const geminiKey = typeof raw.geminiKey === 'string' ? raw.geminiKey : '';
    const sarvamKey = typeof raw.sarvamKey === 'string' ? raw.sarvamKey : '';
    const provider: ProviderMode = MODES.includes(raw.provider as ProviderMode)
      ? raw.provider as ProviderMode
      : (geminiKey || sarvamKey ? 'direct' : 'proxy');
    return {
      familyName: typeof raw.familyName === 'string' && raw.familyName.trim() ? raw.familyName.slice(0, 60) : DEFAULT_SETTINGS.familyName,
      geminiModel: typeof raw.geminiModel === 'string' && raw.geminiModel.trim() ? raw.geminiModel.slice(0, 64) : DEFAULT_SETTINGS.geminiModel,
      geminiKey,
      sarvamKey,
      pruneKey: typeof raw.pruneKey === 'string' ? raw.pruneKey : '',
      provider,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
export function storeSettings(s: Settings) {
  localStorage.setItem(KEY, JSON.stringify(s));
}
