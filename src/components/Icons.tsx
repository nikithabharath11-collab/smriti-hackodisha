import type { ReactNode } from 'react';

export type IconName =
  | 'mic' | 'archive' | 'search' | 'book' | 'settings' | 'leaf' | 'lock' | 'close'
  | 'play' | 'pause' | 'stop' | 'download' | 'upload' | 'print' | 'qr' | 'clock' | 'refresh' | 'check';

const stroke = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export default function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  return (
    <svg {...stroke} className={className} aria-hidden>
      {PATHS[name]}
    </svg>
  );
}

const PATHS: Record<IconName, ReactNode> = {
  mic: <><rect x="9" y="3.5" width="6" height="10" rx="3" /><path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5V20M9 20h6" /></>,
  archive: <><path d="M4 8h16v11H4z" /><path d="M3 4h18v4H3zM10 12h4" /></>,
  search: <><circle cx="11" cy="11" r="6" /><path d="M20 20l-3.5-3.5" /></>,
  book: <><path d="M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 0-3 3z" /><path d="M5 4.5A3 3 0 0 0 8 7.5h11" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2.2M12 18.3V20.5M4.8 7.2l1.9 1.1M17.3 15.7l1.9 1.1M4.8 16.8l1.9-1.1M17.3 8.3l1.9-1.1" /></>,
  leaf: <><path d="M5 19C14 19 19 12 19 5 12 5 5 10 5 19z" /><path d="M9 15c2-2 4-4 8-6" /></>,
  lock: <><rect x="6" y="10" width="12" height="9" rx="1" /><path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" /></>,
  close: <><path d="M6 6l12 12M18 6L6 18" /></>,
  play: <><path d="M8 5.5v13l11-6.5z" /></>,
  pause: <><path d="M8 5.5v13M16 5.5v13" /></>,
  stop: <><rect x="6.5" y="6.5" width="11" height="11" /></>,
  download: <><path d="M12 4v11M7.5 11.5L12 16l4.5-4.5M5 20h14" /></>,
  upload: <><path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 20h14" /></>,
  print: <><path d="M7 8V4h10v4" /><rect x="5" y="8" width="14" height="8" /><path d="M8 14h8v6H8z" /></>,
  qr: <><rect x="4" y="4" width="6" height="6" /><rect x="14" y="4" width="6" height="6" /><rect x="4" y="14" width="6" height="6" /><path d="M14 14h2v2h-2zM18 14h2v6h-6v-2h4" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 8v4.5l3 2" /></>,
  refresh: <><path d="M20 12a8 8 0 1 1-2.2-5.5M20 4v5h-5" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
};
