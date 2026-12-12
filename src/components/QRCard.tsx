import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { Memory } from '../lib/types';
import { langNative } from '../lib/i18n';
import { publishShare, type PublishedShare } from '../lib/shareClient';
import { catalogNo } from '../lib/util';
import Icon from './Icons';

export function useQr(text: string | undefined, width = 640) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    if (!text) { setSrc(undefined); return; }
    let alive = true;
    const ecc: 'L' | 'M' = text.length > 900 ? 'L' : 'M';
    QRCode.toDataURL(text, { width, margin: 1, errorCorrectionLevel: ecc, color: { dark: '#16263B', light: '#F6F2EA' } })
      .then((url) => { if (alive) setSrc(url); })
      .catch(() => { if (alive) setSrc(undefined); });
    return () => { alive = false; };
  }, [text, width]);
  return src;
}

async function downloadCard(m: Memory, qr: string) {
  const c = document.createElement('canvas');
  c.width = 900; c.height = 1200;
  const g = c.getContext('2d')!;
  g.fillStyle = '#F6F2EA'; g.fillRect(0, 0, 900, 1200);
  g.strokeStyle = '#0F1C2E'; g.lineWidth = 18; g.strokeRect(24, 24, 852, 1152);
  g.strokeStyle = '#B8862D'; g.lineWidth = 2; g.strokeRect(52, 52, 796, 1096);
  g.fillStyle = '#16263B'; g.font = 'bold 28px Georgia, serif'; g.textAlign = 'center';
  g.fillText('SMRITI  ·  HEIRLOOM MEMORY TAG', 450, 130);
  const img = new Image();
  await new Promise((r) => { img.onload = r; img.src = qr; });
  g.drawImage(img, 190, 190, 520, 520);
  g.fillStyle = '#16263B'; g.font = 'bold 44px Georgia, serif';
  wrap(g, m.title, 450, 800, 760, 54);
  g.font = '30px sans-serif'; g.fillStyle = '#16263B';
  g.fillText(`${m.speaker} · ${langNative(m.language)}`, 450, 960);
  g.fillStyle = '#16263B'; g.font = 'italic 28px Georgia, serif';
  g.fillText('Scan to hear this story in their own voice', 450, 1040);
  g.fillStyle = '#245946'; g.font = 'bold 22px sans-serif';
  g.fillText('REAL VOICE ONLY — NO VOICE CLONING', 450, 1100);
  const a = document.createElement('a');
  a.download = `smriti-${m.id}.png`; a.href = c.toDataURL('image/png'); a.click();
}
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(' '); let line = ''; let yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > max && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = test;
  }
  g.fillText(line, x, yy);
}

export default function QRCard({ m, onClose }: { m: Memory; onClose: () => void }) {
  const [link, setLink] = useState<PublishedShare>();
  useEffect(() => {
    let alive = true;
    publishShare(m).then((published) => { if (alive) setLink(published); });
    return () => { alive = false; };
  }, [m]);
  const qr = useQr(link?.url);
  const print = () => { document.body.classList.add('print-qr'); window.print(); setTimeout(() => document.body.classList.remove('print-qr'), 500); };
  const hostLine = link ? link.url.replace(/^https?:\/\//, '').split('#')[0] : 'Preparing a cross-device link…';
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="mx-auto max-w-md">
        <div id="qr-print" className="border-8 border-indigo bg-khadi p-6 text-center">
          <div className="border border-brass p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-ink">{catalogNo(m.id)} · Heirloom memory tag</p>
            {qr ? <img src={qr} alt={`QR code linking to ${m.title}`} className="mx-auto my-4 w-72 max-w-full" /> : <div className="mx-auto my-4 h-72 w-72 max-w-full animate-pulse bg-sand" />}
            <h3 className="font-serif text-2xl font-bold leading-tight">{m.title}</h3>
            <p className="mt-1 text-lg">{m.speaker} · {langNative(m.language)}</p>
            <p className="mt-2 font-serif italic text-ink">Scan to hear this story in their own voice</p>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-leaf">Real voice only — no voice cloning</p>
            <p className="mt-2 break-all text-[11px] text-ink/50">{hostLine}</p>
          </div>
        </div>
        <p className="mt-3 text-center text-sm text-khadi">
          {link?.mode === 'vault'
            ? 'Anyone who scans this — even on another phone — opens the storybook. The words travel inside the code, and the recording and photo load from the family share.'
            : link?.mode === 'pocket'
              ? 'Pocket card: the words are inside the QR itself, so another phone can open the story and hear a voice preview with no account and no server.'
              : 'Building a link another phone can open…'}
          {' '}Tape it onto the brass lamp, the recipe book, or the photo album.
        </p>
        <div className="no-print mt-3 grid grid-cols-3 gap-2">
          <button disabled={!qr} onClick={() => qr && downloadCard(m, qr)} className="inline-flex min-h-[52px] items-center justify-center gap-2 bg-brass font-bold text-ink"><Icon name="download" className="h-4 w-4" /> PNG</button>
          <button onClick={print} className="inline-flex min-h-[52px] items-center justify-center gap-2 bg-khadi font-bold text-ink"><Icon name="print" className="h-4 w-4" /> Print</button>
          <button onClick={onClose} className="min-h-[52px] bg-indigo font-bold text-white">Close</button>
        </div>
      </div>
    </div>
  );
}
