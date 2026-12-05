import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, inject, NgZone, OnDestroy, OnInit, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { play } from 'ionicons/icons';

import { MapSprite, PackMap } from '../../models/pack.model';
import { PackAssetsService } from '../../services/pack-assets.service';
import { markerAt, paperStopSprite, stopZoneId } from '../../utils/pack-lab.util';
import { PackSpriteComponent } from '../pack-sprite/pack-sprite.component';

/** Cuándo empieza a dibujarse el rastro y cada cuánto sale una galleta (s). */
const TRAIL_START = 0.7;
const COOKIE_EVERY = 0.085;
/** Lo que tarda, tras la última galleta, en encenderse el castillo y salir el texto final. */
const CASTLE_DELAY = 0.35;
const END_DELAY = 1.0;
/** Lo más que se amplía el papel (220×320 lógicos) en el móvil. */
const MAX_SCALE = 1.7;
/** Lo que ocupan, a lo alto, la barra del juego, el título y el rótulo de la zona. */
const RESERVED_H = 190;

/** La escala del papel (220×320 lógicos) para una pantalla de `width`×`height`: cabe entero y nunca baja de 1. */
export function journeyScale(width: number, height: number): number {
  const byWidth = (Math.min(width, 480) - 40) / 220;
  const byHeight = (height - RESERVED_H) / 320;
  return Math.max(1, Math.min(MAX_SCALE, byWidth, byHeight));
}

/** Si el mapa no llega en este tiempo, se sigue sin él. */
const MAP_TIMEOUT_MS = 8_000;

/**
 * El viaje en el mapa de papel, justo después del prólogo (guion: `docs/personajes/GUION.md`): el pergamino con el rastro de galletas
 * que se dibuja desde la panadería, galleta a galleta; al llegar al final de cada zona sale su parada (la silueta del guardián, aún sin
 * conocer) y el nombre de la zona; al final se enciende el castillo con el Rey de las Sombras y un texto corto dice qué hay que hacer.
 * Tocar el mapa lo adelanta al final; «¡Al camino!» sigue (`done`). Si no hay mapa, avisa `done` enseguida. Solo pinta.
 */
@Component({
  selector: 'app-runner-journey',
  standalone: true,
  imports: [IonIcon, TranslocoPipe, PackSpriteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  styles: `
    @keyframes journey-pop { 0% { transform: scale(0); } 70% { transform: scale(1.35); } 100% { transform: scale(1); } }
    @keyframes journey-pulse { 0%, 100% { transform: scale(1); filter: drop-shadow(0 0 0 rgba(196, 140, 255, 0)); }
      50% { transform: scale(1.25); filter: drop-shadow(0 0 3px rgba(196, 140, 255, 0.95)); } }
    @keyframes journey-unfold { from { transform: scaleY(0.05) rotate(-2deg); opacity: 0; } to { transform: scaleY(1) rotate(0); opacity: 1; } }
    .pop { animation: journey-pop 0.32s ease-out both; }
    .pulse { animation: journey-pulse 1.1s ease-in-out infinite; }
    .unfold { animation: journey-unfold 0.5s ease-out both; transform-origin: 50% 50%; }
  `,
  template: `
    <div class="mx-auto flex w-full max-w-md flex-col items-center gap-3 px-4 pb-8 pt-3" data-testid="journey">
      <h2 class="text-center text-2xl font-extrabold">{{ 'CHESS_RUNNER.journey.title' | transloco }}</h2>
      <p class="h-5 text-center text-sm font-bold text-primary" data-testid="journey-caption">
        @if (zoneShown; as z) { {{ 'CHESS_RUNNER.journey.zone' | transloco: { n: z.id, name: z.name } }} }
      </p>

      @if (map; as m) {
      <div class="relative">
      <button type="button" class="unfold relative block p-0" (click)="skip()" [attr.aria-label]="'CHESS_RUNNER.journey.title' | transloco"
        [style.width.px]="m.logical.paperW * scale" [style.height.px]="m.logical.paperH * scale" data-testid="journey-map">
        <div class="absolute left-0 top-0 origin-top-left" [style.transform]="'scale(' + scale + ')'"
          [style.width.px]="m.logical.paperW" [style.height.px]="m.logical.paperH">
          @if (sprite('paper-map-d0'); as p) {
          <app-pack-sprite class="absolute left-0 top-0" [src]="url(p.file)" [frameW]="p.frameW" [frameH]="p.frameH" />
          }
          @if (sprite('cookie-board'); as c) {
          @for (point of m.paper.trail; track $index) {
          @if ($index < cookiesShown) {
          <app-pack-sprite class="pop absolute" data-testid="journey-cookie"
            [style.left.px]="point.x - c.frameW / 2" [style.top.px]="point.y - c.frameH / 2"
            [src]="url(c.file)" [frameW]="c.frameW" [frameH]="c.frameH" />
          }
          }
          }
          @for (stop of m.paper.stops; track $index) {
          @if (stopShown($index)) {
          @if (stopSprite(stop.boss); as s) {
          <app-pack-sprite class="absolute" data-testid="journey-stop" [attr.data-boss]="stop.boss"
            [class.pop]="!isCastle($index) || !castleLit" [class.pulse]="isCastle($index) && castleLit"
            [style.left.px]="stop.x - s.frameW / 2" [style.top.px]="stop.y - s.frameH / 2"
            [src]="url(s.file)" [frameW]="s.frameW" [frameH]="s.frameH" />
          }
          }
          }
          @if (marker; as k) {
          @if (sprite('paper-marker'); as s) {
          <app-pack-sprite class="absolute" data-testid="journey-marker"
            [style.left.px]="k.x - s.frameW / 2" [style.top.px]="k.y - s.frameH / 2"
            [src]="url(s.file)" [frameW]="s.frameW" [frameH]="s.frameH" [frames]="s.frames" [frame]="pulseFrame" />
          }
          }
        </div>
      </button>

      <!-- El texto final va sobre el centro del mapa: la panadería (abajo) y el castillo (arriba) se siguen viendo -->
      @if (ended) {
      <div class="pop absolute inset-x-[-0.5rem] top-1/2 flex -translate-y-1/2 flex-col gap-2 rounded-2xl bg-base-100/95 p-3 text-center shadow-xl"
        data-testid="journey-end">
        <p class="text-base font-bold leading-snug">{{ 'CHESS_RUNNER.journey.goal' | transloco }}</p>
        <p class="text-sm font-semibold leading-snug text-base-content/70">{{ 'CHESS_RUNNER.journey.how' | transloco }}</p>
        <button type="button" class="btn btn-primary btn-lg w-full font-extrabold" (click)="done.emit()" data-testid="journey-go">
          <ion-icon name="play" class="h-6 w-6"></ion-icon>
          <span>{{ 'CHESS_RUNNER.journey.go' | transloco }}</span>
        </button>
      </div>
      }
      </div>
      }
    </div>
  `,
})
export class RunnerJourneyComponent implements OnInit, OnDestroy {
  private readonly assetsService = inject(PackAssetsService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly zone = inject(NgZone);

  @Output() done = new EventEmitter<void>();

  map: PackMap | null = null;
  /** Lo que lleva la animación (s); al saltarla, al final. */
  t = 0;
  /** El papel (220×320) a lo ancho de la pantalla, sin pasar de `MAX_SCALE` ni de lo que cabe a lo alto (barra y título aparte). */
  readonly scale = journeyScale(typeof window === 'undefined' ? 360 : window.innerWidth, typeof window === 'undefined' ? 640 : window.innerHeight);

  private frameRequest = 0;
  private startedAt = 0;
  private skipped = false;
  private destroyed = false;

  constructor() {
    addIcons({ play });
  }

  async ngOnInit(): Promise<void> {
    const map = await Promise.race([
      this.assetsService.load().then((assets) => assets.map),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), MAP_TIMEOUT_MS)),
    ]).catch(() => null);
    if (this.destroyed) return;
    if (!map || !map.paper.trail.length) {
      this.done.emit();
      return;
    }
    this.map = map;
    this.startedAt = performance.now();
    this.zone.runOutsideAngular(() => {
      const tick = (now: number) => {
        if (this.destroyed) return;
        this.t = this.skipped ? this.endTime : (now - this.startedAt) / 1000;
        this.zone.run(() => this.cdr.markForCheck());
        this.frameRequest = requestAnimationFrame(tick);
      };
      this.frameRequest = requestAnimationFrame(tick);
    });
    this.cdr.markForCheck();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameRequest);
  }

  /** Tocar el mapa lo deja ya dibujado entero. */
  skip(): void {
    this.skipped = true;
  }

  private get trailEnd(): number {
    return TRAIL_START + (this.map?.paper.trail.length ?? 0) * COOKIE_EVERY;
  }

  private get endTime(): number {
    return this.trailEnd + END_DELAY;
  }

  get cookiesShown(): number {
    return Math.max(0, Math.floor((this.t - TRAIL_START) / COOKIE_EVERY) + 1);
  }

  get castleLit(): boolean {
    return this.t >= this.trailEnd + CASTLE_DELAY;
  }

  get ended(): boolean {
    return this.t >= this.endTime;
  }

  /** La última de las paradas: el castillo del Rey. */
  isCastle(index: number): boolean {
    return !!this.map && index === this.map.paper.stops.length - 1;
  }

  /** Una parada sale cuando el rastro ha llegado a la última galleta de su zona. */
  stopShown(index: number): boolean {
    if (!this.map) return false;
    const zone = stopZoneId(this.map.paper.stops, index, this.map.zones);
    const trail = this.map.paper.trail;
    let last = -1;
    trail.forEach((point, i) => {
      if (point.zone === zone) last = i;
    });
    return last >= 0 ? this.cookiesShown > last : this.castleLit;
  }

  /** La zona por la que va el rastro (su número y nombre), para el rótulo. */
  get zoneShown(): { id: string; name: string } | null {
    if (!this.map || this.cookiesShown <= 0) return null;
    const trail = this.map.paper.trail;
    const point = trail[Math.min(this.cookiesShown, trail.length) - 1];
    const zone = this.map.zones.find((z) => z.id === point.zone);
    return zone ? { id: zone.id, name: zone.name } : { id: point.zone, name: '' };
  }

  get marker(): { x: number; y: number } | null {
    return this.map ? markerAt(0, this.map.paper.trail, { w: this.map.logical.paperW, h: this.map.logical.paperH }) : null;
  }

  get pulseFrame(): number {
    return Math.floor(this.t * 3) % 2;
  }

  sprite(name: string): MapSprite | null {
    return this.map?.sprites[name] ?? null;
  }

  /** Las paradas de las zonas que aún no se conocen van en silueta con «?»; la del Rey, a la vista: es la meta. */
  stopSprite(boss: string): MapSprite | null {
    if (!this.map) return null;
    const name = paperStopSprite(boss, boss === 'rey', this.map.sprites);
    return name ? this.map.sprites[name] : null;
  }

  url(file: string): string {
    return PackAssetsService.url(PackAssetsService.MAP_BASE, file);
  }
}
