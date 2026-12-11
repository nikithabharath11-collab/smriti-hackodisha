import type { Settings } from './types';

// API keys live only in this browser's localStorage. They are never committed or sent anywhere except the provider.
const KEY = 'smriti.settings';
export const DEFAULT_SETTINGS: Settings = { sarvamKey: '', geminiKey: '', geminiModel: 'gemini-2.5-flash', familyName: 'Bharath' };

export function loadSettings(): Settings {
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Settings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
export function storeSettings(s: Settings) {
  localStorage.setItem(KEY, JSON.stringify(s));
}
