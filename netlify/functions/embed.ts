import { clampStr, isRecord, json, readJson, softFallback } from '../lib/http';
import { generateEmbedding } from '../lib/upstream';

/** Proxies a Gemini embedding through Prune when PRUNE_API_KEY is set, else direct Gemini. */
export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const body = await readJson(req, 16_000);
  if (!body.ok) return body.response;
  if (!isRecord(body.value)) return json(400, { error: 'invalid_body' });
  const text = clampStr(body.value.text, 6000);
  if (!text) return json(400, { error: 'missing_text' });
  try {
    return await generateEmbedding(req, text);
  } catch {
    return softFallback('on-device');
  }
}
