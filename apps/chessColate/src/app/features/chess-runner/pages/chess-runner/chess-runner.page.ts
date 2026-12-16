import { Component, HostListener, inject, OnDestroy, isDevMode, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import {
  AlertController,
  IonContent,
  IonIcon,
  ModalController,
  ViewWillEnter,
  ViewWillLeave,
} from '@ionic/angular/standalone';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { CookiesPipe } from '../../pipes/cookies.pipe';
import { addIcons } from 'ionicons';
import {
  checkmark,
  checkmarkCircle,
  close,
  closeOutline,
  bulbOutline,
  flaskOutline,
  eye,
  flagOutline,
  flame,
  heart,
  heartOutline,
  homeOutline,
  trophyOutline,
  playForwardOutline,
  playOutline,
  refreshOutline,
  skullOutline,
  star,
  starOutline,
  timerOutline,
  trendingDown,
  trendingUp,
  walletOutline,
  volumeHighOutline,
  volumeMuteOutline,
  pause,
  play,
  exitOutline,
  optionsOutline,
} from 'ionicons/icons';

import { Puzzle } from '@chesspark/models';
import { BoardPuzzleComponent, BoardPuzzleSolutionComponent, setChessboardAppearance } from '@chesspark/board';
import { ConfettiService, SoundsService } from '@chesspark/common-utils';

import { AppService } from '@core/app/app.service';
import { AnalyticsService } from '@core/analytics/analytics.service';
import { ProfileService } from '@core/account/profile.service';
import { TrainingReminderService } from '@features/reminders/services/training-reminder.service';
import { BoardResizeHandleComponent } from '@shared/components/board-resize-handle/board-resize-handle.component';

import { RunnerLessonComponent } from '../../components/runner-lesson/runner-lesson.component';
import { RunnerLessonModalComponent } from '../../components/runner-lesson-modal/runner-lesson-modal.component';
import { RunnerCard, RunnerCardComponent } from '../../components/runner-card/runner-card.component';
import { RunnerJourneyComponent } from '../../components/runner-journey/runner-journey.component';
import { RunnerComicComponent } from '../../components/runner-comic/runner-comic.component';
import { Comic, COMIC_IN_GAME, ComicPage, comicSeenKey, heroComic, isDraft, openPages, PACK_COMIC, stripAt } from '../../comics/runner-comics';
import { RunnerUndergroundComponent } from '../../components/runner-underground/runner-underground.component';
import { RunnerShopComponent } from '../../components/runner-shop/runner-shop.component';
import { RunnerVolumeComponent } from '../../components/runner-volume/runner-volume.component';
import { NavbarComponent } from '@shared/components/navbar/navbar.component';
import { PackBarMember } from '../../components/runner-pack-bar/runner-pack-bar.component';
import { cageOf, castleSeat, MEMBER_PRICES, needsNewRunner, castleCount, isBehindGate, isForSale, isGateOpen, PACK_IDS, PACK_NAMES, RESCUE_ONLY_IDS, ROUTE, RouteAdvance, STARTER_ID } from '../../campaign/runner-pack.util';
import { MapFace, RouteView, zoneIndexForChapter } from '../../utils/runner-world.util';
import { RunnerMusicCue, RunnerMusicService } from '../../services/runner-music.service';
import { JingleId } from '../../audio/runner-sfx';
import { crashLoss, deathCost, flagReward } from '../../campaign/runner-economy';
import { RunnerGameOver, RunnerGameOverComponent } from '../../components/runner-game-over/runner-game-over.component';
import { RunnerStoryComponent } from '../../components/runner-story/runner-story.component';
import { RunnerStartComponent, RunnerStartReview } from '../../components/runner-start/runner-start.component';
import { prologue, prologueEscape } from '../../story/prologue';
import { doorScene, guardianOf, introScene, StoryScene, victoryScene } from '../../story/story-scenes';
import { lessonFor, RunnerLesson } from '../../lessons/runner-lessons.data';
import {
  RunnerCanvasComponent,
  RunnerEventName,
  RunnerProgress,
} from '../../components/runner-canvas/runner-canvas.component';
import { CampaignEvent, CampaignStep, RunnerCampaign } from '../../campaign/runner-campaign.model';
import { nextBeat, seenKeys } from '../../campaign/runner-beats.util';
import { BLOCK_SIZE, CHAPTERS, RunnerWorld } from '../../campaign/runner-curriculum';
import { startReviews, todayGoal } from '../../campaign/runner-start.util';
import { DOG_SKINS, skinPreviewUrl } from '../../rendering/dog-skins';
import { RunnerSpritesService } from '../../services/runner-sprites.service';
import { RunnerWardrobeService } from '../../services/runner-wardrobe.service';
import {
  COOKIES_PER_HEART,
  difficultyForLevel,
  MAX_STRIKES,
  RunnerDifficulty,
  UNLOCK_ALL_LEVELS,
} from '../../config/runner.config';
import { RunnerModifiers } from '../../config/runner-powers';
import { RunnerGame } from '../../game/runner-game';
import { Mission, missionDone, missionFailed, MissionProgress, missionValue } from '../../game/runner-missions';
import { RunnerSession } from '../../game/runner-session';
import { RunnerPiece, RunnerStats } from '../../models/runner.model';
import { RunnerPiecesService } from '../../services/runner-pieces.service';
import { boardStyleOf, RunnerLookKind } from '../../campaign/runner-looks';
import { AppearanceService } from '@core/app/appearance.service';
import { PackAssetsService } from '../../services/pack-assets.service';
import { RunnerPuzzleService } from '../../services/runner-puzzle.service';
import { RunnerRecordService } from '../../services/runner-record.service';
import { LevelEvent, LevelRun, RunnerLevelDef } from '../../levels/runner-level.model';
import { applyDoorResult, bossBattle, buildLevelRun, currentDoor, doorDifficulty, doorElo, doorTheme, isPlayable, levelEnd, startLevelRun, withCampThemes } from '../../levels/runner-level.util';
import { ZONE_PLANS, zoneBoss } from '../../levels/runner-level-points';
import { portalBoss } from '../../levels/runner-level-world';
import { rescueScene } from '../../story/rescue-scene';
import { bakeryEpilogueScene, bossFreedScene, farewellScene, finaleScene, zoneIntroScene } from '../../story/zone-scenes';
import { levelById, LEVELS } from '../../levels/runner-levels';
import { UNLOCKS } from '../../levels/runner-unlocks';
import { buildRunnerSequence, pieceKey } from '../../utils/runner-sequence.util';
import { withTimeout } from '../../utils/runner-timeout.util';

/**
 * En qué punto está la pantalla:
 * - `start`: la pantalla inicial de quien ya jugó (dónde va, qué tema táctico sigue, un botón para jugar y qué repasar).
 * - `loading`: buscando el ejercicio.
 * - `story`: una escena de la historia, sin palabras (el prólogo, llegar a un mundo, vencer al guardián, el final).
 * - `lesson`: la lección del patrón (un tablero pequeño con frases cortas), la primera vez que se entrena.
 * - `card`: la tarjeta del poder que se acaba de ganar (tras la escena de victoria); sigue sola tras un momento.
 * - `running`: la carrera.
 * - `puzzle`: el ejercicio en el tablero, con su reloj.
 * - `result`: se resolvió (y en un momento sigue sola la siguiente carrera), se falló o se acabó el tiempo.
 * - `gameover`: se acabó la partida (3 choques o 3 ejercicios fallidos): resueltos, galletas y dónde va en el mapa.
 * - `error`: el catálogo no respondió (o tardó más de `LOAD_TIMEOUT_MS`): el aviso con «Reintentar».
 *
 * Ningún estado deja la pantalla vacía: cada uno tiene su vista y los que esperan algo de fuera tienen un tiempo máximo.
 */
type RunnerPageStatus = 'journey' | 'comic' | 'start' | 'shop' | 'loading' | 'story' | 'lesson' | 'card' | 'running' | 'puzzle' | 'result' | 'gameover' | 'error';


/** Cómo terminó el ejercicio. */
interface RunnerResult {
  kind: 'solved' | 'wrong' | 'timeout';
  puzzle: Puzzle;
}

/** Un capítulo que se acaba de completar: lo que se ve al resolver el último ejercicio de su bloque. */
interface RunnerChapterDone {
  theme: string;
  stars: number;
}

/** Qué dice el cartel de cada carrera bajo el nombre del patrón: nada, cómo se juega, lo nuevo o que es un repaso. */
export type RunnerBannerHint = 'none' | 'first' | 'review' | 'boss' | 'holes' | 'discovery' | 'lap';

/** Cuánto se queda el perrito ante la puerta, ya parado, antes de que salga el ejercicio. */
const DOOR_HOLD_MS = 900;
/** Cuántos ejercicios de puertas se guardan por adelantado como máximo. */
const LEVEL_PREFETCH_MAX = 6;

/**
 * Una batalla (un jefe de zona o el Rey del `7:9`): su carrera dura lo que tarden en pasar las piezas del ejercicio, así que se le
 * buscan ejercicios con muchas piezas (`RunnerPuzzleService.next`, `manyPieces`).
 */
const isBattle = (def: RunnerLevelDef): boolean => def.kind === 'boss' || def.kind === 'king';

/** Tiempo del ejercicio tras la carrera (la carrera no lo descuenta). */
const PUZZLE_TIMES = { total: 60, warningOn: 30, dangerOn: 15 } as const;
/** Los minutos del plan de ChessColate de cada jefe (por zona): Bullet 1, Blitz 3, Blitz+ 5, Rápida 10, Rápida+ 20, Clásica 30. */
const BOSS_PLAN_MINUTES: Readonly<Record<number, number>> = { 1: 1, 2: 3, 3: 5, 4: 10, 5: 20, 6: 30 };
/** El tiempo de cada ejercicio en el examen de un jefe: los minutos de su plan repartidos entre sus puertas, entre 20 s y 5 min. */
export function bossPuzzleSeconds(zone: number, doors: number): number | null {
  const minutes = BOSS_PLAN_MINUTES[zone];
  return minutes ? Math.min(300, Math.max(20, Math.round((minutes * 60) / Math.max(1, doors)))) : null;
}

/** Pausa entre que el perrito sale de la pantalla y aparece el tablero. */
const TRANSITION_MS = 450;
/** Cuánto se ve el tablero resuelto (con el confeti) antes de que arranque sola la siguiente carrera. */
const SOLVED_PAUSE_MS = 1600;
/** Lo mismo cuando el ejercicio cierra un capítulo. */
const CHAPTER_PAUSE_MS = 2400;
/** Lo que se ve morir al personaje antes de la tarjeta: caer por el vacío, o el brinco al tumbarlo el jefe (dura más). */
const FALL_PAUSE_MS = { hole: 950, boss: 1250 } as const;
const EMPTY_PROGRESS: RunnerProgress = { cleared: 0, total: 0, stumbles: 0, combo: 0, meters: 0, cookies: 0, perfects: 0, bestCombo: 0, stars: 0 };
/** El ELO de la barra tarda ~0,7 s en llegar al valor nuevo. */
const RATING_STEPS = 14;
const RATING_STEP_MS = 50;
/** Lo que sube el nivel de la carrera contra un guardián: más rápida y con más piezas encadenadas. */
const BOSS_LEVEL_BUMP = 2;
/**
 * Lo más que se espera a que llegue el ejercicio (la precarga y, si no trajo nada, otra petición). Pasado ese tiempo se enseña
 * el error con «Reintentar»: la pantalla nunca se queda en «Buscando un ejercicio…» para siempre. El catálogo ya corta cada
 * descarga a los 8 s (y la repite en el espejo), así que esto solo salta si algo se queda colgado de verdad.
 */
const LOAD_TIMEOUT_MS = 20_000;
/** Lo más que se espera al set de piezas antes de seguir sin él (el lienzo avisará y se jugará el ejercicio a secas). */
const PIECES_TIMEOUT_MS = 8_000;
/**
 * Margen sobre la duración de una escena antes de darla por terminada aunque el lienzo no haya avisado (los dibujos tardan o
 * no llegan): la historia nunca deja la pantalla parada.
 */
const SCENE_SLACK_MS = 8_000;
/** Cuánto se queda la tarjeta del poder nuevo antes de seguir sola (tocarla sigue antes). */
const POWER_CARD_MS = 7_000;
/** ELO de partida si no hay perfil. */
const DEFAULT_ELO = 1200;
/**
 * Qué música suena en cada pantalla. El mapa, el viaje y la tienda llevan la suya; la carrera, la de su zona (o la del jefe), pero
 * la arranca el lienzo al empezar a correr (`onRunnerStarted`), no la pantalla; el ejercicio, la lección, el resultado, las tarjetas
 * (que tocan su jingle) y las cinemáticas (que traen su propia banda sonora) van sin música. Cargando no cambia nada.
 */
const SCREEN_MUSIC: Partial<Record<RunnerPageStatus, 'map' | 'none'>> = {
  start: 'map',
  journey: 'map',
  shop: 'map',
  story: 'none',
  lesson: 'none',
  card: 'none',
  running: 'none',
  puzzle: 'none',
  result: 'none',
  gameover: 'none',
  error: 'none',
};
/** El jingle de cada tarjeta: la bandera y las jaulas celebran, una caída o un examen perdido suenan a «uá, uá». */
const CARD_JINGLE: Readonly<Record<RunnerCard['kind'], JingleId>> = {
  power: 'soft',
  level: 'levelClear',
  rescue: 'rescue',
  farewell: 'soft',
  castle: 'soft',
  baker: 'fanfare',
  fell: 'sad',
  bossHit: 'bossHit',
  examFailed: 'sad',
};
/** Cuántos puntos tiene cada zona del mapa: con ellos, la zona de un capítulo de la campaña (el mismo reparto que el fondo). */
const ZONE_POINTS = ZONE_PLANS.map((plan) => LEVELS.filter((level) => level.zone === plan.zone).length);

/**
 * Chess Runner: un calentamiento antes de cada ejercicio. El perrito corre y salta las piezas del
 * ejercicio como obstáculos (con un toque salta); al superarlas aparece el tablero y el reloj. No toca el ELO ni crea un
 * `Plan`: es un modo suelto, como la Racha.
 */
@Component({
  selector: 'app-chess-runner',
  standalone: true,
  imports: [
    CookiesPipe,
    CommonModule,
    TranslocoPipe,
    IonContent,
    IonIcon,
    BoardPuzzleComponent,
    BoardResizeHandleComponent,
    RunnerCanvasComponent,
    RunnerVolumeComponent,
    RunnerLessonComponent,
    RunnerStoryComponent,
    RunnerCardComponent,
    RunnerJourneyComponent,
    RunnerComicComponent,
    RunnerUndergroundComponent,
    RunnerShopComponent,
    NavbarComponent,
    RunnerGameOverComponent,
    RunnerStartComponent,
  ],
  templateUrl: './chess-runner.page.html',
  styleUrl: './chess-runner.page.scss',
})
export class ChessRunnerPage implements ViewWillEnter, ViewWillLeave, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private puzzles = inject(RunnerPuzzleService);
  private pieceSets = inject(RunnerPiecesService);
  private appearance = inject(AppearanceService);
  private analytics = inject(AnalyticsService);
  private profileService = inject(ProfileService);
  private reminders = inject(TrainingReminderService);
  private sounds = inject(SoundsService);
  private confetti = inject(ConfettiService);
  private appService = inject(AppService);
  private transloco = inject(TranslocoService);
  private records = inject(RunnerRecordService);
  private modalController = inject(ModalController);
  private alertController = inject(AlertController);
  private spritesService = inject(RunnerSpritesService);
  private music = inject(RunnerMusicService);
  /** Lo que lleva puesto cada monstruo, a la vista de todos los que lo dibujan (la carrera, las escenas, la tienda). */
  private outfitStore = inject(RunnerWardrobeService);

  @ViewChild(IonContent) private content?: IonContent;

  private screen: RunnerPageStatus = 'loading';

  get status(): RunnerPageStatus {
    return this.screen;
  }

  /** Cada pantalla empieza arriba: si no, la carrera hereda el scroll de la inicial y la cabecera sale recortada. El resultado no cuenta: se abre sobre el mismo tablero. */
  set status(next: RunnerPageStatus) {
    if (next !== this.screen && next !== 'result') {
      void this.content?.scrollToTop(0);
    }
    const before = this.screen;
    this.screen = next;
    if (next !== before) {
      // Al cambiar de pantalla (salir con la equis, acabar la carrera) no se queda abierta la pausa ni el volumen
      if (this.paused || this.volumeOpen) this.clearPause();
      this.syncMusic(before);
    }
  }

  /** La música de ambiente está encendida (el altavoz de la barra). */
  readonly musicOn = this.music.enabled;

  /** El lienzo ya corre: arranca la música de la carrera, desde el principio. */
  onRunnerStarted(): void {
    if (this.status !== 'running') return;
    this.music.raceStart(this.raceCue());
    // Si se pausó mientras cargaba (la app se fue a segundo plano), la música empieza baja
    if (this.paused) this.music.setPaused(true);
  }

  // ------------------------------------------------------------------ pausa y volumen

  /** La carrera está en pausa: el lienzo congelado, la música baja y encima el menú de pausa. */
  paused = false;
  /** El panel de volumen está abierto (dentro del menú de pausa o, fuera de la carrera, solo). */
  volumeOpen = false;
  /** La carrera ya llegó a la puerta (o se cayó): ya no se puede pausar. */
  private raceDone = false;

  /** Se puede pausar: corriendo de verdad, sin estar cayendo ni parado ante la puerta. */
  get canPause(): boolean {
    return this.status === 'running' && !this.dying && !this.raceDone;
  }

  pauseRace(): void {
    if (!this.canPause || this.paused) return;
    this.paused = true;
    this.music.setPaused(true);
    this.music.sfx('pause');
  }

  resumeRace(): void {
    if (!this.paused) return;
    this.paused = false;
    this.volumeOpen = false;
    this.music.setPaused(false);
  }

  /** El botón del altavoz: en la carrera la pausa y abre el volumen; fuera de ella, abre el volumen sin más. */
  openVolume(): void {
    this.pauseRace();
    this.volumeOpen = true;
  }

  closeVolume(): void {
    this.volumeOpen = false;
  }

  /** Salir desde la pausa: como la equis de la barra (si se cancela la confirmación, sigue en pausa). */
  quitFromPause(): void {
    void this.exit();
  }

  /** Sin pausa ni panel (al empezar una carrera o salir de ella). */
  private clearPause(): void {
    if (this.paused) this.music.setPaused(false);
    this.paused = false;
    this.volumeOpen = false;
  }

  /** Escape o P: pausar o seguir; Escape cierra también el panel de volumen. */
  @HostListener('document:keydown', ['$event'])
  onPauseKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    const key = event.key.toLowerCase();
    if (key !== 'escape' && key !== 'p') return;
    if (this.paused) {
      if (key === 'escape' && this.volumeOpen) this.closeVolume();
      else this.resumeRace();
    } else if (this.canPause) {
      this.pauseRace();
    } else if (key === 'escape' && this.volumeOpen) {
      this.closeVolume();
    } else {
      return;
    }
    event.preventDefault();
  }

  /** Si la app se va a segundo plano en mitad de la carrera, al volver está en pausa (no se pierde una puerta por una llamada). */
  @HostListener('document:visibilitychange')
  onHidden(): void {
    if (document.hidden) this.pauseRace();
  }

  /** Pone la música de la pantalla nueva (`SCREEN_MUSIC`); al acabar la partida, su jingle. */
  private syncMusic(before: RunnerPageStatus): void {
    const music = SCREEN_MUSIC[this.screen];
    if (!music) return;
    this.music.cue({ kind: music });
    if (this.screen === 'gameover' && before !== 'gameover') this.music.jingle('gameOver');
  }

  /** La música de la carrera que acaba de empezar: la del jefe en su batalla, si no la de la zona en la que se juega. */
  private raceCue(): RunnerMusicCue {
    const def = this.levelDef;
    if (def?.kind === 'boss' || def?.kind === 'king') return { kind: 'boss' };
    return { kind: 'zone', zone: this.musicZone() };
  }

  /** La zona (de la 1 a la 7) de la carrera: la del nivel que se juega o, sin nivel, la del capítulo de la campaña. */
  private musicZone(): number {
    const def = this.levelDef;
    if (def) return def.zone;
    return Math.max(0, zoneIndexForChapter(ZONE_POINTS, this.campaign.chapter, CHAPTERS.length)) + 1;
  }

  /** Solo en desarrollo (`ng serve`): un atajo al laboratorio de la manada. En producción no se ve. */
  readonly devTools = isDevMode();

  /** El ejercicio de esta vuelta y las piezas de su carrera. */
  puzzle: Puzzle | null = null;
  sequence: RunnerPiece[] = [];
  progress: RunnerProgress = { ...EMPTY_PROGRESS };
  /** Lo que se cuenta de la carrera que acaba de terminar. */
  runStats: RunnerStats | null = null;

  /** El ejercicio con su reloj, ya en el tablero. */
  puzzleToPlay: Puzzle | null = null;
  forceStopBoardTimer = false;
  result: RunnerResult | null = null;

  /** Todo lo que se lleva del jugador: la campaña, la partida en curso y los poderes. */
  private game = new RunnerGame(this.records);
  /** El mundo de la carrera en curso (el tono del escenario). */
  world: RunnerWorld = 'day';
  /** La escena de la historia que se está viendo, si toca. */
  scene: StoryScene | null = null;
  /** Qué hacer cuando acabe la escena. */
  private afterScene: (() => void) | null = null;
  /** La tarjeta que se enseña (un poder nuevo) y qué hacer al cerrarla. */
  card: RunnerCard | null = null;
  private afterCard: (() => void) | null = null;
  /** Lo que hace seguir solas a la escena (si el lienzo no avisa) y a la tarjeta del poder. */
  private storyTimeout: ReturnType<typeof setTimeout> | null = null;
  /** Cuánto se queda la tarjeta antes de seguir sola (la tarjeta lo enseña llenando su botón). */
  readonly cardMs = POWER_CARD_MS;
  /** La lección que se está enseñando, si toca. */
  lesson: RunnerLesson | null = null;
  /** Si el ejercicio resuelto cerró un capítulo. */
  chapterDone: RunnerChapterDone | null = null;
  /** Cuánto cambió el ELO del perrito con el último ejercicio (para enseñarlo al resolverlo o fallarlo). */
  ratingChange: { from: number; to: number } | null = null;
  /** El ELO del tema tras el último ejercicio de un nivel, para enseñarlo; `null` si no se juega un nivel. */
  themeElo: number | null = null;

  /** La campaña, la partida y las reglas con los poderes (de `RunnerGame`). */
  get campaign(): RunnerCampaign {
    return this.game.campaign;
  }
  get session(): RunnerSession {
    return this.game.session;
  }
  get mods(): RunnerModifiers {
    return this.game.mods;
  }

  /** Un hueco por corazón posible (crece con el poder del corazón). */
  get heartSlots(): number[] {
    return Array.from({ length: this.session.rules.maxHearts }, (_, i) => i);
  }
  readonly maxStrikes = MAX_STRIKES;
  /** Una casilla por fallo permitido: la cabecera del ejercicio las marca con una cruz. */
  readonly strikeSlots = Array.from({ length: MAX_STRIKES }, (_, i) => i);
  readonly chapterCount = CHAPTERS.length;
  readonly cookiesPerHeart = COOKIES_PER_HEART;
  private runCookies = 0;
  /**
   * Las galletas **en juego** de la carrera de esta puerta: pasan a la bolsa al resolver su ejercicio; fallarlo o morir las pierde, y un
   * choque hace caer una parte (`crashLoss`). Es la apuesta de cada carrera.
   */
  stake = 0;
  /** Lo que pasó con lo que estaba en juego al acabar el último ejercicio (para enseñarlo). */
  stakeResult: { kind: 'banked' | 'lost'; count: number } | null = null;
  /** Lo que dijo la última partida. */
  gameOver: RunnerGameOver | null = null;
  /** La misión de la carrera en curso, cómo va y los segundos que ganó para el ejercicio. */
  mission: Mission | null = null;
  missionState: 'active' | 'done' | 'failed' = 'active';
  private missionBonus = 0;

  /** Segundos de más que tiene el ejercicio del tablero por haber cumplido la misión. */
  get timeBonus(): number {
    return this.puzzleToPlay && this.puzzleToPlay.times ? this.puzzleToPlay.times.total - PUZZLE_TIMES.total : 0;
  }

  /** Lo que lleva la misión (para enseñar «2/3»). */
  get missionCurrent(): number {
    return this.mission ? missionValue(this.mission, this.missionProgress()) : 0;
  }

  /** Lo que cuenta la carrera para la misión (las estadísticas finales, si ya se tienen). */
  private missionProgress(stats: RunnerStats | null = null): MissionProgress {
    return {
      perfects: stats?.perfects ?? this.progress.perfects,
      cookies: stats?.cookies ?? this.progress.cookies,
      bestCombo: stats?.bestCombo ?? this.progress.bestCombo,
      stars: this.progress.stars,
      stumbles: stats?.stumbles ?? this.progress.stumbles,
    };
  }

  /** Mira si la misión se cumplió (o ya no puede cumplirse) con lo que lleva la carrera. */
  private checkMission(stats: RunnerStats | null = null): void {
    if (!this.mission || this.missionState !== 'active') {
      return;
    }
    const progress = this.missionProgress(stats);
    if (missionDone(this.mission, progress, stats !== null)) {
      this.missionState = 'done';
      this.missionBonus = this.mission.reward;
      this.sounds.playCheckSound();
      navigator.vibrate?.(20);
    } else if (missionFailed(this.mission, progress)) {
      this.missionState = 'failed';
    }
  }

  /** La lección que se está enseñando antes de la carrera ya acabó de contarse. */
  lessonDone = false;
  /** Lo que dice el cartel de la carrera en curso. */
  bannerHint: RunnerBannerHint = 'none';

  /** Las piezas del set que el usuario eligió, como URLs para las miniaturas (hasta que carga, ninguna). */
  private pieceUrls: ReadonlyMap<string, string> = new Map();

  private played = new Set<string>();
  /** El ejercicio siguiente ya pedido, y para qué paso de la campaña se pidió. */
  private prefetched: { key: string; promise: Promise<Puzzle | null> } | null = null;
  /** Los ejercicios de las puertas de un nivel ya pedidos, por puerta y fallos (`levelKey`): están listos antes de llegar a ellas. */
  private levelPrefetch = new Map<string, Promise<Puzzle | null>>();
  private sessionStarted = false;
  private runStartedAt = 0;
  private transitionTimeout: ReturnType<typeof setTimeout> | null = null;
  private generation = 0;

  constructor() {
    this.records.remoteChange.pipe(takeUntilDestroyed()).subscribe(() => this.onRemoteChange());
    addIcons({
      pause,
      play,
      exitOutline,
      optionsOutline,
      walletOutline,
      checkmark,
      checkmarkCircle,
      close,
      closeOutline,
      bulbOutline,
      flaskOutline,
      eye,
      flagOutline,
      flame,
      heart,
      heartOutline,
      homeOutline,
      trophyOutline,
      playForwardOutline,
      playOutline,
      refreshOutline,
      skullOutline,
      star,
      starOutline,
      timerOutline,
      trendingDown,
      trendingUp,
      volumeHighOutline,
      volumeMuteOutline,
    });
  }

  // Lo de la partida, tal cual lo lleva la sesión
  get hearts(): number {
    return this.session.hearts;
  }
  get strikes(): number {
    return this.session.strikes;
  }
  get cookiesTotal(): number {
    return this.session.cookies;
  }
  /** Dónde se juega, para la barra de la partida: la zona y el número del nivel (fuera de los niveles, el nombre del juego). */
  get hudPlace(): string {
    const def = this.levelDef;
    if (!def) return this.transloco.translate('CHESS_RUNNER.title');
    return this.transloco.translate('CHESS_RUNNER.hud.place', {
      zone: this.transloco.translate(`CHESS_RUNNER.world.zoneNames.${def.zone}`),
      n: def.order,
    });
  }

  /** Las galletas que se llevan en la partida (se van sumando; un choque hace caer algunas). */
  get matchCookies(): number {
    return this.session.cookies;
  }

  get cookieStreak(): number {
    return this.session.cookieStreak;
  }
  get solvedCount(): number {
    return this.session.solved;
  }
  /** Se agotaron los ejercicios fallidos: lo que quede por ver es la solución y el final. */
  get outOfStrikes(): boolean {
    return this.session.outOfStrikes;
  }

  /**
   * El nivel que se juega (`?nivel=1:1`, ver `levels/`) y por dónde va; sin nivel, se juega la campaña. Un nivel se enseña con la
   * misma pantalla que un capítulo: sus puertas ocupan el sitio de los ejercicios del bloque.
   */
  levelDef: RunnerLevelDef | null = null;
  levelRun: LevelRun | null = null;

  /** Qué toca jugar: el patrón, el puesto dentro de su bloque y lo difícil que es. */
  get step(): CampaignStep {
    const { levelDef: def, levelRun: run } = this;
    if (def && run) {
      return {
        kind: 'block',
        chapter: def.backdropChapter,
        theme: doorTheme(def, run),
        index: run.door,
        total: def.doors.length,
        eloOffset: currentDoor(def, run)?.eloOffset ?? 0,
      };
    }
    return this.game.step;
  }

  /** Los nombres de los patrones de los capítulos, en el idioma de la app. */
  get chapterNames(): string[] {
    return CHAPTERS.map((chapter) => this.appService.getNameThemePuzzleByValue(chapter.theme));
  }

  /** Las imágenes del perrito con cada pelaje, para el armario (hasta que cargan, ninguna). */
  skinPreviews: ReadonlyMap<string, string> = new Map();

  /** Los pelajes con su estado (puesto, desbloqueado, comprable o por ganar). */
  get wardrobe() {
    return this.game.wardrobe;
  }

  /** Compra un pelaje con las galletas guardadas y se lo pone. */
  buySkin(id: string): void {
    if (this.game.buy(id)) {
      this.music.sfx('coin');
      void this.analytics.logEvent('chess_runner_skin', { skin: id, action: 'buy' });
    }
  }

  /** Se pone un pelaje que ya tiene. */
  wearSkin(id: string): void {
    this.game.select(id);
  }

  private async loadSkinPreviews(): Promise<void> {
    try {
      const sprites = await this.spritesService.load();
      this.skinPreviews = new Map(DOG_SKINS.map((skin) => [skin.id, skinPreviewUrl(sprites, skin.id)]));
    } catch {
      // Sin vistas previas las tarjetas enseñan solo el color
    }
  }

  /** Días seguidos jugando que siguen vivos. */
  get dayStreak(): number {
    return this.game.dayStreak;
  }

  /** El pelaje del perrito y las galletas guardadas para comprar otros. */
  get skin(): string {
    return this.game.skin;
  }
  get wallet(): number {
    return this.game.wallet;
  }

  /** El ELO que se enseña en la barra: cuenta del anterior al nuevo en un momento, para que el cambio se note. */
  shownRating = 0;
  private ratingTimer: ReturnType<typeof setInterval> | null = null;

  private animateRating(): void {
    this.stopRatingAnimation();
    const change = this.ratingChange;
    if (!change) {
      this.shownRating = this.game.rating;
      return;
    }
    let step = 0;
    this.shownRating = change.from;
    this.ratingTimer = setInterval(() => {
      step++;
      this.shownRating = Math.round(change.from + ((change.to - change.from) * Math.min(step, RATING_STEPS)) / RATING_STEPS);
      if (step >= RATING_STEPS) {
        this.stopRatingAnimation();
      }
    }, RATING_STEP_MS);
  }

  private stopRatingAnimation(): void {
    if (this.ratingTimer) {
      clearInterval(this.ratingTimer);
      this.ratingTimer = null;
    }
  }

  /** El ELO del perrito en el runner. */
  get rating(): number {
    return this.game.rating;
  }

  /** El ELO del ejercicio que se está jugando (el del guardián, si lo es). */
  get puzzleRating(): number {
    return this.puzzle?.rating ?? 0;
  }

  /** El paso de la campaña al que pertenece el ejercicio que está en el tablero (la campaña ya pudo avanzar al resolverlo). */
  private puzzleStep: CampaignStep | null = null;

  /** El patrón del ejercicio que está en el tablero, aunque al resolverlo la campaña ya apunte al siguiente. */
  get puzzlePatternName(): string {
    return this.appService.getNameThemePuzzleByValue((this.puzzleStep ?? this.step).theme);
  }

  /** Los puntos del bloque en el tablero: los ejercicios ya resueltos de ese paso (con este, si se acaba de resolver). */
  get puzzleDone(): number {
    const step = this.puzzleStep ?? this.step;
    return step.index + (this.result?.kind === 'solved' ? 1 : 0);
  }

  /** El ejercicio del tablero es el del guardián. */
  get puzzleBoss(): boolean {
    const step = this.puzzleStep ?? this.step;
    return step.kind === 'block' && step.index === BLOCK_SIZE - 1;
  }

  /** Los puntos del bloque del ejercicio que está en el tablero. */
  get puzzleSlots(): number[] {
    return Array.from({ length: (this.puzzleStep ?? this.step).total }, (_, i) => i);
  }

  /** El nombre del patrón que se entrena, en el idioma de la app. */
  get patternName(): string {
    return this.appService.getNameThemePuzzleByValue(this.step.theme);
  }

  /** Lo que lleva hecho de la carrera, de 0 a 100. */
  get progressPercent(): number {
    const { cleared, total } = this.progress;
    return total > 0 ? Math.min(100, Math.round((cleared / total) * 100)) : 0;
  }

  /** Dónde cae, en la barra, el respiro de cada oleada. */
  get waveMarks(): number[] {
    const total = this.sequence.length;
    return this.sequence.flatMap((piece, index) => ((piece.rest ?? 0) > 0 ? [Math.round(((index + 1) / total) * 100)] : []));
  }

  /** La pieza del jefe, si esta carrera es la del último ejercicio del capítulo (el que lo cierra); si no, `null`. */
  get bossKey(): string | null {
    if (this.levelDef) {
      return null;
    }
    const { step } = this;
    return step.kind === 'block' && step.index === BLOCK_SIZE - 1 ? guardianOf(step.chapter) : null;
  }

  /** El retrato del jefe de la zona, si este nivel es su examen. */
  /**
   * El nombre del anuncio de la primera puerta: lo que estrena el nivel (su nombre corto; en la zona 7, el eco del jefe) o, en otra vuelta,
   * el personaje que la corre.
   */
  get discoveryName(): string {
    const def = this.levelDef;
    if (!def) return '';
    if (this.bannerHint === 'lap') return PACK_NAMES[this.activeId] ?? this.activeId;
    if (UNLOCKS[def.id]) return this.transloco.translate(`CHESS_RUNNER.discoveries.d${def.id.replace(':', '_')}`);
    if (this.echoLevel) {
      const boss = portalBoss(def.order);
      return boss
        ? this.transloco.translate('CHESS_RUNNER.discoveries.echo', { boss: this.transloco.translate(`CHESS_RUNNER.bossFight.name.${boss}`) })
        : this.transloco.translate('CHESS_RUNNER.discoveries.echoes');
    }
    return '';
  }

  /** Un punto de la zona 7 (no el de Antirex): sus puertas las abre el eco de un jefe. */
  private get echoLevel(): boolean {
    const def = this.levelDef;
    return !!def && def.zone === 7 && def.kind !== 'king';
  }

  /** La vuelta del personaje activo en el nivel que se juega (cuántos de la manada lo pasaron antes; ver `lapAt`). */
  private lap = 0;

  get levelBossPortrait(): string | null {
    const boss = this.levelDef?.kind === 'boss' ? zoneBoss(this.levelDef.zone) : null;
    return boss ? PackAssetsService.url(PackAssetsService.BOSSES_BASE, `boss-${boss}-portrait.png`) : null;
  }

  /** Un punto por ejercicio del bloque o del repaso. */
  get blockSlots(): number[] {
    return Array.from({ length: this.step.total }, (_, i) => i);
  }

  /** Nivel de la carrera: el capítulo en que se va. Con él suben la velocidad y el ritmo. */
  get level(): number {
    return this.game.level;
  }

  /** La dificultad de la carrera que se muestra: congelada al empezarla, no cambia a mitad. */
  difficulty: RunnerDifficulty = difficultyForLevel(1);

  /** Color con el que juega el usuario: el FEN arranca con el turno del rival. */
  get playerColor(): 'white' | 'black' {
    return this.puzzleToPlay?.fen.split(' ')[1] === 'w' ? 'black' : 'white';
  }

  /** Las piezas del set del usuario como imágenes, por clave (`bp`, `bk`…), para el mapa. */
  get pieceImages(): ReadonlyMap<string, string> {
    return this.pieceUrls;
  }

  /** Miniatura de una pieza de la carrera, en el set elegido. */
  pieceUrl(piece: RunnerPiece): string | null {
    return this.pieceUrls.get(pieceKey(piece.kind, piece.color)) ?? null;
  }

  // ---------------------------------------------------------------- ciclo

  /** Cuenta cada entrada y cada salida: lo que llega tarde de la nube no arranca una pantalla que ya se dejó. */
  private visit = 0;

  async ionViewWillEnter(): Promise<void> {
    const visit = ++this.visit;
    // La partida puede venir de la nube (otro dispositivo, o la del dispositivo que se acaba de subir): se espera un poco
    this.status = 'loading';
    await this.records.ready();
    if (visit !== this.visit) return;
    this.enterGame();
  }

  /** Lo que se ve de la partida cambió por la de la nube (se inició sesión con el juego abierto): se vuelve a leer si no se está jugando. */
  private onRemoteChange(): void {
    const quiet: readonly RunnerPageStatus[] = ['start', 'loading', 'story', 'journey', 'shop', 'comic'];
    if (quiet.includes(this.status)) {
      this.stopEverything();
      this.enterGame();
    }
  }

  private enterGame(): void {
    this.played = new Set();
    this.prefetched = null;
    this.levelPrefetch.clear();
    this.sessionStarted = false;
    // El progreso de la campaña se lee de nuevo cada vez: lo que se guardó es lo que manda
    this.game.enter(this.userElo);
    this.outfitStore.set(this.game.outfits);
    this.applyLooks();
    this.stopRatingAnimation();
    this.shownRating = this.game.rating;
    this.resetScreen();
    const def = levelById(this.route.snapshot.queryParamMap.get('nivel') ?? '');
    if (def && isPlayable(def)) {
      this.beginLevel(def);
      return;
    }
    this.levelDef = null;
    this.levelRun = null;
    // Mientras no se haya jugado ningún ejercicio, cada entrada abre con el prólogo (aunque ya se viera o se saltara): Luna salta a
    // tiempo de la última lata, se llevan a NG, el mapa de papel y directo al primer punto. Quien ya jugó vuelve a la pantalla inicial
    // y empieza cuando quiere
    if (this.campaign.puzzles === 0) {
      this.game.see(seenKeys.prologue, seenKeys.intro(0));
      // Siempre se empieza con Luna (también quien empezó con otro antes de este cambio sin llegar a jugar)
      if (this.campaign.pack?.active !== STARTER_ID) {
        this.game.startPack();
      }
      this.playScene(prologue, () => this.playScene(prologueEscape(), () => this.showJourney(() => this.playRoute())));
    } else {
      this.showStart();
    }
  }

  /** Lo que sigue al viaje en el mapa de papel. */
  private afterJourney: (() => void) | null = null;

  /** El viaje en el mapa de papel (tras el prólogo): el rastro de la panadería al castillo del Rey; luego, `then`. */
  private showJourney(then: () => void): void {
    this.afterJourney = then;
    this.status = 'journey';
  }

  /** «¡Al camino!» en el mapa de papel. */
  endJourney(): void {
    const then = this.afterJourney;
    this.afterJourney = null;
    then?.();
  }

  /** Se libera con galletas a un personaje: la tarjeta de «¡Libre!» y, al tocarla, la pantalla inicial con él como activo. */
  buyMember(id: string): void {
    if (!this.game.buyMember(id)) {
      return;
    }
    void this.analytics.logEvent('chess_runner_pack', { member: id, action: 'buy' });
    this.showCard({ kind: 'rescue', ids: [id], names: PACK_NAMES[id] ?? id }, () => this.showStart());
  }

  /** Las pantallas de menú (inicio, tienda, elegir con quién empezar) llevan la barra de la app con su menú; la partida, la suya. */
  get menuScreen(): boolean {
    return this.status === 'start' || this.status === 'shop' || this.status === 'gameover' || this.status === 'comic';
  }

  /**
   * En la web (pantalla ancha) la historia y la elección no hacen scroll: la escena se encoge para que quepa con lo de debajo. En el
   * móvil se queda a todo el ancho.
   */
  get fitWeb(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
  }

  /** El personaje cuya hoja se abre al entrar en la tienda (si se llegó tocando a uno con candado). */
  shopFocus: string | null = null;

  /** La tienda de monstruos; con un personaje, su hoja abierta. */
  openShop(id: string | null): void {
    this.refreshRoute();
    this.shopFocus = id;
    this.status = 'shop';
    void this.analytics.logEvent('chess_runner_pack', { member: id ?? '', action: 'shop' });
  }

  /** Se compra un accesorio deportivo y se le pone a quien se estaba vistiendo. */
  buyAccessory({ id, wearer }: { id: string; wearer: string }): void {
    if (!this.game.buyAccessory(id, wearer)) {
      return;
    }
    this.outfitStore.set(this.game.outfits);
    void this.analytics.logEvent('chess_runner_gear', { accessory: id, member: wearer, action: 'buy' });
  }

  /** Se pone o se quita un accesorio que ya se tiene. */
  toggleAccessory({ id, wearer }: { id: string; wearer: string }): void {
    if (this.game.toggleAccessory(id, wearer)) {
      this.outfitStore.set(this.game.outfits);
    }
  }

  /** Se compra un set de piezas o un piso con galletas: queda puesto. */
  buyLook({ kind, id }: { kind: RunnerLookKind; id: string }): void {
    if (!this.game.buyLook(kind, id)) {
      return;
    }
    this.applyLooks();
    void this.loadPieces();
    void this.analytics.logEvent('chess_runner_look', { kind, look: id, action: 'buy' });
  }

  /** Se elige un set de piezas o un piso que ya se tiene. */
  useLook({ kind, id }: { kind: RunnerLookKind; id: string }): void {
    if (this.game.useLook(kind, id)) {
      this.applyLooks();
      void this.loadPieces();
    }
  }

  /**
   * Copia el set de piezas y el piso elegidos en la tienda al servicio que los dibuja (carrera, escenas, lecciones) y a la apariencia
   * de los tableros, para que el del reto también los use. Al salir se devuelve la de Ajustes (`restoreAppearance`).
   */
  private applyLooks(): void {
    const { pieces, floor } = this.game.campaign;
    this.pieceSets.choose(pieces, floor);
    setChessboardAppearance({ pieces, board: boardStyleOf(floor) });
  }

  /** Los tableros del resto de la app vuelven a las piezas y colores que el usuario eligió en Ajustes. */
  private restoreAppearance(): void {
    setChessboardAppearance({ pieces: this.appearance.pieces(), board: this.appearance.board() });
  }

  /** El rey del color con que se juega, en el set del Chess Runner. */
  get kingImage(): string {
    return `assets/images/pieces/${this.pieceSets.style}-${this.playerColor === 'white' ? 'w' : 'b'}k.svg`;
  }

  /** El cómic aún vive solo en el laboratorio: sin botón y sin tiras al terminar un punto (ver `COMIC_IN_GAME`). */
  readonly comicInGame = COMIC_IN_GAME;
  /** Lo que enseña el lector: el cómic de quien juega (introducción y sus tiras) o una tira sola, al terminar su punto. */
  comicShown: Comic = PACK_COMIC;
  /** Qué páginas se pueden leer (se calcula al abrir el cómic: el lector no cambia de páginas mientras se lee). */
  comicOpen: boolean[] = [];
  comicStart = 0;
  /** El lector enseña una tira sola (con «¡Seguir!») en vez del cómic entero. */
  comicStrip = false;

  /** El cómic de quien juega: la introducción y su historia, en tiras. */
  private get heroComic(): Comic {
    return heroComic(this.activeId);
  }

  /** Hay alguna página de quien juega que se puede leer y aún no se leyó (el puntito del botón del cómic). */
  get comicNew(): boolean {
    if (!COMIC_IN_GAME) return false;
    const comic = this.heroComic;
    const open = openPages(this.campaign.pack, comic);
    return comic.pages.some((page, i) => open[i] && !this.game.hasSeen(comicSeenKey(page)));
  }

  /** Abre el cómic de quien juega, en la primera página nueva (si no, la última que se puede leer). */
  openComic(): void {
    const comic = this.heroComic;
    this.comicShown = comic;
    this.comicStrip = false;
    this.comicOpen = openPages(this.campaign.pack, comic);
    const fresh = comic.pages.findIndex((page, i) => this.comicOpen[i] && !this.game.hasSeen(comicSeenKey(page)));
    this.comicStart = fresh >= 0 ? fresh : Math.max(0, this.comicOpen.lastIndexOf(true));
    this.status = 'comic';
  }

  /** Enseña sola la tira que se acaba de ganar al terminar su punto. */
  private showStrip(page: ComicPage): void {
    this.comicShown = { id: 'strip', pages: [page] };
    this.comicStrip = true;
    this.comicOpen = [true];
    this.comicStart = 0;
    this.status = 'comic';
  }

  /** Se leyó una página: deja de contar como nueva. */
  onComicRead(index: number): void {
    const page = this.comicShown.pages[index];
    const key = page ? comicSeenKey(page) : null;
    if (key && !this.game.hasSeen(key)) {
      this.game.see(key);
    }
  }

  /** Vuelve del cómic a la pantalla inicial. */
  closeComic(): void {
    this.showStart();
  }

  /** Vuelve de la tienda a la pantalla inicial. */
  closeShop(): void {
    this.shopFocus = null;
    this.showStart();
  }

  /** Lo que cuesta liberar a cada uno. */
  readonly memberPrices = MEMBER_PRICES;

  /** Las galletas ya alcanzan para liberar a alguno de los que están a la venta (el puntito del botón de la tienda). */
  get canBuy(): boolean {
    return this.packMembers.some((m) => m.state === 'locked' && (MEMBER_PRICES[m.id] ?? Infinity) <= this.wallet);
  }

  /** Dónde espera NG (la única que se libera en la historia). */
  readonly cagePoints: Readonly<Record<string, string>> = Object.fromEntries(RESCUE_ONLY_IDS.map((id) => [id, cageOf(id) ?? '']));

  /** Nadie de la manada puede seguir (los que corren esperan en la puerta cerrada): «Jugar» lleva a la tienda. */
  get needsRunner(): boolean {
    return !!this.campaign.pack && needsNewRunner(this.campaign.pack);
  }

  /** «Jugar»: lo que le toca al personaje activo, un nivel o una jaula; si ya no queda nadie en el camino, la tienda. */
  playRoute(): void {
    if (this.needsRunner) {
      this.openShop(null);
      return;
    }
    const member = this.game.activeMember;
    if (member) {
      this.openLevel(member.point);
    }
  }

  /** Se tocó a un personaje de la manada: su ruta pasa a ser la del mapa y la del botón. */
  selectMember(id: string): void {
    this.game.setActive(id);
    this.showStart();
  }

  /**
   * Las piezas del set elegido en la tienda del Runner, como imágenes para el logo y el camino; sin ellas, esas imágenes quedan vacías. Si el set
   * tarda más de `PIECES_TIMEOUT_MS` se sigue sin él (con lo que ya hubiera), para no dejar la pantalla cargando.
   */
  private async loadPieces(): Promise<void> {
    this.pieceUrls = await withTimeout(this.pieceSets.load(), PIECES_TIMEOUT_MS)
      .then((set) => set.urls)
      .catch(() => this.pieceUrls);
  }

  /** Empieza un nivel desde su primera puerta, con una partida nueva (la campaña no se toca). */
  private beginLevel(point: RunnerLevelDef): void {
    const def = point.kind === 'camp' ? withCampThemes(point, this.campaign) : point;
    this.levelDef = def;
    this.levelRun = startLevelRun(def);
    this.banked = 0;
    this.game.newMatch();
    this.resetScreen();
    this.sessionStarted = false;
    this.prefetched = null;
    void this.analytics.logEvent('chess_runner_level_started', { level_id: def.id });
    // La primera vez que se entra a una zona (su primer punto), la escena de llegada: el jefe que espera al fondo, gris y con el
    // engranaje de Antirex en el pecho (en la 7, Antirex en persona)
    const arrival = seenKeys.zone(def.zone);
    if (def.order === 1 && !this.game.hasSeen(arrival)) {
      this.game.see(arrival);
      this.playScene(zoneIntroScene({ zone: def.zone, hero: this.activeId, star: this.ngIsGone }), () => void this.loadNext());
      return;
    }
    void this.loadNext();
  }

  /** NG ya se despidió: su estrellita acompaña en el cielo de las escenas que vienen. */
  private get ngIsGone(): boolean {
    return this.campaign.pack?.members['gatita']?.state === 'gone';
  }

  /** Los puntos del mapa que se tocan en la pantalla inicial: los niveles y la jaula que le toca al personaje activo. */
  playableLevels: string[] = LEVELS.filter(isPlayable).map((level) => level.id);

  /** Juega un punto: un nivel (el atajo de desarrollo o un punto tocado en el mapa) o la jaula que le toca al personaje activo. */
  /**
   * El combate con el jefe del nivel (si es su examen): quién es, su retrato, cuánta vida le queda (cada ejercicio resuelto es un golpe;
   * hay que darle los que pide el examen) y los segundos de cada ejercicio según su plan.
   */
  get bossFight(): { id: string; portrait: string; total: number; left: number; seconds: number | null; pips: boolean[] } | null {
    const def = this.levelDef;
    const run = this.levelRun;
    const id = def?.kind === 'boss' ? zoneBoss(def.zone) : null;
    if (!def || !run || !id) return null;
    const total = def.passMark ?? def.doors.length;
    const hits = Math.max(0, run.door - run.fails);
    const left = Math.max(0, total - hits);
    return {
      id,
      portrait: PackAssetsService.url(PackAssetsService.BOSSES_BASE, `boss-${id}-portrait.png`),
      total,
      left,
      seconds: bossPuzzleSeconds(def.zone, def.doors.length),
      pips: Array.from({ length: total }, (_, i) => i < left),
    };
  }

  /** El jefe que sale en la carrera (sus tiras): el de la batalla o, en la guarida, Antirex en persona. */
  get raceBoss(): string | null {
    return this.bossFight?.id ?? (this.levelDef?.kind === 'king' ? 'rey' : null);
  }

  /** El nivel ya pasado que se tocó en el mapa y espera la confirmación para repetirlo. */
  confirmReplay: RunnerLevelDef | null = null;

  /** Se confirmó repetir el nivel. */
  acceptReplay(): void {
    const def = this.confirmReplay;
    this.confirmReplay = null;
    if (def) this.openLevel(def.id, true);
  }

  cancelReplay(): void {
    this.confirmReplay = null;
  }

  /** La zona (su número y nombre traducido) y el orden de un nivel, para el texto de la confirmación. */
  /**
   * Qué se juega al repetir un punto, para destacarlo en el aviso: en un punto normal, su tema táctico; en los que mezclan temas (el
   * jefe de la zona, el campamento, los portales y el Rey), lo que son, y el jefe con su nombre y su retrato.
   */
  replayFocus(def: RunnerLevelDef): { label: string; name: string; portrait: string | null } {
    if (def.kind === 'pattern' || def.kind === 'rescue') {
      return {
        label: this.transloco.translate('CHESS_RUNNER.replay.theme'),
        name: this.appService.getNameThemePuzzleByValue(def.theme),
        portrait: null,
      };
    }
    const kind = this.transloco.translate(`CHESS_RUNNER.pack.kind.${def.kind}`);
    const boss = def.kind === 'boss' ? zoneBoss(def.zone) : null;
    if (boss) {
      return {
        label: kind,
        name: this.transloco.translate(`CHESS_RUNNER.bossFight.name.${boss}`),
        portrait: PackAssetsService.url(PackAssetsService.BOSSES_BASE, `boss-${boss}-portrait.png`),
      };
    }
    return { label: this.transloco.translate('CHESS_RUNNER.replay.point'), name: kind, portrait: null };
  }

  replayLabel(def: RunnerLevelDef): { zone: string; n: number } {
    return { zone: this.transloco.translate(`CHESS_RUNNER.world.zoneNames.${def.zone}`), n: def.order };
  }

  openLevel(id: string, confirmed = false): void {
    const def = levelById(id);
    // Un nivel que no es el que le toca (uno ya pasado): se pregunta antes de entrar
    if (!confirmed && !UNLOCK_ALL_LEVELS && def && isPlayable(def) && this.game.activeMember && this.game.activeMember.point !== id) {
      this.confirmReplay = def;
      return;
    }
    if (def && isPlayable(def)) {
      this.stopEverything();
      this.beginLevel(def);
    }
  }

  // Lo que la pantalla inicial enseña del personaje activo: se calcula al entrar en ella para que el mapa no se recoloque en cada repintado
  routeView: RouteView | null = null;
  packMembers: PackBarMember[] = [];
  mapFaces: MapFace[] = [];
  gateOpen = false;
  startLevel: RunnerLevelDef | null = null;
  routeIndex = 0;
  readonly routeTotal = ROUTE.length;

  /** Quien corre: el personaje activo, en monstruo (también Choco). Si su tira no carga, el lienzo pone el perrito de siempre. */
  get runnerCharacter(): string | null {
    return `${this.activeId}_monstruo`;
  }

  get activeId(): string {
    return this.game.activeMember?.id ?? 'choco';
  }

  /** Lo que le toca al personaje activo, como un paso, para la tarjeta de «lo que sigue». */
  get startStep(): CampaignStep {
    const def = this.startLevel;
    return def ? { kind: 'block', chapter: def.backdropChapter, theme: def.theme, index: 0, total: def.doors.length, eloOffset: 0 } : this.step;
  }

  get startName(): string {
    const def = this.startLevel;
    // Los puntos que mezclan temas se anuncian por lo que son
    if (def && def.kind !== 'pattern') {
      return this.transloco.translate(`CHESS_RUNNER.pack.kind.${def.kind}`);
    }
    return this.appService.getNameThemePuzzleByValue(def?.theme ?? this.step.theme);
  }

  /** Prepara lo que la pantalla inicial enseña de la manada. */
  private refreshRoute(): void {
    const pack = this.campaign.pack;
    const member = this.game.activeMember;
    if (!pack || !member) {
      return;
    }
    const own = pack.members[member.id];
    const cages = Object.keys(pack.rescues).filter((point) => (pack.rescues[point]?.length ?? 0) > 0);
    const cageOwners = Object.fromEntries(Object.entries(pack.rescues).filter(([, ids]) => ids.length > 0).map(([point, ids]) => [point, ids[0]]));
    // Solo se dibujan las jaulas con alguien dentro: una vacía (la de quien empezó, o una ya abierta) no es parada y el camino la pasa
    // de largo, así que verla en el mapa engañaba
    this.routeView = { point: member.point, medals: own.medals, gated: isBehindGate(pack, member.point), cages, cageSpots: cages, cageOwners };
    this.routeIndex = ROUTE.indexOf(member.point);
    this.startLevel = levelById(member.point);
    const hasCage = (id: string) => (pack.rescues[id]?.length ?? 0) > 0;
    this.playableLevels = LEVELS.filter((level) => isPlayable(level) || (level.id === member.point && hasCage(level.id))).map((level) => level.id);
    this.gateOpen = isGateOpen(pack);
    this.mapFaces = Object.entries(pack.members)
      .filter(([, value]) => value.state !== 'gone')
      .map(([id, value]) => ({ id, point: value.point, square: castleSeat(pack, id), active: id === pack.active }));
    this.packMembers = PACK_IDS.map((id) => ({ id, name: PACK_NAMES[id] ?? id, state: pack.members[id]?.state ?? (isForSale(pack, id) ? 'locked' : 'caged') }));
  }

  /** La pantalla inicial: dónde va, el siguiente tema táctico, «Jugar», qué conviene repasar y la racha. */
  showStart(): void {
    if (!this.campaign.pack) {
      this.game.startPack();
    }
    this.refreshRoute();
    const exclude = this.startStep.theme;
    // Solo los que tienen lección que enseñar al tocarlos (hoy, todos los del currículo)
    this.startReviews = startReviews(this.campaign, exclude)
      .filter((review) => lessonFor(review.theme) !== null)
      .map((review) => ({ ...review, name: this.appService.getNameThemePuzzleByValue(review.theme) }));
    void this.loadPieces();
    void this.loadSkinPreviews();
    // El punto que toca ya tiene su ejercicio pedido cuando se juega (el campamento decide sus temas al entrar); con 55 puntos no se piden todos
    const next = this.startLevel;
    if (next && isPlayable(next) && next.kind !== 'camp') {
      this.prefetchLevel(next, startLevelRun(next));
    }
    this.status = 'start';
  }

  /** Los temas tácticos que la pantalla inicial sugiere repasar. */
  startReviews: RunnerStartReview[] = [];

  /** La meta de hoy (resolver un ejercicio): cumplida, para seguir la racha o para empezarla. */
  get todayGoal(): 'done' | 'keep' | 'start' {
    return todayGoal(this.campaign, this.game.today(), this.dayStreak);
  }

  /** El perrito con su pelaje, por si el monstruo líder no carga. */
  get leaderFallback(): string | null {
    return this.skinPreviews.get(this.skin) ?? null;
  }

  /** Tocar un tema para repasar abre su lección (el tablero pequeño); lo que se juega lo sigue decidiendo la campaña. */
  openReview(theme: string): void {
    void this.openLesson(theme);
  }

  /** La pantalla de una partida nueva: sin cuentas de la carrera anterior ni avisos. */
  private resetScreen(): void {
    this.runCookies = 0;
    this.stake = 0;
    this.stakeResult = null;
    this.gameOver = null;
    this.chapterDone = null;
    this.progress = { ...EMPTY_PROGRESS };
  }

  ionViewWillLeave(): void {
    this.visit++;
    this.stopEverything();
    this.restoreAppearance();
  }

  ngOnDestroy(): void {
    this.stopEverything();
    this.restoreAppearance();
  }

  private stopEverything(): void {
    this.clearPause();
    this.stopRatingAnimation();
    this.music.stop();
    if (this.fallTimeout) {
      clearTimeout(this.fallTimeout);
      this.fallTimeout = null;
    }
    this.dying = false;
    // Una carga que llegue tarde no debe pintar nada en una pantalla que ya se fue
    this.generation++;
    this.clearTransition();
    this.clearStoryTimer();
    this.scene = null;
    this.afterScene = null;
    this.card = null;
    this.afterCard = null;
    this.forceStopBoardTimer = true;
    this.puzzleToPlay = null;
    this.sequence = [];
    this.puzzle = null;
  }

  /** Busca el siguiente ejercicio y arma su carrera. */
  async loadNext(): Promise<void> {
    const generation = ++this.generation;
    this.clearTransition();
    this.clearStoryTimer();
    this.scene = null;
    this.afterScene = null;
    this.status = 'loading';
    this.result = null;
    this.puzzleToPlay = null;
    this.forceStopBoardTimer = false;
    this.runStats = null;

    const { levelDef: def, levelRun: run } = this;
    if (def && run && run.door >= def.doors.length) {
      // Un examen que acaba en una puerta fallada llega aquí al cerrar la solución
      this.finishLevel(levelEnd(def, run));
      return;
    }
    const step = this.step;
    const elo = def && run ? this.game.ratingFor(doorElo(def, run, 0), doorTheme(def, run)) : this.game.targetRating;
    const pending = this.prefetched;
    this.prefetched = null;
    // Con un tiempo máximo: una descarga colgada (o que falla) acaba en el error con «Reintentar», nunca en una espera sin fin
    const lookup = def && run ? this.findLevelPuzzle(def, run, step, elo) : this.findPuzzle(step, elo, pending);
    const puzzle = await withTimeout(lookup, LOAD_TIMEOUT_MS).catch((error: unknown) => {
      console.warn('Chess Runner: no llegó el ejercicio', error);
      return null;
    });

    // Se salió de la pantalla (o se pidió otro) mientras bajaba
    if (generation !== this.generation) {
      return;
    }
    if (!puzzle) {
      this.status = 'error';
      return;
    }

    this.puzzle = puzzle;
    this.puzzleStep = step;
    this.played.add(puzzle.uid);
    if (def && run) {
      // Un nivel: el tramo de la puerta (vacíos y galletas) y, tras él, las piezas del ejercicio
      this.world = def.world ?? 'day';
      // Cada personaje tiene su versión del nivel: si otros de la manada ya lo pasaron, es otra vuelta (su mezcla, un escalón más)
      const lap = this.game.lapAt(def.id);
      this.lap = lap;
      this.difficulty = doorDifficulty(def, run, lap);
      this.sequence = buildLevelRun(def, run, puzzle.fen, puzzle.uid, { elo, round: this.campaign.round, member: this.activeId, lap });
      // El examen del jefe es una batalla: él se planta en la carrera y no para de tirar (cada ronda, más deprisa; en otra vuelta, una
      // ronda por delante)
      const boss = def.kind === 'boss' ? zoneBoss(def.zone) : null;
      if (boss) {
        this.sequence = bossBattle(this.sequence, boss, run.door + lap);
      }
    } else {
      this.world = this.game.world;
      // Dentro de un capítulo la dificultad sube con cada ejercicio resuelto del bloque
      // El guardián (el último ejercicio del capítulo) pone la carrera más dura: un poco más rápida y con más piezas seguidas
      const bossBump = this.bossKey ? BOSS_LEVEL_BUMP : 0;
      this.difficulty = difficultyForLevel(this.level + (step.kind === 'block' ? step.index * 0.18 : 0) + bossBump);
      this.sequence = buildRunnerSequence(puzzle.fen, puzzle.uid, this.level + bossBump);
    }
    if (def && run) {
      // Mientras se corre esta puerta se pide el ejercicio de la siguiente, para que esté listo al llegar a ella
      const next = applyDoorResult(def, run, true).run;
      this.prefetchLevel(def, next);
    }
    // Los tramos del camino no son piezas: la barra de avance cuenta solo las del ejercicio
    this.progress = { ...EMPTY_PROGRESS, total: this.sequence.filter((piece) => !piece.span).length };
    this.runCookies = 0;

    if (this.sequence.length === 0) {
      // Un tablero sin piezas no tiene carrera: directo al ejercicio
      this.showPuzzle();
      return;
    }
    // Sin las piezas no hay carrera que dibujar: el lienzo avisa y se juega el ejercicio a secas
    await this.loadPieces();
    if (generation !== this.generation) {
      return;
    }
    if (this.beforeRun(step)) {
      return;
    }
    this.startRun();
  }

  private levelKey(def: RunnerLevelDef, run: LevelRun): string {
    return `${def.id}|${run.door}|${run.failsInDoor}`;
  }

  /**
   * Pide por adelantado el ejercicio de la puerta que toca en `run` (si el nivel la tiene y no está ya pedido). Con el ejercicio ya
   * en la mano, la espera de «Buscando ejercicio…» no llega a verse. El ejercicio pedido se da por jugado en seguida: así el de la
   * puerta siguiente no repite.
   */
  private prefetchLevel(def: RunnerLevelDef, run: LevelRun): void {
    if (run.door >= def.doors.length) {
      return;
    }
    const key = this.levelKey(def, run);
    if (this.levelPrefetch.has(key)) {
      return;
    }
    const elo = this.game.ratingFor(doorElo(def, run, 0), doorTheme(def, run));
    const promise = this.puzzles
      .next(elo, this.played, Math.random, doorTheme(def, run), { manyPieces: isBattle(def) })
      .catch(() => null);
    void promise.then((puzzle) => {
      if (puzzle) {
        this.played.add(puzzle.uid);
      } else if (this.levelPrefetch.get(key) === promise) {
        // Sin ejercicio no hay nada que guardar: al llegar a la puerta se vuelve a pedir
        this.levelPrefetch.delete(key);
      }
    });
    this.levelPrefetch.set(key, promise);
    if (this.levelPrefetch.size > LEVEL_PREFETCH_MAX) {
      const oldest = this.levelPrefetch.keys().next().value;
      if (oldest !== undefined) {
        this.levelPrefetch.delete(oldest);
      }
    }
  }

  /** El ejercicio de la puerta que toca: el que se pidió por adelantado, o uno nuevo si no llegó. */
  private async findLevelPuzzle(def: RunnerLevelDef, run: LevelRun, step: CampaignStep, elo: number): Promise<Puzzle | null> {
    const key = this.levelKey(def, run);
    const ready = this.levelPrefetch.get(key);
    this.levelPrefetch.delete(key);
    return (
      (ready ? await ready : null) ??
      (await this.puzzles.next(elo, this.played, Math.random, step.theme, { manyPieces: isBattle(def) }))
    );
  }

  /**
   * El ejercicio de este paso: la precarga, si se pidió para este mismo paso y ELO (si se falló en vez de acertar, el siguiente
   * cambia); si no trajo nada (un fallo de red pasajero) se vuelve a intentar antes de dar error.
   */
  private async findPuzzle(
    step: CampaignStep,
    elo: number,
    pending: { key: string; promise: Promise<Puzzle | null> } | null
  ): Promise<Puzzle | null> {
    const prefetched = pending && pending.key === this.stepKey(step.theme, elo) ? await pending.promise : null;
    return prefetched ?? this.fetchFor(step, elo);
  }

  /**
   * Antes de correr, lo que toque enseñar: el prólogo, la llegada al mundo o la lección del patrón (cada cosa, una vez).
   * Devuelve `true` si ha empezado alguna; al acabar vuelve a preguntar hasta que ya no toca nada.
   */
  private beforeRun(step: CampaignStep): boolean {
    const beat = nextBeat(this.campaign, step, lessonFor(step.theme) !== null);
    if (!beat) {
      return false;
    }
    if (beat.kind === 'intro' && this.levelDef) {
      // Las llegadas de los capítulos antiguos no pintan en un nivel: se dan por vistas y se sigue
      this.game.see(...beat.seen);
      return this.beforeRun(step);
    }
    this.game.see(...beat.seen);
    if (beat.kind === 'lesson') {
      this.lesson = lessonFor(beat.theme);
      this.status = 'lesson';
    } else {
      const next = () => {
        if (!this.beforeRun(step)) {
          this.startRun();
        }
      };
      // Tras el prólogo sigue directo lo que toque (la llegada al primer mundo, la lección del patrón y la carrera): sin tarjetas
      this.playScene(beat.kind === 'prologue' ? prologue : introScene(beat.chapter), next);
    }
    return true;
  }

  /** Enseña una tarjeta y, al cerrarla (o pasado `POWER_CARD_MS`, sola), hace `then`. */
  private showCard(card: RunnerCard, then: () => void, closesAlone = true): void {
    this.clearStoryTimer();
    this.card = card;
    this.afterCard = then;
    this.status = 'card';
    this.music.jingle(CARD_JINGLE[card.kind]);
    if (card.kind === 'bossHit') {
      // Se le cae una pieza de armadura: el «clang» de la lata
      this.music.sfx('clang');
    }
    if (!closesAlone) {
      return;
    }
    this.storyTimeout = setTimeout(() => {
      this.storyTimeout = null;
      this.closeCard();
    }, POWER_CARD_MS);
  }

  /** «Seguir» en una tarjeta (o se acabó su tiempo). */
  closeCard(): void {
    if (this.status !== 'card' || !this.afterCard) {
      return;
    }
    this.clearStoryTimer();
    const then = this.afterCard;
    this.afterCard = null;
    this.card = null;
    then();
  }

  /**
   * Enseña una escena de la historia y, al acabar (o al saltarla), hace `then`. Si el lienzo no avisa a tiempo (los dibujos
   * tardan o se quedan colgados), la escena se da por terminada a su duración más `SCENE_SLACK_MS`.
   */
  private playScene(scene: StoryScene, then: () => void): void {
    this.clearStoryTimer();
    this.scene = scene;
    this.afterScene = then;
    this.status = 'story';
    this.storyTimeout = setTimeout(() => {
      this.storyTimeout = null;
      this.endScene();
    }, scene.duration * 1000 + SCENE_SLACK_MS);
  }

  /** La escena acabó sola. */
  onStoryFinished(): void {
    this.endScene();
  }

  /** Tocar la escena (o su botón) la salta. */
  skipStory(): void {
    this.endScene();
  }

  /** Sin dibujos que enseñar no hay escena: se sigue. */
  onStoryFailed(): void {
    this.endScene();
  }

  private endScene(): void {
    if (this.status !== 'story' || !this.afterScene) {
      return;
    }
    this.clearStoryTimer();
    const then = this.afterScene;
    this.afterScene = null;
    this.scene = null;
    then();
  }

  /** La lección acabó: se queda a la vista (con su consejo) y el botón «Empezar» llama la atención; no hay prisa por leerla. */
  onLessonFinished(): void {
    if (this.status === 'lesson') {
      this.lessonDone = true;
    }
  }

  /** «Empezar»: directo a la carrera. */
  skipLesson(): void {
    if (this.status !== 'lesson') {
      return;
    }
    this.clearTransition();
    this.lesson = null;
    this.lessonDone = false;
    if (!this.beforeRun(this.step)) {
      this.startRun();
    }
  }

  /** Sin piezas que dibujar no hay lección: se sigue con la carrera. */
  onLessonFailed(): void {
    this.skipLesson();
  }

  private get userElo(): number {
    return this.profileService.getProfile?.elo ?? DEFAULT_ELO;
  }

  /** Para qué se pide una precarga: el patrón y el ELO. */
  private stepKey(theme: string, elo: number): string {
    return `${theme}|${elo}`;
  }

  /** Pide por adelantado el ejercicio que se espera (por defecto, el que toca ahora en la campaña). */
  private prefetchNext(next: { step: CampaignStep; elo: number } = { step: this.step, elo: this.game.targetRating }): void {
    if (this.levelRun) {
      // La puerta siguiente de un nivel depende de su propio avance, no del de la campaña: se pide al llegar
      return;
    }
    this.prefetched = { key: this.stepKey(next.step.theme, next.elo), promise: this.fetchFor(next.step, next.elo) };
  }

  private fetchFor(step: CampaignStep, elo: number): Promise<Puzzle | null> {
    return this.puzzles.next(elo, this.played, Math.random, step.theme);
  }

  // ------------------------------------------------------------- la carrera

  /** Qué se le dice al jugador al empezar la carrera: cómo se juega la primera vez o que es un repaso. */
  private pickBannerHint(): RunnerBannerHint {
    const { step, campaign } = this;
    if (step.kind === 'review') {
      return 'review';
    }
    if (this.bossKey) {
      return 'boss';
    }
    // La primera puerta de un nivel anuncia lo que estrena (como el título de un mundo): da ganas de ver qué es. Si otro de la manada
    // ya lo pasó, lo que cambia es que es su versión (otra vuelta)
    const firstDoor = this.levelDef && this.levelRun?.door === 0 && this.levelRun.failsInDoor === 0;
    if (firstDoor && this.lap > 0) {
      return 'lap';
    }
    if (firstDoor && this.levelDef && (UNLOCKS[this.levelDef.id] || this.echoLevel)) {
      return 'discovery';
    }
    if (this.levelDef && this.sequence.some((piece) => piece.span?.kind === 'hole') && !this.game.hasSeen(seenKeys.holeHint)) {
      return 'holes';
    }
    if (campaign.puzzles === 0) {
      return 'first';
    }
    return 'none';
  }

  private startRun(): void {
    // Las misiones de la carrera (y su tiempo extra) se quitaron: no se entendían
    this.mission = null;
    this.missionState = 'active';
    this.missionBonus = 0;
    this.bannerHint = this.pickBannerHint();
    if (this.bannerHint === 'holes') {
      this.game.see(seenKeys.holeHint);
    }
    // El aviso del doble salto («toca dos veces») ya no sale
    this.clearPause();
    this.raceDone = false;
    this.status = 'running';
    this.runStartedAt = Date.now();
    if (!this.sessionStarted) {
      this.sessionStarted = true;
      // No molestar con el recordatorio en mitad de la sesión que empieza
      this.reminders.onSessionStarted();
    }
    void this.analytics.logEvent('chess_runner_started', { obstacles: this.sequence.length, level: this.level });
  }

  onRunnerEvent(name: RunnerEventName): void {
    switch (name) {
      case 'stomp':
      case 'jump':
      case 'doubleJump':
      case 'spring':
      case 'cookie':
      case 'perfect':
      case 'smash':
      case 'starEnd':
      case 'finishing':
        this.music.raceEvent(name);
        break;
      case 'fell':
        this.onFell('hole');
        break;
      case 'knocked':
        this.onFell('boss');
        break;
      case 'stumble':
        this.music.raceEvent('stumble');
        // Un tirón en la mano refuerza el tropiezo donde el navegador lo permita (Android; iOS lo ignora)
        navigator.vibrate?.(60);
        // Parte de lo que está en juego sale volando
        this.dropStake(crashLoss(this.stake));
        this.loseHeart();
        break;
      case 'star':
        this.music.raceEvent('star');
        navigator.vibrate?.(25);
        break;
      case 'shield':
        this.music.raceEvent('shield');
        navigator.vibrate?.(30);
        break;
      default:
        break;
    }
  }

  onRunnerProgress(progress: RunnerProgress): void {
    // Las galletas nuevas de esta carrera van sumando hacia el siguiente corazón
    const fresh = progress.cookies - this.runCookies;
    this.runCookies = progress.cookies;
    this.progress = progress;
    if (this.status === 'running' && progress.total > 0) this.music.raceProgress(progress.cleared / progress.total);
    if (fresh > 0) {
      this.collectCookies(fresh);
      this.stake += fresh;
    }
    this.checkMission();
  }

  /** Se caen `count` de las galletas en juego (también de la cuenta de la partida). */
  private dropStake(count: number): void {
    const lost = Math.min(this.stake, Math.max(0, count));
    this.stake -= lost;
    this.session.scatterCookies(lost);
  }

  /** El ejercicio se resolvió: lo que estaba en juego pasa a la bolsa. */
  private bankStake(): void {
    const count = this.stake;
    this.stake = 0;
    this.stakeResult = { kind: 'banked', count };
    if (count > 0) {
      this.banked += count;
      this.game.earn(count);
    }
  }

  /** El ejercicio se falló (o se acabó la partida): lo que estaba en juego se pierde. */
  private loseStake(): void {
    const count = this.stake;
    this.dropStake(count);
    this.stakeResult = { kind: 'lost', count };
  }

  private collectCookies(count: number): void {
    // Un corazón recuperado en plena carrera suena; al cerrar un nivel ya suena la bandera
    if (this.session.addCookies(count) > 0 && this.status === 'running') {
      this.music.jingle('heart');
    }
  }

  /** Un choque cuesta un corazón; sin ninguno, se acabó la partida. */
  /** Ya cayó en este tramo: lo que pase hasta repetirlo no cuenta. */
  private dying = false;

  /**
   * Cayó a un vacío (o lo tumbó el jefe): el personaje muere. Se lo ve caer, una tarjeta dice cuántas galletas cuesta (en el campamento, ninguna) y se
   * corre otra vez esta puerta desde el principio, **con otro ejercicio** (y, en un nivel, con su propio tramo): así el reintento no se
   * siente igual. No quita corazones: la caída se paga en galletas, como las vidas de Mario.
   */
  private onFell(by: 'hole' | 'boss'): void {
    if (this.dying || this.status !== 'running') {
      return;
    }
    this.dying = true;
    this.music.raceEvent(by === 'hole' ? 'fell' : 'knocked');
    navigator.vibrate?.([60, 40, 60]);
    // Morir pierde todo lo que estaba en juego y, además, un poco de la bolsa (en proporción a lo que se tiene)
    const lost = this.stake;
    this.dropStake(lost);
    const cost = this.game.spend(deathCost(this.wallet));
    void this.analytics.logEvent('chess_runner_fell', { level_id: this.levelDef?.id ?? '', cost, lost, by });
    const boss = by === 'boss' ? (this.bossFight?.id ?? null) : null;
    // El ejercicio del reintento se pide ya, mientras cae y se lee la tarjeta (el de ahora cuenta como jugado: no se repite)
    const { levelDef: def, levelRun: run } = this;
    if (def && run) {
      this.prefetchLevel(def, run);
    }
    this.fallTimeout = setTimeout(() => {
      this.fallTimeout = null;
      this.showCard({ kind: 'fell', id: this.activeId, cost, lost, boss }, () => {
        this.dying = false;
        void this.loadNext();
      });
    }, FALL_PAUSE_MS[by]);
  }

  private fallTimeout: ReturnType<typeof setTimeout> | null = null;

  private loseHeart(): void {
    if (this.status === 'running' && this.underPressure && this.session.loseHeart()) {
      this.endGame('hits');
    }
  }

  onRunnerFinished(stats: RunnerStats): void {
    if (this.status !== 'running') {
      return;
    }
    this.raceDone = true;
    this.clearPause();
    this.runStats = stats;
    this.checkMission(stats);
    this.closeRun();
    void this.analytics.logEvent('chess_runner_finished', {
      obstacles: stats.total,
      stumbles: stats.stumbles,
      clean: stats.clean,
      duration_ms: stats.durationMs,
      meters: stats.meters,
      cookies: stats.cookies,
      hearts: this.hearts,
      best_combo: stats.bestCombo,
      level: this.level,
      skipped: false,
    });
    // Ante la puerta (la de un nivel) el perrito se queda parado un momento, para que se vea que ha llegado
    this.transitionTimeout = setTimeout(() => {
      this.transitionTimeout = null;
      this.toPuzzle();
    }, this.levelDef ? DOOR_HOLD_MS : TRANSITION_MS);
  }

  /**
   * De la carrera al ejercicio. La primera vez que se llega a la puerta de un nivel, una cinemática explica que las puertas se abren
   * resolviendo ejercicios; después, el ejercicio sale directo.
   */
  private toPuzzle(): void {
    const def = this.levelDef;
    if (def && !this.game.hasSeen(seenKeys.doorIntro)) {
      this.game.see(seenKeys.doorIntro);
      this.playScene(doorScene(def.backdropChapter), () => this.showPuzzle());
      return;
    }
    this.showPuzzle();
  }

  /** La carrera acabó: sus galletas ya están en la cuenta de la partida, así que su contador vuelve a cero. */
  private closeRun(): void {
    this.progress = { ...this.progress, cookies: 0 };
    this.runCookies = 0;
  }

  /** «Saltar carrera»: directo al ejercicio. */
  skipRun(): void {
    if (this.status !== 'running') {
      return;
    }
    this.closeRun();
    void this.analytics.logEvent('chess_runner_finished', {
      obstacles: this.sequence.length,
      stumbles: this.progress.stumbles,
      clean: false,
      duration_ms: Date.now() - this.runStartedAt,
      skipped: true,
    });
    this.toPuzzle();
  }

  /** Los recursos del runner no cargaron: se juega el ejercicio sin la carrera. */
  onRunnerFailed(): void {
    if (this.status === 'running') {
      this.showPuzzle();
    }
  }

  // ------------------------------------------------------------- el ejercicio

  private showPuzzle(): void {
    if (!this.puzzle) {
      return;
    }
    this.clearTransition();
    this.sequence = [];
    this.forceStopBoardTimer = false;
    // En el examen de un jefe, el tiempo de su plan (la Ardilla, Bullet: poco); si no, el de siempre
    const bossSeconds = this.bossFight?.seconds ?? null;
    this.puzzleToPlay = {
      ...this.puzzle,
      times: bossSeconds
        ? { total: bossSeconds, warningOn: Math.round(bossSeconds / 2), dangerOn: Math.round(bossSeconds / 4) }
        : { ...PUZZLE_TIMES, total: PUZZLE_TIMES.total + this.missionBonus },
    };
    this.status = 'puzzle';

    void this.analytics.logEvent('puzzle_started', {
      routine_kind: 'runner',
      routine_minutes: 0,
      theme: this.puzzle.themes?.[0] ?? '',
      puzzle_elo: this.puzzle.rating ?? 0,
    });
    // Mientras se resuelve este, se baja el siguiente (contando con que se acierte) para que la espera sea mínima
    this.prefetchNext(this.game.after(true, this.puzzle.rating));
  }

  onPuzzleSolved(puzzle: Puzzle): void {
    if (this.status !== 'puzzle') {
      return;
    }
    this.sounds.playGood();
    this.bankStake();
    // Un ejercicio bien resuelto cura un choque y avanza el bloque; si cierra un capítulo, el perrito gana su poder
    const closing = this.step;
    const events = this.levelRun ? this.game.recordLevelResult(closing.theme, true, puzzle.rating) : this.game.recordSolved(puzzle.rating);
    const levelEvent = this.advanceLevel(true);
    const done = events.find((event) => event.kind === 'chapterComplete');
    this.chapterDone = done?.kind === 'chapterComplete' ? { theme: closing.theme, stars: done.stars } : null;
    this.ratingChange = this.ratingChangeOf(events);
    this.themeElo = this.themeEloOf(events);
    this.animateRating();
    this.finishPuzzle('solved', puzzle);
    const chapter = events.find((event) => event.kind === 'chapterComplete');
    // Entre puertas basta con un golpe: la lluvia de 3 s se montaría sobre el arranque de la carrera siguiente
    if (chapter || levelEvent?.kind === 'levelDone' || levelEvent?.kind === 'levelFailed') {
      this.confetti.launchTheme('gold');
    } else {
      this.confetti.launchFromPosition(0.5, 0.4);
    }
    // Sin botón de por medio: tras el confeti arranca sola la siguiente carrera (el ejercicio ya está descargado).
    // Si se cerró un capítulo, el tablero se deja ver algo más (es el momento de saborearlo) y sigue la escena de victoria
    this.transitionTimeout = setTimeout(() => {
      this.transitionTimeout = null;
      if (levelEvent?.kind === 'levelDone' || levelEvent?.kind === 'levelFailed') {
        this.finishLevel(levelEvent);
      } else if (chapter?.kind === 'chapterComplete') {
        this.playVictory(chapter, events.some((event) => event.kind === 'roundComplete' && event.round === 0));
      } else if (this.bossFight) {
        // En la batalla con el jefe, cada ejercicio resuelto es un golpe: se ve cómo lo encaja antes de la siguiente ronda
        const fight = this.bossFight;
        this.showCard({ kind: 'bossHit', boss: fight.id, left: fight.left, total: fight.total }, () => void this.loadNext());
      } else {
        void this.loadNext();
      }
    }, chapter || levelEvent?.kind === 'levelDone' || levelEvent?.kind === 'levelFailed' ? CHAPTER_PAUSE_MS : SOLVED_PAUSE_MS);
  }

  /** Lo que pasa en el nivel al acabar el ejercicio de la puerta (abre o se queda cerrada); `null` si no se juega un nivel. */
  private advanceLevel(solved: boolean): LevelEvent | null {
    const { levelDef: def, levelRun: run } = this;
    if (!def || !run) {
      return null;
    }
    const result = applyDoorResult(def, run, solved);
    this.levelRun = result.run;
    return result.event;
  }

  /** Se jugaron todas las puertas: la bandera o, en un examen que no salió, de vuelta a la pantalla inicial sin perder nada. */
  private finishLevel(event: LevelEvent): void {
    const { levelDef: def, levelRun: run } = this;
    if (event.kind === 'levelDone') {
      this.playLevelFlag(event);
    } else if (def && run) {
      this.showCard({ kind: 'examFailed', solved: def.doors.length - run.fails, needed: def.passMark ?? 0 }, () => this.leaveLevel());
    } else {
      this.leaveLevel();
    }
  }

  /** Galletas de las carreras que ya pasaron a la cartera en este nivel (o en esta partida, fuera de los niveles). */
  private banked = 0;



  /** La bandera: la medalla se guarda y una tarjeta la enseña; al cerrarla, el juego vuelve a la pantalla inicial. */
  private playLevelFlag(event: Extract<LevelEvent, { kind: 'levelDone' }>): void {
    const replay = this.isReplay;
    const kind = this.levelDef?.kind ?? 'pattern';
    const pack = this.campaign.pack;
    const previous = pack?.members[pack.active]?.medals[event.id] ?? 0;
    const prize = flagReward(kind, event.medal, replay, previous);
    const cookies = this.banked + prize;
    // El nivel de una jaula: al pasarlo se abre (quien estaba dentro queda libre y, si era su punto, el que juega sigue su camino);
    // luego, la medalla. Una jaula ya vacía no hace nada
    const hero = this.activeId;
    const rescued = kind === 'rescue' ? this.game.rescue(event.id) : [];
    const advance = this.game.recordMedal(event.id, event.medal);
    this.collectCookies(prize);
    this.game.earn(prize);
    void this.analytics.logEvent('chess_runner_level_done', { level_id: event.id, medal: event.medal, solved: this.solvedCount });
    const boss = this.levelDef?.kind === 'boss' && !replay ? zoneBoss(this.levelDef.zone) : null;
    const castle = !!advance?.arrivedAtCastle;
    const last = !!advance?.left;
    const card = () =>
      this.showCard({ kind: 'level', id: event.id, theme: this.step.theme, medal: event.medal, cookies, replay, boss, castle, last }, () => {
        if (this.levelDef?.kind === 'king') {
          this.playBakerFreed();
        } else if (rescued.length > 0) {
          this.playRescue(hero, rescued, () => this.afterFlag(advance));
        } else {
          this.afterFlag(advance);
        }
      });
    // Al vencer al jefe por primera vez, se le rompe el engranaje y recupera su color; luego, la tarjeta con lo que devuelve
    if (boss && this.levelDef) {
      this.playScene(bossFreedScene({ zone: this.levelDef.zone, hero }), card);
      return;
    }
    card();
  }

  /** La liberación: la escena de la jaula que salta y, luego, la tarjeta de «¡Libre!». */
  private playRescue(hero: string, rescued: string[], then: () => void): void {
    const card = () => this.showCard({ kind: 'rescue', ids: rescued, names: rescued.map((id) => PACK_NAMES[id] ?? id).join(' · ') }, then);
    const def = this.levelDef;
    this.playScene(rescueScene({ hero, rescued, world: def?.world ?? this.world, chapter: def?.backdropChapter ?? this.campaign.chapter }), card);
  }

  /** ¿Se juega un punto que no es el que le toca al personaje activo? */
  private get isReplay(): boolean {
    const member = this.game.activeMember;
    return !!this.levelDef && !!member && member.point !== this.levelDef.id;
  }

  /**
   * Los repasos no acaban la partida: ni los choques quitan corazones ni los fallos cuentan. El campamento sí (como cualquier nivel).
   * Con todos los niveles abiertos para probar (`UNLOCK_ALL_LEVELS`), cualquier nivel se juega de verdad, con sus corazones.
   */
  get underPressure(): boolean {
    return UNLOCK_ALL_LEVELS || !this.isReplay;
  }

  /** Se venció a Antirex: la primera vez, el final de la historia; siempre, el panadero libre. */
  private playBakerFreed(): void {
    const freed = () => this.showCard({ kind: 'baker' }, () => this.leaveLevel());
    if (this.game.hasSeen(seenKeys.epilogue)) {
      freed();
      return;
    }
    this.game.see(seenKeys.epilogue);
    // El mate y el perdón; luego la panadería, con la tarjeta de la revancha
    this.playScene(this.finale(), () => this.playScene(this.bakery(), freed));
  }

  /** El epílogo en la panadería: la manada que llegó, con quien venció a Antirex delante. */
  private bakery() {
    const pack = this.campaign.pack;
    const arrived = pack ? PACK_IDS.filter((id) => pack.members[id]?.state === 'castle') : [];
    const first = this.activeId;
    return bakeryEpilogueScene({ pack: [first, ...arrived.filter((id) => id !== first)], star: this.ngIsGone });
  }

  /** El final: la manada que llegó al castillo (quien venció a Antirex delante) y, si NG se fue, su estrellita. */
  private finale() {
    const pack = this.campaign.pack;
    const arrived = pack ? PACK_IDS.filter((id) => pack.members[id]?.state === 'castle') : [];
    const first = this.activeId;
    return finaleScene({ pack: [first, ...arrived.filter((id) => id !== first)], star: this.ngIsGone });
  }

  /** Tras la bandera, lo que le pasó al personaje en su ruta: se despide, llega al castillo o abre la jaula que sigue. */
  private afterFlag(advance: RouteAdvance | null): void {
    if (advance?.left) {
      const id = advance.left;
      // Una despedida no se cierra sola: se queda hasta que se toque. Antes, la escena del campamento (la manada junto al fuego, con Luna
      // la primera)
      const pack = this.campaign.pack;
      const others = pack ? PACK_IDS.filter((other) => other !== id && pack.members[other] && pack.members[other].state !== 'gone') : [];
      const zone = this.levelDef?.zone ?? 6;
      const card = () => this.showCard({ kind: 'farewell', id, name: PACK_NAMES[id] ?? id }, () => this.afterFlag({ ...advance, left: null }), false);
      this.playScene(farewellScene({ id, pack: others, zone }), card);
      return;
    }
    const pack = this.campaign.pack;
    if (advance?.arrivedAtCastle && pack) {
      const id = advance.runner;
      const next = pack.active !== id ? PACK_NAMES[pack.active] ?? pack.active : null;
      this.showCard({ kind: 'castle', id, name: PACK_NAMES[id] ?? id, count: castleCount(pack), next }, () => this.leaveLevel());
      return;
    }
    // Al llegar a una jaula con alguien no pasa nada solo: se vuelve a la pantalla inicial y «Abrir la jaula» juega su nivel
    this.leaveLevel();
  }

  /** Fuera del nivel y de vuelta a la pantalla inicial (el mapa), con la campaña como estaba. */
  private backToMap(): void {
    this.levelDef = null;
    this.levelRun = null;
    this.game.newMatch();
    this.resetScreen();
    this.puzzle = null;
    this.puzzleToPlay = null;
    this.result = null;
    this.sequence = [];
    this.showStart();
    // La URL deja de pedir el nivel, para que recargar no lo vuelva a abrir
    void this.router.navigate([], { queryParams: { nivel: null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  /** Se sale del nivel: de vuelta a la pantalla inicial, con la campaña como estaba. */
  private leaveLevel(): void {
    // Si el nivel abrió la página del cómic que vive en su punto, se enseña al volver (la primera vez)
    const passedPoint = this.levelDef?.id ?? null;
    const passedHero = this.activeId;
    this.backToMap();
    // La tira de quien jugó, si vive en el punto que acaba de terminar y aún no la vio
    const strips = COMIC_IN_GAME && passedPoint ? heroComic(passedHero) : null;
    const strip = strips && passedPoint ? strips.pages[stripAt(strips, passedPoint)] : undefined;
    if (strip && !isDraft(strip) && !this.game.hasSeen(comicSeenKey(strip))) {
      this.showStrip(strip);
    }
  }

  onPuzzleFailed(puzzle: Puzzle): void {
    if (this.status !== 'puzzle') {
      return;
    }
    this.sounds.playError();
    this.finishPuzzle('wrong', puzzle);
  }

  onPuzzleEndByTime(puzzle: Puzzle): void {
    if (this.status !== 'puzzle') {
      return;
    }
    this.sounds.playError();
    this.finishPuzzle('timeout', puzzle);
  }

  /** Lo que cambió el ELO del perrito con el último ejercicio, para enseñarlo; `null` si no cambió. */
  private ratingChangeOf(events: CampaignEvent[]): { from: number; to: number } | null {
    const change = events.find((event) => event.kind === 'rating');
    return change?.kind === 'rating' ? { from: change.from, to: change.to } : null;
  }

  private themeEloOf(events: CampaignEvent[]): number | null {
    const change = events.find((event) => event.kind === 'themeRating');
    return change?.kind === 'themeRating' ? change.to : null;
  }

  /** El guardián cae y el perrito gana su poder; si era el último capítulo, además llega el final de la historia. */
  private playVictory(done: Extract<CampaignEvent, { kind: 'chapterComplete' }>, campaignComplete: boolean): void {
    const gearBefore = this.campaign.powers.filter((power) => power !== done.power);
    // La fanfarria va en la banda sonora de la escena de victoria (y la del final, en la del epílogo)
    const afterwards = () => {
      if (campaignComplete && !this.game.hasSeen(seenKeys.epilogue)) {
        this.game.see(seenKeys.epilogue);
        this.playScene(this.finale(), () => void this.loadNext());
      } else {
        void this.loadNext();
      }
    };
    this.playScene(victoryScene({ chapter: done.chapter, stars: done.stars, power: done.power, gearBefore }), () => {
      // El poder nuevo se explica: qué es y qué cambia en la carrera
      if (done.power && done.firstTime) {
        this.showCard({ kind: 'power', power: done.power }, afterwards);
      } else {
        afterwards();
      }
    });
  }

  private finishPuzzle(kind: RunnerResult['kind'], puzzle: Puzzle): void {
    if (kind !== 'solved') {
      this.loseStake();
      const events = this.levelRun ? this.game.recordLevelResult(this.step.theme, false, puzzle.rating, this.underPressure) : this.game.recordFailed(puzzle.rating);
      this.advanceLevel(false);
      this.ratingChange = this.ratingChangeOf(events);
      this.themeElo = this.themeEloOf(events);
      this.animateRating();
      this.chapterDone = null;
      // Tras un fallo el siguiente es del mismo patrón pero más fácil: se pide ya, mientras se mira la solución
      if (this.levelDef && this.levelRun) {
        this.prefetchLevel(this.levelDef, this.levelRun);
      } else {
        this.prefetchNext();
      }
    }
    this.result = { kind, puzzle };
    this.status = 'result';
    this.forceStopBoardTimer = true;

    void this.analytics.logEvent('puzzle_completed', {
      result: kind === 'solved' ? 'good' : kind === 'timeout' ? 'timeout' : 'bad',
      puzzle_elo: puzzle.rating ?? 0,
      user_elo: this.profileService.getProfile?.elo ?? 0,
      resolved_time: puzzle.timeUsed ?? 0,
      first_theme: puzzle.themes?.[0] ?? '',
      routine_kind: 'runner',
      routine_minutes: 0,
    });
    // Resolver (o fallar) un ejercicio cuenta como sesión de entrenamiento para el recordatorio
    this.reminders.onSessionCompleted({ createdAt: this.runStartedAt || Date.now() });
  }

  async showSolution(): Promise<void> {
    if (!this.result) {
      return;
    }
    const { puzzle } = this.result;
    const generation = this.generation;
    const modal = await this.modalController.create({
      component: BoardPuzzleSolutionComponent,
      cssClass: 'puzzle-solution-modal',
      componentProps: {
        puzzle,
        themesTranslated: puzzle.themes.map((theme) =>
          this.appService.getNameThemePuzzleByValue(theme)
        ),
      },
    });
    await modal.present();
    // Verla era lo único que quedaba por hacer con este ejercicio: al cerrarla (con el botón, la equis o fuera)
    // el juego sigue con la siguiente carrera, en vez de dejar el tablero parado en la misma posición
    await modal.onDidDismiss();
    if (generation === this.generation && this.status === 'result') {
      this.continueAfterFail();
    }
  }

  /** ¿Hay lección de este patrón que volver a ver? */
  get hasPatternLesson(): boolean {
    return lessonFor(this.step.theme) !== null;
  }

  /** «Ver el patrón»: la lección animada del patrón que se entrena, en una ventana, tras fallar un ejercicio. */
  async showPatternLesson(): Promise<void> {
    await this.openLesson(this.step.theme);
  }

  /** La lección de un tema en un modal, si la tiene. */
  private async openLesson(theme: string): Promise<void> {
    const lesson = lessonFor(theme);
    if (!lesson) {
      return;
    }
    const modal = await this.modalController.create({
      component: RunnerLessonModalComponent,
      cssClass: 'runner-lesson-modal',
      componentProps: { lesson, title: this.appService.getNameThemePuzzleByValue(theme) },
    });
    await modal.present();
  }

  /** Tras un fallo: otra carrera, o el final si era el último ejercicio que se podía fallar. */
  private continueAfterFail(): void {
    if (this.outOfStrikes) {
      this.endGame('strikes');
    } else {
      void this.loadNext();
    }
  }

  /** Se acabó la partida: se enseña cómo quedó (capítulo, ELO, resueltos, galletas y dónde va en el mapa). */
  private endGame(reason: RunnerGameOver['reason']): void {
    // Se acabó la partida: lo que estaba en juego se pierde
    this.loseStake();
    this.refreshRoute();
    this.generation++;
    this.clearTransition();
    this.clearStoryTimer();
    this.forceStopBoardTimer = true;
    this.gameOver = {
      reason,
      // Con ruta, el punto del personaje que se juega; sin ella, el capítulo
      chapter: this.routeView ? this.routeIndex + 1 : this.campaign.chapter + 1,
      round: this.campaign.round + 1,
      rating: this.game.rating,
      ratingGain: this.game.ratingGain,
      solved: this.solvedCount,
      cookies: this.cookiesTotal,
    };
    void this.loadPieces();
    void this.loadSkinPreviews();
    this.chapterDone = null;
    this.puzzleToPlay = null;
    this.sequence = [];
    this.puzzle = null;
    this.result = null;
    this.status = 'gameover';
    void this.analytics.logEvent('chess_runner_game_over', {
      reason,
      level: this.level,
      solved: this.solvedCount,
      cookies: this.cookiesTotal,
    });
  }

  // ---------------------------------------------------------------- salidas

  retry(): void {
    void this.loadNext();
  }

  /** «Terminar la partida», tras el último fallo permitido. */
  finishGame(): void {
    if (this.status === 'result' && this.outOfStrikes) {
      this.endGame('strikes');
    }
  }

  /** «Jugar otra vez»: partida nueva; en un nivel, vuelve a su primera puerta y, si no, a lo que le toca al personaje activo. */
  playAgain(): void {
    if (!this.levelDef) {
      this.playRoute();
      return;
    }
    this.levelRun = startLevelRun(this.levelDef);
    this.banked = 0;
    this.game.newMatch();
    this.resetScreen();
    this.sessionStarted = false;
    void this.loadNext();
  }

  /**
   * La equis de la barra (y «Salir» de la pausa). Desde un panel, al inicio de la app. A mitad de partida vuelve al mapa del
   * Chess Runner: salir no es perder, así que no sale «¡Fin de la partida!». Si hay galletas en juego, antes pregunta, porque se pierden.
   */
  async exit(): Promise<void> {
    if (this.status === 'start' || this.status === 'gameover' || this.status === 'error') {
      this.goToHome();
      return;
    }
    if (this.stake > 0) {
      // Dos toques rápidos en la equis no abren dos preguntas
      if (this.askingQuit) return;
      this.askingQuit = true;
      const leave = await this.confirmQuit(this.stake).finally(() => (this.askingQuit = false));
      // Si mientras se decidía la partida terminó sola, se queda en su pantalla de fin
      // (el estado pudo cambiar mientras la alerta estaba abierta: se lee de nuevo sin el estrechamiento de arriba)
      if (!leave || (this.status as string) === 'gameover') return;
    }
    this.quitToMap();
  }

  /** Si ya está abierta la pregunta de salir. */
  private askingQuit = false;

  /** «¿Salir de la partida?» con lo que se pierde. La carrera queda en pausa mientras se decide (si se podía pausar). */
  private async confirmQuit(count: number): Promise<boolean> {
    const wasPaused = this.paused;
    this.pauseRace();
    const alert = await this.alertController.create({
      header: this.transloco.translate('CHESS_RUNNER.quit.title'),
      message: this.transloco.translate('CHESS_RUNNER.quit.message', { count }),
      buttons: [
        { text: this.transloco.translate('CHESS_RUNNER.quit.stay'), role: 'cancel' },
        { text: this.transloco.translate('CHESS_RUNNER.quit.confirm'), role: 'destructive' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    const leave = role === 'destructive';
    if (!leave && !wasPaused) {
      this.resumeRace();
    }
    return leave;
  }

  /** Salir a propósito a mitad de partida: lo que estaba en juego se pierde y se vuelve al mapa, sin pantalla de derrota. */
  private quitToMap(): void {
    void this.analytics.logEvent('chess_runner_game_over', {
      reason: 'quit',
      level: this.level,
      solved: this.solvedCount,
      cookies: this.cookiesTotal,
    });
    this.loseStake();
    this.stopEverything();
    this.backToMap();
  }

  /** Solo en desarrollo: borra todo el progreso del Chess Runner y vuelve a entrar como alguien nuevo (prólogo y elegir personaje). */
  resetProgress(): void {
    if (!this.devTools || !window.confirm(this.transloco.translate('CHESS_RUNNER.devReset.confirm'))) {
      return;
    }
    this.stopEverything();
    this.game.resetAll();
    void this.ionViewWillEnter();
  }

  openLab(): void {
    void this.router.navigate(['/chess-runner/laboratorio']);
  }

  goToHome(): void {
    void this.router.navigate(['/home']);
  }

  private clearStoryTimer(): void {
    if (this.storyTimeout) {
      clearTimeout(this.storyTimeout);
      this.storyTimeout = null;
    }
  }

  private clearTransition(): void {
    if (this.transitionTimeout) {
      clearTimeout(this.transitionTimeout);
      this.transitionTimeout = null;
    }
  }
}
