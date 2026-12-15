/**
 * Las piezas con que se monta **el cómic de la manada** (`runner-comics.ts`): los tipos, la viñeta (`shot`, con su cámara para los
 * primeros planos) y atajos para poner personajes, jefes, galletas con forma de pieza, globos y gestos (sudor, mareo, enfado). Se cuenta
 * como un cómic de verdad: planos generales y primeros planos, bocadillos cortos y con chiste (`say`), onomatopeyas (`sfx`), cartelas de
 * narrador (`caption`) y recuerdos en sepia (`flashback`).
 *
 * Cada viñeta es una escena del escenario de la historia (`StoryScene`) que se mueve unos segundos y se queda quieta en su último
 * fotograma; el lector (`components/runner-comic`) la enseña recortada a una franja (el suelo y lo que pasa encima: lo de arriba va por
 * debajo de `y` 90). Puro: sin Angular ni almacenamiento.
 */

import { RunnerWorld } from '../campaign/runner-curriculum';
import { zoneBoss, zonePlan } from '../levels/runner-level-points';
import { BubbleIcon } from '../rendering/pixel-art';
import { StageFrame, StageMember, StageProp } from '../rendering/stage';
import { bubble, StoryScene } from '../story/story-scenes';

/** Una palabra grande de cómic encima de la viñeta («¡CRAC!»): clave de `CHESS_RUNNER.comics.sfx`. */
export interface ComicSfx {
  text: string;
  /** Segundo de la viñeta en que salta. */
  at?: number;
  /** Dónde, de 0 a 1 del ancho (su centro). */
  x?: number;
  /** Px desde arriba de la franja. */
  y?: number;
  /** Grados de inclinación. */
  tilt?: number;
  /** `small`: un susurro («auu…»). */
  size?: 'small' | 'big';
}

/** Un bocadillo corto (cinco o seis palabras): clave de la página. */
export interface ComicSay {
  text: string;
  at?: number;
  /** Hacia quién apunta la colita, de 0 a 1 del ancho de la viñeta. */
  x?: number;
  y?: number;
}

export interface ComicPanel {
  /** La viñeta: una escena corta que acaba quieta (se crea al abrir la página, para que vuelva a moverse). */
  scene: () => StoryScene;
  /** Un recuerdo: se ve en sepia. */
  flashback?: boolean;
  /** Media viñeta: dos van una al lado de la otra (para reacciones y primeros planos). */
  half?: boolean;
  /** La cartela del narrador, arriba a la izquierda (clave de la página). */
  caption?: string;
  sfx?: ComicSfx;
  /** Uno o dos bocadillos (el segundo contesta al primero). */
  say?: readonly ComicSay[];
}

export interface ComicPage {
  /** Su id, con el que van sus textos (`CHESS_RUNNER.comics.pages.<id>`) y con el que se recuerda que ya se leyó. */
  id: string;
  /**
   * El punto normal del mapa (nunca un jefe ni un campamento) tras el que sale: al **terminarlo** con su personaje. `null`: la
   * introducción, para todos.
   */
  point: string | null;
  /** De quién es la tira (ids de la manada, p. ej. `'luna'`); sin la lista, es de todos (la introducción). */
  heroes?: readonly string[];
  /** Sus viñetas (de dos a tres en una tira); vacía: **por dibujar** (se enseña su guion, `plan`). */
  panels: readonly ComicPanel[];
}

export const PANEL_SECONDS = 3;

/** La tira de un personaje de la manada en las escenas. */
export const strip = (name: string): string => `${name}_monstruo`;
export const LUNA = strip('luna');
export const NG = strip('gatita');
export const CHOCO = strip('choco');
export const NANNUKK = strip('nannukk');
export const ROMEO = strip('romeo');
export const ZACK = strip('zack');
export const KIANA = strip('kiana');
export const MARYLUNA = strip('maryluna');
export const TONY = strip('tony');
export const TORMENTA = strip('tormenta');

/** El jefe de cada zona (id de `bosses.json`). */
export const bossOf = (zone: number): string => zoneBoss(zone) ?? 'ardilla';

export interface ShotOptions {
  /** La zona cuyo fondo y luz se usan (7: el castillo-taller); sin ella, `chapter` y `world`. */
  zone?: number;
  chapter?: number;
  world?: RunnerWorld;
  cast?: readonly string[];
  bosses?: readonly string[];
  gloom?: number;
  flash?: (t: number) => number;
  duration?: number;
}

export interface ShotDraw {
  members?: StageMember[];
  props?: StageProp[];
  scroll?: number;
  /** El plano: a qué punto (x lógica) y cuánto se acerca. */
  camera?: StageFrame['camera'];
}

/** Una viñeta: lo que hay en ella en el segundo `t` para un ancho `w`. Entra con un fundido corto y no sale a negro. */
export function shot(options: ShotOptions, draw: (t: number, w: number) => ShotDraw): () => StoryScene {
  const plan = options.zone ? zonePlan(options.zone) : null;
  const chapter = options.chapter ?? plan?.backdropChapter ?? 0;
  const world = options.world ?? plan?.world ?? 'day';
  const duration = options.duration ?? PANEL_SECONDS;
  return () => ({
    id: 'comic',
    chapter,
    duration,
    cast: options.cast,
    bosses: options.bosses,
    frame(t, w) {
      const { members = [], props = [], scroll = 0, camera } = draw(t, w);
      return {
        world,
        scroll,
        dog: null,
        members,
        props,
        fade: Math.max(0, 1 - t / 0.3),
        flash: options.flash?.(t) ?? 0,
        gloom: options.gloom ?? 0,
        camera,
      };
    },
  });
}

/** Un relámpago que dura un instante, en el segundo `at`. */
export const lightning =
  (at: number, strength = 0.6) =>
  (t: number): number =>
    t > at && t < at + 0.2 ? strength * (1 - (t - at) / 0.2) : 0;

/** Un personaje en `x` (de 0 a 1 del ancho) con una animación de su tira. */
export function m(id: string, x: number, w: number, anim: string, extra: Partial<StageMember> = {}): StageMember {
  return { id, x: Math.round(w * x), y: 0, pose: 'idle', anim, ...extra };
}

/** Una galleta con forma de pieza (`wp`, `wn`, `wb`, `wr`, `wq`, `wk`): las del rastro del panadero. */
export function cookie(key: string, x: number, w: number, y = 0, scale = 0.85, tint: 'cookie' | 'gold' = 'cookie'): StageProp {
  return { kind: 'piece', key, x: Math.round(w * x), y, scale, tint };
}

/** Un globo de dibujitos sobre quien está en `x` (de 0 a 1 del ancho), de `from` a `to`. */
export function think(t: number, from: number, to: number, x: number, w: number, icons: readonly BubbleIcon[], y = 54): StageProp[] {
  return bubble(t, from, to, Math.round(w * x), y, icons, Math.round(w * x));
}

/** Un jefe (o Antirex: `rey`) en `x`, de pie en el suelo. */
export function boss(id: string, x: number, w: number, anim: string, t: number, extra: Partial<Extract<StageProp, { kind: 'boss' }>> = {}): StageProp {
  return { kind: 'boss', id, anim, x: Math.round(w * x), y: 0, scale: id === 'rey' ? 0.6 : 0.62, time: t, ...extra };
}

/** Un primer plano: la cámara se acerca `zoom` veces al punto `x` (de 0 a 1 del ancho). */
export const closeUp = (x: number, w: number, zoom = 2.2, y = 0): StageFrame['camera'] => ({ x: Math.round(w * x), zoom, y });

/** Un dibujito suelto junto a una cabeza (en `x` de 0 a 1 y `y` px sobre el suelo): sudor, enfado, corazón… */
export function emote(icon: BubbleIcon, x: number, w: number, y: number, scale = 0.8, alpha = 1): StageProp {
  return { kind: 'icon', icon, x: Math.round(w * x), y: Math.round(y), scale, alpha };
}

/** Gotas de sudor que resbalan junto a una cabeza (el que miente, el que se asusta). */
export function sweat(t: number, x: number, w: number, y: number): StageProp[] {
  return [0, 0.5].map((phase) => {
    const p = (t * 1.4 + phase) % 1;
    return emote('tear', x + 0.02 * (phase ? 1 : -1), w, y - p * 8, 0.6, 1 - p);
  });
}

/** Estrellitas que dan vueltas sobre una cabeza: mareo. */
export function dizzy(t: number, x: number, w: number, y: number): StageProp[] {
  return [0, 1, 2].map((i) => {
    const a = t * 5 + (i * Math.PI * 2) / 3;
    return { kind: 'star' as const, x: Math.round(w * x + Math.cos(a) * 9), y: Math.round(y + Math.sin(a) * 3), scale: 0.6, filled: true };
  });
}

/** Una lluvia de gotas (la trompa de Splash). */
export function splash(t: number, from: number, w: number): StageProp[] {
  if (t < from) return [];
  return Array.from({ length: 9 }, (_, i) => {
    const p = ((t - from) * 1.3 + i / 9) % 1;
    return emote('tear', ((i * 37) % 100) / 100, w, 90 - p * 90, 0.7);
  });
}
