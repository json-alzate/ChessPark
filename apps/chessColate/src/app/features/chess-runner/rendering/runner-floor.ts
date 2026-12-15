import { DEFAULT_FLOOR, floorById } from '../campaign/runner-looks';
import { RunnerSprite } from '../services/runner-sprites.service';

/**
 * El **piso** comprado en la tienda (ver `campaign/runner-looks.ts`): la tira `scene-floor` (32×20: un filo claro arriba, una casilla
 * clara y una oscura, y el canto de madera debajo) se vuelve a pintar con las casillas del piso elegido. El canto de madera se queda
 * igual. Se pinta una vez por piso y tira.
 */

/** Las filas de casillas dentro de la baldosa: la 0 es el filo de luz y de la 12 para abajo va la madera. */
const SQUARE_ROWS = { top: 1, bottom: 12 };

const cache = new WeakMap<CanvasImageSource, Map<string, HTMLCanvasElement>>();

/** Las tiras con el piso `floorId` puesto (el de siempre las deja como están). */
export function withFloor(sprites: ReadonlyMap<string, RunnerSprite>, floorId: string): Map<string, RunnerSprite> {
  const result = new Map(sprites);
  const tile = sprites.get('scene-floor');
  if (!tile || floorId === DEFAULT_FLOOR) {
    return result;
  }
  const painted = paintFloor(tile, floorId);
  if (painted) {
    result.set('scene-floor', { ...tile, image: painted });
  }
  return result;
}

function paintFloor(tile: RunnerSprite, floorId: string): HTMLCanvasElement | null {
  let byFloor = cache.get(tile.image);
  if (!byFloor) {
    byFloor = new Map();
    cache.set(tile.image, byFloor);
  }
  const cached = byFloor.get(floorId);
  if (cached) {
    return cached;
  }
  try {
    const floor = floorById(floorId);
    const canvas = document.createElement('canvas');
    canvas.width = tile.frameW;
    canvas.height = tile.frameH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tile.image, 0, 0);
    const half = tile.frameW / 2;
    const rows = SQUARE_ROWS.bottom - SQUARE_ROWS.top;
    ctx.fillStyle = floor.light;
    ctx.fillRect(0, SQUARE_ROWS.top, half, rows);
    ctx.fillStyle = floor.dark;
    ctx.fillRect(half, SQUARE_ROWS.top, tile.frameW - half, rows);
    // El filo de luz: la casilla clara, más clara todavía
    ctx.fillStyle = lighten(floor.light, 0.45);
    ctx.fillRect(0, 0, tile.frameW, SQUARE_ROWS.top);
    byFloor.set(floorId, canvas);
    return canvas;
  } catch {
    return null;
  }
}

/** Un color `#rrggbb` mezclado con blanco en la proporción `amount` (0 a 1). */
function lighten(hex: string, amount: number): string {
  const value = parseInt(hex.slice(1), 16);
  const channel = (shift: number) => {
    const c = (value >> shift) & 0xff;
    return Math.round(c + (255 - c) * amount);
  };
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}
