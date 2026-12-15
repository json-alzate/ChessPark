import { RunnerWorld } from '../campaign/runner-curriculum';
import { LevelKind } from './runner-level.model';

/**
 * Los 55 puntos del mapa como datos: qué es cada `zona:orden` (el mismo orden que `assets/images/map/map.json`) y qué temas tácticos
 * lleva. Es la opción B de `docs/personajes/NIVELES.md`: un tema por `pattern` y el jefe examina (supuesto por confirmar).
 *
 * **La progresión de los temas** (`docs/personajes/NIVELES.md`, «Los temas tácticos a lo largo del mapa»): cada uno de los 30 temas con
 * lección se estrena **una sola vez**, solo, en su `pattern`, y después vuelve mezclado (jaula, campamento, jefe, portales y Rey). Van de
 * lo que se ve de un vistazo a lo que hay que preparar, y por familias, para que cada tema se apoye en el anterior: la clavada antes del
 * pincho, el ataque a la descubierta antes del jaque doble, la desviación antes de la atracción. Los mates suben de uno en uno:
 * mate en 1 → del pasillo → mate en 2 → de la coz → árabe → mate en 3 → los mates con nombre → mate en 4 y en 5. Dentro de cada zona, el
 * último tema es el más difícil (el jefe lo pide en su última ronda).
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
  // Lo básico: ganar material suelto, el primer mate, el ataque doble, el mate del pasillo y la clavada
  { zone: 1, world: 'day', backdropChapter: 0, kinds: MEADOW, themes: ['hangingPiece', 'mateIn1', 'fork', 'backRankMate', 'pin'] },
  // Las líneas y lo que se destapa: el pincho (hermano de la clavada), la pieza atrapada, la descubierta, el peón que corona y el mate en 2
  { zone: 2, world: 'sunset', backdropChapter: 3, kinds: MEADOW, themes: ['skewer', 'trappedPiece', 'discoveredAttack', 'advancedPawn', 'mateIn2'] },
  // Quitar defensores: el jaque doble (tras la descubierta), capturar al defensor, el mate de la coz, f2/f7 y la desviación
  { zone: 3, world: 'sunset', backdropChapter: 6, kinds: MEADOW, themes: ['doubleCheck', 'capturingDefender', 'smotheredMate', 'attackingF2F7', 'deflection'] },
  // Llevar al rey a la trampa: la atracción (tras la desviación), el mate árabe, el sacrificio, los rayos X y el mate en 3
  { zone: 4, world: 'night', backdropChapter: 9, kinds: MEADOW, themes: ['attraction', 'arabianMate', 'sacrifice', 'xRayAttack', 'mateIn3'] },
  // Lo fino: los mates con nombre, la jugada intermedia y despejar una línea
  { zone: 5, world: 'mist', backdropChapter: 12, kinds: PLAINS, themes: ['anastasiaMate', 'intermezzo', 'bodenMate', 'clearance'] },
  // Lo más fino: el mate del gancho, la interferencia, el mate de Cozio y la jugada tranquila
  { zone: 6, world: 'dawn', backdropChapter: 15, kinds: PLAINS, themes: ['hookMate', 'interference', 'dovetailMate', 'quietMove'] },
  // La guarida: el gran repaso en los portales y, de nuevo, los mates largos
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

/**
 * La mezcla de Antirex, de la ronda más fácil a la más difícil: un tema de cada tramo del mapa (el ataque doble del Bosque, la descubierta
 * de la Pradera, la desviación de la Selva, la jugada intermedia de la Sabana) y termina en un mate largo de su guarida.
 */
export const KING_THEMES: readonly string[] = ['fork', 'discoveredAttack', 'deflection', 'intermezzo', 'mateIn4'];

/** El plan de una zona (de la 1 a la 7), si existe. */
export function zonePlan(zone: number): ZonePlan | null {
  return ZONE_PLANS.find((plan) => plan.zone === zone) ?? null;
}
