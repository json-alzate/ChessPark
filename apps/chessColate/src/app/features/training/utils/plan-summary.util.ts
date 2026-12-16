import { Plan } from '@chesspark/models';

/** Aciertos de un bloque: cuántos se resolvieron de los que se jugaron. */
export interface BlockScore {
  solved: number;
  played: number;
}

/**
 * Lo que se sabe de una sesión terminada sin preguntar a nadie: todo sale del plan guardado en el
 * dispositivo, así que vale igual para el invitado que para quien tiene cuenta.
 */
export interface PlanSummary {
  solved: number;
  played: number;
  /** Porcentaje de acierto, de 0 a 100 y redondeado. `null` si no se jugó ningún ejercicio. */
  accuracy: number | null;
  /** Segundos jugando: la suma del tiempo de cada ejercicio (sin presentaciones ni soluciones). */
  seconds: number;
  blocks: BlockScore[];
}

/** Logro de la sesión según el acierto: todo bien, o casi todo. */
export type PlanAchievement = 'perfect' | 'great';

/** Con menos ejercicios que estos, un 100 % no dice mucho y no se celebra. */
export const MIN_PUZZLES_FOR_ACHIEVEMENT = 3;
/** Acierto (en %) a partir del cual la sesión cuenta como muy buena. */
export const GREAT_SESSION_ACCURACY = 80;

/** Cuenta aciertos, acierto y tiempo de una sesión a partir de sus bloques. */
export function summarizePlan(plan: Pick<Plan, 'blocks'>): PlanSummary {
  const blocks = (plan.blocks ?? []).map((block) => {
    const played = block.puzzlesPlayed ?? [];
    return { solved: played.filter((p) => p.resolved).length, played: played.length };
  });
  const solved = blocks.reduce((sum, b) => sum + b.solved, 0);
  const played = blocks.reduce((sum, b) => sum + b.played, 0);
  const seconds = (plan.blocks ?? []).reduce(
    (sum, block) => sum + (block.puzzlesPlayed ?? []).reduce((s, p) => s + (p.resolvedTime > 0 ? p.resolvedTime : 0), 0),
    0
  );
  return {
    solved,
    played,
    accuracy: played > 0 ? Math.round((solved / played) * 100) : null,
    seconds,
    blocks,
  };
}

/**
 * Si la sesión merece un título de logro: `perfect` con todo resuelto, `great` desde el 80 %.
 * Con muy pocos ejercicios no hay logro.
 */
export function planAchievement(summary: Pick<PlanSummary, 'played' | 'accuracy'>): PlanAchievement | null {
  if (summary.accuracy === null || summary.played < MIN_PUZZLES_FOR_ACHIEVEMENT) return null;
  if (summary.accuracy === 100) return 'perfect';
  if (summary.accuracy >= GREAT_SESSION_ACCURACY) return 'great';
  return null;
}
