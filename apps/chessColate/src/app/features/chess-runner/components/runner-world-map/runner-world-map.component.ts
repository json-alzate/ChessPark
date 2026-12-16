import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { chevronBack, chevronForward, lockClosed } from 'ionicons/icons';

import { PatternStat } from '../../campaign/runner-campaign.model';
import { RunnerPowerId } from '../../campaign/runner-curriculum';
import { MapNodeState, MapPoint, MapSprite, MapZone, PackMap } from '../../models/pack.model';
import { PackAssetsService } from '../../services/pack-assets.service';
import { frameAt, nodeSpriteName, pathDots } from '../../utils/pack-lab.util';
import { currentZoneId, faceSpots, isZoneReached, MapFace, RouteView, routeNodeStates, zoneNodeStates } from '../../utils/runner-world.util';
import { UNLOCK_ALL_LEVELS } from '../../config/runner.config';
import { PackSpriteComponent } from '../pack-sprite/pack-sprite.component';
import { RunnerMapComponent } from '../runner-map/runner-map.component';

/** Lo que se pinta de un punto: su sprite (o `null`, y entonces un círculo de respaldo), su estado y su cuadro. */
interface ShownNode {
  point: MapPoint;
  /** Identificador del nivel (`zona:orden`), el mismo que usarán los niveles cuando se conecten. */
  level: string;
  /** Se puede tocar un punto desbloqueado (el actual o ya hecho) que tiene nivel jugable; los cerrados y los que aún no tienen nivel, no. */
  active: boolean;
  state: MapNodeState;
  sprite: MapSprite | null;
  frame: number;
}

/** Cuánto como máximo se amplía el mapa (veces su tamaño lógico) y velocidad de los nodos que laten. */
const MAX_ZOOM = 3;
const PULSE_FPS = 2;
/** Cada cuánto avanza el reloj de las animaciones (ms): las tiras van a 8 fps como mucho. */
const TICK_MS = 125;
/** Cada cuánto, como mucho, se repinta el mapa unido por las animaciones (ms): ~24 por segundo (lo que van las más rápidas). */
const DRAW_TICK_MS = 42;
/** La niebla sobre las zonas a las que aún no se llega (y sus nubecitas). */
const FOG = 'rgba(22, 24, 36, 0.74)';
const FOG_CLEAR = 'rgba(22, 24, 36, 0)';
const MIST = 'rgba(214, 218, 236, 0.07)';
/** Medida de una carita y lo que se levanta sobre su punto (los mismos que `faceSpots`). */
const FACE_SIZE = 12;
const FACE_LIFT = 15;
/** Dónde se recuerda el punto en que se vio por última vez a cada personaje (para animar su avance al volver). */
const FACES_KEY = 'chessColate_runner_map_faces';
/** El avance: espera, lo que tarda cada tramo entre dos puntos y lo más que dura en total (ms). */
const MOVE_DELAY_MS = 600;
/** Cada tramo entre dos puntos se camina a este ritmo (ms por px lógico), entre un mínimo y un máximo; en cada punto de en medio se
 *  para un momento, y al llegar da un botecito. Si son muchos tramos, todo se acelera para no pasar de `MOVE_MAX_MS`. */
const MOVE_MS_PER_PX = 16;
const STRETCH_MIN_MS = 750;
const STRETCH_MAX_MS = 1500;
const STOP_PAUSE_MS = 320;
const LAND_MS = 360;
const MOVE_MAX_MS = 6000;
/** Cada cuántos px de camino da un pasito (un saltito pequeño). */
const STEP_PX = 14;

/** Un punto del mapa unido, ya con su posición en la escena de las siete zonas. */
interface StackNode extends ShownNode {
  x: number;
  y: number;
  /** El nombre de su sprite en `map.json` (para dibujarlo en el lienzo). */
  spriteName: string | null;
  /**
   * Un punto de rescate sin jaula (solo hay jaulas de verdad en el de NG): la partida lo pasa de largo, así que no se dibuja ni
   * se para en él; el camino sigue recto.
   */
  hidden: boolean;
}

/** El personaje que avanza por el camino: de qué punto a qué punto (en px de recorrido), los puntos de en medio, cuándo empezó y lo que dura. */
interface FaceMove {
  id: string;
  /** Las posiciones (en px a lo largo del camino) de los puntos que recorre, del de antes al nuevo. */
  stops: number[];
  /** Cuándo empieza y acaba (ms desde `start`) cada tramo `stops[i] → stops[i + 1]`. */
  legs: { from: number; to: number }[];
  start: number;
  dur: number;
}

/** El camino entero del mapa unido: sus puntos (cada pocos px), lo recorrido hasta cada uno y dónde cae cada punto del mapa. */
interface RouteLine {
  pts: { x: number; y: number }[];
  arc: number[];
  /** La posición (px de recorrido) de cada punto del mapa, en el orden de `stackNodes`. */
  nodeArc: number[];
}

/** El horario del avance: cuánto tarda cada tramo (según su largo) y las paradas en los puntos de en medio, sin pasar de `MOVE_MAX_MS`. */
function moveSchedule(stops: number[]): { stops: number[]; legs: { from: number; to: number }[]; dur: number } {
  const lengths = stops.slice(1).map((b, i) => Math.max(0, b - stops[i]));
  const walk = lengths.map((len) => Math.min(STRETCH_MAX_MS, Math.max(STRETCH_MIN_MS, len * MOVE_MS_PER_PX)));
  const pauses = Math.max(0, lengths.length - 1) * STOP_PAUSE_MS;
  const total = walk.reduce((a, b) => a + b, 0) + pauses + LAND_MS;
  const speed = total > MOVE_MAX_MS ? MOVE_MAX_MS / total : 1;
  const legs: { from: number; to: number }[] = [];
  let t = 0;
  walk.forEach((ms, i) => {
    if (i > 0) t += STOP_PAUSE_MS * speed;
    legs.push({ from: t, to: t + ms * speed });
    t += ms * speed;
  });
  return { stops, legs, dur: t + LAND_MS };
}

function readSeen(): Record<string, string> {
  try {
    return JSON.parse((typeof sessionStorage !== 'undefined' && sessionStorage.getItem(FACES_KEY)) || '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

/**
 * El mapa del Chess Runner: la zona en la que va el perrito, con su camino, sus puntos (hechos, el actual y los que faltan) y
 * las animaciones de ambiente de esa zona; arriba, un selector para mirar las otras seis (en la versión `compact`, solo una
 * ventana de la zona alrededor del punto actual). Lee `map.json` (`PackAssetsService`)
 * y reparte el avance de la campaña entre los puntos (`zoneNodeStates`). Si el mapa no está o no tiene zonas, enseña en su lugar
 * el camino de guardianes de siempre (`RunnerMapComponent`) para que la pantalla no quede vacía. No guarda nada.
 */
@Component({
  selector: 'app-runner-world-map',
  standalone: true,
  imports: [IonIcon, TranslocoPipe, PackSpriteComponent, RunnerMapComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  // Un borde de 1 px lógico: la carita del que se juega se distingue de las demás sin tapar nada
  styles: `
    .face-active {
      filter: drop-shadow(1px 0 0 #fff) drop-shadow(-1px 0 0 #fff) drop-shadow(0 1px 0 #fff) drop-shadow(0 -1px 0 #fff);
    }
  `,
  template: `
    @if (loading) {
    <div class="mx-auto w-full animate-pulse rounded-box bg-base-200" data-testid="world-loading" aria-hidden="true"
      [style.height.px]="compact ? compactHeight : 420"></div>
    } @else if (!map || !map.zones.length) {
    <app-runner-map class="w-full" [chapter]="chapter" [stars]="stars" [powers]="powers" [urls]="urls" [names]="names" [mastery]="mastery"></app-runner-map>
    } @else {
    <section class="flex w-full flex-col items-center gap-2" data-testid="world-map" [attr.data-compact]="compact">
      @if (!compact) {
      <div class="flex flex-wrap justify-center gap-1" role="group" [attr.aria-label]="'CHESS_RUNNER.world.chooseZone' | transloco">
        @for (z of map.zones; track z.id) {
        <button type="button" class="btn btn-xs cc-tap" data-testid="world-zone" [attr.data-reached]="reached(z.id)"
          [class.btn-primary]="z.id === zone?.id" [class.btn-ghost]="z.id !== zone?.id" [attr.aria-pressed]="z.id === zone?.id"
          (click)="zoneId = z.id">
          {{ z.id }}@if (!reached(z.id)) {<ion-icon name="lock-closed" aria-hidden="true"></ion-icon>}
        </button>
        }
      </div>
      }

      @if (compact) {
      <!-- El mapa continuo (las siete zonas unidas, de la panadería abajo a la guarida arriba) se dibuja en un solo lienzo del tamaño
           de la ventana, que se repinta cada fotograma según lo desplazado: al desplazar rápido nunca quedan huecos sin pintar. Encima,
           la capa que se desplaza con el dedo: transparente, con una zona que se toca sobre cada punto -->
      <div class="relative overflow-hidden rounded-box bg-base-300" data-testid="world-frame" [style.width.px]="map.logical.zoneW * scale"
        [style.height.px]="compactHeight">
        <canvas class="pointer-events-none absolute left-0 top-0 block" data-testid="world-canvas"
          [style.width.px]="map.logical.zoneW * scale" [style.height.px]="compactHeight"></canvas>
        @if (zoneInView; as v) {
        <span class="pointer-events-none absolute left-2 top-2 z-10 rounded-lg bg-base-100/85 px-2 py-1 text-xs font-extrabold" data-testid="world-zone-name">
          {{ v.name ? ('CHESS_RUNNER.world.zoneNames.' + v.id | transloco) : ('CHESS_RUNNER.world.zone' | transloco: { n: v.id }) }}
          <span class="font-semibold text-base-content/70"> · {{ 'CHESS_RUNNER.world.zoneOf' | transloco: { n: zoneIndexOf(v.id) + 1, total: map.zones.length } }}</span>
          @if (!reached(v.id)) {<ion-icon name="lock-closed" class="ml-1 align-[-2px]" aria-hidden="true"></ion-icon>}
        </span>
        }
        <div class="absolute inset-0 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-testid="world-scroll">
        <div class="relative" data-testid="world-stage" role="img"
          [attr.aria-label]="'CHESS_RUNNER.world.label' | transloco: { zone: zoneLabel, done: doneCount, total: totalCount }"
          [style.width.px]="map.logical.zoneW * scale" [style.height.px]="stackH * scale">
          @for (n of stackNodes; track n.level) {
          @if (!n.hidden) {
          <div class="absolute rounded-full" data-testid="world-node" [attr.data-kind]="n.point.kind" [attr.data-state]="n.state"
            [attr.data-level]="n.level" [class.cursor-pointer]="n.active" [attr.role]="n.active ? 'button' : null"
            [attr.tabindex]="n.active ? 0 : null" [attr.aria-label]="n.active ? ('CHESS_RUNNER.world.level' | transloco: { id: n.level }) : null"
            (click)="n.active && openLevel(n.level)" (keydown.enter)="n.active && openLevel(n.level)"
            [style.left.px]="(n.x - 12) * scale" [style.top.px]="(n.y - 12) * scale" [style.width.px]="24 * scale" [style.height.px]="24 * scale"></div>
          }
          @if (route && n.point.kind === 'rescue' && hasCage(n.level)) {
          <div class="pointer-events-none absolute" data-testid="world-cage" [attr.data-level]="n.level" [attr.data-closed]="isCaged(n.level)"
            [style.left.px]="n.x * scale" [style.top.px]="n.y * scale"></div>
          }
          }
          @for (z of map.zones; track z.id) {
          @if (z.gate) {
          <div class="pointer-events-none absolute" data-testid="world-gate" [attr.data-open]="gateOpen"
            [style.left.px]="z.gate.x * scale" [style.top.px]="(z.gate.y + zoneTop(z)) * scale"></div>
          }
          }
          @for (f of stackFaces; track f.id) {
          <div class="pointer-events-none absolute" data-testid="world-face" [attr.data-member]="f.id" [attr.data-point]="f.point"
            [attr.data-active]="f.active" [attr.data-moving]="f.moving" [style.left.px]="f.x * scale" [style.top.px]="f.y * scale"></div>
          }
        </div>
        </div>
      </div>
      } @else {
      @if (zone; as z) {
      @if (!compact) {
      <p class="text-sm font-bold" data-testid="world-zone-name">
        {{ z.name ? ('CHESS_RUNNER.world.zoneNames.' + z.id | transloco) : ('CHESS_RUNNER.world.zone' | transloco: { n: z.id }) }}
        @if (!reached(z.id)) {<span class="font-semibold text-base-content/60"> · {{ 'CHESS_RUNNER.world.locked' | transloco }}</span>}
      </p>
      }

      <div class="relative overflow-hidden rounded-box" data-testid="world-frame" [style.width.px]="map.logical.zoneW * scale"
        [style.height.px]="compact ? compactHeight : map.logical.zoneH * scale">
        @if (compact) {
        <!-- En la ventana compacta, el nombre de la zona va encima del mapa -->
        <span class="absolute left-2 top-2 z-10 rounded-lg bg-base-100/85 px-2 py-1 text-xs font-extrabold" data-testid="world-zone-name">
          {{ z.name ? ('CHESS_RUNNER.world.zoneNames.' + z.id | transloco) : ('CHESS_RUNNER.world.zone' | transloco: { n: z.id }) }}
          <span class="font-semibold text-base-content/70"> · {{ 'CHESS_RUNNER.world.zoneOf' | transloco: { n: zoneNumber, total: map.zones.length } }}</span>
          @if (!reached(z.id)) {<ion-icon name="lock-closed" class="ml-1 align-[-2px]" aria-hidden="true"></ion-icon>}
        </span>
        <!-- Para mirar las demás zonas (y volver a un nivel de una anterior) -->
        <div class="absolute right-2 top-2 z-10 flex gap-1" data-testid="world-zone-nav">
          <button type="button" class="btn btn-circle size-11 lg:size-9 bg-base-100/85" data-testid="world-zone-prev" [disabled]="zoneNumber <= 1"
            [attr.aria-label]="'CHESS_RUNNER.world.prevZone' | transloco" (click)="stepZone(-1)">
            <ion-icon name="chevron-back" aria-hidden="true"></ion-icon>
          </button>
          <button type="button" class="btn btn-circle size-11 lg:size-9 bg-base-100/85" data-testid="world-zone-next" [disabled]="zoneNumber >= map.zones.length"
            [attr.aria-label]="'CHESS_RUNNER.world.nextZone' | transloco" (click)="stepZone(1)">
            <ion-icon name="chevron-forward" aria-hidden="true"></ion-icon>
          </button>
        </div>
        }
        <!-- En la ventana compacta la zona se desplaza con el dedo (empieza centrada en el punto actual); si no, cabe entera -->
        <div class="absolute inset-0 overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-testid="world-scroll"
          [class.overflow-y-auto]="compact" [class.overflow-hidden]="!compact">
        <div [style.width.px]="map.logical.zoneW * scale" [style.height.px]="map.logical.zoneH * scale">
        <div class="relative origin-top-left" data-testid="world-stage" role="img"
          [attr.aria-label]="'CHESS_RUNNER.world.label' | transloco: { zone: z.name ? ('CHESS_RUNNER.world.zoneNames.' + z.id | transloco) : z.id, done: doneCount, total: totalCount }"
          [style.width.px]="map.logical.zoneW" [style.height.px]="map.logical.zoneH"
          [style.transform]="'scale(' + scale + ')'"
          [style.filter]="reached(z.id) ? null : 'grayscale(1) brightness(0.55)'">
          @if (sceneOf(z); as scene) {
          <app-pack-sprite class="absolute left-0 top-0" [src]="url(scene.file)" [frameW]="scene.frameW" [frameH]="scene.frameH"
            [frames]="scene.frames" [zoom]="1" />
          }
          @if (!reduceMotion) {
          @for (fx of z.ambient; track $index) {
          <app-pack-sprite class="absolute" [style.left.px]="fx.x" [style.top.px]="fx.y"
            [src]="url(fx.file)" [frameW]="fx.frameW" [frameH]="fx.frameH" [frames]="fx.frames"
            [frame]="frame(fx.fps, fx.frames)" [zoom]="1" />
          }
          }
          @if (pathDot; as dot) {
          @for (d of dots; track $index) {
          <app-pack-sprite class="absolute" [style.left.px]="(d.x - dot.frameW / 2)" [style.top.px]="(d.y - dot.frameH / 2)"
            [src]="url(dot.file)" [frameW]="dot.frameW" [frameH]="dot.frameH" [frames]="dot.frames"
            [frame]="d.segment < doneSegments ? 1 : 0" [zoom]="1" />
          }
          }
          @for (n of nodes; track $index) {
          @if (n.sprite; as s) {
          <app-pack-sprite class="absolute" data-testid="world-node" [attr.data-kind]="n.point.kind" [attr.data-state]="n.state"
            [attr.data-level]="n.level" [class.cursor-pointer]="n.active" [attr.role]="n.active ? 'button' : null"
            [attr.tabindex]="n.active ? 0 : null" [attr.aria-label]="n.active ? ('CHESS_RUNNER.world.level' | transloco: { id: n.level }) : null"
            (click)="n.active && openLevel(n.level)" (keydown.enter)="n.active && openLevel(n.level)"
            [style.left.px]="(n.point.x - s.frameW / 2)" [style.top.px]="(n.point.y - s.frameH / 2)"
            [src]="url(s.file)" [frameW]="s.frameW" [frameH]="s.frameH" [frames]="s.frames" [frame]="n.frame" [zoom]="1" />
          } @else {
          <div class="absolute flex items-center justify-center rounded-full border-2 border-base-content/60 bg-base-100/80 text-xs font-bold"
            data-testid="world-node" [attr.data-kind]="n.point.kind" [attr.data-state]="n.state"
            [attr.data-level]="n.level" [class.cursor-pointer]="n.active" [attr.role]="n.active ? 'button' : null"
            [attr.tabindex]="n.active ? 0 : null" [attr.aria-label]="n.active ? ('CHESS_RUNNER.world.level' | transloco: { id: n.level }) : null"
            (click)="n.active && openLevel(n.level)" (keydown.enter)="n.active && openLevel(n.level)"
            [style.left.px]="(n.point.x - 10)" [style.top.px]="(n.point.y - 10)"
            [style.width.px]="20" [style.height.px]="20">
            {{ n.point.order }}
          </div>
          }
          }
          @if (route && map.sprites['map-cage']; as c) {
          @for (n of nodes; track $index) {
          @if (n.point.kind === 'rescue' && hasCage(n.level)) {
          <app-pack-sprite class="pointer-events-none absolute" data-testid="world-cage" [attr.data-level]="n.level" [attr.data-closed]="isCaged(n.level)"
            [style.left.px]="(n.point.x - c.frameW / 2)" [style.top.px]="(n.point.y - c.frameH / 2)"
            [src]="url(c.file)" [frameW]="c.frameW" [frameH]="c.frameH" [frames]="c.frames" [frame]="isCaged(n.level) ? 0 : 1" [zoom]="1" />
          }
          }
          }
          @if (z.gate; as g) {
          @if (map.sprites[g.sprite]; as s) {
          <app-pack-sprite class="pointer-events-none absolute" data-testid="world-gate" [attr.data-open]="gateOpen" [style.left.px]="g.x" [style.top.px]="g.y"
            [src]="url(s.file)" [frameW]="s.frameW" [frameH]="s.frameH" [frames]="s.frames" [frame]="gateOpen ? g.openFrame : g.closedFrame" [zoom]="1" />
          }
          }
          @for (f of shownFaces; track f.id) {
          <img class="pointer-events-none absolute [image-rendering:pixelated]" alt="" width="12" height="12" data-testid="world-face"
            [attr.data-member]="f.id" [attr.data-point]="f.point" [attr.data-active]="f.active" [class.face-active]="f.active"
            [style.left.px]="f.x" [style.top.px]="f.y" [src]="faceUrl(f.id)" />
          }
        </div>
        </div>
        </div>
      </div>
      }
      }
    </section>
    }
  `,
})
export class RunnerWorldMapComponent implements OnChanges, OnInit, OnDestroy {
  private readonly assetsService = inject(PackAssetsService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly ngZone = inject(NgZone);
  private timer: ReturnType<typeof setInterval> | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private frameId: number | null = null;
  private destroyed = false;
  /** Ancho disponible (px CSS) para ampliar el mapa; 0 = aún sin medir. */
  private availableW = 0;
  /** Reloj de las animaciones (ms). */
  private clock = 0;

  /** La ruta del personaje que se juega: si la hay, manda sobre el avance por capítulos. */
  @Input() route: RouteView | null = null;
  /** Las caritas de la manada y si la puerta del castillo está abierta. */
  @Input() faces: readonly MapFace[] = [];
  @Input() gateOpen = false;
  /** Capítulo en que va la campaña, cuántos hay en total y las estrellas de los vencidos. */
  @Input() chapter = 0;
  @Input() chapterCount = 20;
  @Input() stars: readonly number[] = [];
  /** Para el respaldo (el camino de guardianes de siempre). */
  @Input() powers: readonly RunnerPowerId[] = [];
  @Input() urls: ReadonlyMap<string, string> = new Map();
  @Input() names: readonly string[] = [];
  @Input() mastery: Readonly<Record<string, PatternStat>> = {};
  /**
   * Versión compacta (la pantalla inicial): la zona del perrito, en una ventana de `compactHeight` px de alto centrada en
   * su punto, con el nombre de la zona encima y dos flechas para pasar a las demás zonas.
   */
  @Input() compact = false;
  @Input() compactHeight = 220;
  /** Los niveles (`zona:orden`) que ya se pueden jugar: solo esos puntos se tocan, y solo si no están cerrados. */
  @Input() playable: readonly string[] = [];

  /** Se tocó un punto con nivel jugable (`zona:orden`). */
  @Output() levelSelected = new EventEmitter<string>();

  loading = true;
  map: PackMap | null = null;
  zoneId: string | null = null;
  /** Sin animaciones si el sistema pide menos movimiento. */
  reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  private states: Record<string, MapNodeState[]> = {};

  constructor() {
    addIcons({ chevronBack, chevronForward, lockClosed });
  }

  ngOnInit(): void {
    void this.load();
    this.measure();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.scheduleMeasure());
      this.resizeObserver.observe(this.host.nativeElement);
    }
    if (!this.reduceMotion) {
      // Fuera de Angular: el reloj solo repinta este componente, no toda la aplicación
      this.timer = this.ngZone.runOutsideAngular(() =>
        setInterval(() => {
          // En el mapa unido el lienzo lleva su propio reloj (el real, `draw`); este solo mueve el mapa de una zona
          if (this.compact) return;
          this.clock += TICK_MS;
          if (this.map?.zones.length) this.cdr.detectChanges();
        }, TICK_MS),
      );
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['route'] || changes['chapter'] || changes['chapterCount'] || changes['stars']) {
      this.refresh(true);
      // Al cambiar de personaje (ya con el mapa en pantalla) la ventana viaja suave hasta él en vez de saltar
      const switching = !!this.map && !!changes['route'] && !changes['route'].firstChange;
      this.focusWindow(switching);
    }
    if (changes['gateOpen'] && this.map) {
      this.staticDirty = true;
    }
    if (changes['playable'] && this.map) {
      this.buildStackNodes();
      this.staticDirty = true;
    }
    if (changes['compactHeight'] && !changes['compactHeight'].firstChange && !this.moving) {
      this.focusWindow();
    }
    if (changes['faces'] && this.map) {
      this.maybeAnimate();
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.resizeObserver?.disconnect();
    if (this.moveFrame !== null && typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this.moveFrame);
    if (this.renderRequest !== null && typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this.renderRequest);
    if (this.glideRequest !== null && typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this.glideRequest);
    if (this.frameId !== null && typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this.frameId);
    this.frameId = null;
  }

  private async load(): Promise<void> {
    try {
      this.map = (await this.assetsService.load()).map;
    } catch {
      this.map = null;
    }
    if (this.destroyed) return;
    this.loading = false;
    this.refresh(true);
    this.cdr.markForCheck();
    this.focusWindow();
    this.startRenderer();
    this.maybeAnimate();
  }

  /** Lleva la ventana compacta al punto actual de la zona que se ve (cuando ya está pintada). */
  private focusWindow(smooth = false): void {
    if (!this.compact || typeof requestAnimationFrame === 'undefined') return;
    this.ngZone.runOutsideAngular(() =>
      requestAnimationFrame(() => {
        const scroller = this.host.nativeElement.querySelector<HTMLElement>('[data-testid=world-scroll]');
        if (!scroller) return;
        const target = this.moving ? this.routeAt(this.moving.stops[0]) : this.focusPoint;
        const to = target ? Math.round(target.y * this.scale - this.compactHeight / 2) : Math.round(this.offsetY * this.scale);
        if (smooth && !this.reduceMotion) {
          this.glideTo(scroller, to);
        } else {
          scroller.scrollTop = to;
          this.updateZoneInView(scroller);
        }
      }),
    );
  }

  private glideRequest: number | null = null;

  /**
   * Lleva la ventana a `to` (px de desplazamiento) con suavidad: rápido al principio y frenando al llegar, más largo cuanto más lejos
   * (entre 0,45 y 1,2 s). Tocar el mapa mientras tanto no pelea con ella: el siguiente desplazamiento la sustituye.
   */
  private glideTo(scroller: HTMLElement, to: number): void {
    if (this.glideRequest !== null) cancelAnimationFrame(this.glideRequest);
    const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    const end = Math.min(max, Math.max(0, to));
    const from = scroller.scrollTop;
    const distance = end - from;
    if (Math.abs(distance) < 2) return;
    const dur = Math.min(1200, Math.max(450, Math.abs(distance) * 0.6));
    const start = performance.now();
    const step = (now: number) => {
      if (this.destroyed) return;
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      scroller.scrollTop = Math.round(from + distance * eased);
      this.updateZoneInView(scroller);
      this.glideRequest = t < 1 ? requestAnimationFrame(step) : null;
    };
    this.glideRequest = requestAnimationFrame(step);
  }

  /** El punto de rescate tiene jaula (la de Luna o la de NG); los demás se pasan de largo sin dibujarla. */
  hasCage(level: string): boolean {
    return this.route?.cageSpots?.includes(level) ?? true;
  }

  /** En esa jaula aún hay alguien: se dibuja cerrada. */
  isCaged(level: string): boolean {
    return this.route?.cages?.includes(level) ?? false;
  }

  /** Recalcula los estados de los puntos y, si hace falta, vuelve a la zona del perrito. */
  private refresh(resetZone: boolean): void {
    if (!this.map) return;
    this.states = this.route ? routeNodeStates(this.map.zones, this.route) : zoneNodeStates(this.map.zones, this.chapter, this.chapterCount, this.stars);
    if (resetZone || !this.map.zones.some((z) => z.id === this.zoneId)) this.zoneId = currentZoneId(this.map.zones, this.states);
    this.buildStackNodes();
    this.buildStackDots();
    this.dirty = true;
    this.staticDirty = true;
  }

  /** Aplaza la medida un fotograma para no repintar dentro del callback del `ResizeObserver`. */
  private scheduleMeasure(): void {
    if (typeof requestAnimationFrame === 'undefined') return this.measure();
    if (this.frameId !== null) return;
    this.frameId = this.ngZone.runOutsideAngular(() =>
      requestAnimationFrame(() => {
        this.frameId = null;
        this.measure();
      }),
    );
  }

  private measure(): void {
    const width = Math.max(0, Math.floor(this.host.nativeElement.getBoundingClientRect?.().width || 0));
    if (width === this.availableW) return;
    this.availableW = width;
    this.cdr.markForCheck();
    this.focusWindow();
  }

  /** Cuánto se amplía el mapa: lo que quepa a lo ancho (no tiene por qué ser un entero), entre 1 y `MAX_ZOOM`. */
  get scale(): number {
    const logicalW = this.map?.logical.zoneW ?? 0;
    if (!(this.availableW > 0) || !(logicalW > 0)) return 1;
    return Math.min(MAX_ZOOM, Math.max(1, this.availableW / logicalW));
  }

  /**
   * En la versión compacta, cuánto se desplaza la ventana (px lógicos) para que el punto en que va el perrito (o, si no hay, el
   * último hecho) quede en medio, sin salirse de la escena. Es donde empieza; después se puede desplazar con el dedo. Fuera de ella, 0.
   */
  get offsetY(): number {
    const zone = this.zone;
    if (!this.compact || !zone || !this.map) return 0;
    const windowH = this.compactHeight / this.scale;
    const maxOffset = Math.max(0, this.map.logical.zoneH - windowH);
    const states = this.states[zone.id] ?? [];
    const here = states.indexOf('current');
    const lastDone = states.reduce((last, state, i) => (state.startsWith('done') ? i : last), -1);
    const point = zone.points[here >= 0 ? here : lastDone >= 0 ? lastDone : 0];
    if (!point) return 0;
    return Math.round(Math.min(maxOffset, Math.max(0, point.y - windowH / 2)));
  }

  /** El número (desde 1) de la zona que se ve, de todas las del mapa. */
  get zoneNumber(): number {
    return (this.map?.zones.findIndex((z) => z.id === this.zoneId) ?? -1) + 1;
  }

  get zone(): MapZone | null {
    return this.map?.zones.find((z) => z.id === this.zoneId) ?? null;
  }

  reached(id: string): boolean {
    return isZoneReached(this.states, id);
  }

  url(file: string): string {
    return PackAssetsService.url(PackAssetsService.MAP_BASE, file);
  }

  frame(fps: number, frames: number): number {
    return frameAt(this.clock, fps, frames);
  }

  sceneOf(zone: MapZone): MapSprite | null {
    return (zone.scene && this.map?.sprites[zone.scene]) || null;
  }

  get nodes(): ShownNode[] {
    const zone = this.zone;
    if (!zone || !this.map) return [];
    const sprites = this.map.sprites;
    return zone.points.map((point, i) => {
      const state = this.states[zone.id]?.[i] ?? 'locked';
      const name = nodeSpriteName(point.kind, state, sprites);
      const sprite = name ? sprites[name] : null;
      const pulses = state === 'open' || state === 'current';
      return { point, level: `${zone.id}:${point.order}`, active: (UNLOCK_ALL_LEVELS || state !== 'locked') && this.playable.includes(`${zone.id}:${point.order}`), state, sprite, frame: sprite && pulses && !this.reduceMotion ? this.frame(PULSE_FPS, sprite.frames) : 0 };
    });
  }

  get shownFaces(): (MapFace & { x: number; y: number })[] {
    const zone = this.zone;
    return zone ? faceSpots(zone.id, zone.points, zone.gate, this.faces) : [];
  }

  faceUrl(id: string): string {
    return PackAssetsService.url(PackAssetsService.PACK_BASE, `pack-${id}-marker.png`);
  }

  /** Se tocó un punto jugable: la pantalla decide qué hace (empezar el nivel). */
  openLevel(level: string): void {
    this.levelSelected.emit(level);
  }

  /** Hay en la zona que se ve algún punto que se pueda jugar (para enseñar la pista de «toca un nivel»). */
  get hasPlayable(): boolean {
    return this.nodes.some((node) => node.active);
  }

  /** Pasa a la zona anterior (-1) o siguiente (1), sin salirse de las que hay. */
  stepZone(delta: number): void {
    const zones = this.map?.zones ?? [];
    const next = zones[this.zoneNumber - 1 + delta];
    if (next) {
      this.zoneId = next.id;
      this.cdr.markForCheck();
      this.cdr.detectChanges();
      this.focusWindow();
    }
  }

  get pathDot(): MapSprite | null {
    return this.map?.sprites['map-path-dot'] ?? null;
  }

  get dots() {
    return this.zone ? pathDots(this.zone.points) : [];
  }

  /** Cuántos tramos del camino ya están recorridos (los que acaban en un punto hecho o en el actual). */
  get doneSegments(): number {
    const states = this.zone ? (this.states[this.zone.id] ?? []) : [];
    const here = states.findIndex((s) => s === 'current');
    return here >= 0 ? here : states.every((s) => s !== 'locked') ? states.length : 0;
  }

  /** Puntos hechos y puntos totales de la zona que se ve (para el texto accesible). */
  get doneCount(): number {
    return (this.zone ? (this.states[this.zone.id] ?? []) : []).filter((s) => s.startsWith('done')).length;
  }

  get totalCount(): number {
    return this.zone?.points.length ?? 0;
  }

  // ------------------------------------------------------------------ el mapa unido (la versión compacta)

  /** La zona que se está mirando en el mapa unido (la del centro de la ventana), para el rótulo. */
  zoneInView: MapZone | null = null;
  private moving: FaceMove | null = null;
  private moveFrame: number | null = null;
  private stackDotsCache: { x: number; y: number; done: boolean }[] = [];

  /** Alto de la escena con las siete zonas unidas (px lógicos). */
  get stackH(): number {
    if (this.map?.world) return this.map.world.height;
    return (this.map?.zones.length ?? 0) * (this.map?.logical.zoneH ?? 0);
  }

  zoneIndexOf(id: string): number {
    return this.map?.zones.findIndex((z) => z.id === id) ?? -1;
  }

  /** Dónde empieza (arriba) una zona en el mapa unido: la primera va abajo del todo y la última, arriba. */
  zoneTop(zone: MapZone): number {
    const fromWorld = this.map?.world?.zoneTops[zone.id];
    if (fromWorld !== undefined) return fromWorld;
    const n = this.map?.zones.length ?? 0;
    return (n - 1 - this.zoneIndexOf(zone.id)) * (this.map?.logical.zoneH ?? 0);
  }

  /** Los puntos de las siete zonas, en orden de ruta, con su posición en el mapa unido (se calculan al cambiar el avance). */
  get stackNodes(): StackNode[] {
    return this.stackNodesCache;
  }

  private stackNodesCache: StackNode[] = [];


  /** El cuadro de un punto que late (el actual y los abiertos); los demás, quietos. */
  nodeFrame(node: StackNode): number {
    const pulses = node.state === 'open' || node.state === 'current';
    return node.sprite && pulses && !this.reduceMotion ? this.frame(PULSE_FPS, node.sprite.frames) : 0;
  }

  /** Las animaciones de ambiente solo corren en la zona que se ve y sus vecinas (las demás, quietas: no cuestan). */
  ambientFrame(zone: MapZone, fps: number, frames: number): number {
    const here = this.zoneInView ? this.zoneIndexOf(this.zoneInView.id) : -1;
    return here < 0 || Math.abs(this.zoneIndexOf(zone.id) - here) <= 1 ? this.frame(fps, frames) : 0;
  }

  private buildStackNodes(): void {
    if (!this.map) {
      this.stackNodesCache = [];
      return;
    }
    const sprites = this.map.sprites;
    this.stackNodesCache = this.map.zones.flatMap((zone) => {
      const top = this.zoneTop(zone);
      return zone.points.map((point, i) => {
        const state = this.states[zone.id]?.[i] ?? 'locked';
        const name = nodeSpriteName(point.kind, state, sprites);
        const sprite = name ? sprites[name] : null;
        const level = `${zone.id}:${point.order}`;
        const hidden = !!this.route && point.kind === 'rescue' && state !== 'current' && !this.hasCage(level);
        return { point, level, x: point.x, y: point.y + top, active: !hidden && (UNLOCK_ALL_LEVELS || state !== 'locked') && this.playable.includes(level), state, sprite, spriteName: sprite ? name : null, hidden, frame: 0 };
      });
    });
  }

  /** El camino de puntitos de todo el mapa, también entre una zona y la siguiente; recorrido hasta el punto actual. */
  get stackDots(): { x: number; y: number; done: boolean }[] {
    return this.stackDotsCache;
  }

  private routeLine: RouteLine = { pts: [], arc: [], nodeArc: [] };

  /**
   * El camino del mapa unido, por el trazado pintado de cada zona (`zone.path`; sin él, en línea recta entre sus puntos); de una zona a
   * la siguiente cruza recto la franja de transición (las dos salen y entran por x≈110).
   */
  private buildRouteLine(): void {
    const map = this.map;
    if (!map) return;
    const pts: { x: number; y: number }[] = [];
    const ranges: [number, number][] = [];
    map.zones.forEach((zone) => {
      const top = this.zoneTop(zone);
      const path = zone.path?.length ? zone.path : zone.points.map((p) => ({ x: p.x, y: p.y }));
      const from = pts.length;
      for (const q of path) pts.push({ x: q.x, y: q.y + top });
      ranges.push([from, pts.length]);
    });
    const arc = pts.map(() => 0);
    for (let i = 1; i < pts.length; i++) arc[i] = arc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    // Cada punto del mapa cae en la muestra más cercana de su zona
    const nodeArc: number[] = [];
    let z = 0;
    for (const zone of map.zones) {
      const [a, b] = ranges[z++];
      for (const point of zone.points) {
        const y = point.y + this.zoneTop(zone);
        let best = a;
        for (let k = a; k < b; k++) {
          if (Math.hypot(pts[k].x - point.x, pts[k].y - y) < Math.hypot(pts[best].x - point.x, pts[best].y - y)) best = k;
        }
        nodeArc.push(arc[best] ?? 0);
      }
    }
    this.routeLine = { pts, arc, nodeArc };
  }

  /** El punto del camino a `s` px de su comienzo. */
  private routeAt(s: number): { x: number; y: number } {
    const { pts, arc } = this.routeLine;
    if (!pts.length) return { x: 0, y: 0 };
    if (s <= 0) return pts[0];
    if (s >= arc[arc.length - 1]) return pts[pts.length - 1];
    let lo = 0;
    let hi = arc.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (arc[mid] <= s) lo = mid;
      else hi = mid;
    }
    const t = (s - arc[lo]) / Math.max(1e-6, arc[hi] - arc[lo]);
    return { x: pts[lo].x + (pts[hi].x - pts[lo].x) * t, y: pts[lo].y + (pts[hi].y - pts[lo].y) * t };
  }

  private buildStackDots(): void {
    this.buildRouteLine();
    const { arc, nodeArc } = this.routeLine;
    const total = arc[arc.length - 1] ?? 0;
    const nodes = this.stackNodes;
    const here = nodes.findIndex((n) => n.state === 'current');
    const lastOpen = nodes.reduce((last, n, i) => (n.state !== 'locked' ? i : last), -1);
    const doneUntil = here >= 0 ? nodeArc[here] : lastOpen === nodes.length - 1 ? total : lastOpen >= 0 ? nodeArc[lastOpen] : -1;
    const dots: { x: number; y: number; done: boolean }[] = [];
    for (let s = 6; s < total; s += 10) {
      if (nodeArc.some((a, i) => !nodes[i]?.hidden && Math.abs(a - s) < 12)) continue;
      const q = this.routeAt(s);
      dots.push({ x: Math.round(q.x), y: Math.round(q.y), done: s <= doneUntil });
    }
    this.stackDotsCache = dots;
  }

  /** Las caritas de la manada en el mapa unido; la del que avanza, por el camino (con un saltito en cada tramo). */
  get stackFaces(): (MapFace & { x: number; y: number; moving: boolean })[] {
    if (!this.map) return [];
    const still = this.moving ? this.faces.filter((f) => f.id !== this.moving?.id) : this.faces;
    const spots = this.map.zones.flatMap((zone) =>
      faceSpots(zone.id, zone.points, zone.gate, still).map((f) => ({ ...f, y: f.y + this.zoneTop(zone), moving: false })),
    );
    const move = this.moving;
    const face = move ? this.faces.find((f) => f.id === move.id) : undefined;
    if (move && face) {
      const { x, y, hop } = this.movePosition(move);
      spots.push({ ...face, x: Math.round(x - FACE_SIZE / 2), y: Math.round(y - FACE_LIFT - FACE_SIZE / 2 - hop), moving: true });
    }
    return spots.sort((a, b) => Number(a.active) - Number(b.active));
  }

  /** Dónde va el que avanza en este instante: por la línea de puntos, frenando al final, con un saltito por tramo. */
  private movePosition(move: FaceMove): { x: number; y: number; hop: number } {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const t = move.start > 0 ? now - move.start : 0;
    const last = move.legs[move.legs.length - 1];
    let s = move.stops[0];
    let hop = 0;
    if (last && t >= last.to) {
      // Llegó: un botecito al posarse en el punto nuevo
      s = move.stops[move.stops.length - 1];
      const land = (t - last.to) / LAND_MS;
      hop = land < 1 ? Math.sin(land * Math.PI) * 4 : 0;
    } else {
      for (let k = 0; k < move.legs.length; k++) {
        const leg = move.legs[k];
        if (t < leg.from) {
          s = move.stops[k];                                  // parado en un punto antes de seguir
          break;
        }
        if (t < leg.to) {
          const local = (t - leg.from) / (leg.to - leg.from);
          const eased = local < 0.5 ? 2 * local * local : 1 - Math.pow(-2 * local + 2, 2) / 2;
          const a = move.stops[k];
          const b = move.stops[k + 1];
          s = a + (b - a) * eased;
          // pasitos: saltitos pequeños a lo largo del tramo, uno cada STEP_PX de camino
          const steps = Math.max(1, Math.round((b - a) / STEP_PX));
          hop = Math.abs(Math.sin(eased * steps * Math.PI)) * 2.5;
          break;
        }
        s = move.stops[k + 1];
      }
    }
    const q = this.routeAt(s);
    return { x: q.x, y: q.y, hop };
  }



  /** El punto en que se centra la ventana al abrir: el actual (o el último hecho, o el primero). */
  private get focusPoint(): { x: number; y: number } | null {
    const nodes = this.stackNodes;
    const here = nodes.find((n) => n.state === 'current') ?? [...nodes].reverse().find((n) => n.state.startsWith('done')) ?? nodes[0];
    return here ? { x: here.x, y: here.y } : null;
  }

  onScroll(): void {
    const scroller = this.host.nativeElement.querySelector<HTMLElement>('[data-testid=world-scroll]');
    if (scroller) this.updateZoneInView(scroller);
  }

  /** La zona que ocupa el centro de la ventana (las franjas fundidas cuentan para la de arriba). */
  private updateZoneInView(scroller: HTMLElement): void {
    if (!this.map) return;
    const center = (scroller.scrollTop + this.compactHeight / 2) / this.scale;
    const zone = [...this.map.zones].reverse().find((z) => center >= this.zoneTop(z) && center < this.zoneTop(z) + this.map!.logical.zoneH) ?? null;
    if (zone?.id !== this.zoneInView?.id) {
      this.zoneInView = zone;
      this.cdr.markForCheck();
      this.cdr.detectChanges();
    }
  }

  get zoneLabel(): string {
    return this.zoneInView?.name ?? this.zone?.name ?? '';
  }

  /**
   * Si el personaje que se juega está más adelante que la última vez que se le vio en el mapa (ganó un nivel), su carita recorre
   * el camino desde el punto de antes hasta el nuevo y la ventana la sigue. Después se recuerda dónde está cada uno.
   */
  private maybeAnimate(): void {
    if (!this.map) return;
    const seen = readSeen();
    const active = this.faces.find((f) => f.active);
    if (this.compact && !this.reduceMotion && active && active.square === null && !this.moving) {
      const nodes = this.stackNodes;
      const from = nodes.findIndex((n) => n.level === seen[active.id]);
      const to = nodes.findIndex((n) => n.level === active.point);
      if (from >= 0 && to > from) {
        // Se para en cada punto de en medio que se ve (los de rescate sin jaula se pasan de largo, como en la partida)
        const stops = this.routeLine.nodeArc.filter((_, i) => i === from || i === to || (i > from && i < to && !nodes[i].hidden));
        this.moving = { id: active.id, ...moveSchedule(stops), start: 0 };
        this.focusWindow();
        this.ngZone.runOutsideAngular(() => setTimeout(() => this.runMove(), MOVE_DELAY_MS));
      }
    }
    const next: Record<string, string> = { ...seen };
    for (const face of this.faces) if (face.square === null) next[face.id] = face.point;
    try {
      sessionStorage.setItem(FACES_KEY, JSON.stringify(next));
    } catch {
      // sin almacenamiento de sesión no hay animación de avance: no pasa nada
    }
  }

  private runMove(): void {
    const move = this.moving;
    if (!move || this.destroyed || typeof requestAnimationFrame === 'undefined') return;
    move.start = performance.now();
    // Cada fotograma mueve la ventana; la carita la dibuja el lienzo (`draw`), y al acabar se actualiza la plantilla una vez
    const step = () => {
      if (this.destroyed || this.moving !== move) return;
      const root = this.host.nativeElement;
      const scroller = root.querySelector<HTMLElement>('[data-testid=world-scroll]');
      const { y } = this.movePosition(move);
      if (scroller) {
        scroller.scrollTop = Math.round(y * this.scale - this.compactHeight / 2);
        this.updateZoneInView(scroller);
      }
      const done = performance.now() - move.start >= move.dur;
      if (done) {
        this.moving = null;
        this.cdr.detectChanges();
      }
      this.moveFrame = done ? null : requestAnimationFrame(step);
    };
    this.moveFrame = requestAnimationFrame(step);
  }

  // ------------------------------------------------------------------ el lienzo del mapa unido

  private renderRequest: number | null = null;
  private readonly clockStart = typeof performance !== 'undefined' ? performance.now() : 0;
  private dirty = true;
  private lastScroll = -1;
  private lastTick = -1;
  private scrollBound = false;
  private readonly images = new Map<string, HTMLImageElement | null>();
  private readonly outlines = new Map<HTMLImageElement, HTMLCanvasElement | null>();

  /** Una imagen ya cargada (y decodificada) o `null` mientras llega: al llegar, el lienzo se repinta. */
  private image(file: string, base = PackAssetsService.MAP_BASE): HTMLImageElement | null {
    const url = PackAssetsService.url(base, file);
    if (this.images.has(url)) return this.images.get(url) ?? null;
    this.images.set(url, null);
    if (typeof Image === 'undefined') return null;
    const img = new Image();
    img.onload = () => {
      void (img.decode?.() ?? Promise.resolve())
        .catch(() => undefined)
        .then(() => {
          this.images.set(url, img);
          this.dirty = true;
          this.staticDirty = true;
        });
    };
    img.src = url;
    return null;
  }

  /** La silueta blanca de una carita (el borde del personaje que se juega), hecha una vez. */
  private outline(img: HTMLImageElement): HTMLCanvasElement | null {
    if (this.outlines.has(img)) return this.outlines.get(img) ?? null;
    let out: HTMLCanvasElement | null = null;
    try {
      out = document.createElement('canvas');
      out.width = img.naturalWidth;
      out.height = img.naturalHeight;
      const ctx = out.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, out.width, out.height);
      } else {
        out = null;
      }
    } catch {
      out = null;
    }
    this.outlines.set(img, out);
    return out;
  }

  /** Arranca el bucle que repinta el lienzo (solo cuando algo cambió: lo desplazado, el reloj, el avance o una imagen que llegó). */
  private startRenderer(): void {
    if (!this.compact || this.renderRequest !== null || typeof requestAnimationFrame === 'undefined') return;
    this.ngZone.runOutsideAngular(() => {
      const loop = () => {
        if (this.destroyed) return;
        this.draw();
        this.renderRequest = requestAnimationFrame(loop);
      };
      this.renderRequest = requestAnimationFrame(loop);
    });
  }

  /**
   * La capa fija del mapa unido, a tamaño lógico (220 × alto del mapa): el fondo, el camino de puntitos, los puntos que no laten, las jaulas,
   * la puerta y la niebla. Se pinta una vez (y otra si cambia el avance o llega una imagen) y cada fotograma solo copia el trozo que se ve.
   */
  private staticLayer: HTMLCanvasElement | null = null;
  private staticDirty = true;

  private buildStatic(): void {
    const map = this.map;
    if (!map || typeof document === 'undefined') return;
    const w = map.logical.zoneW;
    const h = this.stackH;
    const layer = this.staticLayer ?? document.createElement('canvas');
    if (layer.width !== w || layer.height !== h) {
      layer.width = w;
      layer.height = h;
    }
    const ctx = layer.getContext('2d');
    if (!ctx) return;
    this.staticLayer = layer;
    this.staticDirty = false;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    const sprite = (name: string | null | undefined, frame: number, x: number, y: number) => {
      const s = name ? map.sprites[name] : undefined;
      const img = s ? this.image(s.file) : null;
      if (s && img) ctx.drawImage(img, (frame % Math.max(1, s.frames)) * s.frameW, 0, s.frameW, s.frameH, x, y, s.frameW, s.frameH);
    };
    // el fondo: el mapa continuo (o, sin él, las escenas de las zonas una encima de otra)
    const world = map.world ? map.sprites[map.world.sprite] : undefined;
    const worldImg = world ? this.image(world.file) : null;
    if (world && worldImg) {
      ctx.drawImage(worldImg, 0, 0);
    } else if (!world) {
      for (const zone of map.zones) {
        const scene = this.sceneOf(zone);
        const img = scene ? this.image(scene.file) : null;
        if (img) ctx.drawImage(img, 0, this.zoneTop(zone));
      }
    }
    // el camino de puntitos (dorados hasta donde se llegó)
    const dot = this.pathDot;
    const dotImg = dot ? this.image(dot.file) : null;
    if (dot && dotImg) {
      for (const d of this.stackDots) {
        ctx.drawImage(dotImg, (d.done ? 1 : 0) * dot.frameW, 0, dot.frameW, dot.frameH, d.x - dot.frameW / 2, d.y - dot.frameH / 2, dot.frameW, dot.frameH);
      }
    }
    // los puntos que no laten, las jaulas y la puerta del castillo
    for (const n of this.stackNodes) {
      if (n.hidden) continue;
      if (this.isCageSpot(n)) {
        this.drawCageSpot(ctx, n);
        continue;
      }
      if (!this.pulses(n)) {
        if (n.sprite) {
          sprite(n.spriteName, 0, n.x - n.sprite.frameW / 2, n.y - n.sprite.frameH / 2);
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.beginPath();
          ctx.arc(n.x, n.y, 9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    for (const zone of map.zones) {
      const g = zone.gate;
      if (g) sprite(g.sprite, this.gateOpen ? g.openFrame : g.closedFrame, g.x, g.y + this.zoneTop(zone));
    }
    // la niebla sobre lo que aún no se alcanza (las nubecitas que se mueven van aparte, `drawMist`)
    const fog = this.fogSpan();
    if (fog) {
      ctx.fillStyle = FOG;
      ctx.fillRect(0, 0, w, Math.max(0, fog.solidEnd));
      const g = ctx.createLinearGradient(0, fog.solidEnd, 0, fog.fadeEnd);
      g.addColorStop(0, FOG);
      g.addColorStop(1, FOG_CLEAR);
      ctx.fillStyle = g;
      ctx.fillRect(0, fog.solidEnd, w, fog.fadeEnd - fog.solidEnd);
    }
  }

  /** Los puntos que laten (el actual y los abiertos): van en cada fotograma, no en la capa fija (las jaulas, no). */
  private pulses(n: StackNode): boolean {
    return !!n.sprite && !this.reduceMotion && (n.state === 'open' || n.state === 'current') && !this.isCageSpot(n);
  }

  /** Un punto de rescate con jaula de verdad (la de Luna o la de NG): se dibuja la jaula en vez de la huella. */
  private isCageSpot(n: StackNode): boolean {
    return !!this.route && n.point.kind === 'rescue' && this.hasCage(n.level);
  }

  /**
   * La jaula de un punto de rescate: cerrada, con la carita de quien espera dentro (y un aro dorado si es lo que toca jugar); abierta y
   * vacía cuando ya se le rescató.
   */
  private drawCageSpot(ctx: CanvasRenderingContext2D, n: StackNode): void {
    const map = this.map;
    const cage = map?.sprites['map-cage'];
    const cageImg = cage ? this.image(cage.file) : null;
    const closed = this.isCaged(n.level);
    const owner = closed ? this.route?.cageOwners?.[n.level] : undefined;
    // un fondo oscuro redondo: la jaula se lee sobre cualquier suelo
    ctx.fillStyle = 'rgba(20, 14, 10, 0.55)';
    ctx.beginPath();
    ctx.arc(n.x, n.y, 12, 0, Math.PI * 2);
    ctx.fill();
    if (n.state === 'current') {
      ctx.strokeStyle = '#ffd23a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 12.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (owner) {
      const face = this.image(`pack-${owner}-marker.png`, PackAssetsService.PACK_BASE);
      if (face) ctx.drawImage(face, n.x - 7, n.y - 7, 14, 14);
    }
    if (cage && cageImg) {
      const frame = closed ? 0 : 1;
      ctx.drawImage(cageImg, frame * cage.frameW, 0, cage.frameW, cage.frameH, n.x - cage.frameW / 2, n.y - cage.frameH / 2, cage.frameW, cage.frameH);
    }
  }

  /** Hasta dónde llega la niebla: tapa del todo hasta `solidEnd` y se deshace hasta `fadeEnd`; `null` si se llega a todas las zonas. */
  private fogSpan(): { solidEnd: number; fadeEnd: number } | null {
    const map = this.map;
    if (!map) return null;
    const last = map.zones.reduce((at, zone, i) => (this.reached(zone.id) ? i : at), -1);
    if (last >= map.zones.length - 1) return null;
    const edge = last >= 0 ? this.zoneTop(map.zones[last]) : this.stackH;
    const strip = map.world?.strip ?? 0;
    return { solidEnd: edge - strip - 6, fadeEnd: edge + 14 };
  }

  private draw(): void {
    const map = this.map;
    if (!map) return;
    // Con la app en segundo plano (o la pestaña oculta) no se pinta
    if (typeof document !== 'undefined' && document.hidden) return;
    const root = this.host.nativeElement;
    const canvas = root.querySelector<HTMLCanvasElement>('canvas[data-testid=world-canvas]');
    const scroller = root.querySelector<HTMLElement>('[data-testid=world-scroll]');
    if (!canvas || !scroller) return;
    if (!this.scrollBound) {
      scroller.addEventListener('scroll', () => this.updateZoneInView(scroller), { passive: true });
      this.scrollBound = true;
    }
    const dpr = Math.min(3, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    const w = map.logical.zoneW;
    const cssW = w * this.scale;
    const cssH = this.compactHeight;
    const pw = Math.round(cssW * dpr);
    const ph = Math.round(cssH * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
      this.dirty = true;
    }
    if (this.staticDirty) {
      this.buildStatic();
      this.dirty = true;
    }
    const scroll = scroller.scrollTop;
    // El reloj real: las animaciones de ambiente van a hasta 24 cuadros por segundo y se repinta cuando cambia alguno
    if (!this.reduceMotion) this.clock = performance.now() - this.clockStart;
    const tick = this.reduceMotion ? 0 : Math.floor(this.clock / DRAW_TICK_MS);
    if (!this.dirty && !this.moving && scroll === this.lastScroll && tick === this.lastTick) return;
    this.dirty = false;
    this.lastScroll = scroll;
    this.lastTick = tick;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pw, ph);
    ctx.imageSmoothingEnabled = false;
    const k = this.scale * dpr;
    const top = scroll / this.scale;
    const bottom = top + cssH / this.scale;
    ctx.setTransform(k, 0, 0, k, 0, -top * k);
    const visible = (y0: number, y1: number) => y1 >= top - 2 && y0 <= bottom + 2;

    // 1. la capa fija (fondo, camino, puntos quietos, jaulas, puerta y niebla): solo el trozo que se ve
    const layer = this.staticLayer;
    if (layer) {
      const sy = Math.max(0, Math.floor(top));
      const sh = Math.min(layer.height - sy, Math.ceil(bottom - sy) + 1);
      if (sh > 0) ctx.drawImage(layer, 0, sy, layer.width, sh, 0, sy, layer.width, sh);
    }
    // 2. el ambiente de las zonas a las que se llega (solo corre en la que se ve y sus vecinas)
    if (!this.reduceMotion) {
      for (const zone of map.zones) {
        if (!this.reached(zone.id)) continue;
        const zt = this.zoneTop(zone);
        for (const fx of zone.ambient) {
          const y = zt + fx.y;
          if (!visible(y, y + fx.frameH)) continue;
          const img = this.image(fx.file);
          if (img) {
            const f = this.ambientFrame(zone, fx.fps, fx.frames);
            ctx.drawImage(img, f * fx.frameW, 0, fx.frameW, fx.frameH, fx.x, y, fx.frameW, fx.frameH);
          }
        }
      }
    }
    // 3. los puntos que laten
    for (const n of this.stackNodes) {
      if (n.hidden || !n.sprite || !this.pulses(n) || !visible(n.y - 16, n.y + 16)) continue;
      const s = n.sprite;
      const img = this.image(s.file);
      if (img) {
        const f = this.nodeFrame(n) % Math.max(1, s.frames);
        ctx.drawImage(img, f * s.frameW, 0, s.frameW, s.frameH, n.x - s.frameW / 2, n.y - s.frameH / 2, s.frameW, s.frameH);
      }
    }
    // 4. las nubecitas de la niebla, a la deriva
    this.drawMist(ctx, top, bottom, w);
    // 5. las caritas de la manada (la del que se juega, con borde blanco)
    for (const f of this.stackFaces) {
      if (!visible(f.y, f.y + FACE_SIZE)) continue;
      const img = this.image(`pack-${f.id}-marker.png`, PackAssetsService.PACK_BASE);
      if (!img) continue;
      if (f.active) {
        const edge = this.outline(img);
        if (edge) {
          const o = 1 / this.scale;
          for (const [dx, dy] of [[o, 0], [-o, 0], [0, o], [0, -o]]) ctx.drawImage(edge, f.x + dx, f.y + dy, FACE_SIZE, FACE_SIZE);
        }
      }
      ctx.drawImage(img, f.x, f.y, FACE_SIZE, FACE_SIZE);
    }
  }

  private drawMist(ctx: CanvasRenderingContext2D, top: number, bottom: number, w: number): void {
    const fog = this.fogSpan();
    if (!fog || top > fog.solidEnd + 20) return;
    ctx.fillStyle = MIST;
    const drift = this.reduceMotion ? 0 : this.clock / 1000;
    for (let i = 0, y = 30; y < fog.solidEnd + 20; i++, y += 46) {
      if (y < top - 50 || y > bottom + 50) continue;
      for (const j of [0, 1]) {
        const x = (((i * 97 + j * 131) % 260) - 20 + Math.sin(drift * 0.4 + i + j) * 14 + drift * 3 * (j ? 1 : -1)) % (w + 60);
        ctx.beginPath();
        ctx.ellipse(x, y + j * 20, 38, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

}
