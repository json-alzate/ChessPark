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
        <button type="button" class="btn btn-xs" data-testid="world-zone" [attr.data-reached]="reached(z.id)"
          [class.btn-primary]="z.id === zone?.id" [class.btn-ghost]="z.id !== zone?.id" [attr.aria-pressed]="z.id === zone?.id"
          (click)="zoneId = z.id">
          {{ z.id }}@if (!reached(z.id)) {<ion-icon name="lock-closed" aria-hidden="true"></ion-icon>}
        </button>
        }
      </div>
      }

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
          <button type="button" class="btn btn-circle btn-xs bg-base-100/85" data-testid="world-zone-prev" [disabled]="zoneNumber <= 1"
            [attr.aria-label]="'CHESS_RUNNER.world.prevZone' | transloco" (click)="stepZone(-1)">
            <ion-icon name="chevron-back" aria-hidden="true"></ion-icon>
          </button>
          <button type="button" class="btn btn-circle btn-xs bg-base-100/85" data-testid="world-zone-next" [disabled]="zoneNumber >= map.zones.length"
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
          @if (n.point.kind === 'rescue') {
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
      @if (hasPlayable) {
      <p class="text-[11px] font-semibold text-base-content/70" data-testid="world-tap-hint">{{ 'CHESS_RUNNER.world.tapHint' | transloco }}</p>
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
          this.clock += TICK_MS;
          if (this.map?.zones.length) this.cdr.detectChanges();
        }, TICK_MS),
      );
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['route'] || changes['chapter'] || changes['chapterCount'] || changes['stars']) {
      this.refresh(true);
      this.focusWindow();
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.resizeObserver?.disconnect();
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
  }

  /** Lleva la ventana compacta al punto actual de la zona que se ve (cuando ya está pintada). */
  private focusWindow(): void {
    if (!this.compact || typeof requestAnimationFrame === 'undefined') return;
    this.ngZone.runOutsideAngular(() =>
      requestAnimationFrame(() => {
        const scroller = this.host.nativeElement.querySelector<HTMLElement>('[data-testid=world-scroll]');
        if (scroller) scroller.scrollTop = Math.round(this.offsetY * this.scale);
      }),
    );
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
      return { point, level: `${zone.id}:${point.order}`, active: state !== 'locked' && this.playable.includes(`${zone.id}:${point.order}`), state, sprite, frame: sprite && pulses && !this.reduceMotion ? this.frame(PULSE_FPS, sprite.frames) : 0 };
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
}
