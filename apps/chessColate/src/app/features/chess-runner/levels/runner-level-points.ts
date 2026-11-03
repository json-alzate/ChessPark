import { RunnerWorld } from '../campaign/runner-curriculum';
import { LevelKind } from './runner-level.model';

/**
 * Los 55 puntos del mapa como datos: qué es cada `zona:orden` (el mismo orden que `assets/images/map/map.json`) y qué temas tácticos
 * lleva. Es la opción B de `docs/personajes/NIVELES.md`: un tema por `pattern` y el jefe examina (supuesto por confirmar).
 * Los temas más comunes van al principio.
 */

export interface ZonePlan {
  zone: number;
  /** El tono del escenario (el mismo que le tocaba a la zona con el reparto de capítulos). */
  world: RunnerWorld;
  /** Capítulo cuyo fondo es el de esta zona (`zoneIndexForChapter`). */
  backdropChapter: number;
  /** Los tipos de sus puntos, en orden: el primero es `zona:1`. */
  kinds: readonly LevelKind[];
  /** Los temas de sus `pattern`, en orden. */
  themes: readonly string[];
}

const MEADOW: readonly LevelKind[] = ['pattern', 'pattern', 'pattern', 'rescue', 'pattern', 'pattern', 'camp', 'boss'];
const PLAINS: readonly LevelKind[] = ['pattern', 'pattern', 'rescue', 'pattern', 'pattern', 'camp', 'boss'];

export const ZONE_PLANS: readonly ZonePlan[] = [
  { zone: 1, world: 'day', backdropChapter: 0, kinds: MEADOW, themes: ['hangingPiece', 'mateIn1', 'fork', 'pin', 'advancedPawn'] },
  { zone: 2, world: 'sunset', backdropChapter: 3, kinds: MEADOW, themes: ['skewer', 'backRankMate', 'discoveredAttack', 'capturingDefender', 'attackingF2F7'] },
  { zone: 3, world: 'sunset', backdropChapter: 6, kinds: MEADOW, themes: ['deflection', 'attraction', 'doubleCheck', 'trappedPiece', 'sacrifice'] },
  { zone: 4, world: 'night', backdropChapter: 9, kinds: MEADOW, themes: ['xRayAttack', 'arabianMate', 'anastasiaMate', 'clearance', 'interference'] },
  { zone: 5, world: 'mist', backdropChapter: 12, kinds: PLAINS, themes: ['intermezzo', 'bodenMate', 'hookMate', 'dovetailMate'] },
  { zone: 6, world: 'dawn', backdropChapter: 15, kinds: PLAINS, themes: ['smotheredMate', 'mateIn2', 'mateIn3', 'quietMove'] },
  {
    zone: 7,
    world: 'storm',
    backdropChapter: 17,
    kinds: ['door', 'door', 'pattern', 'door', 'door', 'pattern', 'door', 'door', 'king'],
    themes: ['mateIn4', 'mateIn5'],
  },
];

/** El jefe de cada una de las seis primeras zonas (`assets/images/bosses/`); la 7 no tiene: es la guarida del Rey. */
const ZONE_BOSSES: readonly string[] = ['ardilla', 'conejo', 'mono', 'caballo', 'elefante', 'tortuga'];

export function zoneBoss(zone: number): string | null {
  return ZONE_BOSSES[zone - 1] ?? null;
}

/** La mezcla del Rey de las Sombras: lo más fino de cada tramo del mapa y termina en un mate. */
export const KING_THEMES: readonly string[] = ['fork', 'deflection', 'xRayAttack', 'mateIn3', 'mateIn4'];

/** El plan de una zona (de la 1 a la 7), si existe. */
export function zonePlan(zone: number): ZonePlan | null {
  return ZONE_PLANS.find((plan) => plan.zone === zone) ?? null;
}
