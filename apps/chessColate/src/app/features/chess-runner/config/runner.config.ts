import { RunnerPieceKind } from '../models/runner.model';

/**
 * Física y medidas del Chess Runner, en píxeles lógicos y segundos. Hay un solo control, como en el
 * dinosaurio de Chrome: saltar. Las piezas se distinguen por su tamaño, y cada número fija lo difícil
 * que es cada una: se afinaron con las pruebas de ventanas de
 * `tests/unit/features/chess-runner/utils/runner-engine.util.spec.ts`, que comprueban que todas se pueden
 * pasar con un salto y cuánto margen de tiempo deja cada una.
 *
 * La velocidad y el ritmo no son fijos: dependen del nivel (ver `difficultyForLevel`).
 */
export const RUNNER_PHYSICS = {
  gravity: 820,
  /** Velocidad a la que pasa el suelo en el nivel 1; los niveles siguientes la suben. */
  speed: 120,
  /** El salto: sube unos 62 px y dura ~0,78 s: flotante a propósito, para dejar tiempo de acertar. */
  jumpVelocity: 320,
  /** El segundo salto, en el aire: añade unos 45 px más a la cima. */
  doubleJumpVelocity: 270,
  /** Tiempo que dura el tropiezo y la invulnerabilidad que da. */
  stumbleTime: 0.9,
  /** Velocidad del perrito cuando corre hacia el tablero al final. */
  finishSpeed: 170,
  /** Centro horizontal del perrito corriendo. */
  dogX: 42,
  /** Un toque así de pronto antes de aterrizar se ejecuta al tocar el suelo. */
  inputBuffer: 0.12,
} as const;

/** Lo que del perrito puede chocar, dentro de su celda de 52×40 (más pequeño que el dibujo: es indulgente). */
export const DOG_BOX = {
  /** Desplazamiento del borde izquierdo respecto al centro del sprite. */
  dx: -6,
  width: 16,
  height: 24,
} as const;

export interface ObstacleShape {
  /** Ancho que puede chocar. */
  width: number;
  /** Alto que puede chocar. Todas las piezas están en el suelo y se pasan con un salto. */
  height: number;
}

/**
 * El tamaño de cada pieza: el peón es bajito y estrecho, el rey el más alto. Es lo que choca, algo menor
 * que el dibujo (las piezas son las del set que el usuario eligió para el tablero). Todas se pasan con
 * un salto; las más grandes dejan menos margen para acertar.
 */
export const OBSTACLE_SHAPES: Record<RunnerPieceKind, ObstacleShape> = {
  pawn: { width: 8, height: 11 },
  rook: { width: 10, height: 15 },
  bishop: { width: 10, height: 15 },
  knight: { width: 12, height: 18 },
  queen: { width: 10, height: 21 },
  king: { width: 10, height: 23 },
};

/**
 * Cómo se mueve cada pieza. Todas llegan al perrito a la hora prevista (la de una pieza quieta): lo que
 * cambia es lo que se ve venir, no cuándo hay que saltar.
 * - `slide`: multiplica lo rápido que se acerca (la torre se desliza y aparece de golpe).
 * - `lunge`: píxeles que avanza de un salto en L poco antes de llegar (el caballo y la dama).
 * - `lift`: lo que flota sobre el suelo (el alfil vuela bajo y pide el salto alto).
 */
export const PIECE_BEHAVIOR: Record<
  RunnerPieceKind,
  { slide: number; lunge: number; lift: number }
> = {
  pawn: { slide: 1, lunge: 0, lift: 0 },
  rook: { slide: 1.5, lunge: 0, lift: 0 },
  bishop: { slide: 1, lunge: 0, lift: 8 },
  knight: { slide: 1, lunge: 28, lift: 0 },
  queen: { slide: 1.3, lunge: 22, lift: 0 },
  king: { slide: 1, lunge: 0, lift: 0 },
};

/** Las que se deslizan no forman falange: pasan tan rápido que no obligarían al doble salto. */
export const WALL_KINDS: readonly RunnerPieceKind[] = ['pawn', 'bishop', 'knight', 'king'];

/** El salto en L: empieza a este tiempo de llegar (s), dura `LUNGE_TIME` y se eleva `LUNGE_HOP` px. */
export const LUNGE_START = 0.95;
export const LUNGE_TIME = 0.3;
export const LUNGE_HOP = 14;

/** Piezas de una falange: tres seguidas, tan separadas que un solo salto no las salva. */
export const WALL_COUNT = 3;
export const WALL_MIN_SPACING = 22;

/** Lado, en píxeles lógicos, del cuadro con que se dibuja cada pieza del set elegido: menor que el perrito, que mide 40 de alto. */
export const PIECE_DRAW_SIZE = 30;

/** Píxeles lógicos de carrera por metro que ve el jugador: la distancia es el récord, como en el dinosaurio de Chrome. */
export const PX_PER_METER = 8;

/**
 * Cielo de más sobre la carrera (px lógicos): el suelo y todo el escenario bajan esto y el cielo crece por arriba. Ahí cabrán, más
 * adelante, cosas curiosas que pasen sin quitarle protagonismo a la carrera.
 */
export const SKY_EXTRA = 32;
/** Alto del lienzo lógico: cabe el salto (unos 47 px) con holgura sobre el suelo, más el cielo de más. */
export const RUNNER_CANVAS_HEIGHT = 176 + SKY_EXTRA;

/**
 * Los vacíos del suelo (ver `RunnerSpan`): el perrito cae si, en el suelo, su centro queda dentro del vacío menos este borde de cada
 * lado (rozar el canto no cuenta). Un salto sencillo (0,78 s en el aire, ~95 px) cubre todos los anchos que usan los niveles.
 */
export const HOLE_EDGE = 3;
/**
 * Ancho de los vacíos de los niveles, en píxeles lógicos. Se ensancharon (antes 30, 38 y 46) porque se pasaban casi sin mirar: ahora el
 * corto pide saltar a tiempo, el normal deja ~0,4 s de ventana y el largo ~0,3 s a la velocidad del Bosque.
 */
export const HOLE_WIDTH = { short: 36, normal: 48, long: 60 } as const;
/** Alturas de las galletas del arco que cruza un vacío (la del medio en lo alto del salto). */
export const HOLE_COOKIE_ARC: readonly number[] = [16, 30, 16];

/**
 * La seta saltarina: lo que mide (lo que hay que pisar) y con qué lanza. Sube unos 95 px (lo más alto sin que el personaje se salga del
 * lienzo) y está ~0,96 s en el aire: cruza sola un barranco de hasta unos 90 px y deja subir a una plataforma alta. Lanza a quien pasa por encima corriendo o cae sobre ella; saltarla la evita.
 */
export const SPRING = { width: 16, velocity: 395, squashSeconds: 0.25 } as const;
/**
 * Hasta dónde lanza una seta que no está en el suelo (la de un tocón, una burbuja): a esta altura sobre el suelo y, como poco, `SPRING_LIFT`
 * por encima de ella. Así ninguna saca al personaje del lienzo.
 */
export const SPRING_PEAK = 108;
export const SPRING_LIFT = 50;
/** La velocidad con la que lanza una seta a esa altura: la del suelo, `SPRING.velocity`; las de arriba, lo justo para llegar a `SPRING_PEAK`. */
export function springVelocity(height: number): number {
  if (height <= 0) {
    return SPRING.velocity;
  }
  return Math.sqrt(2 * RUNNER_PHYSICS.gravity * Math.max(SPRING_LIFT, SPRING_PEAK - height));
}
/** La bajada: cuánto más corre el suelo con el perrito encima de ella. */
export const SLOPE_SPEEDUP = 1.35;
/** Las plataformas que se desmoronan: segundos que aguantan pisadas (tiemblan) antes de caer. */
export const CRUMBLE = { delay: 0.42 } as const;

/** Una plataforma se pisa con este margen a cada lado del centro del perrito (indulgente: el borde cuenta). */
export const PLATFORM_EDGE = 3;
/** Cuántos segundos se queda arriba la pieza traviesa avisando y tirando, a qué distancia del borde derecho y lo rápido que se va. */
export const THROWER = { windSeconds: 0.5, tossSeconds: 0.25, fromRight: 44, leaveSpeed: 70 } as const;
/** Cómo vuela lo que tira una pieza: su lado al chocar, lo que corre además del suelo, desde qué altura sale y con qué impulso, y cuánto rebota. */
export interface ShotShape {
  size: number;
  extraSpeed: number;
  launchY: number;
  launchVy: number;
  bounce: number;
  minBounceVy: number;
}

/**
 * Lo que tira cada pieza, según lo que es (todo acaba rodando por el suelo hacia el personaje y se salta: una sola regla; lo que cambia es
 * cómo llega):
 * - **Peón**: una piedrita, lenta y bajita (el más fácil).
 * - **Torre**: una bala de cañón, recta y rápida por el suelo (la torre es un castillo).
 * - **Caballo**: una herradura en arco alto que rebota dos veces, a saltos, como su L.
 * - **Alfil**: un rayo que baja en diagonal desde lo alto y luego rueda (el alfil va en diagonal).
 * - **Dama**: una joya rápida en arco.
 * - **Rey**: su corona, grande y despacio.
 */
export const SHOTS: Record<RunnerPieceKind, ShotShape> = {
  pawn: { size: 5, extraSpeed: 30, launchY: 16, launchVy: 90, bounce: 0.35, minBounceVy: 30 },
  rook: { size: 7, extraSpeed: 75, launchY: 4, launchVy: 0, bounce: 0, minBounceVy: 30 },
  knight: { size: 7, extraSpeed: 20, launchY: 26, launchVy: 230, bounce: 0.55, minBounceVy: 40 },
  bishop: { size: 6, extraSpeed: 55, launchY: 70, launchVy: -60, bounce: 0.25, minBounceVy: 30 },
  queen: { size: 6, extraSpeed: 50, launchY: 24, launchVy: 170, bounce: 0.45, minBounceVy: 30 },
  king: { size: 8, extraSpeed: 15, launchY: 30, launchVy: 140, bounce: 0.3, minBounceVy: 30 },
};
/** Lo de siempre: la piedrita del peón. */
export const SHOT = SHOTS.pawn;
/**
 * Lo que tiran las piezas se dibuja (y choca) a este múltiplo de su `size`: a tamaño 1 eran bolitas de 5 a 8 px que casi no se veían.
 * El dibujo de cada uno se hace a su `size` y se amplía.
 */
export const SHOT_SCALE = 2;
/** El lado (px lógicos) de lo que tira una pieza, ya ampliado: el de su dibujo y su caja de choque. */
export const shotSize = (kind: RunnerPieceKind): number => SHOTS[kind].size * SHOT_SCALE;

/** Con una puerta al final: píxeles entre lo último que sale (la última pieza o tramo) y la puerta, y lo que se acerca el perrito antes de pararse. */
export const DOOR_GAP = 230;
export const DOOR_STOP = 2;

/** Antes del primer obstáculo, para que dé tiempo a ver la pantalla y entender el control. */
export const FIRST_GAP = 170;

/** Piezas distintas como máximo que salen de un ejercicio: más sería un castigo, no un reto. */
export const MAX_OBSTACLES = 8;

/**
 * Cuánto dura una carrera, más o menos: lo justo para entrar en materia antes del ejercicio sin cansar. Crece un poco
 * con el nivel (a más nivel se va más rápido, y la carrera tiene que seguir durando). Se reparte en oleadas con
 * respiros de galletas entre ellas.
 */
export const RUN_SECONDS = { base: 25, perLevel: 0.35 } as const;
/** Segundos de calma (con galletas) tras cada oleada menos la última. */
export const REST_SECONDS = 2.4;
/** Piezas por oleada como máximo, y oleadas por carrera. */
export const MAX_WAVES = 3;
/** Copias como máximo de una misma pieza. */
export const MAX_PER_KIND = 2;

/** El menor hueco posible entre piezas (s): el vuelo de un salto (0,78 s) y un respiro para volver a tocar. */
export const MIN_GAP_FLOOR = 0.95;

/**
 * **Temporal, para probar:** con `true` todos los puntos del mapa se pueden tocar y jugar aunque estén bloqueados, sin preguntar antes de
 * entrar (el mapa los sigue dibujando con su estado real). Hay que volver a ponerlo en `false` antes de publicar.
 */
export const UNLOCK_ALL_LEVELS = true;

/** Nivel a partir del cual el juego ya no se acelera más (el capítulo 20 de la primera ronda; después, solo cambian el ELO y las falanges). */
export const MAX_LEVEL = 20;
/** Hasta este nivel la dificultad sube a ritmo completo; de ahí al máximo, a la mitad (no se vuelve injugable). */
export const FAST_LEVELS = 10;

/**
 * Lo difícil que es una carrera. Sube con el nivel (un ejercicio resuelto = un nivel más) y también
 * dentro de la carrera: el suelo arranca en `startSpeed` y llega a `endSpeed` con la última pieza.
 * El ritmo no es un metrónomo: cada pieza lleva su propio hueco entre `minGapTime` y `maxGapTime`.
 */
export interface RunnerDifficulty {
  level: number;
  /** Velocidad del suelo (px/s) al empezar la carrera. */
  startSpeed: number;
  /** Velocidad del suelo con la última pieza. */
  endSpeed: number;
  /** Menor hueco entre piezas, en segundos de carrera (aterrizar y volver a saltar). */
  minGapTime: number;
  /** Mayor hueco entre piezas, en segundos de carrera. */
  maxGapTime: number;
}

/**
 * La dificultad de un nivel. Admite niveles con decimales: dentro de un capítulo la dificultad sube ejercicio a
 * ejercicio (el nivel 2,6 está a medio camino entre el 2 y el 3).
 */
export function difficultyForLevel(level: number): RunnerDifficulty {
  const capped = Math.min(Math.max(Number.isFinite(level) ? level : 1, 1), MAX_LEVEL);
  const raw = capped - 1;
  const step = Math.min(raw, FAST_LEVELS - 1) + Math.max(raw - (FAST_LEVELS - 1), 0) * 0.5;
  const startSpeed = RUNNER_PHYSICS.speed + 6 * step;
  return {
    level: Math.floor(capped),
    startSpeed,
    endSpeed: startSpeed + 22 + 3 * step,
    minGapTime: Math.max(MIN_GAP_FLOOR, 1.12 - 0.02 * step),
    maxGapTime: Math.max(MIN_GAP_FLOOR, 1.12 - 0.02 * step) + 0.85 - 0.015 * step,
  };
}

/** Galleta de ChessColate: lado de su caja y alturas a las que se colocan. */
export const COOKIE_SIZE = 9;
/** Sobre una pieza: hay que saltar bien para cogerlas. */
export const COOKIE_ARC_Y = 40;
/** Sobre una falange: solo llega con el doble salto. */
export const COOKIE_HIGH_Y = 100;
/**
 * Un salto perfecto: la pieza pasa justo cuando el perrito está en lo más alto (a esta fracción de la altura máxima o más).
 * Da galletas de más; es lo que premia dominar el ritmo, no solo sobrevivir.
 */
export const PERFECT_RATIO = 0.95;
export const PERFECT_COOKIES = 3;
/** La estrella: segundos que dura, altura a la que flota y galletas que da cada pieza que arrolla. */
export const STAR_SECONDS = 6;
/**
 * Con la estrella la carrera se acelera: el suelo corre esto más (y la música, el mismo factor, `RunnerMusicService`). En los últimos
 * `STAR_SLOWDOWN` segundos vuelve poco a poco a su velocidad, para que al apagarse no se llegue a lo siguiente embalado y sin poder.
 */
export const STAR_SPEEDUP = 1.3;
export const STAR_SLOWDOWN = 1.2;
export const STAR_Y = 50;
export const SMASH_COOKIES = 2;
/**
 * Lo que vale cada pieza de ajedrez (el valor clásico: peón 1, caballo y alfil 3, torre 5, dama 9; el rey, que no se cuenta, 4). Con la
 * estrella, arrollar una pieza da su valor por `SMASH_PER_POINT` galletas (una falange, por cada pieza): así compensa ir a por las piezas
 * en vez de solo a por las galletas del camino, y las grandes valen más.
 */
export const PIECE_VALUE: Readonly<Record<RunnerPieceKind, number>> = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 4 };
export const SMASH_PER_POINT = 3;
/** Las galletas que da arrollar con la estrella `count` piezas de este tipo (o lo que tira una de ellas). */
export const smashCookies = (kind: RunnerPieceKind, count = 1): number => PIECE_VALUE[kind] * SMASH_PER_POINT * Math.max(1, count);
/** Galletas (de las que llevan hacia el siguiente corazón) que se pierden como máximo con cada choque: salen volando. */
export const SCATTER_COOKIES = 8;
/** Cuántas galletas devuelven un corazón. */
export const COOKIES_PER_HEART = 60;

/** Reglas de una partida: 3 corazones (uno por choque) y 3 ejercicios fallidos; con cualquiera de los dos a cero se acaba. */
export const MAX_HEARTS = 3;
export const MAX_STRIKES = 3;
