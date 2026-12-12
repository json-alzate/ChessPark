/**
 * La **liberación**: al pasar el nivel de una jaula, el que corre llega hasta ella, la sacude, la cerradura brilla y la jaula salta por
 * los aires; quien estaba dentro (Luna o NG) sale de un brinco, los dos lo celebran y se van corriendo juntos. Sin palabras, como el
 * resto de la historia. La enseña la página antes de la tarjeta de «¡Libre!» (`playLevelFlag`); el Laboratorio también la reproduce.
 */

import { RunnerWorld } from '../campaign/runner-curriculum';
import { StageMember, StageProp } from '../rendering/stage';
import { bubble, ease, fadeAround, lerp, span, StoryScene } from './story-scenes';

export const RESCUE_SECONDS = 6.2;

/** La jaula del Rey (la misma lata de sombra del prólogo), algo más grande que un monstruo. */
const CAGE_SCALE = 1.35;

export interface RescueSceneOptions {
  /** Quién corre (id de la manada: `choco`, `kiana`…). */
  hero: string;
  /** Quién sale de la jaula (ids de la manada); casi siempre una. */
  rescued: readonly string[];
  /** El mundo y el capítulo del fondo: los del nivel de la jaula. */
  world: RunnerWorld;
  chapter: number;
}

const strip = (id: string) => `${id}_monstruo`;

export function rescueScene(options: RescueSceneOptions): StoryScene {
  const { hero, rescued, world, chapter } = options;
  const heroId = strip(hero);
  const freed = rescued.map(strip);
  return {
    id: 'rescue',
    chapter,
    duration: RESCUE_SECONDS,
    cast: [heroId, ...freed],
    // Llega corriendo, frena y se asusta al ver la jaula; la sacude dos veces; la cerradura brilla y salta; la jaula sale volando
    // con un estallido de galletas; quien estaba dentro aterriza, aúllan los dos y se van corriendo
    sound: {
      beds: [
        { at: 0, bed: 'suspense' },
        { at: 3.0, bed: null },
      ],
      cues: [
        { at: 1.3, sfx: 'skid' },
        { at: 1.4, sfx: 'alert' },
        { at: 2.05, sfx: 'knock' },
        { at: 2.45, sfx: 'knock' },
        { at: 2.85, sfx: 'sparkle' },
        { at: 3.0, sfx: 'unlock' },
        { at: 3.05, sfx: 'poof' },
        { at: 3.1, sfx: 'cookiePop', every: 0.1, until: 3.5 },
        { at: 3.15, sfx: 'jump' },
        { at: 3.7, sfx: 'land', vol: 0.6 },
        { at: 3.9, jingle: 'rescue' },
        { at: 4.1, sfx: 'howl', vol: 0.7 },
      ],
    },
    frame(t, w) {
      const props: StageProp[] = [];
      const members: StageMember[] = [];
      const cageX = Math.round(w * 0.66);
      const stopX = Math.round(w * 0.38);

      // La jaula: quieta con alguien dentro (le parpadean los ojos), tiembla con cada sacudida y, al abrirse, sale volando
      const shake = t >= 2.0 && t < 2.8 ? Math.sin((t - 2.0) * 40) * 1.6 : 0;
      const burst = span(t, 3.0, 3.9);
      if (burst < 1) {
        props.push({
          kind: 'cage',
          shadow: true,
          empty: t >= 3.0,
          x: cageX + shake + burst * 30,
          y: burst * burst * 170,
          scale: CAGE_SCALE,
          blink: t < 3.0 && Math.sin(t * 2.3) > 0.9,
        });
      }
      if (t >= 2.75 && t < 3.15) {
        props.push({ kind: 'spark', x: cageX, y: 18, phase: t });
      }

      // El que corre: llega, frena con sorpresa, sacude la jaula, lo celebra y se va con su compañero
      const leaving = span(t, 4.9, RESCUE_SECONDS);
      let heroX = t < 1.3 ? lerp(-20, stopX, ease(span(t, 0, 1.3))) : stopX;
      let heroAnim = t < 1.3 ? 'run' : 'idle';
      if (t >= 2.0 && t < 2.8) {
        heroX += Math.abs(Math.sin((t - 2.0) * Math.PI * 2.5)) * 10;
      } else if (t >= 3.1 && t < 4.1) {
        heroAnim = 'happy';
      } else if (t >= 4.1 && t < 4.9) {
        heroAnim = 'howl';
      }
      if (leaving > 0) {
        heroX = stopX + leaving * leaving * (w * 0.9);
        heroAnim = 'run';
      }
      members.push({ id: heroId, x: heroX, y: 0, pose: 'idle', anim: heroAnim });

      // Quien estaba dentro: sale de un brinco al abrirse la jaula, aterriza junto al otro, aúlla y se van juntos
      if (t >= 3.0) {
        freed.forEach((id, i) => {
          const hop = span(t, 3.05 + i * 0.12, 3.7 + i * 0.12);
          const landX = stopX + 34 + i * 26;
          let x = lerp(cageX, landX, ease(hop));
          let y = hop < 1 ? Math.sin(hop * Math.PI) * 46 : 0;
          let anim = hop < 1 ? 'jump' : t < 4.1 ? 'happy' : t < 4.9 ? 'howl' : 'run';
          if (leaving > 0) {
            x = landX + leaving * leaving * (w * 0.9);
            y = 0;
            anim = 'run';
          }
          members.push({ id, x, y, pose: 'idle', anim, flip: hop < 1 });
        });
      }

      // Las galletas del estallido
      if (t >= 3.05 && t < 3.85) {
        const since = t - 3.05;
        for (let i = 0; i < 7; i++) {
          const spread = (i / 6 - 0.5) * 2;
          props.push({
            kind: 'cookie',
            x: cageX + spread * 34 * Math.min(1, since * 1.6),
            y: Math.max(0, 26 + 50 * since - 120 * since * since),
            alpha: 1 - span(t, 3.55, 3.85),
          });
        }
      }

      // Los globos: la sorpresa al ver la jaula y, ya libres, un corazón
      if (t >= 1.4 && t < 2.0) {
        props.push({ kind: 'alert', x: stopX + 6, y: 40 });
      }
      props.push(...bubble(t, 4.1, 4.85, stopX + 18, 54, ['heart'], stopX + 18));

      return {
        world,
        scroll: t < 1.3 ? t * 130 : 1.3 * 130 + leaving * leaving * 260,
        dog: null,
        members,
        props,
        fade: fadeAround(t, RESCUE_SECONDS, 0.35, 0.5),
        flash: t >= 3.0 ? 0.45 * (1 - span(t, 3.0, 3.3)) : 0,
      };
    },
  };
}
