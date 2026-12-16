import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  inject,
  Input,
  OnChanges,
  OnInit,
  Output,
  ViewChild,
} from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { CookiesPipe } from '../../pipes/cookies.pipe';
import { addIcons } from 'ionicons';
import { bookOutline, flaskOutline, flagOutline, play, refreshOutline, skullOutline, star, storefront, trashOutline, volumeHighOutline, volumeMuteOutline } from 'ionicons/icons';

import { CampaignStep, RunnerCampaign } from '../../campaign/runner-campaign.model';
import { StartReview } from '../../campaign/runner-start.util';
import { MapFace, RouteView } from '../../utils/runner-world.util';
import { PackAssetsService } from '../../services/pack-assets.service';
import { PackBarMember, RunnerPackBarComponent } from '../runner-pack-bar/runner-pack-bar.component';
import { RunnerLeaderComponent } from '../runner-leader/runner-leader.component';
import { RunnerWorldMapComponent } from '../runner-world-map/runner-world-map.component';

/**
 * Los límites del alto del mapa (px) y, antes de poder medir, lo que se calcula que ocupa lo demás. El mapa se queda con todo el alto
 * que sobra en la pantalla (se mide de verdad: la barra de la app, la manada, el tema que sigue, «Jugar» y el repaso).
 */
const START_MAP = { chrome: 330, min: 280, max: 1200, bottom: 12 } as const;

/** Un tema táctico para repasar (siempre con lección que enseñar al tocarlo), ya con su nombre. */
export interface RunnerStartReview extends StartReview {
  name: string;
}

/**
 * La pantalla inicial del Chess Runner (para quien ya jugó; la primera vez se va directo al prólogo). Arriba va la barra de la app (con
 * el menú, como en las demás pantallas: la pone la página) y, sin hacer scroll: la manada, **el mapa** (la zona del personaje, tan grande
 * como deja la pantalla, con flechas para ver las demás; sus niveles se tocan para volver a jugarlos, sin rótulo que lo explique), el
 * siguiente tema táctico presentado por el monstruo líder con el ELO del juego, **un solo botón para jugar** con el de la tienda al lado y,
 * en una fila, uno o dos temas que conviene repasar (tocarlos abre su lección). Solo enseña: jugar, repasar y abrir la tienda lo decide la
 * página.
 */
@Component({
  selector: 'app-runner-start',
  standalone: true,
  imports: [CookiesPipe, IonIcon, TranslocoPipe, RunnerWorldMapComponent, RunnerLeaderComponent, RunnerPackBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  styles: `
    .cookie-icon {
      display: inline-block;
      width: 14px;
      height: 10.5px;
      background: url('/assets/images/cookie-logo.png') center / contain no-repeat;
      image-rendering: pixelated;
    }
  `,
  template: `
<div #root class="mx-auto flex w-full max-w-md flex-col gap-3 px-4 pb-3 pt-3" data-testid="start">
  <!-- Dónde va: la zona del mapa del perrito, en una ventana compacta -->
  <app-runner-pack-bar [members]="members" [active]="activeId" [gateOpen]="gateOpen" (selected)="member.emit($event)" (inspect)="shop.emit($event)"></app-runner-pack-bar>
  <div class="relative">
    <app-runner-world-map [compact]="true" [route]="route" [faces]="faces" [gateOpen]="gateOpen" [compactHeight]="mapHeight" [chapter]="campaign.chapter" [chapterCount]="chapterCount"
      [stars]="campaign.stars" [powers]="campaign.powers" [urls]="urls" [names]="names" [mastery]="campaign.mastery"
      [playable]="playable" (levelSelected)="level.emit($event)"></app-runner-world-map>
    <!-- Con quién se juega: su carita y su nombre, abajo a la izquierda del mapa (arriba ya van la zona y las flechas) -->
    @if (activeMember; as current) {
    <span class="pointer-events-none absolute bottom-2 left-2 z-10 flex items-center gap-1.5 rounded-lg bg-base-100/85 py-1 pl-1.5 pr-2 text-xs font-extrabold"
      role="status" [attr.aria-label]="'CHESS_RUNNER.pack.playingAs' | transloco: { name: current.name }" data-testid="start-playing-as">
      <img [src]="faceUrl(current.id)" alt="" width="16" height="16" class="[image-rendering:pixelated]" />
      <span aria-hidden="true">{{ current.name }}</span>
    </span>
    }
  </div>

  <!-- Lo que sigue: el monstruo líder presenta el siguiente tema táctico -->
  <section class="flex items-center gap-3 rounded-2xl border border-base-content/10 bg-base-100 p-3" data-testid="start-next">
    @for (id of [activeId]; track id) {
    <app-runner-leader [characterId]="id + '_monstruo'" [fallback]="leaderFallback"></app-runner-leader>
    }
    <div class="min-w-0 flex-1">
      <p class="truncate text-xs font-bold uppercase tracking-wide text-base-content/70" data-testid="start-next-label">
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
    <!-- El ELO del juego (la barra de arriba es la de la app) y, solo en desarrollo, los atajos al laboratorio, al primer nivel y a empezar de cero -->
    <div class="flex shrink-0 flex-col items-end gap-1">
      <span class="flex items-center gap-1">
        <!-- El cómic de la manada; el puntito sale cuando hay una página nueva por leer (de momento, apagado: vive en el laboratorio) -->
        @if (comicEnabled) {
        <button type="button" class="btn btn-square btn-ghost size-11 lg:size-9 relative" (click)="comic.emit()"
          [attr.aria-label]="(comicNew ? 'CHESS_RUNNER.comics.openNew' : 'CHESS_RUNNER.comics.open') | transloco" data-testid="comic-button">
          <ion-icon name="book-outline" class="h-4 w-4"></ion-icon>
          @if (comicNew) {
          <span class="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-base-100 bg-primary" data-testid="comic-new" aria-hidden="true"></span>
          }
        </button>
        }
        <!-- El volumen de la música y de los efectos (se recuerda): abre el panel de volumen -->
        <button type="button" class="btn btn-square btn-ghost size-11 lg:size-9" (click)="volume.emit()"
          [attr.aria-label]="'CHESS_RUNNER.volume.open' | transloco" data-testid="volume-button">
          <ion-icon [name]="music ? 'volume-high-outline' : 'volume-mute-outline'" class="h-4 w-4"></ion-icon>
        </button>
        <span class="badge badge-ghost gap-1 font-bold tabular-nums" data-testid="rating">
          {{ 'CHESS_RUNNER.rating' | transloco }}<span class="text-[var(--cc-elo)]" data-testid="rating-value">{{ rating }}</span>
        </span>
      </span>
      @if (devTools) {
      <span class="flex gap-0.5">
        <button type="button" class="btn btn-square btn-ghost btn-xs" (click)="lab.emit()" [attr.aria-label]="'CHESS_RUNNER.openLab' | transloco" data-testid="open-lab">
          <ion-icon name="flask-outline" class="h-4 w-4"></ion-icon>
        </button>
        <button type="button" class="btn btn-square btn-ghost btn-xs" (click)="level.emit('1:1')" [attr.aria-label]="'CHESS_RUNNER.openLevel' | transloco: { id: '1:1' }" data-testid="open-level">
          <ion-icon name="flag-outline" class="h-4 w-4"></ion-icon>
        </button>
        <button type="button" class="btn btn-square btn-ghost btn-xs text-error" (click)="resetAll.emit()" [attr.aria-label]="'CHESS_RUNNER.devReset.button' | transloco" data-testid="dev-reset">
          <ion-icon name="trash-outline" class="h-4 w-4"></ion-icon>
        </button>
      </span>
      }
    </div>
  </section>

  <!-- Un solo toque para jugar y, a su lado, la tienda (los monstruos que se liberan con galletas) -->
  <div class="flex items-stretch gap-2">
    <button type="button" class="btn btn-primary btn-lg min-w-0 flex-1 font-extrabold" (click)="play.emit()" data-testid="start-play">
      <ion-icon name="play" class="h-6 w-6"></ion-icon>
      <span>{{ (needsRunner ? 'CHESS_RUNNER.start.needRunner' : rescue ? 'CHESS_RUNNER.pack.rescuePlay' : 'CHESS_RUNNER.start.play') | transloco }}</span>
    </button>
    <!-- La tienda: misma altura que «Jugar», con sitio a lo ancho para el icono y las galletas; el puntito solo sale cuando las
         galletas ya alcanzan para liberar a alguien -->
    <button type="button" class="btn btn-outline btn-lg relative shrink-0 gap-2 px-4 font-extrabold" (click)="shop.emit(null)"
      [attr.aria-label]="(canBuy ? 'CHESS_RUNNER.shop.openAriaCanBuy' : 'CHESS_RUNNER.shop.openAria') | transloco: { count: wallet, forSale: forSale }" data-testid="start-shop">
      <ion-icon name="storefront" class="h-6 w-6" aria-hidden="true"></ion-icon>
      <span class="flex items-center gap-1 text-base tabular-nums" data-testid="start-wallet"><span class="cookie-icon" aria-hidden="true"></span>{{ wallet | cookies }}</span>
      @if (canBuy) {
      <span class="absolute -right-1 -top-1 flex h-3.5 w-3.5" data-testid="start-shop-can-buy" aria-hidden="true">
        <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60"></span>
        <span class="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-base-100 bg-primary"></span>
      </span>
      }
    </button>
  </div>


</div>
  `,
})
export class RunnerStartComponent implements OnInit, OnChanges, AfterViewInit {
  private readonly cdr = inject(ChangeDetectorRef);
  @ViewChild('root', { static: true }) root?: ElementRef<HTMLElement>;

  constructor() {
    addIcons({ bookOutline, flaskOutline, flagOutline, play, refreshOutline, skullOutline, star, storefront, trashOutline, volumeHighOutline, volumeMuteOutline });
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
  /** Las galletas que se tienen (se enseñan en el botón de la tienda). */
  @Input() wallet = 0;
  /** Ya alcanzan las galletas para liberar a alguien de la tienda (el puntito del botón). */
  @Input() canBuy = false;
  /** El ELO del juego (va aquí porque en la pantalla inicial la barra de arriba es la de la app). */
  @Input() rating = 0;
  /** Nadie puede seguir el camino (los que corren esperan en la puerta cerrada): el botón grande invita a liberar a otro en la tienda. */
  @Input() needsRunner = false;
  /** Atajos de desarrollo (laboratorio y primer nivel); en la versión publicada no salen. */
  @Input() devTools = false;
  /** La música de ambiente está encendida (el altavoz junto al ELO). */
  @Input() music = true;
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
  /** Borrar todo el progreso para probar como alguien nuevo (solo en desarrollo). */
  @Output() resetAll = new EventEmitter<void>();
  /** Abrir el laboratorio de la manada (solo en desarrollo). */
  @Output() lab = new EventEmitter<void>();
  /** Encender o apagar la música de ambiente. */
  @Output() volume = new EventEmitter<void>();
  /** Abre el cómic de la manada. */
  @Output() comic = new EventEmitter<void>();
  /** Hay una página nueva del cómic por leer. */
  @Input() comicNew = false;
  /** ¿Se enseña el botón del cómic? (hoy no: el cómic vive en el laboratorio). */
  @Input() comicEnabled = false;
  /** Ir a la tienda; con un personaje, para abrir directamente su hoja. */
  @Output() shop = new EventEmitter<string | null>();

  /** Cuántos monstruos se pueden liberar con galletas (el número del botón de la tienda). */
  get forSale(): number {
    return this.members.filter((m) => m.state === 'locked').length;
  }

  /**
   * Alto de la ventana del mapa: el protagonista de la pantalla. Ocupa todo lo que deja libre lo demás (la barra de la app, la de la
   * manada, el tema que sigue, «Jugar» y el repaso), medido en la pantalla, sin bajar de 280 px: en un móvil, «Jugar» queda siempre a la
   * vista y abajo no sobra hueco.
   */
  mapHeight: number = START_MAP.min;

  @HostListener('window:resize')
  fitMap(): void {
    const height = typeof window === 'undefined' ? 0 : window.innerHeight;
    const root = this.root?.nativeElement;
    const box = root?.getBoundingClientRect?.();
    // Lo que ocupa lo que no es el mapa: el alto del bloque menos el del mapa que tiene ahora
    const chrome = box && box.height > 0 ? box.top + (box.height - this.mapHeight) : START_MAP.chrome;
    const next = Math.round(Math.min(Math.max(height - chrome - START_MAP.bottom, START_MAP.min), START_MAP.max));
    if (next !== this.mapHeight) {
      this.mapHeight = next;
      this.cdr.markForCheck();
    }
  }

  ngOnInit(): void {
    this.fitMap();
  }

  ngAfterViewInit(): void {
    // Ya pintado (y otra vez cuando cargan las fuentes y la manada), se mide de verdad
    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(() => this.fitMap());
      setTimeout(() => this.fitMap(), 400);
    }
  }

  ngOnChanges(): void {
    // El repaso o los atajos pueden aparecer o desaparecer: vuelve a medir cuando se pinten
    if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(() => this.fitMap());
  }

  /** El personaje con el que se juega ahora (su nombre va sobre el mapa). */
  get activeMember(): PackBarMember | undefined {
    return this.members.find((member) => member.id === this.activeId);
  }

  faceUrl(id: string): string {
    return PackAssetsService.url(PackAssetsService.PACK_BASE, `pack-${id}-marker.png`);
  }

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
