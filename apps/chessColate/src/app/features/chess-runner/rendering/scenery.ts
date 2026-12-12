/**
 * El escenario del Chess Runner: cielo, nubes, horizonte, colinas, el tono y los efectos de cada mundo y el suelo de
 * tablero. Lo comparten la carrera y las escenas de la historia, así que no sabe de estados de juego: recibe lo justo
 * para dibujar un instante (cuánto ha avanzado el suelo, el reloj, el mundo y, si lo hay, el fondo de la zona del mapa).
 *
 * Con el fondo de una zona (`backdrop`, de `runner-zones/zones.json`) el cielo, la lejanía, lo cercano y el borde de tierra son
 * los de esa zona (sin colinas ni horizonte de piezas); sin él, o si a la zona le faltan capas, el escenario de siempre.
 * Todo son `drawImage` de tiras ya cargadas: nada se calcula píxel a píxel en cada fotograma.
 */

import { RUNNER_CANVAS_HEIGHT, SKY_EXTRA } from '../config/runner.config';
import { RunnerWorld } from '../campaign/runner-curriculum';
import { RunnerSprite, RunnerZoneBackdrop, RunnerZoneLayer } from '../services/runner-sprites.service';

export type Sprites = ReadonlyMap<string, RunnerSprite>;

/** Alto del lienzo lógico (el ancho depende de la pantalla; el alto es fijo). */
export const RUNNER_HEIGHT = RUNNER_CANVAS_HEIGHT;
/** Borde de arriba del tablero que hace de suelo (bajado `SKY_EXTRA` para dar más cielo). */
export const GROUND_Y = 142 + SKY_EXTRA;
/** Donde apoyan los pies del perrito y la base de las piezas: en mitad de las casillas. */
export const FEET_Y = GROUND_Y + 8;

const FLOOR_TILE_H = 20;
const WOOD = '#3a2418';

/** Lo que hace falta saber de un instante para dibujar el escenario. */
export interface SceneryView {
  width: number;
  /** Lo que ha pasado el suelo desde el principio, en píxeles (mueve el paralaje). */
  distance: number;
  /** Segundos: mueve lo que se anima solo (estrellas, niebla, lluvia). */
  time: number;
  world: RunnerWorld;
  /** El fondo de la zona del mapa en la que se corre; sin él (o sin capas), el escenario de siempre. */
  backdrop?: RunnerZoneBackdrop | null;
}

/** Cómo se tiñe el escenario en cada mundo: el color por encima del cielo y las colinas. */
export const WORLD_TINT: Record<RunnerWorld, string | null> = {
  day: null,
  sunset: 'rgba(255, 130, 50, 0.26)',
  night: 'rgba(12, 20, 70, 0.58)',
  mist: 'rgba(150, 170, 190, 0.42)',
  dawn: 'rgba(255, 120, 175, 0.22)',
  storm: 'rgba(70, 20, 40, 0.55)',
};

/**
 * Con fondo de zona el tono del mundo va más suave: la zona ya trae su propia oscuridad (la del mapa) y con el tono entero las
 * zonas oscuras se emborronarían. La niebla, más aún: su tono es claro y aclararía la sabana por encima de las zonas anteriores
 * (la rampa de oscuridad la comprueba `tools/stream-assets/test_runner_zones.py` con estos mismos valores).
 */
export const ZONE_TINT_ALPHA: Partial<Record<RunnerWorld, number>> = { mist: 0.15 };
const ZONE_TINT_DEFAULT = 0.6;

/** Estrellas del mundo de noche: (x relativa al ancho, y), fijas. */
const STARS: [number, number][] = [
  [0.08, 14], [0.2, 38], [0.33, 10], [0.45, 26], [0.58, 12], [0.7, 40], [0.82, 20], [0.93, 34], [0.15, 56], [0.62, 52],
];

/** Un disco de píxeles: sol o luna. */
function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, color: string): void {
  ctx.fillStyle = color;
  for (let dy = -radius; dy <= radius; dy++) {
    const half = Math.floor(Math.sqrt(radius * radius - dy * dy));
    ctx.fillRect(Math.round(cx - half), Math.round(cy + dy), half * 2 + 1, 1);
  }
}

/** El astro de cada mundo, detrás de las colinas: sol de día, sol grande y bajo al atardecer, luna de noche, sol que sale al amanecer. */
function drawCelestial(ctx: CanvasRenderingContext2D, view: SceneryView): void {
  const { width, world } = view;
  switch (world) {
    case 'day':
      disc(ctx, width - 30, 30, 11, 'rgba(255, 236, 160, 0.30)');
      disc(ctx, width - 30, 30, 7, '#ffe27a');
      break;
    case 'sunset':
      disc(ctx, width * 0.7, GROUND_Y - 34, 16, 'rgba(255, 150, 60, 0.35)');
      disc(ctx, width * 0.7, GROUND_Y - 34, 11, '#ff9a3c');
      break;
    case 'night': {
      // La luna: un disco claro con su halo y un par de cráteres
      const cx = Math.round(width * 0.8);
      disc(ctx, cx, 28, 13, 'rgba(244, 241, 208, 0.18)');
      disc(ctx, cx, 28, 9, '#f4f1d0');
      ctx.fillStyle = '#d9d5ad';
      ctx.fillRect(cx - 4, 25, 3, 2);
      ctx.fillRect(cx + 2, 30, 3, 3);
      ctx.fillRect(cx - 1, 33, 2, 1);
      break;
    }
    case 'dawn':
      disc(ctx, width * 0.32, GROUND_Y - 6, 18, 'rgba(255, 190, 150, 0.30)');
      disc(ctx, width * 0.32, GROUND_Y - 6, 11, '#ffd1a1');
      break;
    default:
      break;
  }
}

/** Efectos que pasan por delante de las colinas: estrellas, niebla y lluvia con relámpagos (`soft`: bancos de niebla más tenues). */
function drawWeather(ctx: CanvasRenderingContext2D, view: SceneryView, soft = false): void {
  const { width, world, time, distance } = view;
  if (world === 'night' || world === 'storm') {
    STARS.forEach(([x, y], index) => {
      const twinkle = Math.floor(time * 2 + index) % 3 === 0;
      ctx.fillStyle = twinkle ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.95)';
      ctx.fillRect(Math.round(x * width), y, 1, 1);
    });
  }
  if (world === 'mist') {
    // Bandas de niebla que se desplazan despacio, a distintas alturas
    ctx.fillStyle = soft ? 'rgba(232, 238, 245, 0.15)' : 'rgba(232, 238, 245, 0.24)';
    [GROUND_Y - 46, GROUND_Y - 30, GROUND_Y - 14].forEach((y, i) => {
      const drift = ((distance * (0.04 + i * 0.015) + i * 70) % (width + 120)) - 60;
      ctx.fillRect(Math.round(width - drift - 140), y, 140, 7);
      ctx.fillRect(Math.round(-drift), y + 3, 120, 6);
    });
  }
  if (world === 'storm') {
    // Lluvia en diagonal y, de vez en cuando, un relámpago que ilumina todo un instante
    ctx.fillStyle = 'rgba(190, 200, 230, 0.5)';
    for (let i = 0; i < 18; i++) {
      const fall = (time * 160 + i * 53) % (GROUND_Y + 10);
      const x = Math.round(((i * 37 + time * -40) % width + width) % width);
      ctx.fillRect(x, Math.round(fall), 1, 5);
    }
    if (Math.floor(time * 10) % 47 === 0) {
      ctx.fillStyle = 'rgba(255, 250, 220, 0.30)';
      ctx.fillRect(0, 0, width, GROUND_Y + 6);
    }
  }
}

/** Una capa de la zona: su tile repetido a lo ancho, desplazado con su paralaje. */
function drawZoneLayer(ctx: CanvasRenderingContext2D, layer: RunnerZoneLayer, width: number, distance: number): void {
  const offset = Math.floor(distance * layer.speed) % layer.w;
  // Las capas se pintaron para el lienzo de antes: bajan `SKY_EXTRA` y el cielo se estira por arriba para llenar lo que se gana
  const sky = layer.name === 'sky';
  const y = sky ? layer.y : layer.y + SKY_EXTRA;
  for (let x = -offset; x < width; x += layer.w) {
    if (sky && layer.h > 0) {
      ctx.drawImage(layer.image, 0, 0, layer.w, layer.h, x, y, layer.w, layer.h + SKY_EXTRA);
    } else {
      ctx.drawImage(layer.image, x, y);
    }
  }
}

/** Las nubes del escenario, que avanzan lento. */
function drawClouds(ctx: CanvasRenderingContext2D, sprites: Sprites, width: number, distance: number): void {
  const clouds: [string, number, number][] = [['scene-cloud-0', 20 + SKY_EXTRA / 2, 0.06], ['scene-cloud-1', 52 + SKY_EXTRA, 0.1]];
  for (const [name, y, speed] of clouds) {
    const cloud = sprites.get(name);
    if (cloud) {
      const span = width + cloud.frameW * 2;
      const x = ((((distance * speed + (name === 'scene-cloud-1' ? 120 : 0)) % span) + span) % span);
      ctx.drawImage(cloud.image, Math.round(width - x), y);
    }
  }
}

/** El tono del mundo sobre todo lo de detrás (`alpha` lo suaviza). */
function drawTint(ctx: CanvasRenderingContext2D, view: SceneryView, alpha: number): void {
  const tint = WORLD_TINT[view.world];
  if (!tint) {
    return;
  }
  const previous = ctx.globalAlpha;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, view.width, GROUND_Y + 6);
  ctx.globalAlpha = previous;
}

/**
 * El fondo de una zona: sus capas en orden y, justo detrás del cielo, el astro y las nubes (si las tiene); encima, el tono del
 * mundo (suave) y su clima. El cielo va primero (lo comprueba `RunnerSpritesService` al cargar).
 */
function drawZoneScenery(ctx: CanvasRenderingContext2D, sprites: Sprites, view: SceneryView, backdrop: RunnerZoneBackdrop): void {
  const { width, distance } = view;
  for (const layer of backdrop.layers) {
    drawZoneLayer(ctx, layer, width, distance);
    if (layer.name === 'sky') {
      drawCelestial(ctx, view);
      if (backdrop.clouds) {
        drawClouds(ctx, sprites, width, distance);
      }
    }
  }
  drawTint(ctx, view, ZONE_TINT_ALPHA[view.world] ?? ZONE_TINT_DEFAULT);
  drawWeather(ctx, view, true);
}

/** Cielo, astro, nubes, horizonte, colinas, el tono del mundo y su clima: todo lo que va detrás de lo que juega. */
export function drawScenery(ctx: CanvasRenderingContext2D, sprites: Sprites, view: SceneryView): void {
  if (view.backdrop && view.backdrop.layers.length > 0) {
    drawZoneScenery(ctx, sprites, view, view.backdrop);
    return;
  }
  const { width, distance } = view;
  const sky = sprites.get('scene-sky');
  if (sky) {
    // La tira del cielo es de 4 px de ancho: se estira (todas sus columnas son iguales)
    ctx.drawImage(sky.image, 0, 0, sky.frameW, sky.frameH, 0, 0, width, GROUND_Y + 6);
  }
  drawCelestial(ctx, view);

  // Las nubes avanzan lento y las colinas algo más: el paralaje da sensación de profundidad
  drawClouds(ctx, sprites, width, distance);

  // Un horizonte de piezas de ajedrez gigantes, muy lejos (lo que más tarda en pasar)
  const skyline = sprites.get('scene-skyline');
  if (skyline) {
    const offset = (distance * 0.1) % skyline.frameW;
    for (let x = -offset; x < width; x += skyline.frameW) {
      ctx.drawImage(skyline.image, Math.round(x), GROUND_Y - skyline.frameH + 14);
    }
  }

  const hills = sprites.get('scene-hills');
  if (hills) {
    const offset = (distance * 0.25) % hills.frameW;
    for (let x = -offset; x < width; x += hills.frameW) {
      ctx.drawImage(hills.image, Math.round(x), GROUND_Y - hills.frameH + 6);
    }
  }

  drawTint(ctx, view, 1);
  drawWeather(ctx, view);
}

/** El suelo de tablero, que pasa con la carrera, y la madera de debajo. */
export function drawGround(ctx: CanvasRenderingContext2D, sprites: Sprites, width: number, distance: number): void {
  const floor = sprites.get('scene-floor');
  if (!floor) {
    return;
  }
  const offset = distance % floor.frameW;
  for (let x = -offset; x < width; x += floor.frameW) {
    ctx.drawImage(floor.image, Math.round(x), GROUND_Y);
  }
  ctx.fillStyle = WOOD;
  ctx.fillRect(0, GROUND_Y + FLOOR_TILE_H, width, RUNNER_HEIGHT - GROUND_Y - FLOOR_TILE_H);
}
