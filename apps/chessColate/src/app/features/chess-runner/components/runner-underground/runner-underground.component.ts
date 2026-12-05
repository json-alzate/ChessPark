import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, inject, Input, NgZone, OnDestroy, ViewChild } from '@angular/core';

import { logicalWidth, runnerScale } from '../../utils/runner-input.util';

/** Lo que mide como mucho el lienzo de la carrera (el mismo `maxWidth`): el subsuelo va justo debajo y del mismo ancho. */
const MAX_WIDTH = 720;
/** Dónde están los hallazgos del subsuelo (`underground.json` y sus tiras). */
export const UNDERGROUND_BASE = 'assets/images/underground/';
const BASE = UNDERGROUND_BASE;
/** Cada cuántos px de camino puede haber un hallazgo, y la probabilidad (de 100) de que lo haya. */
const SEGMENT = 520;
const FIND_CHANCE = 50;
/** Los hallazgos van en esta franja de arriba (px lógicos): en cualquier pantalla se ven enteros. */
const FIND_BAND = 64;
/** El color de la tierra de debajo del suelo de la carrera: el subsuelo empieza con él para que no se note la junta. */
const TOP_SOIL = '#3a2418';

/** Las capas de tierra de cada zona (de arriba abajo): el Cañón, rojiza; la Sabana, ocre; el Pantano, verdosa; la Guarida, violeta. */
const STRATA: Readonly<Record<number, readonly string[]>> = {
  0: [TOP_SOIL, '#55361f', '#4a2f1b', '#3d2716', '#2f1e11'],
  4: [TOP_SOIL, '#6a2e1e', '#5a281a', '#4a2116', '#3a1a11'],
  5: [TOP_SOIL, '#6a4a22', '#5a3f1d', '#4a3418', '#3a2912'],
  6: [TOP_SOIL, '#2f3a2a', '#283224', '#212a1e', '#1a2118'],
  7: [TOP_SOIL, '#3e2c48', '#35263e', '#2c2034', '#22192a'],
};
/** Lo que puede aparecer, con su peso: los huesos y fósiles, más a menudo; los tesoros y las cosas raras, de vez en cuando. */
export const UNDERGROUND_FINDS: readonly (readonly [string, number])[] = [
  ['dino', 3],
  ['brachio', 3],
  ['lazy-skeleton', 3],
  ['dog-bone', 3],
  ['skull-worm', 3],
  ['pirate-chest', 2],
  ['amphora', 2],
  ['knight-armor', 2],
  ['king-statue', 2],
  ['bottle', 2],
  ['anchor', 1],
];
const FINDS = UNDERGROUND_FINDS;
const FIND_TOTAL = FINDS.reduce((sum, [, w]) => sum + w, 0);

interface FindSprite {
  image: HTMLImageElement;
  frameW: number;
  frameH: number;
  frames: number;
  fps: number;
}

/** Un número pseudoaleatorio estable para cada trozo del camino (el subsuelo es siempre el mismo al pasar por el mismo sitio). */
function hash(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * El subsuelo de la carrera: una franja de tierra debajo del suelo (menor que la carrera: su alto lo pone la página). Va en capas de colores de la
 * zona, con piedritas y raíces, y se desplaza con el suelo (`source.distance`); de vez en cuando asoma algo enterrado (el esqueleto de un
 * T-rex o de un dinosaurio de cuello largo, un esqueleto que descansa, un cofre pirata, el yelmo de un caballero…,
 * `tools/stream-assets/export_underground.py`). Solo pinta; los
 * toques siguen siendo saltos (el lienzo no los recoge).
 */
@Component({
  selector: 'app-runner-underground',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full overflow-hidden' },
  template: `<canvas #canvas class="pointer-events-none mx-auto block" style="image-rendering: pixelated" aria-hidden="true" data-testid="underground"></canvas>`,
})
export class RunnerUndergroundComponent implements AfterViewInit, OnDestroy {
  private readonly zone = inject(NgZone);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  /** De dónde sale lo recorrido (el lienzo de la carrera). */
  @Input() source: { distance: number; displayScale?: number } | null = null;
  /** La zona del nivel (el color de la tierra); sin ella, la del Bosque. */
  @Input() levelZone: number | null = null;

  private sprites = new Map<string, FindSprite>();
  private frameRequest = 0;
  private destroyed = false;
  private resizeObserver: ResizeObserver | null = null;
  private width = 0;
  private height = 0;
  private scale = 1;
  /** A qué escala se enseña: la del lienzo de la carrera cuando ya la tiene (se encoge si a lo alto no cabe). */
  private shown = 1;
  private lastDistance = -1;
  private lastTick = -1;
  private readonly started = typeof performance !== 'undefined' ? performance.now() : 0;

  ngAfterViewInit(): void {
    void this.loadFinds();
    this.layout();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.layout());
      this.resizeObserver.observe(this.host.nativeElement);
    }
    this.zone.runOutsideAngular(() => {
      const loop = () => {
        if (this.destroyed) return;
        this.draw();
        this.frameRequest = requestAnimationFrame(loop);
      };
      this.frameRequest = requestAnimationFrame(loop);
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameRequest);
    this.resizeObserver?.disconnect();
  }

  private async loadFinds(): Promise<void> {
    try {
      const response = await fetch(`${BASE}underground.json`);
      if (!response.ok) return;
      const manifest = (await response.json()) as { finds: Record<string, { file: string; frameW: number; frameH: number; frames: number; fps: number }> };
      await Promise.all(
        Object.entries(manifest.finds).map(
          ([name, f]) =>
            new Promise<void>((resolve) => {
              const image = new Image();
              image.onload = () => {
                this.sprites.set(name, { image, frameW: f.frameW, frameH: f.frameH, frames: f.frames, fps: f.fps });
                this.lastDistance = -1;
                resolve();
              };
              image.onerror = () => resolve();
              image.src = `${BASE}${f.file}`;
            }),
        ),
      );
    } catch {
      // sin hallazgos queda la tierra sola
    }
  }

  /** El mismo ancho y la misma escala que el lienzo de la carrera; de alto, todo lo que queda debajo. */
  private layout(): void {
    const host = this.host.nativeElement;
    const available = Math.min(host.clientWidth || 360, MAX_WIDTH);
    this.scale = runnerScale(available);
    this.width = logicalWidth(available);
    this.shown = this.source?.displayScale || this.scale;
    this.height = Math.max(24, Math.floor((host.clientHeight || 160) / this.shown));
    const density = Math.max(1, Math.round(window.devicePixelRatio || 1));
    const canvas = this.canvasRef.nativeElement;
    canvas.style.width = `${this.width * this.shown}px`;
    canvas.style.height = `${this.height * this.shown}px`;
    canvas.width = this.width * this.scale * density;
    canvas.height = this.height * this.scale * density;
    canvas.getContext('2d')?.setTransform(this.scale * density, 0, 0, this.scale * density, 0, 0);
    this.lastDistance = -1;
  }

  private draw(): void {
    const ctx = this.canvasRef.nativeElement.getContext('2d');
    if (!ctx || this.width <= 0) return;
    // El lienzo de la carrera se midió (o se encogió) después: misma escala que él
    if ((this.source?.displayScale || this.scale) !== this.shown) this.layout();
    const distance = Math.round(this.source?.distance ?? 0);
    const now = (typeof performance !== 'undefined' ? performance.now() : 0) - this.started;
    const tick = Math.floor(now / 125);
    if (distance === this.lastDistance && tick === this.lastTick) return;
    this.lastDistance = distance;
    this.lastTick = tick;
    const { width: w, height: h } = this;
    ctx.imageSmoothingEnabled = false;
    const strata = STRATA[this.levelZone ?? 0] ?? STRATA[0];

    // 1. las capas de tierra, con bordes ondulados (cada columna, su altura de capa)
    const depths = [0, 8, 30, 64, 112];
    for (let x = 0; x < w; x++) {
      const wx = x + distance;
      let y0 = 0;
      for (let i = 0; i < strata.length; i++) {
        const next =
          i + 1 < depths.length
            ? Math.round(depths[i + 1] + 3 * Math.sin(wx * 0.045 + i * 1.7) + 2 * Math.sin(wx * 0.11 + i * 2.3))
            : h;
        const y1 = Math.min(h, Math.max(y0, next));
        ctx.fillStyle = strata[i];
        ctx.fillRect(x, y0, 1, y1 - y0);
        // el borde de la capa: una línea oscura y, encima, un píxel de la de arriba cada dos columnas (se lee como estratos)
        if (i > 0 && y0 < h) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
          ctx.fillRect(x, y0, 1, 1);
          if ((wx & 1) === 0 && y0 > 0) {
            ctx.fillStyle = strata[i - 1];
            ctx.fillRect(x, y0 + 1, 1, 1);
          }
        }
        y0 = y1;
        if (y0 >= h) break;
      }
    }

    // 2. piedritas y motas
    const tile = 8;
    for (let t = Math.floor(distance / tile) - 1; t <= Math.floor((distance + w) / tile) + 1; t++) {
      const r = hash(t);
      const x = t * tile - distance + (r % tile);
      const y = 4 + ((r >>> 5) % Math.max(1, h - 8));
      ctx.fillStyle = (r >>> 3) % 3 === 0 ? 'rgba(255, 220, 170, 0.22)' : 'rgba(0, 0, 0, 0.3)';
      ctx.fillRect(x, y, (r >>> 9) % 3 === 0 ? 2 : 1, 1);
      if ((r >>> 12) % 4 === 0) {
        // una piedra con su brillo
        const py = 10 + ((r >>> 14) % Math.max(1, h - 20));
        ctx.fillStyle = '#6a5a4c';
        ctx.fillRect(x + 3, py, 4, 3);
        ctx.fillStyle = '#8a7a68';
        ctx.fillRect(x + 3, py, 2, 1);
      }
    }

    // 3. raíces que cuelgan del suelo
    for (let t = Math.floor(distance / 30) - 1; t <= Math.floor((distance + w) / 30) + 1; t++) {
      const r = hash(t * 31 + 7);
      if (r % 2 !== 0) continue;
      const x = t * 30 - distance + (r % 24);
      const len = 6 + ((r >>> 4) % 12);
      ctx.fillStyle = '#7a5232';
      ctx.fillRect(x, 0, 2, Math.ceil(len / 2));
      ctx.fillRect(x, 0, 1, len);
      ctx.fillRect(x + 1, Math.floor(len / 2), 3, 1);
      ctx.fillRect(x + 4, Math.floor(len / 2) + 1, 1, 4);
      ctx.fillStyle = '#9a6a42';
      ctx.fillRect(x, 0, 1, Math.ceil(len / 3));
    }

    // 4. los hallazgos: uno de vez en cuando, siempre el mismo en el mismo sitio del camino
    for (let seg = Math.floor(distance / SEGMENT) - 1; seg <= Math.floor((distance + w) / SEGMENT) + 1; seg++) {
      if (seg < 0) continue;
      const r = hash(seg * 7919 + 13);
      if (r % 100 >= FIND_CHANCE) continue;
      let pick = (r >>> 7) % FIND_TOTAL;
      let name = FINDS[0][0];
      for (const [find, weight] of FINDS) {
        if (pick < weight) {
          name = find;
          break;
        }
        pick -= weight;
      }
      const sprite = this.sprites.get(name);
      if (!sprite) continue;
      const room = Math.max(0, Math.min(h, FIND_BAND + sprite.frameH) - sprite.frameH - 14);
      const x = seg * SEGMENT - distance + 20 + ((r >>> 13) % (SEGMENT - 60 - sprite.frameW > 0 ? SEGMENT - 60 - sprite.frameW : 1));
      if (x > w || x + sprite.frameW < 0) continue;
      const y = 10 + ((r >>> 19) % Math.max(1, room));
      const frame = Math.floor((now / 1000) * sprite.fps) % sprite.frames;
      ctx.drawImage(sprite.image, frame * sprite.frameW, 0, sprite.frameW, sprite.frameH, x, y, sprite.frameW, sprite.frameH);
    }

    // 5. cuanto más hondo, más oscuro
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
    shade.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
  }
}
