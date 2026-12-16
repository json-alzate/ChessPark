import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';

import {
  IonContent,
  IonIcon,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  checkmarkOutline,
  copyOutline,
  homeOutline,
  openOutline,
  refreshOutline,
  shuffleOutline,
  swapVerticalOutline,
} from 'ionicons/icons';
import { TranslocoPipe } from '@jsverse/transloco';

import { Chess960Board, Chess960PositionState } from '@chesspark/board';
import { BoardResizeHandleComponent } from '@shared/components/board-resize-handle/board-resize-handle.component';
import { HowToPlayButtonComponent } from '@shared/components/how-to-play/how-to-play-button.component';
import { HowToPlayComponent } from '@shared/components/how-to-play/how-to-play.component';
import { NavbarComponent } from '@shared/components/navbar/navbar.component';
import { BoardOptionsButtonComponent } from '@shared/components/board-options/board-options-button.component';
import { AnalyticsService } from '@core/analytics/analytics.service';

addIcons({
  checkmarkOutline,
  copyOutline,
  homeOutline,
  openOutline,
  refreshOutline,
  shuffleOutline,
  swapVerticalOutline,
});

interface Chess960Position {
  id: number;
  fen: string;
}

/** Análisis de Lichess con la variante Chess960 y el FEN (los espacios van como «_»). */
const LICHESS_ANALYSIS_URL = 'https://lichess.org/analysis/chess960/';

/**
 * Chess960: generador de las 960 posiciones iniciales de Fischer. Se elige una (número o al azar), se
 * estudia en el tablero (jugadas por turnos, como un tablero de análisis) y se lleva a otra app con su FEN
 * o abriéndola en Lichess.
 */
@Component({
  selector: 'app-chess960',
  templateUrl: './chess960.page.html',
  styleUrls: ['./chess960.page.scss'],
  standalone: true,
  imports: [
    BoardOptionsButtonComponent,
    BoardResizeHandleComponent,
    CommonModule,
    FormsModule,
    HttpClientModule,
    HowToPlayButtonComponent,
    HowToPlayComponent,
    IonContent,
    Chess960Board,
    NavbarComponent,
    IonIcon,
    TranslocoPipe,
  ],
})
export class Chess960Page implements OnInit, OnDestroy {
  @ViewChild(Chess960Board) board?: Chess960Board;

  readonly howToSteps = ['CHESS960.howTo.s1', 'CHESS960.howTo.s2', 'CHESS960.howTo.s3', 'CHESS960.howTo.s4'];

  positions: Chess960Position[] = [];
  currentPositionId: number = 518; // Default standard chess
  /** Posición inicial elegida (la que se pasa al tablero). */
  currentFen: string =
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  isLoading = true;
  loadError = false;

  /** Cómo va el estudio en el tablero: posición actual, turno y jugadas hechas. */
  state: Chess960PositionState = this.initialState(this.currentFen);
  /** «Copiado» tras copiar el FEN; «failed» si el portapapeles no dejó. */
  copyStatus: 'idle' | 'copied' | 'failed' = 'idle';
  private copyTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private router: Router,
    private http: HttpClient,
    private analyticsService: AnalyticsService
  ) {}

  ngOnInit() {
    this.loadPositions();
  }

  ngOnDestroy() {
    clearTimeout(this.copyTimer);
  }

  loadPositions() {
    this.isLoading = true;
    this.loadError = false;
    this.http.get<Chess960Position[]>('assets/data/chess960.json').subscribe({
      next: (data) => {
        this.positions = data;
        this.isLoading = false;
        this.loadPosition(this.currentPositionId);
      },
      error: (err) => {
        console.error('Failed to load Chess960 positions:', err);
        this.isLoading = false;
        this.loadError = true;
      },
    });
  }

  loadPosition(id: number) {
    if (id < 0 || id > 959 || this.positions.length === 0) return;
    this.currentPositionId = id;
    const pos = this.positions.find((p) => p.id === id);
    if (pos) {
      this.currentFen = pos.fen;
      this.state = this.initialState(pos.fen);
      this.copyStatus = 'idle';
      // Misma posición que ya estaba (p. ej. el azar repite número): el tablero no se entera por el input
      this.board?.setPosition(pos.fen);
    }
  }

  onIdChange() {
    // Campo vacío o no numérico mientras se escribe: no hay posición que cargar ni evento que registrar
    if (!Number.isFinite(this.currentPositionId)) return;
    // La posición es un entero de 0 a 959: un decimal (1.5) se trunca y lo de fuera de rango se recorta
    this.currentPositionId = Math.min(959, Math.max(0, Math.trunc(this.currentPositionId)));
    this.loadPosition(this.currentPositionId);
    void this.analyticsService.logEvent('chess960_position_changed', {
      position_id: this.currentPositionId,
      source: 'manual',
    });
  }

  randomizePosition() {
    const randomId = Math.floor(Math.random() * 960);
    this.loadPosition(randomId);
    void this.analyticsService.logEvent('chess960_position_changed', {
      position_id: randomId,
      source: 'random',
    });
  }

  /** Cada jugada en el tablero. */
  onPositionChange(state: Chess960PositionState) {
    this.state = state;
    this.copyStatus = 'idle';
  }

  /** Vuelve a la posición inicial elegida, sin cambiar de número. */
  resetPosition() {
    this.board?.setPosition(this.currentFen);
    this.state = this.initialState(this.currentFen);
    this.copyStatus = 'idle';
  }

  flipBoard() {
    this.board?.flip();
  }

  /** Texto del estado bajo el tablero: turno, jaque, mate o tablas. */
  get statusKey(): string {
    if (this.state.isCheckmate) {
      // Le toca al que recibió el mate: gana el otro
      return this.state.turn === 'w' ? 'CHESS960.board.checkmateBlack' : 'CHESS960.board.checkmateWhite';
    }
    if (this.state.isDraw) return 'CHESS960.board.draw';
    return this.state.turn === 'w' ? 'CHESS960.board.turnWhite' : 'CHESS960.board.turnBlack';
  }

  get lichessUrl(): string {
    return LICHESS_ANALYSIS_URL + this.state.fen.replace(/ /g, '_');
  }

  async copyFen() {
    clearTimeout(this.copyTimer);
    try {
      await navigator.clipboard.writeText(this.state.fen);
      this.copyStatus = 'copied';
      void this.analyticsService.logEvent('chess960_position_exported', {
        position_id: this.currentPositionId,
        target: 'fen',
      });
    } catch {
      this.copyStatus = 'failed';
    }
    this.copyTimer = setTimeout(() => (this.copyStatus = 'idle'), 2500);
  }

  onOpenLichess() {
    void this.analyticsService.logEvent('chess960_position_exported', {
      position_id: this.currentPositionId,
      target: 'lichess',
    });
  }

  goToHome() {
    this.router.navigate(['/home']);
  }

  private initialState(fen: string): Chess960PositionState {
    return {
      fen,
      turn: fen.split(' ')[1] === 'b' ? 'b' : 'w',
      inCheck: false,
      isCheckmate: false,
      isDraw: false,
      plies: 0,
    };
  }
}
