import Icon from './Icons';

const DISMISS = 'smriti.tourDismissed';

export function tourDismissed() {
  return localStorage.getItem(DISMISS) === '1';
}

const STOPS: { n: string; label: string; key: 'onOdia' | 'onKui' | 'onAsk' | 'onTimeline' | 'onQr' }[] = [
  { n: '01', label: 'Odia storybook', key: 'onOdia' },
  { n: '02', label: 'Kui lullaby', key: 'onKui' },
  { n: '03', label: 'Ask Grandma', key: 'onAsk' },
  { n: '04', label: 'Family timeline', key: 'onTimeline' },
  { n: '05', label: 'Shareable QR', key: 'onQr' },
];

export default function JudgeTour(props: {
  onOdia: () => void; onKui: () => void; onAsk: () => void; onTimeline: () => void; onQr: () => void; onDismiss: () => void;
}) {
  return (
    <section className="no-print border border-rule border-l-4 border-l-brass bg-paper" aria-label="Judge quick start">
      <div className="flex items-center justify-between gap-3 border-b border-rule px-4 py-3">
        <div>
          <p className="kicker">Index / guided tour</p>
          <h2 className="font-serif text-xl font-bold leading-tight">Five stops. No account.</h2>
        </div>
        <button onClick={props.onDismiss} className="flex h-11 w-11 items-center justify-center border border-rule text-ink" aria-label="Dismiss quick start"><Icon name="close" /></button>
      </div>
      <ol className="divide-y divide-rule">
        {STOPS.map((stop) => (
          <li key={stop.n}>
            <button onClick={props[stop.key]} className="flex min-h-[48px] w-full items-baseline gap-4 px-4 py-2 text-left hover:bg-sand">
              <span className="font-mono text-sm text-ink">{stop.n}</span>
              <span className="font-serif text-lg">{stop.label}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function dismissTour() {
  localStorage.setItem(DISMISS, '1');
}

export function reopenTour() {
  localStorage.removeItem(DISMISS);
}
