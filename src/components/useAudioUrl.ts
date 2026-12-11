import { useEffect, useState } from 'react';
import { getAudio } from '../lib/db';
import type { Memory } from '../lib/types';

/** Loads a memory's real recorded audio blob from IndexedDB as an object URL. */
export function useAudioUrl(m: Memory | undefined) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let u: string | undefined;
    let alive = true;
    setUrl(undefined);
    if (m?.audioDataUrl) {
      setUrl(m.audioDataUrl);
      return () => { alive = false; };
    }
    if (m?.hasAudio) {
      getAudio(m.id).then((b) => {
        if (b && alive) { u = URL.createObjectURL(b); setUrl(u); }
      });
    }
    return () => { alive = false; if (u) URL.revokeObjectURL(u); };
  }, [m?.id, m?.hasAudio, m?.audioDataUrl]);
  return url;
}
