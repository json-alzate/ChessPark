import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '.build', 'debug.cjs');
await build({ entryPoints: [join(here, 'debug.ts')], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error', tsconfig: join(here, 'tsconfig.json') });
const { createRequire } = await import('node:module');
createRequire(import.meta.url)(out);
