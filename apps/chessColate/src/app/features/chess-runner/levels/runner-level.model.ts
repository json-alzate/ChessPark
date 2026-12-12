import { RunnerWorld } from '../campaign/runner-curriculum';
import { RunnerSpan } from '../models/runner.model';

/**
 * Cómo se define un nivel del Chess Runner. Un nivel es un punto del mapa (`zona:orden`, ver `docs/personajes/NIVELES.md`) y se
 * describe con datos: un tema táctico y, por cada puerta, el tramo que lleva hasta ella y a qué ELO es su ejercicio. El juego
 * arma la carrera de cada puerta con `levels/runner-level.util.ts`; aquí no hay lógica.
 */

/** Cómo salen las piezas del ejercicio en la antesala (justo antes de la puerta, siempre sin vacíos). */
export type LevelAntechamber =
  /** Cada tipo de pieza del ejercicio una vez, de la más baja a la más alta. */
  | 'presentation'
  /** La presentación y, a continuación, todas las piezas mezcladas. */
  | 'parade';

/** Una puerta: un tramo hasta ella y la llave (el ejercicio). */
/** Lo que sube la dificultad de la carrera con cada puerta del nivel (como los 0,18 por ejercicio de un capítulo). */
export const DOOR_LEVEL_STEP = 0.18;

export interface LevelDoor {
  /** ELO del ejercicio respecto al ELO del perrito (el de ahora del tema, cuando haya ELO por tema). */
  eloOffset: number;
  /**
   * Lo que se corre antes de la antesala, en orden: vacíos y cintas de galletas. Un vacío nunca va el primero (hay que ver el
   * suelo antes) ni el último (la antesala necesita el suelo firme); entre dos vacíos hay siempre una cinta. Con `null`, lo
   * genera `levels/runner-level-gen.ts` a partir del ejercicio.
   */
  track: readonly RunnerSpan[] | null;
  antechamber: LevelAntechamber;
  /** El tema de esta puerta si no es el del nivel (los jefes, los portales y el campamento mezclan). */
  theme?: string;
  /** Este tramo lleva la estrella (una por punto). */
  star?: boolean;
}

/** Los tipos de punto del mapa que ya se pueden jugar como nivel. */
export type LevelKind = 'pattern' | 'boss' | 'rescue' | 'camp' | 'door' | 'king';

export interface RunnerLevelDef {
  /** `zona:orden`, el mismo identificador que el punto del mapa (`map.json`). */
  id: string;
  zone: number;
  order: number;
  kind: LevelKind;
  /** El tema táctico (el del catálogo de ejercicios) o, si la puerta lleva el suyo, el de la primera. */
  theme: string;
  /** Nivel de dificultad de la carrera (`difficultyForLevel`): velocidad y ritmo. Sube un poco con cada puerta. */
  difficulty: number;
  /** Ritmo sin piezas encadenadas ni huecos cortos: para los primeros niveles. */
  calm: boolean;
  /** Capítulo de la campaña cuyo fondo se usa mientras los niveles no tengan el suyo (el 0 es el bosque de la zona 1). */
  backdropChapter: number;
  /** El tono del escenario. */
  world?: RunnerWorld;
  /**
   * Si lo lleva, es un examen o un repaso: cada puerta da una sola oportunidad, sin llave de repuesto, y al final se pasa con
   * este número de ejercicios resueltos (el campamento, con 0: no se puede suspender).
   */
  passMark?: number;
  doors: readonly LevelDoor[];
}

/** Por dónde va quien juega un nivel. Es un dato plano; no se guarda a mitad de nivel. */
export interface LevelRun {
  id: string;
  /** La puerta que toca (0 a `doors.length - 1`); con todas abiertas, `doors.length`. */
  door: number;
  /** Fallos en el nivel (para la medalla) y en la puerta que toca (para que la llave de repuesto sea más fácil). */
  fails: number;
  failsInDoor: number;
}

export type LevelEvent =
  | { kind: 'doorOpened'; door: number }
  | { kind: 'doorStays'; door: number }
  /** Se abrió la última puerta: la bandera. `medal` va de 1 a 3 según los fallos. */
  | { kind: 'levelDone'; id: string; medal: 1 | 2 | 3 }
  /** Se acabó el examen sin llegar a los resueltos que pide: no pasa nada, se puede volver cuando se quiera. */
  | { kind: 'levelFailed'; id: string };
