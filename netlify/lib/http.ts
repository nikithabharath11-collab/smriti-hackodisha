/** Small helpers for Netlify Functions. No secrets are read into logs or responses. */

export function env(name: string): string {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.[name]?.trim() ?? '';
}

export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

/**
 * Unconfigured or rejected upstream. HTTP 200 so DevTools does not log a failed request.
 * The body never includes keys, prompts, audio, or upstream error text.
 */
export function softFallback(mode: 'on-device' | 'pocket'): Response {
  return json(200, { fallback: true, mode });
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export async function readJson(req: Request, maxChars: number): Promise<{ ok: true; value: unknown } | { ok: false; response: Response }> {
  if (req.method === 'OPTIONS') return { ok: false, response: new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } }) };
  const len = Number(req.headers.get('content-length') || '0');
  if (Number.isFinite(len) && len > maxChars) return { ok: false, response: json(413, { error: 'too_large' }) };
  let text = '';
  try {
    text = await req.text();
  } catch {
    return { ok: false, response: json(400, { error: 'invalid_body' }) };
  }
  if (text.length > maxChars) return { ok: false, response: json(413, { error: 'too_large' }) };
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, response: json(400, { error: 'invalid_json' }) };
  }
}

export function clampStr(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

export function finite(v: unknown, max = 1_000_000): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, max);
}
