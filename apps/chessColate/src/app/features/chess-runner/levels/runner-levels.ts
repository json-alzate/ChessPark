import { BLOCK_ELO_OFFSETS, REVIEW_ELO_OFFSET } from '../campaign/runner-curriculum';
import { difficultyForLevel, HOLE_WIDTH } from '../config/runner.config';
import { KING_THEMES, ZONE_PLANS, ZonePlan } from './runner-level-points';
import { DOOR_LEVEL_STEP, LevelDoor, LevelKind, RunnerLevelDef } from './runner-level.model';
import { DISCOVERY_TRACKS } from './runner-levels-discoveries';
import { ZONE1_TRACKS } from './runner-levels-zone1';

/**
 * Los niveles, por `zona:orden`: uno por punto del mapa (`assets/images/map/map.json`). El `1:1` está escrito a mano (es la primera
 * sesión) y los tramos del resto del Bosque también (`runner-levels-zone1.ts`, como mundos de Mario). Los puntos de las zonas 2 a 7 salen
 * de la tabla de puntos (`runner-level-points.ts`) y sus tramos también están escritos a mano, uno que estrena algo por punto
 * (`runner-levels-discoveries.ts`); los jefes (una batalla) y lo que no tenga tramo escrito se generan al jugarlos (`runner-level-gen.ts`).
 */

/** Los ejercicios de un punto de tema, y de un portal: suben −100, 0 y +100. */
const POINT_OFFSETS: readonly number[] = [-100, 0, 100];
/** Ejercicios del campamento: mezclados y sin presión. */
const CAMP_SIZE = 5;
/** El examen del jefe y del Rey: se pasa con 4 de 5. */
const EXAM_PASS_MARK = 4;
/** Cuánto sube la dificultad de la carrera con la zona y con el orden, sin llegar a volverse injugable. */
const ZONE_LEVEL_STEP = 1.5;
const ORDER_LEVEL_STEP = 0.12;
/** Los primeros puntos llevan un ritmo sin piezas encadenadas. */
const CALM_ORDERS = 3;
/** Qué zona repasa cada portal de la zona 7, por su orden. */
const PORTAL_ZONE: Readonly<Record<number, number>> = { 1: 1, 2: 2, 4: 3, 5: 4, 7: 5, 8: 6 };

/**
 * `1:1` · Bosque · pieza colgada. El primero que se juega: lo único nuevo es correr y resolver.
 * - Puerta 1: un tramo llano de galletas, sin vacíos, para entender el control.
 * - Puerta 2: el primer vacío (corto) y la estrella, antes de la antesala.
 * - Puerta 3: dos vacíos normales y la antesala completa (presentación y desfile).
 * Los ejercicios suben −100, 0 y +100 respecto al ELO del perrito.
 */
const LEVEL_1_1: RunnerLevelDef = {
  id: '1:1',
  zone: 1,
  order: 1,
  kind: 'pattern',
  theme: 'hangingPiece',
  difficulty: 1,
  calm: true,
  backdropChapter: 0,
  doors: [
    {
      eloOffset: -100,
      track: [{ kind: 'cookies', seconds: 5 }],
      antechamber: 'presentation',
    },
    {
      eloOffset: 0,
      track: [
        { kind: 'cookies', seconds: 2 },
        { kind: 'hole', width: HOLE_WIDTH.short },
        { kind: 'cookies', seconds: 2, star: true, shape: 1 },
        { kind: 'cookies', seconds: 3 },
      ],
      antechamber: 'presentation',
    },
    {
      eloOffset: 100,
      track: [
        { kind: 'cookies', seconds: 1.5 },
        { kind: 'hole', width: HOLE_WIDTH.normal },
        { kind: 'cookies', seconds: 2.5, shape: 1 },
        { kind: 'hole', width: HOLE_WIDTH.normal },
        { kind: 'cookies', seconds: 2 },
      ],
      antechamber: 'parade',
    },
  ],
};

/** Las puertas que suben de una lista de desvíos; la última lleva la antesala completa y la estrella va en `starDoor`. */
function doorsOf(offsets: readonly number[], themes: readonly (string | undefined)[], starDoor: number): LevelDoor[] {
  return offsets.map((eloOffset, index) => ({
    eloOffset,
    track: null,
    antechamber: index === offsets.length - 1 ? 'parade' : 'presentation',
    theme: themes[index],
    star: index === starDoor,
  }));
}

/** Los temas del jefe: los de su zona y uno de la anterior («lo que el jefe te recuerda»). */
function bossThemes(plan: ZonePlan): string[] {
  const own = plan.themes.slice(0, 4);
  const previous = ZONE_PLANS[plan.zone - 2]?.themes[0];
  return previous ? [own[0], own[1], previous, own[2], own[3] ?? own[0]] : [...plan.themes];
}

/** Los temas de un punto. `camp` usa de partida los de su zona: el juego los cambia por los que convenga repasar al entrar. */
function doorsFor(kind: LevelKind, plan: ZonePlan, order: number, patternIndex: number): { theme: string; doors: LevelDoor[]; passMark?: number } {
  const zoneThemes = plan.themes;
  switch (kind) {
    case 'pattern':
      return { theme: zoneThemes[patternIndex], doors: doorsOf(POINT_OFFSETS, [], 1) };
    case 'boss': {
      const themes = bossThemes(plan);
      return { theme: themes[0], doors: doorsOf(BLOCK_ELO_OFFSETS, themes, 2), passMark: EXAM_PASS_MARK };
    }
    case 'king':
      return { theme: KING_THEMES[0], doors: doorsOf(BLOCK_ELO_OFFSETS, KING_THEMES, 2), passMark: EXAM_PASS_MARK };
    case 'door': {
      const portal = ZONE_PLANS[(PORTAL_ZONE[order] ?? 1) - 1];
      const themes = [portal.themes[0], portal.themes[2], portal.themes[3]];
      return { theme: themes[0], doors: doorsOf(POINT_OFFSETS, themes, 1) };
    }
    case 'camp': {
      const themes = Array.from({ length: CAMP_SIZE }, (_, i) => zoneThemes[i % zoneThemes.length]);
      return { theme: themes[0], doors: doorsOf(Array.from({ length: CAMP_SIZE }, () => REVIEW_ELO_OFFSET), themes, -1), passMark: 0 };
    }
    case 'rescue': {
      // Abrir la jaula: un repaso de los temas de la zona que ya se jugaron antes de llegar a ella
      const themes = zoneThemes.slice(0, Math.max(1, Math.min(3, patternIndex)));
      return { theme: themes[0], doors: doorsOf(POINT_OFFSETS, [...themes, ...themes].slice(0, POINT_OFFSETS.length), 1) };
    }
  }
}

/** Todos los puntos de una zona, tal como están en el mapa. */
function levelsOfZone(plan: ZonePlan): RunnerLevelDef[] {
  let patternIndex = 0;
  return plan.kinds.map((kind, index) => {
    const order = index + 1;
    const { theme, doors, passMark } = doorsFor(kind, plan, order, patternIndex);
    patternIndex += kind === 'pattern' ? 1 : 0;
    const difficulty = 1 + (plan.zone - 1) * ZONE_LEVEL_STEP + index * ORDER_LEVEL_STEP;
    return {
      id: `${plan.zone}:${order}`,
      zone: plan.zone,
      order,
      kind,
      theme,
      difficulty,
      // El campamento es para descansar: su antesala va siempre sin piezas encadenadas
      calm: (plan.zone === 1 && order <= CALM_ORDERS) || kind === 'camp',
      backdropChapter: plan.backdropChapter,
      world: plan.world,
      passMark,
      doors: withHandmadeTracks(`${plan.zone}:${order}`, doors, difficulty),
    };
  });
}

/**
 * Los tramos escritos a mano de un punto, si los tiene, en lugar de los generados (la estrella ya va en ellos). Los de las zonas 2 a 7 se
 * miden en tiempo: se construyen con la velocidad a la que correrá el suelo en cada puerta.
 */
function withHandmadeTracks(id: string, doors: LevelDoor[], difficulty: number): LevelDoor[] {
  const fixed = ZONE1_TRACKS[id];
  if (fixed) {
    return doors.map((door, index) => (fixed[index] ? { ...door, track: fixed[index], star: false } : door));
  }
  const timed = DISCOVERY_TRACKS[id];
  if (!timed) {
    return doors;
  }
  return doors.map((door, index) => {
    const build = timed[index];
    return build ? { ...door, track: build(difficultyForLevel(difficulty + index * DOOR_LEVEL_STEP).startSpeed), star: false } : door;
  });
}

/** Los 55 puntos: el `1:1`, a mano, y el resto de la tabla. */
export const LEVELS: readonly RunnerLevelDef[] = ZONE_PLANS.flatMap(levelsOfZone).map((level) => (level.id === LEVEL_1_1.id ? LEVEL_1_1 : level));

/** El nivel con ese identificador (`1:1`), si existe. */
export function levelById(id: string): RunnerLevelDef | null {
  return LEVELS.find((level) => level.id === id) ?? null;
}
