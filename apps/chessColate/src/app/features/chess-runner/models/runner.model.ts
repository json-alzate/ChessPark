/**
 * Chess Runner: un minijuego previo al ejercicio. El perrito corre y, con un toque, salta las piezas del
 * ejercicio como obstáculos; al superarlas aparece el tablero. La simulación es pura (sin canvas ni reloj) y
 * trabaja en píxeles lógicos: el lienzo los escala por un entero.
 */

import { RunnerModifiers } from '../config/runner-powers';
import { RunnerDifficulty } from '../config/runner.config';

export type RunnerPieceKind = 'pawn' | 'rook' | 'bishop' | 'knight' | 'queen' | 'king';
export type RunnerPieceColor = 'w' | 'b';

/**
 * Un tramo del camino que no es una pieza: lo que llena el espacio entre la salida y la antesala de un nivel
 * (`levels/`). Una entrada de la cola con `span` no es un obstáculo: `kind` y `color` no cuentan.
 * - `hole`: un vacío en el suelo de `width` píxeles, con un arco de galletas encima que marca el salto;
 * - `cookies`: una cinta de galletas de `seconds` segundos, a ras de suelo; `star` pone la estrella en medio;
 * - `platform`: una plataforma a `height` px con galletas encima, con suelo debajo; `gap` son los píxeles hasta lo siguiente;
 * - `thrower`: una pieza traviesa que llega, avisa, tira una cosa y se va; el tramo dura `seconds` segundos.
 */
export type RunnerSpan =
  | { kind: 'hole'; width: number }
  | { kind: 'cookies'; seconds: number; star?: boolean; shape?: number }
  | { kind: 'platform'; width: number; height: number; gap?: number }
  /** Una pieza de ajedrez que tira algo propio de ella (ver `SHOTS`); sin `piece`, un peón. */
  | {
      kind: 'thrower';
      seconds: number;
      piece?: RunnerPieceKind;
      boss?: string;
      stay?: boolean;
      every?: number;
      limit?: number;
      /** En la batalla con un jefe, la ronda (0, 1…): decide qué andanadas de su ataque (`BOSS_ATTACKS`) tira. */
      round?: number;
      /** Con `stay`: no tira por su cuenta, solo cuando se lo pide la cola (`volley`), por turnos con las piezas. */
      scripted?: boolean;
      /**
       * Lo que tira, por turnos (`SHOT_STYLES`), en vez de lo de su pieza: el caballo herradurero alterna la herradura que rueda (se salta)
       * con la dorada que salta en L (no se salta); la torre cañonera, la bala baja con la alta.
       */
      styles?: readonly ShotStyleId[];
      /**
       * Con `boss`: un **eco** del jefe (zona 7): una pieza de sombra tira lo de ese jefe (sus andanadas de la ronda `round`). Se dibuja la
       * pieza, no el jefe, y lo que tira es un choque normal (quita un corazón), no tumba.
       */
      echo?: boolean;
    }
  /**
   * El turno del jefe en su batalla: coge impulso y tira su siguiente andanada (`BOSS_ATTACKS`); las piezas que vienen detrás salen cuando
   * todo lo tirado ya ha pasado. No sale mientras una pieza en pantalla llegaría a destiempo de lo que va a tirar.
   */
  | { kind: 'volley' }
  /**
   * Algo que llega rodando desde la derecha por el suelo, sin nadie que lo tire (un tronco, una roca, un barril): se salta. `style` dice qué
   * es y cómo se mueve (`SHOT_STYLES`); el tramo dura `seconds` segundos.
   */
  | { kind: 'roll'; style: ShotStyleId; seconds: number }
  /** Una seta saltarina en el suelo: al pasar por encima corriendo, lanza al perrito muy alto él solo (sin tocar nada). */
  | { kind: 'spring' }
  /**
   * Un tramo armado a mano, de `width` píxeles: vacíos, plataformas, setas y galletas colocados a su distancia (`at`) del borde izquierdo
   * del tramo. Sirve para lo que una sola pieza no puede: un barranco largo con troncos encima, dos caminos (arriba con galletas, abajo con
   * vacíos), una seta que lanza a una plataforma alta…
   */
  /**
   * La bajada: un trozo de suelo de `width` px cuesta abajo. Mientras el perrito corre por él, todo pasa más deprisa (`SLOPE_SPEEDUP`). No
   * ocupa sitio: lo que venga detrás en la cola sale encima de ella.
   */
  | { kind: 'slope'; width: number }
  /** Desde aquí (cuando llega al perrito) la carrera se oscurece (`dark`, una cueva), se llena de niebla (`fog`) o se despeja (`clear`). */
  | { kind: 'shade'; shade: RunnerShade }
  | {
      kind: 'set';
      width: number;
      holes?: readonly SetHole[];
      platforms?: readonly SetPlatform[];
      springs?: readonly (number | SetSpring)[];
      cookies?: readonly SetCookie[];
      /** Lo que cuelga y cae al acercarse el personaje (estalactitas, cocos, piñas, rejas…), con su sombra de aviso. */
      drops?: readonly SetDrop[];
    };

/**
 * Un poder de una pieza del ejercicio (todas salen siempre; esto solo cambia cómo llegan). **Cada uno cambia lo que hay que hacer** y
 * **avisa antes** con un gesto propio, como el caballo que se agacha. Lo estrena un nivel y desde ahí puede volver en cualquiera de los
 * siguientes (`levels/runner-unlocks.ts`). Ver `PIECE_MOVES`:
 * - `march`: el peón se echa hacia delante («»») y avanza dos casillas de golpe: llega **antes**, hay que saltar antes;
 * - `tower`: la torre (o la dama) tiembla y le crecen ladrillos debajo: se hace tan alta que solo pasa el **doble salto**;
 * - `hop`: el caballo se agacha («!») y salta muy alto justo al llegar: **se pasa por debajo**, sin saltar;
 * - `leap`: el alfil (o la dama) cae del cielo en diagonal; su sombra marca dónde aterriza: se salta **al aterrizar**;
 * - `step`: el rey se tambalea («?») y da un paso atrás: llega **más tarde**, hay que esperar.
 */
export type PieceMove = 'march' | 'tower' | 'hop' | 'leap' | 'step';

/**
 * Cómo es y cómo se mueve algo que se tira o que rueda (ver `SHOT_STYLES` en `config/runner.config.ts`): los de las piezas siguen yendo por
 * su `kind`; estos son los de los jefes y los del mundo.
 */
export type ShotStyleId =
  // los jefes
  | 'acornRain'
  | 'carrotHop'
  | 'carrotHopHigh'
  | 'peel'
  | 'bananaHigh'
  | 'shoeRoll'
  | 'shoeL'
  | 'stompWave'
  | 'doughDrop'
  | 'shell'
  | 'shellFast'
  | 'shellSpiky'
  | 'trunkDrop'
  | 'boomerang'
  | 'coconutRoll'
  | 'shoeDrop'
  | 'waterLow'
  | 'waterHigh'
  | 'geyser'
  | 'geyserLull'
  | 'carrotSpring'
  | 'carrotStack'
  | 'shadowPawn'
  | 'shadowDrop'
  // el mundo
  | 'log'
  | 'boulder'
  | 'barrel'
  | 'pinecone'
  | 'coconut'
  | 'stalactite'
  | 'icicle'
  // los obstáculos del mundo que vuelan o cuelgan (cada zona los viste a su manera: golondrina, guacamayo, murciélago…)
  | 'birdLow'
  | 'birdMid'
  | 'flock'
  | 'branch'
  | 'stampede'
  // lo de cada zona: las vallas y la reja del Cañón (la reja cae y se queda), el termitero de la Sabana (doble salto)
  | 'fence'
  | 'fenceHigh'
  | 'gate'
  | 'mound'
  // las balas de la torre cañonera: la baja rueda (se salta), la alta vuela a media altura (no se salta)
  | 'cannonLow'
  | 'cannonHigh';

/**
 * Algo que cuelga en lo alto de un tramo armado, a `at` px de su borde: cae cuando el personaje está a punto de llegar, de forma que toque el
 * suelo `lead` segundos antes de que llegue él (por defecto, `DROP_LEAD`): una sombra en el suelo avisa de dónde.
 */
export interface SetDrop {
  at: number;
  style: ShotStyleId;
  lead?: number;
}

/**
 * Una seta de un tramo armado fuera del suelo: sobre una plataforma de su misma altura (la seta del tocón) o flotando sola (`bubble`, una
 * burbuja que, al caerle encima, lanza y revienta). Un número a secas es una seta en el suelo.
 */
export interface SetSpring {
  at: number;
  height: number;
  bubble?: boolean;
}

/**
 * Cómo se ve la carrera: normal, en una cueva oscura (solo la luz del personaje y las galletas que brillan), con niebla delante o entre
 * hierba alta (`grass`: lo que viene se ve tarde, al salir de entre las hojas).
 */
export type RunnerShade = 'clear' | 'dark' | 'fog' | 'grass';

/** Un vacío de un tramo armado. Con `double`, es un barranco pensado para el doble salto (más ancho que un salto normal y sin nada encima). */
export interface SetHole {
  at: number;
  width: number;
  double?: boolean;
}

/** Una plataforma de un tramo armado (lleva su fila de galletas encima, como todas). */
export interface SetPlatform {
  at: number;
  width: number;
  height: number;
  /** Sube y baja esos píxeles alrededor de `height` (una rama que se mece); `period` en segundos y `phase` en vueltas (0–1). */
  move?: number;
  period?: number;
  phase?: number;
  /** Se desmorona: al pisarla tiembla un momento y cae, así que hay que saltar enseguida (`CRUMBLE`). */
  crumble?: boolean;
  /** Se hunde: al pisarla baja esos píxeles por segundo (un tronco en el pantano) y, al llegar al suelo, desaparece. */
  sink?: number;
}

/** Una galleta suelta de un tramo armado, a su altura sobre el suelo: marcan el camino, como las monedas en el aire. */
export interface SetCookie {
  at: number;
  y: number;
}

export interface RunnerPiece {
  kind: RunnerPieceKind;
  color: RunnerPieceColor;
  /**
   * Cuánto hueco deja tras ella, de 0 (el menor del nivel) a 1 (el mayor): así el ritmo no es un
   * metrónomo. Sin valor, el punto medio.
   */
  beat?: number;
  /** Cuántas piezas iguales van en fila (una falange): solo se pasan con el doble salto. Sin valor, una. */
  wall?: number;
  /** Segundos de calma tras ella, con una cinta de galletas por el camino: el respiro entre una oleada y la siguiente. */
  rest?: number;
  /** Si lo lleva, la entrada es un tramo del camino (un vacío, una cinta de galletas) y no una pieza. */
  span?: RunnerSpan;
  /** Lo que hace de pronto al llegar (ver `PieceMove`); sin valor, lo de siempre de su pieza. */
  move?: PieceMove;
}

/** La puerta que espera al final de un tramo de nivel: el perrito corre hasta ella y se para; el ejercicio es su llave. */
export interface RunnerDoor {
  /** Borde izquierdo y ancho, en píxeles lógicos de pantalla. */
  x: number;
  width: number;
}

/** Un vacío en el suelo: si el perrito pisa dentro, cae. Se salta con un salto normal. */
export interface RunnerHole {
  id: number;
  /** Borde izquierdo y ancho, en píxeles lógicos de pantalla. */
  x: number;
  width: number;
  /** El perrito cayó aquí: cuesta un corazón y el suelo se recompone con unas tablas. */
  fell: boolean;
}

/** Una plataforma: se aterriza encima al caer sobre ella y se la atraviesa por debajo. */
export interface RunnerPlatform {
  id: number;
  /** Borde izquierdo y ancho, en píxeles lógicos de pantalla. */
  x: number;
  width: number;
  /** Altura de su superficie sobre el suelo (en las que se mecen, la de ahora). */
  height: number;
  /** Las que se mecen: su altura media, cuánto suben y bajan, el periodo (s), la fase (vueltas) y cuándo salieron. */
  base?: number;
  move?: number;
  period?: number;
  phase?: number;
  born?: number;
  /** Las que se desmoronan: cuándo se pisaron por primera vez y cuándo cedieron (ya no sostienen; se dibujan cayendo). */
  crumble?: boolean;
  steppedAt?: number | null;
  droppedAt?: number | null;
  /** Las que se hunden: lo que bajan por segundo desde que se pisan y la altura que tenían. */
  sink?: number;
  top?: number;
}

/**
 * Una seta saltarina: `sprungAt` es cuándo lanzó por última vez (para dibujarla aplastada un momento). Las que no están en el suelo
 * llevan su altura (`height`: sobre un tocón) y las burbujas, además, revientan al usarse (`popped`).
 */
export interface RunnerSpring {
  id: number;
  x: number;
  sprungAt: number | null;
  height?: number;
  bubble?: boolean;
  popped?: boolean;
}

/** La pieza traviesa de un tramo: no choca; llega, avisa (`wind`), tira una cosa (`toss`) y se va. */
export interface RunnerThrower {
  id: number;
  /** La pieza que es (y por eso lo que tira). */
  piece: RunnerPieceKind;
  /** En el nivel de un jefe, es el jefe (id de `bosses.json`): se dibuja él y tira lo suyo; `piece` solo decide cómo vuela. */
  boss?: string;
  /**
   * Se queda en escena toda la carrera (la batalla con el jefe): tras cada tiro espera (`wait`) `every` segundos y vuelve a tirar, hasta
   * que asoma la puerta y se va. Va contando sus tiros (`throws`) para variar cómo vuelan.
   */
  stay?: boolean;
  every?: number;
  /** Con `stay`, cuántas cosas tira antes de irse (sin valor, hasta que asoma la puerta): una ráfaga en mitad del tramo. */
  limit?: number;
  throws?: number;
  /** En la batalla con un jefe, la ronda: qué andanadas de su ataque tira. */
  round?: number;
  /** Solo tira cuando la cola se lo pide (`volley`). */
  scripted?: boolean;
  /** Lo que tira, por turnos, en vez de lo de su pieza (ver `RunnerSpan` `thrower`). */
  styles?: readonly ShotStyleId[];
  /** Un eco del jefe `boss` (ver `RunnerSpan` `thrower`): se dibuja la pieza y lo que tira no tumba. */
  echo?: boolean;
  x: number;
  phase: 'enter' | 'wind' | 'toss' | 'wait' | 'leave';
  /** Segundos que lleva en la fase. */
  timer: number;
}

/** Lo que tira una pieza: vuela en arco, rueda por el suelo y se salta. Tocarla es un choque. */
export interface RunnerShot {
  id: number;
  /** La pieza que lo tiró: decide cómo vuela y cómo se dibuja. */
  kind: RunnerPieceKind;
  /** Si lo tiró un jefe: se dibuja su proyectil (bellota, zanahoria…). */
  boss?: string;
  /** Cómo es y cómo se mueve (`SHOT_STYLES`); sin él, como lo de su pieza (`SHOTS[kind]`). */
  style?: ShotStyleId;
  x: number;
  y: number;
  vy: number;
  /** Cuelga en lo alto (se mueve con el suelo) hasta que el personaje se acerca: entonces cae. */
  hang?: boolean;
  /** Con `hang`: cuántos segundos antes de que llegue el personaje toca el suelo. */
  lead?: number;
  /** Ya tocó el suelo y se quedó quieto en él (una cáscara, una estalactita clavada). */
  resting?: boolean;
  /** La herradura en L ya dio su salto (o, la que baja en L, ya empezó a caer). */
  popped?: boolean;
  /** El plátano bumerán (`feint`): segundos que le quedan volviendo hacia el jefe; 0, ya viene de verdad; sin él, aún no amagó. */
  turn?: number;
  /** Lo que cayó de lo alto ya tocó el suelo (desde entonces rueda hacia el personaje). */
  landed?: boolean;
}

export interface RunnerObstacle {
  id: number;
  kind: RunnerPieceKind;
  color: RunnerPieceColor;
  /** El ritmo de la pieza (ver `RunnerPiece.beat`). */
  beat?: number;
  /**
   * Borde izquierdo si fuera una pieza quieta: va con el suelo y marca cuándo llega. Lo que se dibuja y
   * choca es `x`, que sale de este número y de cómo se mueve la pieza.
   */
  plan: number;
  /** Borde izquierdo del obstáculo, en píxeles lógicos de pantalla. */
  x: number;
  /** Altura de la base sobre el suelo: el alfil flota y el caballo se eleva en su salto. */
  y: number;
  /** Alto y ancho que pueden chocar (el ancho abarca toda la falange). */
  width: number;
  height: number;
  /** Piezas en fila y separación entre ellas (de izquierda a izquierda). */
  count: number;
  spacing: number;
  /** Ya lo superó el perrito. */
  cleared: boolean;
  /** Chocó con él: ya no cuenta ni estorba. */
  hit: boolean;
  /** Ya se miró cómo lo pasó el perrito (al cruzar su centro con el del perrito). */
  judged?: boolean;
  /** Lo pasó en lo más alto del salto: un salto perfecto. */
  perfect?: boolean;
  /** Lo arrolló el perrito con la estrella. */
  smashed?: boolean;
  /** Lo que hace de pronto al llegar (ver `PieceMove`); con `step`, los px que se aparta. */
  move?: PieceMove;
  stepBack?: number;
}

/** Una galleta de ChessColate suelta en el aire o en el suelo; la estrella (una por carrera) hace al perrito imparable un rato. */
export interface RunnerCookie {
  id: number;
  /** Sin valor, una galleta. */
  kind?: 'cookie' | 'star';
  /** Borde izquierdo y altura de la base sobre el suelo. */
  x: number;
  y: number;
}

export interface RunnerDog {
  /** Centro del sprite en horizontal. Fijo corriendo; avanza solo al terminar. */
  x: number;
  /** Altura de los pies sobre el suelo. */
  y: number;
  vy: number;
  /** Altura de la plataforma sobre la que está; sin valor o 0, el suelo. */
  floor?: number;
  /** La plataforma sobre la que está (su `id`): la sigue si se mece y cae con ella si se desmorona. */
  on?: number;
  /** Segundos que le quedan tropezado: no puede volver a chocar mientras tanto. */
  stumble: number;
  /** Saltos dados desde que despegó: 0 en el suelo, 1 tras el salto y 2 tras el doble. */
  jumps: number;
  /** Un segundo toque dado mientras sube: se ejecuta en la cima. */
  doubleQueued: boolean;
}

export type RunnerPhase = 'running' | 'finishing' | 'done';

/** Cómo acaba la carrera: el perrito sale corriendo de la pantalla (`exit`) o llega a una puerta y se para (`door`). */
export type RunnerGoal = 'exit' | 'door';

export interface RunnerState {
  phase: RunnerPhase;
  /** Segundos de carrera. */
  time: number;
  difficulty: RunnerDifficulty;
  /** Las reglas con los poderes del perrito. */
  mods: RunnerModifiers;
  /** Escudos que le quedan en esta carrera. */
  shields: number;
  /** Velocidad actual del suelo (px/s): sube desde `startSpeed` hacia `endSpeed` a medida que se superan piezas. */
  speed: number;
  /** Lo que ha pasado el suelo desde el principio, en píxeles (para el paralaje del fondo). */
  distance: number;
  /** Ancho visible, en píxeles lógicos. */
  width: number;
  dog: RunnerDog;
  obstacles: RunnerObstacle[];
  /** Lo que falta por salir, en orden. */
  queue: RunnerPiece[];
  /** Los vacíos que hay en el suelo. */
  holes: RunnerHole[];
  /** Las plataformas, las piezas traviesas y lo que han tirado. */
  platforms: RunnerPlatform[];
  springs: RunnerSpring[];
  /** Las bajadas del camino (ver `RunnerSpan` `slope`): con el perrito encima, el suelo corre más. */
  slopes?: { id: number; x: number; width: number }[];
  /** Cómo se ve la carrera ahora, desde cuándo (para fundirlo) y dónde cambia (marcas que aún no llegaron al perrito). */
  shade?: RunnerShade;
  shadeSince?: number;
  shadeMarks?: { x: number; shade: RunnerShade }[];
  throwers: RunnerThrower[];
  shots: RunnerShot[];
  goal: RunnerGoal;
  /** La puerta del final (con `goal: 'door'`): sale tras la última pieza y, ya en pantalla, se acerca con el suelo. */
  door: RunnerDoor | null;
  /** Las galletas que hay por el camino. */
  pickups: RunnerCookie[];
  /** Galletas cogidas en esta carrera (también las de los saltos perfectos y las piezas arrolladas). */
  cookies: number;
  /** Segundos que le quedan a la estrella: imparable, arrolla lo que toque. */
  starTime: number;
  /** La estrella de esta carrera ya salió (es una por carrera). */
  starSpawned: boolean;
  /** Carrera sin estrella: las batallas con un jefe o con el Rey (se ganan esquivando, no arrollando). */
  noStar?: boolean;
  /** Estrellas cogidas en esta carrera. */
  starsTaken: number;
  /** Piezas pasadas en lo más alto del salto. */
  perfects: number;
  /** Piezas arrolladas con la estrella. */
  smashed: number;
  /** Distancia que falta recorrer antes de sacar el siguiente obstáculo. */
  untilSpawn: number;
  nextId: number;
  /** Segundos que le quedan a un toque dado en el aire: si hay, se salta al aterrizar. */
  jumpBuffer: number;
  total: number;
  cleared: number;
  stumbles: number;
  /** Piezas superadas seguidas sin tropezar. */
  combo: number;
  bestCombo: number;
}

/** Lo que ocurrió en un paso, para que la pantalla suene y avise. */
export interface RunnerEvents {
  jumped: boolean;
  /** El segundo salto, el del aire (se ejecuta al tocar una vez más o al llegar a la cima). */
  doubleJumped: boolean;
  /** Galletas cogidas en este paso. */
  cookies: number;
  landed: boolean;
  cleared: RunnerObstacle[];
  stumbled: RunnerObstacle | null;
  /** El escudo aguantó un choque con este obstáculo (o la caída a este vacío). */
  shielded: RunnerObstacle | RunnerHole | RunnerShot | null;
  /** El perrito cayó a este vacío: cuenta como un choque. */
  fell: RunnerHole | null;
  /** Le dio lo que tiró una pieza: cuenta como un choque. */
  struck: RunnerShot | null;
  /** Le dio lo que tiró un jefe: el personaje muere, como al caer a un vacío. */
  knocked: RunnerShot | null;
  /** Una seta lo lanzó en este paso. */
  sprung: RunnerSpring | null;
  /** Cayó encima de algo que se puede pisar (el caparazón de la tortuga): lo rompe y rebota. */
  stomped: RunnerShot | null;
  /** Piezas que se acaban de pasar en lo más alto del salto. */
  perfect: RunnerObstacle[];
  /** El perrito cogió la estrella. */
  starTaken: boolean;
  /** Piezas que arrolló con la estrella en este paso. */
  smashed: RunnerObstacle[];
  /** Se le acabó la estrella. */
  starEnded: boolean;
  /** Se acabó el recorrido de obstáculos: el perrito corre hacia el tablero. */
  finishing: boolean;
  /** Salió de la pantalla: toca enseñar el ejercicio. */
  done: boolean;
}

export interface RunnerStats {
  total: number;
  stumbles: number;
  /** Sin tropezar ni una vez. */
  clean: boolean;
  durationMs: number;
  /** La mayor racha de piezas superadas sin tropezar. */
  bestCombo: number;
  /** Metros que se corrieron y galletas que se cogieron. */
  meters: number;
  cookies: number;
  /** Saltos perfectos y piezas arrolladas con la estrella. */
  perfects: number;
  smashed: number;
}

/** Un rectángulo en píxeles lógicos con el origen en el suelo (y crece hacia arriba). */
export interface RunnerBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
