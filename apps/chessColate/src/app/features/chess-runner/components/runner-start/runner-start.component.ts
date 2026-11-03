import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { checkmarkCircle, ellipseOutline, flame, play, refreshOutline, skullOutline, star } from 'ionicons/icons';

import { CampaignStep, RunnerCampaign } from '../../campaign/runner-campaign.model';
import { StartReview } from '../../campaign/runner-start.util';
import { MapFace, RouteView } from '../../utils/runner-world.util';
import { PackBarMember, RunnerPackBarComponent } from '../runner-pack-bar/runner-pack-bar.component';
import { RunnerLeaderComponent } from '../runner-leader/runner-leader.component';
import { RunnerLockerComponent, RunnerWardrobeItem } from '../runner-locker/runner-locker.component';
import { RunnerWorldMapComponent } from '../runner-world-map/runner-world-map.component';

/** Un tema táctico para repasar (siempre con lección que enseñar al tocarlo), ya con su nombre. */
export interface RunnerStartReview extends StartReview {
  name: string;
}

/**
 * La pantalla inicial del Chess Runner (para quien ya jugó; la primera vez se va directo al prólogo). Arriba, sin hacer scroll:
 * dónde va el perrito (la zona del mapa, compacta, con flechas para ver las demás y niveles que se tocan para volver a jugarlos), el siguiente tema táctico presentado por el monstruo líder, **un solo botón
 * para jugar**, uno o dos temas que conviene repasar (tocarlos abre su lección; no cambian lo que se juega) y la racha con la
 * meta de hoy. Debajo, los poderes y el armario. Solo enseña: jugar, repasar, comprar y ponerse un pelaje lo decide la página.
 */
@Component({
  selector: 'app-runner-start',
  standalone: true,
  imports: [IonIcon, TranslocoPipe, RunnerWorldMapComponent, RunnerLeaderComponent, RunnerLockerComponent, RunnerPackBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  template: `
<div class="mx-auto flex w-full max-w-md flex-col gap-3 px-4 pb-8 pt-3" data-testid="start">
  <!-- Dónde va: la zona del mapa del perrito, en una ventana compacta -->
  <app-runner-pack-bar [members]="members" [active]="activeId" [gateOpen]="gateOpen" (selected)="member.emit($event)"></app-runner-pack-bar>
  <app-runner-world-map [compact]="true" [route]="route" [faces]="faces" [gateOpen]="gateOpen" [compactHeight]="mapHeight" [chapter]="campaign.chapter" [chapterCount]="chapterCount"
    [stars]="campaign.stars" [powers]="campaign.powers" [urls]="urls" [names]="names" [mastery]="campaign.mastery"
    [playable]="playable" (levelSelected)="level.emit($event)"></app-runner-world-map>

  <!-- Lo que sigue: el monstruo líder presenta el siguiente tema táctico -->
  <section class="flex items-center gap-3 rounded-2xl border border-base-content/10 bg-base-100 p-3" data-testid="start-next">
    @for (id of [activeId]; track id) {
    <app-runner-leader [characterId]="id + '_monstruo'" [fallback]="leaderFallback"></app-runner-leader>
    }
    <div class="min-w-0 flex-1">
      <p class="text-[11px] font-bold uppercase tracking-wide text-base-content/70" data-testid="start-next-label">
        @if (step.kind === 'review') {
        {{ 'CHESS_RUNNER.start.nextReview' | transloco }}
        } @else {
        {{ 'CHESS_RUNNER.start.next' | transloco }}
        }
      </p>
      <h2 class="text-lg font-extrabold leading-tight" data-testid="start-next-theme">{{ patternName }}</h2>
      <p class="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs font-semibold text-base-content/70">
        <span data-testid="start-chapter">{{ 'CHESS_RUNNER.start.point' | transloco: { n: routeIndex + 1, total: routeTotal } }}</span>
        @if (campaign.round > 0) {
        <span class="badge badge-warning badge-sm font-bold" data-testid="start-round">{{ 'CHESS_RUNNER.round' | transloco: { count: campaign.round + 1 } }}</span>
        }
        @if (boss) {
        <span class="flex items-center gap-1 font-extrabold" data-testid="start-boss"><ion-icon name="skull-outline" class="text-warning" aria-hidden="true"></ion-icon>{{ 'CHESS_RUNNER.start.boss' | transloco }}</span>
        } @else if (step.kind === 'block') {
        <span class="flex items-center gap-0.5" role="img" data-testid="start-block"
          [attr.aria-label]="'CHESS_RUNNER.start.blockLabel' | transloco: { done: step.index, total: step.total }">
          @for (slot of slots; track slot) {
          <span class="inline-block h-1.5 w-1.5 rounded-full bg-base-content/25" [class.!bg-primary]="slot < step.index"></span>
          }
        </span>
        }
      </p>
    </div>
  </section>

  <!-- Un solo toque para jugar -->
  <button type="button" class="btn btn-primary btn-lg w-full font-extrabold" (click)="play.emit()" data-testid="start-play">
    <ion-icon name="play" class="h-6 w-6"></ion-icon>
    <span>{{ (rescue ? 'CHESS_RUNNER.pack.rescuePlay' : 'CHESS_RUNNER.start.play') | transloco }}</span>
  </button>

  <!-- Temas que conviene repasar: tocar uno abre su lección (lo que se juega lo sigue decidiendo la campaña) -->
  @if (reviews.length > 0) {
  <section class="flex flex-col gap-1.5" data-testid="start-reviews">
    <h3 class="text-xs font-bold uppercase tracking-wide text-base-content/60">{{ 'CHESS_RUNNER.start.reviewTitle' | transloco }}</h3>
    <div class="grid grid-cols-2 gap-2">
      @for (r of reviews; track r.theme) {
      <!-- el color va en el icono y el fondo teñido; el texto, en base-content (en los temas claros el warning/success no se lee) -->
      <button type="button" class="btn btn-soft h-auto min-h-11 min-w-0 flex-nowrap justify-start gap-2 rounded-xl px-3 py-1.5 text-left !text-base-content"
        [class.btn-warning]="r.kind === 'weak'" [class.btn-success]="r.kind === 'mastered'"
        [attr.data-kind]="r.kind" [attr.data-theme]="r.theme" [attr.title]="r.name" data-testid="start-review" (click)="review.emit(r.theme)"
        [attr.aria-label]="'CHESS_RUNNER.start.reviewAria' | transloco: { theme: r.name, why: (whyKey(r) | transloco) }">
        <ion-icon [name]="r.kind === 'weak' ? 'refresh-outline' : 'star'" class="h-4 w-4 shrink-0" [class.text-warning]="r.kind === 'weak'"
          [class.text-success]="r.kind === 'mastered'" aria-hidden="true"></ion-icon>
        <span class="flex min-w-0 flex-col leading-tight">
          <span class="line-clamp-2 break-words text-sm font-extrabold" data-testid="start-review-name">{{ r.name }}</span>
          <span class="text-[11px] font-semibold text-base-content/70">{{ whyKey(r) | transloco }}</span>
        </span>
      </button>
      }
    </div>
  </section>
  }

  <!-- El hábito: los días seguidos y la meta de hoy (resolver uno) -->
  <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-base-content/70" data-testid="start-habit">
    <!-- Con un solo día no hay racha que contar: la meta de hoy ya lo dice -->
    @if (dayStreak >= 2) {
    <span class="flex items-center gap-1 font-extrabold text-base-content" data-testid="start-streak">
      <ion-icon name="flame" class="text-warning" aria-hidden="true"></ion-icon>
      {{ 'CHESS_RUNNER.start.streakMany' | transloco: { count: dayStreak } }}
    </span>
    }
    <span class="flex items-center gap-1" [attr.data-state]="goal" data-testid="start-goal">
      <ion-icon [name]="goal === 'done' ? 'checkmark-circle' : 'ellipse-outline'" [class.text-success]="goal === 'done'" aria-hidden="true"></ion-icon>
      @if (goal === 'done') {
      {{ 'CHESS_RUNNER.start.goalDone' | transloco }}
      } @else if (goal === 'keep') {
      {{ 'CHESS_RUNNER.start.goalKeep' | transloco }}
      } @else {
      {{ 'CHESS_RUNNER.start.goalStart' | transloco }}
      }
    </span>
  </p>

  <!-- Más abajo: los poderes y el armario (cada uno con su título) -->
  <app-runner-locker class="mt-4" [powers]="campaign.powers" [wardrobe]="wardrobe" [previews]="previews" [wallet]="wallet"
    (buy)="buy.emit($event)" (wear)="wear.emit($event)"></app-runner-locker>
</div>
  `,
})
export class RunnerStartComponent {
  constructor() {
    addIcons({ checkmarkCircle, ellipseOutline, flame, play, refreshOutline, skullOutline, star });
  }

  @Input({ required: true }) campaign!: RunnerCampaign;
  /** Lo que toca jugar (el siguiente bloque o el repaso pendiente) y el nombre de su tema táctico. */
  @Input({ required: true }) step!: CampaignStep;
  @Input() patternName = '';
  @Input() chapterCount = 0;
  /** La ruta del personaje que se juega, la manada y el puesto de su punto en el camino. */
  @Input() route: RouteView | null = null;
  @Input() faces: readonly MapFace[] = [];
  @Input() gateOpen = false;
  @Input() members: readonly PackBarMember[] = [];
  @Input() activeId = 'choco';
  @Input() routeIndex = 0;
  @Input() routeTotal = 0;
  /** Lo que le toca es abrir una jaula. */
  @Input() rescue = false;
  /** Para el respaldo del mapa (el camino de guardianes): las piezas del set y los nombres de los temas. */
  @Input() urls: ReadonlyMap<string, string> = new Map();
  @Input() names: readonly string[] = [];
  @Input() reviews: readonly RunnerStartReview[] = [];
  /** Días seguidos que siguen vivos y cómo va la meta de hoy. */
  @Input() dayStreak = 0;
  @Input() goal: 'done' | 'keep' | 'start' = 'start';
  @Input() wardrobe: readonly RunnerWardrobeItem[] = [];
  @Input() previews: ReadonlyMap<string, string> = new Map();
  @Input() wallet = 0;
  /** Lo que se ve en lugar del monstruo si no carga (el perrito con su pelaje). */
  @Input() leaderFallback: string | null = null;

  /** Los niveles (`zona:orden`) que se pueden jugar tocándolos en el mapa. */
  @Input() playable: readonly string[] = [];

  @Output() play = new EventEmitter<void>();
  /** Se tocó a un personaje de la manada para jugar con él. */
  @Output() member = new EventEmitter<string>();
  /** Se tocó un nivel del mapa para (volver a) jugarlo. */
  @Output() level = new EventEmitter<string>();
  @Output() review = new EventEmitter<string>();
  @Output() buy = new EventEmitter<string>();
  @Output() wear = new EventEmitter<string>();

  /** Alto de la ventana del mapa: deja el botón de jugar a la vista en un móvil de 852 px. */
  readonly mapHeight = 240;

  /** El siguiente ejercicio es el del guardián (el último del bloque). */
  get boss(): boolean {
    return this.step.kind === 'block' && this.step.index === this.step.total - 1;
  }

  /** La clave del porqué de una chip de repaso: se usa en el texto y en la etiqueta para el lector de pantalla. */
  whyKey(review: StartReview): string {
    return review.kind === 'weak' ? 'CHESS_RUNNER.start.weak' : 'CHESS_RUNNER.start.mastered';
  }

  get slots(): number[] {
    return Array.from({ length: this.step.total }, (_, i) => i);
  }
}
