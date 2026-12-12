import { MapGate, MapNodeState, MapPoint, MapZone } from '../models/pack.model';

/** El sprite de «hecho» según las estrellas del capítulo que representa el punto (sin estrellas = el más sencillo). */
function doneState(stars: number): MapNodeState {
  return stars >= 3 ? 'done3' : stars === 2 ? 'done2' : 'done1';
}

/**
 * El punto del mapa (contando de la zona 1 en adelante) en el que va el capítulo `chapter`: el reparto proporcional
 * `capítulo × puntos ÷ capítulos`. Con la ronda terminada, `total` (pasado el último); sin puntos o sin capítulos, -1.
 */
function currentPoint(total: number, chapter: number, chapterCount: number): number {
  if (total <= 0 || chapterCount <= 0) return -1;
  if (chapter >= chapterCount) return total;
  return Math.min(total - 1, Math.floor((Math.max(0, chapter) * total) / chapterCount));
}

/**
 * Cómo está cada punto de cada zona, a partir de la campaña. La campaña son `chapterCount` capítulos y el mapa tiene unos 55
 * puntos repartidos en siete zonas, así que el avance se reparte en proporción: el capítulo `c` deja hechos los primeros
 * `c × puntos ÷ capítulos` puntos (contando de la zona 1 en adelante), el siguiente es el actual y el resto sigue cerrado.
 * Con la ronda terminada (`chapter >= chapterCount`) están todos hechos. Las estrellas de cada punto son las de su capítulo.
 * Devuelve, por id de zona, un estado por punto en el mismo orden que `zone.points`.
 */
export function zoneNodeStates(
  zones: readonly MapZone[],
  chapter: number,
  chapterCount: number,
  stars: readonly number[],
): Record<string, MapNodeState[]> {
  const total = zones.reduce((sum, zone) => sum + zone.points.length, 0);
  const valid = total > 0 && chapterCount > 0;
  const here = currentPoint(total, chapter, chapterCount);
  const states: Record<string, MapNodeState[]> = {};
  let index = 0;
  for (const zone of zones) {
    states[zone.id] = zone.points.map(() => {
      const k = index++;
      if (!valid || k > here) return 'locked';
      if (k === here) return 'current';
      return doneState(stars[Math.min(chapterCount - 1, Math.floor((k * chapterCount) / total))] ?? 0);
    });
  }
  return states;
}

/** La ruta de un personaje tal como la pinta el mapa. */
export interface RouteView {
  /** El punto que le toca (`zona:orden`). */
  point: string;
  /** Sus medallas, por punto. */
  medals: Readonly<Record<string, number>>;
  /** El punto que le toca está tras la puerta cerrada del castillo. */
  gated: boolean;
  /** Los puntos cuya jaula aún tiene a alguien dentro: las demás se pintan abiertas. */
  cages?: readonly string[];
  /** Los puntos de rescate que se dibujan con jaula (la pantalla pasa los que aún tienen a alguien dentro); sin la lista, todos. */
  cageSpots?: readonly string[];
  /** Todo el camino abierto (sin candados más allá del punto actual): para revisarlo en el laboratorio. */
  open?: boolean;
  /** Quién espera en cada jaula cerrada (su carita se ve dentro), por punto. */
  cageOwners?: Readonly<Record<string, string>>;
}

/** Cómo está cada punto para un personaje: los de antes de su punto, hechos con su medalla; el suyo, el actual; el resto, cerrados. */
export function routeNodeStates(zones: readonly MapZone[], route: RouteView): Record<string, MapNodeState[]> {
  const states: Record<string, MapNodeState[]> = {};
  let passed = true;
  for (const zone of zones) {
    states[zone.id] = zone.points.map((point) => {
      const id = `${zone.id}:${point.order}`;
      if (id === route.point) {
        passed = false;
        return route.gated ? 'locked' : 'current';
      }
      return passed || route.open ? doneState(route.medals[id] ?? 0) : 'locked';
    });
  }
  return states;
}

/** Un personaje en el mapa: el punto en que va, o su casilla de la puerta. */
export interface MapFace {
  id: string;
  point: string;
  /** Su casilla de la puerta del castillo (0 a 7), si ya llegó. */
  square: number | null;
  active: boolean;
}

/** Medida de una carita y lo que se separa del centro del punto para no taparlo. */
const FACE_SIZE = 12;
const FACE_LIFT = 15;
const FACE_STEP = 7;

/**
 * Dónde se dibuja cada carita de una zona (esquina superior izquierda, en px lógicos): encima de su punto y, si coinciden varias, en
 * abanico para que no se tapen; en el castillo, en su casilla. El activo va el último, para que quede encima.
 */
export function faceSpots(zoneId: string, points: readonly MapPoint[], gate: MapGate | undefined, faces: readonly MapFace[]): (MapFace & { x: number; y: number })[] {
  const spots: (MapFace & { x: number; y: number })[] = [];
  const seated = gate ? faces.filter((face) => face.square !== null && gate.squares[face.square]) : [];
  for (const face of seated) {
    const square = gate!.squares[face.square as number];
    spots.push({ ...face, x: square.x - FACE_SIZE / 2, y: square.y - FACE_SIZE / 2 });
  }
  for (const point of points) {
    const here = faces.filter((face) => face.square === null && face.point === `${zoneId}:${point.order}`);
    here.forEach((face, index) => {
      const offset = (index - (here.length - 1) / 2) * FACE_STEP;
      spots.push({ ...face, x: Math.round(point.x + offset - FACE_SIZE / 2), y: point.y - FACE_LIFT - FACE_SIZE / 2 });
    });
  }
  return spots.sort((a, b) => Number(a.active) - Number(b.active));
}

/** La zona que se enseña primero: la del punto actual; si no hay (ronda terminada), la última con algo hecho; si no, la primera. */
export function currentZoneId(zones: readonly MapZone[], states: Record<string, MapNodeState[]>): string | null {
  const current = zones.find((zone) => states[zone.id]?.includes('current'));
  if (current) return current.id;
  const reached = zones.filter((zone) => states[zone.id]?.some((state) => state !== 'locked'));
  return reached[reached.length - 1]?.id ?? zones[0]?.id ?? null;
}

/** Una zona está al alcance si ya se llegó a algún punto suyo (si no, se enseña apagada). */
export function isZoneReached(states: Record<string, MapNodeState[]>, zoneId: string): boolean {
  return states[zoneId]?.some((state) => state !== 'locked') ?? false;
}

/**
 * La zona (índice en `pointCounts`, que da los puntos de cada zona en orden) en la que se corre el capítulo `chapter`, con el
 * mismo reparto proporcional que `zoneNodeStates`: la del punto actual; con la ronda terminada, la última. -1 si no hay zonas.
 */
export function zoneIndexForChapter(pointCounts: readonly number[], chapter: number, chapterCount: number): number {
  const total = pointCounts.reduce((sum, count) => sum + Math.max(0, count), 0);
  const here = currentPoint(total, chapter, chapterCount);
  if (here < 0) return -1;
  let start = 0;
  for (let i = 0; i < pointCounts.length; i++) {
    start += Math.max(0, pointCounts[i]);
    if (here < start) return i;
  }
  return pointCounts.length - 1;
}
