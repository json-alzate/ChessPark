/**
 * El escenario de las escenas de la historia: dibuja un fotograma (`StageFrame`) con el escenario de un mundo, el
 * perrito en una pose y los objetos de la escena. Un fotograma es solo datos, así las escenas se prueban sin dibujar.
 */

import { RunnerPowerId, RunnerWorld } from '../campaign/runner-curriculum';
import { DOG_FRAME_H, DOG_FRAME_W, drawDogGear } from './dog-gear';
import {
  ALERT_ART,
  ALERT_PALETTE,
  artSize,
  BUBBLE_ICONS,
  BubbleIcon,
  COOKIE_ART,
  COOKIE_PALETTE,
  drawPixelArt,
  JAR_ART,
  JAR_PALETTE,
  PEDESTAL_ART,
  PEDESTAL_PALETTE,
  STAR_ART,
  STAR_EMPTY_PALETTE,
  STAR_PALETTE,
} from './pixel-art';
import { drawDoor, DOOR_WIDTH } from './door';
import { POWER_ICONS } from './power-icons';
import { RunnerZoneBackdrop } from '../services/runner-sprites.service';
import { drawGround, drawScenery, FEET_Y, RUNNER_HEIGHT, Sprites } from './scenery';

/** Cómo está el perrito: dormido, quieto atento, corriendo, saltando, aturdido o contento. */
export type StagePose = 'sleep' | 'idle' | 'run' | 'jump' | 'hurt' | 'happy';

export interface StageDog {
  /** Centro del sprite y altura de los pies sobre el suelo. */
  x: number;
  y: number;
  pose: StagePose;
  /** Mira a la izquierda. */
  flip?: boolean;
  scale?: number;
  alpha?: number;
  /** Lo que lleva puesto (solo se ve corriendo o saltando). */
  gear?: readonly RunnerPowerId[];
}

/** Lo que hay en una escena además del perrito. `x` es el centro; `y`, la altura de la base sobre el suelo. */
export type StageProp =
  | { kind: 'pedestal'; x: number }
  | { kind: 'jar'; x: number; y: number; scale?: number; glow?: number; alpha?: number }
  | { kind: 'piece'; key: string; x: number; y: number; scale: number; tint?: 'none' | 'shadow'; eyes?: number; alpha?: number }
  | { kind: 'cookie'; x: number; y: number; alpha?: number; scale?: number }
  | { kind: 'spark'; x: number; y: number; phase: number }
  | { kind: 'alert'; x: number; y: number }
  | { kind: 'star'; x: number; y: number; scale: number; filled: boolean }
  | { kind: 'power'; id: RunnerPowerId; x: number; y: number; scale: number; alpha?: number }
  /** La puerta de un nivel: `x` es su centro, `open` de 0 (cerrada) a 1 (abierta) y `glow` hace latir la cerradura. */
  | { kind: 'door'; x: number; open: number; glow?: number }
  /** Una jaula con alguien dentro (solo se le ven los ojos): `x` es su centro, `y` lo que le falta para caer al suelo y `blink`, si parpadea. */
  | { kind: 'cage'; x: number; y: number; blink?: boolean }
  /** Un globo con dibujitos (la historia no lleva palabras): `x` e `y` son el centro de abajo del globo; `tail` es hacia dónde apunta su colita. */
  | { kind: 'bubble'; x: number; y: number; icons: readonly BubbleIcon[]; tail?: number; alpha?: number };

export interface StageFrame {
  world: RunnerWorld;
  /** Lo que ha pasado el suelo (mueve el paralaje y las patas del perrito si corre). */
  scroll: number;
  dog: StageDog | null;
  props: StageProp[];
  /** Cuánto se oscurece la imagen (de 0 a 1): para entrar y salir de la escena. */
  fade: number;
  /** Un destello blanco (de 0 a 1). */
  flash: number;
}

export interface StageAssets {
  sprites: Sprites;
  /** Las piezas del set del usuario, por clave (`bk`, `wn`…). */
  pieces: ReadonlyMap<string, CanvasImageSource>;
  /** El fondo de la zona del mapa de la escena (la del capítulo); sin él, el escenario de siempre. */
  backdrop?: RunnerZoneBackdrop | null;
  /** La escena la protagoniza otro personaje de la manada (sus tiras ya van en `sprites`): el equipo del perrito no le va. */
  character?: boolean;
}

/** Lado del cuadro con que se dibuja una pieza a escala 1: el mismo que en la carrera. */
const PIECE_SIZE = 30;
const STRIDE_PX = 11;
/** Lo que mide la jaula de las escenas. */
const CAGE_W = 24;
const CAGE_H = 30;

/** Una copia oscurecida (y violeta) de una pieza, para el rey de las sombras y los guardianes. Se guarda para no rehacerla. */
const shadowCache = new WeakMap<object, Map<number, CanvasImageSource>>();

function shadowed(image: CanvasImageSource, size: number): CanvasImageSource {
  const bySize = shadowCache.get(image as object) ?? new Map<number, CanvasImageSource>();
  shadowCache.set(image as object, bySize);
  const cached = bySize.get(size);
  if (cached) {
    return cached;
  }
  let result: CanvasImageSource = image;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(image, 0, 0, size, size);
      // `source-atop` solo pinta donde ya hay pieza: la silueta queda teñida y el fondo, transparente
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(40, 10, 70, 0.78)';
      ctx.fillRect(0, 0, size, size);
      result = canvas;
    }
  } catch {
    result = image;
  }
  bySize.set(size, result);
  return result;
}

/** Desde esta oscuridad de zona (pantano 5, guarida 6) el perrito y las piezas negras llevan un filo claro para no perderse. */
export const RIM_DARKNESS = 5;
const RIM_COLOR = 'rgba(255, 240, 220, 0.45)';
const RIM_OFFSETS: readonly (readonly [number, number])[] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const rimCache = new WeakMap<object, Map<string, CanvasImageSource | null>>();

/**
 * La silueta clara de `image` dibujada a `w`×`h` (para una hoja de sprites, la hoja entera). Se hace una vez y se guarda; sin
 * lienzo (o si falla), `null` y no hay filo.
 */
export function rimSilhouette(image: CanvasImageSource, w: number, h: number): CanvasImageSource | null {
  const key = `${w}x${h}`;
  let bySize = rimCache.get(image as object);
  if (!bySize) {
    bySize = new Map<string, CanvasImageSource | null>();
    rimCache.set(image as object, bySize);
  }
  if (bySize.has(key)) {
    return bySize.get(key) ?? null;
  }
  let result: CanvasImageSource | null = null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(image, 0, 0, w, h);
      // `source-in` deja el color solo donde había dibujo, con su misma forma
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = RIM_COLOR;
      ctx.fillRect(0, 0, w, h);
      result = canvas;
    }
  } catch {
    result = null;
  }
  bySize.set(key, result);
  return result;
}

/** El filo: la silueta (su trozo `sx, sy, sw, sh`) un píxel a cada lado de donde va el dibujo; lo que asoma lo rodea. */
export function drawRim(
  ctx: CanvasRenderingContext2D,
  silhouette: CanvasImageSource,
  source: readonly [number, number, number, number],
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const [sx, sy, sw, sh] = source;
  for (const [ox, oy] of RIM_OFFSETS) {
    ctx.drawImage(silhouette, sx, sy, sw, sh, dx + ox, dy + oy, dw, dh);
  }
}

/** Dibuja el perrito en su pose. */
function drawStageDog(ctx: CanvasRenderingContext2D, assets: StageAssets, dog: StageDog, time: number, scroll: number): void {
  const { sprites } = assets;
  const name = dog.pose === 'sleep' ? 'dog-hurt' : `dog-${dog.pose}`;
  const sprite = sprites.get(name);
  if (!sprite) {
    return;
  }
  // Los personajes muy grandes vienen reducidos, como en la carrera
  const scale = (dog.scale ?? 1) * (sprite.scale ?? 1);
  let frame = 0;
  switch (dog.pose) {
    case 'run':
      frame = Math.floor(scroll / STRIDE_PX) % sprite.frames;
      break;
    case 'jump':
    case 'sleep':
      frame = Math.min(1, sprite.frames - 1);
      break;
    default:
      frame = Math.floor(time * sprite.fps) % sprite.frames;
  }
  // Respirar: dormido, el perrito sube y baja un pelín
  const breathe = dog.pose === 'sleep' ? 1 + Math.sin(time * 2.2) * 0.025 : 1;
  const w = sprite.frameW * scale;
  const h = sprite.frameH * scale * breathe;
  const left = Math.round(dog.x - w / 2);
  const top = Math.round(FEET_Y - dog.y - h);

  ctx.save();
  ctx.globalAlpha = dog.alpha ?? 1;
  if (dog.flip) {
    ctx.translate(Math.round(dog.x * 2), 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(sprite.image, frame * sprite.frameW, 0, sprite.frameW, sprite.frameH, left, top, w, h);
  if (!assets.character && dog.gear && dog.gear.length > 0 && (dog.pose === 'run' || dog.pose === 'jump') && scale === 1) {
    drawDogGear(ctx, dog.gear, left, top, { time, airborne: dog.y > 0 });
  }
  ctx.restore();
}

/**
 * Dibuja una pieza apoyada en el suelo, centrada en `x` y a `y` de altura, de `size` px de lado. Con `shadow` sale como una
 * silueta oscura y violeta, y con `eyes` (de 0 a 1) le brillan dos ojos rojos: así son el rey de las sombras y los guardianes.
 */
export function drawPiece(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  x: number,
  y: number,
  size: number,
  options: { shadow?: boolean; eyes?: number; alpha?: number } = {}
): void {
  const left = Math.round(x - size / 2);
  const top = Math.round(FEET_Y + 2 - y - size);
  ctx.save();
  ctx.globalAlpha = options.alpha ?? 1;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(options.shadow ? shadowed(image, size) : image, left, top, size, size);
  ctx.imageSmoothingEnabled = false;
  if ((options.eyes ?? 0) > 0) {
    // Dos ojos rojos que brillan en la sombra
    ctx.fillStyle = `rgba(255, 60, 60, ${options.eyes})`;
    const eyeY = top + Math.round(size * 0.46);
    const gap = Math.max(2, Math.round(size * 0.13));
    ctx.fillRect(Math.round(x - gap - 1), eyeY, 3, 2);
    ctx.fillRect(Math.round(x + gap - 1), eyeY, 3, 2);
  }
  ctx.restore();
}

/** Un globo blanco de bordes redondos con su colita y los dibujitos en fila. */
function drawBubble(ctx: CanvasRenderingContext2D, prop: Extract<StageProp, { kind: 'bubble' }>): void {
  const icons = prop.icons.map((name) => BUBBLE_ICONS[name]);
  const sizes = icons.map((icon) => artSize(icon.art));
  const gap = 3;
  const pad = 4;
  const inner = sizes.reduce((sum, size) => sum + size.width, 0) + gap * Math.max(0, icons.length - 1);
  const height = Math.max(...sizes.map((size) => size.height)) + pad * 2;
  const width = inner + pad * 2;
  const left = Math.round(prop.x - width / 2);
  const bottom = Math.round(FEET_Y - prop.y);
  const top = bottom - height;
  ctx.save();
  ctx.globalAlpha = prop.alpha ?? 1;
  // Borde oscuro y relleno claro, con las esquinas comidas para que parezca redondo
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(left + 1, top, width - 2, height);
  ctx.fillRect(left, top + 1, width, height - 2);
  ctx.fillStyle = '#fffdf5';
  ctx.fillRect(left + 2, top + 1, width - 4, height - 2);
  ctx.fillRect(left + 1, top + 2, width - 2, height - 4);
  // La colita, hacia el personaje
  const tail = Math.round(prop.tail ?? prop.x);
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(tail - 2, bottom, 5, 1);
  ctx.fillRect(tail - 1, bottom + 1, 3, 1);
  ctx.fillRect(tail, bottom + 2, 1, 1);
  ctx.fillStyle = '#fffdf5';
  ctx.fillRect(tail - 1, bottom - 1, 3, 1);
  ctx.fillRect(tail, bottom, 1, 1);
  let x = left + pad;
  icons.forEach((icon, i) => {
    drawPixelArt(ctx, icon.art, icon.palette, x, top + pad + Math.round((height - pad * 2 - sizes[i].height) / 2));
    x += sizes[i].width + gap;
  });
  ctx.restore();
}

/** Una jaula de madera, por código, con los colores de `map-cage`: fondo oscuro, ojos, barrotes y dos travesaños. */
function drawCage(ctx: CanvasRenderingContext2D, x: number, y: number, blink: boolean): void {
  const left = Math.round(x - CAGE_W / 2);
  const top = Math.round(FEET_Y - y - CAGE_H);
  ctx.fillStyle = 'rgba(20, 14, 10, 0.82)';
  ctx.fillRect(left, top, CAGE_W, CAGE_H);
  if (!blink) {
    ctx.fillStyle = '#fff4d6';
    ctx.fillRect(left + 7, top + 14, 3, 3);
    ctx.fillRect(left + 13, top + 14, 3, 3);
    ctx.fillStyle = '#1a1208';
    ctx.fillRect(left + 8, top + 15, 1, 2);
    ctx.fillRect(left + 14, top + 15, 1, 2);
  }
  ctx.fillStyle = '#8a5a2b';
  for (let bar = 0; bar <= CAGE_W - 2; bar += 5.5) {
    ctx.fillRect(Math.round(left + bar), top, 2, CAGE_H);
  }
  ctx.fillStyle = '#b07a3e';
  ctx.fillRect(left - 1, top, CAGE_W + 2, 3);
  ctx.fillRect(left - 1, top + CAGE_H - 3, CAGE_W + 2, 3);
}

function drawProp(ctx: CanvasRenderingContext2D, assets: StageAssets, prop: StageProp): void {
  switch (prop.kind) {
    case 'cage':
      drawCage(ctx, prop.x, prop.y, prop.blink ?? false);
      break;
    case 'pedestal': {
      const { width, height } = artSize(PEDESTAL_ART);
      drawPixelArt(ctx, PEDESTAL_ART, PEDESTAL_PALETTE, Math.round(prop.x - width / 2), FEET_Y + 4 - height);
      break;
    }
    case 'jar': {
      const scale = prop.scale ?? 1;
      const { width, height } = artSize(JAR_ART);
      const left = Math.round(prop.x - (width * scale) / 2);
      const top = Math.round(FEET_Y - prop.y - height * scale);
      ctx.save();
      ctx.globalAlpha = prop.alpha ?? 1;
      if ((prop.glow ?? 0) > 0) {
        // El halo dorado del frasco: late
        const g = prop.glow ?? 0;
        for (let r = 22; r > 8; r -= 4) {
          ctx.fillStyle = `rgba(255, 215, 90, ${(0.05 + 0.07 * g) * (1 - (r - 8) / 18)})`;
          ctx.beginPath();
          ctx.arc(prop.x, top + (height * scale) / 2, r * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.translate(left, top);
      ctx.scale(scale, scale);
      drawPixelArt(ctx, JAR_ART, JAR_PALETTE, 0, 0);
      ctx.restore();
      break;
    }
    case 'piece': {
      const image = assets.pieces.get(prop.key);
      if (image) {
        drawPiece(ctx, image, prop.x, prop.y, Math.round(PIECE_SIZE * prop.scale), {
          shadow: prop.tint === 'shadow',
          eyes: prop.eyes,
          alpha: prop.alpha,
        });
      }
      break;
    }
    case 'cookie': {
      const scale = prop.scale ?? 1;
      ctx.save();
      ctx.globalAlpha = prop.alpha ?? 1;
      ctx.translate(Math.round(prop.x - (9 * scale) / 2), Math.round(FEET_Y - prop.y - 9 * scale));
      ctx.scale(scale, scale);
      drawPixelArt(ctx, COOKIE_ART, COOKIE_PALETTE, 0, 0);
      ctx.restore();
      break;
    }
    case 'spark': {
      const sprite = assets.sprites.get('fx-spark');
      if (sprite) {
        const frame = Math.floor(prop.phase * sprite.fps) % sprite.frames;
        ctx.drawImage(
          sprite.image,
          frame * sprite.frameW,
          0,
          sprite.frameW,
          sprite.frameH,
          Math.round(prop.x - sprite.frameW / 2),
          Math.round(FEET_Y - prop.y - sprite.frameH / 2),
          sprite.frameW,
          sprite.frameH
        );
      }
      break;
    }
    case 'alert': {
      const { width, height } = artSize(ALERT_ART);
      drawPixelArt(ctx, ALERT_ART, ALERT_PALETTE, Math.round(prop.x - width / 2), Math.round(FEET_Y - prop.y - height));
      break;
    }
    case 'star': {
      ctx.save();
      ctx.translate(Math.round(prop.x - (9 * prop.scale) / 2), Math.round(FEET_Y - prop.y - 9 * prop.scale));
      ctx.scale(prop.scale, prop.scale);
      drawPixelArt(ctx, STAR_ART, prop.filled ? STAR_PALETTE : STAR_EMPTY_PALETTE, 0, 0);
      ctx.restore();
      break;
    }
    case 'bubble': {
      drawBubble(ctx, prop);
      break;
    }
    case 'door': {
      drawDoor(ctx, prop.x - DOOR_WIDTH / 2, prop.open, prop.glow ?? 0);
      break;
    }
    case 'power': {
      const icon = POWER_ICONS[prop.id];
      const { width, height } = { width: Math.max(...icon.art.map((r) => r.length)), height: icon.art.length };
      ctx.save();
      ctx.globalAlpha = prop.alpha ?? 1;
      ctx.translate(Math.round(prop.x - (width * prop.scale) / 2), Math.round(FEET_Y - prop.y - height * prop.scale));
      ctx.scale(prop.scale, prop.scale);
      drawPixelArt(ctx, icon.art, icon.palette, 0, 0);
      ctx.restore();
      break;
    }
  }
}

/** Dibuja un fotograma de una escena en un lienzo de `width` de ancho (y el alto fijo del runner). */
export function drawStage(ctx: CanvasRenderingContext2D, assets: StageAssets, width: number, time: number, frame: StageFrame): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, RUNNER_HEIGHT);
  drawScenery(ctx, assets.sprites, { width, distance: frame.scroll, time, world: frame.world, backdrop: assets.backdrop });
  drawGround(ctx, assets.sprites, width, frame.scroll);
  // Los objetos van de más lejos a más cerca: primero los de atrás (peldaño, frasco), luego el perrito y delante lo demás
  const isBehind = (p: StageProp) => p.kind === 'pedestal' || p.kind === 'door' || p.kind === 'cage';
  const behind = frame.props.filter(isBehind);
  const rest = frame.props.filter((p) => !isBehind(p));
  for (const prop of behind) {
    drawProp(ctx, assets, prop);
  }
  if (frame.dog) {
    drawStageDog(ctx, assets, frame.dog, time, frame.scroll);
  }
  for (const prop of rest) {
    drawProp(ctx, assets, prop);
  }
  if (frame.flash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, frame.flash).toFixed(2)})`;
    ctx.fillRect(0, 0, width, RUNNER_HEIGHT);
  }
  if (frame.fade > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(1, frame.fade).toFixed(2)})`;
    ctx.fillRect(0, 0, width, RUNNER_HEIGHT);
  }
}

export { DOG_FRAME_H, DOG_FRAME_W };
