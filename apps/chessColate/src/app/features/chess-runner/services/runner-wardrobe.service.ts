import { Injectable, signal } from '@angular/core';

import { outfitKey, RunnerOutfit } from '../campaign/runner-accessories';
import { dressStrip } from '../rendering/runner-outfit';

/**
 * El armario de la manada en la memoria de la app: qué lleva puesto cada monstruo (lo guarda la campaña, `outfits`; la página lo
 * copia aquí cada vez que cambia) y las tiras ya vestidas. Así los que dibujan a un monstruo (la carrera, las escenas, la tienda,
 * la pantalla inicial) lo ven con sus accesorios sin que nadie se los pase. No guarda nada en el dispositivo.
 */
@Injectable({ providedIn: 'root' })
export class RunnerWardrobeService {
  /** Lo que lleva cada uno, por id de la manada (`choco`, `luna`…). */
  readonly outfits = signal<Readonly<Record<string, RunnerOutfit>>>({});

  private readonly strips = new Map<string, Promise<HTMLCanvasElement | null>>();
  private readonly urls = new Map<string, Promise<string | null>>();

  set(outfits: Readonly<Record<string, RunnerOutfit>>): void {
    this.outfits.set(outfits);
  }

  /** Lo que lleva un personaje; vale el id de la manada o el de `pack.json` (`choco_monstruo`). */
  outfitOf(characterId: string): RunnerOutfit {
    return this.outfits()[characterId.replace(/_monstruo$/, '')] ?? {};
  }

  /**
   * La tira `url` con el conjunto pintado según su tira de partes `partsUrl`. `null` si no lleva nada, no hay partes o algo no
   * carga (entonces se usa la tira sin vestir). Se guarda por tira y conjunto.
   */
  dressedStrip(url: string, partsUrl: string | null | undefined, frameW: number, outfit: RunnerOutfit): Promise<HTMLCanvasElement | null> {
    const key = outfitKey(outfit);
    if (!key || !partsUrl) {
      return Promise.resolve(null);
    }
    const cacheKey = `${url}|${key}`;
    let cached = this.strips.get(cacheKey);
    if (!cached) {
      cached = Promise.all([loadImage(url), loadImage(partsUrl)])
        .then(([image, parts]) => dressStrip(image, parts, frameW, outfit))
        .catch(() => null);
      this.strips.set(cacheKey, cached);
    }
    return cached;
  }

  /** Lo mismo como URL de datos (para un fondo CSS, como `app-pack-sprite`). */
  dressedUrl(url: string, partsUrl: string | null | undefined, frameW: number, outfit: RunnerOutfit): Promise<string | null> {
    const key = outfitKey(outfit);
    if (!key || !partsUrl) {
      return Promise.resolve(null);
    }
    const cacheKey = `${url}|${key}`;
    let cached = this.urls.get(cacheKey);
    if (!cached) {
      cached = this.dressedStrip(url, partsUrl, frameW, outfit).then((canvas) => {
        try {
          return canvas ? canvas.toDataURL('image/png') : null;
        } catch {
          return null;
        }
      });
      this.urls.set(cacheKey, cached);
    }
    return cached;
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (typeof Image === 'undefined') {
      reject(new Error('sin Image'));
      return;
    }
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`no cargó ${src}`));
    image.src = src;
  });
}
