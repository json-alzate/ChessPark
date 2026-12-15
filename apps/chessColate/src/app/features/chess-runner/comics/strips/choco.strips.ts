/**
 * **La historia de Choco**: él le dio cuerda a Antirex aquella noche y lo esconde fatal. Un secreto que pesa, una regla del ajedrez que
 * le cambia la cara («pieza tocada, pieza movida») y la verdad dicha al final. Guion: `docs/personajes/COMICS.md`.
 */

import { ease, lerp, span } from '../../story/story-scenes';
import { CHOCO, closeUp, ComicPage, cookie, dizzy, emote, KIANA, LUNA, m, NANNUKK, NG, shot, sweat, think, ZACK } from '../comic-kit';

const HERO = ['choco'];
const camp = (zone: number) => ({ zone, world: 'night' as const, gloom: 0.4 });

export const CHOCO_STRIPS: readonly ComicPage[] = [
  // 1:3 · «¿Qué escondes?» «¿Yo? Nada.» …y se le cae la llave
  {
    id: 'choco1',
    point: '1:3',
    heroes: HERO,
    panels: [
      {
        sfx: { text: 'whistle', at: 0.9, x: 0.7, y: 14, tilt: 6, size: 'small' },
        say: [{ text: 's1', at: 0.3, x: 0.26 }],
        scene: shot({ zone: 1, cast: [LUNA, CHOCO] }, (t, w) => ({
          props: [...(t > 0.9 ? sweat(t, 0.8, w, 46) : [])],
          members: [m(LUNA, 0.26, w, 'stare'), m(CHOCO, 0.74, w, 'idle', { flip: true })],
        })),
      },
      {
        half: true,
        say: [{ text: 's2', at: 0.4, x: 0.5, y: 8 }],
        scene: shot({ zone: 1, cast: [CHOCO] }, (t, w) => ({
          camera: closeUp(0.5, w, 2.4),
          props: [...sweat(t, 0.62, w, 42)],
          members: [m(CHOCO, 0.5, w, 'happy', { flip: true })],
        })),
      },
      {
        half: true,
        sfx: { text: 'clink', at: 0.6, x: 0.5, y: 60, tilt: -6 },
        say: [{ text: 's3', at: 1.3, x: 0.5, y: 8 }],
        scene: shot({ zone: 1, cast: [CHOCO] }, (t, w) => ({
          camera: closeUp(0.5, w, 1.8),
          props: [{ kind: 'icon', icon: 'key', x: Math.round(w * 0.64), y: Math.round(lerp(30, 0, ease(span(t, 0.2, 0.6)))), scale: 1.4 }, ...sweat(t, 0.42, w, 40)],
          members: [m(CHOCO, 0.42, w, 'idle', { flip: true })],
        })),
      },
    ],
  },

  // 2:2 · duerme mal: en el sueño, la llave y la corona de Antirex
  {
    id: 'choco2',
    point: '2:2',
    heroes: HERO,
    panels: [
      {
        scene: shot({ ...camp(2), cast: [CHOCO] }, (t, w) => ({
          props: [{ kind: 'campfire', x: Math.round(w * 0.24), time: t }, emote('zzz', 0.46, w, 30 + ((t * 8) % 6), 0.6), ...think(t, 0.6, 99, 0.62, w, ['key', 'arrow', 'king'], 50)],
          members: [m(CHOCO, 0.56, w, 'idle')],
        })),
      },
      {
        sfx: { text: 'ouch', at: 0.4, x: 0.5, y: 10, tilt: 10 },
        scene: shot({ ...camp(2), cast: [CHOCO] }, (t, w) => ({
          camera: closeUp(0.5, w, 2.4),
          props: [emote('bang', 0.62, w, 40), ...sweat(t, 0.4, w, 40)],
          members: [m(CHOCO, 0.5, w, 'stare', { y: Math.max(0, Math.sin(span(t, 0.3, 0.7) * Math.PI)) * 6 })],
        })),
      },
    ],
  },

  // 3:5 · NG, recién libre: «Sé lo que hiciste.» …y Choco se desmaya
  {
    id: 'choco3',
    point: '3:5',
    heroes: HERO,
    panels: [
      {
        half: true,
        say: [{ text: 's1', at: 0.4, x: 0.5, y: 8 }],
        scene: shot({ zone: 3, cast: [NG] }, (t, w) => ({
          camera: closeUp(0.5, w, 2.8),
          members: [m(NG, 0.5, w, 'curious', { flip: true })],
        })),
      },
      {
        half: true,
        say: [{ text: 's2', at: 0.5, x: 0.5, y: 8 }],
        scene: shot({ zone: 3, cast: [CHOCO] }, (t, w) => ({
          camera: closeUp(0.5, w, 2.2),
          props: [...sweat(t, 0.62, w, 44), ...sweat(t + 0.3, 0.4, w, 40)],
          members: [m(CHOCO, 0.5, w, 'stare')],
        })),
      },
      {
        sfx: { text: 'plop', at: 1.5, x: 0.3, y: 20, tilt: -8 },
        say: [{ text: 's3', at: 0.3, x: 0.72 }],
        scene: shot({ zone: 3, cast: [CHOCO, NG] }, (t, w) => ({
          props: [...(t > 1.5 ? dizzy(t, 0.28, w, 30) : [])],
          members: [m(CHOCO, 0.28, w, t < 1.4 ? 'stare' : 'hurt'), m(NG, 0.72, w, t > 1.6 ? 'happy' : 'idle', { flip: true })],
        })),
      },
    ],
  },

  // 4:3 · Zack le enseña la regla: pieza tocada, pieza movida (hacerse cargo de lo que uno hizo)
  {
    id: 'choco4',
    point: '4:3',
    heroes: HERO,
    panels: [
      {
        scene: shot({ ...camp(4), cast: [ZACK, CHOCO] }, (t, w) => {
          const nudge = span(t, 0.6, 1.0) - span(t, 1.6, 2.0);
          return {
            props: [cookie('wn', lerp(0.5, 0.56, nudge), w, 0, 0.6), ...(t > 1.6 ? sweat(t, 0.74, w, 44) : [])],
            members: [m(ZACK, 0.24, w, 'idle'), m(CHOCO, 0.74, w, 'idle', { flip: true })],
          };
        }),
      },
      {
        half: true,
        say: [{ text: 's1', at: 0.4, x: 0.5, y: 8 }],
        scene: shot({ ...camp(4), cast: [ZACK] }, (t, w) => ({
          camera: closeUp(0.5, w, 2.4),
          members: [m(ZACK, 0.5, w, 'idle')],
        })),
      },
      {
        half: true,
        scene: shot({ ...camp(4), cast: [CHOCO] }, (t, w) => ({
          camera: closeUp(0.5, w, 2),
          props: [...think(t, 0.4, 99, 0.5, w, ['key'], 46), ...sweat(t, 0.36, w, 38)],
          members: [m(CHOCO, 0.5, w, 'stare', { flip: true })],
        })),
      },
    ],
  },

  // 6:2 · casi lo cuenta… y Nannukk se come la confesión
  {
    id: 'choco5',
    point: '6:2',
    heroes: HERO,
    panels: [
      {
        say: [{ text: 's1', at: 0.4, x: 0.72 }],
        scene: shot({ ...camp(6), cast: [NANNUKK, LUNA, CHOCO] }, (t, w) => ({
          props: [{ kind: 'campfire', x: Math.round(w * 0.5), time: t }, ...sweat(t, 0.76, w, 46)],
          members: [m(NANNUKK, 0.16, w, 'idle'), m(LUNA, 0.32, w, 'idle'), m(CHOCO, 0.76, w, 'idle', { flip: true })],
        })),
      },
      {
        half: true,
        sfx: { text: 'chomp', at: 0.5, x: 0.5, y: 10, tilt: 8 },
        scene: shot({ ...camp(6), cast: [NANNUKK] }, (t, w) => ({
          camera: closeUp(0.5, w, 1.8),
          props: [cookie('wq', 0.62, w, 0, 0.45)],
          members: [m(NANNUKK, 0.48, w, 'eat')],
        })),
      },
      {
        half: true,
        say: [{ text: 's2', at: 0.6, x: 0.5, y: 8 }],
        scene: shot({ ...camp(6), cast: [CHOCO] }, (t, w) => ({
          camera: closeUp(0.5, w, 2.4),
          members: [m(CHOCO, 0.5, w, 'idle', { flip: true })],
        })),
      },
    ],
  },

  // 7:6 · «Fui yo.» Kiana se despierta tarde, Zack perdona y Nannukk abraza (decir la verdad)
  {
    id: 'choco6',
    point: '7:6',
    heroes: HERO,
    panels: [
      {
        say: [{ text: 's1', at: 0.5, x: 0.5, y: 6 }],
        scene: shot({ zone: 7, cast: [CHOCO], gloom: 0.3 }, (t, w) => ({
          camera: closeUp(0.5, w, lerp(1.2, 2.2, ease(span(t, 0, 1)))),
          props: [...sweat(t, 0.6, w, 44)],
          members: [m(CHOCO, 0.5, w, 'idle')],
        })),
      },
      {
        half: true,
        say: [{ text: 's2', at: 0.6, x: 0.5, y: 6 }],
        scene: shot({ zone: 7, cast: [KIANA], gloom: 0.3 }, (t, w) => ({
          camera: closeUp(0.5, w, 1.8),
          members: [m(KIANA, 0.5, w, t < 0.4 ? 'sleep' : 'idle')],
        })),
      },
      {
        half: true,
        say: [{ text: 's3', at: 0.4, x: 0.5, y: 6 }],
        scene: shot({ zone: 7, cast: [ZACK, CHOCO, NANNUKK], gloom: 0.25 }, (t, w) => ({
          camera: closeUp(0.5, w, 1.3),
          props: [...(t > 1.6 ? [emote('heart', 0.5, w, 58)] : [])],
          members: [m(ZACK, 0.26, w, 'idle'), m(CHOCO, 0.5, w, t > 1.6 ? 'happy' : 'idle'), m(NANNUKK, lerp(0.95, 0.72, ease(span(t, 1.0, 1.6))), w, t > 1.6 ? 'happy' : 'run', { flip: true })],
        })),
      },
    ],
  },
];
