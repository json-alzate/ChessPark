import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { lockClosed } from 'ionicons/icons';

import { PatternStat } from '../../campaign/runner-campaign.model';
import { RunnerPowerId } from '../../campaign/runner-curriculum';
import { MapNodeState, MapPoint, MapSprite, MapZone, PackMap } from '../../models/pack.model';
import { PackAssetsService } from '../../services/pack-assets.service';
import { frameAt, nodeSpriteName, pathDots } from '../../utils/pack-lab.util';
import { currentZoneId, isZoneReached, zoneNodeStates } from '../../utils/runner-world.util';
import { PackSpriteComponent } from '../pack-sprite/pack-sprite.component';
import { RunnerMapComponent } from '../runner-map/runner-map.component';

/** Lo que se pinta de un punto: su sprite (o `null`, y entonces un círculo de respaldo), su estado y su cuadro. */
interface ShownNode {
  point: MapPoint;
  /** Identificador del nivel (`zona:orden`), el mismo que usarán los niveles cuando se conecten. */
  level: string;
  /** Se puede tocar todo punto desbloqueado (el actual y los ya hechos); los cerrados no. */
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
        {{ z.name || ('CHESS_RUNNER.world.zone' | transloco: { n: z.id }) }}
        @if (!reached(z.id)) {<span class="font-semibold text-base-content/60"> · {{ 'CHESS_RUNNER.world.locked' | transloco }}</span>}
      </p>
      }

      <div class="relative overflow-hidden rounded-box" data-testid="world-frame" [style.width.px]="map.logical.zoneW * scale"
        [style.height.px]="compact ? compactHeight : map.logical.zoneH * scale">
        @if (compact) {
        <!-- En la ventana compacta, el nombre de la zona va encima del mapa -->
        <span class="absolute left-2 top-2 z-10 rounded-lg bg-base-100/85 px-2 py-1 text-xs font-extrabold" data-testid="world-zone-name">
          {{ z.name || ('CHESS_RUNNER.world.zone' | transloco: { n: z.id }) }}
          <span class="font-semibold text-base-content/70"> · {{ 'CHESS_RUNNER.world.zoneOf' | transloco: { n: zoneNumber, total: map.zones.length } }}</span>
        </span>
        }
        <div class="relative origin-top-left" data-testid="world-stage" role="img"
          [attr.aria-label]="'CHESS_RUNNER.world.label' | transloco: { zone: z.name || z.id, done: doneCount, total: totalCount }"
          [style.width.px]="map.logical.zoneW" [style.height.px]="map.logical.zoneH"
          [style.transform]="'scale(' + scale + ') translateY(' + -offsetY + 'px)'"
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
        </div>
      </div>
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
   * Versión compacta (la pantalla inicial): solo la zona del perrito, en una ventana de `compactHeight` px de alto centrada en
   * su punto, con el nombre de la zona encima; sin selector de zonas y sin puntos que se toquen.
   */
  @Input() compact = false;
  @Input() compactHeight = 220;

  loading = true;
  map: PackMap | null = null;
  zoneId: string | null = null;
  /** Sin animaciones si el sistema pide menos movimiento. */
  reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  private states: Record<string, MapNodeState[]> = {};

  constructor() {
    addIcons({ lockClosed });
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
    if (changes['chapter'] || changes['chapterCount'] || changes['stars']) this.refresh(true);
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
  }

  /** Recalcula los estados de los puntos y, si hace falta, vuelve a la zona del perrito. */
  private refresh(resetZone: boolean): void {
    if (!this.map) return;
    this.states = zoneNodeStates(this.map.zones, this.chapter, this.chapterCount, this.stars);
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
  }

  /** Cuánto se amplía el mapa: lo que quepa a lo ancho (no tiene por qué ser un entero), entre 1 y `MAX_ZOOM`. */
  get scale(): number {
    const logicalW = this.map?.logical.zoneW ?? 0;
    if (!(this.availableW > 0) || !(logicalW > 0)) return 1;
    return Math.min(MAX_ZOOM, Math.max(1, this.availableW / logicalW));
  }

  /**
   * En la versión compacta, cuánto se sube la escena (px lógicos) para que el punto en que va el perrito (o, si no hay, el
   * último hecho) quede en medio de la ventana, sin salirse de la escena. Fuera de ella, 0.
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
      return { point, level: `${zone.id}:${point.order}`, active: !this.compact && state !== 'locked', state, sprite, frame: sprite && pulses && !this.reduceMotion ? this.frame(PULSE_FPS, sprite.frames) : 0 };
    });
  }

  /** Se tocó un punto desbloqueado. Provisional: enseña el identificador del nivel hasta que los niveles estén conectados. */
  openLevel(level: string): void {
    alert(level);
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
