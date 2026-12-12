/**
 * **La historia de Luna**, en tiras cortas que salen al terminar algunos puntos normales del mapa (nunca en jefes ni campamentos).
 * Pequeñita y sin miedo a nada, aprende que hasta un peón necesita a los demás para coronar. Guion: `docs/personajes/COMICS.md`.
 */

import { ease, lerp, span } from '../../story/story-scenes';
import { closeUp, ComicPage, cookie, dizzy, emote, lightning, LUNA, m, MARYLUNA, NANNUKK, NG, shot, sweat, TONY } from '../comic-kit';

const HERO = ['luna'];

export const LUNA_STRIPS: readonly ComicPage[] = [
  // 1:2 · una sombra enorme… de una galleta diminuta (el miedo es más grande que la cosa)
  {
    id: 'luna1',
    point: '1:2',
    heroes: HERO,
    panels: [
      {
        sfx: { text: 'grr', at: 1.0, x: 0.3, y: 16, tilt: -8 },
        scene: shot({ zone: 1, cast: [LUNA] }, (t, w) => ({
          props: [{ kind: 'piece', key: 'wn', x: Math.round(w * 0.7), y: 0, scale: 3.2, tint: 'shadow' }],
          members: [m(LUNA, lerp(0.05, 0.3, ease(span(t, 0, 0.8))), w, t < 0.8 ? 'run' : 'stare')],
        })),
      },
      {
        half: true,
        scene: shot({ zone: 1 }, (t, w) => ({
          camera: closeUp(0.5, w, 3),
          props: [cookie('wn', 0.5, w, 0, 0.45), ...(t > 0.8 ? [emote('question', 0.5, w, 20, 0.5)] : [])],
        })),
      },
      {
        half: true,
        sfx: { text: 'chomp', at: 0.7, x: 0.5, y: 10, tilt: 8 },
        scene: shot({ zone: 1, cast: [LUNA] }, (t, w) => ({
          camera: closeUp(0.5, w, 2.4),
          props: [...(t < 0.7 ? [cookie('wn', 0.6, w, 0, 0.45)] : []), ...(t > 1.2 ? [emote('heart', 0.58, w, 34)] : [])],
          members: [m(LUNA, 0.48, w, t < 1.2 ? 'bite' : 'happy')],
        })),
      },
    ],
  },

  // 2:5 · «agáchate antes de saltar»… «yo no me agacho» (retroceder un poco para llegar más lejos)
  {
    id: 'luna2',
    point: '2:5',
    heroes: HERO,
    panels: [
      {
        say: [{ text: 's1', at: 0.3, x: 0.3 }],
        scene: shot({ zone: 2, cast: [NANNUKK, LUNA] }, (t, w) => {
          const hop = Math.sin(span(t, 1.0, 1.8) * Math.PI);
          return {
            props: [{ kind: 'pedestal', x: Math.round(w * 0.5) }],
            members: [m(NANNUKK, lerp(0.3, 0.7, span(t, 1.0, 1.8)), w, t < 0.9 ? 'idle' : t < 1.8 ? 'jump' : 'land', { y: hop * 34 }), m(LUNA, 0.12, w, 'idle')],
          };
        }),
      },
      {
        half: true,
        say: [{ text: 's2', at: 0.4, x: 0.5, y: 8 }],
        scene: shot({ zone: 2, cast: [LUNA] }, (t, w) => ({
          camera: closeUp(0.5, w, 2.6),
          props: [emote('fire', 0.62, w, 30, 0.7)],
          members: [m(LUNA, 0.5, w, 'stare')],
        })),
      },
      {
        half: true,
        sfx: { text: 'bonk', at: 1.2, x: 0.5, y: 10, tilt: 10 },
        scene: shot({ zone: 2, cast: [LUNA] }, (t, w) => {
          const hop = Math.sin(span(t, 0.6, 1.2) * Math.PI);
          return {
            camera: closeUp(0.5, w, 1.5),
            props: [{ kind: 'pedestal', x: Math.round(w * 0.6) }, ...(t > 1.2 ? dizzy(t, 0.44, w, 30) : [])],
            members: [m(LUNA, t < 1.2 ? lerp(0.3, 0.46, span(t, 0.6, 1.2)) : 0.44, w, t < 0.6 ? 'idle' : t < 1.2 ? 'jump' : 'hurt', { y: hop * 8 })],
          };
        }),
      },
    ],
  },

  // 3:5 · NG ya está libre y se le pega: «Bah.»… y la cola no para (la amistad que no se dice)
  {
    id: 'luna3',
    point: '3:5',
    heroes: HERO,
    panels: [
      {
        scene: shot({ zone: 3, cast: [LUNA, NG] }, (t, w) => ({
          props: [{ kind: 'cage', x: Math.round(w * 0.85), y: 0, empty: true }, ...(t > 1.2 ? [emote('heart', 0.5, w, 40 + Math.sin(t * 3) * 2)] : [])],
          members: [m(LUNA, 0.36, w, 'idle'), m(NG, lerp(0.8, 0.5, ease(span(t, 0, 1.1))), w, t < 1.1 ? 'run' : 'idle', { flip: true })],
        })),
      },
      {
        half: true,
        say: [{ text: 's1', at: 0.4, x: 0.5, y: 8 }],
        scene: shot({ zone: 3, cast: [LUNA] }, (t, w) => ({
          camera: closeUp(0.5, w, 2.6),
          members: [m(LUNA, 0.5, w, 'idle', { flip: true })],
        })),
      },
      {
        half: true,
        sfx: { text: 'wag', at: 0.5, x: 0.5, y: 10, tilt: -6, size: 'small' },
        scene: shot({ zone: 3, cast: [LUNA] }, (t, w) => ({
          camera: closeUp(0.5, w, 2.2),
          props: [emote('heart', 0.36, w, 30 + ((t * 12) % 10), 0.6), emote('heart', 0.66, w, 34 + ((t * 9) % 10), 0.5)],
          members: [m(LUNA, 0.5, w, 'happy', { flip: true })],
        })),
      },
    ],
  },

  // 4:2 · un trueno asusta a todos; Luna le ladra al cielo… y se calla (el valor, con algo de suerte)
  {
    id: 'luna4',
    point: '4:2',
    heroes: HERO,
    panels: [
      {
        sfx: { text: 'boom', at: 0.4, x: 0.5, y: 10, tilt: -6 },
        scene: shot({ zone: 4, cast: [TONY, MARYLUNA, LUNA], flash: lightning(0.35, 0.8), gloom: 0.3 }, (t, w) => ({
          props: [...(t > 0.5 ? [...sweat(t, 0.16, w, 36), ...sweat(t + 0.4, 0.34, w, 34)] : [])],
          members: [m(TONY, 0.16, w, t > 0.4 ? 'scared' : 'idle'), m(MARYLUNA, 0.34, w, t > 0.4 ? 'scared' : 'idle'), m(LUNA, 0.72, w, 'idle', { flip: true })],
        })),
      },
      {
        half: true,
        sfx: { text: 'woof', at: 0.5, x: 0.5, y: 10, tilt: 8 },
        scene: shot({ zone: 4, cast: [LUNA], gloom: 0.3 }, (t, w) => ({
          camera: closeUp(0.5, w, 2.2),
          props: [emote('fire', 0.62, w, 30, 0.7)],
          members: [m(LUNA, 0.5, w, t > 0.4 ? 'howl' : 'stare')],
        })),
      },
      {
        half: true,
        say: [{ text: 's1', at: 0.9, x: 0.5, y: 8 }],
        scene: shot({ zone: 4, cast: [TONY, LUNA] }, (t, w) => ({
          camera: closeUp(0.5, w, 1.6),
          props: [emote('star', 0.3, w, 40, 0.6)],
          members: [m(TONY, 0.3, w, 'idle'), m(LUNA, 0.68, w, 'happy', { flip: true })],
        })),
      },
    ],
  },

  // 5:2 · una roca demasiado alta; Nannukk se tumba de rampa; la palabra más difícil de Luna (pedir ayuda)
  {
    id: 'luna5',
    point: '5:2',
    heroes: HERO,
    panels: [
      {
        sfx: { text: 'bonk', at: 0.9, x: 0.42, y: 14, tilt: -8 },
        scene: shot({ zone: 5, cast: [LUNA] }, (t, w) => {
          const hop = Math.sin(span(t, 0.4, 0.9) * Math.PI);
          return {
            props: [{ kind: 'pedestal', x: Math.round(w * 0.56) }, { kind: 'pedestal', x: Math.round(w * 0.56) + 18 }, ...(t > 1.0 ? dizzy(t, 0.4, w, 30) : [])],
            members: [m(LUNA, 0.4, w, t < 0.4 ? 'idle' : t < 0.9 ? 'jump' : 'hurt', { y: hop * 10 })],
          };
        }),
      },
      {
        half: true,
        scene: shot({ zone: 5, cast: [NANNUKK, LUNA] }, (t, w) => {
          const climb = ease(span(t, 0.8, 1.6));
          return {
            camera: closeUp(0.5, w, 1.4),
            members: [m(NANNUKK, 0.5, w, 'idle'), m(LUNA, lerp(0.2, 0.5, climb), w, climb > 0 && climb < 1 ? 'run' : 'idle', { y: climb * 22 })],
          };
        }),
      },
      {
        half: true,
        say: [{ text: 's1', at: 0.5, x: 0.5, y: 8 }],
        scene: shot({ zone: 5, cast: [LUNA] }, (t, w) => ({
          camera: closeUp(0.5, w, 2.6),
          props: [...sweat(t, 0.62, w, 40)],
          members: [m(LUNA, 0.5, w, 'idle', { flip: true })],
        })),
      },
    ],
  },

  // 7:3 · el peón que llega al final corona (la constancia)
  {
    id: 'luna6',
    point: '7:3',
    heroes: HERO,
    panels: [
      {
        caption: 'cap',
        scene: shot({ zone: 7, cast: [LUNA], gloom: 0.2 }, (t, w) => ({
          props: [cookie('wp', 0.84, w, 0, 0.7, 'gold')],
          members: [m(LUNA, lerp(0.1, 0.62, ease(span(t, 0.2, 2.2))), w, t < 2.2 ? 'run' : 'idle')],
        })),
      },
      {
        half: true,
        say: [{ text: 's1', at: 1.4, x: 0.5, y: 8 }],
        scene: shot({ zone: 7, cast: [LUNA], gloom: 0.2 }, (t, w) => ({
          camera: closeUp(0.5, w, 2.4),
          props: [emote('crown', 0.5, w, lerp(70, 22, ease(span(t, 0.3, 1.2))), 1.2)],
          members: [m(LUNA, 0.5, w, t > 1.2 ? 'happy' : 'stare')],
        })),
      },
      {
        half: true,
        say: [{ text: 's2', at: 0.5, x: 0.5, y: 8 }],
        scene: shot({ zone: 7, cast: [NANNUKK, LUNA], gloom: 0.2 }, (t, w) => ({
          camera: closeUp(0.5, w, 1.4),
          props: [emote('crown', 0.62, w, 30, 0.6)],
          members: [m(NANNUKK, 0.34, w, 'happy'), m(LUNA, 0.62, w, 'idle', { flip: true })],
        })),
      },
    ],
  },
];
