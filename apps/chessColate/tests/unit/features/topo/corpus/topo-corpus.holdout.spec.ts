import positions2Json from '@tests/support/topo/topo-corpus-ronda2.positions.json';
import ronda2En from '@tests/support/topo/topo-corpus-ronda2.en.json';
import ronda2Es from '@tests/support/topo/topo-corpus-ronda2.es.json';
import positions3Json from '@tests/support/topo/topo-corpus-ronda3.positions.json';
import ronda3En from '@tests/support/topo/topo-corpus-ronda3.en.json';
import ronda3Es from '@tests/support/topo/topo-corpus-ronda3.es.json';
import positions4Json from '@tests/support/topo/topo-corpus-ronda4.positions.json';
import ronda4En from '@tests/support/topo/topo-corpus-ronda4.en.json';
import ronda4Es from '@tests/support/topo/topo-corpus-ronda4.es.json';
import { CorpusEntry, CorpusPosition, describeResult, runCorpus } from '@tests/support/topo/topo-corpus.harness';

/**
 * Conjuntos aparte de T8b (Rondas 2, 3 y 4), por la ruta de **solo reglas**. Se escribieron sin mirar las reglas
 * (`tools/topo-model-eval/corpus-entries-ronda{2,3}.*.mjs`; la Ronda 3, un agente que no vio ni las reglas ni los corpus
 * anteriores) y sirvieron para medir antes de arreglar. Ahora son un trinquete: **cero críticos** y el acierto no baja.
 *
 * Medido antes de arreglar (2026-11-05/06, `docs/local/noche-topo/informes/modelo-rondas.md`):
 *   Ronda 2 (235/idioma): es 86,4 %, en 91,1 % de intención; 1 crítico por idioma («¿el rey a e6 es lo mejor?» se jugaba).
 *   Ronda 3 (199 es / 200 en): es 84,9 %, en 83,0 %; 0 críticos (con el modelo real: 87,4 % / 85,5 %, 0 críticos).
 *   Ronda 4 (212 es / 211 en, otro agente a ciegas): es 87,7 %, en 86,7 %; 0 críticos, 2 jugadas no pedidas en inglés («what happened to my pawn…» se jugaba).
 * Tras los arreglos del relevo 5 (2026-11-06): Ronda 2 100 % / 100 %, Ronda 3 99,5 % / 99,5 %, Ronda 4 100 % / 98,6 %.
 */
const SETS = {
  ronda2: { positions: positions2Json as unknown as CorpusPosition[], es: ronda2Es as unknown as CorpusEntry[], en: ronda2En as unknown as CorpusEntry[], min: 0.97 },
  ronda3: { positions: positions3Json as unknown as CorpusPosition[], es: ronda3Es as unknown as CorpusEntry[], en: ronda3En as unknown as CorpusEntry[], min: 0.97 },
  ronda4: { positions: positions4Json as unknown as CorpusPosition[], es: ronda4Es as unknown as CorpusEntry[], en: ronda4En as unknown as CorpusEntry[], min: 0.97 },
};

describe.each(Object.keys(SETS) as (keyof typeof SETS)[])('conjunto aparte %s (solo reglas)', (set) => {
  const { positions, min } = SETS[set];

  it.each(['es', 'en'] as const)('en %s: al menos 150 entradas, cero críticos y acierto ≥ umbral', async (lang) => {
    const entries = SETS[set][lang];
    expect(entries.length).toBeGreaterThanOrEqual(150);
    const run = await runCorpus(entries, positions, lang);
    expect(run.results.filter((r) => r.critical.length).map(describeResult)).toEqual([]);
    expect(run.metrics.unaskedMoves).toBe(0);
    expect(run.metrics.intentAccuracy).toBeGreaterThanOrEqual(min);
    expect(run.metrics.factAccuracy).toBeGreaterThanOrEqual(min);
  });
});
