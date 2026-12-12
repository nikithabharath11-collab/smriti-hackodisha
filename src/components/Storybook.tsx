import { useEffect, useMemo, useRef, useState } from 'react';
import type { GlossaryEntry, Memory } from '../lib/types';
import { BCP47, langLabel, langNative } from '../lib/i18n';
import { catalogNo, countdown, isLocked, scriptMark, sentences } from '../lib/util';
import Icon from './Icons';
import { newId } from '../lib/db';
import { sanitizeGlossary } from '../lib/validate';
import SceneArt, { pickScene } from './SceneArt';
import { MemoryBadges, RealVoiceBadge } from './Badges';
import { useAudioUrl } from './useAudioUrl';
import { WordForm, wordsForMemory } from './LanguageKeeper';

interface Scene { orig: string; en: string; art: string }

function buildScenes(m: Memory): Scene[] {
  const o = sentences(m.transcript);
  const e = sentences(m.translation);
  const n = m.scenes?.length ?? Math.max(1, Math.min(4, Math.ceil(o.length / 2)));
  const per = Math.max(1, Math.ceil(o.length / n));
  const perEn = Math.max(1, Math.ceil(e.length / n));
  return Array.from({ length: n }, (_, i) => {
    const orig = o.slice(i * per, (i + 1) * per).join(' ');
    const en = e.slice(i * perEn, (i + 1) * perEn).join(' ');
    return { orig, en, art: m.scenes?.[i] ?? pickScene(orig + ' ' + en, i) };
  }).filter((s) => s.orig || s.en);
}

export default function Storybook({ m, onClose, onQr, onDelete, glossary = [], onAddWord, shared }: {
  m: Memory;
  onClose: () => void;
  onQr: () => void;
  onDelete?: () => void;
  glossary?: GlossaryEntry[];
  onAddWord?: (entry: GlossaryEntry) => void;
  shared?: { mode: 'vault' | 'pocket'; onKeep?: () => void; kept: boolean };
}) {
  const scenes = useMemo(() => buildScenes(m), [m]);
  const [active, setActive] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const audioUrl = useAudioUrl(m);
  const audio = useRef<HTMLAudioElement>(null);
  const locked = isLocked(m);
  const keptWords = wordsForMemory(glossary, m.id);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function onTime() {
    const a = audio.current;
    if (!a || !a.duration || !isFinite(a.duration)) return;
    setActive(Math.min(scenes.length - 1, Math.floor((a.currentTime / a.duration) * scenes.length)));
  }

  function playDemo() {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    if (demoPlaying) { setDemoPlaying(false); return; }
    setDemoPlaying(true);
    const voices = synth.getVoices();
    scenes.forEach((s, i) => {
      const useOrig = !!s.orig && voices.some((v) => v.lang.startsWith(BCP47[m.language].slice(0, 2))) && m.language !== 'kui';
      const u = new SpeechSynthesisUtterance(useOrig ? s.orig : s.en || s.orig);
      u.lang = useOrig ? BCP47[m.language] : 'en-IN';
      u.rate = 0.92;
      u.onstart = () => setActive(i);
      if (i === scenes.length - 1) u.onend = () => setDemoPlaying(false);
      synth.speak(u);
    });
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-ink/70 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label={m.title}>
      <div className="relative mx-auto max-w-3xl border border-rule bg-khadi">
        <span aria-hidden className="pointer-events-none absolute right-16 top-4 font-serif text-5xl text-ink/[0.06]">{scriptMark(m.language)}</span>
        <header className="flex items-start justify-between gap-3 border-b border-rule p-5">
          <div>
            <p className="kicker">Plate · {catalogNo(m.id)} · Illustrated voice storybook</p>
            <h2 className="mt-1 font-serif text-2xl font-bold leading-tight sm:text-3xl">{m.title}</h2>
            <p className="mt-1 text-base text-ink/70">{m.speaker}{m.relation ? ` · ${m.relation}` : ''}{m.place ? ` · ${m.place}` : ''} · {langNative(m.language)}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2"><RealVoiceBadge /><MemoryBadges m={m} /></div>
          </div>
          <button onClick={onClose} className="flex h-12 w-12 shrink-0 items-center justify-center border border-indigo bg-indigo text-white" aria-label="Close"><Icon name="close" /></button>
        </header>

        {shared && (
          <div className="border-b border-brass bg-sand px-5 py-3 text-sm">
            <p>
              {shared.mode === 'vault'
                ? 'Opened from a family share. The words came with the QR, and the recording or photo loaded with the link.'
                : 'Pocket card from a QR code. These are the real words. The voice preview is this phone reading them aloud — never a cloned voice.'}
            </p>
            {shared.onKeep && (
              <button onClick={shared.onKeep} disabled={shared.kept} className="mt-2 min-h-[44px] bg-indigo px-4 font-bold text-white disabled:opacity-60">
                {shared.kept ? 'Already in this vault' : 'Keep in this vault'}
              </button>
            )}
          </div>
        )}

        {locked ? (
          <div className="p-10 text-center">
            <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center border border-brass bg-indigo text-white"><Icon name="lock" className="h-10 w-10" /></div>
            <h3 className="font-serif text-2xl font-bold">This time capsule is sealed</h3>
            <p className="mt-2 text-lg text-ink/70">Recorded for the family. It opens on <b>{new Date(m.capsuleUnlock!).toLocaleDateString('en-IN', { dateStyle: 'long' })}</b> — {countdown(m.capsuleUnlock!).toLowerCase()}.</p>
            <p className="mt-2 text-base text-ink/60">Until then, its words stay hidden everywhere in Smriti, including search.</p>
          </div>
        ) : (
          <>
            <div className="sticky top-0 z-10 border-b border-rule bg-khadi/95 p-4 backdrop-blur">
              {m.hasAudio && audioUrl ? (
                <div>
                  <p className="mb-1 inline-flex items-center gap-2 text-sm font-semibold text-leaf"><Icon name="mic" className="h-4 w-4" /> {m.speaker}'s real recorded voice</p>
                  <audio ref={audio} src={audioUrl} controls onTimeUpdate={onTime} className="w-full" />
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <button onClick={playDemo} className="inline-flex min-h-[52px] items-center gap-2 bg-indigo px-5 text-lg font-bold text-white"><Icon name={demoPlaying ? 'stop' : 'play'} /> {demoPlaying ? 'Stop demo preview' : 'Play demo preview'}</button>
                  <p className="text-sm text-ink/70"><b>Demo audio:</b> read aloud by your device's text-to-speech, not a real or cloned voice. Record the elder to replace it with their real voice.</p>
                </div>
              )}
            </div>
            <ol className="space-y-6 p-5">
              {scenes.map((s, i) => (
                <li key={i} onClick={() => { setActive(i); const a = audio.current; if (a?.duration && isFinite(a.duration)) a.currentTime = (i / scenes.length) * a.duration; }}
                  className={`cursor-pointer overflow-hidden border bg-paper transition ${active === i ? 'border-clay' : 'border-rule'}`}>
                  {i === 0 && m.photo ? (
                    <img src={m.photo} alt={`Photo for ${m.title}`} className="aspect-[5/3] w-full object-cover" />
                  ) : (
                    <SceneArt scene={s.art} className="aspect-[5/3] w-full" />
                  )}
                  <div className="space-y-2 p-5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink/60">Scene {String(i + 1).padStart(2, '0')} / {String(scenes.length).padStart(2, '0')}</p>
                    {s.orig && <p lang={BCP47[m.language]} className="font-serif text-xl leading-relaxed sm:text-2xl">{s.orig}</p>}
                    {s.en && m.language !== 'en' && <p className="text-lg leading-relaxed text-ink/70">{s.en}</p>}
                  </div>
                </li>
              ))}
            </ol>
            {onAddWord && (
              <div className="space-y-3 px-5 pb-2">
                {keptWords.length > 0 && (
                  <ul className="flex flex-wrap gap-2">
                    {keptWords.map((g) => (
                      <li key={g.id} className="border border-rule bg-paper px-3 py-2 text-sm">
                        <span className="font-sans text-base font-bold" lang={g.language}>{g.word}</span>
                        {g.phonetic && <span className="text-ink/70"> · {g.phonetic}</span>}
                        <span className="block text-ink/70">{g.meaning}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <WordForm fixedLanguage={m.language} onAdd={(draft) => {
                  const entry = sanitizeGlossary({ ...draft, id: newId(), memoryId: m.id, speaker: m.speaker });
                  if (!entry) return false;
                  if (glossary.some((g) => g.memoryId === m.id && g.language === entry.language && g.word.toLowerCase() === entry.word.toLowerCase())) return false;
                  onAddWord(entry);
                  return true;
                }} />
              </div>
            )}
          </>
        )}
        <footer className="flex flex-wrap gap-2 border-t border-ink/10 p-5">
          <button onClick={onQr} className="inline-flex min-h-[52px] items-center gap-2 bg-clay px-5 text-lg font-bold text-white"><Icon name="qr" /> Heirloom QR tag</button>
          {onDelete && !m.sample && <button onClick={() => { if (confirm('Delete this memory and its recording from this device?')) onDelete(); }} className="min-h-[52px] border border-clay px-5 text-lg text-ink">Delete</button>}
          <p className="w-full text-sm text-ink/60">{langLabel(m.language)} · recorded {new Date(m.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}{m.consent ? ' · consent recorded' : ''}</p>
        </footer>
      </div>
    </div>
  );
}
