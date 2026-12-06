import { PieceMove, RunnerPiece, RunnerPieceKind, RunnerSpan, SetCookie } from '../models/runner.model';
import { MUD_JUMP } from '../config/runner.config';
import { hashString, seededRandom } from '../utils/runner-sequence.util';
import { LevelKind } from './runner-level.model';
import { ZONE_PLANS } from './runner-level-points';
import {
  barrage,
  bridge,
  bubbles,
  cookies,
  doubleGap,
  drops,
  JUMP_VY,
  king,
  pits,
  px,
  reach,
  roll,
  secret,
  set,
  shade,
  slope,
  springChain,
  star,
  stumpSpring,
  thrower,
  trail,
} from './runner-track-parts';
import { homeZone, isPieceFeature, MOVE_PIECE, PieceFeature, unlockedAt, UNLOCKS, WorldFeature } from './runner-unlocks';

/**
 * **El generador de las zonas 2 a 7**: cada intento de cada puerta se arma de nuevo con lo que ya está desbloqueado (`runner-unlocks.ts`),
 * así que nunca se corre dos veces lo mismo. Reglas:
 * - **lo que estrena el nivel sale siempre**: en la primera puerta, de primero y en su versión fácil (`tier` 0); en la segunda y la tercera,
 *   más exigente y repetido;
 * - lo demás se elige al azar de lo ya conocido, con más peso para lo de la zona (cada zona se siente suya) y para lo de la anterior;
 * - la dificultad sube con el avance en el mapa (`progress`) y con la puerta: **cuántas cosas** se mezclan y **lo exigentes** que salen
 *   (tres escalones por cosa: enseñarla, ponerla a prueba, combinarla);
 * - cada cosa empieza y acaba en suelo firme y entre una y otra hay un respiro de galletas: nunca llegan dos a destiempo.
 * Lo que hacen las piezas del ejercicio (`PieceMove`) se reparte por la antesala con `assignMoves`. Ver `docs/personajes/NIVELES.md`.
 */

/** Lo que se le pide al generador para una puerta. */
export interface WorldTrackRequest {
  id: string;
  zone: number;
  order: number;
  kind: LevelKind;
  door: number;
  /** La velocidad del suelo al empezar esa puerta (px/s): todo se mide en tiempo. */
  v: number;
  star: boolean;
  /** Semilla del intento (el ejercicio y la ronda): otro intento, otra mezcla. */
  seed: string;
}

/** Lo que tarda como mucho el tramo (s, más o menos): el juego existe para llegar al ejercicio. */
const MAX_SECONDS = 12;
/** Qué zona repasa cada portal de la zona 7 (por su orden): lo de esa zona pesa mucho más. */
const PORTAL_ZONE: Readonly<Record<number, number>> = { 1: 1, 2: 2, 4: 3, 5: 4, 7: 5, 8: 6 };
/** Las piezas que tiran cosas en cada zona: primero las que tiran despacio, luego las rápidas o con trayectoria rara. */
const THROWER_PIECES: Readonly<Record<number, readonly RunnerPieceKind[]>> = {
  2: ['pawn', 'king', 'rook'],
  3: ['pawn', 'rook', 'knight'],
  4: ['rook', 'knight', 'bishop'],
  5: ['knight', 'bishop', 'queen'],
  6: ['rook', 'bishop', 'queen', 'king'],
  7: ['pawn', 'rook', 'knight', 'bishop', 'queen', 'king'],
};
/** Lo que cambia cómo se ve (la cueva, la niebla, la hierba alta): envuelve a la siguiente cosa del tramo. */
const SHADES: Readonly<Partial<Record<WorldFeature, 'dark' | 'fog' | 'grass'>>> = { dark: 'dark', fog: 'fog', grass: 'grass' };

/** Lo avanzado que está un punto en el mapa, de 0 (`2:1`) a 1 (el Rey de las Sombras). */
export function progress(zone: number, order: number): number {
  const kinds = ZONE_PLANS[zone - 1]?.kinds.length ?? 8;
  return Math.min(Math.max(((zone - 2) + (order - 1) / kinds) / 6, 0), 1);
}

const pick = <T>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length) % list.length];

// ------------------------------------------------------------------ cada cosa, en sus tres escalones

/** Un tramo de una cosa del mundo según la velocidad del suelo (`v`), su escalón (0 a 2) y la zona. No lleva el respiro de antes ni el de después. */
type Chunk = (v: number, tier: number, zone: number, random: () => number) => RunnerSpan[];

/**
 * El charco que resbala: encima no se puede saltar. Primero, solo (se cruza resbalando y hay tiempo para saltar lo de después); luego, al
 * borde de un vacío: hay que saltar **desde antes** del charco. Las galletas dibujan ese salto.
 */
function slickTrap(v: number, slick: number, hole: number): RunnerSpan {
  const r = reach(v);
  const lead = px(v, 0.45);
  const s = Math.round(slick * r);
  const h = Math.round(hole * r);
  const takeoff = lead - Math.round(0.16 * r);
  return set(lead + s + h + 30, {
    patches: [{ at: lead, width: s, kind: 'slick' }],
    holes: [{ at: lead + s, width: h }],
    cookies: trail(v, takeoff, JUMP_VY, Math.round(r * 0.95), 18, 18),
  });
}

/** El barro: el salto que sale de él es bajo (`MUD_JUMP`); los vacíos dentro, cortos. Las galletas, a la altura de ese salto. */
function mudPit(v: number, holes: readonly number[], length: number): RunnerSpan {
  const r = reach(v);
  const width = px(v, length);
  const list = holes.map((at, i) => ({ at: px(v, at), width: Math.round((i === 0 ? 0.32 : 0.34) * r) }));
  const path: SetCookie[] = list.flatMap((hole) => trail(v, hole.at - Math.round(0.14 * r), JUMP_VY * MUD_JUMP, Math.round(0.7 * r), 16, 16));
  return set(width, { patches: [{ at: 0, width, kind: 'mud' }], holes: list, cookies: path });
}

/** El viento sobre un vacío: de espaldas (`wind` < 0) el salto llega más lejos; de cara (`wind` > 0), menos. */
function windGap(v: number, wind: number, hole: number): RunnerSpan {
  const r = reach(v);
  const lead = px(v, 0.7);
  const h = Math.round(hole * r);
  return set(lead + h + Math.round(0.8 * r), { patches: [{ at: 0, width: lead + h + Math.round(0.8 * r), kind: 'wind', wind }], holes: [{ at: lead, width: h }] });
}

const CHUNKS: Readonly<Record<WorldFeature, Chunk>> = {
  pits: (v, t) => {
    const r = reach(v);
    const widths = [[0.4, 0.4], [0.4, 0.46, 0.42], [0.45, 0.5, 0.45, 0.5]][t].map((f) => f * r);
    return [pits(widths, [px(v, [0.72, 0.62, 0.55][t]), px(v, [0.72, 0.7, 0.62][t])])];
  },
  springs: (v, t) => [springChain(v, 2 + Math.min(t, 1), t > 0)],
  doubleGap: (v, t) => [doubleGap(v, t === 0)],
  thrower: (v, t, zone, random) => [thrower(pick(THROWER_PIECES[zone] ?? THROWER_PIECES[7], random), 2.8 - 0.2 * t)],
  barrage: (v, t, zone, random) => {
    const limit = 2 + Math.min(t, 1);
    const every = 1.3 - 0.1 * t;
    return [barrage(pick(THROWER_PIECES[zone] ?? THROWER_PIECES[7], random), limit, every, Math.round((limit * (every + 0.75) + 0.6) * 10) / 10)];
  },
  bubbles: (v, t) => [bubbles(v, 2 + Math.min(t, 1), t > 0)],
  stump: (v, t) => [t === 0 ? stumpSpring(v) : stumpSpring(v, { holeWidth: px(v, 0.9), high: { at: 90 + px(v, 0.55), width: px(v, 0.7), height: 56 } })],
  slope: (v, t) => [slope(px(v, 3 + 0.3 * t)), cookies(0.8), pits([0.4, 0.42, 0.45].slice(0, 1 + t).map((f) => f * reach(v)), [px(v, 0.62)])],
  slick: (v, t) =>
    t === 0
      ? [set(px(v, 0.45) + Math.round(0.6 * reach(v)), { patches: [{ at: px(v, 0.45), width: Math.round(0.6 * reach(v)), kind: 'slick' }] }), cookies(0.7), pits([0.4 * reach(v)], [0])]
      : t === 1
        ? [slickTrap(v, 0.3, 0.36)]
        : [slickTrap(v, 0.32, 0.38), cookies(0.8), slickTrap(v, 0.34, 0.38)],
  birdMid: (v, t) =>
    t === 0 ? [roll('birdMid', 1.6)] : t === 1 ? [roll('birdMid', 1.1), pits([0.42 * reach(v)], [0])] : [pits([0.42 * reach(v)], [0]), cookies(0.5), roll('birdMid', 0.9), pits([0.45 * reach(v)], [0])],
  roller: (v, t) => [[roll('log', 1.6)], [roll('log', 1.15), roll('log', 1.6)], [roll('log', 1.05), roll('log', 1.05), roll('log', 1.6)]][t],
  branch: (v, t) =>
    t === 0 ? [roll('branch', 1.5)] : t === 1 ? [roll('branch', 1.05), pits([0.42 * reach(v)], [0])] : [pits([0.42 * reach(v)], [0]), cookies(0.4), roll('branch', 1.05), roll('log', 1.6)],
  drops: (v, t) => [drops(v, 'coconut', 1 + t, 1.25)],
  birdLow: (v, t) =>
    t === 0
      ? [roll('birdLow', 1.4), roll('birdMid', 1.6)]
      : t === 1
        ? [roll('birdLow', 1.05), roll('birdMid', 1.05), roll('birdLow', 1.6)]
        : [roll('birdMid', 1.4), roll('flock', 1.9), roll('birdLow', 1.2), roll('birdMid', 1.6)],
  swing: (v, t) => [bridge(2 + Math.min(t, 1), px(v, 0.42), px(v, 0.34), 30, { move: 10, period: 2 - 0.2 * t, ground: t === 0 })],
  boulder: (v, t) => [[roll('boulder', 1.8)], [roll('boulder', 1.5), roll('boulder', 1.8)], [roll('boulder', 1.35), roll('boulder', 1.35), roll('boulder', 1.8)]][t],
  crumble: (v, t) => [bridge(2 + t, px(v, [0.9, 0.6, 0.55][t]), px(v, 0.32), 28, { crumble: true, ground: t === 0 })],
  spikes: (v, t) => [drops(v, 'stalactite', 1 + t, 1.2)],
  // Las sombras no son un tramo por sí solas: envuelven la cosa que va detrás (`withShade`)
  dark: () => [],
  fog: () => [],
  grass: () => [],
  stampede: (v, t) => Array.from({ length: 2 + t }, (_, i) => roll('stampede', i === 1 + t ? 1.6 : [1.3, 1.15, 1.05][t])),
  wind: (v, t) =>
    t === 0 ? [windGap(v, -0.3, 0.8)] : t === 1 ? [windGap(v, 0.35, 0.36)] : [windGap(v, 0.35, 0.36), cookies(0.7), windGap(v, -0.3, 0.85)],
  mud: (v, t) => [t === 0 ? mudPit(v, [0.7], 1.5) : t === 1 ? mudPit(v, [0.55], 1.4) : mudPit(v, [0.5, 1.35], 2.2)],
  sink: (v, t) => [bridge(2 + t, px(v, [0.9, 0.6, 0.6][t]), px(v, [0.4, 0.32, 0.3][t]), 30, { sink: 26 + 2 * t, ground: t === 0 })],
};

/** La cueva, la niebla o la hierba alta sobre un tramo: empieza un poco antes y se despeja al acabar. */
const withShade = (to: 'dark' | 'fog' | 'grass', spans: RunnerSpan[]): RunnerSpan[] => [shade(to), cookies(0.6), ...spans, cookies(0.4), shade('clear')];

/** Lo que dura más o menos un tramo (s) a esa velocidad, para no pasarse. */
function seconds(spans: readonly RunnerSpan[], v: number): number {
  return spans.reduce((sum, span) => {
    switch (span.kind) {
      case 'cookies':
      case 'thrower':
      case 'roll':
        return sum + span.seconds;
      case 'hole':
      case 'set':
        return sum + span.width / v + 1;
      case 'platform':
        return sum + (span.width + (span.gap ?? v)) / v;
      case 'spring':
        return sum + 1.5;
      default:
        return sum;
    }
  }, 0);
}

// ------------------------------------------------------------------ el tramo de una puerta

/** El campamento: nada que haga daño (setas, burbujas, bajadas, secretos) y la estrella si toca. */
function campTrack(request: WorldTrackRequest, random: () => number): RunnerSpan[] {
  const { v } = request;
  const calm: (() => RunnerSpan[])[] = [
    () => [springChain(v, 2, false)],
    () => [bubbles(v, 3, false)],
    () => [slope(px(v, 2.6)), cookies(2.4, 1)],
    () => [secret()],
    () => [stumpSpring(v)],
  ];
  const first = pick(calm, random);
  const second = pick(calm.filter((c) => c !== first), random);
  return [cookies(1), ...first(), cookies(0.8, 3), ...(request.star ? [star(2.4)] : []), ...second(), cookies(1.4, 1)];
}

/**
 * El tramo de una puerta de las zonas 2 a 7: lo que estrena el nivel y una mezcla al azar de lo ya conocido, con la estrella tras lo primero
 * si le toca a esta puerta. Siempre acaba en una cinta de galletas: la antesala necesita suelo firme.
 */
export function generateWorldTrack(request: WorldTrackRequest): RunnerSpan[] {
  const { id, zone, order, kind, door, v } = request;
  const random = seededRandom(hashString(`world|${id}|${door}|${request.seed}`));
  if (kind === 'camp') {
    return campTrack(request, random);
  }
  const p = progress(zone, order);
  const { world } = unlockedAt(id);
  const fresh = UNLOCKS[id];
  const newWorld = fresh && !isPieceFeature(fresh) ? fresh : null;
  // Cuánto se mezcla y lo exigente que sale: sube con el mapa y con la puerta
  const top = Math.min(2, Math.floor(p * 2.2 + door * 0.6));
  const count = 2 + (door >= 1 ? 1 : 0) + (door >= 1 && p >= 0.5 ? 1 : 0);
  const portal = kind === 'door' ? PORTAL_ZONE[order] : undefined;
  const weight = (feature: WorldFeature): number => {
    const home = homeZone(feature);
    if (portal !== undefined) return home === portal ? 4 : 1;
    return home === zone ? 3 : home === zone - 1 ? 1.6 : 1;
  };

  const slots: { feature: WorldFeature; tier: number }[] = [];
  if (newWorld) {
    slots.push({ feature: newWorld, tier: door === 0 ? 0 : Math.min(2, door) });
  }
  let shaded = false;
  while (slots.length < count) {
    const last = slots[slots.length - 1]?.feature;
    const options = world.filter((f) => f !== last && f !== newWorld && !(SHADES[f] && shaded) && !slots.some((s) => s.feature === f && !SHADES[f]));
    if (options.length === 0) break;
    const total = options.reduce((sum, f) => sum + weight(f), 0);
    let ticket = random() * total;
    const feature = options.find((f) => (ticket -= weight(f)) <= 0) ?? options[options.length - 1];
    shaded = shaded || !!SHADES[feature];
    slots.push({ feature, tier: Math.max(0, top - (random() < 0.5 ? 1 : 0)) });
  }
  // Lo nuevo vuelve más adelante en las puertas que lo ponen a prueba
  if (newWorld && door >= 1 && !SHADES[newWorld]) {
    slots.splice(1 + Math.floor(random() * (slots.length - 1)), 0, { feature: newWorld, tier: door - 1 });
  }
  // Lo nuevo de primero; lo demás, barajado (una sombra nunca al final: envuelve a lo que va detrás)
  const rest = slots.slice(newWorld ? 1 : 0).sort(() => random() - 0.5);
  const ordered = [...slots.slice(0, newWorld ? 1 : 0), ...rest];
  const lastShade = ordered.findIndex((s, i) => SHADES[s.feature] && i === ordered.length - 1);
  if (lastShade >= 0 && ordered.length > 1) {
    ordered.unshift(ordered.pop() as (typeof ordered)[number]);
  }

  const breather = Math.max(0.55, 1 - 0.45 * p);
  const spans: RunnerSpan[] = [cookies(1)];
  if (kind === 'king') {
    // El Rey de las Sombras baja a cortar el paso al empezar cada puerta (cada dos, una ronda más dura)
    spans.push(king(Math.min(2, Math.floor(door / 2))), cookies(0.6));
  }
  let pendingShade: 'dark' | 'fog' | 'grass' | null = null;
  let placed = 0;
  for (const slot of ordered) {
    const shadeTo = SHADES[slot.feature];
    if (shadeTo) {
      pendingShade = shadeTo;
      continue;
    }
    // Una sombra recién estrenada envuelve algo fácil; luego, lo que toque
    const chunk = CHUNKS[slot.feature](v, pendingShade && newWorld === slot.feature ? 0 : slot.tier, zone, random);
    const body = pendingShade ? withShade(pendingShade, chunk) : chunk;
    pendingShade = null;
    if (placed > 0 && seconds([...spans, ...body], v) > MAX_SECONDS) break;
    spans.push(...body, cookies(breather, placed % 3));
    if (placed === 0 && request.star) {
      spans.push(star());
    }
    placed++;
  }
  if (pendingShade) {
    // Una sombra sin nada detrás (lo nuevo es la sombra): envuelve unos huecos en ritmo
    spans.push(...withShade(pendingShade, CHUNKS.pits(v, Math.min(door, 1), zone, random)), cookies(breather));
  }
  spans.push(cookies(1.2, 2));
  return spans;
}

// ------------------------------------------------------------------ lo que hacen las piezas del ejercicio

/**
 * Reparte por la antesala lo que hacen las piezas (`PieceMove`): **ninguna pieza sale ni se quita**, solo cambia cómo llegan algunas. Lo que
 * estrena el nivel lo hacen todas las de su tipo en la primera puerta (para aprenderlo) y casi todas después; lo ya conocido, unas pocas, más
 * cuanto más avanzado el mapa. La falange (piezas en fila) no hace nada: ya pide el doble salto. Antes del caballo que salta alto queda un
 * hueco largo: hay que estar en el suelo cuando pasa por encima.
 */
export function assignMoves(sequence: readonly RunnerPiece[], request: Pick<WorldTrackRequest, 'id' | 'zone' | 'order' | 'door' | 'seed'>): RunnerPiece[] {
  const { pieces } = unlockedAt(request.id);
  if (pieces.length === 0) {
    return [...sequence];
  }
  const random = seededRandom(hashString(`moves|${request.id}|${request.door}|${request.seed}`));
  const fresh = UNLOCKS[request.id];
  const p = progress(request.zone, request.order);
  const others = Math.min(0.5, 0.2 + 0.35 * p);
  const out = [...sequence];
  out.forEach((piece, index) => {
    if (piece.span || (piece.wall ?? 1) > 1) return;
    const feature = pieces.find((f: PieceFeature) => MOVE_PIECE[f] === piece.kind);
    if (!feature) return;
    const rate = feature === fresh ? (request.door === 0 ? 1 : 0.75) : others;
    if (random() >= rate) return;
    const move: PieceMove = feature === 'queen' ? (random() < 0.5 ? 'charge' : 'leap') : feature;
    out[index] = { ...piece, move };
    const before = out[index - 1];
    if (move === 'hop' && before && !before.span) {
      out[index - 1] = { ...before, beat: Math.max(before.beat ?? 0.5, 0.7) };
    }
  });
  return out;
}
