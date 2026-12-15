import { BOARD_STYLE_OPTIONS, PIECES_STYLE_OPTIONS } from '@chesspark/board';
import { BoardStyle, PiecesStyle } from '@chesspark/models';

/**
 * El **estilo** del Chess Runner que se compra en la tienda con galletas: el set de piezas (las del camino, la historia y las
 * lecciones) y el piso (las casillas del tablero por el que se corre). Solo valen dentro del Chess Runner: lo que el usuario eligió
 * en Ajustes para el resto de la app no cuenta aquí. Se compran una vez y luego se elige cuál usar. Aquí solo hay datos y reglas
 * puras; los guarda la campaña (`pieceSets`, `pieces`, `floors`, `floor`) y los aplica `RunnerPiecesService` (piezas) y
 * `rendering/runner-floor.ts` (piso).
 */

export type RunnerLookKind = 'pieces' | 'floor';

/** El set de piezas que se tiene sin comprar nada. */
export const DEFAULT_PIECES: PiecesStyle = 'cburnett';
/** El piso de siempre del Chess Runner (el de la tira `scene-floor`), gratis. */
export const DEFAULT_FLOOR = 'runner';

export interface RunnerFloor {
  id: string;
  /** Galletas que cuesta (0, el de siempre). */
  price: number;
  /** Las casillas claras y oscuras. */
  light: string;
  dark: string;
}

/**
 * Lo que cuesta cada set de piezas, del más sencillo al más vistoso. Son caprichos de largo plazo, en la misma franja que los
 * monstruos (3000 a 20 000): un nivel nuevo da unas 35 a 55 galletas, así que cada set es una meta de varias semanas.
 */
const PIECE_PRICES: Readonly<Record<PiecesStyle, number>> = {
  cburnett: 0,
  fantasy: 3000,
  spatial: 3000,
  celtic: 4000,
  chessnut: 4000,
  rhosgfx: 5000,
  'kiwen-suwi': 5000,
  firi: 6500,
  totoy: 6500,
  papercut: 8000,
};

/** Lo que cuesta cada piso de los tableros de la app (el de siempre del Runner va aparte, gratis). */
const FLOOR_PRICES: Readonly<Record<string, number>> = {
  'chessboard-js': 1500,
  default: 1500,
  'chess-club': 2000,
  green: 2000,
  blue: 2000,
  'black-and-white': 2500,
  'blue-classic': 2500,
  'green-classic': 2500,
  sage: 3000,
  royal: 3500,
  purple: 3500,
};

export const RUNNER_PIECE_SETS: readonly { id: PiecesStyle; price: number }[] = PIECES_STYLE_OPTIONS.map((id) => ({
  id,
  price: PIECE_PRICES[id] ?? 5000,
}));

/** Los pisos: el de siempre y los colores de los tableros de la app (sin `default-contrast`, que pinta igual que `default`). */
export const RUNNER_FLOORS: readonly RunnerFloor[] = [
  { id: DEFAULT_FLOOR, price: 0, light: '#e9d8b4', dark: '#a8794d' },
  ...BOARD_STYLE_OPTIONS.filter((option) => option.name in FLOOR_PRICES).map((option) => ({
    id: option.name,
    price: FLOOR_PRICES[option.name],
    light: option.light,
    dark: option.dark,
  })),
];

const FLOORS_BY_ID = new Map(RUNNER_FLOORS.map((floor) => [floor.id, floor]));
const PIECE_IDS = new Set<string>(RUNNER_PIECE_SETS.map((set) => set.id));

export function floorById(id: string): RunnerFloor {
  return FLOORS_BY_ID.get(id) ?? FLOORS_BY_ID.get(DEFAULT_FLOOR)!;
}

export function isPiecesId(id: unknown): id is PiecesStyle {
  return typeof id === 'string' && PIECE_IDS.has(id);
}

export function isFloorId(id: unknown): id is string {
  return typeof id === 'string' && FLOORS_BY_ID.has(id);
}

/** Lo que cuesta un estilo; `null` si no existe. */
export function lookPrice(kind: RunnerLookKind, id: string): number | null {
  if (kind === 'pieces') {
    return isPiecesId(id) ? PIECE_PRICES[id] : null;
  }
  return isFloorId(id) ? floorById(id).price : null;
}

/** Los estilos guardados, sin nada que no exista y con el gratis siempre dentro; el elegido, solo si se tiene. */
export function sanitizeLooks(data: Record<string, unknown>): { pieceSets: PiecesStyle[]; pieces: PiecesStyle; floors: string[]; floor: string } {
  const pieceSets = [...new Set([DEFAULT_PIECES, ...(Array.isArray(data['pieceSets']) ? data['pieceSets'].filter(isPiecesId) : [])])];
  const floors = [...new Set([DEFAULT_FLOOR, ...(Array.isArray(data['floors']) ? data['floors'].filter(isFloorId) : [])])];
  const pieces = isPiecesId(data['pieces']) && pieceSets.includes(data['pieces']) ? data['pieces'] : DEFAULT_PIECES;
  const floor = isFloorId(data['floor']) && floors.includes(data['floor']) ? data['floor'] : DEFAULT_FLOOR;
  return { pieceSets, pieces, floors, floor };
}

/** El color del tablero del reto para un piso: el del mismo nombre; el de siempre del Runner se parece al de madera. */
export function boardStyleOf(floorId: string): BoardStyle {
  return floorId === DEFAULT_FLOOR || !isFloorId(floorId) ? 'chessboard-js' : (floorId as BoardStyle);
}
