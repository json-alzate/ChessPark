import { Injectable } from '@angular/core';

/** Las mejores marcas del Recorrido del caballo en este dispositivo. */
export interface KnightTourRecord {
  /** Mejor tiempo (en segundos) de un recorrido completo, o `null` si aún no completó ninguno. */
  bestTime: number | null;
  /** Más casillas visitadas en un recorrido (64 si alguna vez lo completó). */
  bestVisited: number;
  /** Recorridos completos. */
  completed: number;
}

/** Cómo quedó un recorrido frente a las marcas que había antes. */
export interface KnightTourOutcome {
  /** Las marcas ya actualizadas con este recorrido. */
  record: KnightTourRecord;
  /** Bajó el mejor tiempo (no cuenta el primer recorrido completo: no había con qué comparar). */
  isNewBestTime: boolean;
  /** Visitó más casillas que nunca sin completar (no cuenta la primera vez). */
  isNewBestVisited: boolean;
}

const EMPTY: KnightTourRecord = { bestTime: null, bestVisited: 0, completed: 0 };

/**
 * Guarda en el dispositivo (`localStorage`) el mejor tiempo y la mejor marca de casillas del
 * Recorrido del caballo. Solo local: no se sincroniza con el perfil.
 */
@Injectable({ providedIn: 'root' })
export class KnightTourStorageService {
  private readonly STORAGE_KEY = 'chessColate_knight_tour_record';

  get(): KnightTourRecord {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (!raw) return { ...EMPTY };
      const saved = JSON.parse(raw) as Partial<KnightTourRecord>;
      return {
        bestTime: typeof saved.bestTime === 'number' ? saved.bestTime : null,
        bestVisited: typeof saved.bestVisited === 'number' ? saved.bestVisited : 0,
        completed: typeof saved.completed === 'number' ? saved.completed : 0,
      };
    } catch {
      return { ...EMPTY };
    }
  }

  /** Apunta un recorrido terminado (completo o sin movimientos) y devuelve cómo quedó frente a lo anterior. */
  saveResult(visited: number, timeSeconds: number, completed: boolean): KnightTourOutcome {
    const before = this.get();
    const record: KnightTourRecord = { ...before };

    let isNewBestTime = false;
    if (completed) {
      record.completed = before.completed + 1;
      if (before.bestTime === null || timeSeconds < before.bestTime) {
        record.bestTime = timeSeconds;
        isNewBestTime = before.bestTime !== null;
      }
    }

    const isNewBestVisited = !completed && before.bestVisited > 0 && visited > before.bestVisited;
    record.bestVisited = Math.max(before.bestVisited, visited);

    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Sin espacio o sin acceso: la partida sigue, solo no se recuerda la marca.
    }
    return { record, isNewBestTime, isNewBestVisited };
  }
}
