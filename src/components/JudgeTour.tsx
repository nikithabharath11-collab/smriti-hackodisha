const DISMISS = 'smriti.tourDismissed';

export function tourDismissed() {
  return localStorage.getItem(DISMISS) === '1';
}

export default function JudgeTour({ onOdia, onKui, onAsk, onTimeline, onQr, onDismiss }: {
  onOdia: () => void; onKui: () => void; onAsk: () => void; onTimeline: () => void; onQr: () => void; onDismiss: () => void;
}) {
  return (
    <section className="no-print rounded-3xl bg-ink p-4 text-parchment shadow-card sm:p-5" aria-label="Judge quick start">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-saffron">HackOdisha · zero setup</p>
          <h2 className="mt-1 font-serif text-2xl font-bold leading-tight">A one-minute tour of Smriti</h2>
          <p className="mt-1 text-sm text-parchment/75">No keys, no account. These five jumps use the sample family already on this phone.</p>
        </div>
        <button onClick={onDismiss} className="h-11 w-11 shrink-0 rounded-full bg-parchment/10 text-2xl" aria-label="Dismiss quick start">×</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Jump onClick={onOdia}>▶ Odia storybook</Jump>
        <Jump onClick={onKui}>▶ Kui lullaby</Jump>
        <Jump onClick={onAsk}>🔎 Ask Grandma</Jump>
        <Jump onClick={onTimeline}>🕰 Family timeline</Jump>
        <Jump onClick={onQr}>▦ Shareable QR</Jump>
      </div>
    </section>
  );
}

function Jump({ children, onClick }: { children: string; onClick: () => void }) {
  return <button onClick={onClick} className="min-h-[44px] rounded-full bg-saffron px-4 text-sm font-bold text-ink">{children}</button>;
}

export function dismissTour() {
  localStorage.setItem(DISMISS, '1');
}

export function reopenTour() {
  localStorage.removeItem(DISMISS);
}
