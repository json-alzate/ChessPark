/**
 * Las escenas del viaje por las zonas (guion: `docs/personajes/GUION.md`, actos 2 y 3), sin palabras y cortas, una idea por escena:
 *
 * - `zoneIntroScene` (~4.4 s, la primera vez que se entra a una zona): Antirex cruza el cielo con el panadero, que suelta una galleta;
 *   al fondo espera el jefe de la zona, **gris** y con el engranaje-núcleo latiendo en el pecho. Quien corre frena y le planta cara. En la
 *   zona 7, el castillo-taller: Antirex en persona, entre humo de forja.
 * - `bossFreedScene` (~5 s, al vencer al jefe): el jefe tiembla, el engranaje le salta del pecho y se rompe en el aire; se sienta mareado y
 *   **recupera su color**. Es un rescate, no un castigo.
 * - `farewellScene` (~10.5 s, en el campamento `6:6`): la manada descansa junto al fuego; NG se va a mirar algo más allá, como siempre, y esta
 *   vez no vuelve. La esperan, aúllan por ella y en el cielo aparece una estrellita inquieta.
 * - `finaleScene` (~13 s, tras el mate a Antirex): se le traba el tablero-cerebro, el panadero sale de la lata, amanece y le da a la
 *   máquina la galleta dorada que nunca recibió; Antirex se ríe por primera vez.
 *
 * Como el resto de la historia, cada fotograma es función pura del tiempo.
 */

import { SceneCue } from '../audio/runner-scene-sound';
import { RunnerWorld } from '../campaign/runner-curriculum';
import { zoneBoss, zonePlan } from '../levels/runner-level-points';
import { StageMember, StageProp } from '../rendering/stage';
import { bubble, clamp01, ease, fadeAround, lerp, span, StoryScene } from './story-scenes';

const strip = (id: string) => `${id}_monstruo`;

/** Los jefes de zona se dibujan a esta escala (su celda ronda los 100×84) y Antirex, a la del prólogo. */
const BOSS_SCALE = 0.72;
const KING_SCALE = 0.75;
/** A qué altura (sobre el suelo) llevan el engranaje en el pecho, en proporción a su alto. */
const CHEST = 0.42;
const BOSS_H = 84 * BOSS_SCALE;

/** El mundo y el fondo de una zona (los de su plan); sin plan, el de la primera. */
function zoneLook(zone: number): { world: RunnerWorld; chapter: number } {
  const plan = zonePlan(zone) ?? zonePlan(1);
  return { world: plan?.world ?? 'day', chapter: plan?.backdropChapter ?? 0 };
}

// ------------------------------------------------------------------ llegada a una zona

export interface ZoneIntroOptions {
  zone: number;
  /** Quién corre (id de la manada). */
  hero: string;
  /** NG ya se fue: su estrellita acompaña en el cielo. */
  star?: boolean;
}

const ZONE_INTRO_SECONDS = 4.4;

export function zoneIntroScene(options: ZoneIntroOptions): StoryScene {
  const { zone, hero, star = false } = options;
  const boss = zoneBoss(zone);
  const castle = !boss;
  const heroId = strip(hero);
  const { world, chapter } = zoneLook(zone);
  const cues: SceneCue[] = castle
    ? [
        { at: 0.2, sfx: 'thunderSoft', vol: 0.6 },
        { at: 1.3, sfx: 'gears' },
        { at: 1.9, jingle: 'guardian' },
        { at: 2.5, sfx: 'skid' },
        { at: 2.55, sfx: 'alert' },
        { at: 3.2, sfx: 'shush', vol: 0.7 },
      ]
    : [
        { at: 0.2, sfx: 'swoop', vol: 0.5 },
        { at: 0.9, sfx: 'cookiePop', vol: 0.6 },
        { at: 1.5, sfx: 'gears', vol: 0.8 },
        { at: 1.9, jingle: 'guardian' },
        { at: 2.5, sfx: 'skid' },
        { at: 2.55, sfx: 'alert' },
      ];
  return {
    id: 'zoneIntro',
    chapter,
    duration: ZONE_INTRO_SECONDS,
    cast: [heroId],
    // Antirex sale siempre: cruzando el cielo o, en la zona 7, en persona
    bosses: boss ? [boss, 'rey'] : ['rey'],
    sound: { beds: [{ at: 0, bed: castle ? 'tension' : 'suspense' }], cues },
    frame(t, w) {
      const props: StageProp[] = [];
      const members: StageMember[] = [];
      const bossX = Math.round(w * 0.78);

      // Antirex cruza el cielo con el panadero, que suelta una galleta a escondidas (el rastro sigue)
      if (!castle && t < 2.2) {
        const p = span(t, 0.1, 2.1);
        const kx = lerp(-40, w + 60, p);
        props.push({ kind: 'baker', x: kx - 3, y: 96, pose: 'carried', time: t, tilt: -0.5 });
        props.push({ kind: 'boss', id: 'rey', anim: 'fly', x: kx, y: 104, scale: 0.4, time: t });
      }
      if (!castle && t >= 0.9) {
        const fall = span(t, 0.9, 1.5);
        props.push({ kind: 'cookie', x: lerp(-40, w + 60, span(0.9, 0.1, 2.1)) - 3, y: (1 - fall * fall) * 92 });
      }

      // El jefe (o Antirex en su castillo): aparece al fondo, gris y frío, con el engranaje latiendo en el pecho
      const appear = ease(span(t, 1.3, 2.0));
      if (castle) {
        props.push({ kind: 'boss', id: 'rey', anim: t >= 3.2 && t < 4.0 ? 'shush' : 'idle', x: bossX, y: 0, scale: KING_SCALE, time: t, flip: true, alpha: appear });
      } else if (boss) {
        props.push({ kind: 'boss', id: boss, anim: 'idle', x: bossX, y: 0, scale: BOSS_SCALE, time: t, alpha: appear, grey: 1 });
        props.push({ kind: 'gear', x: bossX, y: BOSS_H * CHEST, scale: 1, angle: t * 1.5, glow: appear * (0.6 + 0.4 * Math.sin(t * 6)), alpha: appear });
      }

      // Quien corre: llega, frena ante el jefe y le planta cara
      const running = t < 2.5;
      const heroX = running ? w * 0.3 : lerp(w * 0.3, w * 0.36, ease(span(t, 2.5, 2.9)));
      const brave = t >= 3.0;
      members.push({ id: heroId, x: heroX, y: 0, pose: running ? 'run' : 'idle', anim: running ? 'run' : brave ? 'howl' : 'idle' });
      if (!running && t < 3.0) {
        props.push({ kind: 'alert', x: heroX + 6, y: 40 });
      }
      // El globo del jefe: un tablero (aquí se pasa resolviendo); el de quien corre, decidido
      props.push(...bubble(t, 2.0, 3.4, bossX - 6, castle ? 92 : 70, ['board', castle ? 'king' : 'question'], bossX));
      props.push(...bubble(t, 3.4, 4.2, heroX + 4, 52, ['fire'], heroX));
      if (star) {
        props.push({ kind: 'star', x: w * 0.18, y: 118 + Math.abs(Math.sin(t * 3)) * 3, scale: 1, filled: true });
      }

      return {
        world,
        scroll: running ? t * 130 : 2.5 * 130,
        dog: null,
        members,
        props,
        fade: fadeAround(t, ZONE_INTRO_SECONDS, 0.4, 0.45),
        flash: 0,
        gloom: castle ? 0.45 : 0.15 * appear,
      };
    },
  };
}

// ------------------------------------------------------------------ el jefe vencido recupera su color

export interface BossFreedOptions {
  zone: number;
  hero: string;
}

const BOSS_FREED_SECONDS = 5;

export function bossFreedScene(options: BossFreedOptions): StoryScene {
  const { zone, hero } = options;
  const boss = zoneBoss(zone) ?? 'ardilla';
  const heroId = strip(hero);
  const { world, chapter } = zoneLook(zone);
  return {
    id: 'bossFreed',
    chapter,
    duration: BOSS_FREED_SECONDS,
    cast: [heroId],
    bosses: [boss],
    // Tiembla y recibe el último golpe; el engranaje salta con un chirrido y se rompe en el aire; el color vuelve con un brillo y,
    // ya libre, una alegría
    sound: {
      cues: [
        { at: 0.1, sfx: 'rumble', vol: 0.5 },
        { at: 0.85, sfx: 'bigHit' },
        { at: 0.95, sfx: 'gears' },
        { at: 1.0, sfx: 'whoosh', vol: 0.6 },
        { at: 1.75, sfx: 'clang' },
        { at: 1.8, sfx: 'poof' },
        { at: 2.2, sfx: 'sparkle' },
        { at: 2.8, sfx: 'sparkle' },
        { at: 3.3, jingle: 'rescue' },
      ],
    },
    frame(t, w) {
      const props: StageProp[] = [];
      const members: StageMember[] = [];
      const bossX = Math.round(w * 0.68);
      const heroX = Math.round(w * 0.3);
      const chestY = BOSS_H * CHEST;

      // El jefe: tiembla gris, recibe el golpe y se sienta mareado; el color le vuelve poco a poco
      const shake = t < 0.9 ? Math.sin(t * 70) * 2 * span(t, 0, 0.3) : 0;
      const colour = ease(span(t, 1.9, 3.0));
      props.push({ kind: 'boss', id: boss, anim: t < 1.0 ? 'hurt' : 'defeated', x: bossX + shake, y: 0, scale: BOSS_SCALE, time: t, grey: 1 - colour });

      // El engranaje: late en el pecho, sale disparado girando y, en lo alto, se rompe en chispas
      if (t < 0.9) {
        props.push({ kind: 'gear', x: bossX + shake, y: chestY, angle: t * 3, glow: 0.6 + 0.4 * Math.sin(t * 14) });
      } else if (t < 1.8) {
        const p = span(t, 0.9, 1.8);
        props.push({ kind: 'gear', x: bossX + p * 26, y: chestY + Math.sin(p * Math.PI) * 46 + p * 20, scale: 1.3, angle: t * 14, glow: 0.8 * (1 - p) });
      }
      if (t >= 1.75 && t < 2.4) {
        props.push({ kind: 'spark', x: bossX + 26, y: chestY + 20, phase: t - 1.75 });
        props.push({ kind: 'spark', x: bossX + 16, y: chestY + 32, phase: t - 1.65 });
      }
      // Al volverle el color, brilla
      if (t >= 2.2 && t < 3.0) {
        props.push({ kind: 'spark', x: bossX - 14, y: 26, phase: t });
        props.push({ kind: 'spark', x: bossX + 12, y: 40, phase: t + 0.2 });
      }

      // Quien corre: espera en guardia, celebra cuando el jefe recupera el color y se le acerca
      const happy = t >= 3.0;
      members.push({ id: heroId, x: happy ? lerp(heroX, heroX + 24, ease(span(t, 3.6, 4.4))) : heroX, y: 0, pose: 'idle', anim: happy ? (t < 3.6 ? 'happy' : 'run') : 'idle' });
      // Ya libre, el jefe sonríe con un corazón
      props.push(...bubble(t, 3.2, 4.6, bossX - 4, 62, ['heart'], bossX));

      return {
        world,
        scroll: 0,
        dog: null,
        members,
        props,
        fade: fadeAround(t, BOSS_FREED_SECONDS, 0.3, 0.5),
        flash: t >= 0.85 ? 0.7 * (1 - span(t, 0.85, 1.15)) : 0,
        gloom: 0.2 * (1 - colour),
      };
    },
  };
}

// ------------------------------------------------------------------ la despedida de NG

export interface FarewellOptions {
  /** Quién se va (hoy, `gatita`). */
  id: string;
  /** Los que la acompañan junto al fuego (ids de la manada, sin ella); se ven dos en un móvil y tres en pantallas anchas. */
  pack: readonly string[];
  /** La zona del campamento (el fondo). */
  zone: number;
}

export const FAREWELL_SECONDS = 10.5;

export function farewellScene(options: FarewellOptions): StoryScene {
  const { id, zone } = options;
  const leaving = strip(id);
  const others = options.pack.slice(0, 3).map(strip);
  const { chapter } = zoneLook(zone);
  // Aúllan uno tras otro, empezando por Luna (o por quien esté primero)
  const howlAt = (i: number) => 6.0 + i * 0.35;
  return {
    id: 'farewell',
    chapter,
    duration: FAREWELL_SECONDS,
    cast: [leaving, ...others],
    sound: {
      beds: [
        { at: 0, bed: 'curious', vol: 0.5 },
        { at: 3.8, bed: null },
      ],
      cues: [
        { at: 1.9, sfx: 'meow', vol: 0.6 },
        { at: 4.6, sfx: 'question', vol: 0.5 },
        ...others.map((_, i) => ({ at: howlAt(i), sfx: 'howl' as const, vol: 0.6 })),
        { at: 7.4, sfx: 'meow', vol: 0.35 },
        { at: 7.6, sfx: 'sparkle' },
        { at: 8.6, jingle: 'soft' as const },
      ],
    },
    frame(t, w) {
      const props: StageProp[] = [];
      const members: StageMember[] = [];
      // En un móvil el lienzo mide unos 180 px lógicos: caben la fogata, NG y dos más
      const fireX = Math.round(w * 0.56);
      const seen = others.slice(0, w < 260 ? 2 : 3);

      props.push({ kind: 'campfire', x: fireX, time: t, lit: 1 - 0.4 * span(t, 8.5, FAREWELL_SECONDS) });

      // La manada, a la izquierda del fuego, de cara a él; miran hacia donde se fue y aúllan
      seen.forEach((member, i) => {
        const x = fireX - 28 - i * 30;
        const anim = t >= howlAt(i) && t < 8.4 ? 'howl' : t < 4.2 && member === 'kiana_monstruo' ? 'sleep' : 'idle';
        members.push({ id: member, x, y: 0, pose: 'idle', anim });
      });

      // NG: junto al fuego, se queda mirando algo más allá, se levanta curiosa y se va; esta vez no vuelve
      const ngStart = fireX + 28;
      const walk = span(t, 2.4, 4.0);
      if (walk < 1) {
        const anim = t < 1.6 ? 'idle' : t < 2.4 ? 'curious' : 'run';
        members.push({ id: leaving, x: lerp(ngStart, w + 30, walk * walk), y: 0, pose: 'idle', anim, alpha: 1 - span(t, 3.4, 4.0) });
      }
      if (t >= 1.6 && t < 2.4) {
        props.push(...bubble(t, 1.6, 2.4, ngStart + 4, 40, ['question'], ngStart));
      }

      // La espera: alguien la busca con la mirada
      if (others.length > 0) {
        props.push(...bubble(t, 4.4, 5.8, fireX - 28 + 4, 46, ['question'], fireX - 28));
      }

      // En el cielo aparece una estrellita que da saltitos, como ella
      if (t >= 7.5) {
        const pop = clamp01((t - 7.5) / 0.4);
        const hop = Math.abs(Math.sin((t - 7.5) * 3.2)) * 4;
        props.push({ kind: 'star', x: w * 0.78, y: 112 + hop, scale: lerp(0.4, 1.2, ease(pop)), filled: true });
        if (t < 8.1) {
          props.push({ kind: 'spark', x: w * 0.78, y: 116, phase: t });
        }
      }

      return {
        world: 'night',
        scroll: 0,
        dog: null,
        members,
        props,
        fade: fadeAround(t, FAREWELL_SECONDS, 0.6, 1.0),
        flash: 0,
        gloom: 0.55,
      };
    },
  };
}

// ------------------------------------------------------------------ el final: el mate a Antirex y el perdón

export interface FinaleOptions {
  /** La manada que llegó (ids); se ven tres en un móvil y cuatro en pantallas anchas, el primero delante. */
  pack: readonly string[];
  /** NG se fue: su estrellita brilla en el amanecer. */
  star?: boolean;
}

export const FINALE_SECONDS = 13;
/** El fondo del final: el de la zona del castillo. */
const FINALE_CHAPTER = 17;

export function finaleScene(options: FinaleOptions): StoryScene {
  const pack = options.pack.slice(0, 4).map(strip);
  const star = options.star ?? false;
  const T_MATE = 2.0;
  const T_JAMMED = 3.3;
  const T_FREE = 4.2;
  const T_DAWN = 5.0;
  const T_GIFT = 7.2;
  const T_LAUGH = 8.3;
  const T_HOWL = 9.4;
  return {
    id: 'finale',
    chapter: FINALE_CHAPTER,
    duration: FINALE_SECONDS,
    cast: pack,
    bosses: ['rey'],
    sound: {
      beds: [
        { at: 0, bed: 'tension' },
        { at: T_MATE, bed: null },
        { at: T_DAWN, bed: 'dawn' },
      ],
      cues: [
        { at: 0.05, sfx: 'thunderSoft' },
        { at: 1.4, sfx: 'think' },
        { at: T_MATE, sfx: 'bigHit' },
        { at: T_MATE + 0.1, sfx: 'gears' },
        { at: 2.6, sfx: 'gears', vol: 0.6 },
        { at: T_JAMMED, sfx: 'poof' },
        { at: T_FREE, sfx: 'unlock' },
        { at: T_FREE + 0.05, sfx: 'cageSlam', vol: 0.5 },
        { at: T_DAWN, sfx: 'sparkle' },
        { at: 6.2, jingle: 'heart' },
        { at: T_GIFT, sfx: 'whoosh', vol: 0.5 },
        { at: T_GIFT + 0.6, sfx: 'coin' },
        { at: T_LAUGH, jingle: 'happy' },
        { at: T_HOWL, sfx: 'howl' },
        { at: T_HOWL + 0.3, sfx: 'howl', vol: 0.6 },
        { at: T_HOWL + 0.6, sfx: 'cookiePop', every: 0.2, until: 11.4, vol: 0.6 },
      ],
    },
    frame(t, w) {
      const props: StageProp[] = [];
      const members: StageMember[] = [];
      const kingX = Math.round(w * 0.76);
      const cageX = Math.round(w * 0.56);
      const dawn = t >= T_DAWN;

      // Antirex: calcula (globo con el tablero), recibe el mate, se le traba el tablero-cerebro y se sienta; al recibir la galleta, se ríe
      const kingAnim = t < T_MATE ? 'idle' : t < T_JAMMED ? 'hurt' : t < T_LAUGH ? 'defeated' : 'happy';
      const jitter = t >= T_MATE && t < T_JAMMED ? Math.sin(t * 60) * 2 : 0;
      props.push({ kind: 'boss', id: 'rey', anim: kingAnim, x: kingX + jitter, y: 0, scale: KING_SCALE, time: t, flip: true });
      props.push(...bubble(t, 0.9, T_MATE, kingX - 8, 96, ['board', 'question'], kingX));
      // Vapor y chispas por las juntas al trabarse
      if (t >= T_MATE && t < T_JAMMED + 0.5) {
        props.push({ kind: 'spark', x: kingX - 10, y: 60, phase: t });
        props.push({ kind: 'spark', x: kingX + 14, y: 44, phase: t + 0.3 });
        props.push({ kind: 'gear', x: kingX - 4 + span(t, T_MATE, T_JAMMED) * 30, y: 70 + Math.sin(span(t, T_MATE, T_JAMMED) * Math.PI) * 30, angle: t * 10, glow: 0.4 });
      }

      // El panadero: encerrado en una lata junto al trono; la lata salta y corre con la manada; luego se acerca a Antirex y le da la galleta
      if (t < T_FREE) {
        props.push({ kind: 'cage', shadow: true, x: cageX, y: 0, scale: 1.5, blink: Math.sin(t * 2.3) > 0.9 });
      } else if (t < T_FREE + 0.8) {
        const p = span(t, T_FREE, T_FREE + 0.8);
        props.push({ kind: 'cage', shadow: true, empty: true, x: cageX + p * 30, y: p * p * 160, scale: 1.5 });
      }
      let bakerX = cageX;
      if (t >= T_FREE + 0.3 && t < 6.0) {
        bakerX = lerp(cageX, w * 0.48, ease(span(t, T_FREE + 0.3, 5.4)));
      } else if (t >= 6.0) {
        bakerX = lerp(w * 0.48, kingX - 30, ease(span(t, 6.0, T_GIFT)));
      }
      if (t >= T_FREE + 0.2) {
        props.push({ kind: 'baker', x: bakerX, y: 0, pose: 'happy', time: t });
      }
      // El perdón: un corazón para la manada, otro para la máquina
      props.push(...bubble(t, 5.2, 6.0, w * 0.48, 60, ['heart'], w * 0.48));
      props.push(...bubble(t, 6.5, T_GIFT + 0.4, bakerX, 60, ['heart', 'arrow', 'cookie'], bakerX));
      // La galleta dorada vuela del panadero al pecho de Antirex
      if (t >= T_GIFT && t < T_GIFT + 0.7) {
        const p = ease(span(t, T_GIFT, T_GIFT + 0.7));
        props.push({ kind: 'cookie', x: lerp(bakerX + 6, kingX - 8, p), y: 26 + Math.sin(p * Math.PI) * 24, scale: 1.4 });
      }
      if (t >= T_GIFT + 0.6 && t < T_LAUGH + 0.4) {
        props.push({ kind: 'spark', x: kingX - 6, y: 44, phase: t });
      }
      // Por primera vez, su globo no tiene números: tiene una galleta
      props.push(...bubble(t, T_LAUGH, 10.6, kingX - 8, 96, ['cookie', 'heart'], kingX));

      // La manada: llega corriendo, espera en guardia, celebra con el panadero y aúlla toda junta
      pack.slice(0, w < 260 ? 3 : 4).forEach((member, i) => {
        const stop = w * 0.38 - i * 24;
        const arrive = ease(span(t, 0, 1.2 + i * 0.1));
        const x = lerp(-30 - i * 22, stop, arrive);
        let anim = arrive < 1 ? 'run' : 'idle';
        if (t >= T_FREE + 0.3 && t < T_HOWL) anim = 'happy';
        if (t >= T_HOWL + i * 0.15 && t < 11.6) anim = 'howl';
        members.push({ id: member, x, y: 0, pose: 'idle', anim });
      });

      // Amanece: lluvia de galletas y, si NG se fue, su estrellita
      if (t >= T_HOWL) {
        for (let i = 0; i < 12; i++) {
          const fallen = t - (T_HOWL + (i % 6) * 0.22);
          if (fallen > 0) {
            props.push({ kind: 'cookie', x: (((i * 61) % 97) / 97) * w, y: Math.max(0, 150 - fallen * 90), alpha: 1 - span(t, 11.8, 12.6) });
          }
        }
      }
      if (star && dawn) {
        props.push({ kind: 'star', x: w * 0.12, y: 120 + Math.abs(Math.sin(t * 3)) * 3, scale: 1, filled: true });
      }

      return {
        world: dawn ? 'dawn' : 'storm',
        scroll: 0,
        dog: null,
        members,
        props,
        fade: fadeAround(t, FINALE_SECONDS, 0.5, 0.9),
        flash: Math.max(t >= T_MATE ? 0.8 * (1 - span(t, T_MATE, T_MATE + 0.3)) : 0, t >= T_DAWN ? 0.8 * (1 - span(t, T_DAWN, T_DAWN + 0.5)) : 0),
        gloom: dawn ? 0 : 0.5,
      };
    },
  };
}

// ------------------------------------------------------------------ epílogo: la panadería y la revancha

export interface BakeryEpilogueOptions {
  /** La manada (ids); se ven hasta cuatro. */
  pack: readonly string[];
  /** NG se fue: su estrellita brilla sobre la panadería. */
  star?: boolean;
}

export const BAKERY_SECONDS = 9.5;
const BAKERY_WORLD = 330;
const B_BAKERY = 44;
const B_TABLE = 118;
const B_BAKER = 100;
const B_KING = 150;

/**
 * El epílogo (~9.5 s, tras el final): la panadería de noche, llena y con luz. La cámara empieza en la fiesta (la manada aúlla) y va
 * hasta la mesa, donde el panadero y Antirex juegan una partida riendo. Al final Antirex saca una
 * **tarjeta perforada** con un problema: «¿revancha?» (tarjeta, tablero, ¡!). Es el gancho de la ronda siguiente.
 */
export function bakeryEpilogueScene(options: BakeryEpilogueOptions): StoryScene {
  const pack = options.pack.slice(0, 4).map(strip);
  const star = options.star ?? false;
  return {
    id: 'bakery',
    chapter: 0,
    duration: BAKERY_SECONDS,
    cast: pack,
    bosses: ['rey'],
    sound: {
      beds: [{ at: 0, bed: 'bakery' }],
      cues: [
        { at: 1.2, sfx: 'howl', vol: 0.6 },
        { at: 1.5, sfx: 'howl', vol: 0.5 },
        { at: 5.6, sfx: 'think' },
        { at: 6.3, jingle: 'happy' },
        { at: 7.2, sfx: 'whoosh', vol: 0.4 },
        { at: 7.4, sfx: 'question' },
        { at: 7.9, sfx: 'sparkle' },
      ],
    },
    frame(t, w) {
      const cam = lerp(Math.max(0, BAKERY_WORLD - w), 0, ease(span(t, 2.8, 5.2)));
      const sx = (x: number) => Math.round(x - cam);
      const props: StageProp[] = [];
      const members: StageMember[] = [];

      props.push({ kind: 'bakery', x: sx(B_BAKERY), lit: 1, time: t });
      props.push({ kind: 'table', x: sx(B_TABLE) });
      // El panadero y Antirex, uno a cada lado de la mesa; ríen al acabar la partida
      props.push({ kind: 'baker', x: sx(B_BAKER), y: 0, pose: 'happy', time: t >= 5.8 ? t : 0 });
      props.push({ kind: 'boss', id: 'rey', anim: t >= 6.2 ? 'happy' : 'idle', x: sx(B_KING), y: 0, scale: 0.5, time: t, flip: true });
      props.push(...bubble(t, 5.4, 6.2, sx(B_BAKER), 62, ['board', 'question'], sx(B_BAKER)));
      // La revancha: la tarjeta perforada con un problema nuevo
      props.push(...bubble(t, 7.2, 9.2, sx(B_KING) - 6, 70, ['card', 'board', 'bang'], sx(B_KING)));

      // La fiesta: la manada aúlla (nadie manda callar)
      pack.forEach((member, i) => {
        const x = 196 + i * 30;
        const anim = t >= 1.1 + i * 0.2 && t < 2.8 ? 'howl' : 'happy';
        members.push({ id: member, x: sx(x), y: 0, pose: 'idle', anim, flip: t > 4 });
      });
      if (star) {
        props.push({ kind: 'star', x: Math.round(w * 0.82), y: 120 + Math.abs(Math.sin(t * 3)) * 3, scale: 1, filled: true });
      }

      return {
        world: 'night',
        scroll: cam,
        dog: null,
        members,
        props,
        fade: fadeAround(t, BAKERY_SECONDS, 0.6, 0.8),
        flash: 0,
        // Es de noche, pero la panadería está encendida
        gloom: 0.3,
      };
    },
  };
}
