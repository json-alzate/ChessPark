/**
 * Banco de pruebas de los niveles del Chess Runner, sin pantalla: juega cada puerta con el motor real (`stepRun`) y cuenta lo que pasa.
 * No es una suite de pruebas: es la herramienta de autoevaluación del diseño de niveles (ver `docs/personajes/NIVELES.md`).
 *
 *   node tools/runner-playtest/run.mjs [zona] [--seeds N]     # escribe docs/local/niveles-zona<zona>/playtest.{json,md}
 *
 * Por cada puerta de cada nivel (con varios ejercicios de ejemplo, que cambian la antesala):
 *  - **Jugador perfecto**: busca (con poda) los toques que pasan sin caer ni chocar. Si no existe, la puerta es imposible.
 *  - **Tolerancia**: el mayor error de tiempo (± s) con el que se puede pasar sabiendo reaccionar (ver `tolerant`).
 *  - **Jugadores que reaccionan**: miran lo que viene y tocan cuando hace falta, con un error gaussiano (σ 0,05 / 0,08 / 0,12 s): uno fino,
 *    uno normal y uno despistado. Se cuentan los choques y las caídas.
 *  - Galletas que se cogen, duración del tramo y de la carrera entera hasta la puerta.
 * Las físicas son las mismas para todos los personajes (la caja que choca es la misma): por eso aquí no hay personajes.
 */

import { BASE_MODIFIERS } from '../../apps/chessColate/src/app/features/chess-runner/config/runner-powers';
import { createRun, stepRun } from '../../apps/chessColate/src/app/features/chess-runner/utils/runner-engine.util';
import { FENS, NOISE, perfect, reactive, replay, rng, STEP, tolerance, tolerantPolicy, TRIES, WIDTH } from './player';
import { LEVELS } from '../../apps/chessColate/src/app/features/chess-runner/levels/runner-levels';
import { buildLevelRun, doorDifficulty, levelProblems } from '../../apps/chessColate/src/app/features/chess-runner/levels/runner-level.util';
import { LevelRun, RunnerLevelDef } from '../../apps/chessColate/src/app/features/chess-runner/levels/runner-level.model';

export interface DoorReport {
  level: string;
  kind: string;
  door: number;
  fen: number;
  possible: boolean;
  taps: number;
  /** El toque más exigente: su ventana total (s). */
  tightest: number;
  /** El error de tiempo (± s) con el que se sigue pudiendo pasar reaccionando a lo que pase (ver `tolerant`). */
  tolerance: number;
  trackSeconds: number;
  runSeconds: number;
  cookiesPerfect: number;
  noisy: { sigma: number; clean: number; avgHits: number; maxHits: number }[];
}

export function playDoor(def: RunnerLevelDef, door: number, fenIndex: number): DoorReport {
  const run: LevelRun = { id: def.id, door, fails: 0, failsInDoor: 0 };
  const sequence = buildLevelRun(def, run, FENS[fenIndex], `uid-${fenIndex}`, { elo: 900, round: 0 });
  const track = sequence.filter((p) => p.span);
  const start = createRun(sequence, WIDTH, doorDifficulty(def, run), BASE_MODIFIERS, 'door');
  const plan = perfect(start);
  const base = { level: def.id, kind: def.kind, door: door + 1, fen: fenIndex };
  if (!plan) {
    return { ...base, possible: false, taps: 0, tightest: 0, tolerance: 0, trackSeconds: 0, runSeconds: 0, cookiesPerfect: 0, noisy: [] };
  }
  const played = replay(start, plan);
  // Cuándo acaba el tramo: cuando ya salió todo lo suyo y empieza la antesala
  let probe = start;
  while (probe.queue.length > sequence.length - track.length && probe.time < 120) probe = stepRun(probe, STEP).state;
  const recover = tolerantPolicy(0);
  const noisy = NOISE.map((sigma) => {
    const random = rng(Math.round(sigma * 1000) + door * 7 + fenIndex * 31);
    let clean = 0;
    let sum = 0;
    let max = 0;
    for (let t = 0; t < TRIES; t++) {
      const r = reactive(start, sigma, random, recover);
      clean += r.hits === 0 ? 1 : 0;
      sum += r.hits;
      max = Math.max(max, r.hits);
    }
    return { sigma, clean: clean / TRIES, avgHits: sum / TRIES, maxHits: max };
  });
  return {
    ...base,
    possible: true,
    taps: plan.length,
    tightest: 0,
    tolerance: tolerance(start),
    trackSeconds: probe.time,
    runSeconds: played.seconds,
    cookiesPerfect: played.cookies,
    noisy,
  };
}

export function playZone(zone: number): { problems: Record<string, string[]>; doors: DoorReport[] } {
  const levels = LEVELS.filter((l) => l.zone === zone && l.doors.length > 0);
  const problems: Record<string, string[]> = {};
  const doors: DoorReport[] = [];
  for (const def of levels) {
    const p = levelProblems(def);
    if (p.length) problems[def.id] = p;
    for (let d = 0; d < def.doors.length; d++) {
      for (let f = 0; f < FENS.length; f++) {
        doors.push(playDoor(def, d, f));
      }
    }
  }
  return { problems, doors };
}

(globalThis as unknown as { playZone: typeof playZone }).playZone = playZone;
