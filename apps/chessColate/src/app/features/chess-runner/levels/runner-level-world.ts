import { PieceMove, RunnerPiece, RunnerPieceKind, RunnerSpan, ShotStyleId } from '../models/runner.model';
import { hashString, seededRandom } from '../utils/runner-sequence.util';
import { LevelKind } from './runner-level.model';
import { ZONE_PLANS, zoneBoss } from './runner-level-points';
import { bossRound } from '../config/runner.config';
import {
  barrage,
  bridge,
  bubbles,
  cookies,
  doubleGap,
  drops,
  king,
  pits,
  px,
  reach,
  roll,
  secret,
  shade,
  slope,
  springChain,
  star,
  stumpSpring,
  thrower,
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
  /** Quién lo corre (`PACK_IDS`): cada personaje tiene su versión del nivel (`MEMBER_TASTE` y su propia mezcla). */
  member?: string;
  /** Cuántos de la manada pasaron ya este nivel antes que él (0 a 2): cada vuelta lo mezcla más y lo pone más exigente. */
  lap?: number;
}

/**
 * **Cada personaje tiene su versión de cada nivel**: lo ya desbloqueado que más le gusta sale el triple de veces en sus tramos (si ya está
 * desbloqueado), además de su propia mezcla (la semilla lleva su nombre). Va con su forma de ser (ver `docs/personajes/PODERES.md`).
 */
export const MEMBER_TASTE: Readonly<Record<string, readonly WorldFeature[]>> = {
  choco: ['springs', 'bubbles', 'stump'],
  luna: ['lily', 'sink', 'crumble'],
  gatita: ['doubleGap', 'swing', 'birdLow'],
  nannukk: ['fence', 'mound', 'cannon'],
  zack: ['spikes', 'drops', 'gate'],
  kiana: ['burrows', 'pits', 'dark'],
  tony: ['stampede', 'roller', 'kick'],
  romeo: ['barrage', 'thrower', 'boulder'],
  maryluna: ['fog', 'grass', 'branch'],
  tormenta: ['birdMid', 'slope', 'swing'],
};
/** Hasta cuántas vueltas cuentan (la tercera y siguientes, como la tercera). */
export const MAX_LAP = 2;

/** Los jefes que imitan los ecos de la zona 7 fuera de los portales (los de los portales, el de la zona que repasan). */
const ECHO_BOSSES: readonly string[] = ['ardilla', 'conejo', 'mono', 'caballo', 'elefante', 'tortuga'];

/**
 * **El eco de un jefe** (lo nuevo de la zona 7): una pieza de sombra se planta y tira dos andanadas de su ataque (`BOSS_ATTACKS`, la ronda
 * `round`), y se va. Es un choque normal (quita un corazón), no tumba. Así cada portal repasa también al jefe de su zona.
 */
export function echo(boss: string, round: number): RunnerSpan {
  const attack = bossRound(boss, round);
  const every = attack?.every ?? 2.4;
  const longest = Math.max(0, ...(attack?.volleys.flat().map((shot) => shot.after ?? 0) ?? []));
  return { kind: 'thrower', seconds: Math.round((2 * every + 3.4 + longest) * 10) / 10, piece: 'queen', boss, stay: true, every, limit: 2, round, echo: true };
}

/** El jefe del portal de la zona 7 de ese orden (el de la zona que repasa), si es un portal. */
export function portalBoss(order: number): string | null {
  const portal = PORTAL_ZONE[order];
  return portal ? zoneBoss(portal) : null;
}

/** El jefe que imita el eco de un punto de la zona 7: el de la zona que repasa el portal o, en los demás, uno al azar. */
export function echoBoss(order: number, random: () => number): string {
  const portal = PORTAL_ZONE[order];
  return (portal ? zoneBoss(portal) : null) ?? pick(ECHO_BOSSES, random);
}

/** Lo que tarda como mucho el tramo (s, más o menos): el juego existe para llegar al ejercicio. */
const MAX_SECONDS = 12;
/** Qué zona repasa cada portal de la zona 7 (por su orden): lo de esa zona pesa mucho más. */
const PORTAL_ZONE: Readonly<Record<number, number>> = { 1: 1, 2: 2, 4: 3, 5: 4, 7: 5, 8: 6 };
/**
 * Las piezas que tiran lo de su pieza en cada zona: primero las que tiran despacio, luego las rápidas o con trayectoria rara. El caballo y
 * la torre no: ellos tienen su propio poder de tirar (el herradurero, `kick`, y la cañonera, `cannon`).
 */
const THROWER_PIECES: Readonly<Record<number, readonly RunnerPieceKind[]>> = {
  2: ['pawn', 'king'],
  3: ['pawn', 'bishop'],
  4: ['pawn', 'bishop', 'king'],
  5: ['bishop', 'queen'],
  6: ['bishop', 'queen', 'king'],
  7: ['pawn', 'bishop', 'queen', 'king'],
};
/** Lo que cambia cómo se ve (la cueva, la niebla, la hierba alta): envuelve a la siguiente cosa del tramo. */
const SHADES: Readonly<Partial<Record<WorldFeature, 'dark' | 'fog' | 'grass'>>> = { dark: 'dark', fog: 'fog', grass: 'grass' };

/** Lo avanzado que está un punto en el mapa, de 0 (`2:1`) a 1 (Antirex). */
export function progress(zone: number, order: number): number {
  const kinds = ZONE_PLANS[zone - 1]?.kinds.length ?? 8;
  return Math.min(Math.max(((zone - 2) + (order - 1) / kinds) / 6, 0), 1);
}

const pick = <T>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length) % list.length];

// ------------------------------------------------------------------ cada cosa, en sus tres escalones

/** Un tramo de una cosa del mundo según la velocidad del suelo (`v`), su escalón (0 a 2) y la zona. No lleva el respiro de antes ni el de después. */
type Chunk = (v: number, tier: number, zone: number, random: () => number) => RunnerSpan[];

/**
 * Una pieza plantada que tira lo suyo por turnos (`styles`) `limit` veces, cada `every` s: el caballo herradurero (la herradura que rueda se
 * salta; la dorada salta en L y no) o la torre cañonera (la bala baja se salta; la alta pasa por encima). El tramo sigue detrás al acabar.
 */
function styledBarrage(piece: RunnerPieceKind, styles: readonly ShotStyleId[], limit: number, every: number): RunnerSpan {
  return { kind: 'thrower', seconds: Math.round((limit * (every + 0.75) + 0.6) * 10) / 10, piece, stay: true, every, limit, styles };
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
  roller: (v, t) => [[roll('log', 1.6)], [roll('log', 1.15), roll('log', 1.6)], [roll('log', 1.05), roll('log', 1.05), roll('log', 1.6)]][t],
  // Las madrigueras de la Pradera: huecos en fila, cada vez más seguidos (se dibujan con su tierra removida)
  burrows: (v, t) => {
    const r = reach(v);
    const widths = [[0.34, 0.34], [0.34, 0.38, 0.34], [0.36, 0.4, 0.36, 0.4]][t].map((f) => f * r);
    return [pits(widths, [px(v, [0.62, 0.55, 0.5][t])])];
  },
  // El caballo herradurero: la herradura que rueda se salta; la dorada salta en L justo antes de llegar y no se salta
  kick: (v, t) =>
    [
      [styledBarrage('knight', ['shoeRoll', 'shoeL'], 2, 1.5)],
      [styledBarrage('knight', ['shoeL', 'shoeRoll', 'shoeL'], 3, 1.35)],
      [styledBarrage('knight', ['shoeRoll', 'shoeL', 'shoeL', 'shoeRoll'], 4, 1.25)],
    ][t],
  // La torre cañonera: la bala baja se salta; la alta vuela a media altura y no se salta
  cannon: (v, t) =>
    [
      [styledBarrage('rook', ['cannonLow', 'cannonHigh'], 2, 1.5)],
      [styledBarrage('rook', ['cannonHigh', 'cannonLow', 'cannonLow'], 3, 1.35)],
      [styledBarrage('rook', ['cannonLow', 'cannonHigh', 'cannonLow', 'cannonHigh'], 4, 1.25)],
    ][t],
  // Las vallas del Cañón: la baja se salta; la alta solo con el doble salto
  fence: (v, t) => [[roll('fence', 1.3)], [roll('fence', 1.05), roll('fence', 1.4)], [roll('fence', 1.35), roll('fenceHigh', 1.8)]][t],
  // La reja: cuelga, cae al acercarse (su sombra avisa) y se queda clavada: se salta
  gate: (v, t) => [drops(v, 'gate', 1 + t, 1.3)],
  // El termitero de la Sabana: más alto que un salto, pide el doble
  mound: (v, t) => [[roll('mound', 1.8)], [roll('mound', 1.7), pits([0.4 * reach(v)], [0])], [roll('mound', 1.75), roll('mound', 1.8)]][t],
  // Los nenúfares del Pantano: burbujas sobre el agua (se rebota en ellas)
  lily: (v, t) => [bubbles(v, 2 + Math.min(t, 1), true)],
  birdMid: (v, t) =>
    t === 0 ? [roll('birdMid', 1.6)] : t === 1 ? [roll('birdMid', 1.1), pits([0.42 * reach(v)], [0])] : [pits([0.42 * reach(v)], [0]), cookies(0.5), roll('birdMid', 0.9), pits([0.45 * reach(v)], [0])],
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
  const lap = Math.min(MAX_LAP, Math.max(0, request.lap ?? 0));
  const taste = MEMBER_TASTE[request.member ?? ''] ?? [];
  const random = seededRandom(hashString(`world|${id}|${door}|${request.member ?? ''}|${request.seed}`));
  if (kind === 'camp') {
    return campTrack(request, random);
  }
  const p = progress(zone, order);
  const { world } = unlockedAt(id);
  const fresh = UNLOCKS[id];
  const newWorld = fresh && !isPieceFeature(fresh) ? fresh : null;
  // Cuánto se mezcla y lo exigente que sale: sube con el mapa y con la puerta. Pocas cosas del mundo: lo que manda son las piezas (sus
  // poderes en la antesala)
  // (cada vuelta de otro personaje, un escalón más y una cosa más)
  const top = Math.min(2, Math.floor(p * 2.2 + door * 0.6) + lap);
  const count = 2 + (door >= 2 ? 1 : 0) + (lap > 0 ? 1 : 0);
  const portal = kind === 'door' ? PORTAL_ZONE[order] : undefined;
  // Cada zona tira sobre todo de lo suyo (y de las piezas que tiran, que valen en cualquier sitio)
  const baseWeight = (feature: WorldFeature): number => {
    const home = homeZone(feature);
    if (feature === 'kick' || feature === 'cannon') return 2;
    if (portal !== undefined) return home === portal ? 5 : 0.7;
    return home === zone ? 4 : home === zone - 1 ? 1.2 : 0.6;
  };
  const weight = (feature: WorldFeature): number => baseWeight(feature) * (taste.includes(feature) ? 3 : 1);

  const slots: { feature: WorldFeature; tier: number }[] = [];
  if (newWorld) {
    // (quien llega después ya lo vio con otro: le sale un escalón más exigente)
    slots.push({ feature: newWorld, tier: Math.min(2, door + (lap > 0 ? 1 : 0)) });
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
    // Antirex baja a cortar el paso al empezar cada puerta (cada dos, una ronda más dura)
    spans.push(king(Math.min(2, Math.floor(door / 2))), cookies(0.6));
  } else if (zone === 7) {
    // Lo nuevo de la zona 7: el eco de un jefe abre cada puerta (cada puerta, una ronda más dura; en otra vuelta, una más)
    spans.push(echo(echoBoss(order, random), Math.min(4, door + lap)), cookies(0.6));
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

/**
 * **La otra vuelta del Bosque**: los tramos de la zona 1 están escritos a mano, así que quien llega después (otra vuelta) corre el mismo
 * tramo **y, al final, una cosa más** de lo que el Bosque ya enseñó en ese punto (huecos en ritmo; desde las setas, `1:5`, setas en
 * cadena), con su mezcla y un escalón más en la segunda vuelta.
 */
export function forestRemix(order: number, door: number, v: number, lap: number, member: string | undefined, seed: string): RunnerSpan[] {
  if (lap <= 0) return [];
  const random = seededRandom(hashString(`forest|${order}|${door}|${member ?? ''}|${seed}`));
  const options: WorldFeature[] = order >= 5 ? ['pits', 'springs'] : ['pits'];
  const feature = pick(options, random);
  const tier = Math.min(1, lap - 1 + (door >= 2 ? 1 : 0));
  return [cookies(0.8), ...CHUNKS[feature](v, tier, 1, random), cookies(1.2, 2)];
}

// ------------------------------------------------------------------ lo que hacen las piezas del ejercicio

/**
 * Reparte por la antesala los poderes de las piezas (`PieceMove`): **ninguna pieza sale ni se quita**, solo cambia cómo llegan algunas. Lo
 * que estrena el nivel lo hacen todas las de su tipo en la primera puerta (para aprenderlo) y casi todas después; lo ya conocido, bastantes
 * (del 35 al 70 % según lo avanzado del mapa): las piezas son lo que manda. La falange (piezas en fila) no hace nada: ya pide el doble
 * salto. Antes del caballo que salta alto queda un hueco largo: hay que estar en el suelo cuando pasa por encima. (El hueco de más que piden
 * el peón que avanza y la torre que crece lo pone el motor al sacar la pieza de antes, `leadInFor`.)
 */
export function assignMoves(sequence: readonly RunnerPiece[], request: Pick<WorldTrackRequest, 'id' | 'zone' | 'order' | 'door' | 'seed' | 'member' | 'lap'>): RunnerPiece[] {
  const { pieces } = unlockedAt(request.id);
  if (pieces.length === 0) {
    return [...sequence];
  }
  const random = seededRandom(hashString(`moves|${request.id}|${request.door}|${request.member ?? ''}|${request.seed}`));
  const fresh = UNLOCKS[request.id];
  const p = progress(request.zone, request.order);
  // (en otra vuelta, más piezas con poder)
  const lap = Math.min(MAX_LAP, Math.max(0, request.lap ?? 0));
  const others = Math.min(0.8, 0.35 + 0.35 * p + 0.1 * lap);
  const out = [...sequence];
  out.forEach((piece, index) => {
    if (piece.span || (piece.wall ?? 1) > 1) return;
    const feature = pieces.find((f: PieceFeature) => MOVE_PIECE[f] === piece.kind);
    if (!feature) return;
    const rate = feature === fresh ? (request.door === 0 ? 1 : 0.8) : others;
    if (random() >= rate) return;
    const move: PieceMove = feature === 'queen' ? (random() < 0.5 ? 'tower' : 'leap') : feature;
    out[index] = { ...piece, move };
    const before = out[index - 1];
    if (move === 'hop' && before && !before.span) {
      out[index - 1] = { ...before, beat: Math.max(before.beat ?? 0.5, 0.7) };
    }
  });
  return out;
}
