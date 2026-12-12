/**
 * La manada en el mapa: cada personaje recorre su propia ruta, punto a punto, con sus medallas (por eso hay repaso). Siempre se empieza
 * con Luna, y los otros ocho del castillo se liberan con galletas (`buyMember`); empiezan desde el principio. NG espera en su jaula del
 * camino, se libera al llegar a ella y, más adelante, se va. La puerta del castillo tiene ocho casillas (`GATE_SEATS`) para los nueve que
 * pueden llegar: se abre con los ocho primeros, así que nadie tiene que quedarse fuera.
 * Sin Angular ni almacenamiento: recibe y devuelve datos.
 */

import { LEVELS } from '../levels/runner-levels';
import { PackMember, PackMemberState, RunnerCampaign, RunnerPack } from './runner-campaign.model';
import { CHAPTERS } from './runner-curriculum';

/** Los nueve que pueden llegar al castillo: Luna, con quien se empieza, y los ocho que se compran. */
export const CASTLE_IDS: readonly string[] = ['luna', 'choco', 'nannukk', 'kiana', 'romeo', 'maryluna', 'tony', 'tormenta', 'zack'];
/** Las casillas de la puerta del castillo (la octava fila del tablero): se abre con ocho de la manada, sean quienes sean. */
export const GATE_SEATS = 8;
/** No se compran: se liberan en la historia, en su jaula del camino, y se van más adelante (hoy, solo NG). */
export const RESCUE_ONLY_IDS: readonly string[] = ['gatita'];
/** Con quién se empieza siempre (ver `newPack`): Luna, la que no se asusta de nada y salta fuera de la última lata del prólogo. */
export const STARTER_ID = 'luna';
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
const VETERAN_ID = STARTER_ID;

/** Los puntos del mapa, en el orden en que los recorre cada uno. */
export const ROUTE: readonly string[] = LEVELS.map((level) => level.id);
/** El último punto, tras la puerta del castillo. */
const KING_POINT = LEVELS.find((level) => level.kind === 'king')?.id ?? ROUTE[ROUTE.length - 1];
const RESCUE_POINTS: readonly string[] = LEVELS.filter((level) => level.kind === 'rescue').map((level) => level.id);
const kindOf = (point: string) => LEVELS.find((level) => level.id === point)?.kind;

/** Dónde se rescata NG (pronto, para que le dé tiempo de recorrer) y dónde se despide (al llegar al campamento de la Costa). */
const FIXED_RESCUE: Readonly<Record<string, string>> = { gatita: '3:4' };
const FAREWELL_POINT: Readonly<Record<string, string>> = { gatita: '6:6' };

/** Dónde se despide quien se va en la historia (hoy, solo NG), o `null`. */
export function farewellOf(id: string): string | null {
  return FAREWELL_POINT[id] ?? null;
}

/** Quién espera en cada jaula: NG en la suya; los demás puntos de rescate quedan vacíos y se pasan de largo. */
export function assignRescues(): Record<string, string[]> {
  const rescues: Record<string, string[]> = Object.fromEntries(RESCUE_POINTS.map((point) => [point, []]));
  for (const id of RESCUE_ONLY_IDS) {
    rescues[FIXED_RESCUE[id]].push(id);
  }
  return rescues;
}

/** Los puntos donde hay (o hubo) una jaula de verdad: la de NG. */
export const CAGE_POINTS: readonly string[] = RESCUE_ONLY_IDS.map((id) => FIXED_RESCUE[id]);

/** Dónde se libera cada una de las que solo salen en la historia. */
export function cageOf(id: string): string | null {
  return FIXED_RESCUE[id] ?? null;
}

/**
 * Lo que cuesta liberar con galletas a cada uno de los del castillo (Luna, con quien se empieza, ya corre y no se paga). Las galletas se acumulan (y se pueden
 * ganar más repitiendo niveles), así que los precios son altos y suben con lo que cuesta llegar a cada uno: el primero sale más o menos al
 * acabar el Bosque con buenas carreras; la líder, tras varias zonas y repasos. Se ajustan aquí.
 */
export const MEMBER_PRICES: Readonly<Record<string, number>> = {
  romeo: 3000,
  maryluna: 4500,
  tony: 6000,
  tormenta: 8000,
  kiana: 10000,
  choco: 12500,
  zack: 15000,
  nannukk: 20000,
};

/** Lo que cuesta liberar a este personaje (0 si no se compra). */
export function memberPrice(id: string): number {
  return MEMBER_PRICES[id] ?? 0;
}

/** ¿Se puede liberar con galletas? Solo a uno de los del castillo que aún no corra (Luna ya corre desde el principio). */
export function isForSale(pack: RunnerPack, id: string): boolean {
  return CASTLE_IDS.includes(id) && id !== STARTER_ID && !pack.members[id];
}

/** Libera con galletas a uno de los del castillo: empieza su ruta en el primer punto y pasa a ser el que se juega (las galletas las cobra quien llama). */
export function buyMember(pack: RunnerPack, id: string): RunnerPack {
  if (!isForSale(pack, id)) {
    return pack;
  }
  return { ...pack, active: id, members: { ...pack.members, [id]: freshMember() } };
}

const freshMember = (): PackMember => ({ state: 'freed', point: ROUTE[0], medals: {} });

/**
 * La manada al empezar: siempre **Luna sola**, en el primer punto; NG espera en su jaula. Los otros ocho del castillo se liberan con
 * galletas en la tienda: esa es la motivación para juntarlas.
 */
export function newPack(): RunnerPack {
  return { active: STARTER_ID, members: { [STARTER_ID]: freshMember() }, rescues: assignRescues() };
}

/** Nadie de la manada puede seguir el camino (los que corren esperan ya en la puerta cerrada): toca ir a la tienda. */
export function needsNewRunner(pack: RunnerPack): boolean {
  const canRun = (id: string) => pack.members[id]?.state === 'freed' || pack.members[id]?.state === 'road' || (pack.members[id]?.state === 'castle' && isGateOpen(pack));
  return !Object.keys(pack.members).some(canRun);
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
 * Lo que había guardado antes de las rutas: quien ya jugó no pierde el sitio. Lo jugado lo lleva Luna, en el punto que el mapa le
 * enseñaba (el mismo reparto proporcional de capítulos), con sus medallas; la jaula que deja atrás (NG) se da por abierta. Sin nada
 * jugado no hay manada: se arma al empezar.
 */
export function migratePack(campaign: Pick<RunnerCampaign, 'round' | 'chapter' | 'puzzles' | 'medals'>): RunnerPack | null {
  if (campaign.round === 0 && campaign.chapter === 0 && campaign.puzzles === 0 && Object.keys(campaign.medals).length === 0) {
    return null;
  }
  const king = ROUTE.indexOf(KING_POINT);
  const index = campaign.round > 0 ? king : Math.min(Math.floor((campaign.chapter * ROUTE.length) / CHAPTERS.length), king);
  // Quien ya jugaba antes de las rutas sigue con Luna (NG, en su jaula)
  let pack: RunnerPack = { active: VETERAN_ID, members: { [VETERAN_ID]: freshMember() }, rescues: assignRescues() };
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

/**
 * La vuelta del personaje activo en un punto: cuántos otros de la manada lo pasaron ya (0 a 2). Cada vuelta el nivel cambia para él (su
 * propia mezcla, un escalón más y un poco más rápido: `buildLevelRun`), para que el mismo nivel con otro monstruo traiga algo distinto.
 */
export function lapAt(pack: RunnerPack | null, point: string): number {
  if (!pack) return 0;
  const others = Object.entries(pack.members).filter(([id, member]) => id !== pack.active && (member.medals[point] ?? 0) > 0).length;
  return Math.min(2, others);
}

/** Se pasó el nivel de una jaula: si hay alguien dentro, sale; si era el punto del personaje activo, además sigue su ruta. Devuelve a los rescatados. */
export function rescueAt(pack: RunnerPack, point: string): { pack: RunnerPack; rescued: string[] } {
  const member = pack.members[pack.active];
  if (!member || kindOf(point) !== 'rescue') {
    return { pack, rescued: [] };
  }
  const opened = openCage(pack, point);
  // Se pasó la jaula desde otro punto (con los niveles abiertos para probar): se abre igual, pero quien corre no se mueve de su sitio
  if (member.point !== point) {
    return opened;
  }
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

/** La puerta del castillo se abre con ocho en sus casillas. */
export function isGateOpen(pack: RunnerPack): boolean {
  return castleCount(pack) >= GATE_SEATS;
}

/**
 * La casilla de la puerta de quien ya llegó (0 a 7), en el orden de `CASTLE_IDS`; `null` si no está en el castillo o si llegó cuando las
 * ocho ya estaban ocupadas (el noveno espera junto a la puerta, que ya está abierta).
 */
export function castleSeat(pack: RunnerPack, id: string): number | null {
  if (pack.members[id]?.state !== 'castle') {
    return null;
  }
  const seat = CASTLE_IDS.filter((other) => pack.members[other]?.state === 'castle').indexOf(id);
  return seat >= 0 && seat < GATE_SEATS ? seat : null;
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
  // Luna corre siempre (antes se empezaba con Choco y ella esperaba en una jaula y se despedía): quien no la tenga la recibe en el primer
  // punto, y si ya se había ido, vuelve al camino donde se quedó
  const luna = members[STARTER_ID];
  if (!luna) {
    members[STARTER_ID] = freshMember();
  } else if (luna.state === 'gone') {
    members[STARTER_ID] = { ...luna, state: 'road' };
  }
  // Solo NG espera en una jaula (antes también los otros ocho: los que quedaban dentro pasan a comprarse con galletas). Si no corre ni
  // está en su jaula, vuelve a ella.
  const inMembers = new Set(Object.keys(members));
  const rescues = Object.fromEntries(RESCUE_POINTS.map((point) => [point, [] as string[]]));
  for (const id of RESCUE_ONLY_IDS.filter((rescueOnly) => !inMembers.has(rescueOnly))) {
    rescues[FIXED_RESCUE[id]].push(id);
  }
  const active = typeof data.active === 'string' && inMembers.has(data.active) ? data.active : [...inMembers][0];
  return { active, members, rescues };
}
