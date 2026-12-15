#!/usr/bin/env node
// Empaqueta playtest.ts con esbuild y lo juega: node tools/runner-playtest/run.mjs [zona]
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const zone = Number(process.argv[2] ?? 1);
const out = join(here, '.build', 'playtest.cjs');
await build({ entryPoints: [join(here, 'playtest.ts')], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error', tsconfig: join(here, 'tsconfig.json') });
const { createRequire } = await import('node:module');
createRequire(import.meta.url)(out);
const t0 = Date.now();
const { problems, doors } = globalThis.playZone(zone);
const dir = join(root, 'docs', 'local', `niveles-zona${zone}`);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'playtest.json'), JSON.stringify({ zone, problems, doors }, null, 1));
const pct = (x) => `${Math.round(x * 100)}%`;
const lines = [`# Banco de pruebas · zona ${zone}`, '', `Problemas de diseño: ${Object.keys(problems).length ? JSON.stringify(problems) : 'ninguno'}`, '',
  '| Nivel | Puerta | Pos. | ¿Se puede? | Toques | Tolerancia ± (s) | Tramo (s) | Hasta la puerta (s) | Galletas (perfecto) | Fino σ.05 | Normal σ.08 | Despistado σ.12 (choques medios) |',
  '|---|---|---|---|---|---|---|---|---|---|---|---|'];
for (const d of doors) {
  const n = d.noisy;
  lines.push(`| ${d.level} ${d.kind} | ${d.door} | ${d.fen} | ${d.possible ? 'sí' : '**NO**'} | ${d.taps} | ${d.tolerance.toFixed(2)} | ${d.trackSeconds.toFixed(1)} | ${d.runSeconds.toFixed(1)} | ${d.cookiesPerfect} | ${n[0] ? pct(n[0].clean) : '-'} | ${n[1] ? pct(n[1].clean) : '-'} | ${n[2] ? `${pct(n[2].clean)} (${n[2].avgHits.toFixed(2)})` : '-'} |`);
}
writeFileSync(join(dir, 'playtest.md'), lines.join('\n') + '\n');
console.log(lines.join('\n'));
console.log(`\n${doors.length} puertas en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
