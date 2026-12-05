/**
 * La simulación del Chess Runner: física del salto (y del doble salto), obstáculos, galletas y choques.
 * Pura y sin canvas ni reloj: `stepRun` avanza un instante y devuelve el estado nuevo y lo que ocurrió; así
 * se prueba con carreras guionizadas sin dibujar nada.
 *
 * Coordenadas en píxeles lógicos. En horizontal, de izquierda a derecha; en vertical, `y` es la altura
 * sobre el suelo (crece hacia arriba). Los obstáculos se mueven hacia la izquierda: es el suelo el que
 * pasa, el perrito corre en el sitio.
 */

import { BASE_MODIFIERS, RunnerModifiers } from '../config/runner-powers';
import {
  COOKIE_SIZE,
  CRUMBLE,
  difficultyForLevel,
  DOG_BOX,
  DOOR_GAP,
  DOOR_STOP,
  FIRST_GAP,
  HOLE_EDGE,
  HOLE_WIDTH,
  LUNGE_HOP,
  LUNGE_START,
  LUNGE_TIME,
  OBSTACLE_SHAPES,
  PERFECT_COOKIES,
  PERFECT_RATIO,
  PIECE_BEHAVIOR,
  PLATFORM_EDGE,
  PX_PER_METER,
  RunnerDifficulty,
  RUNNER_PHYSICS as P,
  SHOTS,
  shotSize,
  SLOPE_SPEEDUP,
  smashCookies,
  SPRING,
  springVelocity,
  STAR_SECONDS,
  STAR_SLOWDOWN,
  STAR_SPEEDUP,
  THROWER,
  WALL_COUNT,
  WALL_MIN_SPACING,
} from '../config/runner.config';
import {
  RunnerBox,
  RunnerCookie,
  RunnerDog,
  RunnerHole,
  RunnerEvents,
  RunnerGoal,
  RunnerObstacle,
  RunnerPiece,
  RunnerPieceKind,
  RunnerPlatform,
  RunnerShot,
  RunnerSpan,
  RunnerSpring,
  RunnerState,
  RunnerStats,
} from '../models/runner.model';
import { DOOR_WIDTH } from '../rendering/door';
import { cookiesFor, holeCookies, ribbon } from './runner-cookies.util';

/** Cuánto más allá del borde derecho sale un obstáculo nuevo. */
const SPAWN_MARGIN = 10;
/** Ya fuera de pantalla por la izquierda: se descarta. */
const DESPAWN_X = -90;
/** Lo rápido que alcanza el suelo su velocidad nueva al superar una pieza (1/s): sube suave, sin tirón. */
const SPEED_EASING = 2.5;
/** Un segundo toque dado mientras sube espera a la cima: a esta velocidad vertical o menos se ejecuta. */
const DOUBLE_AT_VY = 30;
/** Holgura, en píxeles, con que se separa una falange para que un salto sencillo no la salve. */
const WALL_MARGIN = 6;
/** Tras una falange el doble salto aterriza más lejos: se deja este tiempo extra (s) antes de la siguiente pieza. */
const WALL_RECOVERY = 0.35;
/** Lo que dura la invulnerabilidad cuando el escudo aguanta un choque. */
const SHIELD_GRACE = 0.6;
/** Lo que se perdona a cada lado de una burbuja al caerle encima (px): se apunta en el aire y tiene que ser amable. */
const BUBBLE_REACH = 16;
/** Cómo vuela lo que tira el jefe, tiro a tiro: a ras de suelo (la bala de la torre), en arco (lo de la dama) y botando alto (la herradura). */
const BOSS_SHOT_KINDS: readonly RunnerPieceKind[] = ['rook', 'queen', 'knight'];

/** Dónde toca el frente del perrito: una pieza llega a él cuando su borde izquierdo pasa por aquí. */
export const CONTACT_X = P.dogX + DOG_BOX.dx + DOG_BOX.width;

/** La altura que tiene que alcanzar el perrito al cruzar una pieza para que el salto sea perfecto. */
export function perfectHeight(obstacle: Pick<RunnerObstacle, 'count'>, mods: Pick<RunnerModifiers, 'doubleJumpVelocity'>): number {
  const single = P.jumpVelocity ** 2 / (2 * P.gravity);
  // Las falanges piden el doble salto: lo más alto es la cima del segundo
  const peak = obstacle.count > 1 ? single + mods.doubleJumpVelocity ** 2 / (2 * P.gravity) : single;
  return peak * PERFECT_RATIO;
}

/** Hueco, en segundos de carrera, que sigue a una pieza: el ritmo de cada una dentro del nivel. */
export function gapTimeAfter(difficulty: RunnerDifficulty, beat: number | undefined): number {
  const t = Math.min(Math.max(beat ?? 0.5, 0), 1);
  return difficulty.minGapTime + (difficulty.maxGapTime - difficulty.minGapTime) * t;
}

/** Velocidad a la que debe ir el suelo con tantas piezas superadas: sube de `startSpeed` a `endSpeed`. */
function targetSpeed(difficulty: RunnerDifficulty, cleared: number, total: number): number {
  const progress = total > 0 ? Math.min(cleared / total, 1) : 1;
  return difficulty.startSpeed + (difficulty.endSpeed - difficulty.startSpeed) * progress;
}

/** Lo que multiplica la estrella la velocidad del suelo: entera mientras dura y bajando a 1 en sus últimos `STAR_SLOWDOWN` s. */
export function starBoost(starTime: number): number {
  if (starTime <= 0) {
    return 1;
  }
  return 1 + (STAR_SPEEDUP - 1) * Math.min(1, starTime / STAR_SLOWDOWN);
}

/** Cuánto tiempo (s) pasa un salto sencillo por encima de algo de esa altura. */
export function airTimeAbove(height: number): number {
  const rest = P.jumpVelocity ** 2 - 2 * P.gravity * height;
  return rest <= 0 ? 0 : (2 * Math.sqrt(rest)) / P.gravity;
}

/**
 * Separación entre las piezas de una falange a esa velocidad: la justa para que un salto sencillo no pueda
 * pasar por encima de todas (hay que hacer el doble salto) y, a la vez, uno doble sí.
 */
export function wallSpacing(kind: RunnerPieceKind, speed: number): number {
  const shape = OBSTACLE_SHAPES[kind];
  const top = PIECE_BEHAVIOR[kind].lift + shape.height;
  const reach = speed * airTimeAbove(top);
  const spacing = Math.ceil((reach + WALL_MARGIN - shape.width - DOG_BOX.width) / (WALL_COUNT - 1)) + 2;
  return Math.max(WALL_MIN_SPACING, spacing);
}

export function createRun(
  sequence: RunnerPiece[],
  width: number,
  difficulty: RunnerDifficulty = difficultyForLevel(1),
  mods: RunnerModifiers = BASE_MODIFIERS,
  goal: RunnerGoal = 'exit'
): RunnerState {
  return {
    phase: 'running',
    time: 0,
    distance: 0,
    difficulty,
    mods,
    shields: mods.shields,
    speed: difficulty.startSpeed,
    width,
    dog: {
      x: P.dogX,
      y: 0,
      vy: 0,
      stumble: 0,
      jumps: 0,
      doubleQueued: false,
    },
    obstacles: [],
    holes: [],
    platforms: [],
    springs: [],
    throwers: [],
    shots: [],
    goal,
    door: null,
    pickups: [],
    queue: [...sequence],
    untilSpawn: FIRST_GAP,
    nextId: 1,
    jumpBuffer: 0,
    // Los tramos (vacíos, cintas de galletas) no son piezas: no cuentan para el avance ni para la velocidad
    total: sequence.filter((piece) => !piece.span).length,
    cleared: 0,
    stumbles: 0,
    combo: 0,
    bestCombo: 0,
    cookies: 0,
    starTime: 0,
    starSpawned: false,
    starsTaken: 0,
    perfects: 0,
    smashed: 0,
  };
}

export function noEvents(): RunnerEvents {
  return {
    jumped: false,
    doubleJumped: false,
    landed: false,
    cookies: 0,
    cleared: [],
    stumbled: null,
    shielded: null,
    fell: null,
    struck: null,
    knocked: null,
    sprung: null,
    perfect: [],
    starTaken: false,
    smashed: [],
    starEnded: false,
    finishing: false,
    done: false,
  };
}

const onGround = (dog: RunnerDog) => dog.y <= (dog.floor ?? 0) && dog.vy <= 0;

/** ¿Tiene el perrito esta plataforma bajo los pies? */
function isOver(dog: RunnerDog, platform: RunnerPlatform): boolean {
  return dog.x > platform.x - PLATFORM_EDGE && dog.x < platform.x + platform.width + PLATFORM_EDGE;
}

/** ¿Está el centro del perrito sobre esta seta (con `margin` px de más a cada lado)? */
function overSpring(dog: RunnerDog, spring: RunnerSpring, margin: number): boolean {
  return dog.x > spring.x - margin && dog.x < spring.x + SPRING.width + margin;
}

/** Una plataforma recién salida, con lo suyo si se mece o se desmorona. */
function newPlatform(
  id: number,
  x: number,
  def: Pick<Extract<RunnerSpan, { kind: 'platform' }>, 'width' | 'height'> & { move?: number; period?: number; phase?: number; crumble?: boolean; sink?: number },
  time: number
): RunnerPlatform {
  const platform: RunnerPlatform = { id, x, width: def.width, height: def.height };
  if (def.move) {
    Object.assign(platform, { base: def.height, move: def.move, period: def.period ?? 2, phase: def.phase ?? 0, born: time });
  }
  if (def.crumble || def.sink) {
    Object.assign(platform, { ...(def.crumble ? { crumble: true } : { sink: def.sink }), steppedAt: null, droppedAt: null });
  }
  return movePlatform(platform, time, false);
}

/**
 * Lo que hace una plataforma con el tiempo: la que se mece sube y baja (empieza en su altura media) y la que se desmorona, una vez pisada
 * (`stepped`: el perrito está encima), aguanta `CRUMBLE.delay` y cede.
 */
function movePlatform(platform: RunnerPlatform, time: number, stepped: boolean): RunnerPlatform {
  let p = platform;
  if (p.move && p.base !== undefined) {
    const turns = (time - (p.born ?? 0)) / (p.period ?? 2) + (p.phase ?? 0);
    p = { ...p, height: Math.round((p.base + p.move * Math.sin(2 * Math.PI * turns)) * 10) / 10 };
  }
  const sink = p.sink;
  if (sink) {
    if (stepped && p.steppedAt == null) {
      p = { ...p, steppedAt: time, top: p.height };
    }
    if (p.steppedAt != null && p.droppedAt == null) {
      const height = Math.max(0, (p.top ?? p.height) - sink * (time - p.steppedAt));
      p = height <= 2 ? { ...p, height, droppedAt: time } : { ...p, height };
    }
  }
  if (p.crumble) {
    if (stepped && p.steppedAt == null) {
      p = { ...p, steppedAt: time };
    }
    if (p.steppedAt != null && p.droppedAt == null && time - p.steppedAt >= CRUMBLE.delay) {
      p = { ...p, droppedAt: time };
    }
  }
  return p;
}

/** ¿Está el perrito sobre este vacío, en el suelo y con el centro dentro? Entonces cae. */
export function fallsInto(dog: Pick<RunnerDog, 'x' | 'y' | 'vy'>, hole: Pick<RunnerHole, 'x' | 'width' | 'fell'>): boolean {
  return !hole.fell && dog.y <= 0 && dog.vy <= 0 && dog.x > hole.x + HOLE_EDGE && dog.x < hole.x + hole.width - HOLE_EDGE;
}

/** Lo que del perrito puede chocar ahora mismo. */
export function dogBox(dog: RunnerDog): RunnerBox {
  const x0 = dog.x + DOG_BOX.dx;
  return {
    x0,
    x1: x0 + DOG_BOX.width,
    y0: dog.y,
    y1: dog.y + DOG_BOX.height,
  };
}

export function obstacleBox(
  obstacle: Pick<RunnerObstacle, 'x' | 'y' | 'width' | 'height'>
): RunnerBox {
  return {
    x0: obstacle.x,
    x1: obstacle.x + obstacle.width,
    y0: obstacle.y,
    y1: obstacle.y + obstacle.height,
  };
}

export function cookieBox(cookie: Pick<RunnerCookie, 'x' | 'y'>): RunnerBox {
  return { x0: cookie.x, x1: cookie.x + COOKIE_SIZE, y0: cookie.y, y1: cookie.y + COOKIE_SIZE };
}

export function boxesOverlap(a: RunnerBox, b: RunnerBox): boolean {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

/**
 * Coloca una pieza según su `plan` (donde estaría si fuera quieta) y su forma de moverse: la torre se
 * acerca más rápido, el caballo y la dama avanzan de un salto en L poco antes de llegar y el alfil flota.
 * Todas coinciden con el plan justo cuando llegan al perrito, así que la hora de saltar no cambia.
 */
export function placeObstacle(obstacle: RunnerObstacle, speed: number): RunnerObstacle {
  const behavior = PIECE_BEHAVIOR[obstacle.kind];
  const ahead = obstacle.plan - CONTACT_X;
  let x = CONTACT_X + behavior.slide * ahead;
  let hop = 0;
  if (behavior.lunge > 0 && ahead > 0) {
    const toContact = ahead / Math.max(speed, 1);
    const progress = Math.min(Math.max((LUNGE_START - toContact) / LUNGE_TIME, 0), 1);
    x += behavior.lunge * (1 - progress);
    hop = progress > 0 && progress < 1 ? LUNGE_HOP * Math.sin(Math.PI * progress) : 0;
  }
  return { ...obstacle, x, y: behavior.lift + hop };
}

/**
 * Un toque del jugador: el perrito salta. En el aire, el segundo toque da el doble salto (si todavía sube,
 * espera a la cima, así que dos toques seguidos siempre salen bien). Un tercero, o uno dado cuando ya no
 * queda salto, se guarda si falta un instante para aterrizar y se hace al tocar el suelo.
 */
export function jump(state: RunnerState): {
  state: RunnerState;
  jumped: boolean;
  double: boolean;
} {
  if (state.phase !== 'running') {
    return { state, jumped: false, double: false };
  }
  const { dog } = state;
  if (onGround(dog)) {
    return {
      state: { ...state, dog: { ...dog, vy: P.jumpVelocity, jumps: 1, floor: 0, on: undefined }, jumpBuffer: 0 },
      jumped: true,
      double: false,
    };
  }
  if (dog.jumps === 1 && !dog.doubleQueued) {
    if (dog.vy <= DOUBLE_AT_VY) {
      return {
        state: { ...state, dog: { ...dog, vy: state.mods.doubleJumpVelocity, jumps: 2 } },
        jumped: true,
        double: true,
      };
    }
    return { state: { ...state, dog: { ...dog, doubleQueued: true } }, jumped: false, double: false };
  }
  return { state: { ...state, jumpBuffer: state.mods.inputBuffer }, jumped: false, double: false };
}

/** Avanza `dt` segundos. */
export function stepRun(
  previous: RunnerState,
  dt: number
): { state: RunnerState; events: RunnerEvents } {
  const events = noEvents();
  if (previous.phase === 'done') {
    return { state: previous, events };
  }

  let state: RunnerState = { ...previous, time: previous.time + dt };
  const dog: RunnerDog = { ...state.dog };

  dog.stumble = Math.max(0, dog.stumble - dt);

  // --- Vertical ---------------------------------------------------------------------------------
  /** La burbuja en la que rebotó en este paso: revienta. */
  let poppedBubble: number | null = null;
  if (!onGround(dog)) {
    const before = dog.y;
    dog.vy -= P.gravity * dt;
    dog.y += dog.vy * dt;
    if (dog.doubleQueued && dog.vy <= DOUBLE_AT_VY) {
      // El segundo toque se dio subiendo: en la cima, el segundo impulso
      dog.vy = state.mods.doubleJumpVelocity;
      dog.jumps = 2;
      dog.doubleQueued = false;
      events.jumped = true;
      events.doubleJumped = true;
    }
    // Cayendo sobre una burbuja, rebota en ella y la revienta
    const bubble = dog.vy <= 0 ? state.springs.find((sp) => sp.bubble && !sp.popped && before >= (sp.height ?? 0) && dog.y <= (sp.height ?? 0) && overSpring(dog, sp, BUBBLE_REACH)) : undefined;
    // Cayendo sobre una plataforma se aterriza encima; por debajo se la atraviesa (las que se mecen pueden haber subido un poco)
    const landedOn =
      dog.vy <= 0 && !bubble ? state.platforms.find((p) => !p.droppedAt && before >= p.height - 2 && dog.y <= p.height && isOver(dog, p)) : undefined;
    if (bubble) {
      dog.y = bubble.height ?? 0;
      dog.vy = springVelocity(bubble.height ?? 0);
      dog.jumps = 2;
      dog.doubleQueued = false;
      poppedBubble = bubble.id;
      events.sprung = bubble;
    } else if (landedOn) {
      dog.y = landedOn.height;
      dog.floor = landedOn.height;
      dog.on = landedOn.id;
      dog.vy = 0;
      dog.jumps = 0;
      dog.doubleQueued = false;
      events.landed = true;
    } else if (dog.y <= 0) {
      dog.y = 0;
      dog.vy = 0;
      dog.jumps = 0;
      dog.doubleQueued = false;
      dog.on = undefined;
      events.landed = true;
    }
  }

  // --- El suelo pasa (y cada vez más rápido) ------------------------------------------------------
  if (state.phase === 'running') {
    const downhill = (state.slopes ?? []).some((sl) => dog.x >= sl.x && dog.x <= sl.x + sl.width);
    const target = targetSpeed(state.difficulty, state.cleared, state.total) * starBoost(state.starTime) * (downhill ? SLOPE_SPEEDUP : 1);
    state.speed += (target - state.speed) * Math.min(1, SPEED_EASING * dt);
  }
  const scroll = state.speed * dt;
  let obstacles = state.obstacles.map((o) =>
    placeObstacle({ ...o, plan: o.plan - scroll }, state.speed)
  );
  let pickups = state.pickups.map((c) => ({ ...c, x: c.x - scroll }));
  let holes = state.holes.map((h) => ({ ...h, x: h.x - scroll }));
  let platforms = state.platforms
    .map((p) => movePlatform({ ...p, x: p.x - scroll }, state.time, dog.on === p.id && onGround(dog)))
    .filter((p) => p.x + p.width > DESPAWN_X);
  let slopes = (state.slopes ?? []).map((sl) => ({ ...sl, x: sl.x - scroll })).filter((sl) => sl.x + sl.width > DESPAWN_X);
  // La oscuridad o la niebla cambian cuando su marca llega al perrito
  let shade = state.shade ?? 'clear';
  let shadeSince = state.shadeSince ?? -10;
  let shadeMarks = (state.shadeMarks ?? []).map((m) => ({ ...m, x: m.x - scroll }));
  for (const mark of shadeMarks.filter((m) => m.x <= dog.x)) {
    if (mark.shade !== shade) {
      shade = mark.shade;
      shadeSince = state.time;
    }
  }
  shadeMarks = shadeMarks.filter((m) => m.x > dog.x);
  let springs = state.springs
    .map((sp) => ({ ...sp, x: sp.x - scroll, ...(sp.id === poppedBubble ? { popped: true, sprungAt: state.time } : {}) }))
    .filter((sp) => sp.x + SPRING.width > DESPAWN_X);
  if ((dog.floor ?? 0) > 0) {
    const under = platforms.find((p) => (dog.on === undefined ? p.height === dog.floor : p.id === dog.on) && !p.droppedAt && isOver(dog, p));
    if (!under) {
      // Se acabó la plataforma bajo los pies (o se desmoronó): cae, y aún le queda un salto en el aire para seguir
      dog.floor = 0;
      dog.on = undefined;
      dog.jumps = 1;
    } else if (onGround(dog)) {
      // La que se mece lo lleva consigo
      dog.y = under.height;
      dog.floor = under.height;
    }
  }
  let door = state.door ? { ...state.door, x: state.door.x - scroll } : null;
  /** Hasta dónde llega (borde derecho) lo último que ha salido en este paso: tras ello, y con la cola vacía, va la puerta. */
  let spawnedUntil: number | null = null;
  let queue = state.queue;
  let untilSpawn = state.untilSpawn - scroll;
  let nextId = state.nextId;
  let throwers = state.throwers;
  let shots = state.shots;

  // --- Salen los tramos del camino (vacíos y cintas de galletas) ----------------------------------
  const nextSpan = queue[0]?.span;
  if (state.phase === 'running' && nextSpan && untilSpawn <= 0) {
    const piece = queue[0];
    const span = nextSpan;
    const plan = state.width + SPAWN_MARGIN;
    queue = queue.slice(1);
    if (span.kind === 'hole') {
      holes.push({ id: nextId++, x: plan, width: span.width, fell: false });
      const arc = holeCookies(plan, span.width, nextId);
      nextId = arc.nextId;
      pickups = [...pickups, ...arc.cookies];
      // Tras el vacío, el hueco de siempre para aterrizar y prepararse
      untilSpawn = queue.length > 0 ? span.width + gapTimeAfter(state.difficulty, piece.beat) * state.speed : 0;
    } else if (span.kind === 'platform') {
      platforms.push(newPlatform(nextId++, plan, span, state.time));
      // Una fila de galletas sobre ella: premia subir, sin obligar
      for (let x = plan + 6; x < plan + span.width - COOKIE_SIZE; x += COOKIE_SIZE + 5) {
        pickups = [...pickups, { id: nextId++, x, y: span.height + 3 }];
      }
      untilSpawn = queue.length > 0 ? span.width + (span.gap ?? gapTimeAfter(state.difficulty, piece.beat) * state.speed) : 0;
    } else if (span.kind === 'spring') {
      springs = [...springs, { id: nextId++, x: plan, sprungAt: null }];
      untilSpawn = queue.length > 0 ? SPRING.width + gapTimeAfter(state.difficulty, piece.beat) * state.speed : 0;
    } else if (span.kind === 'set') {
      // Un tramo armado: todo a su distancia del borde del tramo
      for (const h of span.holes ?? []) {
        holes.push({ id: nextId++, x: plan + h.at, width: h.width, fell: false });
        // Sobre un vacío que se salta desde el suelo, su arco de galletas; bajo una plataforma, no (ya lleva las suyas encima)
        const covered = (span.platforms ?? []).some((p) => p.at < h.at + h.width && p.at + p.width > h.at);
        if (!covered && h.width <= HOLE_WIDTH.long) {
          const arc = holeCookies(plan + h.at, h.width, nextId);
          nextId = arc.nextId;
          pickups = [...pickups, ...arc.cookies];
        }
      }
      for (const p of span.platforms ?? []) {
        platforms.push(newPlatform(nextId++, plan + p.at, p, state.time));
        // Sobre las que se mecen, las galletas van a su altura más alta (se cogen al pasar arriba); sobre las que se caen, también
        for (let x = plan + p.at + 6; x < plan + p.at + p.width - COOKIE_SIZE; x += COOKIE_SIZE + 5) {
          pickups = [...pickups, { id: nextId++, x, y: p.height + (p.move ?? 0) + 3 }];
        }
      }
      for (const sp of span.springs ?? []) {
        springs = [
          ...springs,
          typeof sp === 'number'
            ? { id: nextId++, x: plan + sp, sprungAt: null }
            : { id: nextId++, x: plan + sp.at, sprungAt: null, height: sp.height, ...(sp.bubble ? { bubble: true } : {}) },
        ];
      }
      for (const c of span.cookies ?? []) {
        pickups = [...pickups, { id: nextId++, x: plan + c.at, y: c.y }];
      }
      untilSpawn = queue.length > 0 ? span.width + gapTimeAfter(state.difficulty, piece.beat) * state.speed : 0;
    } else if (span.kind === 'slope') {
      // No ocupa sitio: lo siguiente sale encima de ella
      slopes = [...slopes, { id: nextId++, x: plan, width: span.width }];
      untilSpawn = 0;
    } else if (span.kind === 'shade') {
      shadeMarks = [...shadeMarks, { x: plan, shade: span.shade }];
      untilSpawn = 0;
    } else if (span.kind === 'thrower') {
      throwers = [...throwers, { id: nextId++, piece: span.piece ?? 'pawn', boss: span.boss, stay: span.stay, every: span.every, limit: span.limit, throws: 0, x: plan, phase: 'enter', timer: 0 }];
      untilSpawn = queue.length > 0 ? span.seconds * state.speed : 0;
    } else {
      const length = span.seconds * state.speed;
      const made = ribbon(plan, length, nextId, span.shape ?? 0, span.star === true);
      nextId = made.nextId;
      pickups = [...pickups, ...made.cookies];
      state.starSpawned = state.starSpawned || span.star === true;
      untilSpawn = queue.length > 0 ? length : 0;
    }
    spawnedUntil =
      plan +
      (span.kind === 'hole' || span.kind === 'platform' || span.kind === 'set'
        ? span.width
        : span.kind === 'spring'
          ? SPRING.width
          : span.kind === 'slope' || span.kind === 'shade'
            ? 0
            : span.seconds * state.speed);
  }

  // --- Salen los obstáculos ---------------------------------------------------------------------
  if (state.phase === 'running' && queue.length > 0 && untilSpawn <= 0 && !queue[0].span) {
    const piece = queue[0];
    const shape = OBSTACLE_SHAPES[piece.kind];
    const count = (piece.wall ?? 1) > 1 ? WALL_COUNT : 1;
    // Con el suelo todavía acelerando, la falange se separa para la velocidad a la que llegará
    const spacing = count > 1 ? wallSpacing(piece.kind, state.speed * 1.04) : 0;
    const width = (count - 1) * spacing + shape.width;
    const born = placeObstacle(
      {
        id: nextId++,
        kind: piece.kind,
        color: piece.color,
        beat: piece.beat,
        plan: state.width + SPAWN_MARGIN,
        x: 0,
        y: 0,
        width,
        height: shape.height,
        count,
        spacing,
        cleared: false,
        hit: false,
      },
      state.speed
    );
    queue = queue.slice(1);
    const restPx = queue.length > 0 ? (piece.rest ?? 0) * state.speed : 0;
    const gapPx =
      queue.length > 0
        ? gapTimeAfter(state.difficulty, piece.beat) * state.speed +
          (count > 1 ? width + WALL_RECOVERY * state.speed : 0) +
          restPx
        : 0;
    untilSpawn = gapPx;
    spawnedUntil = born.plan + width;
    // La estrella sale en el primer respiro de la carrera
    const star = restPx > 0 && !state.starSpawned;
    const extra = cookiesFor(born, gapPx, nextId, restPx, gapPx / state.speed, star);
    nextId = extra.nextId;
    pickups = [...pickups, ...extra.cookies];
    state.starSpawned = state.starSpawned || star;
    obstacles.push(born);
  }

  // Con la cola vacía, la puerta de un nivel sale tras lo último que salió
  if (state.goal === 'door' && !door && queue.length === 0 && spawnedUntil !== null) {
    door = { x: spawnedUntil + DOOR_GAP, width: DOOR_WIDTH };
  }

  // --- Choques y superados ----------------------------------------------------------------------
  let stumbles = state.stumbles;
  let cleared = state.cleared;
  let combo = state.combo;
  let bestCombo = state.bestCombo;
  let shields = state.shields;
  let perfects = state.perfects;
  let smashed = state.smashed;
  let bonus = 0;
  const starting = state.starTime > 0;
  const box = dogBox(dog);
  obstacles = obstacles.map((o) => {
    if (o.hit || o.cleared) {
      return o;
    }
    if (starting && boxesOverlap(box, obstacleBox(o))) {
      // Con la estrella el perrito arrolla lo que toca: cuenta como pieza superada y suelta galletas
      cleared++;
      combo++;
      smashed++;
      bonus += smashCookies(o.kind, o.count);
      bestCombo = Math.max(bestCombo, combo);
      const done = { ...o, cleared: true, smashed: true };
      events.cleared.push(done);
      events.smashed.push(done);
      return done;
    }
    if (dog.stumble <= 0 && boxesOverlap(box, obstacleBox(o))) {
      if (shields > 0) {
        // El escudo aguanta el golpe: ni corazón ni racha perdidos, y un respiro para seguir
        shields--;
        dog.stumble = SHIELD_GRACE;
        events.shielded = { ...o, hit: true };
        return { ...o, hit: true };
      }
      stumbles++;
      dog.stumble = state.mods.stumbleTime;
      combo = 0;
      events.stumbled = { ...o, hit: true };
      return { ...o, hit: true };
    }
    let current = o;
    // Al cruzar el centro de la pieza con el del perrito se ve si va en lo más alto del salto
    if (!o.judged && o.x + o.width / 2 <= dog.x) {
      const perfect = dog.y >= perfectHeight(o, state.mods);
      current = { ...o, judged: true, perfect };
      if (perfect) {
        perfects++;
        bonus += PERFECT_COOKIES;
        events.perfect.push(current);
      }
    }
    if (current.x + current.width < box.x0) {
      cleared++;
      combo++;
      bestCombo = Math.max(bestCombo, combo);
      const done = { ...current, cleared: true };
      events.cleared.push(done);
      return done;
    }
    return current;
  });
  obstacles = obstacles.filter((o) => o.x + o.width > DESPAWN_X);

  // --- Las setas: quien pasa por encima corriendo (o cae sobre ella) sale lanzado, sin tocar nada ---------------------------------
  if (state.phase === 'running' && onGround(dog)) {
    // La del suelo se pisa en el suelo; la de un tocón, sobre él (a su misma altura)
    const floor = dog.floor ?? 0;
    const spring = springs.find((sp) => !sp.bubble && Math.abs((sp.height ?? 0) - floor) < 1 && overSpring(dog, sp, 2));
    if (spring) {
      // Ya va lanzado: no queda salto en el aire (con él se saldría del lienzo); un toque en el vuelo se guarda para el aterrizaje
      dog.vy = springVelocity(floor);
      dog.floor = 0;
      dog.on = undefined;
      dog.jumps = 2;
      dog.doubleQueued = false;
      springs = springs.map((sp) => (sp.id === spring.id ? { ...sp, sprungAt: state.time } : sp));
      events.sprung = spring;
    }
  }

  // --- Los vacíos: caer en uno es un choque (con la estrella, el perrito pasa volando) ---------------
  if (dog.stumble <= 0 && !starting) {
    const hole = holes.find((h) => fallsInto(dog, h));
    if (hole) {
      holes = holes.map((h) => (h.id === hole.id ? { ...h, fell: true } : h));
      if (shields > 0) {
        shields--;
        dog.stumble = SHIELD_GRACE;
        events.shielded = hole;
      } else {
        stumbles++;
        dog.stumble = state.mods.stumbleTime;
        combo = 0;
        events.fell = hole;
      }
    }
  }
  holes = holes.filter((h) => h.x + h.width > DESPAWN_X);

  // --- La pieza traviesa llega, avisa, tira una cosa y se va --------------------------------------
  const holdX = state.width - THROWER.fromRight;
  throwers = throwers
    .map((t) => {
      const timer = t.timer + dt;
      switch (t.phase) {
        case 'enter':
          // El jefe, al plantarse, espera un turno antes del primer tiro (da tiempo a verlo); las piezas tiran enseguida
          return t.x - scroll <= holdX ? { ...t, x: holdX, phase: t.stay ? ('wait' as const) : ('wind' as const), timer: 0 } : { ...t, x: t.x - scroll };
        case 'wind': {
          if (timer < THROWER.windSeconds) {
            return { ...t, timer };
          }
          // El jefe varía cómo vuela lo que tira: rodando a ras de suelo, en arco o botando alto
          const kind = t.stay && t.boss ? BOSS_SHOT_KINDS[(t.throws ?? 0) % BOSS_SHOT_KINDS.length] : t.piece;
          shots = [...shots, { id: nextId++, kind, boss: t.boss, x: t.x, y: SHOTS[kind].launchY, vy: SHOTS[kind].launchVy }];
          return { ...t, phase: 'toss' as const, timer: 0, throws: (t.throws ?? 0) + 1 };
        }
        case 'toss':
          if (timer < THROWER.tossSeconds) {
            return { ...t, timer };
          }
          // El que se queda (el jefe) espera y vuelve a tirar; se va cuando asoma la puerta
          return t.stay && !door && (t.limit === undefined || (t.throws ?? 0) < t.limit)
            ? { ...t, phase: 'wait' as const, timer: 0 }
            : { ...t, phase: 'leave' as const, timer: 0 };
        case 'wait':
          if (door) {
            return { ...t, phase: 'leave' as const, timer: 0 };
          }
          return timer < (t.every ?? 2.5) ? { ...t, timer } : { ...t, phase: 'wind' as const, timer: 0 };
        default:
          return { ...t, x: t.x + THROWER.leaveSpeed * dt };
      }
    })
    .filter((t) => t.x < state.width + 30);

  // --- Lo que tira vuela en arco y rueda: se salta o, con la estrella, se arrolla --------------------
  const shotBox = (shot: RunnerShot): RunnerBox => ({ x0: shot.x, x1: shot.x + shotSize(shot.kind), y0: shot.y, y1: shot.y + shotSize(shot.kind) });
  shots = shots.flatMap((shot) => {
    const shape = SHOTS[shot.kind];
    let vy = shot.vy - P.gravity * dt;
    let y = shot.y + vy * dt;
    if (y <= 0) {
      y = 0;
      vy = Math.abs(vy) * shape.bounce;
      vy = vy < shape.minBounceVy ? 0 : vy;
    }
    const moved: RunnerShot = { ...shot, x: shot.x - (state.speed + shape.extraSpeed) * dt, y, vy };
    if (moved.x + shotSize(shot.kind) < DESPAWN_X) {
      return [];
    }
    if (!boxesOverlap(box, shotBox(moved))) {
      return [moved];
    }
    if (starting) {
      bonus += smashCookies(shot.kind);
      return [];
    }
    if (dog.stumble > 0) {
      return [moved];
    }
    if (shields > 0) {
      shields--;
      dog.stumble = SHIELD_GRACE;
      events.shielded = moved;
    } else if (moved.boss) {
      // Lo del jefe no es un tropiezo: tumba al personaje (muere, como al caer a un vacío)
      stumbles++;
      dog.stumble = state.mods.stumbleTime;
      combo = 0;
      events.knocked = moved;
    } else {
      stumbles++;
      dog.stumble = state.mods.stumbleTime;
      combo = 0;
      events.struck = moved;
    }
    return [];
  });

  // --- Galletas y la estrella ---------------------------------------------------------------------
  const reach: RunnerBox = {
    x0: box.x0 - state.mods.pickupReachX,
    x1: box.x1 + state.mods.pickupReachX,
    y0: box.y0 - state.mods.pickupReachY,
    y1: box.y1 + state.mods.pickupReachY,
  };
  const taken = pickups.filter((c) => boxesOverlap(reach, cookieBox(c)));
  pickups = pickups.filter((c) => !taken.includes(c) && c.x + COOKIE_SIZE > DESPAWN_X);
  const gotStar = taken.some((c) => c.kind === 'star');
  const cookiesTaken = taken.filter((c) => c.kind !== 'star').length + bonus;
  events.cookies = cookiesTaken;
  events.starTaken = gotStar;
  let starTime = Math.max(0, state.starTime - dt);
  if (starTime === 0 && state.starTime > 0) {
    events.starEnded = true;
  }
  if (gotStar) {
    starTime = STAR_SECONDS;
  }

  // --- Fin del recorrido ------------------------------------------------------------------------
  let phase = state.phase;
  if (
    phase === 'running' &&
    queue.length === 0 &&
    obstacles.every((o) => o.hit || o.cleared) &&
    holes.every((h) => h.fell || h.x + h.width < box.x0) &&
    (state.goal !== 'door' || door !== null)
  ) {
    phase = 'finishing';
    events.finishing = true;
  }
  if (phase === 'finishing' && door) {
    // El suelo sigue pasando, cada vez más despacio, hasta que la puerta llega al perrito: ahí se para y toca el ejercicio
    const gap = door.x - CONTACT_X - DOOR_STOP;
    if (gap <= 0) {
      phase = 'done';
      events.done = true;
    } else {
      state.speed = Math.max(24, Math.min(state.speed, gap * 2));
    }
  } else if (phase === 'finishing') {
    dog.x += P.finishSpeed * dt;
    if (dog.x > state.width + 30) {
      phase = 'done';
      events.done = true;
    }
  }

  state = {
    ...state,
    distance: state.distance + scroll,
    phase,
    dog,
    obstacles,
    holes,
    platforms,
    springs,
    slopes,
    shade,
    shadeSince,
    shadeMarks,
    throwers,
    shots,
    door,
    pickups,
    queue,
    untilSpawn,
    nextId,
    stumbles,
    shields,
    cleared,
    combo,
    bestCombo,
    perfects,
    smashed,
    starTime,
    starsTaken: state.starsTaken + (gotStar ? 1 : 0),
    cookies: state.cookies + cookiesTaken,
  };

  // --- Un toque guardado se salta al aterrizar --------------------------------------------------
  if (state.jumpBuffer > 0) {
    const left = state.jumpBuffer - dt;
    if (left <= 0) {
      state = { ...state, jumpBuffer: 0 };
    } else if (onGround(state.dog) && state.phase === 'running') {
      const result = jump({ ...state, jumpBuffer: 0 });
      state = result.state;
      events.jumped = events.jumped || result.jumped;
    } else {
      state = { ...state, jumpBuffer: left };
    }
  }

  return { state, events };
}

/** Los metros que lleva corridos una carrera. */
export function metersOf(state: Pick<RunnerState, 'distance'>): number {
  return Math.floor(state.distance / PX_PER_METER);
}

/** Lo que se cuenta al terminar la carrera. */
export function runnerStats(state: RunnerState): RunnerStats {
  return {
    total: state.total,
    stumbles: state.stumbles,
    clean: state.stumbles === 0,
    durationMs: Math.round(state.time * 1000),
    bestCombo: state.bestCombo,
    meters: metersOf(state),
    cookies: state.cookies,
    perfects: state.perfects,
    smashed: state.smashed,
  };
}
