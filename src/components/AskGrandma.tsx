import { useEffect, useState } from 'react';
import type { Memory, Settings, UiLang } from '../lib/types';
import { askGrandma, type SearchHit } from '../lib/search';
import { langNative, t } from '../lib/i18n';
import { useAudioUrl } from './useAudioUrl';
import Icon from './Icons';

const EXAMPLES = ['Pakhala recipe', 'monsoon', 'Kui lullaby', 'Ho harvest', 'train journey', 'advice'];

export default function AskGrandma({ lang, memories, settings, onOpen, onEmbedded, seed, seedKey = 0 }: {
  lang: UiLang; memories: Memory[]; settings: Settings; onOpen: (id: string) => void; onEmbedded: (m: Memory[]) => void; seed?: string; seedKey?: number;
}) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState<{ hits: SearchHit[]; mode: string; note?: string; q: string }>();
  const [busy, setBusy] = useState(false);

  async function run(query = q) {
    if (!query.trim()) return;
    setQ(query); setBusy(true);
    const r = await askGrandma(query, memories, settings, onEmbedded);
    setRes({ ...r, q: query });
    setBusy(false);
  }

  useEffect(() => {
    if (seedKey && seed) void run(seed);
    // The tour hands a fresh seedKey each time it wants this question asked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedKey]);

  return (
    <div className="space-y-4">
      <section className="border border-indigo bg-indigo p-5 text-khadi">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-brass">Retrieval only</p>
        <h2 className="font-serif text-3xl font-bold text-white">{t(lang, 'ask')}</h2>
        <p className="mt-1 text-lg text-khadi/85">Ask anything. Smriti only answers with <b>real recorded words</b> from your family — it never makes up an answer or imitates a voice.</p>
        <form onSubmit={(e) => { e.preventDefault(); run(); }} className="mt-4 flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="How did Dadi make Pakhala?" className="min-h-[56px] flex-1 border border-khadi/30 bg-khadi px-4 text-lg text-ink" aria-label="Ask a question" />
          <button className="min-h-[56px] bg-clay px-5 text-lg font-bold text-white">{busy ? '…' : 'Ask'}</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((e, i) => <button key={e} onClick={() => run(e)} className="min-h-[40px] border border-khadi/25 px-3 text-sm text-white"><span className="mr-2 font-mono text-[11px] text-brass">{String(i + 1).padStart(2, '0')}</span>{e}</button>)}
        </div>
      </section>

      {res && (
        <section className="space-y-3">
          <p className="text-sm text-ink/60">{res.mode === 'semantic' ? (settings.provider === 'direct' ? 'Semantic search with Gemini embeddings' : 'Semantic search through the AI gateway') : 'On-device multilingual search'} · retrieval only{res.note ? ` · ${res.note}` : ''}</p>
          {res.hits.length === 0 ? (
            <div className="border border-rule bg-paper p-6 text-lg">
              No family recording answers “{res.q}” yet. Smriti won't guess — <b>ask an elder and record their answer</b>, and it will be here forever.
            </div>
          ) : (
            res.hits.map((h) => <Hit key={h.memory.id} h={h} onOpen={onOpen} />)
          )}
        </section>
      )}
    </div>
  );
}

function Hit({ h, onOpen }: { h: SearchHit; onOpen: (id: string) => void }) {
  const url = useAudioUrl(h.memory);
  const [speaking, setSpeaking] = useState(false);
  const m = h.memory;
  const demo = () => {
    const s = window.speechSynthesis; if (!s) return;
    s.cancel(); if (speaking) { setSpeaking(false); return; }
    const u = new SpeechSynthesisUtterance(h.quoteEn || h.quote); u.lang = h.quoteEn ? 'en-IN' : 'en-IN'; u.rate = 0.92;
    u.onend = () => setSpeaking(false); setSpeaking(true); s.speak(u);
  };
  return (
    <article className="border border-rule border-l-4 border-l-brass bg-paper p-5">
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink/70">{m.speaker} · {langNative(m.language)} · {m.title}{m.sample ? ' · Sample' : ''}</p>
      <blockquote className="mt-2 border-l border-clay pl-4 font-serif text-xl leading-relaxed">“{h.quote}”</blockquote>
      {h.quoteEn && m.language !== 'en' && <p className="mt-1 pl-5 text-lg text-ink/70">“{h.quoteEn}”</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {url ? <audio controls src={url} className="max-w-full" /> : <button onClick={demo} className="inline-flex min-h-[48px] items-center gap-2 bg-indigo px-4 text-white"><Icon name={speaking ? 'stop' : 'play'} /> {speaking ? 'Stop' : 'Demo preview'}</button>}
        <button onClick={() => onOpen(m.id)} className="min-h-[48px] border border-rule px-4">Open storybook</button>
      </div>
    </article>
  );
}
