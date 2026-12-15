import { inject, Injectable } from '@angular/core';

import { Puzzle } from '@chesspark/models';
import { buildPuzzleUrl, PuzzlesProvider } from '@chesspark/puzzles-provider';

import {
  lowerEloSteps,
  pieceLimit,
  piecesInDictatedPosition,
  preferredPieceRange,
  themesForLimit,
  TOPO_FALLBACK_THEMES,
} from '../utils/topo-difficulty.util';

/** Un ejercicio elegido para Topo, con lo que se midió al elegirlo. */
export interface TopoPuzzlePick {
  puzzle: Puzzle;
  /** Piezas en la posición que se dicta (después de la primera jugada). */
  pieces: number;
  /** Límite efectivo de piezas con el que se buscó. */
  limit: number;
  /** `true` si no hubo nada dentro del límite y se eligió el de menos piezas (último recurso). */
  overLimit: boolean;
}

interface Candidate {
  puzzle: Puzzle;
  pieces: number;
}

/**
 * Fuente de ejercicios de Topo, sobre el catálogo de `PuzzlesProvider`.
 *
 * Mismo patrón que `StreakService`: se pide el **archivo exacto** del ELO (uno solo, de 20 puntos), sin
 * repetir ejercicios y con un presupuesto de tiempo. Lo nuevo es el filtro por número de piezas: el ELO
 * manda sobre cuántas piezas hay que retener, y ese límite solo se salta como última medida.
 *
 * Orden de búsqueda:
 * 1. Temas preferidos para el límite, al ELO objetivo (primero los que ya están en caché).
 * 2. Los mismos temas a ELOs vecinos **más bajos**.
 * 3. Cualquier posición vista con piezas ≤ límite, aunque quede por debajo de la franja preferida.
 * 4. Temas de respaldo (grandes) al ELO objetivo.
 * 5. Último recurso: el de menos piezas de todo lo visto (`console.warn`).
 */
@Injectable({ providedIn: 'root' })
export class TopoPuzzleService {
  private puzzlesProvider = inject(PuzzlesProvider);

  /** Cuántos temas probar al ELO objetivo antes de bajar de ELO. */
  private readonly THEMES_AT_TARGET = 3;
  /** Cuántos temas probar en cada ELO vecino más bajo. */
  private readonly THEMES_PER_LOWER_ELO = 2;
  /** Cuántos ELOs vecinos más bajos probar (de 20 en 20). */
  private readonly LOWER_ELO_STEPS = 4;
  /** El proveedor baja el archivo entero: pedir el máximo da más candidatos sin coste extra. */
  private readonly FETCH_COUNT = 200;
  /** Con el catálogo sin responder, no dejar la pantalla en carga más de esto. */
  private readonly TIME_BUDGET_MS = 25_000;

  /** Avisos del último recurso de esta sesión (para el informe y la consola). */
  readonly overLimitLog: { uid: string; pieces: number; limit: number; elo: number }[] = [];

  /**
   * Devuelve un ejercicio para el ELO y la experiencia dados, distinto de los ya jugados.
   * `null` solo si el catálogo no sirve nada (sin conexión y sin caché).
   */
  async getPuzzle(elo: number, solved: number, excludedUids: Set<string>): Promise<TopoPuzzlePick | null> {
    const limit = pieceLimit(elo, solved);
    const range = preferredPieceRange(limit);
    const startedAt = Date.now();
    const seen: Candidate[] = [];
    const outOfTime = () => Date.now() - startedAt >= this.TIME_BUDGET_MS;

    const tryFetch = async (atElo: number, theme: string): Promise<Candidate | null> => {
      const candidates = await this.fetchCandidates(atElo, theme, excludedUids);
      seen.push(...candidates);
      const inRange = candidates.filter((c) => c.pieces >= range.min && c.pieces <= range.max);
      return inRange.length ? inRange[Math.floor(Math.random() * inRange.length)] : null;
    };

    // 1. Al ELO objetivo, primero los temas ya descargados.
    const themes = await this.cachedFirst(elo, shuffle(themesForLimit(limit)));
    for (const theme of themes.slice(0, this.THEMES_AT_TARGET)) {
      if (outOfTime()) break;
      const hit = await tryFetch(elo, theme);
      if (hit) return this.pick(hit, limit, false);
    }

    // 2. ELOs vecinos más bajos.
    for (const lower of lowerEloSteps(elo, this.LOWER_ELO_STEPS)) {
      for (const theme of shuffle(themesForLimit(limit)).slice(0, this.THEMES_PER_LOWER_ELO)) {
        if (outOfTime()) break;
        const hit = await tryFetch(lower, theme);
        if (hit) return this.pick(hit, limit, false);
      }
    }

    // 3. Algo dentro del límite, aunque tenga menos piezas que la franja preferida: el más cercano al límite.
    const underLimit = seen.filter((c) => c.pieces <= limit);
    if (underLimit.length) {
      const best = Math.max(...underLimit.map((c) => c.pieces));
      const options = underLimit.filter((c) => c.pieces === best);
      return this.pick(options[Math.floor(Math.random() * options.length)], limit, false);
    }

    // 4. Temas de respaldo al ELO objetivo.
    for (const theme of TOPO_FALLBACK_THEMES) {
      if (outOfTime()) break;
      const hit = await tryFetch(elo, theme);
      if (hit) return this.pick(hit, limit, false);
      const under = seen.filter((c) => c.pieces <= limit);
      if (under.length) return this.pick(under[0], limit, false);
    }

    // 5. Último recurso: siempre hay ejercicio, el de menos piezas.
    if (!seen.length) return null;
    const fewest = seen.reduce((a, b) => (b.pieces < a.pieces ? b : a));
    console.warn(
      `[Topo] Sin ejercicios de ≤ ${limit} piezas a ELO ${elo}: se usa ${fewest.puzzle.uid} con ${fewest.pieces} piezas.`
    );
    this.overLimitLog.push({ uid: fewest.puzzle.uid, pieces: fewest.pieces, limit, elo });
    return this.pick(fewest, limit, true);
  }

  private async fetchCandidates(elo: number, theme: string, excludedUids: Set<string>): Promise<Candidate[]> {
    let puzzles: Puzzle[] = [];
    try {
      // Banda 0: un solo archivo de 20 puntos de ELO.
      puzzles = await this.puzzlesProvider.getPuzzles({
        elo,
        eloMin: elo,
        eloMax: elo,
        theme,
        count: this.FETCH_COUNT,
      });
    } catch (error) {
      console.warn('[Topo] Error pidiendo puzzles:', error);
      return [];
    }
    return puzzles
      .filter((puzzle) => !excludedUids.has(puzzle.uid))
      .map((puzzle) => ({ puzzle, pieces: piecesInDictatedPosition(puzzle.fen, puzzle.moves) }))
      .filter((c): c is Candidate => c.pieces !== null);
  }

  /** Reordena los temas poniendo primero los que ya tienen su archivo en caché (volver a jugar no gasta datos). */
  private async cachedFirst(elo: number, themes: string[]): Promise<string[]> {
    const { cdnBaseUrl, githubUser } = this.puzzlesProvider.getConfig();
    const cache = this.puzzlesProvider.getCacheService();
    const flags = await Promise.all(
      themes.map(async (theme) => {
        try {
          return await cache.isFileCached(buildPuzzleUrl(cdnBaseUrl, githubUser, elo, theme));
        } catch {
          return false;
        }
      })
    );
    return [...themes.filter((_, i) => flags[i]), ...themes.filter((_, i) => !flags[i])];
  }

  private pick(candidate: Candidate, limit: number, overLimit: boolean): TopoPuzzlePick {
    return { puzzle: candidate.puzzle, pieces: candidate.pieces, limit, overLimit };
  }
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
