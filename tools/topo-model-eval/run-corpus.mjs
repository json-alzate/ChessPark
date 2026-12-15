#!/usr/bin/env node
/**
 * Pasa el corpus de Topo por la ruta de SOLO REGLAS en Node (sin Jest) e imprime las métricas. Sirve de base para
 * `eval.mjs` (modelo real): el mismo arnés, con `toQuery`/`rewrite` del modelo.
 *
 *   node tools/topo-model-eval/run-corpus.mjs            # métricas es/en
 *   node tools/topo-model-eval/run-corpus.mjs --fail     # y una línea por cada entrada fallida
 *   node tools/topo-model-eval/run-corpus.mjs --json out.json
 *   node tools/topo-model-eval/run-corpus.mjs --set ronda2   # conjunto aparte (topo-corpus-ronda2.*.json)
 *
 * El arnés (`apps/chessColate/tests/support/topo/topo-corpus.harness.ts`) es TypeScript con alias de la app; se
 * empaqueta con esbuild (lee los `paths` de `apps/chessColate/tsconfig.json`):
 *
 *   node_modules/.bin/esbuild apps/chessColate/tests/support/topo/topo-corpus.harness.ts --bundle --platform=node \
 *     --format=esm --target=node18 --tsconfig=apps/chessColate/tsconfig.json --outfile=<tmp>/topo-harness.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const support = join(root, 'apps/chessColate/tests/support/topo');

/** Empaqueta el arnés para Node y lo importa. */
export async function loadHarness() {
  const out = join(mkdtempSync(join(tmpdir(), 'topo-harness-')), 'topo-harness.mjs');
  execFileSync(
    join(root, 'node_modules/.bin/esbuild'),
    [
      join(support, 'topo-corpus.harness.ts'),
      '--bundle',
      '--platform=node',
      '--format=esm',
      '--target=node18',
      `--tsconfig=${join(root, 'apps/chessColate/tsconfig.json')}`,
      `--outfile=${out}`,
      '--log-level=warning',
    ],
    { stdio: 'inherit' }
  );
  return import(pathToFileURL(out).href);
}

/** `set`: conjunto aparte (p. ej. 'ronda2' → `topo-corpus-ronda2.*.json`); sin él, el corpus principal. */
export function loadCorpus(lang, set = null) {
  const sfx = set ? `-${set}` : '';
  return {
    positions: JSON.parse(readFileSync(join(support, `topo-corpus${sfx}.positions.json`), 'utf8')),
    entries: JSON.parse(readFileSync(join(support, `topo-corpus${sfx}.${lang}.json`), 'utf8')),
  };
}

const pct = (x) => `${(x * 100).toFixed(1)} %`;

async function main() {
  const args = process.argv.slice(2);
  const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;
  const set = args.includes('--set') ? args[args.indexOf('--set') + 1] : null;
  const harness = await loadHarness();
  const report = {};
  for (const lang of ['es', 'en']) {
    const { positions, entries } = loadCorpus(lang, set);
    const { results, metrics } = await harness.runCorpus(entries, positions, lang);
    report[lang] = { metrics, results };
    console.log(
      `${lang}: intención ${metrics.intentOk}/${metrics.total} (${pct(metrics.intentAccuracy)}) · hecho ${metrics.factOk}/${metrics.total} (${pct(metrics.factAccuracy)}) · ` +
        `críticos ${metrics.criticalErrors} · jugadas no pedidas ${metrics.unaskedMoves} · latencia mediana ${metrics.latency.medianMs} ms, peor ${metrics.latency.maxMs} ms`
    );
    console.log(`  por categoría (intención/hecho/total): ${Object.entries(metrics.byCategory).map(([k, v]) => `${k} ${v.intentOk}/${v.factOk}/${v.total}`).join(' · ')}`);
    for (const c of metrics.critical) console.log(`  ⚠ ${c.id} «${c.input.slice(0, 70)}»: ${c.reasons.join('; ')}`);
    if (args.includes('--fail')) for (const r of results.filter((x) => !x.intentOk || !x.factOk)) console.log(`  ✗ ${harness.describeResult(r)}`);
  }
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(report, null, 1));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
