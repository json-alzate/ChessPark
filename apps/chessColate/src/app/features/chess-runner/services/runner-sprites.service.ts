import { inject, Injectable } from '@angular/core';

import { outfitKey } from '../campaign/runner-accessories';
import { RunnerWardrobeService } from './runner-wardrobe.service';

import { zoneIndexForChapter } from '../utils/runner-world.util';

/** Una tira de cuadros de la hoja de sprites del runner. */
export interface RunnerSprite {
  image: CanvasImageSource;
  frameW: number;
  frameH: number;
  frames: number;
  fps: number;
  /** A qué escala se dibuja; sin ella, a su tamaño. */
  scale?: number;
}

/** Las piezas de nivel de una zona, por nombre (`platform`, `void`, `thrower`…). */
export type RunnerLevelKit = ReadonlyMap<string, RunnerSprite>;

interface RunnerManifest {
  sprites: Record<string, { file: string; frameW: number; frameH: number; frames: number; fps: number }>;
}

/** Una capa del fondo de una zona: un tile que se repite a lo ancho, con su fila y su paralaje. */
export interface RunnerZoneLayer {
  name: string;
  image: CanvasImageSource;
  /** Ancho del tile (se repite) y alto, en píxeles lógicos. */
  w: number;
  h: number;
  /** Fila del lienzo lógico donde va su borde de arriba. */
  y: number;
  /** Paralaje: cuánto se mueve por cada píxel que avanza el suelo. */
  speed: number;
}

/** El fondo de una zona del mapa (cielo, lejanía, cerca y borde de tierra), en orden de dibujo: el cielo primero. */
export interface RunnerZoneBackdrop {
  id: string;
  name: string;
  /** Puntos de la zona en el mapa: con ellos se reparten los capítulos entre las zonas (`zoneIndexForChapter`). */
  points: number;
  /** Lo oscura que es (0 = bosque, 6 = guarida), la misma del mapa: en las oscuras el perrito y las piezas negras llevan filo claro. */
  darkness: number;
  /** ¿Pasan las nubes del escenario por delante de su cielo? */
  clouds: boolean;
  layers: RunnerZoneLayer[];
}

type ZoneLayerEntry = Omit<RunnerZoneLayer, 'image'> & { file: string };

/** Una zona tal como la describe `zones.json`, sin sus imágenes. */
interface ZoneEntry extends Omit<RunnerZoneBackdrop, 'layers'> {
  layers: ZoneLayerEntry[];
}

interface ZonesManifest {
  zones: Record<
    string,
    { name: string; points: number; darkness?: number; clouds?: boolean; layers?: ZoneLayerEntry[] }
  >;
}

/** Capas que se pueden dibujar: el cielo primero (tapa todo el lienzo) y cada una con su archivo, ancho, fila y paralaje. */
function drawableLayers(layers: readonly ZoneLayerEntry[]): boolean {
  return (
    layers.length > 0 &&
    layers[0].name === 'sky' &&
    layers.every(
      (layer) => typeof layer.file === 'string' && layer.w > 0 && Number.isFinite(layer.y) && Number.isFinite(layer.speed),
    )
  );
}

/**
 * Carga los assets pixel-art del runner (los genera `tools/stream-assets/export_runner.py`): lee
 * `runner.json` y baja cada tira una sola vez; las siguientes carreras la reutilizan.
 */
@Injectable({ providedIn: 'root' })
export class RunnerSpritesService {
  private readonly BASE = 'assets/images/runner/';
  /** Los fondos por zona (`tools/stream-assets/export_runner_zones.py`), aparte para no tocar `runner.json`. */
  private readonly ZONES_BASE = 'assets/images/runner-zones/';
  private cache: Promise<Map<string, RunnerSprite>> | null = null;
  private zoneListCache: Promise<ZoneEntry[]> | null = null;
  private zoneCache = new Map<string, Promise<RunnerZoneBackdrop | null>>();
  /** Las piezas de nivel por bioma (`tools/stream-assets/export_levels.py`). */
  private readonly LEVELS_BASE = 'assets/images/runner-levels/';
  private levelKitCache = new Map<number, Promise<RunnerLevelKit | null>>();

  /** Hasta qué alto de celda corre un personaje tal cual; los más grandes se reducen para no tapar la carrera (su caja de choque es la misma). */
  private readonly MAX_RUNNER_CELL_H = 47;
  /** Los personajes de la manada (`pack.json`), por id. */
  private readonly PACK_BASE = 'assets/images/pack/';
  private readonly BOSSES_BASE = 'assets/images/bosses/';
  private characterCache = new Map<string, Promise<ReadonlyMap<string, RunnerSprite> | null>>();
  /** Lo que lleva puesto cada monstruo (sus accesorios de la tienda): las tiras se cargan ya vestidas. */
  private readonly wardrobe = inject(RunnerWardrobeService);

  /**
   * Las tiras de un personaje de la manada con los nombres del perrito (`dog-run`…), para que corra él, **con los accesorios que
   * lleva puestos** (`RunnerWardrobeService`). **Nunca falla**: si algo no carga, `null`, y corre el perrito de siempre. Lo que falla
   * no se queda guardado.
   */
  loadCharacter(id: string, all = false): Promise<ReadonlyMap<string, RunnerSprite> | null> {
    // Con `all`, también sus animaciones de personalidad (las escenas de la historia: `sleep`, `scared`, `howl`…)
    const outfit = outfitKey(this.wardrobe.outfitOf(id));
    const key = `${all ? `${id}:all` : id}${outfit ? `|${outfit}` : ''}`;
    const cached = this.characterCache.get(key);
    if (cached) {
      return cached;
    }
    const promise = this.fetchCharacter(id, all).catch((error) => {
      console.warn('Chess Runner: no se cargó el personaje', id, error);
      this.characterCache.delete(key);
      return null;
    });
    this.characterCache.set(key, promise);
    return promise;
  }

  /**
   * Las tiras de un jefe (`bosses.json`) por nombre, `boss-<animación>` (el Rey: `idle`, `fly`, `shush`…), para las escenas de la
   * historia. Si el jefe lleva armadura de hojalata, también sus tiras con menos piezas (`boss-idle-a3`, `boss-throw-a1`…) y las
   * piezas sueltas (`boss-armor`). Si no cargan, `null` y la escena sigue sin él.
   */
  loadBoss(id: string): Promise<ReadonlyMap<string, RunnerSprite> | null> {
    const key = `boss:${id}`;
    const cached = this.characterCache.get(key);
    if (cached) {
      return cached;
    }
    const promise = this.fetchBoss(id).catch((error) => {
      console.warn('Chess Runner: no se cargó el jefe', id, error);
      this.characterCache.delete(key);
      return null;
    });
    this.characterCache.set(key, promise);
    return promise;
  }

  private async fetchBoss(id: string): Promise<ReadonlyMap<string, RunnerSprite>> {
    const response = await fetch(`${this.BOSSES_BASE}bosses.json`);
    if (!response.ok) {
      throw new Error(`No se pudo cargar bosses.json (${response.status})`);
    }
    const manifest = (await response.json()) as {
      bosses: Record<
        string,
        {
          cellW: number;
          cellH: number;
          animations: Record<string, { file: string; frames: number; fps: number }>;
          projectile?: { file: string; frames: number; fps: number; frameW: number; frameH: number };
          armor?: {
            file: string;
            frameW: number;
            frameH: number;
            order: string[];
            levels: Record<string, Record<string, { file: string; frames: number; fps: number }>>;
          };
        }
      >;
    };
    const boss = manifest.bosses[id];
    if (!boss) {
      throw new Error(`bosses.json no trae a ${id}`);
    }
    const entries = await Promise.all(
      Object.entries(boss.animations).map(async ([name, animation]) => {
        const sprite: RunnerSprite = {
          image: await this.loadImage(`${this.BOSSES_BASE}${animation.file}`),
          frameW: boss.cellW,
          frameH: boss.cellH,
          frames: animation.frames,
          fps: animation.fps,
        };
        return [`boss-${name}`, sprite] as const;
      })
    );
    const shot = boss.projectile;
    if (shot) {
      const image = await this.loadImage(`${this.BOSSES_BASE}${shot.file}`).catch(() => null);
      if (image) entries.push(['boss-projectile', { image, frameW: shot.frameW, frameH: shot.frameH, frames: shot.frames, fps: shot.fps }] as const);
    }
    // La armadura: si una tira no carga, el jefe sale con la de siempre (las 4 piezas)
    const armor = boss.armor;
    if (armor) {
      const levels = Object.entries(armor.levels).flatMap(([n, anims]) => Object.entries(anims).map(([name, animation]) => ({ key: `boss-${name}-a${n}` as const, animation })));
      const loaded = await Promise.all(
        levels.map(async ({ key, animation }) => {
          const image = await this.loadImage(`${this.BOSSES_BASE}${animation.file}`).catch(() => null);
          return image ? ([key, { image, frameW: boss.cellW, frameH: boss.cellH, frames: animation.frames, fps: animation.fps }] as const) : null;
        })
      );
      entries.push(...loaded.filter((entry): entry is NonNullable<typeof entry> => entry !== null));
      const pieces = await this.loadImage(`${this.BOSSES_BASE}${armor.file}`).catch(() => null);
      if (pieces) entries.push(['boss-armor', { image: pieces, frameW: armor.frameW, frameH: armor.frameH, frames: armor.order.length, fps: 0 }] as const);
    }
    return new Map(entries);
  }

  private async fetchCharacter(id: string, all = false): Promise<ReadonlyMap<string, RunnerSprite>> {
    const response = await fetch(`${this.PACK_BASE}pack.json`);
    if (!response.ok) {
      throw new Error(`No se pudo cargar pack.json (${response.status})`);
    }
    const manifest = (await response.json()) as {
      characters: Record<string, { cellW: number; cellH: number; animations: Record<string, { file: string; frames: number; fps: number; parts?: string }> }>;
    };
    const outfit = this.wardrobe.outfitOf(id);
    const character = manifest.characters[id];
    if (!character) {
      throw new Error(`pack.json no trae a ${id}`);
    }
    const names = all ? Object.keys(character.animations) : ['run', 'jump', 'hurt', 'happy', 'idle'];
    const entries = await Promise.all(
      names.map(async (name) => {
        const animation = character.animations[name];
        const url = `${this.PACK_BASE}${animation.file}`;
        const parts = animation.parts ? `${this.PACK_BASE}${animation.parts}` : null;
        // Vestido si lleva algo y la tira trae sus partes; si no, tal cual
        const dressed = await this.wardrobe.dressedStrip(url, parts, character.cellW, outfit);
        const sprite: RunnerSprite = {
          image: dressed ?? (await this.loadImage(url)),
          frameW: character.cellW,
          frameH: character.cellH,
          frames: animation.frames,
          fps: animation.fps,
          scale: Math.min(1, this.MAX_RUNNER_CELL_H / character.cellH),
        };
        return [`dog-${name}`, sprite] as const;
      })
    );
    return new Map(entries);
  }

  load(): Promise<Map<string, RunnerSprite>> {
    if (!this.cache) {
      this.cache = this.fetchAll().catch((error) => {
        // Que un fallo de red no deje la carga fallida para siempre: la próxima vez se reintenta
        this.cache = null;
        throw error;
      });
    }
    return this.cache;
  }

  private async fetchAll(): Promise<Map<string, RunnerSprite>> {
    const response = await fetch(`${this.BASE}runner.json`);
    if (!response.ok) {
      throw new Error(`No se pudo cargar runner.json (${response.status})`);
    }
    const manifest = (await response.json()) as RunnerManifest;

    const entries = await Promise.all(
      Object.entries(manifest.sprites).map(async ([name, sprite]) => {
        const image = await this.loadImage(`${this.BASE}${sprite.file}`);
        const loaded: RunnerSprite = {
          image,
          frameW: sprite.frameW,
          frameH: sprite.frameH,
          frames: sprite.frames,
          fps: sprite.fps,
        };
        return [name, loaded] as const;
      })
    );
    return new Map(entries);
  }

  /**
   * El fondo de la zona del mapa en la que cae el capítulo `chapter` (de `chapterCount`), con el mismo reparto que el mapa
   * (`zoneIndexForChapter`). Solo baja `zones.json` (una vez) y las capas de **esa** zona (unos pocos KB; cada zona una vez).
   * **Nunca falla**: sin `zones.json`, con la zona mal descrita o si alguna de sus capas no carga, `null`, y quien dibuja usa
   * el escenario de siempre. Lo que falla no se queda guardado: la próxima vez se reintenta.
   */
  loadZoneForChapter(chapter: number, chapterCount: number): Promise<RunnerZoneBackdrop | null> {
    return this.zoneList().then((zones) => {
      const zone = zones[zoneIndexForChapter(zones.map((entry) => entry.points), chapter, chapterCount)];
      return zone ? this.loadZone(zone) : null;
    });
  }

  /**
   * Las piezas de nivel de una zona (`levels.json`): vacíos, plataformas, piezas que tiran y lo que tiran. **Nunca falla**: sin ellas,
   * `null`, y quien dibuja usa unas formas sencillas. Lo que falla no se queda guardado.
   */
  loadLevelKit(zone: number): Promise<RunnerLevelKit | null> {
    let cached = this.levelKitCache.get(zone);
    if (!cached) {
      cached = this.fetchLevelKit(zone).then((kit) => {
        if (!kit) this.levelKitCache.delete(zone);
        return kit;
      });
      this.levelKitCache.set(zone, cached);
    }
    return cached;
  }

  private async fetchLevelKit(zone: number): Promise<RunnerLevelKit | null> {
    try {
      const response = await fetch(`${this.LEVELS_BASE}levels.json`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const manifest = (await response.json()) as { zones?: Record<string, { sprites?: Record<string, RunnerManifest['sprites'][string]> }> };
      const sprites = Object.entries(manifest.zones?.[zone]?.sprites ?? {});
      if (sprites.length === 0) return null;
      const entries = await Promise.all(
        sprites.map(async ([name, sprite]) => {
          const image = await this.loadImage(`${this.LEVELS_BASE}${sprite.file}`);
          return [name, { image, frameW: sprite.frameW, frameH: sprite.frameH, frames: sprite.frames, fps: sprite.fps }] as const;
        }),
      );
      return new Map(entries);
    } catch (error) {
      console.warn(`Chess Runner: sin piezas de nivel para la zona ${zone}`, error);
      return null;
    }
  }

  private zoneList(): Promise<ZoneEntry[]> {
    if (!this.zoneListCache) {
      this.zoneListCache = this.fetchZoneList().then((zones) => {
        if (zones.length === 0) this.zoneListCache = null;
        return zones;
      });
    }
    return this.zoneListCache;
  }

  /** Las zonas de `zones.json` en orden (zona 1 primero). Una zona mal descrita se queda en su sitio: no descuadra el reparto. */
  private async fetchZoneList(): Promise<ZoneEntry[]> {
    try {
      const response = await fetch(`${this.ZONES_BASE}zones.json`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const manifest = (await response.json()) as ZonesManifest;
      return Object.entries(manifest?.zones ?? {})
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([id, zone]) => ({
          id,
          name: zone.name,
          points: Number.isFinite(zone.points) ? zone.points : 0,
          darkness: Number.isFinite(zone.darkness) ? (zone.darkness as number) : 0,
          clouds: zone.clouds !== false,
          layers: Array.isArray(zone.layers) ? zone.layers : [],
        }));
    } catch (error) {
      console.warn('Chess Runner: sin fondos por zona, se usa el escenario de siempre', error);
      return [];
    }
  }

  private loadZone(zone: ZoneEntry): Promise<RunnerZoneBackdrop | null> {
    let cached = this.zoneCache.get(zone.id);
    if (!cached) {
      cached = this.fetchZone(zone).then((backdrop) => {
        if (!backdrop) this.zoneCache.delete(zone.id);
        return backdrop;
      });
      this.zoneCache.set(zone.id, cached);
    }
    return cached;
  }

  private async fetchZone(zone: ZoneEntry): Promise<RunnerZoneBackdrop | null> {
    if (!drawableLayers(zone.layers)) {
      console.warn(`Chess Runner: el fondo de la zona ${zone.id} está mal descrito en zones.json`);
      return null;
    }
    try {
      const layers = await Promise.all(
        zone.layers.map(async (layer) => ({ ...layer, image: await this.loadImage(`${this.ZONES_BASE}${layer.file}`) })),
      );
      return { ...zone, layers };
    } catch (error) {
      console.warn(`Chess Runner: el fondo de la zona ${zone.id} no cargó`, error);
      return null;
    }
  }

  private loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
      image.src = src;
    });
  }
}
