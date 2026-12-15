/**
 * **La historia de NG**, corta como su paso por el camino (de su jaula, en `3:4`, a su despedida, en `6:6`): la gata que lo sabe todo,
 * que no da las gracias pero cuida de todos, y que un día sigue una luz. Guion: `docs/personajes/COMICS.md`.
 */

import { ease, lerp, span } from '../../story/story-scenes';
import { CHOCO, closeUp, ComicPage, emote, LUNA, m, NANNUKK, NG, shot, sweat, TONY } from '../comic-kit';

const HERO = ['gatita'];
const camp = (zone: number) => ({ zone, world: 'night' as const, gloom: 0.4 });

export const NG_STRIPS: readonly ComicPage[] = [
  // 3:5 · recién libre, con toda su dignidad: «Llegas tarde.» …y una voltereta cuando nadie mira
  {
    id: 'ng1',
    point: '3:5',
    heroes: HERO,
    panels: [
      {
        say: [{ text: 's1', at: 0.8, x: 0.66 }],
        scene: shot({ zone: 3, cast: [LUNA, NG] }, (t, w) => ({
          props: [{ kind: 'cage', x: Math.round(w * 0.88), y: 0, empty: true }],
          members: [m(LUNA, 0.28, w, 'happy'), m(NG, 0.66, w, 'idle', { flip: true })],
        })),
      },
      {
        scene: shot({ zone: 3, cast: [LUNA, NG] }, (t, w) => ({
          camera: closeUp(0.5, w, 1.6),
          props: [...(t > 1.0 ? [emote('heart', 0.5, w, 44), emote('heart', 0.6, w, 50, 0.6)] : [])],
          members: [m(LUNA, lerp(0.3, -0.3, ease(span(t, 0, 0.8))), w, 'run', { flip: true }), m(NG, 0.55, w, t > 0.8 ? 'flip' : 'idle')],
        })),
      },
    ],
  },

  // 4:2 · ella lo ve todo: el miedo de Tony, la llave de Choco
  {
    id: 'ng2',
    point: '4:2',
    heroes: HERO,
    panels: [
      {
        half: true,
        scene: shot({ ...camp(4), cast: [NANNUKK, TONY] }, (t, w) => ({
          camera: closeUp(0.5, w, 1.6),
          props: [...sweat(t, 0.66, w, 34)],
          members: [m(NANNUKK, 0.42, w, 'idle'), m(TONY, 0.66, w, 'scared', { scale: 0.9 })],
        })),
      },
      {
        half: true,
        scene: shot({ ...camp(4), cast: [CHOCO] }, (t, w) => ({
          camera: closeUp(0.5, w, 1.8),
          props: [{ kind: 'icon', icon: 'key', x: Math.round(w * 0.32), y: 0, scale: 1.2 }, ...sweat(t, 0.6, w, 40)],
          members: [m(CHOCO, 0.5, w, 'idle', { flip: true })],
        })),
      },
      {
        say: [{ text: 's1', at: 0.6, x: 0.5, y: 8 }],
        scene: shot({ ...camp(4), cast: [NG] }, (t, w) => ({
          camera: closeUp(0.5, w, lerp(1.4, 2.8, ease(span(t, 0, 1.2)))),
          members: [m(NG, 0.5, w, 'curious')],
        })),
      },
    ],
  },

  // 5:4 · de noche, una lucecita lejos que solo ella mira (lo que viene)
  {
    id: 'ng3',
    point: '5:4',
    heroes: HERO,
    panels: [
      {
        scene: shot({ ...camp(5), cast: [NG] }, (t, w) => ({
          props: [{ kind: 'spark', x: Math.round(w * 0.9), y: 70, phase: t }, { kind: 'campfire', x: Math.round(w * 0.12), time: t }],
          members: [m(NG, 0.5, w, 'curious')],
        })),
      },
      {
        half: true,
        scene: shot({ ...camp(5), cast: [NG] }, (t, w) => ({
          camera: closeUp(0.5, w, 2.8),
          props: [emote('star', 0.6, w, 44 + Math.sin(t * 3) * 2, 0.5, 0.5 + 0.5 * Math.sin(t * 4))],
          members: [m(NG, 0.5, w, 'idle')],
        })),
      },
      {
        half: true,
        scene: shot({ ...camp(5), cast: [NG, CHOCO] }, (t, w) => ({
          camera: closeUp(0.5, w, 1.6),
          props: [emote('zzz', 0.34, w, 32 + ((t * 8) % 6), 0.6)],
          members: [m(CHOCO, 0.34, w, 'idle'), m(NG, 0.64, w, 'idle', { flip: true })],
        })),
      },
    ],
  },

  // 6:5 · antes de irse, le deja la llave a Choco: guarda su secreto (sin palabras)
  {
    id: 'ng4',
    point: '6:5',
    heroes: HERO,
    panels: [
      {
        half: true,
        scene: shot({ ...camp(6), cast: [NG, CHOCO] }, (t, w) => {
          const drop = span(t, 0.6, 1.0);
          return {
            camera: closeUp(0.5, w, 1.6),
            props: [emote('zzz', 0.3, w, 46), { kind: 'icon', icon: 'key', x: Math.round(w * 0.5), y: Math.round(10 * (1 - drop)), scale: 1.4 }, ...(t > 1.3 ? [emote('heart', 0.68, w, 36)] : [])],
            members: [m(CHOCO, 0.3, w, 'idle'), m(NG, 0.68, w, 'idle', { flip: true })],
          };
        }),
      },
      {
        half: true,
        scene: shot({ ...camp(6), cast: [NG] }, (t, w) => ({
          props: [{ kind: 'spark', x: Math.round(w * 0.9), y: 60, phase: t }],
          members: [m(NG, lerp(0.4, 0.8, ease(span(t, 0.4, 2.2))), w, t < 0.4 ? 'idle' : 'run')],
        })),
      },
    ],
  },
];
