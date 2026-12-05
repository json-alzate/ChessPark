import { RUNNER_PHYSICS, SPRING, SPRING_PEAK, springVelocity } from '../config/runner.config';
import { RunnerPieceKind, RunnerShade, RunnerSpan, SetCookie, SetHole, SetPlatform, SetSpring } from '../models/runner.model';

/**
 * Los tramos de las zonas 2 a 7, escritos a mano para que **cada nivel estrene algo** (como el Bosque, `runner-levels-zone1.ts`): la primera
 * puerta lo enseña donde no puede salir mal, la segunda lo pone a prueba (y trae la estrella) y la tercera le da una vuelta mezclándolo con
 * lo anterior. Así siempre hay ganas de jugar el siguiente para ver qué trae. La lista de lo que estrena cada punto está en
 * `DISCOVERIES` y en `docs/personajes/NIVELES.md` § «Un descubrimiento por nivel».
 *
 * A diferencia del Bosque, las medidas no son píxeles fijos: cada tramo es una función de la velocidad del suelo en esa puerta (`v`, px/s),
 * porque de zona en zona el suelo corre más (de ~130 a ~180 px/s) y un vacío de 48 px que en la Pradera pide atención en el Pantano se
 * pasaría sin mirar. Las distancias se piensan en **tiempo** (`v * segundos`) o en fracciones del alcance de un salto (`reach`).
 *
 * Nada pide un control nuevo: el suelo pasa solo y el único gesto es saltar (dos toques, el doble salto).
 */

/** Un tramo de una puerta, según la velocidad del suelo con la que se va a correr. */
export type DiscoveryTrack = (v: number) => RunnerSpan[];

const G = RUNNER_PHYSICS.gravity;
const JUMP_VY = RUNNER_PHYSICS.jumpVelocity;
/** Segundos en el aire de un salto normal (~0,78) y de la seta del suelo (~0,96). */
const JUMP_AIR = (2 * JUMP_VY) / G;
const SPRING_AIR = (2 * SPRING.velocity) / G;
/** Lo que recorre un salto normal a esa velocidad. */
const reach = (v: number): number => JUMP_AIR * v;
const px = (v: number, seconds: number): number => Math.round(v * seconds);

// ------------------------------------------------------------------ piezas sueltas

const cookies = (seconds: number, shape = 0, star = false): RunnerSpan => ({ kind: 'cookies', seconds, shape, ...(star ? { star } : {}) });
/** La cinta con la estrella: un respiro con ella en alto. */
const star = (seconds = 2): RunnerSpan => cookies(seconds, 1, true);
const hole = (width: number): RunnerSpan => ({ kind: 'hole', width: Math.round(width) });
const thrower = (piece: RunnerPieceKind, seconds = 2.8): RunnerSpan => ({ kind: 'thrower', seconds, piece });
/** Una pieza que se queda y tira `limit` veces seguidas, cada `every` s: una ráfaga. El tramo sigue saliendo detrás de ella al cabo de `seconds`. */
const barrage = (piece: RunnerPieceKind, limit: number, every: number, seconds: number): RunnerSpan => ({ kind: 'thrower', seconds, piece, stay: true, every, limit });
const slope = (width: number): RunnerSpan => ({ kind: 'slope', width: Math.round(width) });
const shade = (to: RunnerShade): RunnerSpan => ({ kind: 'shade', shade: to });
const set = (width: number, parts: { holes?: SetHole[]; platforms?: SetPlatform[]; springs?: (number | SetSpring)[]; cookies?: SetCookie[] }): RunnerSpan => ({
  kind: 'set',
  width: Math.round(width),
  ...parts,
});

/**
 * Galletas a lo largo de una trayectoria que sale de `at` a la altura `base` con velocidad de subida `vy`, una cada `every` px: dibujan el
 * camino, como las monedas de Mario. Van a la altura del cuerpo: quien sigue el camino, las coge.
 */
function trail(v: number, at: number, vy: number, length: number, every = 16, from = 0, base = 0): SetCookie[] {
  const out: SetCookie[] = [];
  for (let dx = from; dx <= length; dx += every) {
    const t = dx / v;
    const y = base + vy * t - (G / 2) * t * t;
    if (y >= -2) out.push({ at: Math.round(at + dx), y: Math.round(Math.max(y, 0) + 6) });
  }
  return out;
}

/** Un secreto: un arco tan alto que solo llega el doble salto (el premio de quien repite y explora). */
const secret = (): RunnerSpan => set(90, { cookies: [0, 14, 28, 42, 56].map((at, i) => ({ at: at + 10, y: [88, 96, 100, 96, 88][i] })) });

/** Huecos en ritmo: vacíos de `widths` px con el suelo entre ellos de `grounds` px (uno por hueco, el último se repite). */
function pits(widths: readonly number[], grounds: readonly number[]): RunnerSpan {
  const holes: SetHole[] = [];
  let at = 0;
  widths.forEach((width, i) => {
    holes.push({ at: Math.round(at), width: Math.round(width) });
    at += width + (grounds[Math.min(i, grounds.length - 1)] ?? 50);
  });
  const last = holes[holes.length - 1];
  return set(last.at + last.width, { holes });
}

/**
 * Setas en cadena: cada seta deja caer justo sobre la siguiente (el vuelo de una seta del suelo dura siempre lo mismo), así que tras pisar
 * la primera se va rebotando solo. Con `islands`, entre seta y seta hay vacío: solo queda un islote con la seta.
 */
function springChain(v: number, count: number, islands: boolean): RunnerSpan {
  const step = SPRING_AIR * v - 10;
  const springs = Array.from({ length: count }, (_, i) => Math.round(8 + i * step));
  const holes: SetHole[] = islands ? springs.slice(0, -1).map((at) => ({ at: at + 30, width: Math.round(step - 44) })) : [];
  const path = springs.flatMap((at) => trail(v, at + 2, SPRING.velocity, step - 6, 18, 18));
  return set(springs[springs.length - 1] + 40, { springs, holes, cookies: path });
}

/**
 * Un barranco que solo se cruza con el **doble salto** (más ancho que un salto normal, sin nada encima). Las galletas dibujan el doble arco.
 * Con `safety`, un tocón bajo en medio: quien salta solo una vez cae en él y aprende que había que tocar otra vez.
 */
function doubleGap(v: number, safety = false): RunnerSpan {
  const width = px(v, 0.84);
  const platforms: SetPlatform[] = safety ? [{ at: Math.round(width / 2 - 18), width: 40, height: 12 }] : [];
  // Despegue en el borde, segundo toque en lo alto
  const peak = JUMP_VY / G;
  const first = trail(v, 0, JUMP_VY, px(v, peak), 18, 6);
  const second = trail(v, px(v, peak), RUNNER_PHYSICS.doubleJumpVelocity, px(v, 0.8), 18, 12, (JUMP_VY * JUMP_VY) / (2 * G)).filter((c) => c.at < width + 30);
  return set(width + 40, { holes: [{ at: 20, width, double: true }], platforms, cookies: [...first, ...second].map((c) => ({ ...c, at: c.at + 14 })) });
}

/**
 * Ramas (o rocas, o troncos) sobre un barranco, a saltos iguales: plataformas de `w` px separadas `gap` px. Cada una puede mecerse
 * (`move` px, con la fase desplazada), desmoronarse o hundirse. Con `ground`, debajo hay suelo (para estrenarlas sin peligro).
 */
function bridge(
  count: number,
  w: number,
  gap: number,
  height: number,
  options: { move?: number; period?: number; crumble?: boolean; sink?: number; ground?: boolean; heights?: readonly number[] } = {}
): RunnerSpan {
  const platforms: SetPlatform[] = Array.from({ length: count }, (_, i) => ({
    at: Math.round(30 + i * (w + gap)),
    width: Math.round(w),
    height: options.heights?.[i] ?? height,
    ...(options.move ? { move: options.move, period: options.period ?? 2, phase: (i * 0.37) % 1 } : {}),
    ...(options.crumble ? { crumble: true } : {}),
    ...(options.sink ? { sink: options.sink } : {}),
  }));
  const end = 30 + count * w + (count - 1) * gap;
  const holes: SetHole[] = options.ground ? [] : [{ at: 18, width: Math.round(end - 6) }];
  return set(end + 30, { platforms, holes });
}

/**
 * La seta del tocón: un tocón bajo con una seta en su punta, que lanza muy alto (hasta `SPRING_PEAK`). Lo que hay detrás lo decide quien
 * llama: un arco de galletas, un tronco alto o una cadena de burbujas.
 */
function stumpSpring(v: number, after: { holeWidth?: number; high?: { at: number; width: number; height: number } } = {}): RunnerSpan {
  const stump: SetPlatform = { at: 0, width: 84, height: 26 };
  const springAt = 64;
  const vy = springVelocity(stump.height);
  const holes: SetHole[] = after.holeWidth ? [{ at: 90, width: Math.round(after.holeWidth) }] : [];
  const platforms: SetPlatform[] = after.high ? [stump, after.high] : [stump];
  const path = trail(v, springAt + 4, vy, px(v, 0.5), 16, 16, stump.height);
  const end = Math.max(90 + (after.holeWidth ?? 0), after.high ? after.high.at + after.high.width : 0) + 30;
  return set(end, { platforms, springs: [{ at: springAt, height: stump.height }], holes, cookies: path });
}

/**
 * Burbujas en cadena: se salta desde el suelo a la primera (hay que caerle encima) y cada una deja caer sobre la siguiente. Con `canyon`,
 * todo es sobre un vacío; si no, debajo hay suelo y es un juego.
 */
function bubbles(v: number, count: number, canyon: boolean, height = 30): RunnerSpan {
  // Desde el suelo, el salto normal pasa bajando por `height` a este tiempo del despegue; desde una burbuja, el rebote tarda esto otro
  const fromGround = (JUMP_VY + Math.sqrt(JUMP_VY * JUMP_VY - 2 * G * height)) / G;
  const bounce = springVelocity(height);
  const fromBubble = bounce / G + Math.sqrt((2 * (SPRING_PEAK - height + Math.max(0, height + (bounce * bounce) / (2 * G) - SPRING_PEAK))) / G);
  const takeoff = 20;
  const first = takeoff + px(v, fromGround) - 6;
  const springs: SetSpring[] = Array.from({ length: count }, (_, i) => ({ at: Math.round(first + i * (px(v, fromBubble) - 2)), height, bubble: true }));
  const lastAt = springs[springs.length - 1].at;
  const landing = lastAt + px(v, SPRING_AIR) + 10;
  const holes: SetHole[] = canyon ? [{ at: takeoff + 14, width: Math.round(landing - takeoff - 40) }] : [];
  const path = [
    ...trail(v, takeoff, JUMP_VY, px(v, fromGround), 18, 18),
    ...springs.flatMap((b) => trail(v, b.at + 6, bounce, px(v, fromBubble), 20, 18, height)),
  ];
  return set(landing + 20, { springs, holes, cookies: path });
}

// ------------------------------------------------------------------ los niveles

/** Lo que estrena cada punto (para el documento y el banco de pruebas): nombre corto y qué se descubre. */
export const DISCOVERIES: Readonly<Record<string, string>> = {
  '2:1': 'Madrigueras: huecos en ritmo que cambian de compás',
  '2:2': 'Setas en cadena: de seta en seta sin tocar el suelo',
  '2:3': 'La torre cañonera: una bala rasante y rápida',
  '2:5': 'El doble salto: barrancos que solo cruza el segundo toque',
  '2:6': 'La ráfaga: una pieza que se queda y tira varias veces',
  '2:7': 'Campamento: la estrella embala la carrera',
  '3:1': 'Ramas que se mecen: plataformas que suben y bajan',
  '3:2': 'La herradura del caballo: bota alto y a saltos',
  '3:3': 'La seta del tocón: lanza hasta las copas',
  '3:5': 'Burbujas: se rebota en el aire y revientan',
  '3:6': 'La copa de los árboles: ramas y burbujas sobre el vacío',
  '3:7': 'Campamento: un juego de burbujas y setas',
  '4:1': 'Rocas que se desmoronan: no te quedes encima',
  '4:2': 'El rayo del alfil: cae en diagonal',
  '4:3': 'La bajada: el suelo se embala',
  '4:5': 'El puente que se derrumba: rocas y ramas encadenadas',
  '4:6': 'La cueva oscura: solo se ve lo que alumbras',
  '4:7': 'Campamento: bajadas de galletas',
  '5:1': 'La joya de la dama: rápida y rasante',
  '5:2': 'La estampida: una estrella en cada puerta y todo para arrollar',
  '5:4': 'El gran vuelo: seta, burbujas y al otro lado',
  '5:5': 'El galope: bajadas, doble salto y la dama',
  '5:6': 'Campamento: vuelos tranquilos',
  '6:1': 'Troncos que se hunden: saltar antes de mojarse',
  '6:2': 'La niebla: lo de delante no se ve, las galletas sí',
  '6:4': 'Lluvia de rayos: una ráfaga de alfiles sobre el agua',
  '6:5': 'El pantano entero: niebla, troncos y burbujas',
  '6:6': 'Campamento: troncos de regalo',
  '7:1': 'Portal del Bosque: lo del Bosque, a oscuras',
  '7:2': 'Portal de la Pradera: setas, cañones y doble salto',
  '7:3': 'Sombras: ráfagas y rocas en la oscuridad',
  '7:4': 'Portal de la Selva: ramas, herraduras y burbujas',
  '7:5': 'Portal del Cañón: rocas, rayos y bajadas',
  '7:6': 'La escalera del castillo: subir hasta el cielo',
  '7:7': 'Portal de la Sabana: estampida y gran vuelo',
  '7:8': 'Portal del Pantano: troncos, niebla y rayos',
  '7:9': 'El Rey de las Sombras: todo lo aprendido',
};

/** Los tramos de cada punto, por `zona:orden`, en el orden de sus puertas. */
export const DISCOVERY_TRACKS: Readonly<Record<string, readonly DiscoveryTrack[]>> = {
  // ---------------------------------------------------------------- Zona 2 · Praderas (el Conejo: saltitos)

  /** `2:1` · Madrigueras: los huecos en ritmo del Bosque, ahora más y con el compás cambiando. */
  '2:1': [
    (v) => [cookies(1.4), pits([0.36, 0.36, 0.36].map((f) => f * reach(v)), [px(v, 0.55)]), cookies(1.2, 1)],
    (v) => [cookies(1.2), pits([0.38, 0.38, 0.38, 0.38].map((f) => f * reach(v)), [px(v, 0.62)]), star(), hole(0.5 * reach(v)), cookies(1)],
    (v) => [cookies(1), pits([0.36, 0.46, 0.4].map((f) => f * reach(v)), [px(v, 0.62), px(v, 0.8)]), cookies(0.8), secret(), cookies(1, 2)],
  ],
  /** `2:2` · Setas en cadena: la seta del Bosque deja caer sobre otra seta. */
  '2:2': [
    (v) => [cookies(1.4), springChain(v, 2, false), cookies(1.4, 1)],
    (v) => [cookies(1.2), springChain(v, 3, true), star(), cookies(1)],
    (v) => [cookies(1), pits([0.42 * reach(v)], [0]), cookies(0.8), springChain(v, 3, true), cookies(0.6), hole(0.5 * reach(v)), cookies(1.2, 2)],
  ],
  /** `2:3` · La torre cañonera: la torre tira una bala rasante, rápida: hay que saltarla a tiempo. */
  '2:3': [
    () => [cookies(1), thrower('rook', 2.8), cookies(1.4, 1)],
    (v) => [cookies(1), thrower('rook', 2.6), cookies(0.4), hole(0.45 * reach(v)), star(), cookies(1)],
    (v) => [cookies(0.8), thrower('pawn', 2.4), cookies(0.4), thrower('rook', 2.4), cookies(0.4), pits([0.4, 0.45].map((f) => f * reach(v)), [px(v, 0.5)]), cookies(1.2, 2)],
  ],
  /** `2:5` · El doble salto: barrancos que no se cruzan con un salto; las galletas dibujan el segundo toque. */
  '2:5': [
    (v) => [cookies(1.2), secret(), cookies(0.6), doubleGap(v, true), cookies(1.4, 1)],
    (v) => [cookies(1.2), doubleGap(v), star(), hole(0.45 * reach(v)), cookies(1)],
    (v) => [cookies(1), pits([0.4, 0.4].map((f) => f * reach(v)), [px(v, 0.6)]), cookies(1), doubleGap(v), cookies(1), thrower('rook', 2.4), cookies(1.2, 2)],
  ],
  /** `2:6` · La ráfaga: una pieza se planta y tira varias veces seguidas, con su compás. */
  '2:6': [
    () => [cookies(1), barrage('pawn', 3, 1.1, 4.4), cookies(1.4, 1)],
    (v) => [cookies(1), barrage('rook', 3, 1.3, 3.2), cookies(0.6), hole(0.42 * reach(v)), cookies(1), hole(0.42 * reach(v)), cookies(0.6), star(), cookies(1)],
    (v) => [cookies(0.8), barrage('king', 3, 1.8, 4.4), pits([0.4, 0.4, 0.4].map((f) => f * reach(v)), [px(v, 0.6)]), cookies(0.8), secret(), cookies(1.2, 2)],
  ],
  /** `2:7` · Campamento: nada que haga daño; dos estrellas para correr embalado. */
  '2:7': [
    () => [cookies(2.4, 1)],
    (v) => [cookies(1), springChain(v, 2, false), cookies(1.2)],
    () => [cookies(1), star(2.4), cookies(1.4, 3)],
    () => [cookies(1), secret(), cookies(1.6, 2)],
    () => [cookies(1), star(2.4), cookies(1.2, 1)],
  ],

  // ---------------------------------------------------------------- Zona 3 · Selva (el Mono: plataformas y lianas)

  /** `3:1` · Ramas que se mecen: cuelgan de una liana y suben y bajan; se cae encima igual que en un tocón. */
  '3:1': [
    (v) => [cookies(1.2), bridge(2, px(v, 0.45), px(v, 0.35), 30, { move: 10, ground: true }), cookies(1.2, 1)],
    (v) => [cookies(1), bridge(2, px(v, 0.42), px(v, 0.34), 30, { move: 10, period: 1.8 }), star(), cookies(1)],
    (v) => [cookies(1), bridge(3, px(v, 0.42), px(v, 0.32), 30, { move: 10, period: 2 }), cookies(0.6), secret(), cookies(1.2, 2)],
  ],
  /** `3:2` · La herradura del caballo: sale en arco alto y rebota a saltos; a veces conviene pasar por debajo. */
  '3:2': [
    () => [cookies(1), thrower('knight', 2.8), cookies(1.4, 1)],
    (v) => [cookies(1), thrower('knight', 2.6), cookies(0.4), bridge(2, px(v, 0.42), px(v, 0.34), 28, { move: 8 }), star(), cookies(1)],
    (v) => [cookies(0.8), thrower('rook', 2.4), cookies(0.4), thrower('knight', 2.6), cookies(0.4), pits([0.42, 0.5].map((f) => f * reach(v)), [px(v, 0.5)]), cookies(1.2, 2)],
  ],
  /** `3:3` · La seta del tocón: subida a un tocón, la seta lanza mucho más alto, hasta el camino de las copas. */
  '3:3': [
    (v) => [cookies(1.2), stumpSpring(v), cookies(1.4, 1)],
    (v) => [cookies(1), stumpSpring(v, { holeWidth: px(v, 0.9), high: { at: 90 + px(v, 0.55), width: px(v, 0.9), height: 56 } }), star(), cookies(1)],
    (v) => [
      cookies(1),
      // Dos caminos: arriba, por la seta del tocón, un tronco alto lleno de galletas; abajo, huecos en ritmo
      set(px(v, 3), {
        platforms: [{ at: 0, width: 64, height: 26 }, { at: 70 + px(v, 0.55), width: px(v, 1.4), height: 60 }],
        springs: [{ at: 44, height: 26 }],
        holes: [
          { at: 90, width: Math.round(0.42 * reach(v)) },
          { at: 90 + Math.round(0.42 * reach(v)) + px(v, 0.5), width: Math.round(0.45 * reach(v)) },
          { at: 90 + Math.round(0.87 * reach(v)) + px(v, 1.0), width: Math.round(0.45 * reach(v)) },
        ],
      }),
      cookies(1.4, 2),
    ],
  ],
  /** `3:5` · Burbujas: flotan; al caerles encima, rebotan alto y revientan. Una deja caer sobre la siguiente. */
  '3:5': [
    (v) => [cookies(1.2), bubbles(v, 2, false), cookies(1.2, 1)],
    (v) => [cookies(1.2), bubbles(v, 1, true), star(), cookies(1)],
    (v) => [cookies(1), bubbles(v, 3, true), cookies(0.6), thrower('knight', 2.4), cookies(1.2, 2)],
  ],
  /** `3:6` · La copa de los árboles: se cruza un vacío larguísimo por arriba, de rama en rama y de burbuja en burbuja. */
  '3:6': [
    (v) => [cookies(1), bridge(2, px(v, 0.42), px(v, 0.34), 30, { move: 10 }), cookies(0.5), bubbles(v, 2, true), cookies(1.2, 1)],
    (v) => [cookies(1), stumpSpring(v, { holeWidth: px(v, 0.9), high: { at: 90 + px(v, 0.55), width: px(v, 0.7), height: 56 } }), cookies(1), bubbles(v, 2, true), star(), cookies(1)],
    (v) => [cookies(0.8), thrower('knight', 2.6), cookies(0.6), bridge(2, px(v, 0.42), px(v, 0.32), 30, { move: 10 }), cookies(1), bubbles(v, 2, true), cookies(1.2, 2)],
  ],
  /** `3:7` · Campamento: burbujas y setas sobre suelo firme, para jugar. */
  '3:7': [
    (v) => [cookies(1), bubbles(v, 3, false), cookies(1.2)],
    () => [cookies(2.4, 3)],
    (v) => [cookies(1), stumpSpring(v), star(), cookies(1)],
    (v) => [cookies(1), bridge(3, px(v, 0.45), px(v, 0.35), 30, { move: 10, ground: true }), cookies(1.2, 1)],
    () => [cookies(2.4, 1)],
  ],

  // ---------------------------------------------------------------- Zona 4 · Cañón (el Caballo: de noche, rocas)

  /** `4:1` · Rocas que se desmoronan: tienen grietas; al pisarlas tiemblan y caen. Si cae contigo, aún queda un salto en el aire. */
  '4:1': [
    (v) => [cookies(1.2), bridge(2, px(v, 0.9), px(v, 0.4), 28, { crumble: true, ground: true }), cookies(1.2, 1)],
    (v) => [cookies(1), bridge(2, px(v, 0.55), px(v, 0.32), 28, { crumble: true }), star(), cookies(1)],
    (v) => [cookies(1), bridge(3, px(v, 0.7), px(v, 0.3), 30, { crumble: true }), cookies(0.6), hole(0.5 * reach(v)), cookies(1.2, 2)],
  ],
  /** `4:2` · El rayo del alfil: baja en diagonal desde lo alto y luego rueda. */
  '4:2': [
    () => [cookies(1), thrower('bishop', 2.8), cookies(1.4, 1)],
    (v) => [cookies(1), thrower('bishop', 2.6), cookies(0.4), bridge(1, px(v, 0.55), 0, 28, { crumble: true }), star(), cookies(1)],
    (v) => [cookies(0.8), thrower('bishop', 2.4), cookies(0.4), thrower('rook', 2.4), cookies(0.3), pits([0.45, 0.5].map((f) => f * reach(v)), [px(v, 0.45)]), cookies(1.2, 2)],
  ],
  /** `4:3` · La bajada: el suelo va cuesta abajo (flechas en el suelo) y todo pasa más deprisa mientras dura. */
  '4:3': [
    (v) => [cookies(1), slope(px(v, 3)), cookies(3, 1), cookies(1)],
    (v) => [cookies(1), slope(px(v, 3.2)), cookies(0.8), pits([0.4, 0.4].map((f) => f * reach(v)), [px(v, 0.6)]), cookies(1), star(), cookies(1)],
    (v) => [cookies(1), slope(px(v, 3.6)), cookies(0.6), hole(0.45 * reach(v)), cookies(0.6), bridge(2, px(v, 0.6), px(v, 0.32), 28, { crumble: true }), cookies(1.4, 2)],
  ],
  /** `4:5` · El puente que se derrumba: rocas que se caen y ramas que se mecen, encadenadas sobre el barranco. */
  '4:5': [
    (v) => [cookies(1), bridge(3, px(v, 0.5), px(v, 0.32), 28, { crumble: true, heights: [26, 34, 28] }), cookies(1.4, 1)],
    (v) => [cookies(1), bridge(2, px(v, 0.5), px(v, 0.32), 28, { crumble: true }), cookies(0.4), bridge(2, px(v, 0.42), px(v, 0.34), 30, { move: 10 }), star(), cookies(1)],
    (v) => [cookies(0.8), thrower('bishop', 2.2), cookies(0.3), bridge(4, px(v, 0.5), px(v, 0.32), 28, { crumble: true, heights: [26, 36, 26, 34] }), cookies(1.2, 2)],
  ],
  /** `4:6` · La cueva oscura: solo se ve lo que alumbra el personaje; las galletas brillan y marcan los huecos. */
  '4:6': [
    (v) => [cookies(1), shade('dark'), cookies(1.6, 1), hole(0.42 * reach(v)), cookies(1.2), hole(0.45 * reach(v)), cookies(1.2), shade('clear'), cookies(1)],
    (v) => [cookies(1), shade('dark'), cookies(1), pits([0.42, 0.45].map((f) => f * reach(v)), [px(v, 0.55)]), cookies(0.8), bridge(1, px(v, 0.55), 0, 28, { crumble: true }), cookies(0.8), shade('clear'), star(), cookies(1)],
    (v) => [cookies(1), shade('dark'), cookies(0.8), thrower('bishop', 2.4), cookies(0.4), pits([0.45, 0.45, 0.5].map((f) => f * reach(v)), [px(v, 0.5)]), cookies(1), shade('clear'), cookies(1.2, 2)],
  ],
  /** `4:7` · Campamento: bajadas con galletas y nada que haga daño. */
  '4:7': [
    (v) => [cookies(1), slope(px(v, 3)), cookies(3, 1)],
    () => [cookies(2.4, 3)],
    (v) => [cookies(1), bridge(2, px(v, 0.9), px(v, 0.4), 28, { crumble: true, ground: true }), star(), cookies(1)],
    (v) => [cookies(1), slope(px(v, 2.4)), cookies(2.4, 2)],
    () => [cookies(2.4, 1)],
  ],

  // ---------------------------------------------------------------- Zona 5 · Sabana (el Elefante: grande y con espacio)

  /** `5:1` · La joya de la dama: sale rápida y a ras: la más exigente de saltar a tiempo. */
  '5:1': [
    () => [cookies(1.2), thrower('queen', 2.8), cookies(1.4, 1)],
    (v) => [cookies(1), thrower('queen', 2.6), cookies(0.4), hole(0.5 * reach(v)), star(), cookies(1)],
    (v) => [cookies(0.8), thrower('queen', 2.4), cookies(0.3), thrower('bishop', 2.4), cookies(0.4), doubleGap(v), cookies(1.2, 2)],
  ],
  /** `5:2` · La estampida: en cada puerta, la estrella llega pronto y detrás hay mucho que arrollar (todo da galletas). */
  '5:2': [
    (v) => [cookies(0.8), star(1.2), thrower('rook', 1.6), thrower('queen', 1.6), pits([0.45, 0.5].map((f) => f * reach(v)), [px(v, 0.4)]), cookies(2.4, 1)],
    (v) => [cookies(0.8), star(1.2), barrage('rook', 2, 1.1, 4.4), pits([0.45, 0.45, 0.45].map((f) => f * reach(v)), [px(v, 0.5)]), cookies(2.4, 1)],
    (v) => [cookies(0.8), star(1.2), thrower('knight', 1.4), bridge(3, px(v, 0.5), px(v, 0.32), 28, { crumble: true }), thrower('queen', 1.4), cookies(2.6, 2)],
  ],
  /** `5:4` · El gran vuelo: la seta lanza, las burbujas encadenan y se cruza el barranco más largo sin tocar el suelo. */
  '5:4': [
    (v) => [cookies(1.2), springChain(v, 1, false), cookies(0.2), bubbles(v, 2, false), cookies(1.4, 1)],
    (v) => [cookies(1), stumpSpring(v, { holeWidth: px(v, 0.9), high: { at: 90 + px(v, 0.55), width: px(v, 0.6), height: 56 } }), cookies(1), bubbles(v, 3, true), star(), cookies(1)],
    (v) => [cookies(1), bubbles(v, 3, true), cookies(1), bridge(2, px(v, 0.55), px(v, 0.32), 28, { crumble: true }), cookies(0.8), thrower('queen', 2.4), cookies(1.2, 2)],
  ],
  /** `5:5` · El galope: bajada, doble salto y la dama, todo a la carrera. */
  '5:5': [
    (v) => [cookies(1), slope(px(v, 3.4)), cookies(0.8), doubleGap(v, true), cookies(1.4, 1)],
    (v) => [cookies(1), slope(px(v, 3.4)), cookies(0.6), hole(0.48 * reach(v)), cookies(0.6), thrower('queen', 2.2), star(), cookies(1)],
    (v) => [cookies(0.8), slope(px(v, 4)), cookies(1), doubleGap(v), cookies(1), thrower('bishop', 2.4), cookies(1.2, 2)],
  ],
  /** `5:6` · Campamento: vuelos de seta y burbuja sobre suelo firme. */
  '5:6': [
    (v) => [cookies(1), springChain(v, 2, false), cookies(1.2)],
    () => [cookies(2.4, 3)],
    (v) => [cookies(1), bubbles(v, 3, false), star(), cookies(1)],
    (v) => [cookies(1), slope(px(v, 2.4)), cookies(2.4, 2)],
    () => [cookies(2.4, 1)],
  ],

  // ---------------------------------------------------------------- Zona 6 · Pantano (la Tortuga: pausado, con más que mirar)

  /** `6:1` · Troncos que se hunden: al pisarlos bajan poco a poco; hay que saltar antes de que toquen el agua. */
  '6:1': [
    (v) => [cookies(1.2), bridge(2, px(v, 0.9), px(v, 0.4), 30, { sink: 26, ground: true }), cookies(1.2, 1)],
    (v) => [cookies(1), bridge(3, px(v, 0.6), px(v, 0.32), 30, { sink: 30 }), star(), cookies(1)],
    (v) => [cookies(1), bridge(3, px(v, 0.6), px(v, 0.3), 30, { sink: 30 }), cookies(1), bubbles(v, 2, true), cookies(1.2, 2)],
  ],
  /** `6:2` · La niebla: lo de delante se borra; las galletas (y lo que tiran las piezas) se ven siempre y marcan el camino. */
  '6:2': [
    (v) => [cookies(1), shade('fog'), cookies(1.4, 1), hole(0.45 * reach(v)), cookies(1.2), hole(0.45 * reach(v)), cookies(1), shade('clear'), cookies(1)],
    (v) => [cookies(1), shade('fog'), cookies(0.8), bridge(2, px(v, 0.6), px(v, 0.32), 30, { sink: 30 }), cookies(0.6), hole(0.5 * reach(v)), cookies(0.8), shade('clear'), star(), cookies(1)],
    (v) => [cookies(1), shade('fog'), cookies(0.6), thrower('rook', 2.4), cookies(0.3), pits([0.45, 0.5, 0.45].map((f) => f * reach(v)), [px(v, 0.5)]), cookies(1), shade('clear'), cookies(1.2, 2)],
  ],
  /** `6:4` · Lluvia de rayos: un alfil se planta y lanza rayos seguidos mientras se cruzan troncos. */
  '6:4': [
    () => [cookies(1), barrage('bishop', 3, 1.1, 4.6), cookies(1.4, 1)],
    (v) => [cookies(1), barrage('bishop', 3, 1.2, 1.4), bridge(3, px(v, 0.6), px(v, 0.32), 30, { sink: 30 }), star(), cookies(1)],
    (v) => [cookies(0.8), barrage('bishop', 3, 1.4, 4.4), pits([0.4, 0.4].map((f) => f * reach(v)), [px(v, 0.7)]), cookies(0.8), secret(), cookies(1.2, 2)],
  ],
  /** `6:5` · El pantano entero: niebla, troncos que se hunden, burbujas y la dama. */
  '6:5': [
    (v) => [cookies(1), shade('fog'), cookies(0.6), bridge(2, px(v, 0.6), px(v, 0.32), 30, { sink: 26 }), cookies(1), bubbles(v, 1, true), cookies(0.8), shade('clear'), cookies(1.2, 1)],
    (v) => [cookies(1), bubbles(v, 2, true), cookies(1), thrower('queen', 2.6), cookies(0.6), bridge(2, px(v, 0.6), px(v, 0.32), 30, { sink: 30 }), star(), cookies(1)],
    (v) => [cookies(1), shade('fog'), cookies(0.6), barrage('bishop', 2, 1.1, 1.2), bridge(3, px(v, 0.6), px(v, 0.3), 30, { sink: 32 }), cookies(1), shade('clear'), cookies(1.2, 2)],
  ],
  /** `6:6` · Campamento: troncos y burbujas sobre suelo firme. */
  '6:6': [
    (v) => [cookies(1), bridge(2, px(v, 0.9), px(v, 0.4), 30, { sink: 26, ground: true }), cookies(1.2)],
    () => [cookies(2.4, 3)],
    (v) => [cookies(1), bubbles(v, 3, false), star(), cookies(1)],
    () => [cookies(1), secret(), cookies(1.6, 2)],
    () => [cookies(2.4, 1)],
  ],

  // ---------------------------------------------------------------- Zona 7 · Guarida (el Rey de las Sombras: todo, más oscuro)

  /** `7:1` · Portal del Bosque: tocones, setas y huecos en ritmo, con la última puerta a oscuras. */
  '7:1': [
    (v) => [cookies(1), pits([0.45, 0.5, 0.55].map((f) => f * reach(v)), [px(v, 0.45)]), cookies(0.6), springChain(v, 1, true), cookies(1.2, 1)],
    (v) => [cookies(1), bridge(3, px(v, 0.42), px(v, 0.34), 30, { heights: [28, 36, 28] }), star(), cookies(1)],
    (v) => [cookies(1), shade('dark'), cookies(0.6), thrower('pawn', 2.2), cookies(0.3), pits([0.5, 0.55].map((f) => f * reach(v)), [px(v, 0.45)]), cookies(1), shade('clear'), cookies(1.2, 2)],
  ],
  /** `7:2` · Portal de la Pradera: setas en cadena, la torre cañonera y el doble salto. */
  '7:2': [
    (v) => [cookies(1), springChain(v, 3, true), cookies(0.6), thrower('rook', 2.2), cookies(1.2, 1)],
    (v) => [cookies(1.2), doubleGap(v), cookies(1), barrage('rook', 2, 1.2, 4.2), pits([0.42, 0.42].map((f) => f * reach(v)), [px(v, 0.65)]), star(), cookies(1)],
    (v) => [cookies(1), shade('dark'), cookies(0.6), pits([0.42, 0.45].map((f) => f * reach(v)), [px(v, 0.7)]), cookies(1.2), doubleGap(v), cookies(1), shade('clear'), cookies(1.2, 2)],
  ],
  /** `7:3` · Sombras: a oscuras, una ráfaga y rocas que se desmoronan. */
  '7:3': [
    (v) => [cookies(1), shade('dark'), cookies(1), barrage('pawn', 3, 1, 1.4), pits([0.45, 0.45].map((f) => f * reach(v)), [px(v, 0.55)]), cookies(1.2), shade('clear'), cookies(1.2, 1)],
    (v) => [cookies(1), shade('dark'), cookies(0.8), bridge(3, px(v, 0.55), px(v, 0.32), 28, { crumble: true }), cookies(1), shade('clear'), star(), cookies(1)],
    (v) => [cookies(1), shade('dark'), cookies(0.6), barrage('king', 3, 1.1, 1.2), bridge(3, px(v, 0.55), px(v, 0.32), 28, { crumble: true }), cookies(0.6), hole(0.5 * reach(v)), cookies(1), shade('clear'), cookies(1.2, 2)],
  ],
  /** `7:4` · Portal de la Selva: ramas que se mecen, herraduras y burbujas. */
  '7:4': [
    (v) => [cookies(1), bridge(3, px(v, 0.4), px(v, 0.34), 32, { move: 12, period: 1.6 }), cookies(0.6), thrower('knight', 2.2), cookies(1.2, 1)],
    (v) => [cookies(1), stumpSpring(v, { holeWidth: px(v, 0.9), high: { at: 90 + px(v, 0.55), width: px(v, 0.6), height: 56 } }), cookies(0.3), bubbles(v, 3, true), star(), cookies(1)],
    (v) => [cookies(1), shade('dark'), cookies(0.8), bubbles(v, 2, true), cookies(1), bridge(2, px(v, 0.42), px(v, 0.32), 30, { move: 10 }), cookies(1), shade('clear'), cookies(1.2, 2)],
  ],
  /** `7:5` · Portal del Cañón: rocas, rayos y bajadas. */
  '7:5': [
    (v) => [cookies(1), slope(px(v, 3.2)), cookies(0.6), bridge(2, px(v, 0.6), px(v, 0.32), 28, { crumble: true }), cookies(1.4, 1)],
    (v) => [cookies(1), thrower('bishop', 2.2), cookies(0.3), bridge(4, px(v, 0.5), px(v, 0.32), 28, { crumble: true, heights: [26, 36, 26, 34] }), star(), cookies(1)],
    (v) => [cookies(1), shade('dark'), slope(px(v, 3.4)), cookies(0.6), pits([0.45, 0.5].map((f) => f * reach(v)), [px(v, 0.6)]), cookies(0.6), thrower('bishop', 2.2), cookies(0.8), shade('clear'), cookies(1.2, 2)],
  ],
  /** `7:6` · La escalera del castillo: tocones cada vez más altos, la seta del tocón y burbujas, hasta el cielo. */
  '7:6': [
    (v) => [cookies(1), bridge(3, px(v, 0.5), px(v, 0.3), 24, { heights: [20, 36, 52], ground: true }), cookies(1.4, 1)],
    (v) => [cookies(1), bridge(3, px(v, 0.45), px(v, 0.32), 24, { heights: [22, 38, 50] }), cookies(0.4), stumpSpring(v), cookies(0.2), star(), cookies(1)],
    (v) => [cookies(1), stumpSpring(v, { holeWidth: px(v, 0.9), high: { at: 90 + px(v, 0.55), width: px(v, 0.6), height: 56 } }), cookies(0.3), bubbles(v, 2, true), cookies(1), thrower('queen', 2.6), cookies(1.4, 2)],
  ],
  /** `7:7` · Portal de la Sabana: la estampida y el gran vuelo. */
  '7:7': [
    (v) => [cookies(0.8), star(1.2), thrower('queen', 1.4), barrage('rook', 2, 0.7, 1), pits([0.5, 0.5].map((f) => f * reach(v)), [px(v, 0.4)]), cookies(2.4, 1)],
    (v) => [cookies(1), bubbles(v, 3, true), cookies(1), doubleGap(v), star(), cookies(1)],
    (v) => [cookies(1), shade('dark'), slope(px(v, 3.4)), cookies(0.6), doubleGap(v), cookies(0.6), thrower('queen', 2.2), cookies(1), shade('clear'), cookies(1.2, 2)],
  ],
  /** `7:8` · Portal del Pantano: troncos, niebla y rayos. */
  '7:8': [
    (v) => [cookies(1), shade('fog'), cookies(0.6), bridge(3, px(v, 0.6), px(v, 0.3), 30, { sink: 36 }), cookies(1), shade('clear'), cookies(1.2, 1)],
    (v) => [cookies(1), barrage('bishop', 3, 1.2, 3.6), bridge(3, px(v, 0.6), px(v, 0.3), 30, { sink: 30 }), cookies(1), bubbles(v, 2, true), star(), cookies(1)],
    (v) => [cookies(1), shade('dark'), cookies(0.6), bridge(2, px(v, 0.6), px(v, 0.3), 30, { sink: 30 }), cookies(1), barrage('queen', 2, 1.3, 5), pits([0.42, 0.42].map((f) => f * reach(v)), [px(v, 0.7)]), cookies(1), shade('clear'), cookies(1.2, 2)],
  ],
  /** `7:9` · El Rey de las Sombras: cinco puertas, cada una lo mejor de un trozo del viaje, y la última a oscuras con todo. */
  '7:9': [
    (v) => [cookies(1), pits([0.45, 0.55, 0.45].map((f) => f * reach(v)), [px(v, 0.4), px(v, 0.6)]), cookies(0.6), springChain(v, 3, true), cookies(1.2, 1)],
    (v) => [cookies(1), bridge(3, px(v, 0.42), px(v, 0.32), 30, { move: 10 }), cookies(1), bubbles(v, 2, true), cookies(1.2, 1)],
    (v) => [cookies(1), slope(px(v, 3.2)), cookies(0.6), bridge(3, px(v, 0.55), px(v, 0.32), 28, { crumble: true }), star(), cookies(1)],
    (v) => [cookies(1), shade('fog'), cookies(0.6), barrage('bishop', 3, 1, 1.2), bridge(3, px(v, 0.6), px(v, 0.3), 30, { sink: 36 }), cookies(1), shade('clear'), cookies(1.2, 1)],
    (v) => [cookies(1), shade('dark'), cookies(0.6), thrower('queen', 2.6), cookies(0.6), doubleGap(v), cookies(1), bubbles(v, 2, true), cookies(1), pits([0.45, 0.45].map((f) => f * reach(v)), [px(v, 0.6)]), cookies(1), shade('clear'), cookies(1.4, 2)],
  ],
};
