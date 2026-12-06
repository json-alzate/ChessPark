import { PieceMove, RunnerPieceKind } from '../models/runner.model';

/**
 * **Lo que estrena cada nivel** de las zonas 2 a 7: un obstáculo del mundo o algo nuevo que hacen las piezas del ejercicio (que salen
 * siempre todas: esto solo cambia cómo llegan). Desde ese punto del mapa la novedad entra en el repertorio y **puede volver, al azar, en
 * cualquier nivel posterior**: el generador (`runner-level-world.ts`) arma cada intento con una mezcla distinta de lo ya desbloqueado, y la
 * dificultad sube con cuántas cosas se mezclan y lo exigentes que salen. Ver `docs/personajes/NIVELES.md` § «Lo que estrena cada nivel».
 *
 * Cada zona viste lo suyo (y lo que vuelve de antes) a su manera: el charco que resbala es un charco en la Pradera, musgo en la Selva,
 * escarcha en el Cañón…; lo que vuela, golondrinas, guacamayos, murciélagos… (`rendering/hazards.ts`).
 */

/** Un obstáculo del mundo (va en el tramo hasta la antesala). */
export type WorldFeature =
  // lo de siempre, que ya estaba antes de la tabla
  | 'pits'
  | 'springs'
  | 'doubleGap'
  | 'thrower'
  | 'barrage'
  | 'bubbles'
  | 'stump'
  | 'slope'
  // lo que estrena cada nivel
  | 'slick'
  | 'birdMid'
  | 'roller'
  | 'branch'
  | 'drops'
  | 'birdLow'
  | 'swing'
  | 'boulder'
  | 'crumble'
  | 'spikes'
  | 'dark'
  | 'grass'
  | 'stampede'
  | 'wind'
  | 'mud'
  | 'fog'
  | 'sink';

/** Algo nuevo que hacen las piezas del ejercicio en la antesala (`PieceMove`; la dama mezcla embestir y saltar en diagonal). */
export type PieceFeature = PieceMove | 'queen';

export type LevelFeature = WorldFeature | PieceFeature;

/** La tabla: qué estrena cada `zona:orden`. Los que no salen (jefes, campamentos, la guarida) no estrenan nada: mezclan. */
export const UNLOCKS: Readonly<Record<string, LevelFeature>> = {
  '2:1': 'march',
  '2:2': 'slick',
  '2:3': 'charge',
  '2:5': 'birdMid',
  '2:6': 'roller',
  '3:1': 'hop',
  '3:2': 'branch',
  '3:3': 'drops',
  '3:5': 'birdLow',
  '3:6': 'swing',
  '4:1': 'leap',
  '4:2': 'boulder',
  '4:3': 'crumble',
  '4:5': 'spikes',
  '4:6': 'dark',
  '5:1': 'queen',
  '5:2': 'grass',
  '5:4': 'stampede',
  '5:5': 'wind',
  '6:1': 'mud',
  '6:2': 'fog',
  '6:4': 'sink',
  '6:5': 'step',
};

/** Lo de siempre (vacíos, setas, piezas que tiran cosas…), también en el repertorio, desde el punto donde ya se conocía. */
const BACKGROUND: Readonly<Record<string, readonly WorldFeature[]>> = {
  '2:1': ['pits', 'springs', 'doubleGap', 'thrower'],
  '2:3': ['barrage'],
  '3:1': ['bubbles', 'stump'],
  '4:1': ['slope'],
};

/** Las piezas de cada movimiento (la dama, con `queen`, hace `charge` o `leap`). */
export const MOVE_PIECE: Readonly<Record<PieceFeature, RunnerPieceKind>> = {
  march: 'pawn',
  charge: 'rook',
  hop: 'knight',
  leap: 'bishop',
  queen: 'queen',
  step: 'king',
};

export const isPieceFeature = (feature: LevelFeature): feature is PieceFeature => feature in MOVE_PIECE;

/** `zona:orden` como número para comparar posiciones en el mapa. */
const rank = (id: string): number => {
  const [zone, order] = id.split(':').map(Number);
  return zone * 100 + order;
};

/** Lo que ya se conoce al jugar `id` (lo suyo incluido): todo lo desbloqueado en ese punto o antes. */
export function unlockedAt(id: string): { world: WorldFeature[]; pieces: PieceFeature[] } {
  const here = rank(id);
  const world: WorldFeature[] = [];
  const pieces: PieceFeature[] = [];
  for (const [at, list] of Object.entries(BACKGROUND)) {
    if (rank(at) <= here) world.push(...list);
  }
  for (const [at, feature] of Object.entries(UNLOCKS)) {
    if (rank(at) > here) continue;
    if (isPieceFeature(feature)) pieces.push(feature);
    else world.push(feature);
  }
  return { world, pieces };
}

/** En qué zona se estrena cada cosa (lo de siempre, en la 2): sirve para que cada zona tire más de lo suyo. */
export function homeZone(feature: LevelFeature): number {
  const at = Object.entries(UNLOCKS).find(([, f]) => f === feature)?.[0] ?? Object.entries(BACKGROUND).find(([, list]) => list.includes(feature as WorldFeature))?.[0];
  return at ? Number(at.split(':')[0]) : 2;
}
