/**
 * Evaluación de Topo con el **modelo real**, dentro del navegador de pruebas (donde el modelo ya está en la caché).
 *
 * Empaquetar (desde la raíz del repo):
 *   node_modules/.bin/esbuild tools/topo-model-eval/browser-entry.ts --bundle --format=iife --platform=browser \
 *     --tsconfig=apps/chessColate/tsconfig.json --outfile=/tmp/topo-eval/topo-eval.js
 * Inyectar en `/topo` con la IA local lista (`page.addScriptTag({ path })`) y llamar a
 *   `await window.topoEval('es', 'model')`  → ruta de la app (reglas → modelo si no entienden → verificador)
 *   `await window.topoEval('es', 'modelOnly')` → TODAS las entradas por el modelo (mide al modelo solo)
 *   `await window.topoEval('es', 'rules')` → solo reglas
 * Usa el generador del `TopoLlmService` de la página (mismos prompts: `topo-llm-prompt.util.ts`).
 */
import { BlindColor, BlindLang } from '@features/topo/models/topo.model';
import { acceptQuery, passesSelfTest, queryMessages, rewriteMessages, SELF_TEST_PROBES } from '@features/topo/utils/topo-llm-prompt.util';
import positionsJson from '../../apps/chessColate/tests/support/topo/topo-corpus.positions.json';
import corpusEn from '../../apps/chessColate/tests/support/topo/topo-corpus.en.json';
import corpusEs from '../../apps/chessColate/tests/support/topo/topo-corpus.es.json';
import { CorpusEntry, CorpusPosition, describeResult, intentMatches, runCorpus } from '../../apps/chessColate/tests/support/topo/topo-corpus.harness';

type Generate = (messages: unknown[], maxNewTokens: number) => Promise<string | null>;

let positions = positionsJson as unknown as CorpusPosition[];
let CORPUS: Record<BlindLang, CorpusEntry[]> = { es: corpusEs as unknown as CorpusEntry[], en: corpusEn as unknown as CorpusEntry[] };

function generator(): Generate {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  const llm = w.ng.getComponent(document.querySelector('app-topo')).llm;
  if (!llm.ready) throw new Error('La IA local no está lista');
  return (messages, n) => llm.generate(messages, n);
}

const timed = async <T>(times: number[], fn: () => Promise<T>): Promise<T> => {
  const t0 = performance.now();
  try {
    return await fn();
  } finally {
    times.push(performance.now() - t0);
  }
};

const stats = (times: number[]) => {
  const s = [...times].sort((a, b) => a - b);
  return { calls: s.length, medianMs: Math.round(s[Math.floor(s.length / 2)] ?? 0), maxMs: Math.round(s[s.length - 1] ?? 0) };
};

/**
 * `limit`: las N primeras entradas; `stride` > 1: una de cada `stride` (muestra repartida por categorías, para comparar
 * modelos sin pasar el corpus entero).
 */
async function topoEval(lang: BlindLang, mode: 'rules' | 'model' | 'modelOnly', limit?: number, stride = 1) {
  const entries = CORPUS[lang].filter((_, i) => i % stride === 0).slice(0, limit ?? undefined);
  if (mode === 'modelOnly') {
    const generate = generator();
    const times: number[] = [];
    const byId = new Map(positions.map((p) => [p.id, p]));
    let ok = 0;
    let answered = 0;
    const misses: string[] = [];
    for (const e of entries) {
      const pos = byId.get(e.positionId) as CorpusPosition & { playerColor?: BlindColor };
      const color = (pos.playerColor ?? (pos.askFen?.split(' ')[1] as BlindColor) ?? 'w') as BlindColor;
      if (!e.input.trim()) continue;
      const raw = await timed(times, () => generate(queryMessages(e.input, color), 48));
      const q = raw ? acceptQuery(raw, e.input, color) : null;
      if (q) answered++;
      const good = q ? intentMatches(e.expected, q, []) : e.expected.kind === 'refuse';
      if (good) ok++;
      else misses.push(`${e.id} [${e.category}] «${e.input.slice(0, 70)}» → ${raw?.slice(0, 90) ?? 'null'}`);
    }
    return { lang, mode, total: entries.length, intentOk: ok, intentAccuracy: ok / entries.length, accepted: answered, latency: stats(times), misses };
  }
  const opts =
    mode === 'model'
      ? (() => {
          const generate = generator();
          const qt: number[] = [];
          const rt: number[] = [];
          return {
            qt,
            rt,
            toQuery: (text: string, color: BlindColor) => timed(qt, () => generate(queryMessages(text, color), 48)),
            rewrite: (template: string, l: BlindLang) => timed(rt, () => generate(rewriteMessages(template, l), 60)),
          };
        })()
      : null;
  const run = await runCorpus(entries, positions, lang, opts ? { toQuery: opts.toQuery, rewrite: opts.rewrite } : {});
  const failures = run.results.filter((r) => !r.intentOk || !r.factOk || r.critical.length).map(describeResult);
  const rejected = run.results.flatMap((r) => r.rewrites.filter((w) => !w.accepted).map((w) => `${r.id}: «${w.template}» → «${(w.raw ?? '').slice(0, 120)}» (${w.reason})`));
  return {
    metrics: run.metrics,
    queryLatency: opts ? stats(opts.qt) : null,
    rewriteLatency: opts ? stats(opts.rt) : null,
    failures,
    rejectedRewrites: rejected,
  };
}

/**
 * Para medir con otro corpus (p. ej. el conjunto aparte de la Ronda 2) sin volver a empaquetar. `newPositions`:
 * las posiciones de ese conjunto (`topo-corpus-ronda2.positions.json`), si trae posiciones nuevas.
 */
function setCorpus(lang: BlindLang, entries: CorpusEntry[], newPositions?: CorpusPosition[]) {
  CORPUS = { ...CORPUS, [lang]: entries };
  if (newPositions) positions = newPositions;
}

/**
 * T8b §2.4 (alternativas): carga OTRO modelo con Transformers.js desde el CDN (misma versión que la app) y lo pone
 * en el `TopoLlmService` de la página, para medirlo con el mismo arnés. Quita los bloques `<think>` de Qwen3.
 * Devuelve tamaño descargado, tiempo de carga y la autoprueba. `topoRestoreModel()` vuelve al de la app (recargar).
 *   await window.topoUseModel('onnx-community/gemma-3-270m-it-ONNX', 'webgpu', 'q4')
 */
async function useModel(id: string, device: 'webgpu' | 'wasm' = 'webgpu', dtype = 'q4', noThink = false) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  const T = await new Function('u', 'return import(u)')('https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2');
  T.env.allowLocalModels = false;
  T.env.useBrowserCache = true;
  const files = new Map<string, number>();
  const t0 = performance.now();
  const pipe = await T.pipeline('text-generation', id, {
    device,
    dtype,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    progress_callback: (info: any) => {
      if (info?.status === 'progress' && info.file) files.set(info.file, info.total ?? 0);
    },
  });
  const loadMs = Math.round(performance.now() - t0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const gen = async (messages: any[], options: Record<string, unknown>) => {
    const msgs = noThink ? messages.map((m, i) => (i === 0 && m.role === 'system' ? { ...m, content: `${m.content}\n/no_think` } : m)) : messages;
    const out = await pipe(msgs, options);
    const g = out?.[0]?.generated_text;
    if (Array.isArray(g)) {
      const last = g[g.length - 1];
      if (last && typeof last.content === 'string') last.content = last.content.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim();
    }
    return out;
  };
  const llm = w.ng.getComponent(document.querySelector('app-topo')).llm;
  llm.generator = gen;
  llm.tokenizer = pipe.tokenizer;
  llm.state.set('ready');
  const probes: string[] = [];
  for (const probe of SELF_TEST_PROBES) {
    const t = performance.now();
    const o = await gen(rewriteMessages(probe.text, 'es'), { max_new_tokens: 32, do_sample: false });
    const reply = String(o?.[0]?.generated_text?.at?.(-1)?.content ?? '');
    probes.push(`${passesSelfTest(reply, probe.square) ? 'ok' : 'FALLA'} ${Math.round(performance.now() - t)} ms «${reply.slice(0, 80)}»`);
  }
  let bytes = 0;
  files.forEach((b) => (bytes += b));
  return { id, device, dtype, loadMs, downloadedMB: Math.round(bytes / 1e6), probes };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).topoUseModel = useModel;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).topoEval = topoEval;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).topoSetCorpus = setCorpus;
