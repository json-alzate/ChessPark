/**
 * El jugador del banco de pruebas (`playtest.ts`) y del bot del navegador (`browser-bot.ts`): el motor real del Chess Runner, un jugador
 * perfecto, la tolerancia y un jugador que reacciona como una persona. Sin pantalla.
 */
import { RunnerState } from '../../apps/chessColate/src/app/features/chess-runner/models/runner.model';
import { jump, stepRun } from '../../apps/chessColate/src/app/features/chess-runner/utils/runner-engine.util';

export const STEP = 1 / 120;
/** Cada cuánto decide el jugador perfecto (s): 4 pasos del motor. */
export const DECIDE = STEP * 4;
/** Ancho lógico del lienzo en un móvil de 393 px (lo que se ve por delante). */
export const WIDTH = 196;
export const NOISE = [0.05, 0.08, 0.12];
export const TRIES = 40;

/** Posiciones de ejemplo para la antesala (pocas piezas, muchas, falanges posibles). */
export const FENS = [
  '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
  'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
  '2r3k1/1p3ppp/p1n1p3/3pP3/3P1P2/P1N5/1P4PP/2R3K1 b - - 0 1',
];

export interface Outcome {
  ok: boolean;
  hits: number;
  cookies: number;
  seconds: number;
  taps: number[];
}

export const dead = (events: ReturnType<typeof stepRun>['events']) => !!(events.fell || events.stumbled || events.struck || events.knocked);

/** Juega con unos toques dados (en segundos de carrera) y cuenta. */
export function replay(start: RunnerState, taps: readonly number[]): Outcome {
  let state = start;
  let hits = 0;
  let next = 0;
  const sorted = [...taps].sort((a, b) => a - b);
  while (state.phase !== 'done' && state.time < 120) {
    while (next < sorted.length && sorted[next] <= state.time) {
      state = jump(state).state;
      next++;
    }
    const r = stepRun(state, STEP);
    state = r.state;
    if (dead(r.events)) hits++;
  }
  return { ok: hits === 0, hits, cookies: state.cookies, seconds: state.time, taps: [...sorted] };
}

/** La llave de la poda: dónde está y cómo se mueve el perrito, y cuándo. */
export const keyOf = (s: RunnerState) =>
  `${Math.round(s.time / DECIDE)}|${Math.round(s.dog.y)}|${Math.round(s.dog.vy / 15)}|${s.dog.jumps}|${Math.round(s.dog.floor ?? 0)}|${s.dog.doubleQueued ? 1 : 0}`;

/**
 * El jugador perfecto: en cada decisión prueba primero no tocar y, si eso acaba en un choque, tocar. Devuelve los toques o `null`.
 * Prefiere pocos toques (como un jugador que solo salta cuando hace falta).
 */
export function perfect(start: RunnerState): number[] | null {
  const failed = new Set<string>();
  const taps: number[] = [];
  const go = (state: RunnerState, depth: number): boolean => {
    if (state.phase === 'done' || state.phase === 'finishing') return true;
    if (state.time > 120 || depth > 4000) return false;
    const key = keyOf(state);
    if (failed.has(key)) return false;
    for (const tap of [false, true]) {
      let s = state;
      if (tap) {
        const j = jump(s);
        // Un toque que no hace nada (solo se guardaría para el aterrizaje) no se prueba: ya se probará al aterrizar
        if (!j.jumped && !j.state.dog.doubleQueued) continue;
        s = j.state;
        taps.push(state.time);
      }
      let ok = true;
      const steps = Math.round(DECIDE / STEP);
      for (let i = 0; i < steps; i++) {
        const r = stepRun(s, STEP);
        s = r.state;
        if (dead(r.events)) {
          ok = false;
          break;
        }
        if (s.phase === 'done') break;
      }
      if (ok && go(s, depth + 1)) return true;
      if (tap) taps.pop();
    }
    failed.add(key);
    return false;
  };
  return go(start, 0) ? taps : null;
}

/** Avanza `decisions` decisiones sin tocar; `null` si en el camino choca o cae. */
export function advance(state: RunnerState, decisions: number): RunnerState | null {
  let s = state;
  const steps = Math.round((decisions * DECIDE) / STEP);
  for (let i = 0; i < steps; i++) {
    if (s.phase === 'done') return s;
    const r = stepRun(s, STEP);
    s = r.state;
    if (dead(r.events)) return null;
  }
  return s;
}

/**
 * **Tolerancia**: ¿puede pasar un jugador que, cuando decide tocar, toca con un retraso cualquiera entre 0 y `2·k` decisiones (un error de
 * ±`k·DECIDE` s alrededor de lo que quería), sabiendo reaccionar a lo que le pase después? Es lo que importa en un runner: no acertar un
 * plan, sino poder recuperarse. Se busca con memoria por estado.
 */
export function tolerant(start: RunnerState, k: number): boolean {
  return tolerantPolicy(k)(start);
}

/** La función de `tolerant` con su memoria: sirve también de política para el jugador que reacciona. */
export function tolerantPolicy(k: number): (state: RunnerState) => boolean {
  const memo = new Map<string, boolean>();
  const go = (state: RunnerState): boolean => {
    if (state.phase === 'done' || state.phase === 'finishing') return true;
    if (state.time > 120) return false;
    const key = keyOf(state);
    const known = memo.get(key);
    if (known !== undefined) return known;
    memo.set(key, false);
    let ok = false;
    const idle = advance(state, 1);
    if (idle && go(idle)) ok = true;
    if (!ok && (jump(state).jumped || jump(state).state.dog.doubleQueued)) {
      ok = true;
      for (let delay = 0; delay <= 2 * k && ok; delay++) {
        const before = delay === 0 ? state : advance(state, delay);
        if (!before) {
          ok = false;
          break;
        }
        const after = advance(jump(before).state, 1);
        ok = !!after && go(after);
      }
    }
    memo.set(key, ok);
    return ok;
  };
  return go;
}

/** Lo que mira por delante quien juega: si sin tocar en este tiempo choca, hay que saltar algo. */
export const LOOKAHEAD = 1.2;

/**
 * Un jugador que reacciona, como una persona: mira lo que viene y, si sin tocar chocaría pronto, ve la **ventana entera** en la que tocar
 * le sirve (la primera, contando que luego sabrá reaccionar) y apunta a su centro, con un error gaussiano de `sigma` segundos. Tras un
 * choque sigue jugando.
 */
/**
 * Lo que haría ahora quien juega: `null` si sin tocar no chocará en `LOOKAHEAD`; si no, cuándo tocar (segundos desde ahora), el centro
 * de la primera ventana de toques que le sirven (contando con que luego sabrá reaccionar). `-1` si no hay ventana (toca ya, a ver).
 */
export function aimFor(s: RunnerState, recover: (s: RunnerState) => boolean): number | null {
  const horizon = Math.round(LOOKAHEAD / DECIDE);
  if (s.phase !== 'running' || advance(s, horizon)) return null;
  let from = -1;
  let to = -1;
  for (let d = 0; d <= horizon; d++) {
    const before = d === 0 ? s : advance(s, d);
    if (!before) break;
    const tapped = jump(before);
    let works = false;
    if (tapped.jumped || tapped.state.dog.doubleQueued) {
      const after = advance(tapped.state, 1);
      works = !!after && recover(after);
    }
    if (works && from < 0) from = d;
    if (works) to = d;
    if (!works && from >= 0) break;
  }
  return from < 0 ? -1 : ((from + to) / 2) * DECIDE;
}

/**
 * Un jugador que reacciona, como una persona: mira lo que viene y, si sin tocar chocaría pronto, apunta al centro de la ventana entera en
 * la que tocar le sirve (`aimFor`), con un error gaussiano de `sigma` segundos. Tras un choque sigue jugando.
 */
export function reactive(start: RunnerState, sigma: number, random: () => number, recover: (s: RunnerState) => boolean): { hits: number; cookies: number } {
  let s = start;
  let hits = 0;
  const run = (seconds: number) => {
    const steps = Math.max(0, Math.round(seconds / STEP));
    for (let i = 0; i < steps && s.phase !== 'done'; i++) {
      const r = stepRun(s, STEP);
      s = r.state;
      if (dead(r.events)) hits++;
    }
  };
  while (s.phase !== 'done' && s.time < 120) {
    const aim = aimFor(s, recover);
    if (aim === null) {
      run(DECIDE);
      continue;
    }
    run(aim < 0 ? 0 : Math.max(0, aim + gauss(random) * sigma));
    s = jump(s).state;
    run(DECIDE);
  }
  return { hits, cookies: s.cookies };
}

export function tolerance(start: RunnerState): number {
  let best = -1;
  for (let k = 0; k <= 9; k++) {
    if (!tolerant(start, k)) break;
    best = k;
  }
  return best < 0 ? 0 : best * DECIDE;
}

export function gauss(random: () => number): number {
  const u = Math.max(random(), 1e-9);
  const v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

