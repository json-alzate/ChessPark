/**
 * La economía de galletas del Chess Runner. Las galletas **se acumulan** sin tope: lo que se coge en una carrera queda **en juego** y
 * pasa a la bolsa al resolver el ejercicio de su puerta (fallarlo o morir lo pierde: es una apuesta), y la bandera da un premio por la
 * medalla. (Los topes por nivel, `runPurse`, ya no los usa la pantalla.) Así liberar a un monstruo pide jugar varios niveles (los precios, en
 * `runner-pack.util.ts`): es el enganche. Repasar un punto ya superado guarda poco; mejorar su medalla, la diferencia del premio.
 * 💡 Más adelante, los planes de ChessColate también darán galletas (ver `docs/personajes/NIVELES.md`). Sin Angular: solo datos.
 */

import { LevelKind } from '../levels/runner-level.model';

export interface LevelPurse {
  /** Cuántas de las galletas cogidas en las carreras del nivel pasan a la cartera, como mucho. */
  run: number;
  /** El premio de la bandera por medalla (1 a 3 estrellas). */
  flag: Readonly<Record<1 | 2 | 3, number>>;
}

const PATTERN: LevelPurse = { run: 25, flag: { 1: 10, 2: 20, 3: 30 } };
const EXAM: LevelPurse = { run: 40, flag: { 1: 40, 2: 70, 3: 100 } };
const CAMP: LevelPurse = { run: 15, flag: { 1: 10, 2: 10, 3: 10 } };
/** Repasar un punto que ya se pasó: unas pocas y, en la bandera, solo lo que mejore la medalla. */
const REPLAY_RUN = 8;
/** Fuera de los niveles (el modo antiguo por capítulos): un tope por partida. */
export const MATCH_PURSE = 10;

const PURSES: Readonly<Record<LevelKind, LevelPurse>> = {
  pattern: PATTERN,
  door: PATTERN,
  boss: EXAM,
  king: EXAM,
  camp: CAMP,
  rescue: PATTERN,
};

/** El tope de galletas de las carreras de un nivel (lo que pasa a la cartera). */
export function runPurse(kind: LevelKind, replay: boolean): number {
  return replay ? Math.min(REPLAY_RUN, PURSES[kind].run) : PURSES[kind].run;
}

/** El premio de la bandera: completo la primera vez; en un repaso, solo lo que sube por mejorar la medalla. */
export function flagReward(kind: LevelKind, medal: 1 | 2 | 3, replay: boolean, previousMedal: number): number {
  const flag = PURSES[kind].flag;
  if (!replay) {
    return flag[medal];
  }
  const before = previousMedal >= 1 ? flag[Math.min(previousMedal, 3) as 1 | 2 | 3] : 0;
  return Math.max(0, flag[medal] - before);
}

/** Lo máximo que se puede guardar en un nivel (lo que enseña la tarjeta de la bandera). */
export function levelMax(kind: LevelKind, replay: boolean, previousMedal: number): number {
  return runPurse(kind, replay) + flagReward(kind, 3, replay, previousMedal);
}


/** Galletas en corto: hasta 999 tal cual; luego 1.2k, 12k, 120k y 1.2M (sin el «.0»). */
export function formatCookies(count: number): string {
  const n = Math.max(0, Math.floor(count));
  const short = (value: number, unit: string) => `${value >= 100 ? Math.floor(value) : Math.floor(value * 10) / 10}`.replace(/\.0$/, '') + unit;
  if (n < 1000) return `${n}`;
  if (n < 1_000_000) return short(n / 1000, 'k');
  return short(n / 1_000_000, 'M');
}

/**
 * La apuesta de cada carrera (lo que se coge en ella queda «en juego» y solo pasa a la bolsa al resolver el ejercicio de su puerta):
 * lo que se cae al chocar y perder un corazón (una cuarta parte de lo que está en juego, al menos 1).
 */
export function crashLoss(stake: number): number {
  return stake <= 0 ? 0 : Math.min(stake, Math.max(1, Math.ceil(stake * 0.25)));
}

/** Morir (caer a un vacío o que te tumbe el jefe) cuesta, además de lo que estaba en juego, un 5 % de la bolsa (al menos 5). */
export function deathCost(wallet: number): number {
  return Math.min(Math.max(0, wallet), Math.max(5, Math.round(wallet * 0.05)));
}
