import { Component, CUSTOM_ELEMENTS_SCHEMA, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

import {
  IonContent,
  IonIcon,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { settingsOutline, homeOutline, play as playIcon, stopOutline } from 'ionicons/icons';
import { TranslocoPipe } from '@jsverse/transloco';

import { BoardComponent } from '@chesspark/board';
import { interval, Observable, Subject, takeUntil } from 'rxjs';
import {
  StorageService,
  CoordinatesPuzzle,
} from '@features/coordinates/services/storage.service';
import { AnalyticsService } from '@core/analytics/analytics.service';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { RandomFENService, SoundsService } from '@chesspark/common-utils';
import { CelebrationService } from '@shared/celebration/celebration.service';

// Navbar
import { BoardResizeHandleComponent } from '@shared/components/board-resize-handle/board-resize-handle.component';
import { NavbarComponent } from '@shared/components/navbar/navbar.component';
import { HowToPlayButtonComponent } from '@shared/components/how-to-play/how-to-play-button.component';
import { BoardOptionsButtonComponent } from '@shared/components/board-options/board-options-button.component';
import { HowToPlayComponent } from '@shared/components/how-to-play/how-to-play.component';

// Importar componentes auxiliares
import {
  GameResultsModalComponent,
  ScoreboardComponent,
  KingAvatarComponent,
  GameStatsComponent,
  TimerComponent,
  BoardOrientationControlsComponent,
  SettingsSideMenuComponent,
  GameSettings,
} from '../components/index';

addIcons({ settingsOutline, homeOutline, play: playIcon, stopOutline });

@Component({
  selector: 'app-coordinates',
  templateUrl: 'coordinates.page.html',
  styleUrls: ['coordinates.page.scss'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
    BoardOptionsButtonComponent,
    RouterLink,
    BoardResizeHandleComponent,
    CommonModule,
    IonContent,
    BoardComponent,
    IonIcon,
    // Navbar
    NavbarComponent,
    HowToPlayButtonComponent,
    HowToPlayComponent,
    // Transloco
    TranslocoPipe,
    // Componentes auxiliares
    GameResultsModalComponent,
    ScoreboardComponent,
    KingAvatarComponent,
    GameStatsComponent,
    TimerComponent,
    BoardOrientationControlsComponent,
    SettingsSideMenuComponent,
  ],
  standalone: true,
})
export class CoordinatesPage implements OnDestroy {
  @ViewChild(BoardComponent) boardComponent!: BoardComponent;
  @ViewChild(GameResultsModalComponent) resultsModal!: GameResultsModalComponent;

  /** Pasos de la tarjeta «Cómo se juega» (sale la primera vez; luego, con el botón del título). */
  readonly howToSteps = ['COORDINATES.howTo.s1', 'COORDINATES.howTo.s2', 'COORDINATES.howTo.s3'];

  letters =['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  numbers = ['1', '2', '3', '4', '5', '6', '7', '8'];

  subsSeconds: Observable<number> | undefined;

  isPlaying = false;

  currentPuzzle = '';
  puzzles: string[] = [];

  squaresGood: string[] = [];
  squaresBad: string[] = [];
  score = 0;
  time = 60;
  progressValue = 1;
  timeColor: 'success' | 'warning' | 'danger' = 'success';

  // Estadísticas del juego actual
  currentGameStats = {
    correctAnswers: 0,
    incorrectAnswers: 0,
    accuracy: 0,
  };

  // Configuraciones del juego
  gameSettings: GameSettings = {
    showCoordinates: false,
    showPieces: false,
    infiniteMode: false,
    showRandomPieces: false,
  };

  // Options
  currentColorInBoard: 'white' | 'black' = 'white';

  // Orientación del tablero
  boardOrientation: 'random' | 'white' | 'black' = 'random';

  // Estadísticas del usuario
  userStats = {
    totalGames: 0,
    bestScore: 0,
    averageScore: 0,
    totalCorrect: 0,
    totalIncorrect: 0,
    accuracy: 0,
  };

  // Modal de resultados
  isNewRecord = false;
  isTiedRecord = false;
  recordType: 'color' | 'overall' | 'both' | null = null;
  /** Mejor puntaje con el color de la ronda antes de jugarla (para el mensaje del final). */
  previousBestByColor = 0;
  /** Si la ronda que acaba de terminar era del modo infinito (no cuenta para récords). */
  lastRoundInfinite = false;

  /** Mejor puntaje con cada color, entre todas las partidas guardadas. */
  private bestByColor: Record<'w' | 'b', number> = { w: 0, b: 0 };

  // Mejores puntajes
  bestScores: Array<{
    score: number;
    date: number;
    timeAgo: string;
    color: 'w' | 'b';
  }> = [];

  private unsubscribeIntervalSeconds$ = new Subject<void>();

  constructor(
    private storageService: StorageService,
    private celebration: CelebrationService,
    private randomFENService: RandomFENService,
    private soundsService: SoundsService,
    private router: Router,
    private analyticsService: AnalyticsService
  ) {
    this.loadUserStats();
    this.loadBestScores();
    this.loadGameSettings();
  }

  /**
   * Carga las estadísticas del usuario
   */
  loadUserStats() {
    this.userStats = this.storageService.getUserStats();
  }

  /**
   * Carga los mejores puntajes del usuario
   */
  loadBestScores() {
    const allGames = this.storageService.getAllGames();

    // Obtener los 5 mejores puntajes
    const topScores = allGames
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((game) => ({
        score: game.score,
        date: game.date,
        timeAgo: this.formatTimeAgo(game.date),
        color: game.color,
      }));

    this.bestScores = topScores;
    this.bestByColor = {
      w: this.storageService.getBestScoreByColor('w'),
      b: this.storageService.getBestScoreByColor('b'),
    };
  }

  /**
   * Carga las configuraciones del juego desde localStorage
   */
  loadGameSettings() {
    const savedSettings = localStorage.getItem('chessColate_coordinates_gameSettings');
    if (savedSettings) {
      this.gameSettings = { ...this.gameSettings, ...JSON.parse(savedSettings) };
    }
    this.applyGameSettings();
  }

  /**
   * Guarda las configuraciones del juego en localStorage
   */
  saveGameSettings() {
    localStorage.setItem('chessColate_coordinates_gameSettings', JSON.stringify(this.gameSettings));
  }

  /**
   * Aplica las configuraciones del juego al tablero
   * Espera a que el boardComponent y su instancia interna estén listos antes de aplicar la configuración.
   */
  applyGameSettings() {

    const waitForBoardReady = (retries = 20) => {
      if (
        this.boardComponent &&
        (this.boardComponent as any).board &&
        typeof (this.boardComponent as any).toggleCoordinates === 'function'
      ) {
        try {
          // Aplicar configuración solo si el board está inicializado
          this.boardComponent.toggleCoordinates(this.gameSettings.showCoordinates);
          this.boardComponent.togglePieces(this.gameSettings.showPieces);
          if(this.gameSettings.showPieces && this.gameSettings.showRandomPieces) {
            const randomFEN = this.randomFENService.generateRandomFEN();
            this.boardComponent.setPosition(randomFEN);
          }
        } catch (e) {
          console.error('Error aplicando configuraciones al tablero:', e);
        }
      } else if (retries > 0) {
        setTimeout(() => waitForBoardReady(retries - 1), 150);
      } else {
        console.warn('No se pudo aplicar la configuración: boardComponent o board no están disponibles.');
      }
    };
    waitForBoardReady();

  }

  /**
   * Actualiza las estadísticas del juego actual
   */
  updateGameStats() {
    const total =
      this.currentGameStats.correctAnswers +
      this.currentGameStats.incorrectAnswers;
    this.currentGameStats.accuracy =
      total > 0 ? (this.currentGameStats.correctAnswers / total) * 100 : 0;
  }

  /**
   * Formatea la fecha como "hace X tiempo"
   * @param timestamp Timestamp de la fecha
   * @returns String formateado
   */
  formatTimeAgo(timestamp: number): string {
    try {
      return formatDistanceToNow(timestamp, {
        addSuffix: true,
        locale: es,
      });
    } catch (error) {
      return 'recientemente';
    }
  }

  /**
   * Obtiene el mejor puntaje por color
   * @param color Color del tablero ('w' o 'b')
   * @returns Mejor puntaje para ese color
   */
  getBestScoreByColor(color: 'w' | 'b'): number {
    return this.bestByColor[color];
  }

  /** Mejor puntaje con blancas y con negras, para el marcador. */
  get bestScoresByColor(): Record<'w' | 'b', number> {
    return this.bestByColor;
  }

  /**
   * Abre el modal de configuración
   */
  openSettingsMenu() {
    // El modal se abrirá automáticamente con el trigger
    console.log('Abriendo modal de configuración...');
  }

  /**
   * Maneja los cambios en las configuraciones del juego
   */
  onSettingsChange(newSettings: GameSettings) {
    this.gameSettings = newSettings;
    this.saveGameSettings();
    this.applyGameSettings();
  }

  // Método para escuchar cuando se presiona una casilla en el tablero
  onSquareSelected(square: string) {
    if (this.isPlaying && this.currentPuzzle) {
      if (square === this.currentPuzzle) {
        // Coordenada correcta
        this.squaresGood.push(this.currentPuzzle);
        this.score++;
        this.currentGameStats.correctAnswers++;
        this.updateGameStats();
        this.nextPuzzle();
        // Suena si el ajuste global «Sonido» está encendido (SoundsService lo decide)
        this.soundsService.playGood();
      } else {
        // Coordenada incorrecta
        this.squaresBad.push(this.currentPuzzle);
        this.currentGameStats.incorrectAnswers++;
        this.updateGameStats();
        this.timeColor = 'danger';
        this.soundsService.playError();
        // Cambiar el color de vuelta después de un tiempo
        setTimeout(() => {
          this.timeColor = this.time > 15 ? 'success' : 'warning';
        }, 500);
      }
    }
  }

  /**
   * Cambia la orientación del tablero
   * @param orientation Nueva orientación
   */
  changeBoardOrientation(orientation: 'random' | 'white' | 'black') {
    this.boardOrientation = orientation;

    if (this.boardComponent) {
      if (orientation === 'random') {
        // Para random, elegir aleatoriamente entre blanco y negro
        const randomOrientation = Math.random() < 0.5 ? 'w' : 'b';
        this.boardComponent.changeOrientation(randomOrientation);
      } else {
        // Para blanco o negro específico
        const boardOrientation = orientation === 'white' ? 'w' : 'b';
        this.boardComponent.changeOrientation(boardOrientation);
      }
    }
  }

  play() {
    this.unsubscribeIntervalSeconds$.next();
    this.isNewRecord = false;
    this.isTiedRecord = false;
    this.recordType = null;
    this.puzzles = this.generatePuzzles(200);
    this.currentPuzzle = this.puzzles[0];
    
    // Configurar tiempo según el modo
    if (this.gameSettings.infiniteMode) {
      this.time = Infinity;
      this.progressValue = 1;
    } else {
      this.time = 60;
      this.progressValue = 1;
    }
    
    this.score = 0;
    this.squaresBad = [];
    this.squaresGood = [];
    this.timeColor = 'success';

    // Reiniciar estadísticas del juego actual
    this.currentGameStats = {
      correctAnswers: 0,
      incorrectAnswers: 0,
      accuracy: 0,
    };

    let orientation: 'w' | 'b' = this.boardOrientation === 'white' ? 'w' : 'b';


    if (this.boardOrientation === 'random') {
      orientation = Math.random() < 0.5 ? 'w' : 'b';
    }

    this.currentColorInBoard = orientation === 'w' ? 'white' : 'black';

    // Aplicar la orientación del tablero al iniciar el juego
    // Si es random, usar el color específico que se seleccionó aleatoriamente
    if (this.boardOrientation === 'random') {
      this.boardComponent?.changeOrientation(orientation);
    } else {
      this.changeBoardOrientation(this.boardOrientation);
    }

    this.isPlaying = true;

    void this.analyticsService.logEvent('coordinates_started', {
      board_orientation: this.boardOrientation,
      infinite_mode: this.gameSettings.infiniteMode,
      show_pieces: this.gameSettings.showPieces,
      show_coordinates: this.gameSettings.showCoordinates,
    });

    // Solo iniciar el intervalo si no es modo infinito
    if (!this.gameSettings.infiniteMode) {
      this.initInterval();
    }
  }

  initInterval() {
    const seconds = interval(10);
    this.subsSeconds = seconds.pipe(
      takeUntil(this.unsubscribeIntervalSeconds$)
    );

    this.subsSeconds.subscribe(() => {
      this.time = this.time - 0.01;
      this.progressValue = this.time / 60;

      if (this.time <= 0) {
        this.stopGame();
      } else if (this.time > 20) {
        this.timeColor = 'success';
      } else if (this.time > 10) {
        this.timeColor = 'warning';
      } else {
        this.timeColor = 'danger';
      }
    });
  }

  /**
   * Pasa al siguiente puzzle
   */
  nextPuzzle() {
    //TODO: si se completan lso puzzles cargar mas para que nunca se acaben
    if (this.score < this.puzzles.length) {
      if(this.gameSettings.showPieces && this.gameSettings.showRandomPieces) {
        this.boardComponent.setPosition(this.randomFENService.generateRandomFEN());
      }
      this.currentPuzzle = this.puzzles[this.score];
    } else {
      // Se acabaron los puzzles, el jugador ganó
      this.stopGame();
    }
  }

  /**
   * Detiene el juego y guarda los resultados
   */
  stopGame() {
    this.unsubscribeIntervalSeconds$.next();
    this.isPlaying = false;
    this.lastRoundInfinite = this.gameSettings.infiniteMode;
    this.isNewRecord = false;
    this.isTiedRecord = false;
    this.recordType = null;

    // Guardar el resultado del juego si no es modo infinito
    if (!this.gameSettings.infiniteMode) {
      this.saveGameResult();
    }

    // Mostrar modal de resultados
    this.resultsModal.present();
    this.currentPuzzle = '';
    this.time = 60;
    this.progressValue = 1;
    this.timeColor = 'success';

    // Recargar estadísticas
    this.loadUserStats();
    this.loadBestScores(); // Recargar mejores puntajes después de cada juego

    void this.analyticsService.logEvent('coordinates_completed', {
      score: this.score,
      correct_answers: this.currentGameStats.correctAnswers,
      incorrect_answers: this.currentGameStats.incorrectAnswers,
      accuracy: this.currentGameStats.accuracy,
      color: this.boardComponent ? this.boardComponent.getOrientation() : 'w',
      infinite_mode: this.gameSettings.infiniteMode,
      is_new_record: this.isNewRecord,
      record_type: this.recordType ?? 'none',
    });
  }

  /**
   * Guarda el resultado del juego en localStorage
   */
  saveGameResult() {
    const gameResult: Omit<CoordinatesPuzzle, 'uid' | 'uidUser'> = {
      score: this.score,
      squaresGood: this.squaresGood,
      squaresBad: this.squaresBad,
      round: this.puzzles,
      date: new Date().getTime(),
      color: this.boardComponent ? this.boardComponent.getOrientation() : 'w',
    };

    // Verificar si se logró un nuevo récord antes de guardar
    this.checkAndCelebrateNewRecord(gameResult.score, gameResult.color);

    this.storageService.saveGameResult(gameResult);
  }

  /**
   * Verifica si se logró un nuevo récord y celebra con confetti
   * @param newScore Nuevo puntaje logrado
   * @param color Color del tablero con el que se jugó
   */
  private checkAndCelebrateNewRecord(newScore: number, color: 'w' | 'b') {
    const currentBestScoreByColor = this.getBestScoreByColor(color);
    const currentBestScoreOverall = this.userStats.bestScore;
    this.previousBestByColor = currentBestScoreByColor;

    this.isNewRecord = false;
    this.isTiedRecord = false;
    this.recordType = null;

    // Verificar si es nuevo récord por color
    if (newScore > currentBestScoreByColor) {
      this.isNewRecord = true;
      this.recordType = 'color';
    }

    // Verificar si es nuevo récord general
    if (newScore > currentBestScoreOverall) {
      this.isNewRecord = true;
      this.recordType = this.recordType === 'color' ? 'both' : 'overall';
    }

    // Si no superó el récord pero igualó el mejor puntaje por color
    if (
      !this.isNewRecord &&
      newScore > 0 &&
      newScore === currentBestScoreByColor
    ) {
      this.isTiedRecord = true;
    }

    // Récord: confeti dorado y fanfarria. Igualarlo: un golpe corto y dos notas. El sonido sigue el ajuste global.
    if (this.isNewRecord) {
      this.celebration.celebrate('record');
    } else if (this.isTiedRecord) {
      this.celebration.celebrate('improve');
    }
  }

  /**
   * Cierra el modal de resultados
   */
  closeResultsModal() {
    this.resultsModal.dismiss();
  }

  /** «Jugar otra vez» desde el final: otra ronda con los mismos ajustes. */
  playAgain() {
    this.resultsModal.dismiss();
    this.play();
  }

  /**
   * «Terminar» a mitad de ronda. En el modo infinito es la forma de acabar: enseña el resultado.
   * En la ronda de 60 s es abandonar: no se guarda ni se enseña el final.
   */
  endRound() {
    if (this.gameSettings.infiniteMode) {
      this.stopGame();
    } else {
      this.abandonRound();
    }
  }

  /** Corta la ronda sin guardarla ni enseñar el final (también al salir de la pantalla). */
  private abandonRound() {
    this.unsubscribeIntervalSeconds$.next();
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.currentPuzzle = '';
    this.time = 60;
    this.progressValue = 1;
    this.timeColor = 'success';
    this.currentGameStats = { correctAnswers: 0, incorrectAnswers: 0, accuracy: 0 };
  }

  /** Al salir de la pantalla, el reloj no sigue corriendo. */
  ionViewWillLeave() {
    this.abandonRound();
    // El final de la ronda no se queda abierto esperando a que se vuelva
    this.resultsModal?.dismiss();
  }

  ngOnDestroy() {
    this.abandonRound();
    this.unsubscribeIntervalSeconds$.complete();
  }

  /**
   * Generar escaques puzzles
   *
   * @count = 1
   */
  generatePuzzles(count = 1): string[] {
    const puzzles: string[] = [];

    for (let i = 0; i < count; i++) {
      // eslint-disable-next-line max-len
      const puzzle = `${
        this.letters[Math.floor(Math.random() * this.letters.length)]
      }${this.numbers[Math.floor(Math.random() * this.numbers.length)]}`;
      puzzles.push(puzzle);
    }

    return puzzles;
  }

  /**
   * Navega a la página de inicio
   */
  goToHome() {
    this.router.navigate(['/home']);
  }
}
