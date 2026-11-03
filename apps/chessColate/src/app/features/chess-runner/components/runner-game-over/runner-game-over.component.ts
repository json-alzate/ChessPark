import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { refreshOutline } from 'ionicons/icons';

import { RunnerCampaign } from '../../campaign/runner-campaign.model';
import { RunnerLockerComponent, RunnerWardrobeItem } from '../runner-locker/runner-locker.component';
import { MapFace, RouteView } from '../../utils/runner-world.util';
import { RunnerWorldMapComponent } from '../runner-world-map/runner-world-map.component';

/** Por qué se acabó la partida y cómo quedó. */
export interface RunnerGameOver {
  /** Cómo se llegó aquí: perdiendo (`hits`, `strikes`) o saliendo a mitad (`quit`). Al entrar se ve la pantalla inicial. */
  reason: 'hits' | 'strikes' | 'quit';
  /** Capítulo (1 a 20) y ronda (1…) en que se quedó. */
  chapter: number;
  round: number;
  /** El ELO del perrito al terminar y lo que ganó (o perdió) en la partida. */
  rating: number;
  ratingGain: number;
  solved: number;
  cookies: number;
}

export type { RunnerWardrobeItem };

/**
 * El final de una partida: cómo va la campaña (capítulo, ELO, ejercicios resueltos y galletas de la
 * partida), el botón para jugar otra vez, dónde va el perrito en el mapa, los poderes con lo que hace cada uno y el armario de
 * pelajes. Ya no hay distancia ni récord: lo que cuenta es el entrenamiento. Solo enseña: lo que se compra o se pone lo decide
 * la pantalla (`buy`, `wear`).
 */
@Component({
  selector: 'app-runner-game-over',
  standalone: true,
  imports: [IonIcon, TranslocoPipe, RunnerWorldMapComponent, RunnerLockerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  template: `
<div class="mx-auto flex w-full max-w-md flex-col items-center gap-3 px-4 py-4 text-center" data-testid="game-over">
  <h2 class="text-xl font-extrabold leading-tight" data-testid="game-over-title">{{ 'CHESS_RUNNER.gameOver.title' | transloco }}</h2>
  <p class="-mt-2 text-xs text-base-content/70" data-testid="game-over-reason">{{ 'CHESS_RUNNER.gameOver.' + over.reason | transloco }}</p>

  <dl class="grid w-full grid-cols-4 gap-1.5 text-center">
    <div class="rounded-xl bg-base-200 px-1 py-2">
      <dt class="truncate text-[10px] font-bold uppercase tracking-wide text-base-content/60">{{ 'CHESS_RUNNER.gameOver.level' | transloco }}</dt>
      <dd class="text-lg font-extrabold leading-tight">
        <span data-testid="game-over-level">{{ over.chapter }}</span><span class="text-sm font-bold text-base-content/60">/{{ chapterCount }}</span>
        @if (over.round > 1) {
        <span class="ml-1 badge badge-warning badge-sm font-bold" data-testid="game-over-round">{{ 'CHESS_RUNNER.round' | transloco: { count: over.round } }}</span>
        }
      </dd>
    </div>
    <div class="rounded-xl bg-base-200 px-1 py-2">
      <dt class="truncate text-[10px] font-bold uppercase tracking-wide text-base-content/60">{{ 'CHESS_RUNNER.rating' | transloco }}</dt>
      <dd class="text-lg font-extrabold leading-tight">
        <span data-testid="game-over-rating">{{ over.rating }}</span>
        @if (over.ratingGain !== 0) {
        <span class="text-sm font-bold" [class.text-success]="over.ratingGain > 0" [class.text-error]="over.ratingGain < 0" data-testid="game-over-rating-gain">{{ over.ratingGain > 0 ? '+' : '' }}{{ over.ratingGain }}</span>
        }
      </dd>
    </div>
    <div class="rounded-xl bg-base-200 px-1 py-2">
      <dt class="truncate text-[10px] font-bold uppercase tracking-wide text-base-content/60">{{ 'CHESS_RUNNER.gameOver.solved' | transloco }}</dt>
      <dd class="text-lg font-extrabold leading-tight" data-testid="game-over-solved">{{ over.solved }}</dd>
    </div>
    <div class="rounded-xl bg-base-200 px-1 py-2">
      <dt class="truncate text-[10px] font-bold uppercase tracking-wide text-base-content/60">{{ 'CHESS_RUNNER.gameOver.cookies' | transloco }}</dt>
      <dd class="text-lg font-extrabold leading-tight" data-testid="game-over-cookies">{{ over.cookies }}</dd>
    </div>
  </dl>

  <div class="flex w-full flex-col gap-2">
    <button class="btn btn-primary font-bold" (click)="again.emit()" data-testid="play-again">
      <ion-icon name="refresh-outline"></ion-icon>
      <span>{{ 'CHESS_RUNNER.gameOver.again' | transloco }}</span>
    </button>
    <button class="btn btn-ghost" (click)="exit.emit()" data-testid="game-over-exit">{{ 'CHESS_RUNNER.error.back' | transloco }}</button>
  </div>

  <!-- El mapa hasta el Rey de las Sombras: la zona en que está el perrito (o, sin mapa, el camino de guardianes) -->
  <app-runner-world-map class="-mx-4 !w-[calc(100%+2rem)]" [route]="route" [faces]="faces" [gateOpen]="gateOpen" [chapter]="campaign.chapter" [chapterCount]="chapterCount" [stars]="campaign.stars"
    [powers]="campaign.powers" [urls]="urls" [names]="names" [mastery]="campaign.mastery"></app-runner-world-map>
  <!-- Los poderes y el armario de pelajes -->
  <app-runner-locker [powers]="campaign.powers" [wardrobe]="wardrobe" [previews]="previews" [wallet]="wallet"
    (buy)="buy.emit($event)" (wear)="wear.emit($event)"></app-runner-locker>
  <!-- Dónde se sigue al volver a jugar: el patrón en que se quedó (o el repaso pendiente) -->
  <span class="badge badge-primary badge-lg font-bold" data-testid="game-over-next">{{ nextPattern }}</span>

</div>
  `,
})
export class RunnerGameOverComponent {
  constructor() {
    addIcons({ refreshOutline });
  }

  @Input({ required: true }) over!: RunnerGameOver;
  @Input({ required: true }) campaign!: RunnerCampaign;
  /** La ruta del personaje que se juega, para el mapa. */
  @Input() route: RouteView | null = null;
  @Input() faces: readonly MapFace[] = [];
  @Input() gateOpen = false;
  /** Las piezas del set del usuario como imágenes, por clave (`bp`, `bk`…). */
  @Input() urls: ReadonlyMap<string, string> = new Map();
  /** Los nombres de los patrones, en el orden de los capítulos. */
  @Input() names: readonly string[] = [];
  @Input() chapterCount = 0;
  @Input() wardrobe: readonly RunnerWardrobeItem[] = [];
  /** Las imágenes del perrito con cada pelaje (hasta que cargan, ninguna). */
  @Input() previews: ReadonlyMap<string, string> = new Map();
  /** Las galletas guardadas. */
  @Input() wallet = 0;
  /** El patrón en que se sigue al volver a jugar. */
  @Input() nextPattern = '';

  @Output() again = new EventEmitter<void>();
  @Output() exit = new EventEmitter<void>();
  @Output() buy = new EventEmitter<string>();
  @Output() wear = new EventEmitter<string>();
}
