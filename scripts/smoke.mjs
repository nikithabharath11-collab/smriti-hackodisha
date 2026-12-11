import { createRequire } from 'node:module';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(path.join(process.cwd(), 'node_modules/vite/package.json'));
const esbuild = require('esbuild');
const dir = await mkdtemp(path.join(tmpdir(), 'smriti-smoke-'));
const outfile = path.join(dir, 'smoke.mjs');

await esbuild.build({
  entryPoints: [path.join(process.cwd(), 'scripts/smoke-entry.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  outfile,
  logLevel: 'silent',
});

try {
  await import(pathToFileURL(outfile).href);
} finally {
  await rm(dir, { recursive: true, force: true });
}
