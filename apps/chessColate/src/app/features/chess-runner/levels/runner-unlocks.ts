import { PieceMove, RunnerPieceKind } from '../models/runner.model';

/**
 * **Lo que estrena cada nivel** de las zonas 2 a 7: sobre todo **poderes de las piezas** (que cambian lo que hay que hacer y avisan antes
 * con un gesto) y, menos, obstáculos **propios de la zona** (las madrigueras de la Pradera, los cocos de la Selva, las vallas y la reja del
 * Cañón, los termiteros de la Sabana, los nenúfares del Pantano). Las piezas del ejercicio salen siempre todas: sus poderes solo cambian
 * cómo llegan. Desde ese punto del mapa la novedad entra en el repertorio y **puede volver, al azar, en cualquier nivel posterior**: el
 * generador (`runner-level-world.ts`) arma cada intento con una mezcla distinta de lo ya desbloqueado, y la dificultad sube con cuántas
 * cosas se mezclan y lo exigentes que salen. Ver `docs/personajes/NIVELES.md` § «Lo que estrena cada nivel».
 *
 * (Se quitaron, ✅ por Jheison: el charco que no dejaba saltar, el barro que lo frenaba y el viento; y los saltos de adorno de las piezas.)
 */

/**
 * Lo que va en el tramo hasta la antesala: los obstáculos del mundo y las **piezas que tiran** (el caballo herradurero y la torre
 * cañonera, que son poderes de pieza pero van en el tramo, plantadas tirando lo suyo).
 */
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
  | 'roller'
  | 'crumble'
  | 'spikes'
  | 'birdLow'
  // las piezas que tiran
  | 'kick'
  | 'cannon'
  // lo de cada zona
  | 'burrows'
  | 'birdMid'
  | 'drops'
  | 'branch'
  | 'swing'
  | 'fence'
  | 'gate'
  | 'boulder'
  | 'dark'
  | 'stampede'
  | 'mound'
  | 'grass'
  | 'sink'
  | 'lily'
  | 'fog';

/** Un poder de las piezas del ejercicio en la antesala (`PieceMove`; la dama hace lo de la torre o lo del alfil). */
export type PieceFeature = PieceMove | 'queen';

export type LevelFeature = WorldFeature | PieceFeature;

/**
 * La tabla: qué estrena cada `zona:orden`. Los que no salen (jefes, campamentos, la guarida) no estrenan nada: mezclan. Ocho de los 23
 * son poderes de pieza (y además en la antesala las piezas los usan cada vez más: `assignMoves`).
 */
export const UNLOCKS: Readonly<Record<string, LevelFeature>> = {
  // La Pradera (el Conejo): madrigueras y golondrinas
  '2:1': 'march',
  '2:2': 'burrows',
  '2:3': 'step',
  '2:5': 'birdMid',
  '2:6': 'hop',
  // La Selva (el Mono): cocos, lianas y ramas
  '3:1': 'leap',
  '3:2': 'drops',
  '3:3': 'branch',
  '3:5': 'tower',
  '3:6': 'swing',
  // El Cañón (el Caballo): herraduras, vallas, rejas y rocas
  '4:1': 'kick',
  '4:2': 'fence',
  '4:3': 'gate',
  '4:5': 'boulder',
  '4:6': 'dark',
  // La Sabana (el Elefante): estampida, termiteros y hierba alta
  '5:1': 'queen',
  '5:2': 'stampede',
  '5:4': 'mound',
  '5:5': 'grass',
  // El Pantano (la Tortuga): troncos que se hunden, nenúfares y niebla
  '6:1': 'sink',
  '6:2': 'lily',
  '6:4': 'fog',
  '6:5': 'cannon',
};

/** Lo de siempre (vacíos, setas, piezas que tiran cosas…), también en el repertorio, desde el punto donde ya se conocía. */
const BACKGROUND: Readonly<Record<string, readonly WorldFeature[]>> = {
  '2:1': ['pits', 'springs', 'doubleGap', 'thrower'],
  '2:3': ['barrage'],
  '2:5': ['roller'],
  '3:1': ['bubbles', 'stump'],
  '4:1': ['slope'],
  '4:3': ['crumble'],
  '4:6': ['spikes'],
  '6:2': ['birdLow'],
};

/** La pieza de cada poder (la dama, con `queen`, hace `tower` o `leap`). */
export const MOVE_PIECE: Readonly<Record<PieceFeature, RunnerPieceKind>> = {
  march: 'pawn',
  tower: 'rook',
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
