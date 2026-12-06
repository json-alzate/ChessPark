/**
 * El generador de tramos: lo que se corre hasta la antesala de cada puerta. Un tramo no se inventa casilla a casilla, se encadenan
 * **piezas de un catálogo pequeño** (`CHUNKS`), cada una justa por sí misma: un vacío siempre se salta con un salto normal, siempre
 * hay suelo antes y después, y todo acaba en una cinta de galletas para que la antesala tenga suelo firme. La zona elige con qué
 * frecuencia sale cada pieza (`ZONE_WEIGHTS`) y estrena la suya en su primer punto. Puro y determinista: la misma semilla
 * (`zona:orden`, ronda, puerta y ejercicio) da el mismo tramo y un ejercicio distinto da otro. Ver `docs/personajes/NIVELES.md`.
 */

import { HOLE_WIDTH } from '../config/runner.config';
import { RunnerPieceKind, RunnerSpan } from '../models/runner.model';
import { hashString, seededRandom } from '../utils/runner-sequence.util';

/** Lo que dura como mucho un tramo: el juego existe para llegar al ejercicio. */
const MAX_TRACK_SECONDS = 11;
/** Un tramo de llave de repuesto (tras fallar) es corto y tranquilo: nunca más difícil. */
const EASY_TRACK_SECONDS = 4;
/** Por encima de este ELO cada 200 puntos pesan un poco, con un tope de un segundo más de tramo. */
const ELO_BAND_START = 1200;
const ELO_BAND = 200;
/** La pieza que tira no se repite en un mismo tramo: nunca dos a la vez en pantalla. */
const ONCE_PER_TRACK: readonly ChunkId[] = ['thrower'];
/** Velocidad típica con la que se pasan los píxeles de un tramo a segundos; solo sirve para repartir el presupuesto. */
const PX_PER_SECOND = 140;

const cookies = (seconds: number, shape = 0): RunnerSpan => ({ kind: 'cookies', seconds, shape });
const hole = (width: number): RunnerSpan => ({ kind: 'hole', width });

/** El catálogo: cada pieza empieza y acaba con suelo firme. */
const CHUNKS = {
  /** Llano con galletas. */
  flat: () => [cookies(2.4, 1)],
  /** Un vacío corto. */
  hop: () => [cookies(0.8), hole(HOLE_WIDTH.short), cookies(1.2, 1)],
  /** Un vacío normal. */
  gap: () => [cookies(1), hole(HOLE_WIDTH.normal), cookies(1.2, 1)],
  /** Pradera: saltitos seguidos. */
  hopChain: () => [cookies(0.6), hole(HOLE_WIDTH.short), cookies(0.4), hole(HOLE_WIDTH.short), cookies(0.4), hole(HOLE_WIDTH.short), cookies(1)],
  /** Dos huecos con un islote. */
  doubleGap: () => [cookies(0.8), hole(HOLE_WIDTH.normal), cookies(0.5), hole(HOLE_WIDTH.normal), cookies(1)],
  /** Selva: plataformas a distinta altura, con suelo debajo. */
  steps: () => [cookies(0.6), { kind: 'platform', width: 48, height: 34, gap: 34 }, { kind: 'platform', width: 48, height: 46, gap: 60 }, cookies(1)],
  /** Cañón: en forma de L, una plataforma que acaba justo sobre un vacío; se pasa por arriba o por abajo. */
  ledge: () => [cookies(0.8), { kind: 'platform', width: 64, height: 40, gap: 6 }, hole(HOLE_WIDTH.normal), cookies(1.2)],
  /** Sabana: un vacío grande con espacio de sobra para preparar el salto. */
  bigGap: () => [cookies(1.6), hole(HOLE_WIDTH.long), cookies(1.6, 2)],
  /** Pantano: más cosas que mirar, sin prisa. */
  marsh: () => [cookies(0.8), { kind: 'platform', width: 48, height: 36, gap: 40 }, hole(HOLE_WIDTH.short), cookies(1, 3)],
  /** Una pieza traviesa tira una cosa, que rueda y se salta. */
  thrower: () => [cookies(0.6), { kind: 'thrower', seconds: 2.8 }, cookies(0.8)],
} satisfies Record<string, () => RunnerSpan[]>;

export type ChunkId = keyof typeof CHUNKS;

/** Cuánto sale cada pieza en cada zona (lo que no aparece, no sale): el carácter de su bioma. */
const ZONE_WEIGHTS: Readonly<Record<number, Partial<Record<ChunkId, number>>>> = {
  1: { flat: 5, hop: 3, gap: 2, steps: 2 },
  2: { flat: 2, hop: 3, hopChain: 5, gap: 2, steps: 1, thrower: 1 },
  3: { flat: 2, hop: 1, gap: 2, steps: 5, doubleGap: 2, thrower: 2 },
  4: { flat: 1, gap: 2, steps: 2, doubleGap: 2, ledge: 5, thrower: 2 },
  5: { flat: 2, gap: 2, steps: 2, bigGap: 5, thrower: 2 },
  6: { flat: 1, gap: 2, doubleGap: 2, ledge: 2, marsh: 4, thrower: 3 },
  7: { flat: 1, steps: 2, hopChain: 2, doubleGap: 2, bigGap: 2, ledge: 3, marsh: 3, thrower: 3 },
};

/** Qué piezas tiran cosas en cada zona: primero las que tiran despacio (peón, rey), luego las rápidas o con trayectoria rara. */
const THROWER_PIECES: Readonly<Record<number, readonly RunnerPieceKind[]>> = {
  1: ['pawn', 'king'],
  2: ['pawn', 'king', 'rook'],
  3: ['pawn', 'rook', 'knight'],
  4: ['rook', 'knight', 'bishop'],
  5: ['knight', 'bishop', 'queen'],
  6: ['rook', 'bishop', 'queen', 'king'],
  7: ['pawn', 'rook', 'knight', 'bishop', 'queen', 'king'],
};

/** Lo que estrena cada zona en su primer punto, sin explicarlo. */
const ZONE_SIGNATURE: Readonly<Record<number, ChunkId>> = { 1: 'hop', 2: 'hopChain', 3: 'steps', 4: 'ledge', 5: 'bigGap', 6: 'marsh', 7: 'ledge' };

export interface TrackRequest {
  zone: number;
  order: number;
  /** La puerta (0, 1…): la tercera lleva un tramo algo más denso que la primera. */
  door: number;
  /** Este tramo lleva la estrella (una por punto). */
  star: boolean;
  /** Se viene de fallar esta puerta: el tramo de la llave de repuesto es más tranquilo. */
  easy: boolean;
  /** El ELO del ejercicio: pesa muy poco, la dificultad de verdad está en el ejercicio. */
  elo: number;
  round: number;
  /** Identificador del ejercicio: otro ejercicio, otro tramo. */
  uid: string;
}

export interface GeneratedTrack {
  spans: RunnerSpan[];
  /** Las piezas del catálogo que salieron, en orden. */
  chunks: ChunkId[];
}

/** Cuánto se tarda en pasar un trozo de camino, más o menos, para repartir el presupuesto del tramo. */
function spanSeconds(span: RunnerSpan): number {
  switch (span.kind) {
    case 'cookies':
    case 'thrower':
    case 'roll':
      return span.seconds;
    case 'hole':
      return (span.width + 1.35 * PX_PER_SECOND) / PX_PER_SECOND;
    case 'platform':
      return (span.width + (span.gap ?? 1.35 * PX_PER_SECOND)) / PX_PER_SECOND;
    case 'set':
      return (span.width + 1.35 * PX_PER_SECOND) / PX_PER_SECOND;
    case 'spring':
      return 1.5;
    case 'slope':
    case 'shade':
      return 0;
    case 'volley':
      return 3;
  }
}

function chunkSeconds(id: ChunkId): number {
  return CHUNKS[id]().reduce((sum, span) => sum + spanSeconds(span), 0);
}

/** Cuántos segundos de tramo tocan: suben con la zona y con la puerta, con un tope; el ELO añade como mucho uno. */
function budgetFor(request: TrackRequest): number {
  if (request.easy) {
    return EASY_TRACK_SECONDS;
  }
  const eloBoost = Math.min(Math.max(request.elo - ELO_BAND_START, 0) / ELO_BAND / 3, 1);
  return Math.min(4.5 + request.zone * 0.5 + request.door * 0.8 + eloBoost, MAX_TRACK_SECONDS);
}

/** Elige una pieza según los pesos, sin repetir la anterior ni completar una secuencia de tres ya usada. */
function pick(weights: Partial<Record<ChunkId, number>>, chosen: readonly ChunkId[], random: () => number): ChunkId {
  const last = chosen[chosen.length - 1];
  const options = (Object.entries(weights) as [ChunkId, number][]).filter(([id]) => {
    if (id === last || (ONCE_PER_TRACK.includes(id) && chosen.includes(id))) {
      return false;
    }
    const triple = `${chosen[chosen.length - 2]}|${last}|${id}`;
    return !chosen.some((_, i) => i >= 2 && `${chosen[i - 2]}|${chosen[i - 1]}|${chosen[i]}` === triple);
  });
  const total = options.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = random() * total;
  for (const [id, weight] of options) {
    roll -= weight;
    if (roll <= 0) {
      return id;
    }
  }
  return options[options.length - 1]?.[0] ?? 'flat';
}

/**
 * El tramo de una puerta. Primero, si toca, lo que estrena la zona; después piezas según los pesos hasta llenar el presupuesto; la
 * estrella va en un respiro tras la primera pieza; siempre acaba en suelo firme.
 */
export function generateTrack(request: TrackRequest): GeneratedTrack {
  const { zone, order, door, round, uid, star, easy } = request;
  const random = seededRandom(hashString(`${zone}:${order}|${round}|${door}|${uid}`));
  const weights: Partial<Record<ChunkId, number>> = easy ? { flat: 3, hop: 1 } : (ZONE_WEIGHTS[zone] ?? ZONE_WEIGHTS[1]);
  const budget = budgetFor(request);
  const chosen: ChunkId[] = [];
  let seconds = 0;
  if (!easy && order === 1 && door === 0) {
    // El primer punto de la zona 1 sigue siendo casi llano; en las demás, se estrena lo suyo
    chosen.push(zone === 1 ? 'flat' : (ZONE_SIGNATURE[zone] ?? 'flat'));
    seconds += chunkSeconds(chosen[0]);
  }
  while (seconds < budget) {
    const next = pick(weights, chosen, random);
    chosen.push(next);
    seconds += chunkSeconds(next);
  }
  // Las piezas que tiran cosas: cuáles salen depende de la zona (las grandes, más adelante)
  const pool = THROWER_PIECES[Math.min(zone, 7)] ?? THROWER_PIECES[1];
  const spans = chosen.flatMap((id, index) => {
    const spansOfChunk = CHUNKS[id]().map((span) => (span.kind === 'thrower' ? { ...span, piece: pool[Math.floor(random() * pool.length)] } : span));
    return star && index === 0 ? [...spansOfChunk, { kind: 'cookies', seconds: 2, star: true, shape: 1 } as RunnerSpan] : spansOfChunk;
  });
  return { spans, chunks: chosen };
}
