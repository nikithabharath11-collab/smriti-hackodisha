export type UiLang = 'en' | 'or' | 'hi' | 'kn';
/** Recording languages include endangered "Language Keeper" languages. */
export type MemoryLang = UiLang | 'kui' | 'ho';
export type Generation = 'grandparents' | 'parents' | 'youth';

export interface Memory {
  id: string;
  title: string;
  speaker: string;
  relation: string;
  generation: Generation;
  language: MemoryLang;
  place: string;
  /** Transcript in the spoken language, sentence by sentence. */
  transcript: string;
  /** English translation (optional), sentence-aligned with transcript where possible. */
  translation: string;
  tags: string[];
  createdAt: string;
  /** ISO date; if in the future the memory is a sealed time capsule. */
  capsuleUnlock?: string;
  consent: boolean;
  sample: boolean;
  hasAudio: boolean;
  audioMime?: string;
  durationSec?: number;
  /** Data URL of the attached "talking photo". */
  photo?: string;
  /** Cached Gemini embedding of the memory text. */
  embedding?: number[];
  /** Scene illustration keys for the storybook (sample data). */
  scenes?: string[];
  /**
   * Ephemeral audio for a memory opened from a share link.
   * Never written to the vault; the recording is saved as a blob when the family keeps it.
   */
  audioDataUrl?: string;
}

/** A dialect or tribal word a family chose to keep beside a memory. */
export interface GlossaryEntry {
  id: string;
  word: string;
  phonetic: string;
  meaning: string;
  language: MemoryLang;
  memoryId?: string;
  speaker?: string;
}

export type ProviderMode = 'proxy' | 'prune' | 'direct';

export interface Settings {
  sarvamKey: string;
  geminiKey: string;
  geminiModel: string;
  familyName: string;
  /** How Gemini and Sarvam are reached. Defaults to the zero-setup server proxy. */
  provider: ProviderMode;
  /** Personal Prune key, used only in the browser when provider is `prune`. */
  pruneKey: string;
}
