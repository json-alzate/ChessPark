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
  OBSTACLE_SHAPES,
  PIECE_MOVES,
  PERFECT_COOKIES,
  PERFECT_RATIO,
  PIECE_BEHAVIOR,
  PLATFORM_EDGE,
  PX_PER_METER,
  RunnerDifficulty,
  RUNNER_PHYSICS as P,
  BOSS_CLEARANCE,
  BOSS_HOLD_MAX,
  BossRound,
  BossShot,
  ShotStyle,
  bossRound,
  DROP_LEAD,
  SHOT_STYLES,
  shotDims,
  SHOTS,
  SLOPE_SPEEDUP,
  STOMP_BOUNCE,
  STOMP_COOKIES,
  smashCookies,
  SPRING,
  springVelocity,
  STAR_SECONDS,
  STAR_SLOWDOWN,
  STAR_SPEEDUP,
  TALL_HEIGHT,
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
  RunnerThrower,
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
export function perfectHeight(obstacle: Pick<RunnerObstacle, 'count' | 'move'>, mods: Pick<RunnerModifiers, 'doubleJumpVelocity'>): number {
  const single = P.jumpVelocity ** 2 / (2 * P.gravity);
  // Las falanges y la torre que crece piden el doble salto: lo más alto es la cima del segundo
  const peak = obstacle.count > 1 || obstacle.move === 'tower' ? single + mods.doubleJumpVelocity ** 2 / (2 * P.gravity) : single;
  return peak * PERFECT_RATIO;
}

/** Respiro (s) que se suma antes de lo que tira el jefe en su turno: entre la pieza de antes y el tiro hay algo más que el hueco de la pieza. */
const VOLLEY_BREATH = 0.25;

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
  goal: RunnerGoal = 'exit',
  star = true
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
    noStar: !star,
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
    stomped: null,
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
 * Coloca una pieza según su `plan` (donde estaría si fuera quieta) y su forma de moverse: la torre se acerca más rápido y el alfil flota.
 * Sin poder, todas coinciden con el plan justo cuando llegan al perrito; con poder (`PieceMove`), lo suyo: el peón que avanza llega antes,
 * el rey que se aparta, después, y la torre que crece se hace alta.
 */
export function placeObstacle(obstacle: RunnerObstacle, speed: number): RunnerObstacle {
  const behavior = PIECE_BEHAVIOR[obstacle.kind];
  if (obstacle.move) {
    const { dx, dy } = moveOffset(obstacle, speed);
    const base = OBSTACLE_SHAPES[obstacle.kind].height;
    const height = obstacle.move === 'tower' && obstacle.count === 1 ? base + (TALL_HEIGHT - base) * towerGrowth(obstacle, speed) : obstacle.height;
    return { ...obstacle, x: obstacle.plan + dx, y: behavior.lift + dy, height };
  }
  const ahead = obstacle.plan - CONTACT_X;
  return { ...obstacle, x: CONTACT_X + behavior.slide * ahead, y: behavior.lift };
}

/** Lo que ha crecido la torre (0 a 1): sus ladrillos salen de `tower.from` a `tower.to` s de llegar. */
export function towerGrowth(obstacle: Pick<RunnerObstacle, 'plan'>, speed: number): number {
  const { from, to } = PIECE_MOVES.tower;
  return easeInOut((from - arrivalIn(obstacle, speed)) / (from - to));
}

/**
 * Cuánto más adelante (negativo) o más atrás de su `plan` llega de verdad una pieza con poder (px): el peón que avanza, `march.ahead` s
 * antes; el rey que se aparta, lo que se aparta. Para los poderes de ayuda (el fantasma, la huella).
 */
export function arrivalShift(obstacle: Pick<RunnerObstacle, 'move' | 'stepBack'>, speed: number): number {
  if (obstacle.move === 'march') return -PIECE_MOVES.march.ahead * speed;
  if (obstacle.move === 'step') return obstacle.stepBack ?? PIECE_MOVES.step.delay * speed;
  return 0;
}

/**
 * Lo que una pieza con poder pide que le deje de más la de antes (s): el peón que avanza llega antes (así el hueco que se ve es el de
 * siempre más su avance) y la torre que crece pide saltar antes (el doble salto sale antes).
 */
export function leadInFor(move: RunnerPiece['move']): number {
  return move === 'march' ? PIECE_MOVES.march.ahead : move === 'tower' ? PIECE_MOVES.tower.leadIn : 0;
}

/** Cuánto le falta (s) a una pieza quieta en su sitio para llegar al perrito: el reloj de lo que hacen las piezas (`PIECE_MOVES`). */
export const arrivalIn = (obstacle: Pick<RunnerObstacle, 'plan'>, speed: number): number => (obstacle.plan - CONTACT_X) / Math.max(1, speed);

function easeInOut(p: number): number {
  return p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p);
}

/**
 * Dónde está, respecto a su sitio de pieza quieta, una pieza que hace algo de pronto (`PieceMove`): `dx` px más lejos y `dy` px más alta.
 * Todo sale del tiempo que le falta para llegar, así que se ve igual a cualquier velocidad.
 */
export function moveOffset(obstacle: Pick<RunnerObstacle, 'plan' | 'move' | 'stepBack'>, speed: number): { dx: number; dy: number } {
  const t = arrivalIn(obstacle, speed);
  switch (obstacle.move) {
    case 'march': {
      // Dos casillas de golpe, como el peón que sale: de su sitio de pieza quieta a `ahead` s por delante
      const { at, time, ahead, hop } = PIECE_MOVES.march;
      const p = (at - t) / time;
      return { dx: -ahead * speed * easeInOut(p), dy: p > 0 && p < 1 ? hop * Math.sin(Math.PI * p) : 0 };
    }
    case 'hop': {
      const { half, height } = PIECE_MOVES.hop;
      return { dx: 0, dy: Math.abs(t) < half ? height * (1 - (t / half) ** 2) : 0 };
    }
    case 'leap': {
      // Cae del cielo en diagonal, cada vez más deprisa, hasta su sitio del suelo
      const { from, to, dx, dy } = PIECE_MOVES.leap;
      const p = Math.min(Math.max((from - t) / (from - to), 0), 1);
      const left = 1 - p * p;
      return { dx: dx * left, dy: dy * left };
    }
    case 'step': {
      const { at, time, hop } = PIECE_MOVES.step;
      const back = obstacle.stepBack ?? PIECE_MOVES.step.delay * speed;
      const p = Math.min(Math.max((at - t) / time, 0), 1);
      return { dx: back * easeInOut(p), dy: p > 0 && p < 1 ? hop * Math.sin(Math.PI * p) : 0 };
    }
    default:
      return { dx: 0, dy: 0 };
  }
}

/**
 * El aviso de lo que va a hacer una pieza con poder (para dibujarlo), desde que asoma hasta que lo hace: el peón se echa hacia delante
 * (`lean`, «»»), la torre tiembla (`shake`), el caballo se agacha (`crouch`, «!»), el alfil marca con su sombra dónde cae (`drop`) y el rey
 * se tambalea (`wobble`, «?»).
 */
export type MoveWarning = 'lean' | 'shake' | 'crouch' | 'drop' | 'wobble';

export function moveWarning(obstacle: Pick<RunnerObstacle, 'plan' | 'move'>, speed: number): MoveWarning | null {
  const t = arrivalIn(obstacle, speed);
  switch (obstacle.move) {
    case 'march':
      return t >= PIECE_MOVES.march.at ? 'lean' : null;
    case 'tower':
      return t >= PIECE_MOVES.tower.from ? 'shake' : null;
    case 'hop':
      return t >= PIECE_MOVES.hop.half ? 'crouch' : null;
    case 'leap':
      return t >= PIECE_MOVES.leap.to ? 'drop' : null;
    case 'step':
      return t >= PIECE_MOVES.step.at ? 'wobble' : null;
    default:
      return null;
  }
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

/**
 * Mueve lo que se tiró o rueda un paso: lo de las piezas, en arco y botando según su pieza (`SHOTS`); lo de los jefes y el mundo, según su
 * estilo (`SHOT_STYLES`): botar sin parar, quedarse en el suelo, volar recto, saltar en L o colgar hasta que el personaje se acerca.
 */
/** Lo que tarda en caer al suelo algo lanzado desde `y` con velocidad vertical `vy`. */
const airTime = (y: number, vy: number): number => (vy + Math.sqrt(vy * vy + 2 * P.gravity * y)) / P.gravity;

/**
 * Lo que tarda en llegar al perrito algo que amaga (`feint`) y está a `distance` px de él sin haber amagado: hasta el amague, lo que se
 * aleja y la vuelta.
 */
function feintArrival(style: ShotStyle, distance: number, speed: number): number {
  const f = style.feint as NonNullable<ShotStyle['feint']>;
  const before = Math.max(0, distance - f.dist) / Math.max(1, speed + style.extraSpeed);
  return before + f.back + (Math.min(distance, f.dist) + f.away * f.back) / Math.max(1, speed + f.comeback);
}

/** Lo menos que puede tardar en llegar al perrito algo de este estilo tirado desde `bossX`. */
function soonestArrival(style: ShotStyle, bossX: number, speed: number): number {
  if (style.feint) {
    return feintArrival(style, bossX - CONTACT_X, speed);
  }
  const fromBoss = (bossX - CONTACT_X) / Math.max(1, speed + (style.hang || style.rest ? 0 : style.extraSpeed));
  // Lo que cae del cielo tiene que aterrizar `DROP_LEAD` s antes de llegar (se ve caer y rodar); lo que se queda, aterrizar antes
  return style.hang ? Math.max(fromBoss, Math.sqrt((2 * style.launchY) / P.gravity) + DROP_LEAD) : style.rest ? fromBoss + 0.35 : fromBoss;
}

/**
 * Cada cosa de una andanada del jefe: cuándo llega al perrito (`at`, s) y desde dónde sale (`x`). Todas las de la ronda cuentan desde el
 * mismo momento (lo que llega más tarde de todo lo que tira en la ronda), más su `after`: así el compás del guion se cumple al pie de la
 * letra aunque mezcle cosas que ruedan con cosas que caen del cielo (que tardan más), y entre andanada y andanada también. En pantallas
 * estrechas el jefe está muy cerca: lo que haga falta sale más atrás, fuera de la pantalla.
 */
export function volleyLaunches(attack: BossRound, volley: readonly BossShot[], bossX: number, speed: number): { item: BossShot; style: ShotStyle; x: number; at: number }[] {
  const base = Math.max(...attack.volleys.flat().map((item) => soonestArrival(SHOT_STYLES[item.style], bossX, speed)));
  return volley.map((item) => {
    const style = SHOT_STYLES[item.style];
    const at = base + (item.after ?? 0);
    // Lo que amaga sale de donde, con su ida y vuelta, llega a tiempo; lo que cae del cielo baja con el suelo; lo que se queda vuela un
    // rato a su paso y luego al del suelo; lo demás, a su paso todo el rato
    const f = style.feint;
    const x = f
      ? CONTACT_X + f.dist + (speed + style.extraSpeed) * Math.max(0, at - f.back - (f.dist + f.away * f.back) / Math.max(1, speed + f.comeback))
      : style.hang
        ? CONTACT_X + at * speed
        : style.rest
          ? CONTACT_X + at * speed + airTime(style.launchY, style.launchVy) * style.extraSpeed
          : CONTACT_X + at * (speed + style.extraSpeed);
    return { item, style, x, at };
  });
}

/** Lo que tarda (s) en llegar al perrito algo que ya va por el aire o por el suelo (negativo si ya pasó). Aproximado: a su paso de ahora. */
export function shotArrival(shot: RunnerShot, speed: number): number {
  const style = shot.style ? SHOT_STYLES[shot.style] : null;
  if (style?.feint) {
    const distance = shot.x - CONTACT_X;
    if (shot.turn === undefined) return feintArrival(style, distance, speed);
    return shot.turn + (distance + style.feint.away * shot.turn) / Math.max(1, speed + style.feint.comeback);
  }
  const extra = !style
    ? SHOTS[shot.kind].extraSpeed
    : shot.hang || shot.resting || style.rest
      ? 0
      : style.hang
        ? (style.landSpeed ?? 0)
        : style.extraSpeed;
  return (shot.x - CONTACT_X) / Math.max(1, speed + extra);
}

/** La andanada que le toca ahora a un jefe (su ronda y cuántas lleva tiradas). */
function nextVolley(boss: RunnerThrower): { attack: BossRound; volley: readonly BossShot[] } | null {
  const attack = boss.boss ? bossRound(boss.boss, boss.round ?? 0) : null;
  return attack && attack.volleys.length > 0 ? { attack, volley: attack.volleys[(boss.throws ?? 0) % attack.volleys.length] } : null;
}

/**
 * Cuándo llega (s desde que la tira) lo primero y lo último de la andanada que le toca al jefe, y si algo pasa por encima (entonces se le
 * deja un poco más de hueco a cada lado: hay que estar en el suelo cuando pasa).
 */
function volleyPlan(boss: RunnerThrower, speed: number): { first: number; last: number; overhead: boolean } {
  const next = nextVolley(boss);
  if (!next) return { first: 0, last: 0, overhead: false };
  const launches = volleyLaunches(next.attack, next.volley, boss.x, speed);
  return {
    first: Math.min(...launches.map((l) => l.at)),
    last: Math.max(...launches.map((l) => l.at)),
    overhead: launches.some((l) => passesOverhead(l.style)),
  };
}

/** Lo que mide esto o más pide un salto en su punto justo o el doble salto (el tronco de la Ardilla): cuenta como lo que pasa por encima. */
const OVERHEAD_TALL = 50;

/** El hueco de más alrededor de lo que el jefe tira por encima (s). */
const OVERHEAD_EXTRA = 0.2;

/** Si algo que llega en `at` s lo hace a destiempo de lo que llega en `other` s: ni a la vez (un salto para los dos) ni con tiempo para dos. */
export function awkwardGap(at: number, other: number, overhead = false): boolean {
  const gap = Math.abs(at - other);
  return gap > (overhead ? -1 : BOSS_CLEARANCE.together) && gap < BOSS_CLEARANCE.apart;
}

/**
 * Lo que pasa por encima del perrito (el plátano, la zanahoria alta, la herradura dorada, el chorro alto) y lo alto que pide un salto en su
 * punto o el doble (el tronco de la Ardilla, la valla alta): nada puede llegar cerca y se le deja un poco más de hueco.
 */
export const passesOverhead = (style: ShotStyle | null): boolean =>
  !!style && ((style.float && style.launchY > 0) || style.hopAt === 'apex' || !!style.pop || style.h >= OVERHEAD_TALL);

/**
 * El impulso del primer bote de algo que bota con `hop` (desde el suelo) para que, a `arrive` segundos, esté en lo alto de un bote
 * (`apex`) o tocando el suelo (`land`): el primer bote se acorta lo justo y los demás son enteros.
 */
export function hopLaunch(hop: number, arrive: number, at: 'apex' | 'land'): number {
  const period = (2 * hop) / P.gravity;
  const target = at === 'apex' ? arrive - period / 2 : arrive;
  // Lo que dura el primer bote: lo que sobra tras los botes enteros (si sale muy corto, uno entero más)
  let first = target - Math.floor(target / period) * period;
  if (first < period * 0.35) {
    first += period;
  }
  return Math.min(hop * 1.4, (first * P.gravity) / 2);
}

/** Lo que tarda el géiser en subir del charco a lo alto (s): se ve brotar. */
const PULSE_RISE = 0.08;

/**
 * Lo alto que está ahora un géiser (`pulse`), en px: sube `up` s y baja `down` s sin parar, con el compás contado desde que llegará al
 * personaje (el centro del rato en que se cruzan), así que llega en lo alto (`arriveUp`) o en el charco aunque el suelo cambie de velocidad.
 */
export function pulseHeight(style: ShotStyle, shot: Pick<RunnerShot, 'x'>, speed: number): number {
  const pulse = style.pulse;
  if (!pulse) return style.h;
  const v = Math.max(1, speed);
  // Segundos desde el centro del cruce (negativo: aún no llega)
  const since = -((shot.x - CONTACT_X) / v + (style.w + DOG_BOX.width) / (2 * v));
  const period = pulse.up + pulse.down;
  const phase = (((since + pulse.up / 2 + (pulse.arriveUp ? 0 : period / 2)) % period) + period) % period;
  if (phase >= pulse.up) return 0;
  const edge = Math.min(phase, pulse.up - phase);
  return Math.round(style.h * Math.min(1, edge / PULSE_RISE));
}

export function moveShot(shot: RunnerShot, speed: number, dt: number): RunnerShot {
  const style = shot.style ? SHOT_STYLES[shot.style] : null;
  if (!style) {
    const shape = SHOTS[shot.kind];
    let vy = shot.vy - P.gravity * dt;
    let y = shot.y + vy * dt;
    if (y <= 0) {
      y = 0;
      vy = Math.abs(vy) * shape.bounce;
      vy = vy < shape.minBounceVy ? 0 : vy;
    }
    return { ...shot, x: shot.x - (speed + shape.extraSpeed) * dt, y, vy };
  }
  let { y, vy, hang, resting, popped, landed } = shot;
  if (hang) {
    // Cae cuando, al ritmo del suelo, tocará el suelo `lead` segundos antes de que llegue el personaje
    const fall = Math.sqrt((2 * y) / P.gravity);
    if (shot.x - CONTACT_X <= speed * (fall + (shot.lead ?? DROP_LEAD))) {
      hang = false;
    } else {
      return { ...shot, x: shot.x - speed * dt };
    }
  }
  if (resting) {
    return { ...shot, x: shot.x - speed * dt };
  }
  if (style.feint) {
    // El bumerán: viene; a `dist` px se da la vuelta y se aleja `back` s; luego vuelve de verdad, más deprisa
    let turn = shot.turn;
    if (turn === undefined && shot.x - CONTACT_X <= style.feint.dist) {
      turn = style.feint.back;
    }
    if (turn !== undefined && turn > 0) {
      return { ...shot, x: shot.x + style.feint.away * dt, turn: Math.max(0, turn - dt) };
    }
    return { ...shot, x: shot.x - (speed + (turn === 0 ? style.feint.comeback : style.extraSpeed)) * dt, turn };
  }
  if (style.dropAt && !popped && shot.x - CONTACT_X <= style.dropAt) {
    // La herradura roja: deja de volar y cae en L al suelo
    popped = true;
  }
  if (style.pop && !popped && y <= 0 && shot.x - CONTACT_X <= style.pop.dist) {
    // La herradura dorada salta en L
    vy = style.pop.vy;
    popped = true;
  }
  if (!style.float || (style.dropAt && popped)) {
    vy -= P.gravity * dt;
    y += vy * dt;
    if (y <= 0) {
      y = 0;
      landed = true;
      if (style.rest) {
        resting = true;
        vy = 0;
      } else if (style.hop) {
        vy = style.hop;
      } else {
        vy = Math.abs(vy) * style.bounce;
        vy = vy < style.minBounceVy ? 0 : vy;
      }
    }
  }
  // Lo que cae del cielo baja con el suelo; al aterrizar, rueda hacia el personaje a su paso
  const extra = style.hang ? (landed && !resting ? (style.landSpeed ?? 0) : 0) : style.extraSpeed;
  return { ...shot, x: shot.x - (speed + extra) * dt, y, vy, hang, resting, popped, landed };
}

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
  // El turno del jefe: en cuanto sale la pieza de antes, él ya sabe cuándo tirar (espera a estar plantado y a haber tirado lo anterior)
  const scriptedBoss = throwers.find((t) => t.stay && t.boss && t.scripted && t.phase !== 'leave' && t.phase !== 'enter');
  const volleyTurn = nextSpan?.kind === 'volley';
  const volleyBlocked = volleyTurn && (!scriptedBoss || scriptedBoss.phase === 'wind');
  if (state.phase === 'running' && nextSpan && (untilSpawn <= 0 || volleyTurn) && !volleyBlocked) {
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
      // Lo que cuelga en lo alto: cae cuando el personaje se acerca
      for (const d of span.drops ?? []) {
        const style = SHOT_STYLES[d.style];
        shots = [...shots, { id: nextId++, kind: 'pawn', style: d.style, x: plan + d.at, y: style.launchY, vy: 0, hang: true, lead: d.lead }];
      }
      untilSpawn = queue.length > 0 ? span.width + gapTimeAfter(state.difficulty, piece.beat) * state.speed : 0;
    } else if (span.kind === 'slope') {
      // No ocupa sitio: lo siguiente sale encima de ella
      slopes = [...slopes, { id: nextId++, x: plan, width: span.width }];
      untilSpawn = 0;
    } else if (span.kind === 'shade') {
      shadeMarks = [...shadeMarks, { x: plan, shade: span.shade }];
      untilSpawn = 0;
    } else if (span.kind === 'volley') {
      // El jefe tira **dentro del compás** de las piezas: lo suyo llega justo cuando llegaría la siguiente pieza (en su hueco), y la pieza
      // de después llega con el hueco de siempre tras lo último que tiró. Coge impulso hasta que toca tirar (`wind`, con el reloj atrasado)
      const boss = scriptedBoss as RunnerThrower;
      const volley = volleyPlan(boss, state.speed);
      const margin = volley.overhead ? OVERHEAD_EXTRA : 0;
      const slot = (Math.max(0, untilSpawn) + plan - CONTACT_X) / Math.max(1, state.speed);
      const throwIn = Math.max(THROWER.windSeconds, slot + margin + VOLLEY_BREATH - volley.first);
      throwers = throwers.map((t) => (t.id === boss.id ? { ...t, phase: 'wind' as const, timer: THROWER.windSeconds - throwIn } : t));
      const after = gapTimeAfter(state.difficulty, 0.5) + margin;
      untilSpawn = queue.length > 0 ? Math.max(0, CONTACT_X + (throwIn + volley.last + after) * state.speed - plan) : 0;
    } else if (span.kind === 'thrower') {
      throwers = [
        ...throwers,
        {
          id: nextId++,
          piece: span.piece ?? 'pawn',
          boss: span.boss,
          stay: span.stay,
          every: span.every,
          limit: span.limit,
          round: span.round,
          scripted: span.scripted,
          ...(span.styles ? { styles: span.styles } : {}),
          ...(span.echo ? { echo: true } : {}),
          throws: 0,
          x: plan,
          phase: 'enter',
          timer: 0,
        },
      ];
      untilSpawn = queue.length > 0 ? span.seconds * state.speed : 0;
    } else if (span.kind === 'roll') {
      // Llega rodando desde la derecha (un tronco, una roca, un barril), sin nadie que lo tire
      const style = SHOT_STYLES[span.style];
      shots = [...shots, { id: nextId++, kind: 'pawn', style: span.style, x: plan, y: style.launchY, vy: style.launchVy }];
      untilSpawn = queue.length > 0 ? span.seconds * state.speed : 0;
    } else {
      const length = span.seconds * state.speed;
      const withStar = span.star === true && !state.noStar;
      const made = ribbon(plan, length, nextId, span.shape ?? 0, withStar);
      nextId = made.nextId;
      pickups = [...pickups, ...made.cookies];
      state.starSpawned = state.starSpawned || withStar;
      untilSpawn = queue.length > 0 ? length : 0;
    }
    spawnedUntil =
      plan +
      (span.kind === 'hole' || span.kind === 'platform' || span.kind === 'set'
        ? span.width
        : span.kind === 'spring'
          ? SPRING.width
          : span.kind === 'slope' || span.kind === 'shade' || span.kind === 'volley'
            ? 0
            : span.seconds * state.speed);
  }

  // --- Salen los obstáculos ---------------------------------------------------------------------
  // Juego limpio en la batalla: el jefe y las piezas se turnan. Mientras el jefe coge impulso no sale ninguna pieza, y la que toca
  // salir espera si llegaría a destiempo de lo que ya tiró (lo tirado manda)
  const bossShotsAhead = shots.filter((shot) => shot.boss && shotArrival(shot, state.speed) > -BOSS_CLEARANCE.behind);
  const bossWinding = state.throwers.some((t) => t.stay && t.boss && t.phase === 'wind');
  // (en la batalla por turnos el compás ya lo deja todo en su hueco)
  const scriptedBattle = state.throwers.some((t) => t.scripted && t.boss);
  const pieceWaits =
    !scriptedBattle &&
    (bossWinding ||
    bossShotsAhead.some((shot) =>
      awkwardGap((state.width + SPAWN_MARGIN - CONTACT_X) / Math.max(1, state.speed), shotArrival(shot, state.speed), passesOverhead(shot.style ? SHOT_STYLES[shot.style] : null))
    ));
  if (state.phase === 'running' && queue.length > 0 && untilSpawn <= 0 && !queue[0].span && !pieceWaits) {
    const piece = queue[0];
    const shape = OBSTACLE_SHAPES[piece.kind];
    const count = (piece.wall ?? 1) > 1 ? WALL_COUNT : 1;
    // Con el suelo todavía acelerando, la falange se separa para la velocidad a la que llegará
    const spacing = count > 1 ? wallSpacing(piece.kind, state.speed * 1.04) : 0;
    const width = (count - 1) * spacing + shape.width;
    // El rey que se aparta llega más tarde: lo que viene detrás sale ese tanto después
    const stepBack = piece.move === 'step' ? PIECE_MOVES.step.delay * state.speed : 0;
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
        ...(piece.move && count === 1 ? { move: piece.move } : {}),
        ...(stepBack ? { stepBack } : {}),
      },
      state.speed
    );
    queue = queue.slice(1);
    const restPx = queue.length > 0 ? (piece.rest ?? 0) * state.speed : 0;
    // La torre que crece pide el doble salto: tras ella, el hueco para aterrizar de una falange
    const tall = count > 1 || (piece.move === 'tower' && count === 1);
    // Lo que tiene un poder que adelanta el salto (el peón que avanza, la torre que crece) pide más hueco antes
    const leadIn = queue.length > 0 && !queue[0].span ? leadInFor(queue[0].move) * state.speed : 0;
    const gapPx =
      queue.length > 0
        ? gapTimeAfter(state.difficulty, piece.beat) * state.speed +
          (count > 1 ? width : 0) +
          (tall ? WALL_RECOVERY * state.speed : 0) +
          restPx +
          stepBack +
          leadIn
        : 0;
    untilSpawn = gapPx;
    spawnedUntil = born.plan + width + stepBack;
    // La estrella sale en el primer respiro de la carrera (en las batallas con un jefe, nunca)
    const star = restPx > 0 && !state.starSpawned && !state.noStar;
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
          if (t.stay && door) {
            // Asomó la puerta mientras cogía impulso: ya no tira (al acabar no se puede saltar)
            return { ...t, phase: 'leave' as const, timer: 0 };
          }
          if (timer < THROWER.windSeconds) {
            return { ...t, timer };
          }
          // Cada jefe tiene su ataque (`BOSS_ATTACKS`): la andanada que le toca en esta ronda, con su compás
          const attack = t.stay && t.boss ? bossRound(t.boss, t.round ?? 0) : null;
          if (attack && attack.volleys.length > 0) {
            const volley = attack.volleys[(t.throws ?? 0) % attack.volleys.length];
            // Cuándo llega cada cosa al perrito y desde dónde sale (`volleyLaunches`)
            const launches = volleyLaunches(attack, volley, t.x, state.speed);
            // Juego limpio: si algo de la andanada llegaría al perrito a destiempo de una pieza del camino (ni a la vez, que se salta todo
            // de una, ni con tiempo para dos saltos), el jefe aguanta el tiro un poco
            const arrives = (x: number) => (x - CONTACT_X) / Math.max(1, state.speed);
            // (lo que pasa por encima no se salta: cualquier pieza cerca obligaría a saltar contra él; y cuenta también la pieza que acaba
            // de pasar: el perrito puede seguir en el aire tras saltarla)
            const crowded = launches.some(({ style, at }) =>
              obstacles.some((o) => arrives(o.x + o.width) > -BOSS_CLEARANCE.behind && awkwardGap(arrives(o.x), at, passesOverhead(style)))
            );
            // (mientras, no sale ninguna pieza: las que hay acaban de pasar enseguida)
            if (!t.scripted && crowded && timer < THROWER.windSeconds + BOSS_HOLD_MAX) {
              return { ...t, timer };
            }
            for (const { item, style, x, at } of launches) {
              // Lo que bota sale con el impulso justo para llegar al perrito en lo alto o tocando el suelo (`hopAt`)
              const launchVy = style.hop && style.hopAt ? hopLaunch(style.hop, at, style.hopAt) : style.launchVy;
              // Lo que tira un eco no es del jefe: un choque normal, no tumba
              const boss = t.echo ? undefined : t.boss;
              shots = [
                ...shots,
                style.hang
                  ? { id: nextId++, kind: 'pawn', boss, style: item.style, x, y: style.launchY, vy: 0, hang: true }
                  : { id: nextId++, kind: 'pawn', boss, style: item.style, x, y: style.launchY, vy: launchVy },
              ];
            }
            return { ...t, phase: 'toss' as const, timer: 0, throws: (t.throws ?? 0) + 1 };
          }
          // El caballo herradurero y la torre cañonera tiran lo suyo por turnos (`styles`)
          const styled = t.styles?.length ? t.styles[(t.throws ?? 0) % t.styles.length] : null;
          if (styled) {
            const style = SHOT_STYLES[styled];
            shots = [...shots, { id: nextId++, kind: t.piece, style: styled, x: t.x, y: style.launchY, vy: style.launchVy }];
            return { ...t, phase: 'toss' as const, timer: 0, throws: (t.throws ?? 0) + 1 };
          }
          // Sin ataque propio, varía cómo vuela lo que tira: rodando a ras de suelo, en arco o botando alto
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
          if (t.scripted) {
            // Tira cuando le toca (`volley`)
            return { ...t, timer };
          }
          return timer < (t.every ?? 2.5) ? { ...t, timer } : { ...t, phase: 'wind' as const, timer: 0 };
        default:
          return { ...t, x: t.x + THROWER.leaveSpeed * dt };
      }
    })
    .filter((t) => t.x < state.width + 30);

  // --- Lo que tira vuela en arco y rueda: se salta o, con la estrella, se arrolla --------------------
  const shotBox = (shot: RunnerShot): RunnerBox => {
    const dims = shotDims(shot);
    // El géiser mide lo que mide ahora (en el charco, nada)
    const style = shot.style ? SHOT_STYLES[shot.style] : null;
    const h = style?.pulse ? pulseHeight(style, shot, state.speed) : dims.h;
    return { x0: shot.x, x1: shot.x + dims.w, y0: shot.y, y1: shot.y + h };
  };
  shots = shots.flatMap((shot) => {
    const moved = moveShot(shot, state.speed, dt);
    if (moved.x + shotDims(moved).w < DESPAWN_X) {
      return [];
    }
    // Lo que aún cuelga (o va por el cielo) no toca a nadie
    if (moved.hang) {
      return [moved];
    }
    const hitBox = shotBox(moved);
    if (hitBox.y1 <= hitBox.y0 || !boxesOverlap(box, hitBox)) {
      return [moved];
    }
    const springy = moved.style ? SHOT_STYLES[moved.style].spring : false;
    if (springy) {
      // El resorte de Boing no hace daño: quien lo pisa (corriendo o cayendo) sale lanzado muy alto; se usa una vez
      if (!moved.popped && dog.vy <= 0) {
        dog.vy = SPRING.velocity;
        dog.floor = 0;
        dog.on = undefined;
        dog.jumps = 2;
        dog.doubleQueued = false;
        events.sprung = { id: moved.id, x: moved.x, sprungAt: state.time };
        return [{ ...moved, popped: true }];
      }
      return [moved];
    }
    if (starting) {
      bonus += smashCookies(shot.kind);
      return [];
    }
    const style = moved.style ? SHOT_STYLES[moved.style] : null;
    if (style?.stomp && dog.vy < 0 && dog.y >= moved.y + style.h * 0.45) {
      // Cayendo encima de un caparazón: lo rompe y da un rebote corto (`STOMP_BOUNCE`: si fuera alto, caería sobre el siguiente) y aún
      // le queda un salto
      dog.y = moved.y + style.h;
      dog.vy = STOMP_BOUNCE;
      dog.jumps = 1;
      dog.doubleQueued = false;
      bonus += STOMP_COOKIES;
      events.stomped = moved;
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
    // Al acabar ya no se salta: nada de lo que tiran puede seguir viniendo (si no, el último tiro del jefe pillaría al perrito sin defensa)
    shots.every((shot) => shot.x + shotDims(shot).w < box.x0) &&
    throwers.every((t) => t.phase !== 'wind') &&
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
