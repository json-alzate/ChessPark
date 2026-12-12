import { BLOCK_ELO_OFFSETS, REVIEW_ELO_OFFSET } from '../campaign/runner-curriculum';
import { HOLE_WIDTH } from '../config/runner.config';
import { KING_THEMES, ZONE_PLANS, ZonePlan } from './runner-level-points';
import { LevelDoor, LevelKind, RunnerLevelDef } from './runner-level.model';
import { ZONE1_TRACKS } from './runner-levels-zone1';

/**
 * Los niveles, por `zona:orden`: uno por punto del mapa (`assets/images/map/map.json`). El `1:1` está escrito a mano (es la primera
 * sesión) y los tramos del resto del Bosque también (`runner-levels-zone1.ts`, como mundos de Mario). Los puntos de las zonas 2 a 7 salen
 * de la tabla de puntos (`runner-level-points.ts`) y sus tramos **se generan en cada intento** (`runner-level-world.ts`) con lo que estrena
 * cada nivel y lo ya desbloqueado (`runner-unlocks.ts`).
 */

/** Los ejercicios de un punto de tema, y de un portal: suben −100, 0 y +100 (más el desvío del mapa, `MAP_ELO_START`…`MAP_ELO_END`). */
const POINT_OFFSETS: readonly number[] = [-100, 0, 100];
/**
 * El desvío de ELO del mapa, que se suma al de cada puerta de cada punto: sube **suave y seguido** de −150 en `1:1` a −50 en el Rey (unos
 * +2 por punto). El ejercicio se pide al ELO de ahora del perrito (o del tema), así que esto no infla ni hunde su ELO (sigue convergiendo a
 * su nivel real): decide **cuánto se acierta**. Al principio, la mayoría de las veces (~70 % en la puerta del medio, para enganchar a un niño de 10
 * años que aún no conoce los temas); al final, algo más de la mitad (~57 %), y el examen del jefe (4 de 5) pasa de aprobarse algo más de
 * la mitad de las veces en el Bosque a ~1 de cada 3 ante el Rey. Sin él, todo el mapa iba al 50 % y el jefe se aprobaba ~1 de cada 4
 * veces ya desde el Bosque.
 */
const MAP_ELO_START = -150;
const MAP_ELO_END = -50;
/** Ejercicios del campamento: mezclados y sin presión. */
const CAMP_SIZE = 5;
/** El examen del jefe y del Rey: se pasa con 4 de 5. */
const EXAM_PASS_MARK = 4;
/**
 * Cuánto sube la dificultad de la carrera con la zona y con el orden, sin llegar a volverse injugable. Con 2 niveles por zona el suelo
 * arranca un ~10 % más rápido en cada zona (de 100 % en `1:1` a ~155 % en Antirex); con 1,5 la subida era de ~7 % y se notaba poco.
 */
const ZONE_LEVEL_STEP = 2;
const ORDER_LEVEL_STEP = 0.12;
/** Los primeros puntos llevan un ritmo sin piezas encadenadas. */
const CALM_ORDERS = 3;
/** Qué zona repasa cada portal de la zona 7, por su orden (los temas; el tramo, en `runner-level-world.ts`). */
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

/**
 * Los temas del jefe, uno por ronda y en el orden en que se aprendieron (el más fácil en la ronda más fácil y **el último de la zona en la
 * última**): todos los de su zona. Si la zona tiene menos temas que rondas (Sabana y Pantano), el que falta es el último de la zona anterior,
 * en el medio: «lo que el jefe te recuerda». Antes se quedaba fuera el último tema de cada zona y se recordaba siempre el primero (y más
 * fácil) de la anterior: la pieza colgada en la Pradera.
 */
function bossThemes(plan: ZonePlan): string[] {
  const rounds = BLOCK_ELO_OFFSETS.length;
  const own = plan.themes.slice(-rounds);
  const missing = rounds - own.length;
  const recall = missing > 0 ? (ZONE_PLANS[plan.zone - 2]?.themes ?? []).slice(-missing) : [];
  if (missing <= 0 || recall.length === 0) {
    return Array.from({ length: rounds }, (_, i) => own[i % own.length]);
  }
  const middle = Math.floor(own.length / 2);
  return [...own.slice(0, middle), ...recall, ...own.slice(middle)].slice(0, rounds);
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
      // Los tres últimos temas de esa zona (los más finos; los primeros ya volvieron en su jaula, su campamento y su jefe)
      const portal = ZONE_PLANS[(PORTAL_ZONE[order] ?? 1) - 1];
      const themes = portal.themes.slice(-POINT_OFFSETS.length);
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
      doors: withHandmadeTracks(`${plan.zone}:${order}`, doors),
    };
  });
}

/** Los tramos escritos a mano de un punto del Bosque, si los tiene, en lugar de los generados (la estrella ya va en ellos). */
function withHandmadeTracks(id: string, doors: LevelDoor[]): LevelDoor[] {
  const fixed = ZONE1_TRACKS[id];
  if (!fixed) {
    return doors;
  }
  return doors.map((door, index) => (fixed[index] ? { ...door, track: fixed[index], star: false } : door));
}

/** El punto con el desvío de ELO del mapa sumado a cada puerta (`index` de `count`, en el orden del camino). */
function withMapElo(level: RunnerLevelDef, index: number, count: number): RunnerLevelDef {
  const shift = Math.round(MAP_ELO_START + ((MAP_ELO_END - MAP_ELO_START) * index) / Math.max(1, count - 1));
  return { ...level, doors: level.doors.map((door) => ({ ...door, eloOffset: door.eloOffset + shift })) };
}

/** Los 55 puntos: el `1:1`, a mano, y el resto de la tabla, con el ELO subiendo a lo largo del mapa. */
export const LEVELS: readonly RunnerLevelDef[] = ZONE_PLANS.flatMap(levelsOfZone)
  .map((level) => (level.id === LEVEL_1_1.id ? LEVEL_1_1 : level))
  .map((level, index, all) => withMapElo(level, index, all.length));

/** El nivel con ese identificador (`1:1`), si existe. */
export function levelById(id: string): RunnerLevelDef | null {
  return LEVELS.find((level) => level.id === id) ?? null;
}
