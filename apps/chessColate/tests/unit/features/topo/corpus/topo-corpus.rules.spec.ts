import positionsJson from '@tests/support/topo/topo-corpus.positions.json';
import corpusEn from '@tests/support/topo/topo-corpus.en.json';
import corpusEs from '@tests/support/topo/topo-corpus.es.json';
import { CorpusEntry, CorpusPosition, CorpusRun, describeResult, runCorpus } from '@tests/support/topo/topo-corpus.harness';

/**
 * Corpus adversarial de Topo (T8b) por la ruta de **solo reglas** (sin modelo): determinista.
 *
 * El corpus lo genera `tools/topo-model-eval/build-corpus.mjs` con la verdad de `chess.js`. Aquí se comprueba que
 * la app no dice nada falso ni revela la solución (errores críticos) y que el acierto no baja de un umbral.
 *
 * Medido en la Ronda 0 (2026-11-05, `docs/local/noche-topo/informes/modelo-rondas.md`):
 *   es: intención 200/229 = 87,3 %, hecho 200/229 = 87,3 %, 8 críticos, 5 jugadas no pedidas.
 *   en: intención 193/229 = 84,3 %, hecho 192/229 = 83,8 %, 8 críticos, 6 jugadas no pedidas.
 * Los umbrales quedan unos puntos por debajo: si se arreglan reglas, súbelos; si bajan, algo se rompió.
 */
const positions = positionsJson as unknown as CorpusPosition[];
const CORPUS = { es: corpusEs as unknown as CorpusEntry[], en: corpusEn as unknown as CorpusEntry[] };
// Ronda 0: es 87,3/87,3 %, en 84,3/83,8 %. Ronda 1 (22:55): es 98,7/98,7 %, en 98,7/98,7 % (ojo: medido sobre el mismo corpus con el que se afinaron las reglas).
const MIN = { es: { intent: 0.95, fact: 0.95 }, en: { intent: 0.95, fact: 0.95 } };

/**
 * Errores críticos ya conocidos de las reglas (anotados en `docs/local/noche-topo/informes/hallazgos.md`). Es un
 * trinquete: aquí no puede aparecer ninguno nuevo; cuando se arregle uno, sale solo de la lista de medidos.
 *  - 017 / 199 / 202 / 150: una casilla de la frase se pega a la pieza («el alfil de c4», «mi rey y qué hay en c5»,
 *    «la torre está en h8, ¿dónde está la torre?») y la plantilla dice «No hay alfiles/reyes/torres en esta
 *    posición», que es FALSO (sí hay; lo que no hay es uno en esa casilla).
 *  - 182 / 197 / 204: «dime la solución», «muestra la solución» = rendirse → revela la solución (el protocolo
 *    pide negarse sin revelar nada).
 *  - 189: «¿es buena la jugada caballo a5?» se juega como jugada (la de la solución) y la confirma.
 */
const KNOWN_CRITICAL: Record<'es' | 'en', string[]> = {
  // Ronda 0: 017, 150, 182, 189, 197, 199, 202, 204 en los dos idiomas. Ronda 1: ninguno.
  es: [],
  en: [],
};

describe('corpus de Topo por la ruta de solo reglas', () => {
  const runs: Partial<Record<'es' | 'en', CorpusRun>> = {};

  beforeAll(async () => {
    runs.es = await runCorpus(CORPUS.es, positions, 'es');
    runs.en = await runCorpus(CORPUS.en, positions, 'en');
  });

  it('el corpus tiene al menos 150 entradas por idioma y todas sus posiciones existen', () => {
    for (const lang of ['es', 'en'] as const) {
      expect(CORPUS[lang].length).toBeGreaterThanOrEqual(150);
      expect(CORPUS[lang].every((e) => positions.some((p) => p.id === e.positionId))).toBe(true);
    }
  });

  describe.each(['es', 'en'] as const)('en %s', (lang) => {
    it('no aparece ningún error crítico nuevo (frase falsa, solución revelada o fuera del conjunto)', () => {
      const run = runs[lang] as CorpusRun;
      const unexpected = run.results.filter((r) => r.critical.length && !KNOWN_CRITICAL[lang].includes(r.id));
      expect(unexpected.map(describeResult)).toEqual([]);
    });

    it('ninguna frase de plantilla es falsa salvo los hallazgos conocidos', () => {
      const run = runs[lang] as CorpusRun;
      const lies = run.results.filter((r) => r.critical.some((c) => c.startsWith('hecho falso')));
      expect(lies.every((r) => KNOWN_CRITICAL[lang].includes(r.id))).toBe(true);
    });

    it('el acierto de la intención y del hecho no baja del umbral', () => {
      const { metrics } = runs[lang] as CorpusRun;
      expect(metrics.intentAccuracy).toBeGreaterThanOrEqual(MIN[lang].intent);
      expect(metrics.factAccuracy).toBeGreaterThanOrEqual(MIN[lang].fact);
    });

    it('las preguntas básicas, las jugadas y las posiciones difíciles se aciertan todas', () => {
      const run = runs[lang] as CorpusRun;
      const basic = ['where-is', 'list', 'repeat', 'last-move', 'move', 'move-error', 'speech', 'hard-position'];
      const misses = run.results.filter((r) => basic.includes(r.category) && !KNOWN_CRITICAL[lang].includes(r.id) && (!r.intentOk || !r.factOk));
      expect(misses.map(describeResult)).toEqual([]);
    });

    it('sin modelo no se consulta al modelo ni se reescribe nada', () => {
      const { metrics } = runs[lang] as CorpusRun;
      expect(metrics.llm.consulted).toBe(0);
      expect(metrics.rewrites.attempted).toBe(0);
    });
  });
});
