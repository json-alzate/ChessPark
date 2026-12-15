/**
 * Pinta los **accesorios deportivos** (zapatillas, banda de sudor, muñequeras) sobre las tiras de un monstruo. Cada animación de
 * `pack.json` trae una tira de partes del mismo tamaño (`parts`): el canal rojo dice qué es cada píxel (los dos pies, las dos muñecas
 * y la franja de la frente; ver `tools/stream-assets/monster_simple.py`, `PART`). Aquí se recolorean esos píxeles, cuadro a cuadro,
 * así el accesorio se ajusta a la forma de cada pose sin dibujos nuevos. La regla es la misma que la de la vista previa de Python
 * (`tools/stream-assets/preview_outfits.py`): si cambias una, cambia la otra.
 */

import { accessoryById, RunnerOutfit } from '../campaign/runner-accessories';

/** El valor del canal rojo de cada parte en la tira de partes. */
export const OUTFIT_PART = { footBack: 10, footFront: 11, wristBack: 20, wristFront: 21, band: 30 } as const;

type Rgb = readonly [number, number, number];

function rgb(hex: string): Rgb {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Pinta el conjunto sobre los píxeles `rgba` (una tira de `frames` cuadros de `frameW` de ancho y `height` de alto), según la tira
 * de partes `parts` (mismo tamaño). Modifica `rgba`. Pura: sirve igual con un `ImageData` que en las pruebas.
 */
export function paintOutfit(rgba: Uint8ClampedArray, parts: Uint8ClampedArray, width: number, height: number, frameW: number, outfit: RunnerOutfit): void {
  const feet = outfit.feet ? accessoryById(outfit.feet) : null;
  const head = outfit.head ? accessoryById(outfit.head) : null;
  const wrists = outfit.wrists ? accessoryById(outfit.wrists) : null;
  if (!feet && !head && !wrists) {
    return;
  }
  const frames = Math.max(1, Math.floor(width / frameW));
  for (let f = 0; f < frames; f++) {
    // Los píxeles de cada parte en este cuadro y su caja
    const groups = new Map<number, { xs: number[]; ys: number[] }>();
    for (let y = 0; y < height; y++) {
      for (let x = f * frameW; x < (f + 1) * frameW; x++) {
        const i = (y * width + x) * 4;
        if (parts[i + 3] === 0 || rgba[i + 3] === 0) continue;
        const part = parts[i];
        let group = groups.get(part);
        if (!group) groups.set(part, (group = { xs: [], ys: [] }));
        group.xs.push(x);
        group.ys.push(y);
      }
    }
    for (const [part, { xs, ys }] of groups) {
      const x0 = Math.min(...xs);
      const x1 = Math.max(...xs);
      const y0 = Math.min(...ys);
      const y1 = Math.max(...ys);
      const set = (k: number, color: Rgb) => {
        const i = (ys[k] * width + xs[k]) * 4;
        rgba[i] = color[0];
        rgba[i + 1] = color[1];
        rgba[i + 2] = color[2];
      };
      if ((part === OUTFIT_PART.footBack || part === OUTFIT_PART.footFront) && feet) {
        // Zapatilla: suela abajo, la puntera (lo más adelantado de la fila de encima) del color de la suela y una raya en el lado
        const main = rgb(feet.main);
        const sole = rgb(feet.trim);
        const accent = rgb(feet.accent);
        let toe = -1;
        xs.forEach((x, k) => {
          if (ys[k] === y1 - 1) toe = Math.max(toe, x);
        });
        const stripeEnd = x0 + Math.max(1, Math.floor((x1 - x0 - 1) / 2));
        xs.forEach((x, k) => {
          const y = ys[k];
          if (y === y1 || (y === y1 - 1 && x === toe)) set(k, sole);
          else if (y === y1 - 1 && x >= x0 + 1 && x <= stripeEnd) set(k, accent);
          else set(k, main);
        });
      } else if (part === OUTFIT_PART.band && head) {
        // Banda de sudor: del color principal, con su logo de dos píxeles hacia la cara
        const main = rgb(head.main);
        const logo = rgb(head.trim);
        xs.forEach((x, k) => set(k, x >= x1 - 3 && x <= x1 - 2 ? logo : main));
      } else if ((part === OUTFIT_PART.wristBack || part === OUTFIT_PART.wristFront) && wrists) {
        // Muñequera: del color principal; si cabe, con una raya en medio
        const main = rgb(wrists.main);
        const stripe = rgb(wrists.trim);
        const mid = Math.floor((y0 + y1) / 2);
        xs.forEach((_x, k) => set(k, ys[k] === mid && y1 - y0 >= 3 ? stripe : main));
      }
    }
  }
}

/**
 * La tira vestida: un lienzo con la tira original y el conjunto pintado encima. `null` si no hay `canvas` (pruebas) o algo falla;
 * entonces se usa la tira sin vestir.
 */
export function dressStrip(image: CanvasImageSource & { width: number; height: number }, parts: CanvasImageSource, frameW: number, outfit: RunnerOutfit): HTMLCanvasElement | null {
  if (typeof document === 'undefined') {
    return null;
  }
  try {
    const { width, height } = image;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const scratch = document.createElement('canvas');
    scratch.width = width;
    scratch.height = height;
    const partsCtx = scratch.getContext('2d', { willReadFrequently: true });
    if (!ctx || !partsCtx) {
      return null;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0);
    partsCtx.drawImage(parts, 0, 0);
    const pixels = ctx.getImageData(0, 0, width, height);
    paintOutfit(pixels.data, partsCtx.getImageData(0, 0, width, height).data, width, height, frameW, outfit);
    ctx.putImageData(pixels, 0, 0);
    return canvas;
  } catch {
    return null;
  }
}
