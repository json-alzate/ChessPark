import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, inject, Input, NgZone, OnChanges, OnDestroy, SimpleChanges, ViewChild } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { pause, play, refreshOutline } from 'ionicons/icons';

import { PackCharacter } from '../../models/pack.model';
import { drawCookieArt, drawPixelArt, MILK_BOTTLE_ART, MILK_BOTTLE_PALETTE } from '../../rendering/pixel-art';
import { demoFor, POWER_COUNTER, POWER_GROUND_Y, POWER_STAGE_H, POWER_STAGE_W, PowerFrame, PowerProp } from '../../utils/pack-lab-power.util';
import { frameAt } from '../../utils/pack-lab.util';

/** Pausa entre una vuelta y la siguiente cuando va en bucle (s). */
const LOOP_GAP = 1;
const BRICK = '#c97b4a';
const BRICK_DARK = '#8e4f2a';
const SKY_TOP = '#8fd0f0';
const SKY_BOTTOM = '#dff3e4';
const GRASS = '#6aa84f';
const GRASS_DARK = '#4f8a3b';
const SOIL = '#8a5a2b';

/**
 * Las demos de los **poderes de estrella** del Laboratorio: un escenario pequeño donde el personaje coge la estrella y usa su poder
 * (Nannukk rompe torres y gana galletas; Zack congela los proyectiles y los recoge como copos). Solo enseña: la demo es una función pura del
 * tiempo (`utils/pack-lab-power.util.ts`) y aquí se dibuja en un lienzo con los sprites del `pack.json`. El juego aún no usa estos poderes.
 * Sin ninguna demo para los personajes que haya, enseña un estado vacío. No guarda nada.
 */
@Component({
  selector: 'app-pack-lab-power',
  standalone: true,
  imports: [IonIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="space-y-3" data-testid="lab-power">
      <h3 class="text-xl font-semibold mb-2">{{ 'PACK_LAB.power.title' | transloco }}</h3>

      @if (!demos.length) {
      <div class="rounded-box border border-dashed border-base-content/20 bg-base-100 p-6 text-center" data-testid="lab-power-empty">
        <p class="font-semibold">{{ 'PACK_LAB.power.empty' | transloco }}</p>
      </div>
      } @else {
      <p class="text-sm text-base-content/60">{{ 'PACK_LAB.power.hint' | transloco }}</p>

      <div class="flex flex-wrap gap-2" role="group" [attr.aria-label]="'PACK_LAB.power.choose' | transloco">
        @for (c of demos; track c.id) {
        <button type="button" class="btn h-auto min-h-0 flex-col gap-1 p-1" data-testid="lab-power-character" [attr.data-id]="c.id"
          [class.btn-primary]="c.id === current?.id" [class.btn-ghost]="c.id !== current?.id" [attr.aria-pressed]="c.id === current?.id"
          (click)="choose(c.id)">
          <span class="text-xs font-semibold leading-tight">{{ c.name }}</span>
        </button>
        }
      </div>

      @if (current; as c) {
      <div class="rounded-box border border-base-content/10 bg-base-100 p-3 text-sm" data-testid="lab-power-info">
        <p class="font-bold">{{ 'PACK_LAB.power.demos.' + c.id + '.name' | transloco }}</p>
        <p class="text-base-content/70">{{ 'PACK_LAB.power.demos.' + c.id + '.desc' | transloco }}</p>
      </div>
      }

      <canvas #canvas class="block w-full rounded-box border border-base-content/10 [image-rendering:pixelated]"
        [style.aspect-ratio]="stageW + ' / ' + stageH" [attr.width]="stageW" [attr.height]="stageH" data-testid="lab-power-stage"
        role="img" [attr.aria-label]="'PACK_LAB.power.stage' | transloco"></canvas>

      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="btn btn-primary btn-sm" (click)="restart()" data-testid="lab-power-play">
          <ion-icon name="refresh-outline" aria-hidden="true"></ion-icon>{{ 'PACK_LAB.power.play' | transloco }}
        </button>
        <button type="button" class="btn btn-soft btn-info btn-sm" (click)="togglePause()" data-testid="lab-power-pause">
          <ion-icon [name]="paused ? 'play' : 'pause'" aria-hidden="true"></ion-icon>{{ (paused ? 'PACK_LAB.power.resume' : 'PACK_LAB.power.pause') | transloco }}
        </button>
        <label class="label cursor-pointer gap-2">
          <input type="checkbox" class="toggle toggle-sm toggle-primary" [checked]="loop" (change)="toggleLoop()" data-testid="lab-power-loop" />
          <span class="text-sm">{{ 'PACK_LAB.power.loop' | transloco }}</span>
        </label>
      </div>
      }
    </section>
  `,
})
export class PackLabPowerComponent implements AfterViewInit, OnChanges, OnDestroy {
  private readonly zone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  /** Todos los personajes del manifiesto: se enseñan los que tienen demo. */
  @Input() characters: readonly PackCharacter[] = [];
  /** Dónde está cada archivo de `pack/` (con la versión del manifiesto, para saltarse la caché). */
  @Input() urlOf: (file: string) => string = (file) => file;

  @ViewChild('canvas') canvasRef?: ElementRef<HTMLCanvasElement>;

  readonly stageW = POWER_STAGE_W;
  readonly stageH = POWER_STAGE_H;
  current: PackCharacter | null = null;
  paused = false;
  loop = true;

  private images = new Map<string, HTMLImageElement>();
  private frameRequest: number | null = null;
  /** Tiempo (s) de la demo en curso y marca del último fotograma. */
  private time = 0;
  private lastNow: number | null = null;
  private destroyed = false;

  constructor() {
    addIcons({ pause, play, refreshOutline });
  }

  /** Los personajes que tienen demo de su poder. */
  get demos(): PackCharacter[] {
    return this.characters.filter((c) => demoFor(c.id) !== null);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['characters'] || changes['urlOf']) {
      const demos = this.demos;
      if (!this.current || !demos.some((c) => c.id === this.current?.id)) {
        this.current = demos[0] ?? null;
        this.time = 0;
      }
      this.images.clear();
      this.loadImages();
    }
  }

  ngAfterViewInit(): void {
    this.start();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.frameRequest !== null && typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this.frameRequest);
    this.frameRequest = null;
  }

  choose(id: string): void {
    this.current = this.demos.find((c) => c.id === id) ?? this.current;
    this.time = 0;
    this.loadImages();
    this.cdr.markForCheck();
  }

  restart(): void {
    this.time = 0;
    this.paused = false;
    this.cdr.markForCheck();
  }

  togglePause(): void {
    this.paused = !this.paused;
    this.cdr.markForCheck();
  }

  toggleLoop(): void {
    this.loop = !this.loop;
    this.cdr.markForCheck();
  }

  /** Baja las tiras del personaje elegido (todas: la demo usa `run` y la pose de su poder). */
  private loadImages(): void {
    const c = this.current;
    if (!c || typeof Image === 'undefined') return;
    for (const name of c.animationNames) {
      const file = c.animations[name].file;
      if (this.images.has(file)) continue;
      const image = new Image();
      image.src = this.urlOf(file);
      this.images.set(file, image);
    }
  }

  private start(): void {
    if (typeof requestAnimationFrame === 'undefined') return;
    // Fuera de Angular: el lienzo se repinta solo, sin detección de cambios por fotograma
    this.zone.runOutsideAngular(() => {
      const tick = (now: number) => {
        if (this.destroyed) return;
        const dt = this.lastNow === null ? 0 : Math.min((now - this.lastNow) / 1000, 0.1);
        this.lastNow = now;
        this.step(dt);
        this.frameRequest = requestAnimationFrame(tick);
      };
      this.frameRequest = requestAnimationFrame(tick);
    });
  }

  private step(dt: number): void {
    const c = this.current;
    const demo = c ? demoFor(c.id) : null;
    const canvas = this.canvasRef?.nativeElement;
    if (!c || !demo || !canvas) return;
    if (!this.paused) {
      this.time += dt;
      if (this.time > demo.duration + LOOP_GAP) {
        // Sin bucle se queda en el último cuadro; con bucle vuelve a empezar
        this.time = this.loop ? 0 : demo.duration;
      }
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    this.draw(ctx, c, demo.frame(Math.min(this.time, demo.duration)));
  }

  // ------------------------------------------------------------------------------------ dibujo

  private draw(ctx: CanvasRenderingContext2D, c: PackCharacter, f: PowerFrame): void {
    ctx.imageSmoothingEnabled = false;
    this.drawWorld(ctx, f.scroll);
    // Lo de atrás primero (torres, lanzador, estrella), luego el personaje y delante lo que vuela
    const order: Record<PowerProp['kind'], number> = { tower: 0, thrower: 0, crate: 0, secret: 0, piece: 3, cat: 3, glint: 1, star: 1, dust: 1, swirl: 3, acorn: 3, flake: 3, vapor: 3, debris: 3, splinter: 3, cookie: 4, popup: 5 };
    const sorted = [...f.props].sort((a, b) => order[a.kind] - order[b.kind]);
    sorted.filter((p) => order[p.kind] < 2).forEach((p) => this.drawProp(ctx, p));
    if (f.aura > 0) this.drawAura(ctx, f);
    this.drawHero(ctx, c, f);
    sorted.filter((p) => order[p.kind] >= 2).forEach((p) => this.drawProp(ctx, p));
    this.drawCounter(ctx, f.cookies);
  }

  private drawWorld(ctx: CanvasRenderingContext2D, scroll: number): void {
    const sky = ctx.createLinearGradient(0, 0, 0, POWER_GROUND_Y);
    sky.addColorStop(0, SKY_TOP);
    sky.addColorStop(1, SKY_BOTTOM);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, POWER_STAGE_W, POWER_GROUND_Y);
    ctx.fillStyle = GRASS;
    ctx.fillRect(0, POWER_GROUND_Y, POWER_STAGE_W, 5);
    ctx.fillStyle = SOIL;
    ctx.fillRect(0, POWER_GROUND_Y + 5, POWER_STAGE_W, POWER_STAGE_H - POWER_GROUND_Y - 5);
    // Matitas de hierba que pasan con el suelo
    ctx.fillStyle = GRASS_DARK;
    const off = Math.round(scroll) % 24;
    for (let x = -off; x < POWER_STAGE_W; x += 24) ctx.fillRect(x, POWER_GROUND_Y + 1, 2, 3);
    ctx.fillStyle = '#6b4620';
    for (let x = -((off * 2) % 40); x < POWER_STAGE_W; x += 40) ctx.fillRect(x + 8, POWER_GROUND_Y + 12, 6, 2);
  }

  private drawHero(ctx: CanvasRenderingContext2D, c: PackCharacter, f: PowerFrame): void {
    // Si el personaje no trae la pose, corre
    const anim = c.animations[f.hero.anim] ?? c.animations['run'];
    if (!anim) return;
    const image = this.images.get(anim.file);
    if (!image?.complete || !image.naturalWidth) return;
    const frame = f.hero.frame !== undefined ? Math.min(f.hero.frame, anim.frames - 1) : frameAt(this.time * 1000, anim.fps, anim.frames);
    ctx.drawImage(image, frame * c.cellW, 0, c.cellW, c.cellH, Math.round(f.hero.x - c.cellW / 2), POWER_GROUND_Y + 1 - c.cellH - f.hero.y, c.cellW, c.cellH);
  }

  /** El resplandor de la estrella alrededor del personaje: un halo dorado que late y unas chispas que giran. */
  private drawAura(ctx: CanvasRenderingContext2D, f: PowerFrame): void {
    const pulse = 0.6 + 0.4 * Math.sin(this.time * 9);
    const cx = f.hero.x;
    const cy = POWER_GROUND_Y - 24;
    for (let r = 36; r > 10; r -= 4) {
      ctx.fillStyle = `rgba(255, 215, 90, ${(0.1 + 0.1 * pulse) * f.aura * (1 - (r - 10) / 30)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(255, 240, 160, ${f.aura})`;
    for (let i = 0; i < 5; i++) {
      const a = this.time * 3 + (i * Math.PI * 2) / 5;
      ctx.fillRect(Math.round(cx + Math.cos(a) * 28), Math.round(cy + Math.sin(a) * 22), 3, 3);
    }
  }

  private drawCounter(ctx: CanvasRenderingContext2D, count: number): void {
    drawCookieArt(ctx, POWER_COUNTER.x - 17, POWER_COUNTER.y - 6);
    this.text(ctx, `×${count}`, POWER_COUNTER.x + 3, POWER_COUNTER.y + 4, '#ffffff', 1);
  }

  private text(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, alpha: number): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#2b1a0c';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  private drawProp(ctx: CanvasRenderingContext2D, p: PowerProp): void {
    const g = POWER_GROUND_Y;
    switch (p.kind) {
      case 'star':
        drawPixelArt(ctx, MILK_BOTTLE_ART, MILK_BOTTLE_PALETTE, Math.round(p.x - 4), Math.round(g - p.y - 12 + Math.sin(this.time * 6) * 2));
        break;
      case 'tower': {
        // Tres ladrillos apilados
        for (let i = 0; i < 3; i++) {
          const bx = Math.round(p.x - 7);
          const by = g - 10 * (i + 1);
          ctx.fillStyle = BRICK_DARK;
          ctx.fillRect(bx, by, 14, 10);
          ctx.fillStyle = BRICK;
          ctx.fillRect(bx + 1, by + 1, 12, 8);
          ctx.fillStyle = BRICK_DARK;
          ctx.fillRect(bx + (i % 2 ? 4 : 8), by + 1, 1, 8);
        }
        break;
      }
      case 'debris': {
        const size = 5;
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(g - p.y));
        ctx.rotate(p.turn);
        ctx.fillStyle = BRICK_DARK;
        ctx.fillRect(-size / 2 - 1, -size / 2 - 1, size + 2, size + 2);
        ctx.fillStyle = BRICK;
        ctx.fillRect(-size / 2, -size / 2, size, size);
        ctx.restore();
        break;
      }
      case 'cat': {
        // Un gato naranja corriendo (mira a la derecha): cuerpo, cabeza con orejas, cola en alto y las patas que alternan
        const x = Math.round(p.x);
        const step = Math.floor(p.phase * 14) % 2;
        const dark = '#2b1a0c';
        ctx.fillStyle = dark;
        ctx.fillRect(x - 8, g - 12, 16, 8);
        ctx.fillRect(x + 3, g - 16, 8, 8);
        ctx.fillRect(x - 12, g - 18, 4, 12);
        ctx.fillStyle = '#e8923c';
        ctx.fillRect(x - 7, g - 11, 14, 6);
        ctx.fillRect(x + 4, g - 15, 6, 6);
        ctx.fillRect(x + 4, g - 17, 2, 2);
        ctx.fillRect(x + 8, g - 17, 2, 2);
        ctx.fillRect(x - 11, g - 17, 2, 10);
        ctx.fillStyle = '#fff3dc';
        ctx.fillRect(x - 2, g - 7, 6, 2);
        ctx.fillRect(x + 8, g - 12, 2, 2);
        ctx.fillStyle = dark;
        ctx.fillRect(x + 8, g - 14, 1, 1);
        ctx.fillRect(x - 7 + step * 2, g - 5, 3, 5);
        ctx.fillRect(x + 4 - step * 2, g - 5, 3, 5);
        break;
      }
      case 'piece': {
        // Una pieza del Rey de las Sombras, en violeta, con su silueta de ajedrez (pocos píxeles: se lee por la forma)
        const tall = p.type === 'queen' || p.type === 'king' ? 22 : p.type === 'pawn' ? 12 : 16;
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(g - p.y - tall / 2));
        if (p.turn) ctx.rotate(p.turn);
        if (p.flee) ctx.scale(-1, 1);
        const top = -tall / 2;
        const shape = (inset: number, color: string) => {
          ctx.fillStyle = color;
          const i = inset;
          // Base y cuerpo
          ctx.fillRect(-6 + i, tall / 2 - 3 + i, 12 - 2 * i, 3 - i);
          ctx.fillRect(-4 + i, top + tall * 0.45 + i, 8 - 2 * i, tall * 0.55 - 3);
          switch (p.type) {
            case 'pawn':
              ctx.beginPath();
              ctx.arc(0, top + 3.5, 3.5 - i, 0, Math.PI * 2);
              ctx.fill();
              break;
            case 'bishop':
              ctx.beginPath();
              ctx.ellipse(0, top + 5, 3.5 - i, 5 - i, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillRect(-1 + i, top - 1 + i, 2 - 2 * i || 1, 2);
              break;
            case 'knight':
              ctx.fillRect(-4 + i, top + i, 6 - 2 * i, 8 - i);
              ctx.fillRect(-4 + i, top + 3 + i, 9 - 2 * i, 4 - i);
              ctx.fillRect(-3 + i, top - 2 + i, 2, 3);
              break;
            case 'queen':
              // Corona de tres puntas con perlitas sobre una banda ancha: no se confunde con la torre (almenas cuadradas)
              ctx.fillRect(-6 + i, top + 5 + i, 12 - 2 * i, 4 - i);
              ctx.fillRect(-5 + i, top + 2 + i, 2 - i || 1, 4);
              ctx.fillRect(-1 + i, top + i, 2 - i || 1, 6);
              ctx.fillRect(3 + i, top + 2 + i, 2 - i || 1, 4);
              if (!i) {
                ctx.fillRect(-6, top, 3, 2);
                ctx.fillRect(-1.5, top - 2, 3, 2);
                ctx.fillRect(3, top, 3, 2);
              }
              break;
            case 'king':
              ctx.fillRect(-5 + i, top + 4 + i, 10 - 2 * i, 6 - i);
              ctx.fillRect(-1 + i, top - 2 + i, 2 - i || 1, 6);
              ctx.fillRect(-3 + i, top + i, 6 - 2 * i, 2 - i || 1);
              break;
          }
        };
        shape(0, '#2a1a4a');
        shape(1, '#7a5cc8');
        // Los ojitos: miran al frente, o se asustan (más abiertos) al huir
        ctx.fillStyle = '#ffffff';
        const ey = top + (p.type === 'pawn' ? 2 : 4);
        ctx.fillRect(-2, ey, 1, p.flee ? 2 : 1);
        ctx.fillRect(1, ey, 1, p.flee ? 2 : 1);
        ctx.restore();
        break;
      }
      case 'crate': {
        // Una cajita de madera con su cruz
        const x = Math.round(p.x - 6);
        ctx.fillStyle = '#4a2a12';
        ctx.fillRect(x, g - 12, 12, 12);
        ctx.fillStyle = '#b97a3e';
        ctx.fillRect(x + 1, g - 11, 10, 10);
        ctx.fillStyle = '#7a4a22';
        for (let k = 0; k < 10; k++) {
          ctx.fillRect(x + 1 + k, g - 11 + k, 1, 1);
          ctx.fillRect(x + 10 - k, g - 11 + k, 1, 1);
        }
        ctx.fillRect(x + 1, g - 7, 10, 1);
        break;
      }
      case 'splinter': {
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(g - p.y));
        ctx.rotate(p.turn);
        ctx.fillStyle = '#4a2a12';
        ctx.fillRect(-3, -1.5, 6, 3);
        ctx.fillStyle = '#b97a3e';
        ctx.fillRect(-2, -0.5, 4, 1);
        ctx.restore();
        break;
      }
      case 'secret': {
        // Un bloque secreto: solo su contorno punteado mientras suena, y macizo (con su marca) cuando ya se oyó
        if (p.shown <= 0) break;
        const x = Math.round(p.x - 7);
        const y = Math.round(g - p.y - 7);
        ctx.save();
        ctx.globalAlpha = p.open ? 1 : 0.35 + 0.65 * p.shown;
        if (p.open) {
          ctx.fillStyle = '#5a3a1a';
          ctx.fillRect(x, y, 14, 14);
          ctx.fillStyle = '#9c6a3a';
          ctx.fillRect(x + 1, y + 1, 12, 12);
          ctx.fillStyle = '#5a3a1a';
          ctx.fillRect(x + 3, y + 3, 8, 8);
        } else {
          ctx.fillStyle = '#f2c14e';
          for (let k = 0; k < 14; k += 2) {
            ctx.fillRect(x + k, y, 1, 1);
            ctx.fillRect(x + k, y + 13, 1, 1);
            ctx.fillRect(x, y + k, 1, 1);
            ctx.fillRect(x + 13, y + k, 1, 1);
          }
          ctx.fillStyle = `rgba(242, 193, 78, ${0.25 * p.shown})`;
          ctx.fillRect(x + 1, y + 1, 12, 12);
        }
        ctx.restore();
        // Las ondas de su sonido, que se abren hacia fuera
        if (p.rings >= 0) {
          const r = 8 + p.rings * 22;
          ctx.strokeStyle = `rgba(255, 240, 200, ${1 - p.rings / 0.6})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(p.x, g - p.y, r, Math.PI * 0.6, Math.PI * 1.4);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(p.x, g - p.y, r, -Math.PI * 0.4, Math.PI * 0.4);
          ctx.stroke();
        }
        break;
      }
      case 'swirl': {
        // El remolino de Tormenta: anillos de viento que giran alrededor de ella
        for (let k = 0; k < 3; k++) {
          const y = g - 6 - k * 12;
          const w = 22 - k * 3;
          const a = p.phase * 10 + k;
          ctx.fillStyle = 'rgba(235, 245, 255, 0.85)';
          for (let j = 0; j < 6; j++) {
            const ang = a + (j * Math.PI) / 3;
            ctx.fillRect(Math.round(p.x + Math.cos(ang) * w), Math.round(y + Math.sin(ang) * 3), 3, 1);
          }
        }
        break;
      }
      case 'glint': {
        // Una galleta enterrada: un brillo que late sobre un parche de tierra removida
        const x = Math.round(p.x);
        const pulse = 0.6 + 0.4 * Math.sin(this.time * 8 + p.x);
        ctx.fillStyle = '#6b4620';
        ctx.fillRect(x - 4, g, 9, 2);
        ctx.fillStyle = `rgba(255, 243, 176, ${pulse})`;
        ctx.fillRect(x - 2, g - 6, 5, 1);
        ctx.fillRect(x, g - 8, 1, 5);
        ctx.fillRect(x - 1, g - 7, 3, 3);
        break;
      }
      case 'dust': {
        const r = 3 + p.phase * 14;
        ctx.fillStyle = `rgba(228, 223, 210, ${0.7 * (1 - p.phase / 0.5)})`;
        for (const dx of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(p.x + dx * r, g - p.y - 2, r * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'thrower': {
        // Una pieza violeta (como las súbditas del Rey de las Sombras): se inclina hacia atrás antes de tirar
        const lean = Math.round(p.wind * 3);
        const x = Math.round(p.x);
        ctx.fillStyle = '#3f2a6b';
        ctx.fillRect(x - 8, g - 4, 16, 4);
        ctx.fillRect(x - 6 + lean, g - 16, 12, 12);
        ctx.beginPath();
        ctx.arc(x + lean, g - 21, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7a5cc8';
        ctx.fillRect(x - 5, g - 3, 14, 2);
        ctx.fillRect(x - 4 + lean, g - 15, 10, 10);
        ctx.beginPath();
        ctx.arc(x + lean, g - 21, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 3 + lean, g - 22, 2, 2);
        ctx.fillRect(x + 1 + lean, g - 22, 2, 2);
        break;
      }
      case 'acorn': {
        const x = Math.round(p.x);
        const y = Math.round(g - p.y);
        ctx.fillStyle = '#2b1a0c';
        ctx.fillRect(x - 4, y - 4, 8, 8);
        ctx.fillStyle = '#b8793a';
        ctx.fillRect(x - 3, y - 2, 6, 5);
        ctx.fillStyle = '#6b3d1e';
        ctx.fillRect(x - 3, y - 3, 6, 2);
        break;
      }
      case 'flake': {
        // Un copo de nieve: una cruz blanca con borde azul, que gira un poco
        const x = Math.round(p.x);
        const y = Math.round(g - p.y);
        ctx.fillStyle = '#8fd0f5';
        ctx.fillRect(x - 4, y - 1, 9, 3);
        ctx.fillRect(x - 1, y - 4, 3, 9);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 3, y, 7, 1);
        ctx.fillRect(x, y - 3, 1, 7);
        ctx.fillRect(x - 2, y - 2, 1, 1);
        ctx.fillRect(x + 2, y + 2, 1, 1);
        break;
      }
      case 'vapor': {
        // El aliento helado: nubecitas pálidas con borde azul (para que se vean sobre el cielo claro)
        for (let i = 0; i < 3; i++) {
          const r = (2.5 + i * 1.5) * p.size;
          const x = p.x - (2 - i) * 5 * p.size;
          ctx.fillStyle = '#8fd0f5';
          ctx.beginPath();
          ctx.arc(x, g - p.y - i, r + 1, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 3; i++) {
          const r = (2.5 + i * 1.5) * p.size;
          const x = p.x - (2 - i) * 5 * p.size;
          ctx.fillStyle = '#e6f6ff';
          ctx.beginPath();
          ctx.arc(x, g - p.y - i, r, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'cookie':
        drawCookieArt(ctx, Math.round(p.x - 7), Math.round(p.y - 5));
        break;
      case 'popup':
        this.text(ctx, p.text, Math.round(p.x - 8), Math.round(g - p.y), '#ffd24a', p.alpha);
        break;
    }
  }
}
