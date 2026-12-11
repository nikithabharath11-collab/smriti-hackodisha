import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { Memory } from '../lib/types';
import { langNative } from '../lib/i18n';
import { publishShare, type PublishedShare } from '../lib/shareClient';

export function useQr(text: string | undefined, width = 640) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    if (!text) { setSrc(undefined); return; }
    let alive = true;
    const ecc: 'L' | 'M' = text.length > 900 ? 'L' : 'M';
    QRCode.toDataURL(text, { width, margin: 1, errorCorrectionLevel: ecc, color: { dark: '#1E2436', light: '#FAF6F0' } })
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
  g.fillStyle = '#FAF6F0'; g.fillRect(0, 0, 900, 1200);
  g.strokeStyle = '#B84A27'; g.lineWidth = 14; g.strokeRect(30, 30, 840, 1140);
  g.strokeStyle = '#D9822B'; g.lineWidth = 3; g.strokeRect(58, 58, 784, 1084);
  g.fillStyle = '#B84A27'; g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center';
  g.fillText('SMRITI · HEIRLOOM MEMORY TAG', 450, 140);
  const img = new Image();
  await new Promise((r) => { img.onload = r; img.src = qr; });
  g.drawImage(img, 190, 190, 520, 520);
  g.fillStyle = '#1E2436'; g.font = 'bold 44px Georgia, serif';
  wrap(g, m.title, 450, 800, 760, 54);
  g.font = '30px sans-serif'; g.fillStyle = '#1E2436';
  g.fillText(`${m.speaker} · ${langNative(m.language)}`, 450, 960);
  g.fillStyle = '#B84A27'; g.font = 'italic 28px Georgia, serif';
  g.fillText('Scan to hear this story in their own voice', 450, 1040);
  g.fillStyle = '#4F6B4A'; g.font = 'bold 22px sans-serif';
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
        <div id="qr-print" className="rounded-[28px] border-[10px] border-sindoor bg-parchment p-6 text-center shadow-2xl">
          <div className="rounded-2xl border-2 border-saffron p-5">
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-sindoor">Smriti · Heirloom memory tag</p>
            {qr ? <img src={qr} alt={`QR code linking to ${m.title}`} className="mx-auto my-4 w-72 max-w-full" /> : <div className="mx-auto my-4 h-72 w-72 max-w-full animate-pulse rounded-xl bg-sand" />}
            <h3 className="font-serif text-2xl font-bold leading-tight">{m.title}</h3>
            <p className="mt-1 text-lg">{m.speaker} · {langNative(m.language)}</p>
            <p className="mt-2 font-serif italic text-sindoor">Scan to hear this story in their own voice</p>
            <p className="mt-2 text-xs font-bold uppercase tracking-wider text-moss">Real voice only — no voice cloning</p>
            <p className="mt-2 break-all text-[11px] text-ink/50">{hostLine}</p>
          </div>
        </div>
        <p className="mt-3 text-center text-sm text-parchment/90">
          {link?.mode === 'vault'
            ? 'Anyone who scans this — even on another phone — opens the storybook. The words travel inside the code, and the recording and photo load from the family share.'
            : link?.mode === 'pocket'
              ? 'Pocket card: the words are inside the QR itself, so another phone can open the story and hear a voice preview with no account and no server.'
              : 'Building a link another phone can open…'}
          {' '}Tape it onto the brass lamp, the recipe book, or the photo album.
        </p>
        <div className="no-print mt-3 grid grid-cols-3 gap-2">
          <button disabled={!qr} onClick={() => qr && downloadCard(m, qr)} className="min-h-[52px] rounded-2xl bg-saffron font-bold text-ink">⬇ PNG</button>
          <button onClick={print} className="min-h-[52px] rounded-2xl bg-parchment font-bold text-ink">🖨 Print</button>
          <button onClick={onClose} className="min-h-[52px] rounded-2xl bg-ink font-bold text-parchment ring-1 ring-parchment/30">Close</button>
        </div>
      </div>
    </div>
  );
}
