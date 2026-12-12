/**
 * **La introducción del cómic**, para todos: «El invento» (el panadero construye a Antirex para tener con quién jugar) y «La última
 * partida» (la manada entra ladrando, «¡Ahora vuelvo!», y 2191 días después sigue siendo su turno). Después, cada personaje tiene su
 * propia historia en tiras cortas (`strips/`). Guion: `docs/personajes/COMICS.md`.
 *
 * Coordenadas: `x` de 0 a 1 del ancho de la viñeta; `y`, px lógicos sobre el suelo. Los bocadillos apuntan con `x` a la pantalla (en un
 * primer plano, el personaje enfocado queda en 0.5).
 */

import { ease, lerp, span } from '../story/story-scenes';
import { boss, CHOCO, closeUp, ComicPage, emote, lightning, m, NG, shot, sweat } from './comic-kit';

/** La panadería, de noche (los recuerdos). */
const BAKERY_NIGHT = { chapter: 0, world: 'night' as const };

export const INTRO_PAGES: readonly ComicPage[] = [
  // ------------------------------------------------------------------ al empezar: el panadero construye a Antirex para tener rival
  {
    id: 'origin',
    point: null,
    panels: [
      {
        flashback: true,
        caption: 'cap',
        sfx: { text: 'tacTac', at: 0.3, x: 0.32, y: 52, tilt: -6 },
        scene: shot({ ...BAKERY_NIGHT, bosses: ['rey'] }, (t, w) => ({
          props: [
            { kind: 'bakery', x: Math.round(w * 0.12), lit: 1, time: t },
            { kind: 'table', x: Math.round(w * 0.5) },
            { kind: 'baker', x: Math.round(w * 0.3), y: 0, pose: 'happy', time: t, tilt: Math.sin(t * 14) * 0.12 },
            boss('rey', 0.72, w, 'idle', 0, { flip: true, grey: 1 }),
            { kind: 'gear', x: Math.round(w * 0.46), y: 24, scale: 0.7, angle: t * 2 },
            { kind: 'gear', x: Math.round(w * 0.54), y: 30, scale: 0.5, angle: -t * 3 },
          ],
        })),
      },
      {
        flashback: true,
        half: true,
        say: [{ text: 's1', at: 0.5, x: 0.5, y: 8 }],
        scene: shot({ ...BAKERY_NIGHT }, (t, w) => ({
          camera: closeUp(0.5, w, 2.4),
          props: [
            { kind: 'baker', x: Math.round(w * 0.5), y: 0, pose: 'happy', time: 0, tilt: Math.sin(t * 10) * 0.06 },
            { kind: 'gear', x: Math.round(w * 0.6), y: 30, scale: 0.6, angle: t * 4, glow: 0.4 + 0.3 * Math.sin(t * 6) },
            ...sweat(t, 0.42, w, 40),
          ],
        })),
      },
      {
        flashback: true,
        half: true,
        sfx: { text: 'bzzt', at: 0.5, x: 0.5, y: 8, tilt: 8 },
        scene: shot({ ...BAKERY_NIGHT, bosses: ['rey'], flash: lightning(0.5, 0.8) }, (t, w) => ({
          camera: closeUp(0.5, w, 1.5),
          props: [
            boss('rey', 0.5, w, t > 1.2 ? 'happy' : 'idle', t > 0.6 ? t : 0, { flip: true, grey: 1 - ease(span(t, 0.6, 1.4)) }),
            ...(t > 1.4 ? [emote('bang', 0.62, w, 52)] : []),
          ],
        })),
      },
      {
        flashback: true,
        say: [
          { text: 's2', at: 0.5, x: 0.72 },
          { text: 's3', at: 1.6, x: 0.3, y: 44 },
        ],
        scene: shot({ ...BAKERY_NIGHT, bosses: ['rey'] }, (t, w) => ({
          props: [
            { kind: 'bakery', x: Math.round(w * 0.12), lit: 1, time: t },
            { kind: 'table', x: Math.round(w * 0.5) },
            { kind: 'baker', x: Math.round(w * 0.3), y: 0, pose: 'happy', time: t },
            boss('rey', 0.72, w, 'happy', t, { flip: true }),
            ...(t > 1.8 ? [emote('heart', 0.5, w, 50 + Math.sin(t * 3) * 2)] : []),
          ],
        })),
      },
    ],
  },

  // ------------------------------------------------------------------ 0 · al empezar: la partida de cada noche
  {
    id: 'p0',
    point: null,
    panels: [
      {
        flashback: true,
        caption: 'cap',
        say: [{ text: 's1', at: 0.6, x: 0.72 }],
        scene: shot({ ...BAKERY_NIGHT, bosses: ['rey'] }, (t, w) => ({
          props: [
            { kind: 'bakery', x: Math.round(w * 0.12), lit: 1, time: t },
            { kind: 'table', x: Math.round(w * 0.5) },
            { kind: 'baker', x: Math.round(w * 0.3), y: 0, pose: 'happy', time: t },
            boss('rey', 0.72, w, 'idle', t, { flip: true }),
          ],
        })),
      },
      {
        flashback: true,
        half: true,
        say: [{ text: 's2', at: 0.4, x: 0.5, y: 8 }],
        scene: shot({ ...BAKERY_NIGHT }, (t, w) => ({
          camera: closeUp(0.5, w, 2.4),
          props: [{ kind: 'baker', x: Math.round(w * 0.5), y: 0, pose: 'happy', time: 0 }, emote('question', 0.62, w, 34 + Math.sin(t * 4))],
        })),
      },
      {
        flashback: true,
        half: true,
        sfx: { text: 'woof', at: 0.3, x: 0.5, y: 8, tilt: -8 },
        scene: shot({ ...BAKERY_NIGHT, cast: [CHOCO, NG] }, (t, w) => {
          const p = ease(span(t, 0, 1.4));
          return {
            members: [
              m(NG, lerp(-0.1, 1.2, p), w, 'run', { y: Math.abs(Math.sin(t * 8)) * 6 }),
              m(CHOCO, lerp(-0.6, 0.9, p), w, 'dash'),
            ],
          };
        }),
      },
      {
        flashback: true,
        say: [{ text: 's3', at: 0.5, x: 0.3 }],
        scene: shot({ ...BAKERY_NIGHT, bosses: ['rey'] }, (t, w) => ({
          props: [
            { kind: 'table', x: Math.round(w * 0.5) },
            { kind: 'baker', x: Math.round(w * lerp(0.3, -0.15, ease(span(t, 1.2, 2.4)))), y: 0, pose: 'happy', time: t },
            boss('rey', 0.72, w, 'idle', t, { flip: true }),
            ...(t > 2.4 ? [emote('question', 0.72, w, 58)] : []),
          ],
        })),
      },
      {
        caption: 'cap2',
        say: [{ text: 's4', at: 1.0, x: 0.5, y: 34 }],
        scene: shot({ ...BAKERY_NIGHT, bosses: ['rey'], gloom: 0.9 }, (t, w) => ({
          camera: closeUp(0.6, w, lerp(1, 1.8, ease(span(t, 0, 1.2)))),
          props: [{ kind: 'table', x: Math.round(w * 0.42) }, boss('rey', 0.6, w, 'idle', t, { flip: true })],
        })),
      },
    ],
  },
];
