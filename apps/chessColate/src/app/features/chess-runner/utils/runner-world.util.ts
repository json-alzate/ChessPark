import { MapNodeState, MapZone } from '../models/pack.model';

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
