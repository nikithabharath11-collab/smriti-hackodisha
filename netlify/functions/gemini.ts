import { clampStr, isRecord, json, readJson, softFallback } from '../lib/http';
import { featureId, generateText } from '../lib/upstream';

/** Proxies a single Gemini text prompt through Prune when PRUNE_API_KEY is set, else direct Gemini. */
export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const body = await readJson(req, 20_000);
  if (!body.ok) return body.response;
  if (!isRecord(body.value)) return json(400, { error: 'invalid_body' });
  const prompt = clampStr(body.value.prompt, 8000);
  if (!prompt) return json(400, { error: 'missing_prompt' });
  try {
    return await generateText(req, prompt, body.value.model, featureId(body.value.feature));
  } catch {
    return softFallback('on-device');
  }
}
