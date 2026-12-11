import { useEffect, useMemo, useRef, useState } from 'react';
import type { Memory } from '../lib/types';
import { BCP47, langLabel, langNative } from '../lib/i18n';
import { countdown, isLocked, sentences } from '../lib/util';
import SceneArt, { pickScene } from './SceneArt';
import { MemoryBadges, RealVoiceBadge } from './Badges';
import { useAudioUrl } from './useAudioUrl';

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

export default function Storybook({ m, onClose, onQr, onDelete }: { m: Memory; onClose: () => void; onQr: () => void; onDelete?: () => void }) {
  const scenes = useMemo(() => buildScenes(m), [m]);
  const [active, setActive] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const audioUrl = useAudioUrl(m);
  const audio = useRef<HTMLAudioElement>(null);
  const locked = isLocked(m);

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
      <div className="mx-auto max-w-3xl rounded-[28px] bg-parchment shadow-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-ink/10 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sindoor">Illustrated voice storybook</p>
            <h2 className="mt-1 font-serif text-2xl font-bold leading-tight sm:text-3xl">{m.title}</h2>
            <p className="mt-1 text-base text-ink/70">{m.speaker}{m.relation ? ` · ${m.relation}` : ''}{m.place ? ` · ${m.place}` : ''} · {langNative(m.language)}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2"><RealVoiceBadge /><MemoryBadges m={m} /></div>
          </div>
          <button onClick={onClose} className="h-12 w-12 shrink-0 rounded-full bg-ink text-2xl text-parchment" aria-label="Close">×</button>
        </header>

        {locked ? (
          <div className="p-10 text-center">
            <div className="mx-auto mb-4 flex h-28 w-28 items-center justify-center rounded-full bg-ink text-5xl">🔒</div>
            <h3 className="font-serif text-2xl font-bold">This time capsule is sealed</h3>
            <p className="mt-2 text-lg text-ink/70">Recorded for the family. It opens on <b>{new Date(m.capsuleUnlock!).toLocaleDateString('en-IN', { dateStyle: 'long' })}</b> — {countdown(m.capsuleUnlock!).toLowerCase()}.</p>
            <p className="mt-2 text-base text-ink/60">Until then, its words stay hidden everywhere in Smriti, including search.</p>
          </div>
        ) : (
          <>
            <div className="sticky top-0 z-10 border-b border-ink/10 bg-parchment/95 p-4 backdrop-blur">
              {m.hasAudio && audioUrl ? (
                <div>
                  <p className="mb-1 text-sm font-semibold text-moss">🎙 {m.speaker}'s real recorded voice</p>
                  <audio ref={audio} src={audioUrl} controls onTimeUpdate={onTime} className="w-full" />
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <button onClick={playDemo} className="min-h-[52px] rounded-2xl bg-ink px-5 text-lg font-bold text-parchment">{demoPlaying ? '⏹ Stop demo preview' : '▶ Play demo preview'}</button>
                  <p className="text-sm text-ink/70"><b>Demo audio:</b> read aloud by your device's text-to-speech, not a real or cloned voice. Record the elder to replace it with their real voice.</p>
                </div>
              )}
            </div>
            <ol className="space-y-6 p-5">
              {scenes.map((s, i) => (
                <li key={i} onClick={() => { setActive(i); const a = audio.current; if (a?.duration && isFinite(a.duration)) a.currentTime = (i / scenes.length) * a.duration; }}
                  className={`cursor-pointer overflow-hidden rounded-3xl bg-white shadow-card ring-2 transition ${active === i ? 'ring-saffron' : 'ring-transparent'}`}>
                  {i === 0 && m.photo ? (
                    <img src={m.photo} alt={`Photo for ${m.title}`} className="aspect-[5/3] w-full object-cover" />
                  ) : (
                    <SceneArt scene={s.art} className="aspect-[5/3] w-full" />
                  )}
                  <div className="space-y-2 p-5">
                    <p className="text-xs font-bold uppercase tracking-widest text-sindoor">Scene {i + 1} of {scenes.length}</p>
                    {s.orig && <p lang={BCP47[m.language]} className="font-serif text-xl leading-relaxed sm:text-2xl">{s.orig}</p>}
                    {s.en && m.language !== 'en' && <p className="text-lg leading-relaxed text-ink/70">{s.en}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
        <footer className="flex flex-wrap gap-2 border-t border-ink/10 p-5">
          <button onClick={onQr} className="min-h-[52px] rounded-2xl bg-sindoor px-5 text-lg font-bold text-parchment">▦ Heirloom QR tag</button>
          {onDelete && !m.sample && <button onClick={() => { if (confirm('Delete this memory and its recording from this device?')) onDelete(); }} className="min-h-[52px] rounded-2xl border border-sindoor px-5 text-lg text-sindoor">Delete</button>}
          <p className="w-full text-sm text-ink/60">{langLabel(m.language)} · recorded {new Date(m.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}{m.consent ? ' · consent recorded' : ''}</p>
        </footer>
      </div>
    </div>
  );
}
