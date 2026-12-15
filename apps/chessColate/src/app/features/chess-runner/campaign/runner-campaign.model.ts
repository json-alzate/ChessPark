import { PiecesStyle } from '@chesspark/models';

import { RunnerOutfit } from './runner-accessories';
import { RunnerPowerId } from './runner-curriculum';

/** Lo que se lleva visto, acertado y fallado de un patrón. */
export interface PatternStat {
  solved: number;
  failed: number;
  /** Cuántos ejercicios de la campaña llevaba cuando se vio por última vez (para saber qué se está olvidando). */
  lastSeen: number;
}

/** Un repaso pendiente: unos ejercicios del patrón que peor se tiene, entre un capítulo y el siguiente. */
export interface PendingReview {
  theme: string;
  left: number;
}

/** Cómo está un personaje que ya salió de su jaula: liberado (aún sin jugar), en el camino, en su casilla del castillo o se fue. */
export type PackMemberState = 'freed' | 'road' | 'castle' | 'gone';

/** La ruta propia de un personaje. */
export interface PackMember {
  state: PackMemberState;
  /** El punto (`zona:orden`) que le toca: todos los anteriores ya los pasó. */
  point: string;
  /** Su medalla (1 a 3) en cada punto que ha pasado: cada uno lleva las suyas. */
  medals: Record<string, number>;
}

/** La manada: quién se juega, la ruta de cada uno y quién sigue en cada jaula (el que no está en `members`). */
export interface RunnerPack {
  active: string;
  members: Record<string, PackMember>;
  /** Por punto de rescate, quién espera dentro. */
  rescues: Record<string, string[]>;
}

/**
 * El progreso del jugador en el currículo: lo único del runner (con el récord) que se guarda en el dispositivo.
 * Es un dato plano y serializable.
 */
export interface RunnerCampaign {
  version: 3;
  /** Ronda en curso (0 la primera): al vencer al último guardián empieza otra con los mismos patrones, más difíciles. */
  round: number;
  /** Capítulo en curso dentro de la ronda (0 a `CHAPTERS.length - 1`). */
  chapter: number;
  /**
   * El ELO del perrito en el runner: sube al resolver y baja al fallar, como el de ajedrez. Con él se pide cada ejercicio.
   * Es solo del juego: no toca el ELO del usuario. 0 hasta la primera vez que se entra (entonces se parte del del usuario).
   */
  rating: number;
  /** El ELO más alto que ha tenido. */
  peakRating: number;
  /** Ejercicios resueltos del bloque en curso y fallos que llevan. */
  solvedInBlock: number;
  failsInBlock: number;
  /** Ejercicios jugados en total (resueltos o no). */
  puzzles: number;
  mastery: Record<string, PatternStat>;
  /** El ELO propio de cada tema ya jugado (ver `runner-theme-elo.util.ts`); el que falta empieza en el general. */
  themeElos: Record<string, number>;
  /** Poderes ganados, en orden. */
  powers: RunnerPowerId[];
  /** Estrellas (1 a 3) del mejor intento de cada capítulo terminado. */
  stars: number[];
  /** Medalla (1 a 3) del mejor intento de cada nivel terminado, por `zona:orden` (ver `levels/`). */
  medals: Record<string, number>;
  /** La manada y sus rutas; `null` hasta que se elige con quién empezar. */
  pack: RunnerPack | null;
  review: PendingReview | null;
  /** Lo que ya se vio de la historia y las lecciones, para no repetirlo. */
  seen: string[];
  /** Galletas que se tienen guardadas (se ganan corriendo y se gastan en pelajes). */
  cookies: number;
  /** Días seguidos jugando (resolviendo algún ejercicio) y el último día que se jugó (`AAAA-MM-DD`, del dispositivo). */
  days: number;
  lastDay: string;
  /** El pelaje que lleva el perrito y los que tiene desbloqueados. */
  skin: string;
  skins: string[];
  /** Los accesorios deportivos comprados en la tienda (ver `runner-accessories.ts`); sirven para toda la manada. */
  accessories: string[];
  /** Lo que lleva puesto cada monstruo, por id de la manada (`choco`, `luna`…): un accesorio comprado por sitio. */
  outfits: Record<string, RunnerOutfit>;
  /** Los sets de piezas comprados en la tienda (ver `runner-looks.ts`; el de siempre viene gratis) y el que se usa. */
  pieceSets: PiecesStyle[];
  pieces: PiecesStyle;
  /** Los pisos comprados (el de siempre viene gratis) y el que se usa. */
  floors: string[];
  floor: string;
}

/** Qué toca jugar ahora. */
export interface CampaignStep {
  kind: 'block' | 'review';
  chapter: number;
  theme: string;
  /** Puesto dentro del bloque (0 a 4) o del repaso. */
  index: number;
  /** Cuántos tiene el bloque o el repaso. */
  total: number;
  /** ELO del ejercicio respecto al ELO del perrito. */
  eloOffset: number;
}

export type CampaignEvent =
  | { kind: 'chapterComplete'; chapter: number; stars: number; power: RunnerPowerId | null; firstTime: boolean }
  | { kind: 'reviewStart'; theme: string }
  | { kind: 'reviewDone' }
  /** Se venció al último guardián de una ronda (`round` es la que acaba, desde 0). */
  | { kind: 'roundComplete'; round: number }
  /** El ELO del perrito cambió con un ejercicio. */
  | { kind: 'rating'; from: number; to: number }
  /** El ELO del tema tras un ejercicio. */
  | { kind: 'themeRating'; theme: string; to: number };
