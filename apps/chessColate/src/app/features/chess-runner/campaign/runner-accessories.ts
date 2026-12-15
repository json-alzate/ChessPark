/**
 * Los **accesorios deportivos** de la tienda del Chess Runner: zapatillas, bandas de sudor para la frente y muñequeras. Se compran
 * con galletas una sola vez y se le ponen a cualquier monstruo de la manada (uno por sitio: pies, frente y muñecas). Aquí solo hay
 * datos y reglas puras; los pinta `rendering/runner-outfit.ts` sobre las zonas que marca la tira de partes de cada animación
 * (`pack.json`, `parts`), y los guarda la campaña (`accessories`, `outfits`).
 */

/** Dónde se lleva: los pies (zapatillas), la frente (banda de sudor) o las muñecas (muñequeras). */
export type AccessorySlot = 'feet' | 'head' | 'wrists';

export const ACCESSORY_SLOTS: readonly AccessorySlot[] = ['feet', 'head', 'wrists'];

export interface RunnerAccessory {
  id: string;
  slot: AccessorySlot;
  /** Galletas que cuesta. */
  price: number;
  /** El color principal (el de la tarjeta). */
  main: string;
  /** Zapatillas: la suela y la puntera. Banda y muñequeras: su detalle (el logo de la banda, la raya de la muñequera). */
  trim: string;
  /** Zapatillas: la raya del lado. */
  accent: string;
}

/** Lo que lleva puesto un monstruo: un accesorio (su id) por sitio. */
export type RunnerOutfit = Partial<Record<AccessorySlot, string>>;

/**
 * El catálogo, de lo más barato a lo más caro dentro de cada sitio. Los precios van muy por debajo de un monstruo (3000 a 20 000):
 * un nivel nuevo da unas 35 a 55 galletas, así que una banda sale en pocos niveles y las doradas son un capricho de largo plazo.
 * Los colores de la vista previa de Python (`tools/stream-assets/preview_outfits.py`) son los mismos.
 */
export const RUNNER_ACCESSORIES: readonly RunnerAccessory[] = [
  { id: 'band_red', slot: 'head', price: 150, main: '#e8403a', trim: '#ffffff', accent: '#ffffff' },
  { id: 'band_blue', slot: 'head', price: 150, main: '#3d7be0', trim: '#ffffff', accent: '#ffffff' },
  { id: 'band_green', slot: 'head', price: 150, main: '#3fc27a', trim: '#ffffff', accent: '#ffffff' },
  { id: 'band_white', slot: 'head', price: 300, main: '#f4f4f0', trim: '#3d7be0', accent: '#3d7be0' },
  { id: 'band_gold', slot: 'head', price: 2000, main: '#ffd24a', trim: '#c98a1b', accent: '#c98a1b' },
  { id: 'wrist_red', slot: 'wrists', price: 120, main: '#e8403a', trim: '#ffffff', accent: '#ffffff' },
  { id: 'wrist_blue', slot: 'wrists', price: 120, main: '#3d7be0', trim: '#ffffff', accent: '#ffffff' },
  { id: 'wrist_white', slot: 'wrists', price: 250, main: '#f4f4f0', trim: '#3d7be0', accent: '#3d7be0' },
  { id: 'wrist_gold', slot: 'wrists', price: 1500, main: '#ffd24a', trim: '#c98a1b', accent: '#c98a1b' },
  { id: 'shoes_white', slot: 'feet', price: 300, main: '#f4f4f0', trim: '#c9ccd6', accent: '#e8403a' },
  { id: 'shoes_red', slot: 'feet', price: 600, main: '#e8403a', trim: '#ffffff', accent: '#ffd24a' },
  { id: 'shoes_blue', slot: 'feet', price: 900, main: '#3d7be0', trim: '#ffffff', accent: '#7fe0ff' },
  { id: 'shoes_black', slot: 'feet', price: 1200, main: '#2a2a31', trim: '#ffffff', accent: '#ff8a3d' },
  { id: 'shoes_neon', slot: 'feet', price: 1500, main: '#b8f03a', trim: '#2a2a31', accent: '#ff4fa3' },
  { id: 'shoes_gold', slot: 'feet', price: 4000, main: '#ffd24a', trim: '#fff6d8', accent: '#c98a1b' },
];

const BY_ID = new Map(RUNNER_ACCESSORIES.map((accessory) => [accessory.id, accessory]));

export function accessoryById(id: string): RunnerAccessory | null {
  return BY_ID.get(id) ?? null;
}

export function isAccessoryId(id: unknown): id is string {
  return typeof id === 'string' && BY_ID.has(id);
}

/** Lo que lleva puesto, sin huecos: solo accesorios que existen, que se tienen y en su sitio. */
export function cleanOutfit(raw: unknown, owned: readonly string[]): RunnerOutfit {
  const outfit: RunnerOutfit = {};
  if (!raw || typeof raw !== 'object') {
    return outfit;
  }
  for (const slot of ACCESSORY_SLOTS) {
    const id = (raw as Record<string, unknown>)[slot];
    if (isAccessoryId(id) && owned.includes(id) && accessoryById(id)?.slot === slot) {
      outfit[slot] = id;
    }
  }
  return outfit;
}

/** El conjunto con este accesorio puesto en su sitio (si ya lo llevaba, se lo quita). */
export function toggleAccessory(outfit: RunnerOutfit, id: string): RunnerOutfit {
  const accessory = accessoryById(id);
  if (!accessory) {
    return outfit;
  }
  const next = { ...outfit };
  if (next[accessory.slot] === id) {
    delete next[accessory.slot];
  } else {
    next[accessory.slot] = id;
  }
  return next;
}

/** Una clave estable del conjunto (para la caché de tiras vestidas); vacía si no lleva nada. */
export function outfitKey(outfit: RunnerOutfit | null | undefined): string {
  if (!outfit) {
    return '';
  }
  return ACCESSORY_SLOTS.map((slot) => outfit[slot] ?? '')
    .filter(Boolean)
    .join('+');
}
