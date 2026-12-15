import { Chess } from 'chess.js';

/**
 * Dificultad de Topo: **el ELO manda sobre el número de piezas**.
 *
 * A ciegas, lo que cuesta no es tanto la táctica como retener el tablero: con
 * 25 piezas el dictado no se puede memorizar. Por eso cada ejercicio respeta un
 * tope de piezas que crece con el ELO y, para quien empieza, con la experiencia.
 *
 * Funciones puras, sin Angular.
 */

/** ELO con el que empieza Topo (más bajo que el 1500 de las rutinas: a ciegas cuesta más). */
export const TOPO_INITIAL_ELO = 800;

/** Rango del ELO de Topo: el mismo del catálogo y de las demás rutinas (`ELO_CONSTANTS` de `puzzles-provider`). */
export const TOPO_MIN_ELO = 400;
export const TOPO_MAX_ELO = 2800;

export const TOPO_MIN_PIECES = 6;
/** Tablero completo: a 2800 puede tocar cualquier posición. */
export const TOPO_MAX_PIECES = 32;
/** Piezas que se suman entre `TOPO_INITIAL_ELO` y `TOPO_MAX_ELO` (6 → 32). */
const PIECES_SPAN = TOPO_MAX_PIECES - TOPO_MIN_PIECES;
const ELO_SPAN = TOPO_MAX_ELO - TOPO_INITIAL_ELO;

/** Se prefieren posiciones entre `límite − TOPO_PIECE_WINDOW` y `límite`, para que las piezas crezcan con el ELO. */
export const TOPO_PIECE_WINDOW = 4;

/**
 * Tope por ELO: `clamp(round(6 + (ELO − 800) × 26 / 2000), 6, 32)`.
 * ≤800→6, 1000→9, 1200→11, 1500→15, 2000→22, 2400→27, 2800→32 (tablero completo).
 */
export function maxPiecesForElo(elo: number): number {
  return clamp(
    Math.round(TOPO_MIN_PIECES + ((elo - TOPO_INITIAL_ELO) * PIECES_SPAN) / ELO_SPAN),
    TOPO_MIN_PIECES,
    TOPO_MAX_PIECES
  );
}

/** El ELO de Topo siempre dentro de 400–2800, y entero. */
export function clampTopoElo(elo: number): number {
  if (!Number.isFinite(elo)) return TOPO_INITIAL_ELO;
  return clamp(Math.round(elo), TOPO_MIN_ELO, TOPO_MAX_ELO);
}

/** Tope por experiencia: quien empieza ve pocas piezas aunque su ELO sea alto. */
export function maxPiecesForExperience(solved: number): number {
  return TOPO_MIN_PIECES + Math.max(0, Math.floor(solved));
}

/** Límite efectivo de piezas: el menor de los dos topes. */
export function pieceLimit(elo: number, solved: number): number {
  return Math.min(maxPiecesForElo(elo), maxPiecesForExperience(solved));
}

/** Franja preferida `[min, max]` de piezas para un límite. */
export function preferredPieceRange(limit: number): { min: number; max: number } {
  return { min: Math.max(2, limit - TOPO_PIECE_WINDOW), max: limit };
}

/**
 * Piezas que hay en el tablero en la posición que se dicta: la del puzzle
 * **después** de su primera jugada (la que «se acaba de hacer»). Reyes y peones cuentan.
 * `null` si el puzzle no se puede leer.
 */
export function piecesInDictatedPosition(fen: string, moves: string): number | null {
  try {
    const chess = new Chess(fen);
    const first = moves.trim().split(/\s+/)[0];
    if (first) {
      chess.move({ from: first.slice(0, 2), to: first.slice(2, 4), promotion: first[4] });
    }
    return chess.board().flat().filter(Boolean).length;
  } catch {
    return null;
  }
}

/**
 * Temas del catálogo según el límite de piezas, de los que más posiciones de
 * pocas piezas tienen a los más generales. Medido sobre el catálogo (archivos de
 * 20 puntos de ELO, 2026-11-05): los finales de peones y de torres traen cientos
 * de posiciones de ≤ 8 piezas en archivos de 200–750 KB; `mateIn1`/`mateIn2`
 * apenas unas decenas y pesan 2–4 MB; `endgame` trae muchas pero pesa 7–8 MB y
 * queda solo como plan B (ver `TOPO_FALLBACK_THEMES`).
 */
export function themesForLimit(limit: number): string[] {
  const endgames = ['pawnEndgame', 'rookEndgame', 'bishopEndgame', 'knightEndgame', 'queenEndgame'];
  if (limit <= 9) return endgames;
  if (limit <= 14) return [...endgames, 'queenRookEndgame', 'mateIn1', 'mateIn2'];
  if (limit <= 24) {
    return ['mateIn1', 'mateIn2', 'fork', 'pin', 'skewer', 'hangingPiece', 'discoveredAttack', 'backRankMate', 'rookEndgame', 'queenRookEndgame'];
  }
  // 25–32 piezas (ELO ≥ ~2300): medido a 2200–2780, `opening` trae casi solo posiciones de 25–32 y
  // `fork`/`pin`/`short` cientos de 20–32 por archivo.
  return ['opening', 'fork', 'pin', 'short', 'hangingPiece', 'mateIn2', 'kingsideAttack'];
}

/** Temas grandes que casi siempre tienen algo: se prueban solo si los preferidos no dan nada. */
export const TOPO_FALLBACK_THEMES = ['endgame', 'mateIn1'];

/**
 * ELOs vecinos **más bajos** a los que bajar si a ese ELO no hay posiciones
 * dentro del límite (de 20 en 20, como los archivos del catálogo).
 */
export function lowerEloSteps(elo: number, steps = 5, step = 20, floor = TOPO_MIN_ELO): number[] {
  const out: number[] = [];
  for (let i = 1; i <= steps; i++) {
    const value = elo - i * step;
    if (value < floor) break;
    out.push(value);
  }
  return out;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
