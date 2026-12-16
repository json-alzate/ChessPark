import { inject, Injectable } from '@angular/core';

import { EloCalculatorService } from '@chesspark/common-utils';
import { Puzzle } from '@chesspark/models';

import { ProfileService } from '@core/account/profile.service';
import { TopoProgress } from '../models/topo.model';
import { clampTopoElo, TOPO_INITIAL_ELO } from '../utils/topo-difficulty.util';
import { clampSpeechRate } from '../utils/topo-voice.util';

const STORAGE_KEY = 'chessColate_topo_progress';
/** Cuántos ejercicios recordar para no repetirlos entre sesiones. */
const RECENT_LIMIT = 300;

const DEFAULT_PROGRESS: TopoProgress = {
  solved: 0,
  attempts: 0,
  currentStreak: 0,
  bestStreak: 0,
  elo: TOPO_INITIAL_ELO,
  recentUids: [],
  llmEnabled: false,
  voiceEnabled: true,
  confirmVoiceMoves: true,
  voiceURI: null,
  speechRate: 1,
  chatVisible: false,
};

/** Resultado de un ejercicio, para la pantalla. */
export interface TopoResultInfo {
  eloBefore: number;
  eloAfter: number;
  change: number;
}

/**
 * Progreso y preferencias de Topo en el dispositivo (`localStorage`, clave `chessColate_topo_progress`).
 *
 * El ELO vive en dos sitios: con sesión, en el perfil (`elos.topoTotal`, como una rutina predefinida, vía
 * `ProfileService.calculateEloPuzzlePlan(…, 'topo', …, TOPO_INITIAL_ELO)`); siempre, también aquí, porque
 * sin sesión no hay perfil donde guardarlo. Con sesión manda el del perfil.
 */
@Injectable({ providedIn: 'root' })
export class TopoStorageService {
  private profileService = inject(ProfileService);
  private eloCalculator = inject(EloCalculatorService);

  private progress: TopoProgress = this.read();

  get snapshot(): TopoProgress {
    return { ...this.progress, recentUids: [...this.progress.recentUids] };
  }

  /** ELO de Topo actual: el del perfil si hay sesión y ya jugó; si no, el del dispositivo. */
  get elo(): number {
    const elos = this.profileService.getProfile?.elos as Record<string, unknown> | undefined;
    const fromProfile = elos?.['topoTotal'];
    return clampTopoElo(typeof fromProfile === 'number' ? fromProfile : this.progress.elo);
  }

  get recentUids(): Set<string> {
    return new Set(this.progress.recentUids);
  }

  update(changes: Partial<Omit<TopoProgress, 'recentUids'>>): void {
    this.progress = { ...this.progress, ...changes };
    this.write();
  }

  /** Marca un ejercicio como empezado (no se repetirá). */
  markStarted(uid: string): void {
    const recent = this.progress.recentUids.filter((u) => u !== uid);
    recent.push(uid);
    this.progress = { ...this.progress, recentUids: recent.slice(-RECENT_LIMIT) };
    this.write();
  }

  /**
   * Cuánto ELO costaría fallar (o rendirse en) este ejercicio, para avisarlo antes. Es la cuenta del dispositivo:
   * con sesión el perfil la hace con la misma fórmula y puede diferir en un punto por redondeo.
   */
  eloLossIfFailed(puzzle: Puzzle): number {
    const eloBefore = this.elo;
    const after = clampTopoElo(this.eloCalculator.calculateElo(eloBefore, puzzle.rating, 0).newElo);
    return Math.max(0, Math.round(eloBefore - after));
  }

  /** Registra el resultado de un ejercicio y mueve el ELO (una sola vez por ejercicio: lo controla quien llama). */
  recordResult(puzzle: Puzzle, solved: boolean): TopoResultInfo {
    const eloBefore = this.elo;
    const result = solved ? 1 : 0;
    const local = clampTopoElo(this.eloCalculator.calculateElo(eloBefore, puzzle.rating, result).newElo);

    let eloAfter = local;
    if (this.profileService.getProfile) {
      const info = this.profileService.calculateEloPuzzlePlan(
        puzzle.rating,
        result,
        'topo',
        puzzle.themes ?? [],
        puzzle.openingFamily,
        TOPO_INITIAL_ELO
      );
      eloAfter = clampTopoElo(info.newTotalElo);
    }

    const streak = solved ? this.progress.currentStreak + 1 : 0;
    this.progress = {
      ...this.progress,
      elo: eloAfter,
      attempts: this.progress.attempts + 1,
      solved: this.progress.solved + (solved ? 1 : 0),
      currentStreak: streak,
      bestStreak: Math.max(this.progress.bestStreak, streak),
    };
    this.write();
    return { eloBefore, eloAfter, change: eloAfter - eloBefore };
  }

  private read(): TopoProgress {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_PROGRESS };
      const parsed = JSON.parse(raw) as Partial<TopoProgress>;
      return {
        ...DEFAULT_PROGRESS,
        ...parsed,
        elo: typeof parsed.elo === 'number' && parsed.elo > 0 ? clampTopoElo(parsed.elo) : TOPO_INITIAL_ELO,
        speechRate: clampSpeechRate(parsed.speechRate),
        voiceURI: typeof parsed.voiceURI === 'string' ? parsed.voiceURI : null,
        recentUids: Array.isArray(parsed.recentUids) ? parsed.recentUids.filter((u) => typeof u === 'string') : [],
      };
    } catch {
      return { ...DEFAULT_PROGRESS };
    }
  }

  private write(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
    } catch {
      // Sin almacenamiento (modo privado lleno): se sigue jugando, solo no se recuerda.
    }
  }
}
