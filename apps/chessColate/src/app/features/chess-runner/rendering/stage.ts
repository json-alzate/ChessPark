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
  COOKIE_ART_SCALE,
  COOKIE_DRAW_H,
  COOKIE_DRAW_W,
  drawCookieArt,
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
  /**
   * Una animación de personalidad de su tira (`sleep`, `scared`, `howl`, `bite`…, la de `pack.json` sin el prefijo): si la tiene, se
   * dibuja esa (al ritmo de sus fps) en vez de la de `pose`.
   */
  anim?: string;
}

/** Lo que hay en una escena además del perrito. `x` es el centro; `y`, la altura de la base sobre el suelo. */
export type StageProp =
  | { kind: 'pedestal'; x: number }
  | { kind: 'jar'; x: number; y: number; scale?: number; glow?: number; alpha?: number }
  /** `cookie`: una galleta con forma de pieza (las del rastro del panadero); `gold`: la galleta dorada. */
  | { kind: 'piece'; key: string; x: number; y: number; scale: number; tint?: 'none' | 'shadow' | 'cookie' | 'gold'; eyes?: number; alpha?: number }
  /** Uno de los dibujitos de los globos, suelto en la escena (una galleta-llave en el suelo, una corona…). */
  | { kind: 'icon'; icon: BubbleIcon; x: number; y: number; scale?: number; alpha?: number }
  | { kind: 'cookie'; x: number; y: number; alpha?: number; scale?: number }
  | { kind: 'spark'; x: number; y: number; phase: number }
  | { kind: 'alert'; x: number; y: number }
  | { kind: 'star'; x: number; y: number; scale: number; filled: boolean }
  | { kind: 'power'; id: RunnerPowerId; x: number; y: number; scale: number; alpha?: number }
  /** La puerta de un nivel: `x` es su centro, `open` de 0 (cerrada) a 1 (abierta) y `glow` hace latir la cerradura. */
  | { kind: 'door'; x: number; open: number; glow?: number }
  /** Una jaula con alguien dentro (solo se le ven los ojos): `x` es su centro, `y` lo que le falta para caer al suelo y `blink`, si parpadea. */
  | { kind: 'cage'; x: number; y: number; blink?: boolean; shadow?: boolean; empty?: boolean; scale?: number }
  /** Un jefe con una de sus tiras (`StageAssets.bosses`): `x` es su centro, `y` la altura de sus pies; `scale` lo encoge (el Rey es muy grande). */
  | { kind: 'boss'; id: string; anim: string; x: number; y: number; scale: number; time: number; flip?: boolean; alpha?: number; grey?: number }
  /** El engranaje-núcleo de Antirex (el que lleva cada jefe en el pecho): gira (`angle`, en radianes) y late con un brillo ámbar (`glow`, 0–1). */
  | { kind: 'gear'; x: number; y: number; scale?: number; angle?: number; glow?: number; alpha?: number }
  /** La fogata del campamento: troncos y una llama que baila con `time`; `lit` (0–1) la apaga poco a poco. */
  | { kind: 'campfire'; x: number; time: number; lit?: number }
  /** La panadería: fachada con toldo, escaparate de galletas y chimenea; `x` es su centro y `lit` (0 a 1) lo encendido de la ventana. */
  | { kind: 'bakery'; x: number; lit: number; time: number }
  /** La mesa del panadero con su tablero de ajedrez; `x` es su centro. */
  | { kind: 'table'; x: number }
  /** Un globo con dibujitos (la historia no lleva palabras): `x` e `y` son el centro de abajo del globo; `tail` es hacia dónde apunta su colita. */
  | { kind: 'bubble'; x: number; y: number; icons: readonly BubbleIcon[]; tail?: number; alpha?: number }
  /** El panadero: feliz (resuelve un problema y le saltan galletas), asustado o llevado por el Rey (`tilt` en radianes). */
  | { kind: 'baker'; x: number; y: number; pose: 'happy' | 'scared' | 'carried'; time: number; tilt?: number };

/** Un personaje de la manada en escena (sus tiras, en `StageAssets.cast` por id de `pack.json`), con la misma forma que el perrito. */
export interface StageMember extends StageDog {
  id: string;
}

export interface StageFrame {
  world: RunnerWorld;
  /** Otros de la manada en escena (el prólogo: toda la manada), además del perrito o en su lugar. */
  members?: StageMember[];
  /** Lo que ha pasado el suelo (mueve el paralaje y las patas del perrito si corre). */
  scroll: number;
  dog: StageDog | null;
  props: StageProp[];
  /** Cuánto se oscurece la imagen (de 0 a 1): para entrar y salir de la escena. */
  fade: number;
  /** Un destello blanco (de 0 a 1). */
  flash: number;
  /** La sombra del Rey sobre el mundo (de 0 a 1): oscurece y enfría el escenario, no a los personajes. */
  gloom?: number;
  /**
   * Un plano de cómic: acerca la cámara (`zoom` > 1) al punto `x` del suelo, que queda en el centro; el suelo no se mueve de altura,
   * así que lo cercano crece hacia arriba (un primer plano). `y` sube el encuadre (px lógicos sobre el suelo).
   */
  camera?: { x: number; zoom: number; y?: number };
}

export interface StageAssets {
  sprites: Sprites;
  /** Las piezas del set del usuario, por clave (`bk`, `wn`…). */
  pieces: ReadonlyMap<string, CanvasImageSource>;
  /** El fondo de la zona del mapa de la escena (la del capítulo); sin él, el escenario de siempre. */
  backdrop?: RunnerZoneBackdrop | null;
  /** La escena la protagoniza otro personaje de la manada (sus tiras ya van en `sprites`): el equipo del perrito no le va. */
  character?: boolean;
  /** Las tiras de los personajes de la manada que salen en la escena (`StageFrame.members`), por id. */
  cast?: ReadonlyMap<string, Sprites>;
  /** Las tiras de los jefes que salen en la escena (`boss-<animación>`), por id de `bosses.json`. */
  bosses?: ReadonlyMap<string, Sprites>;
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
      // `source-atop` solo pinta donde ya hay pieza: la silueta queda teñida de hojalata (las piezas de Antirex) y el fondo,
      // transparente
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(62, 74, 92, 0.72)';
      ctx.fillRect(0, 0, size, size);
      result = canvas;
    }
  } catch {
    result = image;
  }
  bySize.set(size, result);
  return result;
}

/** Las piezas-galleta: la misma silueta, horneada (o dorada). Se guardan por color y tamaño. */
const TINTS = { cookie: 'rgba(201, 133, 66, 0.82)', gold: 'rgba(240, 190, 40, 0.8)' } as const;
const tintCache = new WeakMap<object, Map<string, CanvasImageSource>>();

function tinted(image: CanvasImageSource, size: number, tint: keyof typeof TINTS): CanvasImageSource {
  const byKey = tintCache.get(image as object) ?? new Map<string, CanvasImageSource>();
  tintCache.set(image as object, byKey);
  const key = `${tint}:${size}`;
  const cached = byKey.get(key);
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
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = TINTS[tint];
      ctx.fillRect(0, 0, size, size);
      result = canvas;
    }
  } catch {
    result = image;
  }
  byKey.set(key, result);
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
  const special = dog.anim ? sprites.get(`dog-${dog.anim}`) : undefined;
  const name = dog.pose === 'sleep' ? (sprites.has('dog-sleep') ? 'dog-sleep' : 'dog-hurt') : `dog-${dog.pose}`;
  const sprite = special ?? sprites.get(name);
  if (!sprite) {
    return;
  }
  // Los personajes muy grandes vienen reducidos, como en la carrera
  const scale = (dog.scale ?? 1) * (sprite.scale ?? 1);
  let frame = 0;
  switch (special ? (dog.anim === 'jump' ? 'jump' : 'anim') : dog.pose) {
    case 'anim':
      frame = Math.floor(time * sprite.fps) % sprite.frames;
      break;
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
  // Respirar: dormido (con la tira de herido del perrito), sube y baja un pelín
  const breathe = dog.pose === 'sleep' && !special && name === 'dog-hurt' ? 1 + Math.sin(time * 2.2) * 0.025 : 1;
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
  options: { shadow?: boolean; eyes?: number; alpha?: number; tint?: 'cookie' | 'gold' } = {}
): void {
  const left = Math.round(x - size / 2);
  const top = Math.round(FEET_Y + 2 - y - size);
  ctx.save();
  ctx.globalAlpha = options.alpha ?? 1;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(options.shadow ? shadowed(image, size) : options.tint ? tinted(image, size, options.tint) : image, left, top, size, size);
  ctx.imageSmoothingEnabled = false;
  if ((options.eyes ?? 0) > 0) {
    // Dos ojos rojos que brillan en la hojalata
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
  const sizes = icons.map((icon) => {
    const size = artSize(icon.art);
    const scale = icon.scale ?? 1;
    return { width: Math.round(size.width * scale), height: Math.round(size.height * scale) };
  });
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
    const y = top + pad + Math.round((height - pad * 2 - sizes[i].height) / 2);
    if (icon.scale && icon.scale !== 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(icon.scale, icon.scale);
      drawPixelArt(ctx, icon.art, icon.palette, 0, 0);
      ctx.restore();
    } else {
      drawPixelArt(ctx, icon.art, icon.palette, x, y);
    }
    x += sizes[i].width + gap;
  });
  ctx.restore();
}

/**
 * Una lata-jaula de Antirex: una lata de galletas de la panadería convertida en cárcel. Cuerpo de hojalata con remaches y una
 * banda de damero, la tapa con su **ranura** (por ahí se echan las galletas que la abren), una ventanita con barrotes donde se ven
 * los ojos de quien quedó dentro (si no está vacía) y vapor que se escapa por arriba. `scale` la agranda (la última del prólogo cae
 * sobre dos). Se sigue llamando `shadow` en el prop por compatibilidad.
 */
function drawShadowCage(ctx: CanvasRenderingContext2D, x: number, y: number, blink: boolean, empty: boolean, scale: number, time: number): void {
  const w = Math.round(CAGE_W * scale);
  const h = Math.round(CAGE_H * scale);
  const left = Math.round(x - w / 2);
  const top = Math.round(FEET_Y - y - h);
  // cuerpo de la lata: hojalata con luz a la izquierda y sombra a la derecha
  ctx.fillStyle = '#2a1c18';
  ctx.fillRect(left - 1, top + 2, w + 2, h - 1);
  ctx.fillStyle = '#a9b6c4';
  ctx.fillRect(left, top + 3, w, h - 3);
  ctx.fillStyle = '#d4dde6';
  ctx.fillRect(left + 1, top + 4, 2, h - 6);
  ctx.fillStyle = '#7f8c9c';
  ctx.fillRect(left + w - 3, top + 4, 2, h - 6);
  // banda de damero (la panadería) abajo
  const band = top + h - 6;
  for (let bx = 0; bx < w; bx += 2) {
    ctx.fillStyle = (bx / 2) % 2 === 0 ? '#5a3a24' : '#f0dcb4';
    ctx.fillRect(left + bx, band, 2, 2);
    ctx.fillStyle = (bx / 2) % 2 === 0 ? '#f0dcb4' : '#5a3a24';
    ctx.fillRect(left + bx, band + 2, 2, 2);
  }
  // ventanita con barrotes: oscura, con los ojos de quien está dentro
  const winW = Math.max(8, Math.round(w * 0.6));
  const winH = Math.max(6, Math.round(h * 0.38));
  const winL = Math.round(x - winW / 2);
  const winT = top + Math.round(h * 0.3);
  ctx.fillStyle = '#1a1410';
  ctx.fillRect(winL, winT, winW, winH);
  if (!empty && !blink) {
    const ey = winT + Math.round(winH / 2) - 1;
    for (const ex of [Math.round(x - winW * 0.22), Math.round(x + winW * 0.12)]) {
      ctx.fillStyle = '#fff4d6';
      ctx.fillRect(ex - 1, ey, 3, 3);
      ctx.fillStyle = '#1a1208';
      ctx.fillRect(ex, ey + 1, 1, 2);
    }
  }
  for (let bar = 2; bar < winW - 1; bar += 4) {
    ctx.fillStyle = '#6e7a88';
    ctx.fillRect(winL + bar, winT, 1, winH);
  }
  // remaches de latón
  ctx.fillStyle = '#e0b040';
  for (const rx of [left + 2, left + w - 3]) {
    ctx.fillRect(rx, top + 5, 1, 1);
    ctx.fillRect(rx, band - 2, 1, 1);
  }
  // tapa con su ranura
  ctx.fillStyle = '#2a1c18';
  ctx.fillRect(left - 2, top, w + 4, 4);
  ctx.fillStyle = '#c4ced8';
  ctx.fillRect(left - 1, top + 1, w + 2, 2);
  ctx.fillStyle = '#eef3f8';
  ctx.fillRect(left - 1, top + 1, w + 2, 1);
  ctx.fillStyle = '#2a1c18';
  ctx.fillRect(Math.round(x - 3), top + 1, 6, 1);
  // vapor que se escapa por arriba
  for (let i = 0; i < 3; i++) {
    const phase = (time * 0.9 + i / 3) % 1;
    ctx.fillStyle = `rgba(236, 240, 246, ${(0.55 * (1 - phase)).toFixed(2)})`;
    const r = 2 + Math.round(phase * 3);
    ctx.fillRect(Math.round(x - w / 3 + (i * w) / 3 + Math.sin(time * 2 + i) * 2), Math.round(top - 3 - phase * 10), r, r);
  }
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

/** El panadero (14 px de ancho): gorro blanco alto, cara, bigote, delantal. Se arma por partes para cambiar la cara y los brazos. */
const BAKER_HEAD = ['....WWWWWW....', '...WWWWWWWW...', '...WWWWWWWW...', '....WWWWWW....', '....OOOOOO....'];
const BAKER_FACE = ['....SSSSSS....', '....SKSSKS....', '....SMMMMS....', '.....SSSS.....'];
const BAKER_FACE_SCARED = ['....SSSSSS....', '....KSSSSK....', '....SMMMMS....', '.....SOOS.....'];
const BAKER_ARMS_UP = ['.S..AAAAAA..S.', '.SAAAAAAAAAAS.'];
const BAKER_ARMS_UP_L = ['.S..AAAAAA....', '.SAAAAAAAAAAS.'];
const BAKER_ARMS_UP_R = ['....AAAAAA..S.', '.SAAAAAAAAAAS.'];
const BAKER_BODY = ['...AWWWWWWA...', '...AWWWWWWA...', '...AWWWWWWA...', '...AAWWWWAA...', '....BB..BB....', '....BB..BB....'];
const BAKER_SCALE = 1.7;
const BAKER_PALETTE = { W: '#f6f1e6', O: '#8a7a66', S: '#f0c49a', K: '#2a1a14', M: '#6b3d17', A: '#c0683a', B: '#3a2418' };

/** La panadería (84×74): pared crema, tejado, toldo de rayas, escaparate con galletas de tablero, puerta y chimenea con humo. */
function drawBakery(ctx: CanvasRenderingContext2D, x: number, lit: number, time: number): void {
  const w = 84;
  const left = Math.round(x - w / 2);
  const base = FEET_Y + 2;
  const top = base - 62;
  // chimenea y humo (se apaga con la sombra)
  ctx.fillStyle = '#7a4a34';
  ctx.fillRect(left + 60, top - 16, 9, 14);
  ctx.fillStyle = '#5a3424';
  ctx.fillRect(left + 59, top - 18, 11, 3);
  for (let i = 0; i < 3; i++) {
    const phase = (time * 0.35 + i / 3) % 1;
    ctx.fillStyle = `rgba(235, 230, 225, ${(0.55 * (1 - phase) * (0.3 + 0.7 * lit)).toFixed(2)})`;
    const r = 3 + Math.round(phase * 4);
    ctx.fillRect(Math.round(left + 62 + Math.sin(time + i * 2) * 3 + phase * 8), Math.round(top - 22 - phase * 22), r, r);
  }
  // tejado
  ctx.fillStyle = '#8a3a2a';
  ctx.beginPath();
  ctx.moveTo(left - 4, top + 2);
  ctx.lineTo(left + w / 2, top - 14);
  ctx.lineTo(left + w + 4, top + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b04e36';
  ctx.fillRect(left - 4, top, w + 8, 3);
  // pared
  ctx.fillStyle = '#f2e2c4';
  ctx.fillRect(left, top + 3, w, base - top - 3);
  ctx.fillStyle = '#dcc6a0';
  ctx.fillRect(left, base - 4, w, 4);
  // letrero: una galleta de tablero
  ctx.fillStyle = '#5a3424';
  ctx.fillRect(left + w / 2 - 9, top + 5, 18, 10);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 === 0 ? '#f6e2b4' : '#7a4628';
      ctx.fillRect(left + w / 2 - 7 + i * 4, top + 7 + j * 3, 4, 3);
    }
  }
  // toldo de rayas
  for (let i = 0; i < 11; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e0453c' : '#fff6ea';
    ctx.fillRect(left - 2 + i * 8, top + 18, 8, 7);
  }
  for (let i = 0; i < 11; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e0453c' : '#fff6ea';
    ctx.fillRect(left + 1 + i * 8, top + 25, 5, 2);
  }
  // escaparate encendido con galletas
  const glow = 0.35 + 0.65 * lit;
  ctx.fillStyle = '#5a3424';
  ctx.fillRect(left + 6, top + 31, 40, 22);
  ctx.fillStyle = `rgba(255, 214, 120, ${glow.toFixed(2)})`;
  ctx.fillRect(left + 8, top + 33, 36, 18);
  ctx.fillStyle = '#a8743e';
  ctx.fillRect(left + 8, top + 45, 36, 2);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#c88a4a';
    ctx.fillRect(left + 11 + i * 8, top + 40, 6, 5);
    ctx.fillStyle = '#6b3d17';
    ctx.fillRect(left + 13 + i * 8, top + 41, 2, 2);
  }
  // puerta
  ctx.fillStyle = '#7a4a34';
  ctx.fillRect(left + 54, top + 30, 20, base - top - 30);
  ctx.fillStyle = '#5a3424';
  ctx.fillRect(left + 56, top + 32, 16, base - top - 34);
  ctx.fillStyle = '#ffd23a';
  ctx.fillRect(left + 69, top + 46, 2, 2);
}

/** La mesa del panadero (30×20): tablero de ajedrez encima, patas de madera. */
function drawTable(ctx: CanvasRenderingContext2D, x: number): void {
  const left = Math.round(x - 15);
  const top = FEET_Y - 18;
  ctx.fillStyle = '#6a3e24';
  ctx.fillRect(left + 3, top + 4, 3, 16);
  ctx.fillRect(left + 24, top + 4, 3, 16);
  ctx.fillStyle = '#a8683c';
  ctx.fillRect(left, top + 2, 30, 4);
  ctx.fillStyle = '#c4844e';
  ctx.fillRect(left, top + 2, 30, 1);
  // tablero visto de lado: una franja de casillas y dos piececitas
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f0d9b5' : '#8a5a34';
    ctx.fillRect(left + 3 + i * 4, top, 4, 2);
  }
  ctx.fillStyle = '#f6f1e6';
  ctx.fillRect(left + 7, top - 4, 2, 4);
  ctx.fillStyle = '#2a1c18';
  ctx.fillRect(left + 20, top - 5, 2, 5);
}

/** Un lienzo de trabajo para teñir de gris un cuadro de jefe (se reutiliza: un jefe por escena). */
let greyScratch: HTMLCanvasElement | null = null;

/**
 * Un cuadro de la tira de un jefe teñido de gris hojalata (`amount`, 0–1): así se ve mientras lleva el engranaje de Antirex. Sin lienzo
 * de trabajo, `null` y se dibuja con su color.
 */
function greyFrame(image: CanvasImageSource, sx: number, sw: number, sh: number, amount: number): CanvasImageSource | null {
  try {
    greyScratch ??= document.createElement('canvas');
    const canvas = greyScratch;
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, sw, sh);
    ctx.drawImage(image, sx, 0, sw, sh, 0, 0, sw, sh);
    // `source-atop` solo pinta donde hay jefe: queda frío y apagado, con la forma de siempre
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(120, 128, 140, ${(0.78 * amount).toFixed(2)})`;
    ctx.fillRect(0, 0, sw, sh);
    ctx.globalCompositeOperation = 'source-over';
    return canvas;
  } catch {
    return null;
  }
}

/** El engranaje-núcleo: una rueda dentada de latón con el centro ámbar, dibujada píxel a píxel (radio 5 a escala 1). */
function drawGear(ctx: CanvasRenderingContext2D, prop: Extract<StageProp, { kind: 'gear' }>): void {
  const scale = prop.scale ?? 1;
  const angle = prop.angle ?? 0;
  const glow = prop.glow ?? 0;
  const cx = prop.x;
  const cy = FEET_Y - prop.y;
  const r = 5 * scale;
  ctx.save();
  ctx.globalAlpha = prop.alpha ?? 1;
  if (glow > 0) {
    for (let halo = r * 2.2; halo > r; halo -= scale * 1.5) {
      ctx.fillStyle = `rgba(255, 170, 60, ${(0.08 * glow).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, halo, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const px = Math.max(1, Math.round(scale));
  const reach = Math.ceil(r + 2 * scale);
  for (let dy = -reach; dy <= reach; dy += px) {
    for (let dx = -reach; dx <= reach; dx += px) {
      const dist = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx) - angle;
      // ocho dientes: fuera del aro solo donde cae un diente
      const tooth = Math.cos(a * 8) > 0.35 && dist <= r + 2 * scale;
      if (dist > r && !tooth) continue;
      if (dist < 1.6 * scale) {
        ctx.fillStyle = glow > 0 ? `rgb(255, ${Math.round(150 + 80 * glow)}, 70)` : '#4a3a22';
      } else if (dist < 2.6 * scale) {
        ctx.fillStyle = '#6e5228';
      } else {
        ctx.fillStyle = dx + dy < 0 ? '#e8c46a' : '#b48a3c';
      }
      ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), px, px);
    }
  }
  ctx.restore();
}

/** La fogata (unos 20×22): dos troncos cruzados y una llama de tres capas que baila; da una luz cálida alrededor. */
function drawCampfire(ctx: CanvasRenderingContext2D, x: number, time: number, lit: number): void {
  const base = FEET_Y + 1;
  const left = Math.round(x);
  if (lit > 0) {
    for (let r = 46; r > 10; r -= 6) {
      ctx.fillStyle = `rgba(255, 160, 70, ${(0.05 * lit).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(left, base - 8, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#5a3424';
  ctx.fillRect(left - 10, base - 4, 20, 3);
  ctx.fillStyle = '#7a4a34';
  ctx.fillRect(left - 8, base - 6, 16, 3);
  if (lit <= 0) {
    return;
  }
  const flick = (i: number) => Math.round(Math.sin(time * (9 + i * 3) + i * 1.7) * 1.5);
  const layers: readonly [string, number, number][] = [
    ['#e0453c', 10, 14],
    ['#ff9a3c', 7, 11],
    ['#ffe07a', 4, 7],
  ];
  layers.forEach(([color, w, h], i) => {
    const height = Math.round(h * lit) + flick(i);
    ctx.fillStyle = color;
    ctx.fillRect(left - Math.round(w / 2) + flick(i + 3), base - 5 - height, w, height);
    ctx.fillRect(left - Math.round(w / 4) + flick(i + 5), base - 7 - height, Math.max(2, Math.round(w / 2)), 2);
  });
  // chispitas que suben
  for (let i = 0; i < 3; i++) {
    const phase = (time * 0.8 + i / 3) % 1;
    ctx.fillStyle = `rgba(255, 220, 120, ${(lit * (1 - phase)).toFixed(2)})`;
    ctx.fillRect(left + Math.round(Math.sin(time * 2 + i * 2) * 5), Math.round(base - 18 - phase * 22), 1, 1);
  }
}

function drawProp(ctx: CanvasRenderingContext2D, assets: StageAssets, prop: StageProp, time = 0): void {
  switch (prop.kind) {
    case 'cage':
      if (prop.shadow) {
        drawShadowCage(ctx, prop.x, prop.y, prop.blink ?? false, prop.empty ?? false, prop.scale ?? 1, time);
      } else {
        drawCage(ctx, prop.x, prop.y, prop.blink ?? false);
      }
      break;
    case 'bakery':
      drawBakery(ctx, prop.x, prop.lit, prop.time);
      break;
    case 'table':
      drawTable(ctx, prop.x);
      break;
    case 'boss': {
      const sprite = assets.bosses?.get(prop.id)?.get(`boss-${prop.anim}`);
      if (!sprite) {
        break;
      }
      const frame = Math.floor(prop.time * sprite.fps) % sprite.frames;
      const w = Math.round(sprite.frameW * prop.scale);
      const h = Math.round(sprite.frameH * prop.scale);
      const left = Math.round(prop.x - w / 2);
      const top = Math.round(FEET_Y - prop.y - h);
      ctx.save();
      ctx.globalAlpha = prop.alpha ?? 1;
      if (prop.flip) {
        ctx.translate(Math.round(prop.x * 2), 0);
        ctx.scale(-1, 1);
      }
      const grey = prop.grey && prop.grey > 0 ? greyFrame(sprite.image, frame * sprite.frameW, sprite.frameW, sprite.frameH, Math.min(1, prop.grey)) : null;
      if (grey) {
        ctx.drawImage(grey, 0, 0, sprite.frameW, sprite.frameH, left, top, w, h);
      } else {
        ctx.drawImage(sprite.image, frame * sprite.frameW, 0, sprite.frameW, sprite.frameH, left, top, w, h);
      }
      ctx.restore();
      break;
    }
    case 'gear':
      drawGear(ctx, prop);
      break;
    case 'campfire':
      drawCampfire(ctx, prop.x, prop.time, prop.lit ?? 1);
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
          tint: prop.tint === 'cookie' || prop.tint === 'gold' ? prop.tint : undefined,
          eyes: prop.eyes,
          alpha: prop.alpha,
        });
      }
      break;
    }
    case 'cookie': {
      const scale = (prop.scale ?? 1) * COOKIE_ART_SCALE;
      ctx.save();
      ctx.globalAlpha = prop.alpha ?? 1;
      drawCookieArt(ctx, Math.round(prop.x - (COOKIE_DRAW_W * (prop.scale ?? 1)) / 2), Math.round(FEET_Y - prop.y - COOKIE_DRAW_H * (prop.scale ?? 1)), scale);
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
    case 'icon': {
      const icon = BUBBLE_ICONS[prop.icon];
      const scale = (prop.scale ?? 1) * (icon.scale ?? 1);
      const size = artSize(icon.art);
      ctx.save();
      ctx.globalAlpha = prop.alpha ?? 1;
      ctx.translate(Math.round(prop.x - (size.width * scale) / 2), Math.round(FEET_Y - prop.y - size.height * scale));
      ctx.scale(scale, scale);
      drawPixelArt(ctx, icon.art, icon.palette, 0, 0);
      ctx.restore();
      break;
    }
    case 'door': {
      drawDoor(ctx, prop.x - DOOR_WIDTH / 2, prop.open, prop.glow ?? 0);
      break;
    }
    case 'baker': {
      // Un panadero de gorro alto y bigote; contento sube los brazos por turnos, asustado los levanta los dos
      const arms = prop.pose === 'happy' ? (Math.floor(prop.time * 4) % 2 === 0 ? BAKER_ARMS_UP_L : BAKER_ARMS_UP_R) : BAKER_ARMS_UP;
      const art = [...BAKER_HEAD, ...(prop.pose === 'scared' || prop.pose === 'carried' ? BAKER_FACE_SCARED : BAKER_FACE), ...arms, ...BAKER_BODY];
      const { width, height } = artSize(art);
      ctx.save();
      ctx.translate(Math.round(prop.x), Math.round(FEET_Y - prop.y));
      if (prop.tilt) {
        ctx.rotate(prop.tilt);
      }
      // A la escala de los personajes (el dibujo base es pequeño)
      ctx.scale(BAKER_SCALE, BAKER_SCALE);
      // Asustado tiembla un poco
      const shake = prop.pose === 'scared' ? Math.round(Math.sin(prop.time * 40)) : 0;
      drawPixelArt(ctx, art, BAKER_PALETTE, Math.round(-width / 2) + shake, -height);
      ctx.restore();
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
  const camera = frame.camera;
  ctx.save();
  if (camera && camera.zoom !== 1) {
    // El punto (x, suelo − y) va al centro de abajo y todo crece desde ahí
    ctx.translate(width / 2, FEET_Y);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -FEET_Y + (camera.y ?? 0));
  }
  drawScenery(ctx, assets.sprites, { width, distance: frame.scroll, time, world: frame.world, backdrop: assets.backdrop });
  drawGround(ctx, assets.sprites, width, frame.scroll);
  // Los objetos van de más lejos a más cerca: primero los de atrás (panadería, peldaño, puerta, jaulas de madera), luego el
  // perrito y delante lo demás (las jaulas de sombra caen sobre los personajes)
  const isBehind = (p: StageProp) =>
    p.kind === 'bakery' || p.kind === 'pedestal' || p.kind === 'door' || (p.kind === 'cage' && !p.shadow);
  const behind = frame.props.filter(isBehind);
  const rest = frame.props.filter((p) => !isBehind(p));
  for (const prop of behind) {
    drawProp(ctx, assets, prop, time);
  }
  if ((frame.gloom ?? 0) > 0) {
    // La sombra del Rey: un velo violeta frío sobre el mundo y la panadería (los personajes van encima y se siguen leyendo)
    ctx.fillStyle = `rgba(30, 14, 56, ${(Math.min(1, frame.gloom ?? 0) * 0.6).toFixed(2)})`;
    ctx.fillRect(0, 0, width, RUNNER_HEIGHT);
  }
  for (const member of frame.members ?? []) {
    const sprites = assets.cast?.get(member.id);
    if (sprites) {
      drawStageDog(ctx, { ...assets, sprites, character: true }, member, time, frame.scroll);
    }
  }
  if (frame.dog) {
    drawStageDog(ctx, assets, frame.dog, time, frame.scroll);
  }
  for (const prop of rest) {
    drawProp(ctx, assets, prop, time);
  }
  ctx.restore();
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
