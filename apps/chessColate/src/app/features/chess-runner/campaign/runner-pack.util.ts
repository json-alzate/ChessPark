/**
 * La manada en el mapa: cada personaje recorre su propia ruta, punto a punto, con sus medallas (por eso hay repaso). Quien llega a un
 * punto de rescate libera a los que están en su jaula, y ellos empiezan desde el principio. Luna y NG solo se rescatan y se van en el
 * camino; los otros ocho se paran en las casillas de la puerta del castillo, y con los ocho se abre el último punto.
 * Sin Angular ni almacenamiento: recibe y devuelve datos.
 */

import { LEVELS } from '../levels/runner-levels';
import { PackMember, PackMemberState, RunnerCampaign, RunnerPack } from './runner-campaign.model';
import { CHAPTERS } from './runner-curriculum';

/** Los ocho que pueden empezar y llegan al castillo, en el orden en que se rescatan. */
export const CASTLE_IDS: readonly string[] = ['choco', 'nannukk', 'kiana', 'romeo', 'maryluna', 'tony', 'tormenta', 'zack'];
/** Solo se rescatan (no se pueden elegir al empezar) y se van en el camino. */
export const RESCUE_ONLY_IDS: readonly string[] = ['luna', 'gatita'];
export const PACK_IDS: readonly string[] = [...CASTLE_IDS, ...RESCUE_ONLY_IDS];
/** Sus nombres propios, iguales en todos los idiomas. */
export const PACK_NAMES: Readonly<Record<string, string>> = {
  choco: 'Choco',
  nannukk: 'Nannukk',
  kiana: 'Kiana',
  romeo: 'Romeo',
  maryluna: 'Maryluna',
  tony: 'Tony',
  tormenta: 'Tormenta',
  zack: 'Zack',
  luna: 'Luna',
  gatita: 'NG',
};
/** Quien lleva lo jugado antes de que existieran las rutas. */
const VETERAN_ID = 'choco';

/** Los puntos del mapa, en el orden en que los recorre cada uno. */
export const ROUTE: readonly string[] = LEVELS.map((level) => level.id);
/** El último punto, tras la puerta del castillo. */
const KING_POINT = LEVELS.find((level) => level.kind === 'king')?.id ?? ROUTE[ROUTE.length - 1];
const RESCUE_POINTS: readonly string[] = LEVELS.filter((level) => level.kind === 'rescue').map((level) => level.id);
const kindOf = (point: string) => LEVELS.find((level) => level.id === point)?.kind;

/** Dónde se rescatan Luna y NG (pronto, para que les dé tiempo de recorrer) y dónde se despiden (al llegar a un campamento). */
const FIXED_RESCUE: Readonly<Record<string, string>> = { luna: '2:4', gatita: '3:4' };
const FAREWELL_POINT: Readonly<Record<string, string>> = { luna: '5:6', gatita: '6:6' };

/**
 * Quién espera en cada jaula: Luna y NG en las suyas y el resto, uno por rescate libre; los que sobran hacen dobles los últimos
 * rescates. Los que se eligen al empezar no están en ninguna jaula.
 */
export function assignRescues(starters: readonly string[]): Record<string, string[]> {
  const rescues: Record<string, string[]> = Object.fromEntries(RESCUE_POINTS.map((point) => [point, []]));
  for (const id of RESCUE_ONLY_IDS) {
    rescues[FIXED_RESCUE[id]].push(id);
  }
  const free = RESCUE_POINTS.filter((point) => rescues[point].length === 0);
  const waiting = CASTLE_IDS.filter((id) => !starters.includes(id));
  waiting.slice(0, free.length).forEach((id, index) => rescues[free[index]].push(id));
  waiting.slice(free.length).forEach((id, index) => rescues[free[free.length - 1 - (index % free.length)]].push(id));
  return rescues;
}

const freshMember = (): PackMember => ({ state: 'freed', point: ROUTE[0], medals: {} });

/** La manada al empezar: los elegidos (al menos uno, nunca Luna ni NG), en el primer punto. */
export function newPack(chosen: readonly string[]): RunnerPack {
  const valid = CASTLE_IDS.filter((id) => chosen.includes(id));
  const starters = valid.length > 0 ? valid : [VETERAN_ID];
  return {
    active: starters[0],
    members: Object.fromEntries(starters.map((id) => [id, freshMember()])),
    rescues: assignRescues(starters),
  };
}

/** Saca de las jaulas ya abiertas a los que estaban dentro: empiezan su ruta. */
function openCage(pack: RunnerPack, point: string): { pack: RunnerPack; rescued: string[] } {
  const rescued = pack.rescues[point] ?? [];
  if (rescued.length === 0) {
    return { pack, rescued: [] };
  }
  return {
    rescued,
    pack: {
      ...pack,
      members: { ...pack.members, ...Object.fromEntries(rescued.map((id) => [id, freshMember()])) },
      rescues: { ...pack.rescues, [point]: [] },
    },
  };
}

/**
 * Lo que había guardado antes de las rutas: quien ya jugó no pierde el sitio. Lo jugado lo lleva Choco, en el punto que el mapa le
 * enseñaba (el mismo reparto proporcional de capítulos), con sus medallas; las jaulas que deja atrás se dan por abiertas. Sin nada
 * jugado no hay manada: se elige al empezar.
 */
export function migratePack(campaign: Pick<RunnerCampaign, 'round' | 'chapter' | 'puzzles' | 'medals'>): RunnerPack | null {
  if (campaign.round === 0 && campaign.chapter === 0 && campaign.puzzles === 0 && Object.keys(campaign.medals).length === 0) {
    return null;
  }
  const king = ROUTE.indexOf(KING_POINT);
  const index = campaign.round > 0 ? king : Math.min(Math.floor((campaign.chapter * ROUTE.length) / CHAPTERS.length), king);
  let pack = newPack([VETERAN_ID]);
  for (const point of ROUTE.slice(0, index + 1).filter((id) => kindOf(id) === 'rescue')) {
    pack = openCage(pack, point).pack;
  }
  const veteran: PackMember = { state: campaign.round > 0 ? 'castle' : 'road', point: ROUTE[index], medals: { ...campaign.medals } };
  pack = { ...pack, members: { ...pack.members, [VETERAN_ID]: veteran } };
  return settle(pack, VETERAN_ID, pack.active).pack;
}

/** Lleva a un personaje hasta su próximo punto de verdad: la jaula con alguien dentro para, las vacías se pasan de largo. */
function settle(pack: RunnerPack, id: string, active: string): { pack: RunnerPack; left: boolean; arrived: boolean } {
  const member = pack.members[id];
  let index = ROUTE.indexOf(member.point);
  while (kindOf(ROUTE[index]) === 'rescue' && (pack.rescues[ROUTE[index]]?.length ?? 0) === 0) {
    index++;
  }
  const point = ROUTE[index];
  const left = member.state !== 'gone' && FAREWELL_POINT[id] === point;
  const arrived = member.state !== 'castle' && point === KING_POINT;
  const state: PackMemberState = left ? 'gone' : arrived || member.state === 'castle' ? 'castle' : member.state;
  const members = { ...pack.members, [id]: { ...member, point, state } };
  return { pack: { ...pack, members, active: nextActive(members, active) }, left, arrived };
}

/** El activo sigue si aún tiene camino; si no, el primero que lo tenga; si nadie, el que había (quien esté en el castillo). */
function nextActive(members: Record<string, PackMember>, active: string): string {
  const onRoad = (id: string) => members[id]?.state === 'freed' || members[id]?.state === 'road';
  if (onRoad(active)) {
    return active;
  }
  const castle = (id: string) => members[id]?.state === 'castle';
  return PACK_IDS.find(onRoad) ?? (castle(active) ? active : PACK_IDS.find(castle) ?? active);
}

export interface RouteAdvance {
  pack: RunnerPack;
  /** Quien corrió el punto. */
  runner: string;
  /** Terminó de despedirse en este avance. */
  left: string | null;
  /** Llegó a su casilla de la puerta del castillo. */
  arrivedAtCastle: boolean;
}

/**
 * El personaje activo acabó el punto `point` con una medalla: se guarda si es la mejor suya y, si era el que le tocaba, avanza. Volver
 * a jugar uno ya superado es un repaso: no mueve la ruta.
 */
export function advanceRoute(pack: RunnerPack, point: string, medal: number): RouteAdvance {
  const id = pack.active;
  const member = pack.members[id];
  if (!member) {
    return { pack, runner: id, left: null, arrivedAtCastle: false };
  }
  const medals = (member.medals[point] ?? 0) >= medal ? member.medals : { ...member.medals, [point]: medal };
  const beaten: PackMember = { ...member, medals, state: member.state === 'freed' ? 'road' : member.state };
  const withMedals = { ...pack, members: { ...pack.members, [id]: beaten } };
  const index = ROUTE.indexOf(point);
  if (member.point !== point || index < 0 || index + 1 >= ROUTE.length) {
    return { pack: withMedals, runner: id, left: null, arrivedAtCastle: false };
  }
  const moved = { ...withMedals, members: { ...withMedals.members, [id]: { ...beaten, point: ROUTE[index + 1] } } };
  const settled = settle(moved, id, id);
  return { pack: settled.pack, runner: id, left: settled.left ? id : null, arrivedAtCastle: settled.arrived };
}

/** El personaje activo llegó a una jaula con alguien dentro: la abre y sigue. Devuelve a los rescatados. */
export function rescueAt(pack: RunnerPack, point: string): { pack: RunnerPack; rescued: string[] } {
  const member = pack.members[pack.active];
  if (!member || member.point !== point || kindOf(point) !== 'rescue') {
    return { pack, rescued: [] };
  }
  const opened = openCage(pack, point);
  const index = ROUTE.indexOf(point);
  const moved = { ...opened.pack, members: { ...opened.pack.members, [pack.active]: { ...member, point: ROUTE[index + 1], state: 'road' as const } } };
  // Quien estuviera parado en la misma jaula, ya vacía, sigue también
  const others = Object.keys(moved.members).filter((id) => moved.members[id].point === point);
  const settled = [pack.active, ...others].reduce((current, id) => settle(current, id, pack.active).pack, moved);
  return { pack: settled, rescued: opened.rescued };
}

/** Cambia a quién se juega; solo a quien aún tiene algo que jugar (en el castillo, solo con la puerta abierta). */
export function withActive(pack: RunnerPack, id: string): RunnerPack {
  const state = pack.members[id]?.state;
  return state === 'freed' || state === 'road' || (state === 'castle' && isGateOpen(pack)) ? { ...pack, active: id } : pack;
}

/** Cuántos están parados en su casilla de la puerta. */
export function castleCount(pack: RunnerPack): number {
  return Object.values(pack.members).filter((member) => member.state === 'castle').length;
}

/** La puerta del castillo se abre con los ocho en sus casillas. */
export function isGateOpen(pack: RunnerPack): boolean {
  return castleCount(pack) >= CASTLE_IDS.length;
}

/** Quien está tras la puerta es el último punto: no se juega hasta que se abre. */
export function isBehindGate(pack: RunnerPack, point: string): boolean {
  return point === KING_POINT && !isGateOpen(pack);
}

/** Lo guardado, a salvo de datos rotos: lo que no se entienda se descarta. */
export function sanitizePack(raw: unknown): RunnerPack | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const data = raw as Partial<Record<keyof RunnerPack, unknown>>;
  const members: Record<string, PackMember> = {};
  for (const [id, value] of Object.entries((data.members ?? {}) as Record<string, Partial<PackMember>>)) {
    if (PACK_IDS.includes(id) && value && typeof value === 'object') {
      const medals = Object.fromEntries(
        Object.entries((value.medals ?? {}) as Record<string, unknown>)
          .filter(([point, medal]) => ROUTE.includes(point) && typeof medal === 'number' && Number.isFinite(medal))
          .map(([point, medal]) => [point, Math.min(Math.max(Math.floor(medal as number), 1), 3)]),
      );
      members[id] = {
        state: value.state === 'road' || value.state === 'castle' || value.state === 'gone' ? value.state : 'freed',
        point: typeof value.point === 'string' && ROUTE.includes(value.point) ? value.point : ROUTE[0],
        medals,
      };
    }
  }
  if (Object.keys(members).length === 0) {
    return null;
  }
  const inMembers = new Set(Object.keys(members));
  const saved = (data.rescues ?? {}) as Record<string, unknown>;
  const rescues = Object.fromEntries(
    RESCUE_POINTS.map((point) => {
      const ids = Array.isArray(saved[point]) ? (saved[point] as unknown[]) : [];
      return [point, ids.filter((id): id is string => typeof id === 'string' && PACK_IDS.includes(id) && !inMembers.has(id))];
    }),
  );
  const active = typeof data.active === 'string' && inMembers.has(data.active) ? data.active : [...inMembers][0];
  return { active, members, rescues };
}
