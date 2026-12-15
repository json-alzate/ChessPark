import { FEET_Y } from './scenery';

/**
 * La puerta de un nivel (ver `levels/`): de madera, con un marco de piedra y una cerradura dorada con forma de peón. Se dibuja con
 * rectángulos (pixel art, sin imagen aparte) tanto en la carrera, donde espera al final del tramo, como en la cinemática que explica
 * que las puertas se abren resolviendo ejercicios. Cerrada, la cerradura late; al abrirse, la hoja se pliega hacia dentro y deja ver
 * una luz dorada.
 */
export const DOOR_WIDTH = 26;
export const DOOR_HEIGHT = 44;

const FRAME = '#4a2c14';
const FRAME_LIGHT = '#6b4423';
const WOOD = '#a8703a';
const WOOD_DARK = '#7d4f27';
const WOOD_LIGHT = '#c98d4e';
const IRON = '#3b3b46';
const GOLD = '#e0a31c';
const GOLD_LIGHT = '#ffe08a';
const INSIDE = '#1c1410';

/**
 * Dibuja la puerta con su borde izquierdo en `left` y el suelo en la base de los pies de los personajes.
 * `open` va de 0 (cerrada) a 1 (abierta del todo) y `glow` de 0 a 1 hace latir la cerradura.
 */
export function drawDoor(ctx: CanvasRenderingContext2D, left: number, open = 0, glow = 0): void {
  const x = Math.round(left);
  const w = DOOR_WIDTH;
  const h = DOOR_HEIGHT;
  const top = FEET_Y + 2 - h;
  const o = Math.min(Math.max(open, 0), 1);

  ctx.save();
  // El marco de piedra, con las esquinas de arriba cortadas en arco
  ctx.fillStyle = FRAME;
  ctx.fillRect(x + 4, top, w - 8, 2);
  ctx.fillRect(x + 2, top + 2, w - 4, 2);
  ctx.fillRect(x, top + 4, w, h - 4);
  ctx.fillStyle = FRAME_LIGHT;
  ctx.fillRect(x + 4, top, w - 8, 1);
  ctx.fillRect(x + 2, top + 2, 1, h - 2);

  // El hueco: oscuro, o con la luz dorada de lo que hay dentro cuando se abre
  const innerX = x + 3;
  const innerW = w - 6;
  const innerTop = top + 4;
  const innerH = h - 4;
  ctx.fillStyle = o > 0 ? `rgba(255, 214, 110, ${(0.25 + 0.55 * o).toFixed(2)})` : INSIDE;
  ctx.fillRect(innerX, innerTop, innerW, innerH);
  if (o > 0) {
    ctx.fillStyle = INSIDE;
    ctx.fillRect(innerX, innerTop, innerW, Math.round(innerH * 0.25));
  }

  // La hoja, de tablas verticales, con dos cinchos de hierro; al abrirse se estrecha desde la bisagra (a la izquierda)
  const leafW = Math.max(2, Math.round(innerW * (1 - 0.78 * o)));
  ctx.fillStyle = WOOD;
  ctx.fillRect(innerX, innerTop, leafW, innerH);
  ctx.fillStyle = WOOD_DARK;
  for (let px = innerX + 5; px < innerX + leafW - 1; px += 6) {
    ctx.fillRect(px, innerTop, 1, innerH);
  }
  ctx.fillStyle = WOOD_LIGHT;
  ctx.fillRect(innerX, innerTop, 1, innerH);
  ctx.fillStyle = IRON;
  ctx.fillRect(innerX, innerTop + 8, leafW, 3);
  ctx.fillRect(innerX, innerTop + innerH - 10, leafW, 3);

  // La cerradura: una placa dorada con un ojo de cerradura en forma de peón. Late mientras está cerrada.
  if (o < 0.15) {
    const lockX = innerX + innerW - 11;
    const lockY = innerTop + Math.round(innerH / 2) - 5;
    if (glow > 0) {
      ctx.fillStyle = `rgba(255, 224, 138, ${(0.18 + 0.3 * glow).toFixed(2)})`;
      ctx.fillRect(lockX - 2, lockY - 2, 12, 15);
    }
    ctx.fillStyle = GOLD;
    ctx.fillRect(lockX, lockY, 8, 11);
    ctx.fillStyle = GOLD_LIGHT;
    ctx.fillRect(lockX, lockY, 8, 1);
    ctx.fillStyle = INSIDE;
    // Un peón: la cabeza redonda, el cuello y la base
    ctx.fillRect(lockX + 3, lockY + 2, 2, 2);
    ctx.fillRect(lockX + 3, lockY + 4, 2, 1);
    ctx.fillRect(lockX + 3, lockY + 5, 2, 2);
    ctx.fillRect(lockX + 2, lockY + 7, 4, 2);
  }
  ctx.restore();
}
