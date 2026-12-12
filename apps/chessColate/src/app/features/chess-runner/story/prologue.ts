/**
 * El prólogo del Chess Runner (guion: `docs/personajes/GUION.md`, «Acto 1»), en tres partes y sin palabras:
 *
 * 1. `prologue` (~14 s): la cámara recorre el patio de la panadería con la manada entera; el panadero resuelve un problema y le
 *    saltan galletas al frasco. Se nubla, baja con chorros de vapor Antirex (el caballero de hojalata), manda callar y todo se
 *    apaga; se lleva al panadero y el frasco y, al volar sobre el patio, deja caer una lata-jaula sobre cada uno (Tony se le lanza, Kiana ni se
 *    despierta, a Choco lo pilla persiguiendo a NG). NG corre a juntarse con Luna, que se planta gruñendo, y la última lata baja sobre las dos.
 * 2. `prologueEscape` (~7 s): Luna, que no se asusta de nada, salta fuera a tiempo; la lata atrapa a NG y dos peones de hojalata se la llevan
 *    camino adelante, con Luna ladrándoles. Luna la llama aullando, ve el rastro de galletas del panadero y echa a correr. Siempre se empieza
 *    con ella.
 *
 * Las posiciones van en coordenadas del patio (`x` del mundo) y la cámara (`cam`) dice qué trozo se ve. Es puro: cada fotograma es
 * función del tiempo.
 */

import { SceneSound } from '../audio/runner-scene-sound';
import { StageFrame, StageMember, StageProp } from '../rendering/stage';
import { bubble, ease, fadeAround, lerp, span, StoryScene } from './story-scenes';

/** Quiénes están en el patio, de izquierda a derecha (después de la panadería): centro, animación tranquila, reacción y jaula. */
interface YardMember {
  id: string;
  x: number;
  calm: string;
  react: string;
  /** Tamaño de su jaula (los grandes, más). */
  cage: number;
}

const YARD: readonly YardMember[] = [
  { id: 'kiana_monstruo', x: 222, calm: 'sleep', react: 'sleep', cage: 1.5 },
  { id: 'zack_monstruo', x: 286, calm: 'idle', react: 'idle', cage: 1.5 },
  { id: 'maryluna_monstruo', x: 340, calm: 'listen', react: 'scared', cage: 1.15 },
  { id: 'tony_monstruo', x: 394, calm: 'idle', react: 'pounce', cage: 1.35 },
  { id: 'nannukk_monstruo', x: 456, calm: 'idle', react: 'howl', cage: 1.6 },
  { id: 'romeo_monstruo', x: 512, calm: 'bark', react: 'brave', cage: 1.25 },
  { id: 'tormenta_monstruo', x: 568, calm: 'spin', react: 'dizzy', cage: 1.35 },
];

const LUNA = 'luna_monstruo';
const NG = 'gatita_monstruo';
const CHOCO = 'choco_monstruo';
/** Donde persigue Choco a NG antes de la tormenta (y donde lo pilla su lata). */
const CHOCO_X = 628;
const CHOCO_CAGE = 1.35;
/** Donde acaban juntas NG y Luna, bajo la última jaula. */
const NG_END = 708;
const LUNA_END = 738;
const LAST_CAGE_X = 723;
const LAST_CAGE_SCALE = 1.7;
/** A qué altura se queda la última jaula mientras se elige. */
const LAST_CAGE_HOLD_Y = 34;

const WORLD_W = 800;
const BAKERY_X = 44;
const TABLE_X = 102;
const BAKER_X = 98;
const JAR_X = 128;
const KING_LAND_X = 160;
/** Antirex (el sprite del jefe `rey`) es muy grande para el lienzo: se dibuja a esta escala. */
const KING_SCALE = 0.75;

export const PROLOGUE_SECONDS = 14;
const T_PAN_START = 1.3;
const T_PAN_END = 4.2;
const T_STORM = 6.0;
const T_SWOOP = 6.5;
const T_LAND = 7.9;
const T_SHUSH = 8.1;
const T_TAKEOFF = 9.4;
const T_FLY = 10.1;
const T_FLY_END = 13.2;
const KING_FLY_Y = 64;

const camEnd = (w: number) => WORLD_W - w;

/** La cámara del prólogo: empieza con Luna y NG, recorre el patio hasta la panadería y luego sigue a Antirex. */
function camAt(t: number, w: number): number {
  if (t < T_FLY) {
    return lerp(camEnd(w), 0, ease(span(t, T_PAN_START, T_PAN_END)));
  }
  return Math.min(camEnd(w), Math.max(0, kingAt(t).x - w * 0.42));
}

/** Dónde está Antirex (en el mundo), cómo se mueve y hacia dónde mira. */
function kingAt(t: number): { x: number; y: number; anim: string; flip: boolean; visible: boolean } {
  if (t < T_SWOOP) {
    return { x: 0, y: 0, anim: 'fly', flip: true, visible: false };
  }
  if (t < T_LAND) {
    // baja en picado desde arriba a la derecha y frena al posarse
    const p = ease(span(t, T_SWOOP, T_LAND));
    return { x: lerp(KING_LAND_X + 190, KING_LAND_X, p), y: lerp(130, 0, 1 - (1 - p) * (1 - p)), anim: 'fly', flip: true, visible: true };
  }
  if (t < T_SHUSH) {
    return { x: KING_LAND_X, y: 0, anim: 'idle', flip: true, visible: true };
  }
  if (t < T_TAKEOFF) {
    return { x: KING_LAND_X, y: 0, anim: 'shush', flip: true, visible: true };
  }
  if (t < T_FLY) {
    // alza el vuelo sobre el panadero y lo agarra
    const p = ease(span(t, T_TAKEOFF, T_FLY));
    return { x: lerp(KING_LAND_X, BAKER_X + 6, p), y: lerp(0, 40, p), anim: 'fly', flip: true, visible: true };
  }
  const p = span(t, T_FLY, T_FLY_END);
  return { x: lerp(BAKER_X + 6, WORLD_W + 90, p), y: lerp(40, KING_FLY_Y, ease(Math.min(1, p * 3))), anim: 'fly', flip: false, visible: true };
}

/** El momento en que Antirex pasa sobre `x` y suelta la jaula. */
function dropTime(x: number): number {
  return lerp(T_FLY, T_FLY_END, (x - 12 - (BAKER_X + 6)) / (WORLD_W + 90 - (BAKER_X + 6)));
}

/** Una jaula que cae desde la altura de Antirex: dónde va (`y`) y si ya llegó. */
function cageFall(t: number, from: number): { y: number; landed: boolean } {
  const p = span(t, from, from + 0.32);
  return { y: (1 - p * p) * KING_FLY_Y, landed: p >= 1 };
}

/** Lo oscuro que está el mundo: se nubla con la tormenta y, al mandar callar Antirex, se apaga más. */
function gloomAt(t: number): number {
  return Math.min(0.75, 0.32 * ease(span(t, T_STORM - 0.2, T_STORM + 0.6)) + 0.4 * ease(span(t, T_SHUSH + 0.2, T_SHUSH + 1.1)));
}

function flashAt(t: number): number {
  let flash = 0;
  for (const [at, power] of [[6.05, 0.8], [6.45, 0.55], [7.85, 0.45]] as const) {
    if (t >= at && t < at + 0.18) flash = Math.max(flash, power * (1 - (t - at) / 0.18));
  }
  return flash;
}

/**
 * El fotograma del prólogo en el instante `t` (de 0 a `PROLOGUE_SECONDS`); `clock` es el reloj de las animaciones (en la imagen
 * fija de elegir sigue corriendo aunque `t` se quede al final).
 */
function prologueFrame(t: number, w: number, clock = t): StageFrame {
  const cam = camAt(t, w);
  const sx = (x: number) => Math.round(x - cam);
  const props: StageProp[] = [];
  const members: StageMember[] = [];
  const storm = t >= T_STORM;
  const king = kingAt(t);
  const grabbed = t >= T_TAKEOFF + 0.35;

  // La panadería, la mesa con el tablero y el frasco en su peldaño
  const lit = 1 - 0.8 * ease(span(t, T_SHUSH + 0.2, T_SHUSH + 1.1));
  props.push({ kind: 'bakery', x: sx(BAKERY_X), lit, time: clock });
  props.push({ kind: 'pedestal', x: sx(JAR_X) });
  if (!grabbed) {
    props.push({ kind: 'baker', x: sx(BAKER_X), y: 0, pose: storm ? 'scared' : 'happy', time: t >= T_SHUSH ? 0 : clock });
    props.push({ kind: 'jar', x: sx(JAR_X), y: 2, glow: storm ? 0.25 * lit : 0.5 + 0.5 * Math.sin(clock * 4) });
  }
  props.push({ kind: 'table', x: sx(TABLE_X) });

  // El panadero piensa el problema y, al resolverlo, le saltan galletas que vuelan al frasco
  if (t < T_STORM) {
    props.push(...bubble(t, 3.7, 4.6, sx(BAKER_X), 66, ['board', 'question'], sx(BAKER_X)));
    props.push(...bubble(t, 4.7, 5.9, sx(BAKER_X), 66, ['board', 'cookie'], sx(BAKER_X)));
    [4.8, 5.15, 5.5].forEach((at) => {
      if (t >= at && t < at + 0.7) {
        const p = span(t, at, at + 0.7);
        props.push({ kind: 'cookie', x: sx(lerp(BAKER_X + 4, JAR_X, p)), y: 30 + Math.sin(p * Math.PI) * 26 - p * 18 });
      }
    });
  }
  if (t > T_STORM + 0.1 && t < T_SWOOP + 0.6) {
    props.push({ kind: 'alert', x: sx(BAKER_X), y: 36 });
  }

  // Antirex va al final (delante de todo: las jaulas salen de detrás de él, bajo sus botas)
  const kingProps: StageProp[] = [];
  if (king.visible) {
    if (grabbed) {
      const sway = Math.sin(clock * 7) * 0.12;
      kingProps.push({ kind: 'baker', x: sx(king.x) - 4, y: king.y - 24, pose: 'carried', time: clock, tilt: -0.5 + sway });
      kingProps.push({ kind: 'jar', x: sx(king.x) + 14, y: king.y - 16, scale: 0.8, glow: 0.15 });
    }
    kingProps.push({ kind: 'boss', id: 'rey', anim: king.anim, x: sx(king.x), y: king.y, scale: KING_SCALE, time: clock, flip: king.flip });
  }

  // El rastro: el panadero suelta galletas a escondidas mientras se lo llevan (se quedan en el suelo)
  for (const at of [10.45, 11.45, 12.3]) {
    if (t >= at) {
      const x = kingAt(at).x - 4;
      const fall = span(t, at, at + 0.45);
      props.push({ kind: 'cookie', x: sx(x), y: (1 - fall * fall) * (KING_FLY_Y - 24) });
    }
  }

  // La manada del patio: tranquila, reacciona al ver a Antirex encima y queda en su jaula al pasar él
  for (const m of YARD) {
    const drop = dropTime(m.x);
    const near = t >= T_STORM && king.visible && king.x > m.x - 150;
    if (t < drop) {
      const anim = near ? m.react : m.calm;
      // Tony mira hacia Antirex para lanzársele
      const flip = near && m.id === 'tony_monstruo' && king.x < m.x;
      members.push({ id: m.id, x: sx(m.x), y: 0, pose: 'idle', anim, flip });
    }
    if (t >= drop) {
      const cage = cageFall(t, drop);
      props.push({ kind: 'cage', shadow: true, x: sx(m.x), y: cage.y, scale: m.cage, blink: Math.sin(clock * 2.3 + m.x) > 0.93 });
      if (!cage.landed) {
        members.push({ id: m.id, x: sx(m.x), y: 0, pose: 'idle', anim: m.react });
      }
    }
  }

  // Choco persigue a NG de un lado a otro hasta que ve venir a Antirex; se queda mirándolo y su lata lo pilla ahí
  const huddle = ease(span(t, 11.0, 12.0));
  const chocoNear = t >= T_STORM && king.visible && king.x > CHOCO_X - 150;
  const chocoDrop = dropTime(CHOCO_X);
  if (t < chocoDrop) {
    const chocoX = chocoNear ? CHOCO_X : CHOCO_X + Math.sin(clock * 2.2) * 14;
    const chocoFlip = !chocoNear ? Math.cos(clock * 2.2) < 0 : false;
    members.push({ id: CHOCO, x: sx(chocoX), y: 0, pose: 'idle', anim: chocoNear ? 'stare' : 'run', flip: chocoFlip });
  } else {
    const cage = cageFall(t, chocoDrop);
    props.push({ kind: 'cage', shadow: true, x: sx(CHOCO_X), y: cage.y, scale: CHOCO_CAGE, blink: Math.sin(clock * 2.3 + CHOCO_X) > 0.93 });
    if (!cage.landed) {
      members.push({ id: CHOCO, x: sx(CHOCO_X), y: 0, pose: 'idle', anim: 'stare' });
    }
  }
  // NG huye de Choco y, al ver venir a Antirex, corre a juntarse con Luna, que se planta gruñendo: la última jaula baja sobre las dos
  const ngX = lerp(690 + Math.sin(clock * 2.2 + 0.6) * 16, NG_END, huddle);
  const ngFlip = huddle < 1 ? Math.cos(clock * 2.2 + 0.6) < 0 : false;
  members.push({ id: NG, x: sx(ngX), y: 0, pose: 'idle', anim: huddle > 0.5 ? 'curious' : 'run', flip: ngFlip });
  members.push({ id: LUNA, x: sx(lerp(748, LUNA_END, huddle)), y: 0, pose: 'idle', anim: huddle > 0.5 ? 'bite' : 'happy', flip: true });
  if (t > 12.3 && t < 13.0) {
    props.push({ kind: 'alert', x: sx(NG_END), y: 34 });
  }
  const lastFrom = 12.95;
  if (t >= lastFrom) {
    const p = ease(span(t, lastFrom, PROLOGUE_SECONDS));
    props.push({ kind: 'cage', shadow: true, empty: true, x: sx(LAST_CAGE_X), y: lerp(150, LAST_CAGE_HOLD_Y, p), scale: LAST_CAGE_SCALE });
  }

  props.push(...kingProps);

  return {
    world: storm ? 'storm' : 'day',
    scroll: cam,
    dog: null,
    members,
    props,
    fade: Math.max(1 - span(t, 0, 0.5), 0),
    flash: flashAt(t),
    gloom: gloomAt(t),
  };
}

const PROLOGUE_CAST: readonly string[] = [...YARD.map((m) => m.id), LUNA, NG, CHOCO];

/**
 * Lo que suena en el prólogo, con los tiempos de su animación: el vals de la panadería mientras el panadero piensa y le saltan
 * galletas; truenos y la tensión de la tormenta; Antirex baja con vapor, se posa con un chirrido de engranajes y **manda callar: la música se apaga**; alza
 * el vuelo con el panadero y cada jaula cae con un golpe metálico (los momentos salen de `dropTime`, los mismos que el dibujo); el
 * rastro de galletas, la alerta de NG y la última jaula que baja retumbando.
 */
const PROLOGUE_SOUND: SceneSound = {
  beds: [
    { at: 0, bed: 'bakery' },
    { at: T_STORM, bed: 'tension' },
    { at: T_SHUSH + 0.05, bed: null },
    { at: T_TAKEOFF, bed: 'tension' },
  ],
  cues: [
    { at: 3.7, sfx: 'think' },
    { at: 4.7, sfx: 'sparkle' },
    { at: 4.8, sfx: 'cookiePop' },
    { at: 5.15, sfx: 'cookiePop' },
    { at: 5.5, sfx: 'cookiePop' },
    { at: 6.05, sfx: 'thunder' },
    { at: 6.45, sfx: 'thunderSoft' },
    { at: T_SWOOP, sfx: 'swoop' },
    { at: 7.85, sfx: 'thunderSoft', vol: 0.7 },
    { at: T_LAND, sfx: 'land', vol: 0.6 },
    { at: T_LAND + 0.05, sfx: 'gears' },
    { at: T_SHUSH, sfx: 'shush' },
    { at: T_TAKEOFF, sfx: 'whoosh' },
    { at: T_TAKEOFF + 0.35, sfx: 'alert', vol: 0.7 },
    { at: T_FLY, sfx: 'swoop', vol: 0.5 },
    ...YARD.map((m) => ({ at: dropTime(m.x) + 0.32, sfx: 'cageSlam' as const })),
    { at: 10.45, sfx: 'cookiePop', vol: 0.5 },
    { at: 11.45, sfx: 'cookiePop', vol: 0.5 },
    { at: 12.3, sfx: 'cookiePop', vol: 0.5 },
    { at: dropTime(CHOCO_X) + 0.32, sfx: 'cageSlam' },
    { at: 12.3, sfx: 'alert' },
    { at: 12.95, sfx: 'rumble', vol: 0.6 },
  ],
};

/** El prólogo hasta que la última jaula queda en el aire sobre Luna y NG. Tocar la pantalla lo salta. */
export const prologue: StoryScene = {
  id: 'prologue',
  duration: PROLOGUE_SECONDS,
  cast: PROLOGUE_CAST,
  sound: PROLOGUE_SOUND,
  bosses: ['rey'],
  frame: (t, w) => prologueFrame(t, w),
};

const ESCAPE_SECONDS = 7;

/**
 * Luna salta fuera de la lata; NG queda dentro y dos peones de hojalata se la llevan camino adelante, con Luna ladrándoles. Luna la llama
 * aullando, ve el rastro de galletas y echa a correr tras él. Atrás queda la lata de Choco, como las de los demás.
 */
export function prologueEscape(): StoryScene {
  const hero = LUNA;
  return {
    id: 'prologueEscape',
    duration: ESCAPE_SECONDS,
    cast: [LUNA, NG],
    // Salta fuera y la lata cae sobre NG; los peones llegan dando saltitos y se la llevan mientras Luna les planta cara; la llama aullando,
    // ve el rastro y, al echar a correr, la persecución
    sound: {
      beds: [
        { at: 0, bed: 'tension' },
        { at: 5.4, bed: 'chase' },
      ],
      cues: [
        { at: 0, sfx: 'jump' },
        { at: 0.32, sfx: 'cageSlam' },
        { at: 0.55, sfx: 'land', vol: 0.5 },
        { at: 0.9, sfx: 'pawnHop', every: 0.25, until: 4.1 },
        { at: 2.3, sfx: 'whoosh', vol: 0.5 },
        { at: 4.0, sfx: 'howl' },
        { at: 4.75, sfx: 'sparkle' },
      ],
    },
    frame(t, w) {
      const run = Math.max(0, t - 5.4);
      const cam = WORLD_W - w + run * run * 40 + run * 60;
      const sx = (x: number) => Math.round(x - cam);
      const props: StageProp[] = [];
      const members: StageMember[] = [];
      const heroStart = LUNA_END;

      // La lata de Choco se queda en el patio, como las de los demás
      props.push({ kind: 'cage', shadow: true, x: sx(CHOCO_X), y: 0, scale: CHOCO_CAGE, blink: Math.sin(t * 2.3 + 1) > 0.9 });

      // La lata acaba de caer: atrapa a NG; luego dos peones de hojalata la levantan y se la llevan hacia delante
      const fall = span(t, 0, 0.32);
      const lift = ease(span(t, 2.3, 2.7));
      const carry = ease(span(t, 2.7, 4.1));
      const cageX = lerp(LAST_CAGE_X, LAST_CAGE_X + 260, carry);
      const cageY = fall < 1 ? (1 - fall * fall) * LAST_CAGE_HOLD_Y : lift * 8 + Math.abs(Math.sin(t * 9)) * 2 * lift;
      if (fall < 1) {
        members.push({ id: NG, x: sx(NG_END), y: 0, pose: 'idle', anim: 'hurt' });
      }
      props.push({ kind: 'cage', shadow: true, x: sx(cageX), y: cageY, scale: LAST_CAGE_SCALE, blink: Math.sin(t * 2.3) > 0.9 });
      // los peones: llegan saltando desde la derecha, la cogen por los lados y se van con ella
      const arrive = ease(span(t, 0.9, 2.3));
      for (const side of [-1, 1]) {
        const x = carry > 0 ? cageX + side * 22 : lerp(WORLD_W + 40 + side * 14, LAST_CAGE_X + side * 22, arrive);
        const hop = Math.abs(Math.sin(t * 8 + side)) * 4;
        if (t > 0.9) {
          props.push({ kind: 'piece', key: 'bp', x: sx(x), y: hop, scale: 0.8, tint: 'shadow', eyes: 1 });
        }
      }

      // Luna: salta fuera, les planta cara a los peones (les muerde el aire), ve cómo se la llevan, la llama aullando y sigue el rastro
      const jump = span(t, 0, 0.55);
      let heroX = lerp(heroStart, 776, ease(jump));
      let anim = t > 1.0 && t < 4.0 ? 'bite' : 'idle';
      let heroY = Math.sin(jump * Math.PI) * 26;
      let flip = true;
      if (jump < 1) {
        anim = 'jump';
        flip = false;
      } else if (t > 4.0 && t < 4.75) {
        anim = 'howl';
        flip = false;
      } else if (t >= 5.4) {
        anim = 'run';
        flip = false;
        heroX = 776 + run * run * 40 + run * 60 + ease(span(t, 5.4, 6.4)) * 30;
        heroY = 0;
      } else if (t > 2.7) {
        // Los peones ya se la llevan hacia delante: los sigue con la mirada
        flip = false;
        anim = t >= 4.75 ? 'idle' : anim;
      }
      members.push({ id: hero, x: sx(heroX), y: heroY, pose: 'idle', anim });

      // el rastro de galletas del panadero, camino adelante
      for (const x of [800, 850, 905, 965, 1030]) {
        props.push({ kind: 'cookie', x: sx(x), y: 0 });
      }
      props.push(...bubble(t, 4.75, 5.35, sx(heroX) - 6, 44, ['cookie', 'arrow'], sx(heroX)));

      return {
        world: 'storm',
        scroll: cam,
        dog: null,
        members,
        props,
        fade: fadeAround(t, ESCAPE_SECONDS, 0.01, 0.7),
        flash: t < 0.12 ? 0.4 * (1 - t / 0.12) : 0,
        gloom: 0.7,
      };
    },
  };
}
