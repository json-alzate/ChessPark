import { SHOT_STYLES } from '../config/runner.config';
import { RunnerShot, ShotStyleId } from '../models/runner.model';
import { FEET_Y } from './scenery';

/**
 * Lo que tiran los jefes y lo que rueda o cae en el mundo, dibujado con código (pixel art a mano, sin archivos): troncos, rocas, barriles,
 * piñas, cocos, estalactitas, y la onda del pisotón. Lo que cuelga se avisa con su sombra en el suelo, que se hace más oscura y más
 * pequeña a medida que cae: así se ve **dónde** va a caer antes de que caiga.
 */

/** Un proyectil de un jefe ya cargado (su tira de `bosses.json`). */
export interface BossProjectile {
  image: CanvasImageSource;
  frameW: number;
  frameH: number;
  frames: number;
  fps: number;
}

/** Los que se lanzan al cielo y caen: mientras van por arriba no se ven, solo su sombra (y un aviso parpadeante en lo alto). */
const SKY_STYLES: readonly ShotStyleId[] = ['acornRain', 'doughDrop', 'shadowDrop'];

const OUTLINE = '#2a1d14';

/** La sombra de aviso de lo que va a caer: en el suelo bajo ello; más oscura cuanto más cerca está. */
function drawDropShadow(ctx: CanvasRenderingContext2D, cx: number, height: number, w: number, time: number): void {
  const near = 1 - Math.min(1, height / 120);
  const pulse = 0.5 + 0.5 * Math.sin(time * 14);
  ctx.fillStyle = `rgba(0, 0, 0, ${(0.18 + 0.32 * near + 0.08 * pulse).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(cx, FEET_Y - 1, w * (0.9 - 0.35 * near) + 2, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Una marca roja en el suelo mientras aún cuelga: «aquí cae algo»
  if (height > 60) {
    ctx.fillStyle = `rgba(255, 90, 70, ${(0.35 + 0.35 * pulse).toFixed(2)})`;
    ctx.fillRect(Math.round(cx) - 1, FEET_Y - 6, 2, 3);
  }
}

/** Una cosa que gira: cuatro posiciones, para que ruede. */
const spin4 = (time: number, speed = 10): number => Math.floor(time * speed) % 4;

function drawLog(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number): void {
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = '#a87240';
  ctx.fillRect(x + 1, y + 2, w - 2, 2);
  // La corteza gira: rayas que se mueven
  ctx.fillStyle = '#5e3b1c';
  const offset = spin4(time, 14) * 4;
  for (let i = -4; i < w; i += 8) {
    const sx = x + 1 + ((i + offset) % (w - 2) + (w - 2)) % (w - 2);
    ctx.fillRect(sx, y + 2, 1, h - 4);
  }
  // El anillo del corte, a la izquierda
  ctx.fillStyle = '#e0b878';
  ctx.fillRect(x + 1, y + 3, 3, h - 6);
  ctx.fillStyle = '#b8864e';
  ctx.fillRect(x + 2, y + Math.floor(h / 2) - 1, 1, 2);
}

function drawBoulder(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number): void {
  const r = s / 2;
  const cx = x + r;
  const cy = y + r;
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8b8378';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9a196';
  ctx.beginPath();
  ctx.arc(cx - 2, cy - 2, r - 5, 0, Math.PI * 2);
  ctx.fill();
  // Manchas que giran con la roca
  const a = -time * 9;
  ctx.fillStyle = '#5f584f';
  for (let i = 0; i < 3; i++) {
    const t = a + (i * Math.PI * 2) / 3;
    ctx.fillRect(Math.round(cx + Math.cos(t) * (r - 4)) - 1, Math.round(cy + Math.sin(t) * (r - 4)) - 1, 2, 2);
  }
}

function drawBarrel(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number): void {
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x + 1, y, s - 2, s);
  ctx.fillRect(x, y + 2, s, s - 4);
  ctx.fillStyle = '#9b6232';
  ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
  ctx.fillStyle = '#b97a42';
  ctx.fillRect(x + 3, y + 1, 3, s - 2);
  // Aros de hierro que giran
  ctx.fillStyle = '#3c3c46';
  const band = spin4(time, 12);
  ctx.fillRect(x + 1, y + 3 + (band % 2), s - 2, 2);
  ctx.fillRect(x + 1, y + s - 5 - (band % 2), s - 2, 2);
}

function drawPinecone(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 2, w, h - 4);
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = '#a8703a';
  for (let row = 0; row < h - 3; row += 3) {
    ctx.fillRect(x + 2 + ((row / 3) % 2), y + 2 + row, w - 5, 1);
  }
  ctx.fillStyle = '#4d7a2a';
  ctx.fillRect(x + Math.floor(w / 2) - 1, y - 2, 2, 2);
}

function drawCoconut(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  const r = s / 2;
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(x + r, y + r, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4224';
  ctx.beginPath();
  ctx.arc(x + r, y + r, r - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8c5a32';
  ctx.fillRect(x + 3, y + 3, 3, 2);
  ctx.fillStyle = '#2a170a';
  ctx.fillRect(x + r - 3, y + r - 1, 2, 2);
  ctx.fillRect(x + r + 1, y + r - 1, 2, 2);
  ctx.fillRect(x + r - 1, y + r + 2, 2, 2);
}

/** Una estalactita (o un carámbano): un pico que apunta abajo; cuelga del techo, cae y se clava. */
function drawSpike(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ice: boolean): void {
  const cx = x + w / 2;
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.moveTo(x - 1, y);
  ctx.lineTo(x + w + 1, y);
  ctx.lineTo(cx, y + h + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ice ? '#bfe9ff' : '#8d8578';
  ctx.beginPath();
  ctx.moveTo(x, y + 1);
  ctx.lineTo(x + w, y + 1);
  ctx.lineTo(cx, y + h - 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ice ? '#ffffff' : '#b3ab9e';
  ctx.fillRect(Math.round(cx - 2), y + 2, 1, Math.round(h / 2));
}

/** La onda del pisotón del Elefante: un arco de polvo y tierra que corre por el suelo. */
function drawWave(ctx: CanvasRenderingContext2D, x: number, w: number, h: number, time: number): void {
  const wobble = Math.sin(time * 30) * 1.2;
  ctx.fillStyle = 'rgba(120, 84, 44, 0.85)';
  ctx.beginPath();
  ctx.moveTo(x, FEET_Y);
  ctx.quadraticCurveTo(x + w * 0.35, FEET_Y - h * 2 - wobble, x + w, FEET_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 178, 120, 0.9)';
  ctx.beginPath();
  ctx.moveTo(x + 3, FEET_Y);
  ctx.quadraticCurveTo(x + w * 0.35, FEET_Y - h * 1.4 + wobble, x + w - 4, FEET_Y);
  ctx.closePath();
  ctx.fill();
  // Piedritas que salta la onda
  ctx.fillStyle = OUTLINE;
  for (let i = 0; i < 3; i++) {
    const t = (time * 3 + i / 3) % 1;
    ctx.fillRect(Math.round(x + w * (0.2 + 0.3 * i)), Math.round(FEET_Y - h - 6 * Math.sin(t * Math.PI)), 2, 2);
  }
}

/** Un caparazón (la concha de pan dulce de la Tortuga) sin su tira: media cúpula con rayas. */
function drawShell(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h, w / 2 + 1, h + 1, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#e7b56a';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h, w / 2, h, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#b77a35';
  for (let i = 1; i < 4; i++) ctx.fillRect(Math.round(x + (w * i) / 4), y + 3, 1, h - 3);
}

/** Lo que tira un jefe con su propia tira (bellota, zanahoria…), girando, ajustado a la caja de su estilo. */
function drawProjectile(ctx: CanvasRenderingContext2D, sprite: BossProjectile, x: number, y: number, w: number, h: number, time: number): void {
  const frame = Math.floor(time * sprite.fps) % sprite.frames;
  const scale = Math.max(w / sprite.frameW, h / sprite.frameH) * 1.25;
  const dw = Math.round(sprite.frameW * scale);
  const dh = Math.round(sprite.frameH * scale);
  ctx.drawImage(sprite.image, frame * sprite.frameW, 0, sprite.frameW, sprite.frameH, Math.round(x + w / 2 - dw / 2), Math.round(y + h / 2 - dh / 2), dw, dh);
}

/**
 * Dibuja algo con estilo (`SHOT_STYLES`): lo de un jefe con su tira si la hay; lo del mundo, a mano. Lo que cuelga, con su sombra de
 * aviso; lo que se lanzó al cielo, solo con la sombra y un aviso en lo alto hasta que asoma cayendo.
 */
export function drawStyledShot(ctx: CanvasRenderingContext2D, shot: RunnerShot, time: number, projectile: BossProjectile | null): void {
  const styleId = shot.style;
  if (!styleId) return;
  const style = SHOT_STYLES[styleId];
  const { w, h } = style;
  const x = Math.round(shot.x);
  const top = Math.round(FEET_Y - shot.y - h);
  const sky = SKY_STYLES.includes(styleId);

  if (style.hang && !shot.resting && shot.y > 0) {
    drawDropShadow(ctx, x + w / 2, shot.y, w, time);
    if (sky && shot.hang) {
      // Va por el cielo: un aviso que parpadea en lo alto, encima de su sombra
      if (Math.floor(time * 6) % 2 === 0) {
        ctx.fillStyle = '#ff5a46';
        ctx.fillRect(x + Math.floor(w / 2) - 1, 4, 3, 7);
        ctx.fillRect(x + Math.floor(w / 2) - 1, 13, 3, 3);
      }
      return;
    }
  } else if (!style.float || styleId === 'bananaHigh') {
    // Su sombra en el suelo (dice dónde está si va por el aire)
    const air = Math.min(1, shot.y / 60);
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.32 - air * 0.18).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, FEET_Y - 1, w * (0.55 - air * 0.2), 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (styleId === 'stompWave') {
    drawWave(ctx, x, w, h, time);
    return;
  }
  if (styleId === 'shoeL') {
    // La herradura dorada: brilla, para que se distinga de la que solo rueda (esta salta en L: no hay que saltar)
    const pulse = 0.5 + 0.5 * Math.sin(time * 12);
    ctx.fillStyle = `rgba(255, 214, 74, ${(0.35 + 0.3 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x + w / 2, top + h / 2, w * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }
  if (styleId === 'bananaHigh') {
    // El plátano alto deja una estela: va recto, por encima de la cabeza
    ctx.fillStyle = 'rgba(255, 236, 140, 0.45)';
    ctx.fillRect(x + w, top + Math.floor(h / 2) - 1, 14, 2);
  }
  if (styleId === 'shell' || styleId === 'shellFast') {
    // Se puede pisar: una flechita encima que lo dice
    if (Math.floor(time * 4) % 2 === 0) {
      ctx.fillStyle = '#7dffa0';
      ctx.fillRect(x + Math.floor(w / 2) - 2, top - 7, 5, 1);
      ctx.fillRect(x + Math.floor(w / 2) - 1, top - 6, 3, 1);
      ctx.fillRect(x + Math.floor(w / 2), top - 5, 1, 1);
    }
  }

  if (projectile && shot.boss) {
    drawProjectile(ctx, projectile, x, top, w, h, time);
    return;
  }
  switch (styleId) {
    case 'log':
      drawLog(ctx, x, top, w, h, time);
      return;
    case 'boulder':
      drawBoulder(ctx, x, top, w, time);
      return;
    case 'barrel':
      drawBarrel(ctx, x, top, w, time);
      return;
    case 'pinecone':
    case 'acornRain':
      drawPinecone(ctx, x, top, w, h);
      return;
    case 'coconut':
    case 'doughDrop':
      drawCoconut(ctx, x, top, w);
      return;
    case 'stalactite':
    case 'icicle':
    case 'shadowDrop':
      drawSpike(ctx, x, top, w, h, styleId === 'icicle');
      return;
    case 'shell':
    case 'shellFast':
      drawShell(ctx, x, top, w, h);
      return;
    default:
      // Sin tira: un bloque con su color (zanahoria naranja, cáscara amarilla, peón de sombra…)
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x, top, w, h);
      ctx.fillStyle = FALLBACK_COLOR[styleId] ?? '#9a948a';
      ctx.fillRect(x + 1, top + 1, w - 2, h - 2);
  }
}

const FALLBACK_COLOR: Partial<Record<ShotStyleId, string>> = {
  carrotHop: '#ff8a2a',
  carrotHopHigh: '#ff8a2a',
  peel: '#ffe066',
  bananaHigh: '#ffe066',
  shoeRoll: '#b8bcc8',
  shoeL: '#ffd24a',
  shadowPawn: '#3a2c52',
};
