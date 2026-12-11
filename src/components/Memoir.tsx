import type { Memory } from '../lib/types';
import { langNative } from '../lib/i18n';
import { isLocked } from '../lib/util';
import SceneArt, { pickScene } from './SceneArt';
import { useQr } from './QRCard';

export default function Memoir({ memories, familyName }: { memories: Memory[]; familyName: string }) {
  const open = memories.filter((m) => !isLocked(m));
  const sealed = memories.length - open.length;
  return (
    <div>
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white/80 p-4 shadow-card">
        <p className="text-lg">A keepsake book of every opened memory, with photos, transcripts and QR codes. Save it as PDF or print it for the family.</p>
        <button onClick={() => window.print()} className="min-h-[56px] rounded-2xl bg-sindoor px-6 text-lg font-bold text-parchment">🖨 Print / Save PDF</button>
      </div>
      <article id="memoir" className="memoir mx-auto max-w-3xl rounded-[28px] bg-white p-8 shadow-card sm:p-12">
        <header className="memoir-cover border-b-4 border-double border-sindoor pb-8 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.35em] text-sindoor">Smriti · स्मृति · ସ୍ମୃତି · ಸ್ಮೃತಿ</p>
          <h1 className="mt-4 font-serif text-4xl font-bold sm:text-5xl">The {familyName || 'Family'} Memory Book</h1>
          <p className="mt-3 font-serif text-xl italic text-ink/70">Their voice. Their language. Forever in the family.</p>
          <p className="mt-4 text-base text-ink/60">{open.length} memories · {sealed} sealed time capsule{sealed === 1 ? '' : 's'} · compiled {new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
        </header>
        {open.map((m, i) => <Chapter key={m.id} m={m} n={i + 1} />)}
        <footer className="mt-10 border-t border-ink/10 pt-6 text-center text-sm text-ink/60">Every word in this book was spoken by a family member, with consent. Real voice only — no voice cloning.</footer>
      </article>
    </div>
  );
}

function Chapter({ m, n }: { m: Memory; n: number }) {
  const qr = useQr(m.id, 220);
  return (
    <section className="memoir-chapter mt-10">
      <p className="text-sm font-bold uppercase tracking-widest text-sindoor">Chapter {n}{m.sample ? ' · sample memory' : ''}</p>
      <h2 className="mt-1 font-serif text-3xl font-bold">{m.title}</h2>
      <p className="mt-1 text-base text-ink/70">{m.speaker}{m.relation ? ` (${m.relation})` : ''} · {langNative(m.language)}{m.place ? ` · ${m.place}` : ''}</p>
      {m.photo ? <img src={m.photo} alt="" className="mt-4 max-h-80 w-full rounded-2xl object-cover" /> : <SceneArt scene={m.scenes?.[0] ?? pickScene(m.transcript + m.title, n)} className="mt-4 w-full rounded-2xl" />}
      <p className="mt-4 whitespace-pre-line font-serif text-xl leading-relaxed">{m.transcript}</p>
      {m.translation && m.language !== 'en' && <p className="mt-3 whitespace-pre-line text-lg leading-relaxed text-ink/70">{m.translation}</p>}
      <div className="mt-4 flex items-center gap-4 rounded-2xl bg-parchment p-3">
        {qr && <img src={qr} alt="QR code" className="h-24 w-24" />}
        <p className="text-base">Scan to hear {m.speaker.replace(' (Sample)', '')} tell this story{m.hasAudio ? ' in their own voice' : ''}.</p>
      </div>
    </section>
  );
}
