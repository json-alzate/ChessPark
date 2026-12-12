/**
 * La historia del Chess Runner, contada sin una sola palabra: un perrito que duerme junto al frasco de galletas
 * doradas del reino, Antirex que se lo lleva, y el camino tras él por seis mundos, uno por cada grupo
 * de patrones. En cada mundo un guardián le corta el paso; el perrito aprende el patrón, lo vence y gana un poder.
 * Al final recupera el frasco.
 *
 * Cada escena es una función pura del tiempo: dado el segundo `t` y el ancho de la pantalla, dice qué hay en el
 * escenario (`StageFrame`). Así se prueban sin dibujar y el dibujo (`rendering/stage.ts`) no sabe de la historia.
 */

import { SceneCue, SceneSound } from '../audio/runner-scene-sound';
import { CHAPTERS, RunnerPowerId, RunnerWorld } from '../campaign/runner-curriculum';
import { BubbleIcon } from '../rendering/pixel-art';
import { StageFrame, StagePose, StageProp } from '../rendering/stage';

export type StorySceneId = 'prologue' | 'prologueEscape' | 'intro' | 'victory' | 'epilogue' | 'door' | 'rescue' | 'zoneIntro' | 'bossFreed' | 'farewell' | 'finale' | 'bakery' | 'comic';

export interface StoryScene {
  /** Qué escena es y, si es de un capítulo, cuál. */
  id: StorySceneId;
  chapter?: number;
  /** Segundos que dura. */
  duration: number;
  /** Personajes de la manada que salen en la escena (ids de `pack.json`), para cargar sus tiras. */
  cast?: readonly string[];
  /** Jefes que salen en la escena (ids de `bosses.json`, el Rey: `rey`), para cargar sus tiras. */
  bosses?: readonly string[];
  /**
   * Lo que suena (fondo y efectos), con los mismos segundos que el dibujo de `frame`: si se mueve un momento de la animación, se
   * mueve aquí también. Sin él, la escena va en silencio.
   */
  sound?: SceneSound;
  /** El fotograma en el segundo `t`, para una pantalla de `width` de ancho lógico. */
  frame(t: number, width: number): StageFrame;
}

// ------------------------------------------------------------------ ayudas de tiempo y movimiento

export const clamp01 = (t: number): number => Math.min(Math.max(t, 0), 1);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ease = (t: number): number => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
/** Cuánto ha avanzado `t` entre `from` y `to` (de 0 a 1). */
export const span = (t: number, from: number, to: number): number => clamp01((t - from) / (to - from));
/** Oscuridad de entrada y salida: negro al principio y al final de la escena. */
export const fadeAround = (t: number, duration: number, fadeIn = 0.45, fadeOut = 0.55): number =>
  Math.max(1 - span(t, 0, fadeIn), span(t, duration - fadeOut, duration));

/**
 * Un globo con dibujitos que sale entre `from` y `to` (con un fundido corto al entrar y al salir), o nada si no es su momento.
 * `x` e `y` son el centro de abajo del globo y `tail` hacia dónde apunta la colita.
 */
export function bubble(t: number, from: number, to: number, x: number, y: number, icons: readonly BubbleIcon[], tail = x): StageProp[] {
  if (t < from || t > to) {
    return [];
  }
  const alpha = Math.min(1, (t - from) / 0.18, (to - t) / 0.18);
  if (alpha <= 0) {
    return [];
  }
  return [{ kind: 'bubble', x: Math.round(x), y, icons, tail: Math.round(tail), alpha }];
}

/** La pieza que guarda el mundo de cada capítulo: un ejército negro, de peón a rey. */
export const GUARDIANS: readonly string[] = [
  'bp', 'bn', 'bb', 'br', 'bn', 'bb', 'br', 'bq', 'bb', 'br',
  'bq', 'bn', 'br', 'bq', 'bn', 'bb', 'br', 'bq', 'bq', 'bk',
];

/** Lo grande que se planta el guardián de un capítulo: crecen según se avanza, y el último es el más enorme. */
export function guardianScale(chapter: number): number {
  return 2.1 + Math.min(Math.max(chapter, 0), GUARDIANS.length - 1) * 0.07;
}

export function guardianOf(chapter: number): string {
  return GUARDIANS[Math.min(Math.max(chapter, 0), GUARDIANS.length - 1)];
}

/** Mundo de un capítulo (el último se queda en la tormenta). */
function worldOf(chapter: number): RunnerWorld {
  return CHAPTERS[Math.min(Math.max(chapter, 0), CHAPTERS.length - 1)].world;
}

// -------------------------------------------------------------- llegada a un mundo (un capítulo)

const INTRO_SECONDS = 3.8;

/** El perrito llega a un mundo nuevo: el ladrón huye dejando una galleta y, de la nada, aparece el guardián. */
export function introScene(chapter: number): StoryScene {
  return {
    id: 'intro',
    chapter,
    duration: INTRO_SECONDS,
    // El ladrón corretea y suelta una galleta; el suelo retumba, el guardián abre los ojos («tan, tan, taaán») y se planta; el
    // perrito frena en seco, alerta
    sound: {
      cues: [
        { at: 0.1, sfx: 'scurry', every: 0.11, until: 1.6 },
        { at: 0.7, sfx: 'cookiePop' },
        { at: 0.9, sfx: 'rumble' },
        { at: 1.6, jingle: 'guardian' },
        { at: 1.8, sfx: 'hit', vol: 0.6 },
        { at: 2.5, sfx: 'skid' },
        { at: 2.55, sfx: 'alert' },
      ],
    },
    frame(t, w) {
      const props: StageProp[] = [];
      const guardianX = Math.round(w * 0.8);

      // El ladrón cruza el fondo con el frasco y deja caer una galleta
      if (t < 1.8) {
        const thiefX = lerp(w * 0.5, w + 30, ease(span(t, 0.1, 1.7)));
        props.push({ kind: 'piece', key: 'bk', x: thiefX, y: 0, scale: 1.0, tint: 'shadow', eyes: 1 });
        props.push({ kind: 'jar', x: thiefX - 9, y: 10, scale: 0.6 });
        if (t > 0.7) {
          props.push({ kind: 'cookie', x: lerp(w * 0.5, w + 30, ease(span(0.7, 0.1, 1.7))) - 6, y: Math.max(0, 10 - (t - 0.7) * 60) });
        }
      }

      // El guardián sube del suelo, abre los ojos y se planta
      const rise = ease(span(t, 0.9, 1.8));
      const shake = t > 1.8 && t < 2.1 ? Math.sin(t * 90) * 2 : 0;
      props.push({
        kind: 'piece',
        key: guardianOf(chapter),
        x: guardianX + shake,
        y: lerp(-64, 0, rise),
        scale: guardianScale(chapter),
        tint: 'shadow',
        eyes: ease(span(t, 1.6, 2.1)),
      });

      // El ladrón huye con el frasco (se ve en su globo); ante el guardián, el perrito se pone en guardia
      props.push(...bubble(t, 0.2, 1.6, lerp(w * 0.5, w + 30, ease(span(t, 0.1, 1.7))), 56, ['jar', 'arrow'], lerp(w * 0.5, w + 30, ease(span(t, 0.1, 1.7)))));
      props.push(...bubble(t, 2.9, 3.7, w * 0.34 + 4, 52, ['fire'], w * 0.34));

      // El perrito corre y, ante el guardián, frena y se pone alerta
      const running = t < 2.5;
      const dogX = running ? w * 0.3 : lerp(w * 0.3, w * 0.34, ease(span(t, 2.5, 2.9)));
      if (!running) {
        props.push({ kind: 'alert', x: dogX + 6, y: 40 });
      }
      return {
        world: worldOf(chapter),
        scroll: running ? t * 130 : 2.5 * 130,
        dog: { x: dogX, y: 0, pose: running ? 'run' : 'idle' },
        props,
        fade: fadeAround(t, INTRO_SECONDS, 0.4, 0.45),
        flash: 0,
      };
    },
  };
}

// ------------------------------------------------------------- la puerta de un nivel (se explica una vez)

const DOOR_SECONDS = 7.4;

/**
 * El perrito llega a una puerta cerrada y la empuja sin éxito; sobre la puerta, un globo cuenta cómo se abre: el tablero de un
 * ejercicio, una flecha y una llave. Tras resolverlo, la cerradura brilla, la puerta se abre y salen galletas. Se ve la primera vez
 * que se llega a una puerta (`seenKeys.doorIntro`); después, el ejercicio sale directo.
 */
export function doorScene(chapter: number): StoryScene {
  return {
    id: 'door',
    chapter,
    duration: DOOR_SECONDS,
    // De puntillas hasta la puerta; frena, se extraña y la empuja dos veces (dos golpes); el globo piensa el ejercicio; la
    // cerradura brilla, hace clic y la puerta cruje al abrirse; salen galletas y una alegría
    sound: {
      beds: [
        { at: 0, bed: 'curious' },
        { at: 5.3, bed: null },
      ],
      cues: [
        { at: 1.6, sfx: 'skid' },
        { at: 1.7, sfx: 'alert' },
        { at: 2.6, sfx: 'question' },
        { at: 2.75, sfx: 'knock' },
        { at: 3.25, sfx: 'knock' },
        { at: 3.9, sfx: 'think' },
        { at: 5.3, sfx: 'sparkle' },
        { at: 5.45, sfx: 'unlock' },
        { at: 5.5, sfx: 'creak' },
        { at: 5.9, sfx: 'coin' },
        { at: 5.95, sfx: 'cookiePop', every: 0.1, until: 6.25 },
        { at: 6.5, jingle: 'happy' },
      ],
    },
    frame(t, w) {
      const props: StageProp[] = [];
      const doorX = Math.round(w * 0.74);
      const stopX = w * 0.44;

      // Llega corriendo, se frena ante la puerta, la empuja dos veces y, abierta, se alegra
      const arriving = t < 1.6;
      let dogX = arriving ? lerp(-10, stopX, ease(span(t, 0, 1.6))) : stopX;
      if (t >= 2.5 && t < 3.5) {
        const push = Math.abs(Math.sin(((t - 2.5) / 1.0) * Math.PI * 2));
        dogX += push * 9;
      }
      const pose: StagePose = arriving ? 'run' : t >= 6.2 ? 'happy' : 'idle';

      // La puerta tiembla con cada empujón; la cerradura late hasta que se abre
      const shake = t >= 2.5 && t < 3.5 ? Math.sin((t - 2.5) * 50) * 1.2 : 0;
      const open = ease(span(t, 5.5, 6.4));
      props.push({ kind: 'door', x: doorX + shake, open, glow: open > 0 ? 0 : 0.5 + 0.5 * Math.sin(t * 6) });
      if (t >= 1.7 && t < 2.5) {
        props.push({ kind: 'alert', x: dogX + 6, y: 40 });
      }

      // Los globos: primero la duda; luego, sobre la puerta, cómo se abre (el ejercicio, una flecha y la llave); al final, la alegría
      props.push(...bubble(t, 2.6, 3.9, dogX + 4, 52, ['question'], dogX));
      props.push(...bubble(t, 3.9, 5.5, doorX, 70, ['board', 'arrow', 'key'], doorX));
      props.push(...bubble(t, 6.5, 7.2, dogX + 4, 52, ['cookie', 'heart'], dogX));

      // La cerradura brilla un instante y, al abrirse, salen galletas
      if (t >= 5.3 && t < 6.0) {
        props.push({ kind: 'spark', x: doorX + 4, y: 20, phase: t });
      }
      if (t >= 5.9) {
        const since = t - 5.9;
        for (let i = 0; i < 6; i++) {
          const spread = (i / 5 - 0.5) * 2;
          props.push({
            kind: 'cookie',
            x: doorX - 18 + spread * 26 * Math.min(1, since * 1.6),
            y: Math.max(0, 22 + 40 * since - 110 * since * since),
            alpha: 1 - span(t, 6.8, 7.2),
          });
        }
      }

      return {
        world: worldOf(chapter),
        scroll: arriving ? t * 130 : 1.6 * 130,
        dog: { x: dogX, y: 0, pose },
        props,
        fade: fadeAround(t, DOOR_SECONDS, 0.4, 0.5),
        flash: Math.max(0.5 * (1 - span(t, 5.45, 5.75)) * span(t, 5.4, 5.45), 0),
      };
    },
  };
}

// ----------------------------------------------------------------- victoria: el poder y las estrellas

const VICTORY_SECONDS = 5.8;
const BURST_COOKIES = 9;

export interface VictoryOptions {
  chapter: number;
  /** Estrellas del capítulo (1 a 3). */
  stars: number;
  /** El poder que gana (los capítulos intermedios no traen ninguno). */
  power: RunnerPowerId | null;
  /** Lo que ya llevaba puesto antes (sin el poder nuevo). */
  gearBefore: readonly RunnerPowerId[];
}

/**
 * Lo que suena en la victoria: el guardián tiembla y recibe el golpe, se deshace en galletas, el poder sube y vuela al perrito, una
 * campanita por estrella (sorda si no se ganó) y, al final, una alegría.
 */
function victorySound(stars: number, power: boolean): SceneSound {
  const cues: SceneCue[] = [
    { at: 0.4, sfx: 'rumble', vol: 0.5 },
    { at: 0.45, sfx: 'hit' },
    { at: 1.2, sfx: 'poof' },
    { at: 1.2, sfx: 'sparkle' },
    { at: 1.25, sfx: 'cookiePop', every: 0.1, until: 1.65 },
  ];
  if (power) {
    cues.push({ at: 1.6, sfx: 'powerRise' }, { at: 2.3, sfx: 'whoosh', vol: 0.6 }, { at: 2.9, sfx: 'powerUp' });
  }
  const dings = ['starDing1', 'starDing2', 'starDing3'] as const;
  for (let i = 0; i < 3; i++) {
    cues.push({ at: 3.3 + i * 0.45, sfx: i < stars ? dings[i] : 'starEmpty' });
  }
  if (stars > 0) cues.push({ at: 4.6, jingle: 'rescue' });
  return { cues };
}

/** El guardián cae en una lluvia de galletas, el poder vuela al perrito y las estrellas dicen lo bien que lo hizo. */
export function victoryScene(options: VictoryOptions): StoryScene {
  const { chapter, stars, power, gearBefore } = options;
  return {
    id: 'victory',
    chapter,
    duration: VICTORY_SECONDS,
    sound: victorySound(stars, power !== null),
    frame(t, w) {
      const props: StageProp[] = [];
      const guardianX = Math.round(w * 0.74);
      const dogX = Math.round(w * 0.28);

      // El guardián tiembla, destella y se deshace en galletas
      if (t < 1.4) {
        const shake = t > 0.4 ? Math.sin(t * 80) * 2.5 * (1 - span(t, 0.4, 1.4)) : 0;
        props.push({
          kind: 'piece',
          key: guardianOf(chapter),
          x: guardianX + shake,
          y: 0,
          scale: guardianScale(chapter),
          tint: 'shadow',
          eyes: 0.5 + 0.5 * Math.sin(t * 25),
          alpha: 1 - span(t, 1.1, 1.4),
        });
      }
      if (t >= 1.2) {
        const since = t - 1.2;
        for (let i = 0; i < BURST_COOKIES; i++) {
          const angle = (-0.15 + (i / (BURST_COOKIES - 1)) * 1.3) * Math.PI + Math.PI * 0.2;
          const speed = 55 + (i % 3) * 18;
          const x = guardianX - Math.cos(angle) * speed * since * 0.9;
          const y = Math.max(0, 28 + Math.sin(angle) * speed * since - 130 * since * since);
          props.push({ kind: 'cookie', x, y, alpha: 1 - span(t, 3.6, 4.6) });
        }
        if (since < 0.6) {
          props.push({ kind: 'spark', x: guardianX, y: 24, phase: since });
        }
      }

      // El poder surge, flota y vuela al perrito
      const gearOn = t >= 2.9;
      if (power && t >= 1.6 && t < 3.0) {
        const out = ease(span(t, 1.6, 2.1));
        const fly = ease(span(t, 2.3, 2.95));
        props.push({
          kind: 'power',
          id: power,
          x: lerp(lerp(guardianX, w * 0.52, fly), dogX, fly),
          y: lerp(lerp(18, 56, out), 26, fly),
          scale: lerp(2.6, 1.2, fly),
          alpha: Math.min(1, out + 0.2) * (1 - span(t, 2.85, 3.0)),
        });
      }

      // Las estrellas, una a una: aparecen de golpe, se pasan de tamaño y se asientan
      for (let i = 0; i < 3; i++) {
        const at = 3.3 + i * 0.45;
        if (t >= at) {
          const pop = span(t, at, at + 0.3);
          const scale = pop < 1 ? lerp(0.5, 3.0, ease(pop)) : 3.0 - 1.0 * Math.min(1, (t - at - 0.3) * 4);
          props.push({ kind: 'star', x: dogX + (i - 1) * 32, y: 64, scale: Math.max(2, scale), filled: i < stars });
        }
      }

      const gear = gearOn && power ? [...gearBefore, power] : [...gearBefore];
      return {
        world: worldOf(chapter),
        scroll: t * 70,
        dog: gearOn ? { x: dogX, y: 0, pose: 'run', gear } : { x: dogX, y: t < 1.2 ? Math.abs(Math.sin(t * 7)) * 10 : 0, pose: 'happy', gear },
        props,
        fade: fadeAround(t, VICTORY_SECONDS, 0.35, 0.6),
        flash: Math.max(0.9 * (1 - span(t, 1.2, 1.6)) * span(t, 1.15, 1.25), 0.35 * (1 - span(t, 2.9, 3.2)) * span(t, 2.88, 2.92)),
      };
    },
  };
}

// ------------------------------------------------------------------------------- el epílogo

const EPILOGUE_SECONDS = 9.6;

/** El perrito, con todo su equipo, se enfrenta a Antirex y recupera el frasco: amanece. */
export function epilogueScene(gear: readonly RunnerPowerId[]): StoryScene {
  return {
    id: 'epilogue',
    duration: EPILOGUE_SECONDS,
    // La tormenta del castillo; salto, doble salto y el golpe al rey (silencio de golpe), que se encoge y se deshace; el frasco cae
    // en su peldaño y amanece: música ancha, chispas y lluvia de galletas
    sound: {
      beds: [
        { at: 0, bed: 'tension' },
        { at: 2.6, bed: null },
        { at: 4.6, bed: 'dawn' },
      ],
      cues: [
        { at: 0.05, sfx: 'thunder' },
        { at: 1.5, sfx: 'jump' },
        { at: 2.0, sfx: 'doubleJump' },
        { at: 2.6, sfx: 'bigHit' },
        { at: 2.75, sfx: 'shrink' },
        { at: 2.9, sfx: 'whoosh', vol: 0.6 },
        { at: 3.7, sfx: 'land', vol: 0.6 },
        { at: 4.0, sfx: 'poof' },
        { at: 4.55, sfx: 'sparkle' },
        { at: 5.2, sfx: 'sparkle' },
        { at: 5.2, sfx: 'cookiePop', every: 0.18, until: 6.5, vol: 0.7 },
      ],
    },
    frame(t, w) {
      const props: StageProp[] = [];
      const kingX = Math.round(w * 0.72);
      const dawn = t >= 4.6;

      // El rey, enorme, hasta que el golpe lo encoge y lo deshace
      const shrink = ease(span(t, 2.7, 4.3));
      if (t < 4.5) {
        props.push({
          kind: 'piece',
          key: 'bk',
          x: kingX + (t > 2.7 && t < 3.2 ? Math.sin(t * 70) * 3 : 0),
          y: 0,
          scale: lerp(4.0, 1.0, shrink),
          tint: 'shadow',
          eyes: 1 - span(t, 3.6, 4.3),
          alpha: 1 - span(t, 4.0, 4.5),
        });
      }

      // El frasco, en alto junto al rey; cuando este cae, vuelve al peldaño y brilla
      const pedestalX = Math.round(w * 0.55);
      if (t >= 4.9) {
        props.push({ kind: 'pedestal', x: pedestalX });
      }
      if (t < 2.9) {
        props.push({ kind: 'jar', x: kingX - 38, y: 44, scale: 1.5, glow: 0.5 });
      } else if (t < 5.2) {
        const fall = ease(span(t, 2.9, 3.7));
        props.push({ kind: 'jar', x: lerp(kingX - 38, pedestalX, fall), y: lerp(44, 2, fall), scale: lerp(1.5, 1, fall), glow: 0.4 });
      } else {
        props.push({ kind: 'jar', x: pedestalX, y: 2, glow: 0.5 + 0.5 * Math.sin(t * 4) });
      }

      // Lluvia de galletas al amanecer
      if (dawn) {
        for (let i = 0; i < 14; i++) {
          const start = 5.2 + (i % 7) * 0.18;
          const fallen = t - start;
          if (fallen > 0) {
            props.push({ kind: 'cookie', x: ((i * 61) % 97) / 97 * w, y: Math.max(0, 150 - fallen * 90), alpha: 1 - span(t, 8.6, 9.2) });
          }
        }
      }
      if (t > 5.2 && t < 7.4) {
        props.push({ kind: 'spark', x: pedestalX + 12, y: 22, phase: t });
        props.push({ kind: 'spark', x: pedestalX - 14, y: 30, phase: t + 0.1 });
      }

      // Recuperado el frasco, el perrito lo celebra
      props.push(...bubble(t, 5.8, 8.2, w * 0.4 + 4, 56, ['jar', 'heart'], w * 0.4));

      // El perrito llega corriendo, salta (dos veces) hacia el rey y, ganado el frasco, se sienta contento
      let dog: StageFrame['dog'];
      let scroll = 0;
      if (t < 1.5) {
        scroll = t * 150;
        dog = { x: lerp(-10, w * 0.3, ease(span(t, 0, 1.5))), y: 0, pose: 'run', gear };
      } else if (t < 2.6) {
        const air = span(t, 1.5, 2.6);
        dog = { x: lerp(w * 0.3, w * 0.5, ease(air)), y: Math.sin(air * Math.PI) * 26 + (air > 0.45 ? Math.sin((air - 0.45) * Math.PI * 1.8) * 22 : 0), pose: 'jump', gear };
      } else if (t < 4.6) {
        // Aterriza ante el rey y, con el golpe dado, vuelve atrás despacio
        scroll = 40 * t;
        dog = { x: lerp(w * 0.5, w * 0.4, ease(span(t, 2.6, 3.4))), y: 0, pose: 'run', gear };
      } else {
        dog = { x: w * 0.4, y: 0, pose: 'happy' };
      }

      return {
        world: dawn ? 'dawn' : 'storm',
        scroll,
        dog,
        props,
        fade: fadeAround(t, EPILOGUE_SECONDS, 0.5, 0.8),
        flash: Math.max(0.85 * (1 - span(t, 2.6, 3.0)) * span(t, 2.58, 2.62), 0.9 * (1 - span(t, 4.6, 5.1)) * span(t, 4.55, 4.62)),
      };
    },
  };
}
