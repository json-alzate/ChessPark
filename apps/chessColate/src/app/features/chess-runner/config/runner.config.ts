import { RunnerPieceKind, RunnerShot, ShotStyleId } from '../models/runner.model';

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
 * Cómo se mueve cada pieza sin poder. Todas llegan al perrito a la hora prevista (la de una pieza quieta): lo que cambia es lo que se ve
 * venir, no cuándo hay que saltar. (El caballo y la dama ya no dan un salto en L de adorno al acercarse: un gesto que no cambia nada
 * confunde; lo que hacen las piezas de verdad son sus poderes, `PIECE_MOVES`.)
 * - `slide`: multiplica lo rápido que se acerca (la torre se desliza y aparece de golpe).
 * - `lift`: lo que flota sobre el suelo (el alfil vuela bajo y pide el salto alto).
 */
export const PIECE_BEHAVIOR: Record<RunnerPieceKind, { slide: number; lift: number }> = {
  pawn: { slide: 1, lift: 0 },
  rook: { slide: 1.5, lift: 0 },
  bishop: { slide: 1, lift: 8 },
  knight: { slide: 1, lift: 0 },
  queen: { slide: 1.3, lift: 0 },
  king: { slide: 1, lift: 0 },
};

/** Las que se deslizan no forman falange: pasan tan rápido que no obligarían al doble salto. */
export const WALL_KINDS: readonly RunnerPieceKind[] = ['pawn', 'bishop', 'knight', 'king'];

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

/**
 * Cómo es y cómo se mueve lo que tiran los jefes y lo que rueda o cae en el mundo. Cada uno pide leerlo de una forma distinta:
 * - `hop`: bota sin parar a la misma altura (la zanahoria del Conejo): se salta cuando está abajo o se pasa por debajo cuando está arriba.
 * - `rest`: al tocar el suelo se queda quieto en él (la cáscara del Mono, la estalactita clavada): un obstáculo que aparece.
 * - `float`: vuela recto a su altura, sin caer (el plátano alto del Mono): **no** hay que saltar, se pasa por debajo.
 * - `pop`: rueda y, a `dist` px del personaje, salta hacia arriba en L (la herradura dorada del Caballo): tampoco hay que saltar.
 * - `stomp`: se puede pisar cayendo encima (el caparazón de la Tortuga): lo rompe, rebota alto y da galletas.
 * - `hang`: cuelga en lo alto (o lo lanzaron al cielo) y cae al acercarse el personaje, con su sombra de aviso; al aterrizar corre
 *   `landSpeed` px/s hacia él.
 * - `feint`: amaga (el plátano bumerán del Mono): viene, a `dist` px del personaje se da la vuelta y se aleja `back` s a `away` px/s, y
 *   luego vuelve de verdad, más deprisa (`comeback`). Hay que saltarlo **a la vuelta**, no a la primera.
 * - `dropAt`: vuela alto (`float`) y a `dropAt` px del personaje cae al suelo en L (la herradura roja del Caballo): se salta, pero tarde.
 * - `pulse`: un géiser en el suelo que sube `up` s (alto como `h`: solo lo pasa el doble salto) y baja `down` s (un charco: se pasa
 *   corriendo), sin parar. Con `arriveUp` llega al personaje en lo alto (lo ve hervir y brotar ~0,8 s antes: da tiempo al doble salto);
 *   sin él, llega en el charco (lo ve alto y parpadeando, y se desploma ~0,3 s antes: quieto). En el móvil se ve ~1 s antes de llegar.
 * - `spring`: un resorte en el suelo (el de Boing): quien lo pisa sale lanzado muy alto (`SPRING.velocity`), sin tocar nada. No hace daño.
 */
export interface ShotStyle {
  /** La caja de choque (px lógicos). */
  w: number;
  h: number;
  /** Lo que corre además del suelo (negativo: más despacio que el suelo). */
  extraSpeed: number;
  launchY: number;
  launchVy: number;
  bounce: number;
  minBounceVy: number;
  hop?: number;
  /**
   * Con `hop`: en qué punto del bote llega al perrito (el jefe lo tira con el impulso justo): `apex`, en lo alto (pasa por encima: no hay
   * que saltar), o `land`, tocando el suelo (se salta como algo bajo). Así se lee de lejos qué hacer.
   */
  hopAt?: 'apex' | 'land';
  rest?: boolean;
  float?: boolean;
  pop?: { dist: number; vy: number };
  stomp?: boolean;
  hang?: boolean;
  landSpeed?: number;
  feint?: { dist: number; back: number; away: number; comeback: number };
  dropAt?: number;
  pulse?: { up: number; down: number; arriveUp: boolean };
  spring?: boolean;
}

export const SHOT_STYLES: Readonly<Record<ShotStyleId, ShotStyle>> = {
  // La Ardilla: la bellota cae (su sombra avisa) y rueda despacio, sin botar
  acornRain: { w: 10, h: 10, extraSpeed: 0, launchY: 118, launchVy: 0, bounce: 0, minBounceVy: 0, hang: true, landSpeed: 18 },
  carrotHop: { w: 14, h: 10, extraSpeed: 20, launchY: 0, launchVy: 170, bounce: 0, minBounceVy: 0, hop: 170, hopAt: 'land' },
  carrotHopHigh: { w: 14, h: 10, extraSpeed: 20, launchY: 0, launchVy: 290, bounce: 0, minBounceVy: 0, hop: 290, hopAt: 'apex' },
  peel: { w: 14, h: 6, extraSpeed: -90, launchY: 20, launchVy: 90, bounce: 0, minBounceVy: 0, rest: true },
  bananaHigh: { w: 14, h: 10, extraSpeed: 40, launchY: 36, launchVy: 0, bounce: 0, minBounceVy: 0, float: true },
  shoeRoll: { w: 13, h: 12, extraSpeed: 35, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0 },
  shoeL: { w: 13, h: 12, extraSpeed: 30, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0, pop: { dist: 64, vy: 300 } },
  stompWave: { w: 30, h: 9, extraSpeed: 55, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0, float: true },
  // La Ardilla: el tronco que tira con su catapulta cae de pie y se queda clavado, alto: un salto en su punto o el doble (su sombra es grande).
  // Con 66 px pedía un doble salto tan exacto que casi nadie lo pasaba, y es el primer jefe
  trunkDrop: { w: 10, h: 44, extraSpeed: 0, launchY: 118, launchVy: 0, bounce: 0, minBounceVy: 0, hang: true, rest: true },
  // El Mono: el plátano bumerán amaga a ras de suelo: viene, se da la vuelta ya delante del personaje, se aleja y vuelve más rápido. Quien
  // salta al amague aterriza justo cuando vuelve (lo salva el doble salto, que alarga el vuelo); quien espera, lo salta a la vuelta
  boomerang: { w: 14, h: 10, extraSpeed: 30, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0, float: true, feint: { dist: 42, back: 0.4, away: 80, comeback: 70 } },
  // El Mono: el coco que suelta su platanoneta rueda más deprisa que el suelo: llega antes de lo que parece
  coconutRoll: { w: 12, h: 12, extraSpeed: 70, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0 },
  // El Caballo: la herradura roja llega alta (no se salta) y a 66 px cae en L al suelo (entonces sí: se salta tarde)
  shoeDrop: { w: 13, h: 12, extraSpeed: 30, launchY: 34, launchVy: 0, bounce: 0, minBounceVy: 0, float: true, dropAt: 66 },
  // El Elefante: chorros de agua por la trompa. El bajo corre largo por el suelo (un salto justo cuando llega, ni antes ni después). El
  // alto es un **torrente** grueso que pasa a la altura de la cabeza (de 27 a 61 px): quieto por debajo se pasa (el personaje mide 24),
  // pero un salto normal se mete en él (su cima, 62 px, no lo libra a tiempo); solo el doble salto lo pasa por encima. Antes era un
  // chorro fino a 30 px que se pasaba igual saltando que quieto
  waterLow: { w: 56, h: 9, extraSpeed: 60, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0, float: true },
  waterHigh: { w: 40, h: 34, extraSpeed: 60, launchY: 27, launchVy: 0, bounce: 0, minBounceVy: 0, float: true },
  // El géiser de la bañera: sube y baja; alto (70 px) solo lo pasa el doble salto, bajo es un charco que se cruza corriendo. El que hierve
  // va a brotar (doble salto); el alto que parpadea se va a desplomar (quieto)
  geyser: { w: 14, h: 70, extraSpeed: 0, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0, rest: true, pulse: { up: 1.6, down: 0.6, arriveUp: true } },
  geyserLull: { w: 14, h: 70, extraSpeed: 0, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0, rest: true, pulse: { up: 1.6, down: 0.6, arriveUp: false } },
  // Boing: su resorte de hojalata se queda en el suelo; quien lo pisa sale lanzado por encima del montón de zanahorias que viene detrás
  // (80 px: con un salto normal no se pasa; con el doble, justo)
  carrotSpring: { w: 16, h: 6, extraSpeed: 0, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0, rest: true, spring: true },
  carrotStack: { w: 14, h: 80, extraSpeed: 0, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0, rest: true },
  // La Tortuga: el caparazón con pinchos no se pisa (se salta limpio)
  shellSpiky: { w: 16, h: 13, extraSpeed: 25, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0 },
  doughDrop: { w: 12, h: 12, extraSpeed: 0, launchY: 118, launchVy: 0, bounce: 0, minBounceVy: 0, hang: true, rest: true },
  shell: { w: 16, h: 12, extraSpeed: 15, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0, stomp: true },
  shellFast: { w: 16, h: 12, extraSpeed: 50, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0, stomp: true },
  shadowPawn: { w: 12, h: 16, extraSpeed: 30, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0 },
  shadowDrop: { w: 12, h: 14, extraSpeed: 0, launchY: 118, launchVy: 0, bounce: 0, minBounceVy: 0, hang: true, rest: true },
  log: { w: 18, h: 13, extraSpeed: 40, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0 },
  boulder: { w: 18, h: 18, extraSpeed: 55, launchY: 0, launchVy: 150, bounce: 0.55, minBounceVy: 70 },
  barrel: { w: 16, h: 16, extraSpeed: 55, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0 },
  pinecone: { w: 10, h: 10, extraSpeed: 0, launchY: 112, launchVy: 0, bounce: 0.3, minBounceVy: 40, hang: true, landSpeed: 14 },
  coconut: { w: 12, h: 12, extraSpeed: 0, launchY: 118, launchVy: 0, bounce: 0.4, minBounceVy: 40, hang: true, landSpeed: 24 },
  stalactite: { w: 10, h: 16, extraSpeed: 0, launchY: 112, launchVy: 0, bounce: 0, minBounceVy: 0, hang: true, rest: true },
  icicle: { w: 8, h: 14, extraSpeed: 0, launchY: 112, launchVy: 0, bounce: 0, minBounceVy: 0, hang: true, rest: true },
  // Lo que vuela a ras de suelo (un salto), a media altura (si saltas, chocas: se pasa por debajo) y la bandada, una columna de pájaros
  // que solo pasa el doble salto. La rama baja no se mueve: también se pasa por debajo. La estampida corre rápida por el suelo.
  birdLow: { w: 14, h: 10, extraSpeed: 30, launchY: 3, launchVy: 0, bounce: 0, minBounceVy: 0, float: true },
  birdMid: { w: 14, h: 10, extraSpeed: 30, launchY: 30, launchVy: 0, bounce: 0, minBounceVy: 0, float: true },
  flock: { w: 14, h: 60, extraSpeed: 25, launchY: 3, launchVy: 0, bounce: 0, minBounceVy: 0, float: true },
  branch: { w: 34, h: 10, extraSpeed: 0, launchY: 28, launchVy: 0, bounce: 0, minBounceVy: 0, float: true },
  stampede: { w: 18, h: 14, extraSpeed: 70, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0 },
  // Lo de cada zona, quieto en el suelo (va con él): la valla baja se salta; la alta y el termitero (más altos que la cima de un salto,
  // `TALL_HEIGHT`) piden el doble salto. La reja cuelga, cae al acercarse el personaje (cadenas y sombra de aviso) y se queda: se salta
  gate: { w: 14, h: 26, extraSpeed: 0, launchY: 112, launchVy: 0, bounce: 0, minBounceVy: 0, hang: true, rest: true },
  fence: { w: 8, h: 20, extraSpeed: 0, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0 },
  fenceHigh: { w: 8, h: 66, extraSpeed: 0, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0 },
  mound: { w: 18, h: 66, extraSpeed: 0, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0 },
  // Las balas de la torre cañonera: la baja rueda deprisa (se salta); la alta vuela recta a media altura (no se salta: se pasa por debajo)
  cannonLow: { w: 10, h: 10, extraSpeed: 70, launchY: 0, launchVy: 0, bounce: 0, minBounceVy: 0 },
  cannonHigh: { w: 10, h: 10, extraSpeed: 70, launchY: 30, launchVy: 0, bounce: 0, minBounceVy: 0, float: true },
};

/**
 * Lo que solo pasa el doble salto: la cima de un salto normal es ~62 px (`RUNNER_PHYSICS.jumpVelocity`) y la del doble, ~107. La torre que
 * crece, la valla alta y el termitero llegan a esta altura.
 */
export const TALL_HEIGHT = 66;

/**
 * Cómo se mueve cada poder (`PieceMove`), en segundos de llegada `τ` (lo que le falta a una pieza quieta para llegar al perrito). En el
 * móvil el lienzo es estrecho (190–260 px lógicos) y una pieza se ve menos de un segundo antes de llegar: por eso **el aviso sale en cuanto
 * asoma** y lo que hace pasa entre 0,95 y 0,45 s, cuando aún da tiempo a cambiar el salto.
 * - `march`: se echa hacia delante hasta `at` s y entonces avanza dos casillas de golpe (`time` s, saltito de `hop` px): llega `ahead` s
 *   **antes** que una pieza quieta. La pieza de antes le deja ese tanto más de hueco, así que el ritmo no se aprieta: lo que cambia es que
 *   hay que saltar antes de lo que parece.
 * - `tower`: tiembla y de `from` a `to` s le crecen ladrillos debajo hasta `TALL_HEIGHT`: **doble salto**. La de antes le deja `leadIn` s
 *   más (el doble salto sale antes) y tras ella hay hueco para aterrizar (`WALL_RECOVERY`).
 * - `hop`: se agacha desde `crouch` s y salta `height` px, en lo alto justo al llegar (de `half` s antes a `half` s después): no se salta.
 * - `leap`: hasta `from` s está en el cielo, `dy` px arriba y `dx` px más lejos; baja en diagonal (cada vez más deprisa) y aterriza a `to` s
 *   en su sitio. Su sombra en el suelo marca dónde.
 * - `step`: se tambalea hasta `at` s y entonces se aparta (`time` s, con un saltito de `hop` px): llega `delay` s más tarde.
 */
export const PIECE_MOVES = {
  march: { at: 0.75, time: 0.14, ahead: 0.18, hop: 8 },
  tower: { from: 0.95, to: 0.62, leadIn: 0.25 },
  hop: { crouch: 0.95, half: 0.42, height: 44 },
  leap: { from: 1.1, to: 0.5, dx: 14, dy: 90 },
  step: { at: 0.62, time: 0.16, hop: 9, delay: 0.32 },
} as const;

/** La caja de choque de lo que se tira: la de su estilo o, si no lleva, la cuadrada de su pieza. */
export function shotDims(shot: Pick<RunnerShot, 'kind' | 'style'>): { w: number; h: number } {
  if (shot.style) {
    const style = SHOT_STYLES[shot.style];
    return { w: style.w, h: style.h };
  }
  const side = shotSize(shot.kind);
  return { w: side, h: side };
}

/** Lo que cuelga toca el suelo esto antes de que llegue el personaje: lo ve caer y aún le da tiempo a saltarlo. */
export const DROP_LEAD = 0.75;
/** Galletas por pisar un caparazón. */
export const STOMP_COOKIES = 3;
/** El rebote al pisar un caparazón (px/s hacia arriba): un saltito de ~0,3 s, para que pisar dure como saltar por encima y no se llegue tarde al siguiente. */
export const STOMP_BOUNCE = 130;

/** Una cosa de una andanada del jefe: qué es y cuántos segundos después de la primera llega (el compás). */
export interface BossShot {
  style: ShotStyleId;
  after?: number;
}

/** Una ronda del ataque de un jefe: las andanadas que tira por turno (en ciclo) y los segundos que espera entre una y otra. */
export interface BossRound {
  every: number;
  volleys: readonly (readonly BossShot[])[];
}

const one = (style: ShotStyleId, after = 0): BossShot => ({ style, after });

/**
 * El ataque de cada jefe (id de `bosses.json`), ronda a ronda (cada puerta de su examen es una ronda): **cada uno se juega distinto** y en
 * cada ronda le da una vuelta. Las distancias van en segundos de llegada, así que el compás es el mismo a cualquier velocidad (1,2 a 1,4 s:
 * aterrizar y volver a saltar con calma). En la batalla el jefe tira **en el compás de las piezas** (`bossBattle`): tras cada pieza, o cada
 * dos o tres si su andanada trae dos o tres cosas, lo suyo llega en el hueco donde iría la siguiente. `every` es el respiro entre andanadas
 * cuando tira por su cuenta (Antirex en los tramos de su guarida).
 * - **Ardilla** (Bosque) — *mira la sombra*: bellotas que caen y ruedan sin botar (salto) y el **tronco** que cae de pie y se queda
 *   clavado, alto (un salto en su punto o el doble; su sombra es grande).
 * - **Conejo** (Pradera) — *el bote*: zanahorias que botan: las bajas llegan tocando el suelo (se saltan) y las altas, en lo alto del bote
 *   (se pasa por debajo, sin saltar). Y **su resorte**: pisarlo lanza por encima del montón de zanahorias que viene detrás (hay que dejarse
 *   llevar: quien salta antes se lo pierde y solo le queda el doble salto).
 * - **Mono** (Selva) — *el amague*: el **plátano bumerán** viene, se da la vuelta delante del personaje y vuelve más rápido (se salta a la
 *   vuelta, no a la primera), las cáscaras que se quedan en el suelo (en hilera: un salto largo y justo) y el **coco** que rueda deprisa.
 *
 * Cada jefe sube ronda a ronda: la 1 enseña sus cosas por separado, la 2 y la 3 las juntan de dos en dos, cada vez más pegadas, y la 4 y la
 * 5 de tres en tres, mezcladas. De jefe en jefe los huecos dentro de una andanada se acortan.
 * - **Caballo** (Cañón) — *la L*: herraduras que cambian de altura en L: la dorada sube (no se salta) y la roja baja (se salta tarde); la
 *   gris rueda.
 * - **Elefante** (Sabana) — *el agua*: el chorro bajo es largo (un salto justo a tiempo); el **torrente** alto pasa a la altura de la
 *   cabeza (quieto, o el doble salto: un salto normal choca); y el **géiser** sube y baja (en lo alto, doble salto; en el charco, nada).
 * - **Tortuga** (Pantano) — *písala*: caparazones que se pisan para rebotar (y dan galletas), lentos y rápidos, y los de **pinchos**, que no.
 * - **Rey** (la guarida): peones de sombra y lo más difícil de cada jefe, cada vez más mezclado.
 */
export const BOSS_ATTACKS: Readonly<Record<string, readonly BossRound[]>> = {
  // El primer jefe, el más amable: una cosa por turno hasta la tercera ronda
  ardilla: [
    { every: 2.4, volleys: [[one('acornRain')]] },
    { every: 2.6, volleys: [[one('acornRain')], [one('trunkDrop')]] },
    { every: 2.8, volleys: [[one('acornRain'), one('acornRain', 1.25)], [one('trunkDrop')]] },
    { every: 2.8, volleys: [[one('trunkDrop'), one('acornRain', 1.4)], [one('acornRain'), one('trunkDrop', 1.4)]] },
    { every: 3.8, volleys: [[one('acornRain'), one('trunkDrop', 1.4), one('acornRain', 2.65)]] },
  ],
  // Lo alto y lo bajo cada vez más pegado (quieto mientras pasa la alta y enseguida, a saltar la baja) y, desde la segunda ronda, el
  // resorte: pisarlo lanza por encima del montón de zanahorias que llega 0,45 s después (el vuelo del resorte lo libra de 0,29 a 0,67 s)
  conejo: [
    { every: 2.2, volleys: [[one('carrotHop')], [one('carrotHopHigh')]] },
    { every: 2.2, volleys: [[one('carrotHop'), one('carrotHop', 1.15)], [one('carrotSpring'), one('carrotStack', 0.45)], [one('carrotHopHigh'), one('carrotHop', 1.0)]] },
    { every: 2.4, volleys: [[one('carrotHopHigh'), one('carrotHop', 0.9)], [one('carrotSpring'), one('carrotStack', 0.45), one('carrotHop', 1.9)], [one('carrotHop'), one('carrotHopHigh', 1.15)]] },
    { every: 3, volleys: [[one('carrotHop'), one('carrotHopHigh', 1.15), one('carrotHop', 2.05)], [one('carrotHop'), one('carrotSpring', 1.1), one('carrotStack', 1.55)], [one('carrotHopHigh'), one('carrotHop', 0.9), one('carrotHop', 2.0)]] },
    { every: 3, volleys: [[one('carrotHopHigh'), one('carrotHop', 0.85), one('carrotHopHigh', 1.95)], [one('carrotSpring'), one('carrotStack', 0.45), one('carrotHopHigh', 1.7)], [one('carrotHop'), one('carrotHop', 1.05), one('carrotHopHigh', 2.15)]] },
  ],
  // Lo que va soltando la platanoneta: cáscaras en hilera (un salto largo o dos), el coco que rueda deprisa y el bumerán que amaga
  mono: [
    { every: 2.1, volleys: [[one('boomerang')], [one('peel')]] },
    { every: 2.2, volleys: [[one('peel'), one('peel', 0.3)], [one('boomerang')]] },
    { every: 2.4, volleys: [[one('coconutRoll'), one('peel', 1.0)], [one('boomerang'), one('peel', 1.0)]] },
    { every: 3, volleys: [[one('peel'), one('peel', 0.3), one('boomerang', 1.35)], [one('coconutRoll'), one('coconutRoll', 1.0), one('peel', 2.0)]] },
    { every: 3, volleys: [[one('boomerang'), one('peel', 1.0), one('peel', 1.3)], [one('coconutRoll'), one('boomerang', 1.0), one('coconutRoll', 2.0)]] },
  ],
  // La herradura de cada color pide otra cosa, y cada vez más pegadas
  caballo: [
    { every: 1.9, volleys: [[one('shoeRoll')], [one('shoeL')]] },
    { every: 2, volleys: [[one('shoeDrop')], [one('shoeRoll'), one('shoeL', 0.8)]] },
    { every: 2.2, volleys: [[one('shoeL'), one('shoeRoll', 0.7)], [one('shoeDrop'), one('shoeRoll', 0.95)]] },
    { every: 3, volleys: [[one('shoeRoll'), one('shoeDrop', 1.0), one('shoeL', 1.85)], [one('shoeL'), one('shoeRoll', 0.7), one('shoeDrop', 1.7)]] },
    { every: 3, volleys: [[one('shoeDrop'), one('shoeL', 0.85), one('shoeRoll', 1.55)], [one('shoeRoll'), one('shoeRoll', 1.0), one('shoeDrop', 2.0)]] },
  ],
  // Tres cosas que se leen distinto: el chorro bajo (salto justo), el torrente alto (quieto, o el doble salto) y el géiser que sube y baja
  // (en lo alto, doble salto; en el charco, nada). Tras un doble salto (1,23 s en el aire) lo siguiente llega con tiempo de aterrizar
  elefante: [
    { every: 2, volleys: [[one('waterLow')], [one('waterHigh')]] },
    { every: 2.2, volleys: [[one('geyser')], [one('waterHigh'), one('waterLow', 1.1)], [one('geyserLull'), one('waterLow', 0.95)]] },
    { every: 2.4, volleys: [[one('waterLow'), one('geyser', 1.35)], [one('waterHigh'), one('geyser', 1.4)], [one('geyser'), one('waterLow', 1.6)]] },
    { every: 3, volleys: [[one('waterLow'), one('waterHigh', 1.3), one('geyser', 2.6)], [one('geyserLull'), one('waterLow', 0.9), one('geyser', 2.4)]] },
    { every: 3, volleys: [[one('waterHigh'), one('waterLow', 1.05), one('geyser', 2.5)], [one('geyser'), one('waterHigh', 1.7), one('waterLow', 2.8)]] },
  ],
  // Pisar en cadena: dos caparazones pegados se pisan uno tras otro (el rebote del primero deja encima del segundo)
  tortuga: [
    { every: 2, volleys: [[one('shell')], [one('shellSpiky')]] },
    { every: 2.2, volleys: [[one('shell'), one('shellSpiky', 1.1)], [one('shellFast')]] },
    { every: 2.4, volleys: [[one('shellSpiky'), one('shellFast', 1.05)], [one('shell'), one('shell', 0.55)]] },
    { every: 3, volleys: [[one('shellFast'), one('shellSpiky', 1.0), one('shell', 1.9)], [one('shell'), one('shell', 0.55), one('shellSpiky', 1.55)]] },
    { every: 3, volleys: [[one('shellSpiky'), one('shellFast', 0.95), one('shellSpiky', 1.9)], [one('shell'), one('shell', 0.55), one('shellFast', 1.5)]] },
  ],
  // Antirex imita, en sombra, lo más difícil de los seis jefes: el examen final repasa todas las batallas
  rey: [
    { every: 2.4, volleys: [[one('shadowPawn'), one('shadowPawn', 1.3)], [one('acornRain'), one('carrotHopHigh', 1.3)]] },
    { every: 2.6, volleys: [[one('boomerang'), one('peel', 1.3)], [one('shoeDrop'), one('shoeL', 1.3)], [one('geyser'), one('shadowPawn', 1.6)]] },
    { every: 3.6, volleys: [[one('waterLow'), one('shellSpiky', 1.4), one('trunkDrop', 2.9)], [one('shadowPawn'), one('waterHigh', 1.3), one('boomerang', 2.6)]] },
  ],
};


/**
 * Juego limpio en la batalla: el jefe y las piezas del ejercicio se turnan. Lo que tira el jefe nunca llega a menos de `apart` segundos
 * de una pieza (ni siquiera a la vez: `together` −1), contando las que pasaron hace menos de `behind` (el perrito puede seguir en el aire).
 * Mientras el jefe coge impulso no salen piezas y él aguanta el tiro (hasta `BOSS_HOLD_MAX` s) hasta que pasan las que hay; luego la
 * pieza siguiente espera a que pase lo tirado.
 */
export const BOSS_CLEARANCE = { together: -1, apart: 1.45, behind: 0.8 } as const;
export const BOSS_HOLD_MAX = 6;

/** La ronda de un jefe (la última se repite si hay más puertas que rondas); sin ataque propio, `null` (tira lo de siempre). */
export function bossRound(boss: string, round: number): BossRound | null {
  const rounds = BOSS_ATTACKS[boss];
  return rounds ? rounds[Math.min(Math.max(0, round), rounds.length - 1)] : null;
}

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
export const UNLOCK_ALL_LEVELS = false;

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
