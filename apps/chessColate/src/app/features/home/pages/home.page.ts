import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import {
  IonContent,
  IonIcon,
  LoadingController,
  ModalController,
  IonModal,
  ViewWillEnter,
  ViewWillLeave,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowForward, statsChartOutline, eye, close, flash, flame, heart, trophy, repeatOutline, optionsOutline, globeOutline, chevronForwardOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { Store, select } from '@ngrx/store';
import { AuthState, getIsInitialized } from '@chesspark/state';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { Block, Plan, PlanTypes, Puzzle, Reto333Record, StreakRecord } from '@chesspark/models';

// Services
import { BlockService } from '@features/training/services/block.service';
import { PlanService } from '@features/training/services/plan.service';
import { PuzzlesProvider } from '@chesspark/puzzles-provider';
import { InfinityPuzzlePoolService } from '@features/training/services/infinity-puzzle-pool.service';
import { StreakStorageService } from '@features/records/services/streak-storage.service';
import { WoodpeckerStorageService } from '@features/woodpecker/services/woodpecker-storage.service';
import { homeSummary, WoodpeckerHomeSummary } from '@features/woodpecker/utils/woodpecker-home.util';
import { Reto333StorageService } from '@features/records/services/reto333-storage.service';
import { Reto333LauncherService } from '../services/reto333-launcher.service';

import { ProfileService } from '@core/account/profile.service';

import { AppService } from '@core/app/app.service';

// Components
import { NavbarComponent } from '@shared/components/navbar/navbar.component';
import { TrainingMenuComponent } from '../containers/training-menu/training-menu.component';
import { ChessRunnerBannerComponent } from '../components/chess-runner-banner/chess-runner-banner.component';
import { OnboardingModalComponent, ONBOARDING_PLAY_ROLE, ONBOARDING_SEEN_KEY } from '@shared/components/onboarding-modal/onboarding-modal.component';
import { BoardPuzzleComponent, BoardPuzzleSolutionComponent } from '@chesspark/board';
import { PlanChartComponent } from '../../training/components/plan-chart/plan-chart.component';
import { MoveFeedbackComponent } from '@shared/components/move-feedback/move-feedback.component';
import { LoginComponent } from '@shared/components/login/login.component';
import { lockClosedOutline, bulbOutline, play } from 'ionicons/icons';
import { Capacitor } from '@capacitor/core';
import { KingImagePipe } from '@shared/pipes/king-image.pipe';
import { BoardOptionsButtonComponent } from '@shared/components/board-options/board-options-button.component';

// Iconos del feedback del entrenamiento continuo («Ver la solución») y del modal de estadísticas del invitado
addIcons({ lockClosedOutline, bulbOutline, play });

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    BoardOptionsButtonComponent,
    KingImagePipe,
    IonContent,
    IonModal,
    IonIcon,
    CommonModule,
    RouterLink,
    TranslocoPipe,
    NavbarComponent,
    TrainingMenuComponent,
    ChessRunnerBannerComponent,
    BoardPuzzleComponent,
    PlanChartComponent,
    MoveFeedbackComponent,
  ],
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
})
export class HomePage implements OnInit, ViewWillEnter, ViewWillLeave {
  readonly isNativePlatform = Capacitor.isNativePlatform();

  infinitePuzzle: Puzzle | null = null;
  isInfinitePuzzleSolved = false;
  infinitePuzzleProblemState: 'none' | 'good' | 'bad' | 'timeOut' = 'none';
  isLoadingPuzzle = true;
  private puzzleLoadStarted = false;
  /** Pausa para leer «¡Excelente!» antes de pasar al siguiente ejercicio. */
  private readonly NEXT_AFTER_GOOD_MS = 1600;
  private nextPuzzleTimer?: ReturnType<typeof setTimeout>;

  get playerColor(): 'white' | 'black' {
    if (!this.infinitePuzzle) return 'white';
    return this.infinitePuzzle.fen.split(' ')[1] === 'w' ? 'black' : 'white';
  }

  isStatsModalOpen = false;
  infinityPlanProps = { planType: 'infinity' as PlanTypes } as Plan;

  /** Con cuenta hay ELO por tema que dibujar; el invitado ve en el modal qué gana al iniciar sesión. */
  get hasAccount(): boolean {
    return !!this.profileService.getProfile?.uid;
  }

  /** «Iniciar sesión» desde el modal de estadísticas: lo cierra y abre el login. */
  async openLoginFromStats() {
    this.isStatsModalOpen = false;
    const modal = await this.modalController.create({
      component: LoginComponent,
      cssClass: 'login-modal',
      componentProps: { segmentEmailPassword: 'login' },
    });
    await modal.present();
  }

  get infinityElo(): number | string {
    const profile = this.profileService.getProfile;
    // We cast to any to avoid strict type error since 'infinityTotal' might not be explicitly typed yet
    const elos = profile?.elos as any;
    if (elos && typeof elos['infinityTotal'] === 'number') {
      return elos['infinityTotal'];
    }
    return '1500?';
  }

  private router = inject(Router);
  private planService = inject(PlanService);
  private puzzlesProvider = inject(PuzzlesProvider);
  private loadingController = inject(LoadingController);
  private profileService = inject(ProfileService);
  private appService = inject(AppService);
  private modalController = inject(ModalController);
  private store = inject(Store<AuthState>);
  private infinityPoolService = inject(InfinityPuzzlePoolService);
  private translocoService = inject(TranslocoService);
  private streakStorage = inject(StreakStorageService);
  private woodpeckerStorage = inject(WoodpeckerStorageService);
  private reto333Storage = inject(Reto333StorageService);
  private reto333Launcher = inject(Reto333LauncherService);

  isInitialized = false;
  private initSubscription?: Subscription;

  constructor(private blockService: BlockService) {
    addIcons({ arrowForward, statsChartOutline, eye, close, flash, flame, heart, trophy, repeatOutline, optionsOutline, globeOutline, chevronForwardOutline });
  }

  async showSolution() {
    if (!this.infinitePuzzle) return;

    const themesTranslated = this.infinitePuzzle.themes.map((theme) =>
      this.appService.getNameThemePuzzleByValue(theme)
    );

    const modal = await this.modalController.create({
      component: BoardPuzzleSolutionComponent,
      cssClass: 'puzzle-solution-modal',
      componentProps: {
        puzzle: this.infinitePuzzle,
        themesTranslated,
      },
    });
    await modal.present();
    await modal.onDidDismiss();

    // Al cerrar la solución la tarjeta no puede quedarse como estaba (con el
    // "¡Incorrecto!" y el mismo tablero): se pasa a otro ejercicio, con el elo
    // ya actualizado desde que se falló.
    if (this.infinitePuzzle) {
      await this.loadInfinitePuzzle();
    }
  }

  async ngOnInit() { }

  /** Muestra el onboarding con slides la primera vez que se entra al home. */
  private async maybeShowOnboarding() {
    let seen = false;
    try {
      seen = !!localStorage.getItem(ONBOARDING_SEEN_KEY);
    } catch {
      seen = true; // sin localStorage no insistimos
    }
    if (seen) return;

    const modal = await this.modalController.create({
      component: OnboardingModalComponent,
    });
    await modal.present();
    // «Jugar» del último paso: un ejercicio a su nivel ya, sin elegir nada (el entrenamiento continuo)
    const { role } = await modal.onDidDismiss();
    if (role === ONBOARDING_PLAY_ROLE) {
      await this.startInfinityPlan();
    }
  }

  /** Marca del Reto 333, para la tarjeta de acceso. */
  reto333Stats: Reto333Record | null = null;
  isLoadingReto333 = true;

  /** Récord del modo Racha, para la tarjeta de acceso. */
  streakRecord: StreakRecord | null = null;

  /** Por dónde va el Pájaro Carpintero (`null` sin set), para la tarjeta de acceso. */
  woodpeckerSummary: WoodpeckerHomeSummary | null = null;

  ionViewWillEnter() {
    this.isLoadingPuzzle = true;
    this.puzzleLoadStarted = false;
    // La copia del dispositivo se lee al instante, sin red
    this.loadRecords();

    // Re-suscribir en cada entrada: si ya isInitialized=true dispara inmediatamente
    this.initSubscription = this.store.pipe(select(getIsInitialized)).subscribe(initialized => {
      this.isInitialized = initialized;
      if (initialized) {
        // Con la sesión resuelta, los récords del perfil ya están fusionados
        // con los del dispositivo: se releen por si llegaron de la nube
        this.loadRecords();
      }
      if (initialized && !this.puzzleLoadStarted) {
        this.puzzleLoadStarted = true;
        this.loadInfinitePuzzle();
        this.maybeShowOnboarding();
      }
    });
  }

  /** Récords que se muestran en las tarjetas de Racha y Reto 333. */
  private loadRecords() {
    this.streakRecord = this.streakStorage.getRecord();
    this.woodpeckerSummary = homeSummary(this.woodpeckerStorage.getState());
    this.reto333Stats = this.reto333Storage.getRecord();
    // Con marca en el dispositivo se pinta ya. Sin ella puede que aún esté por
    // llegar del perfil, así que el esqueleto aguanta hasta que abra la sesión.
    this.isLoadingReto333 = !this.reto333Stats && !this.isInitialized;
  }

  ionViewWillLeave() {
    this.initSubscription?.unsubscribe();
    clearTimeout(this.nextPuzzleTimer);
    // Limpiar para asegurar destrucción del component BoardPuzzle
    this.infinitePuzzle = null;
    this.isInfinitePuzzleSolved = false;
    this.infinitePuzzleProblemState = 'none';
  }

  async loadInfinitePuzzle() {
    this.isLoadingPuzzle = true;
    this.isInfinitePuzzleSolved = false;
    this.infinitePuzzleProblemState = 'none';

    const userElo = this.infinityPoolService.getUserInfinityElo();
    let puzzle: Puzzle | null = null;

    // 1. Pool válido → peek (sin remover, el home solo muestra preview)
    const pool = await this.infinityPoolService.getPool();
    if (pool && this.infinityPoolService.isPoolValid(pool, userElo)) {
      puzzle = await this.infinityPoolService.peekOnePuzzle();
    }

    // 2. Sin pool → buscar en archivos CDN ya descargados
    if (!puzzle) {
      puzzle = await this.infinityPoolService.findPuzzleFromCachedFiles(userElo);
      this.infinityPoolService.buildPool(userElo).catch(console.error);
    }

    // 3. Sin caché → descargar desde CDN
    if (!puzzle) {
      const puzzles = await this.puzzlesProvider.getPuzzles({ elo: userElo });
      puzzle = puzzles?.[0] ?? null;
      this.infinityPoolService.buildPool(userElo).catch(console.error);
    }

    this.infinitePuzzle = puzzle;
    this.isLoadingPuzzle = false;
  }

  onInfinitePuzzleCompleted(state?: 'good' | 'bad' | 'timeOut') {
    // El tablero puede avisar dos veces (fallo y fin de tiempo): el elo se
    // mueve una sola vez por ejercicio.
    if (this.isInfinitePuzzleSolved) return;
    this.isInfinitePuzzleSolved = true;
    if (state) {
      this.infinitePuzzleProblemState = state;
    }
    if (this.infinitePuzzle) {
      const puzzle = this.infinitePuzzle;
      this.profileService.calculateEloPuzzlePlan(
        puzzle.rating,
        state === 'good' ? 1 : 0,
        'infinity',
        puzzle.themes,
        puzzle.openingFamily
      );
      this.infinityPoolService.removePuzzleFromPool(puzzle.uid).catch(console.error);
    }

    // Acierto: se deja ver «¡Excelente!» un momento y la tarjeta pasa sola a
    // otro ejercicio (en el fallo pasa al cerrar la solución).
    if (state === 'good') {
      clearTimeout(this.nextPuzzleTimer);
      this.nextPuzzleTimer = setTimeout(() => {
        if (this.infinitePuzzle) void this.loadInfinitePuzzle();
      }, this.NEXT_AFTER_GOOD_MS);
    }
  }

  async startInfinityPlan() {
    const loader = await this.loadingController.create({
      message: this.translocoService.translate('TRAINING.starting'),
    });
    await loader.present();

    try {
      const blocks: Block[] = await this.blockService.generateBlocksForPlan(
        'infinity'
      );

      // El primer puzzle se toma del pool; el training carga el resto de a 1 al ir
      // avanzando. Nunca un lote: getPuzzlesForBlock traería 50 puzzles de un solo
      // tema y la sesión entera quedaría encerrada en él.
      const firstPuzzle = await this.infinityPoolService.getNextPuzzle();
      blocks[0].puzzles = firstPuzzle ? [firstPuzzle] : [];

      await this.planService.newPlan(blocks, 'infinity');

      await loader.dismiss();
      this.router.navigate(['/puzzles/training']);
    } catch (error) {
      await loader.dismiss();
      console.error('Error al iniciar el plan infinito:', error);
    }
  }

  /** Modo Racha: pantalla propia, no pasa por el flujo de rutinas. */
  goToStreak() {
    this.router.navigate(['/streak']);
  }

  goToTopo() {
    this.router.navigate(['/topo']);
  }

  goToWoodpecker() {
    this.router.navigate(['/woodpecker']);
  }

  /** La fila «333»: arranca el reto (lo mismo que su opción del menú lateral). */
  startReto333Plan(): Promise<void> {
    return this.reto333Launcher.start();
  }
}
