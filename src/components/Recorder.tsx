import { useEffect, useRef, useState } from 'react';
import type { Generation, Memory, MemoryLang, Settings, UiLang } from '../lib/types';
import { BCP47, MEMORY_LANGS, PROMPTS, TOPICS, TOPIC_LABEL, t, type TopicKey } from '../lib/i18n';
import { canTrySarvam, canTryText, followUps, sarvamTranscribe, translateToEnglish } from '../lib/ai';
import { newId, saveAudio } from '../lib/db';
import { fileToDataUrl, fmtTime } from '../lib/util';

type Phase = 'idle' | 'recording' | 'paused' | 'done';

// Minimal typing for the (prefixed) Web Speech API.
interface SR { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null }
const SRClass = (window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }).SpeechRecognition ??
  (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition;

function pickMime() {
  const opts = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return opts.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(m)) ?? '';
}

export default function Recorder({ lang, settings, onSaved }: { lang: UiLang; settings: Settings; onSaved: (m: Memory) => void }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [blob, setBlob] = useState<Blob>();
  const [audioUrl, setAudioUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();
  const [topic, setTopic] = useState<TopicKey>('childhood');
  const [qIdx, setQIdx] = useState(0);
  const [fups, setFups] = useState<string[]>([]);
  const [fupSource, setFupSource] = useState<string>('');
  const [busy, setBusy] = useState<string>();
  const [live, setLive] = useState(false);

  // form
  const [recLang, setRecLang] = useState<MemoryLang>(lang);
  const [title, setTitle] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [relation, setRelation] = useState('');
  const [generation, setGeneration] = useState<Generation>('grandparents');
  const [place, setPlace] = useState('');
  const [photo, setPhoto] = useState<string>();
  const [capsule, setCapsule] = useState(false);
  const [unlock, setUnlock] = useState('2030-01-01');
  const [consent, setConsent] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [translation, setTranslation] = useState('');

  const mr = useRef<MediaRecorder>();
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream>();
  const ctx = useRef<AudioContext>();
  const analyser = useRef<AnalyserNode>();
  const raf = useRef<number>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const timer = useRef<number>();
  const sr = useRef<SR>();
  const phaseRef = useRef<Phase>('idle');
  phaseRef.current = phase;

  useEffect(() => setRecLang((r) => (MEMORY_LANGS.find((l) => l.code === r)?.keeper ? r : lang)), [lang]);
  useEffect(() => () => cleanup(), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  const prompts = PROMPTS[lang][topic];
  const question = prompts[qIdx % prompts.length];

  function cleanup() {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (timer.current) clearInterval(timer.current);
    stream.current?.getTracks().forEach((tr) => tr.stop());
    ctx.current?.close().catch(() => undefined);
    try { sr.current?.stop(); } catch { /* noop */ }
  }

  function draw() {
    const c = canvas.current, a = analyser.current;
    if (!c || !a) return;
    const g = c.getContext('2d')!;
    const data = new Uint8Array(a.frequencyBinCount);
    const loop = () => {
      a.getByteTimeDomainData(data);
      const w = (c.width = c.clientWidth * devicePixelRatio), h = (c.height = c.clientHeight * devicePixelRatio);
      g.clearRect(0, 0, w, h);
      const bars = 48, step = Math.floor(data.length / bars), bw = w / bars;
      for (let i = 0; i < bars; i++) {
        let peak = 0;
        for (let j = 0; j < step; j++) peak = Math.max(peak, Math.abs(data[i * step + j] - 128));
        const amp = phaseRef.current === 'paused' ? 2 : Math.max(3, (peak / 128) * h * 0.95);
        g.fillStyle = i % 3 === 0 ? '#D9822B' : '#B84A27';
        g.beginPath();
        g.roundRect?.(i * bw + bw * 0.2, (h - amp) / 2, bw * 0.6, amp, bw * 0.3);
        if (!g.roundRect) g.rect(i * bw + bw * 0.2, (h - amp) / 2, bw * 0.6, amp);
        g.fill();
      }
      raf.current = requestAnimationFrame(loop);
    };
    loop();
  }

  function startCaptions() {
    if (!SRClass) { setInfo('Live captions are not supported in this browser — type or use Sarvam AI after recording.'); return; }
    const r = new SRClass();
    r.lang = BCP47[recLang];
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      let txt = '';
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) txt += e.results[i][0].transcript + ' ';
      if (txt) setTranscript((p) => (p + ' ' + txt).trim());
    };
    r.onerror = () => undefined;
    r.onend = () => { if (phaseRef.current === 'recording') try { r.start(); } catch { /* noop */ } };
    try { r.start(); sr.current = r; } catch { /* noop */ }
  }

  async function start() {
    setError(undefined); setInfo(undefined);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('This browser cannot record audio. Please open Smriti in Chrome, Edge, Safari or Firefox over https.');
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      stream.current = s;
      const ac = new AudioContext();
      ctx.current = ac;
      const an = ac.createAnalyser();
      an.fftSize = 2048;
      ac.createMediaStreamSource(s).connect(an);
      analyser.current = an;
      const mime = pickMime();
      const rec = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = () => {
        const b = new Blob(chunks.current, { type: rec.mimeType || mime || 'audio/webm' });
        setBlob(b);
        setAudioUrl(URL.createObjectURL(b));
        cleanup();
      };
      rec.start(1000);
      mr.current = rec;
      setElapsed(0);
      setPhase('recording');
      timer.current = window.setInterval(() => { if (phaseRef.current === 'recording') setElapsed((x) => x + 1); }, 1000);
      requestAnimationFrame(draw);
      if (live) startCaptions();
    } catch (e) {
      setError(`Microphone not available: ${(e as Error).message}. Please allow microphone access and try again.`);
    }
  }

  const pause = () => { mr.current?.pause(); setPhase('paused'); try { sr.current?.stop(); } catch { /* noop */ } };
  const resume = () => { mr.current?.resume(); setPhase('recording'); if (live) startCaptions(); };
  const stop = () => { setPhase('done'); mr.current?.stop(); };
  const reset = () => { setBlob(undefined); setAudioUrl(undefined); setElapsed(0); setPhase('idle'); setFups([]); };

  async function suggest() {
    setBusy('fups');
    const r = await followUps(transcript || title || question, lang, settings);
    setFups(r.questions);
    setFupSource(r.source === 'prune' ? 'Prune' : r.source === 'gemini' ? 'Gemini' : 'Built-in interviewer');
    if (r.note) setInfo(r.note);
    setBusy(undefined);
  }

  async function runSarvam() {
    if (!blob) return;
    if (!canTrySarvam(settings)) { setInfo('Choose Server Proxy, or add a Sarvam key under Direct keys, to auto-transcribe. You can also type the transcript.'); return; }
    if (recLang === 'kui' || recLang === 'ho') { setInfo('Sarvam does not support Kui/Ho yet — please type the transcript by hand. That is exactly why Language Keeper matters.'); return; }
    setBusy('sarvam'); setInfo(undefined);
    try {
      const txt = await sarvamTranscribe(blob, recLang, settings);
      setTranscript((p) => (p ? p + '\n' : '') + txt);
      setInfo('Transcribed with Sarvam AI (saarika). Please check and correct names.');
    } catch (e) {
      setInfo(`Sarvam transcription failed (${(e as Error).message}). Short clips (<30s) work best. Your recording is safe — type the transcript instead.`);
    }
    setBusy(undefined);
  }

  async function runTranslate() {
    if (!canTryText(settings)) { setInfo('Choose Server Proxy, a Prune key, or a Gemini key to translate — or type the English yourself.'); return; }
    setBusy('tr');
    try { setTranslation(await translateToEnglish(transcript, settings)); } catch (e) { setInfo(`Translation failed: ${(e as Error).message}`); }
    setBusy(undefined);
  }

  async function save() {
    if (!consent) { setError(t(lang, 'needConsent')); return; }
    if (!blob && !transcript.trim()) { setError('Record a voice or write the story before saving.'); return; }
    const id = newId();
    if (blob) await saveAudio(id, blob);
    const m: Memory = {
      id,
      title: title.trim() || question,
      speaker: speaker.trim() || 'Family elder',
      relation: relation.trim(),
      generation, language: recLang, place: place.trim(),
      transcript: transcript.trim(), translation: translation.trim(),
      tags: [TOPIC_LABEL.en[topic].toLowerCase(), topic, ...place.toLowerCase().split(/[,\s]+/).filter(Boolean)],
      createdAt: new Date().toISOString(),
      capsuleUnlock: capsule ? unlock : undefined,
      consent, sample: false, hasAudio: !!blob, audioMime: blob?.type, durationSec: elapsed, photo,
    };
    onSaved(m);
    setInfo(t(lang, 'saved'));
    reset(); setTitle(''); setTranscript(''); setTranslation(''); setPhoto(undefined); setCapsule(false); setConsent(false);
  }

  const recording = phase === 'recording' || phase === 'paused';

  return (
    <div className="space-y-5">
      {/* AI interviewer */}
      <section className="rounded-3xl bg-ink p-5 text-parchment shadow-card">
        <div className="mb-3 flex flex-wrap gap-2">
          {TOPICS.map((k) => (
            <button key={k} onClick={() => { setTopic(k); setQIdx(0); }} className={`min-h-[44px] rounded-full px-4 text-base font-semibold ${k === topic ? 'bg-saffron text-ink' : 'bg-parchment/10 text-parchment'}`}>
              {TOPIC_LABEL[lang][k]}
            </button>
          ))}
        </div>
        <p className="text-sm uppercase tracking-widest text-saffron">{t(lang, 'interviewer')}</p>
        <p className="mt-1 font-serif text-2xl leading-snug sm:text-3xl">“{question}”</p>
        <button onClick={() => setQIdx((i) => i + 1)} className="mt-3 min-h-[44px] rounded-full border border-parchment/40 px-4 text-base">↻ {t(lang, 'nextQ')}</button>
      </section>

      {/* Big record button */}
      <section className="rounded-3xl bg-white/70 p-6 text-center shadow-card ring-1 ring-ink/5">
        <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-sm">
          <label className="font-semibold">Speaking in:</label>
          <select value={recLang} disabled={recording} onChange={(e) => setRecLang(e.target.value as MemoryLang)} className="min-h-[44px] rounded-xl border border-ink/20 bg-parchment px-3 text-base">
            {MEMORY_LANGS.map((l) => <option key={l.code} value={l.code}>{l.native}{l.keeper ? ' (Language Keeper)' : ''}</option>)}
          </select>
          <label className="ml-2 inline-flex min-h-[44px] items-center gap-2">
            <input type="checkbox" checked={live} disabled={recording} onChange={(e) => setLive(e.target.checked)} className="h-5 w-5 accent-sindoor" />
            {t(lang, 'liveText')}
          </label>
        </div>

        {phase === 'idle' && (
          <>
            <button onClick={start} aria-label={t(lang, 'tapToRecord')} className="group mx-auto flex h-52 w-52 flex-col items-center justify-center rounded-full bg-sindoor text-parchment shadow-[0_0_0_12px_rgba(184,74,39,0.15),0_20px_40px_-10px_rgba(184,74,39,0.6)] transition active:scale-95 sm:h-60 sm:w-60">
              <svg viewBox="0 0 24 24" className="h-20 w-20" fill="currentColor"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11z" /></svg>
              <span className="mt-2 px-4 text-xl font-bold leading-tight">{t(lang, 'tapToRecord')}</span>
            </button>
            <p className="mx-auto mt-4 max-w-md text-lg text-ink/70">{t(lang, 'micHelp')}</p>
          </>
        )}

        {recording && (
          <div>
            <div className="mb-2 flex items-center justify-center gap-3 text-2xl font-bold">
              <span className={`h-4 w-4 rounded-full ${phase === 'recording' ? 'animate-pulse bg-sindoor' : 'bg-ink/30'}`} />
              {phase === 'recording' ? t(lang, 'recording') : t(lang, 'paused')} <span className="tabular-nums">{fmtTime(elapsed)}</span>
            </div>
            <canvas ref={canvas} className="h-28 w-full rounded-2xl bg-parchment" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              {phase === 'recording' ? (
                <button onClick={pause} className="min-h-[64px] rounded-2xl bg-saffron text-xl font-bold text-ink">⏸ {t(lang, 'pause')}</button>
              ) : (
                <button onClick={resume} className="min-h-[64px] rounded-2xl bg-saffron text-xl font-bold text-ink">▶ {t(lang, 'resume')}</button>
              )}
              <button onClick={stop} className="min-h-[64px] rounded-2xl bg-ink text-xl font-bold text-parchment">⏹ {t(lang, 'stop')}</button>
            </div>
            {live && transcript && <p className="mt-3 rounded-xl bg-parchment p-3 text-left text-lg">{transcript}</p>}
          </div>
        )}

        {phase === 'done' && audioUrl && (
          <div className="space-y-3">
            <p className="text-lg font-semibold">🎙 {fmtTime(elapsed)} recorded</p>
            <audio controls src={audioUrl} className="w-full" />
            <div className="flex flex-wrap justify-center gap-2">
              <button onClick={reset} className="min-h-[48px] rounded-xl border border-ink/30 px-4 text-base">↺ {t(lang, 'discard')}</button>
              <button onClick={runSarvam} disabled={busy === 'sarvam'} className="min-h-[48px] rounded-xl bg-ink px-4 text-base text-parchment">{busy === 'sarvam' ? '…' : '✍ ' + t(lang, 'sarvam')}</button>
            </div>
          </div>
        )}
        {error && <p className="mt-3 rounded-xl bg-sindoor/10 p-3 text-base font-semibold text-sindoor">{error}</p>}
        {info && <p className="mt-3 rounded-xl bg-saffron/10 p-3 text-base text-ink">{info}</p>}
      </section>

      {/* Details form */}
      <section className="space-y-4 rounded-3xl bg-white/70 p-5 shadow-card ring-1 ring-ink/5">
        <Field label={t(lang, 'transcript')}>
          <textarea value={transcript} onChange={(e) => setTranscript(e.target.value)} rows={4} className="input" placeholder="…" />
        </Field>
        <div className="flex flex-wrap gap-2">
          <button onClick={suggest} disabled={busy === 'fups'} className="min-h-[48px] rounded-xl bg-saffron px-4 text-base font-bold text-ink">{busy === 'fups' ? '…' : '✨ ' + t(lang, 'getFollowUps')}</button>
          <button onClick={runTranslate} disabled={!transcript || busy === 'tr'} className="min-h-[48px] rounded-xl border border-ink/30 px-4 text-base disabled:opacity-40">{busy === 'tr' ? '…' : '🌐 Translate to English'}</button>
        </div>
        {fups.length > 0 && (
          <div className="rounded-2xl bg-ink/5 p-4">
            <p className="text-sm font-semibold uppercase tracking-wide text-sindoor">{t(lang, 'followUps')} · {fupSource}</p>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-lg">{fups.map((q) => <li key={q}>{q}</li>)}</ol>
          </div>
        )}
        <Field label={t(lang, 'translation')}>
          <textarea value={translation} onChange={(e) => setTranslation(e.target.value)} rows={3} className="input" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t(lang, 'title')}><input value={title} onChange={(e) => setTitle(e.target.value)} className="input" /></Field>
          <Field label={t(lang, 'speaker')}><input value={speaker} onChange={(e) => setSpeaker(e.target.value)} className="input" /></Field>
          <Field label={t(lang, 'relation')}><input value={relation} onChange={(e) => setRelation(e.target.value)} className="input" /></Field>
          <Field label={t(lang, 'place')}><input value={place} onChange={(e) => setPlace(e.target.value)} className="input" /></Field>
        </div>
        <Field label={t(lang, 'generation')}>
          <div className="grid grid-cols-3 gap-2">
            {(['grandparents', 'parents', 'youth'] as Generation[]).map((g) => (
              <button key={g} onClick={() => setGeneration(g)} className={`min-h-[52px] rounded-xl text-base font-semibold ${generation === g ? 'bg-sindoor text-parchment' : 'bg-parchment ring-1 ring-ink/15'}`}>{t(lang, g)}</button>
            ))}
          </div>
        </Field>
        <Field label={t(lang, 'photo')}>
          <div className="flex items-center gap-3">
            <input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await fileToDataUrl(f)); }} className="text-base" />
            {photo && <img src={photo} alt="Attached" className="h-16 w-16 rounded-xl object-cover" />}
          </div>
        </Field>
        <label className="flex min-h-[52px] items-center gap-3 text-lg">
          <input type="checkbox" checked={capsule} onChange={(e) => setCapsule(e.target.checked)} className="h-6 w-6 accent-sindoor" /> ⏳ {t(lang, 'capsule')}
        </label>
        {capsule && (
          <Field label={t(lang, 'unlockOn')}>
            <input type="date" value={unlock} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setUnlock(e.target.value)} className="input" />
          </Field>
        )}
        <label className="flex items-start gap-3 rounded-2xl bg-moss/10 p-4 text-lg font-semibold">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-7 w-7 shrink-0 accent-moss" />
          ✅ {t(lang, 'consent')}
        </label>
        <button onClick={save} className="min-h-[64px] w-full rounded-2xl bg-sindoor text-xl font-bold text-parchment shadow-card active:scale-[0.99]">{t(lang, 'save')}</button>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-base font-semibold text-ink/80">{label}</span>
      {children}
    </label>
  );
}
