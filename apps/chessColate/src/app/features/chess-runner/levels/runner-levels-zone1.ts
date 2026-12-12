import { HOLE_WIDTH } from '../config/runner.config';
import { RunnerPieceKind, RunnerSpan, SetCookie, SetHole, SetPlatform } from '../models/runner.model';

/**
 * Los tramos de la zona 1 (el Bosque), escritos a mano como los mundos de Mario: cada nivel **enseña una cosa, la pone a prueba y le da
 * una vuelta**, y el siguiente la combina con lo anterior. Sin salirse del runner: el suelo pasa solo y el único control es saltar (un
 * toque, dos para el doble salto). Lo que se añade no pide reglas nuevas: las plataformas se pisan cayendo sobre ellas, las setas lanzan
 * solas al pasar por encima y las galletas en el aire **dibujan el camino** (como las monedas de Mario). Ver `docs/personajes/NIVELES.md`
 * § «Zona 1: el Bosque». Cada tramo se midió con el banco de pruebas (`tools/runner-playtest/`): todos se pueden pasar y el margen de
 * tiempo del toque más justo baja poco a poco de un nivel al siguiente.
 *
 * Las distancias son píxeles lógicos (el suelo pasa a ~125 px/s en el Bosque; un salto normal recorre unos 95 px y sube 62; el doble, 45
 * más; la seta, unos 95 y ~120 px de largo).
 */

const cookies = (seconds: number, shape = 0, star = false): RunnerSpan => ({ kind: 'cookies', seconds, shape, ...(star ? { star } : {}) });
const hole = (width: number): RunnerSpan => ({ kind: 'hole', width });
const plat = (width: number, height: number, gap?: number): RunnerSpan => ({ kind: 'platform', width, height, ...(gap !== undefined ? { gap } : {}) });
const spring = (): RunnerSpan => ({ kind: 'spring' });
const set = (width: number, parts: { holes?: SetHole[]; platforms?: SetPlatform[]; springs?: number[]; cookies?: SetCookie[] }): RunnerSpan => ({
  kind: 'set',
  width,
  ...parts,
});
const thrower = (piece: RunnerPieceKind, seconds = 2.8): RunnerSpan => ({ kind: 'thrower', seconds, piece });

/** Velocidad con la que se calculan los arcos de galletas (la del Bosque). */
const ARC_SPEED = 126;
const GRAVITY = 820;

/**
 * Galletas a lo largo de una trayectoria: desde `at` (donde despega el perrito, en coordenadas del tramo), con la velocidad de subida
 * `vy` (320 el salto, 420 la seta), una cada `every` píxeles hasta `length`. Van a la altura del cuerpo: quien sigue el camino, las coge.
 */
function trail(at: number, vy: number, length: number, every = 16, from = 0, base = 0): SetCookie[] {
  const out: SetCookie[] = [];
  for (let dx = from; dx <= length; dx += every) {
    const t = dx / ARC_SPEED;
    const y = base + vy * t - (GRAVITY / 2) * t * t;
    if (y >= base - 2) out.push({ at: Math.round(at + dx), y: Math.round(Math.max(y, 0) + 6) });
  }
  return out;
}
const JUMP = 320;
const SPRING_VY = 395;

/**
 * Un secreto: un arco de galletas tan alto que solo se alcanza con el doble salto (el salto normal llega a 62 px y el cuerpo mide 24; estas
 * empiezan a 88). No hay que cogerlas: son el premio de quien repite el nivel y lo explora, como los bloques escondidos de Mario.
 */
const secret = (width = 90): RunnerSpan => set(width, { cookies: [0, 14, 28, 42, 56].map((at, i) => ({ at: at + 10, y: [88, 96, 100, 96, 88][i] })) });

/**
 * Huecos en ritmo, como los pozos seguidos de Mario: varios vacíos con solo `ground` píxeles de suelo entre ellos, así que hay que aterrizar
 * y volver a saltar enseguida (cada uno lleva su arco de galletas encima).
 */
function pits(widths: readonly number[], ground: number): RunnerSpan {
  const holes: SetHole[] = [];
  let at = 0;
  for (const width of widths) {
    holes.push({ at, width });
    at += width + ground;
  }
  return set(at - ground, { holes });
}

/** Lo que se corre hasta cada puerta de los puntos de la zona 1, por `zona:orden`; cada lista va en el orden de las puertas. */
export const ZONE1_TRACKS: Readonly<Record<string, readonly (readonly RunnerSpan[])[]>> = {
  /**
   * `1:2` · **Los tocones**. Estrena las plataformas: primero son un regalo (debajo hay suelo), luego un atajo sobre un vacío y al final
   * una escalera que baja a un hueco.
   */
  '1:2': [
    // 1. Dos tocones con galletas encima; por debajo se pasa sin saltar. Se aprende que se pueden pisar
    [cookies(1.4), plat(56, 26, 60), plat(56, 34), cookies(1), secret(), cookies(0.8, 1)],
    // 2. Un tocón que cubre un vacío ancho: encima se pasa tranquilo; desde el suelo hay que saltarlo justo. Luego la estrella
    [
      cookies(1.2),
      set(150, { platforms: [{ at: 0, width: 92, height: 30 }], holes: [{ at: 24, width: 58 }] }),
      cookies(2, 1, true),
      hole(HOLE_WIDTH.normal),
      cookies(1.4),
    ],
    // 3. Escalera de dos tocones y, al bajar del segundo, un vacío: o se salta desde arriba (queda un salto en el aire) o se cae
    [
      cookies(1.2),
      set(230, {
        platforms: [
          { at: 0, width: 46, height: 24 },
          { at: 64, width: 52, height: 44 },
        ],
        holes: [{ at: 130, width: HOLE_WIDTH.normal }],
        cookies: trail(118, 0, 70, 14, 0, 44),
      }),
      cookies(1.2, 2),
      hole(HOLE_WIDTH.long),
      cookies(1),
    ],
  ],

  /**
   * `1:3` · **Dos caminos** (el ataque doble: dos objetivos a la vez). Arriba, una fila de tocones con galletas; abajo, el suelo con
   * vacíos. Los dos llevan a la puerta: arriba se gana más, abajo se salta más.
   */
  '1:3': [
    // 1. Un tronco largo encima y dos saltitos debajo
    [
      cookies(1.2),
      set(300, {
        platforms: [{ at: 10, width: 230, height: 40 }],
        holes: [
          { at: 70, width: HOLE_WIDTH.normal },
          { at: 186, width: HOLE_WIDTH.normal },
        ],
      }),
      cookies(1.6, 1),
    ],
    // 2. El puente de tocones: un barranco que no se salta de una vez, con dos tocones en medio. Después la estrella
    [
      cookies(1.2),
      set(220, {
        holes: [{ at: 20, width: 170 }],
        platforms: [
          { at: 36, width: 52, height: 28 },
          { at: 120, width: 52, height: 34 },
        ],
      }),
      cookies(2.2, 1, true),
      cookies(1),
    ],
    // 3. Dos caminos sobre un barranco: arriba un tronco alto que acaba antes del final (se baja con el salto del aire); abajo, islotes
    [
      cookies(1),
      secret(),
      set(330, {
        holes: [
          { at: 40, width: 66 },
          { at: 150, width: 66 },
          { at: 250, width: HOLE_WIDTH.long },
        ],
        platforms: [{ at: 30, width: 200, height: 46 }],
        cookies: trail(230, 0, 60, 14, 0, 46),
      }),
      cookies(1.6, 2),
    ],
  ],

  /**
   * `1:5` · **Setas saltarinas** (la clavada: lo que no se puede mover). La seta lanza sola: primero sobre nada (para verla), luego por
   * encima de un barranco y al final hasta un tronco alto con premio. Saltarla también vale: es otro camino.
   */
  '1:5': [
    // 1. Una seta en llano con el arco de galletas que dibuja su vuelo: no hay peligro, solo ver qué hace
    [cookies(1.4), set(170, { springs: [10], cookies: trail(12, SPRING_VY, 140, 14) }), cookies(1.4, 1), hole(HOLE_WIDTH.long), cookies(1)],
    // 2. La seta antes de un barranco que no se salta normal: dejarse llevar. Después la estrella
    [
      cookies(1.2),
      set(190, { springs: [6], holes: [{ at: 34, width: 84 }], cookies: trail(8, SPRING_VY, 130, 16, 16) }),
      cookies(2, 1, true),
      hole(HOLE_WIDTH.normal),
      cookies(1),
    ],
    // 3. La seta sube a un tronco alto lleno de galletas; quien la salta sigue por abajo, con un vacío
    [
      cookies(1.2),
      set(300, {
        springs: [8],
        platforms: [{ at: 70, width: 150, height: 56 }],
        holes: [{ at: 120, width: HOLE_WIDTH.long }],
        cookies: trail(10, SPRING_VY, 60, 14),
      }),
      cookies(1.6, 3),
    ],
  ],

  /**
   * `1:6` · **El barranco** (el peón que avanza: no da marcha atrás). Todo junto y algo más justo: tocones que bajan, setas que encadenan
   * y un barranco largo que se cruza en tres toques.
   */
  '1:6': [
    // 1. Tres huecos seguidos, cada vez más anchos, y un tocón que cubre el último vacío
    [cookies(1), pits([44, 56], 54), cookies(0.5), secret(), set(140, { platforms: [{ at: 0, width: 70, height: 30 }], holes: [{ at: 20, width: 64 }] }), cookies(1.4, 1)],
    // 2. Dos setas seguidas sobre dos barrancos, con el camino de galletas; la estrella al final
    [
      cookies(1),
      set(360, {
        springs: [4, 186],
        holes: [
          { at: 32, width: 84 },
          { at: 214, width: 84 },
        ],
        cookies: [...trail(6, SPRING_VY, 128, 18, 18), ...trail(188, SPRING_VY, 128, 18, 18)],
      }),
      cookies(2, 1, true),
      cookies(1),
    ],
    // 3. El gran barranco: tres tocones a saltos iguales (el del medio, un poco más alto) y se baja del último al otro lado
    [
      cookies(1),
      set(320, {
        holes: [{ at: 20, width: 260 }],
        platforms: [
          { at: 30, width: 56, height: 30 },
          { at: 130, width: 56, height: 36 },
          { at: 230, width: 56, height: 30 },
        ],
      }),
      cookies(1.6, 2),
    ],
  ],

  /** `1:7` · **El campamento**: se descansa. Tramos cortos de galletas y algún tocón de regalo; nada que haga perder un corazón. */
  '1:7': [
    [cookies(2.4, 1)],
    [cookies(1.2), plat(60, 30), cookies(1.4, 2)],
    [cookies(2.4, 3)],
    [cookies(1), set(160, { springs: [10], cookies: trail(12, SPRING_VY, 140, 14) }), cookies(1.2)],
    [cookies(2.4, 1)],
  ],

  /**
   * `1:8` · **La Ardilla** (el jefe). Un examen de cinco puertas que repasa el Bosque entero, en orden, y acaba con lo único nuevo: las
   * piezas también tiran cosas (el peón, piedritas; el rey, su corona).
   */
  '1:8': [
    // 1. Los saltos: dos seguidos, con poco suelo entre ellos, y uno largo
    [cookies(1), pits([40, 50], 50), cookies(1.2, 1), hole(HOLE_WIDTH.long), cookies(1)],
    // 2. Los tocones: dos caminos sobre un vacío
    [
      cookies(1),
      set(280, {
        platforms: [
          { at: 0, width: 80, height: 32 },
          { at: 120, width: 90, height: 44 },
        ],
        holes: [
          { at: 40, width: 54 },
          { at: 160, width: 54 },
        ],
      }),
      secret(),
      cookies(1, 2),
    ],
    // 3. La seta y el barranco, y la estrella
    [cookies(1), set(190, { springs: [6], holes: [{ at: 34, width: 86 }], cookies: trail(8, SPRING_VY, 130, 16, 16) }), cookies(2, 1, true), hole(HOLE_WIDTH.normal), cookies(1)],
    // 4. El puente de tocones, más largo y con el del medio más alto
    [
      cookies(1),
      set(320, {
        holes: [{ at: 20, width: 266 }],
        platforms: [
          { at: 32, width: 52, height: 30 },
          { at: 130, width: 50, height: 40 },
          { at: 228, width: 64, height: 30 },
        ],
      }),
      cookies(1.4, 1),
    ],
    // 5. Lo nuevo: las piezas también tiran cosas (un peón, piedritas; el rey, su corona), y la seta al final sobre un barranco
    [cookies(0.8), thrower('pawn', 2.6), cookies(0.6), hole(HOLE_WIDTH.normal), cookies(0.8), thrower('king', 2.6), cookies(0.4), set(190, { springs: [6], holes: [{ at: 34, width: 84 }], cookies: trail(8, SPRING_VY, 130, 16, 16) }), cookies(1.4, 2)],
  ],
};
