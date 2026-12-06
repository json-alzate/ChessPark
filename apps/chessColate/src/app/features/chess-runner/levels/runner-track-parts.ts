import { bossRound, RUNNER_PHYSICS, SPRING, SPRING_PEAK, springVelocity } from '../config/runner.config';
import { RunnerPieceKind, RunnerShade, RunnerSpan, SetCookie, SetDrop, SetHole, SetPatch, SetPlatform, SetSpring, ShotStyleId } from '../models/runner.model';

/**
 * Las piezas con las que se arman los tramos de las zonas 2 a 7 (`runner-level-world.ts`): vacíos en ritmo, setas en cadena, el doble
 * salto, ramas, burbujas, lo que rueda y lo que cae… Cada una empieza y acaba en suelo firme.
 *
 * Las medidas no son píxeles fijos: cada pieza se construye con la velocidad del suelo en esa puerta (`v`, px/s), porque de zona en zona el
 * suelo corre más (de ~130 a ~180 px/s) y un vacío de 48 px que en la Pradera pide atención en el Pantano se pasaría sin mirar. Las
 * distancias se piensan en **tiempo** (`v * segundos`) o en fracciones del alcance de un salto (`reach`).
 *
 * Nada pide un control nuevo: el suelo pasa solo y el único gesto es saltar (dos toques, el doble salto).
 */

export const G = RUNNER_PHYSICS.gravity;
export const JUMP_VY = RUNNER_PHYSICS.jumpVelocity;
/** Segundos en el aire de un salto normal (~0,78) y de la seta del suelo (~0,96). */
export const JUMP_AIR = (2 * JUMP_VY) / G;
const SPRING_AIR = (2 * SPRING.velocity) / G;
/** Lo que recorre un salto normal a esa velocidad. */
export const reach = (v: number): number => JUMP_AIR * v;
export const px = (v: number, seconds: number): number => Math.round(v * seconds);

// ------------------------------------------------------------------ piezas sueltas

export const cookies = (seconds: number, shape = 0, star = false): RunnerSpan => ({ kind: 'cookies', seconds, shape, ...(star ? { star } : {}) });
/** La cinta con la estrella: un respiro con ella en alto. */
export const star = (seconds = 2): RunnerSpan => cookies(seconds, 1, true);
export const hole = (width: number): RunnerSpan => ({ kind: 'hole', width: Math.round(width) });
export const thrower = (piece: RunnerPieceKind, seconds = 2.8): RunnerSpan => ({ kind: 'thrower', seconds, piece });
/** Una pieza que se queda y tira `limit` veces seguidas, cada `every` s: una ráfaga. El tramo sigue saliendo detrás de ella al cabo de `seconds`. */
export const barrage = (piece: RunnerPieceKind, limit: number, every: number, seconds: number): RunnerSpan => ({ kind: 'thrower', seconds, piece, stay: true, every, limit });
export const slope = (width: number): RunnerSpan => ({ kind: 'slope', width: Math.round(width) });
export const shade = (to: RunnerShade): RunnerSpan => ({ kind: 'shade', shade: to });
export const set = (
  width: number,
  parts: { holes?: SetHole[]; platforms?: SetPlatform[]; springs?: (number | SetSpring)[]; cookies?: SetCookie[]; drops?: SetDrop[]; patches?: SetPatch[] }
): RunnerSpan => ({
  kind: 'set',
  width: Math.round(width),
  ...parts,
});

/**
 * Galletas a lo largo de una trayectoria que sale de `at` a la altura `base` con velocidad de subida `vy`, una cada `every` px: dibujan el
 * camino, como las monedas de Mario. Van a la altura del cuerpo: quien sigue el camino, las coge.
 */
export function trail(v: number, at: number, vy: number, length: number, every = 16, from = 0, base = 0): SetCookie[] {
  const out: SetCookie[] = [];
  for (let dx = from; dx <= length; dx += every) {
    const t = dx / v;
    const y = base + vy * t - (G / 2) * t * t;
    if (y >= -2) out.push({ at: Math.round(at + dx), y: Math.round(Math.max(y, 0) + 6) });
  }
  return out;
}

/** Un secreto: un arco tan alto que solo llega el doble salto (el premio de quien repite y explora). */
export const secret = (): RunnerSpan => set(90, { cookies: [0, 14, 28, 42, 56].map((at, i) => ({ at: at + 10, y: [88, 96, 100, 96, 88][i] })) });

/** Huecos en ritmo: vacíos de `widths` px con el suelo entre ellos de `grounds` px (uno por hueco, el último se repite). */
export function pits(widths: readonly number[], grounds: readonly number[]): RunnerSpan {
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
export function springChain(v: number, count: number, islands: boolean): RunnerSpan {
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
export function doubleGap(v: number, safety = false): RunnerSpan {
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
export function bridge(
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
export function stumpSpring(v: number, after: { holeWidth?: number; high?: { at: number; width: number; height: number } } = {}): RunnerSpan {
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
export function bubbles(v: number, count: number, canyon: boolean, height = 30): RunnerSpan {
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

// ------------------------------------------------------------------ lo que rueda, cae o baja a cortar el paso

/** El Rey de las Sombras baja a cortar el paso: dos andanadas de su ataque (`BOSS_ATTACKS.rey`, la ronda `round`) y se va. */
export const king = (round: number): RunnerSpan => {
  // Con el compás de su ronda (`BOSS_ATTACKS.rey`) y lo que tarda en llegar todo lo que tira: lo de detrás sale cuando ya ha pasado
  const attack = bossRound('rey', round);
  const every = attack?.every ?? 2.4;
  const longest = Math.max(0, ...(attack?.volleys.flat().map((shot) => shot.after ?? 0) ?? []));
  return { kind: 'thrower', seconds: Math.round((2 * every + 3.4 + longest) * 10) / 10, piece: 'pawn', boss: 'rey', stay: true, every, limit: 2, round };
};

/** Algo que llega rodando por el suelo (un tronco, una roca, un barril); el tramo dura `seconds`. */
export const roll = (style: ShotStyleId, seconds = 1.6): RunnerSpan => ({ kind: 'roll', style, seconds });

/**
 * Cosas que cuelgan y caen al acercarse el personaje (piñas, cocos, estalactitas), cada `every` segundos de carrera, sobre suelo firme:
 * caen delante, se ve su sombra antes, y se saltan ya en el suelo.
 */
export function drops(v: number, style: ShotStyleId, count: number, every = 1.2): RunnerSpan {
  const list: SetDrop[] = Array.from({ length: count }, (_, i) => ({ at: Math.round(40 + i * px(v, every)), style }));
  return set(40 + (count - 1) * px(v, every) + 60, { drops: list });
}

