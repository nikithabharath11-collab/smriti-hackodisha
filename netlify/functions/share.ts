import { env, isRecord, json, readJson } from '../lib/http';
import { sanitizeShare } from '../lib/shareGuard';

const ID = /^[a-zA-Z0-9_-]{4,80}$/;

function blobsReady(): boolean {
  return Boolean(env('NETLIFY') || env('NETLIFY_BLOBS_CONTEXT') || env('SITE_ID'));
}

async function store() {
  const { getStore } = await import('@netlify/blobs');
  return getStore({ name: 'smriti-shares', consistency: 'strong' });
}

/**
 * Cross-device memory shares.
 * Deployed on Netlify this uses Blobs. Anywhere else it reports blobs_unavailable
 * so the app can fall back to a compact QR snapshot.
 */
export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'GET') {
    const id = new URL(req.url).searchParams.get('id')?.trim() ?? '';
    if (!ID.test(id)) return json(400, { error: 'invalid_id' });
    if (!blobsReady()) return json(503, { error: 'blobs_unavailable' });
    try {
      const saved = await (await store()).get(`share:${id}`, { type: 'json' });
      if (!saved || !isRecord(saved)) return json(404, { error: 'not_found' });
      return json(200, { memory: saved, mode: 'blobs' });
    } catch {
      return json(503, { error: 'blobs_unavailable' });
    }
  }

  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const body = await readJson(req, 4_800_000);
  if (!body.ok) return body.response;
  const share = sanitizeShare(body.value);
  if (!share) return json(400, { error: 'invalid_memory' });
  if (!blobsReady()) return json(503, { error: 'blobs_unavailable' });
  try {
    const bin = await store();
    const key = `share:${share.id}`;
    if (share.sample) {
      const existing = await bin.get(key, { type: 'json' });
      if (isRecord(existing) && existing.id === share.id) return json(200, { id: share.id, mode: 'blobs', stored: 'kept' });
    }
    await bin.setJSON(key, share);
    return json(200, { id: share.id, mode: 'blobs', stored: 'saved' });
  } catch {
    return json(503, { error: 'blobs_unavailable' });
  }
}
