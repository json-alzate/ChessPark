/**
 * Las demos de los **poderes de estrella** del Laboratorio de la manada (`docs/personajes/PODERES.md`). Cada demo es una función pura del
 * tiempo: dado el segundo `t`, dice dónde está el personaje, qué hay en el escenario y cuántas galletas lleva. Así se prueban sin dibujar
 * y el dibujo (`components/pack-lab-power`) no sabe de cada poder. Son solo una muestra para ver cómo quedan: **el juego aún no los usa**.
 *
 * Las coordenadas son de un escenario lógico de `POWER_STAGE_W × POWER_STAGE_H`: la `x` crece hacia la derecha y la `y` es la altura sobre el
 * suelo (crece hacia arriba), como en la carrera. El perrito mira a la derecha y el mundo pasa de derecha a izquierda.
 */

export const POWER_STAGE_W = 220;
export const POWER_STAGE_H = 120;
/** Fila del escenario donde apoyan los pies. */
export const POWER_GROUND_Y = 100;
/** Dónde se cuentan las galletas (esquina de arriba a la derecha) y dónde corre el personaje. */
export const POWER_COUNTER = { x: 196, y: 14 } as const;
export const POWER_HERO_X = 56;

/** Cómo está el personaje: la animación y, si hace falta, el cuadro fijo (sin él, corre al ritmo de la animación). */
export interface PowerHero {
  x: number;
  y: number;
  anim: string;
  frame?: number;
}

export type PowerProp =
  | { kind: 'star'; x: number; y: number }
  | { kind: 'tower'; x: number }
  | { kind: 'debris'; x: number; y: number; turn: number }
  | { kind: 'thrower'; x: number; wind: number }
  /** Un brillo en el suelo: una galleta enterrada que Kiana husmea con la estrella. */
  | { kind: 'glint'; x: number }
  | { kind: 'acorn'; x: number; y: number }
  | { kind: 'flake'; x: number; y: number }
  | { kind: 'vapor'; x: number; y: number; size: number }
  /** Una galleta que vuela al contador: aquí `x` e `y` son del lienzo (`y` hacia abajo), no alturas sobre el suelo como en las demás. */
  | { kind: 'cookie'; x: number; y: number }
  | { kind: 'dust'; x: number; y: number; phase: number }
  | { kind: 'popup'; x: number; y: number; text: string; alpha: number };

export interface PowerFrame {
  /** Lo que ha pasado el suelo (mueve la hierba). */
  scroll: number;
  hero: PowerHero;
  props: PowerProp[];
  /** Galletas ganadas hasta ahora (las que ya llegaron al contador). */
  cookies: number;
  /** Cuánto brilla la estrella alrededor del personaje (0 a 1). */
  aura: number;
}

export interface PowerDemo {
  /** Id del personaje en `pack.json`. */
  id: string;
  /** Segundos que dura una vuelta. */
  duration: number;
  /** Galletas que da cada cosa que el poder rompe o recoge. */
  reward: number;
  frame(t: number): PowerFrame;
}

const clamp01 = (t: number): number => Math.min(Math.max(t, 0), 1);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const ease = (t: number): number => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** Cuánto dura la estrella en la demo (s), un poco más que la del juego para que se luzca. */
const STAR_SECONDS = 6.5;
const COOKIE_FLIGHT = 0.7;
const COOKIE_STAGGER = 0.07;

/** La estrella: sale al principio de la derecha, el mundo la trae y el personaje la coge al llegar a él. */
function starState(t: number, speed: number, grabAt: number): { prop: PowerProp | null; aura: number } {
  const x = POWER_HERO_X + 12 + (grabAt - t) * speed;
  const taken = t >= grabAt;
  const aura = taken ? ease((t - grabAt) / 0.3) * (1 - ease((t - grabAt - STAR_SECONDS) / 0.5)) : 0;
  return { prop: taken ? null : { kind: 'star', x, y: 24 }, aura };
}

/**
 * Las galletas de un premio: salen de `(x, y)` en `at`, vuelan al contador y, al llegar, cuentan. Devuelve las que van en el aire y cuántas ya
 * llegaron.
 */
function cookieBurst(t: number, at: number, x: number, y: number, count: number): { flying: PowerProp[]; arrived: number } {
  const flying: PowerProp[] = [];
  let arrived = 0;
  for (let i = 0; i < count; i++) {
    const start = at + i * COOKIE_STAGGER;
    if (t < start) continue;
    const p = (t - start) / COOKIE_FLIGHT;
    if (p >= 1) {
      arrived++;
      continue;
    }
    const e = ease(p);
    // Suben un poco antes de ir al contador, para que se vea que salen del premio
    const lift = Math.sin(Math.PI * p) * 14;
    flying.push({
      kind: 'cookie',
      x: lerp(x + (i - (count - 1) / 2) * 4, POWER_COUNTER.x, e),
      y: lerp(POWER_GROUND_Y - y, POWER_COUNTER.y, e) - lift,
    });
  }
  return { flying, arrived };
}

// ------------------------------------------------------------------------------ Nannukk: rompe-torres

const NANNUKK_SPEED = 70;
const NANNUKK_STAR_AT = 1.25;
/** El mundo se acerca a ese ritmo: la torre `i` llega al personaje en `NANNUKK_HITS[i]`. */
const NANNUKK_HITS = [2.7, 4.1, 5.5, 6.9];
const NANNUKK_REWARD = 5;
/** Lo que tarda en hacerse pedazos una torre y lo que dura el golpe del personaje. */
const NANNUKK_SMASH_SECONDS = 0.35;

function nannukkFrame(t: number): PowerFrame {
  const props: PowerProp[] = [];
  const star = starState(t, NANNUKK_SPEED, NANNUKK_STAR_AT);
  if (star.prop) props.push(star.prop);

  const hitX = POWER_HERO_X + 34;
  let cookies = 0;
  let anim = 'run';
  let frame: number | undefined;
  NANNUKK_HITS.forEach((hitAt) => {
    const x = hitX + (hitAt - t) * NANNUKK_SPEED;
    if (t < hitAt) {
      if (x < POWER_STAGE_W + 20) props.push({ kind: 'tower', x });
      return;
    }
    const since = t - hitAt;
    // La torre se rompe: seis bloques salen despedidos y cae el polvo
    if (since < 1.1) {
      for (let i = 0; i < 6; i++) {
        const vx = (i % 3) * 22 + 14;
        const vy = 70 + (i % 2) * 26;
        props.push({
          kind: 'debris',
          x: hitX + vx * since * (i < 3 ? 1 : 0.6),
          y: Math.max(0, 10 + (i % 3) * 8 + vy * since - 190 * since * since),
          turn: since * (i % 2 ? 9 : -7),
        });
      }
    }
    if (since < 0.5) props.push({ kind: 'dust', x: hitX + 4, y: 6, phase: since });
    if (since < NANNUKK_SMASH_SECONDS) {
      anim = 'land';
      frame = since < NANNUKK_SMASH_SECONDS / 2 ? 0 : 1;
    }
    if (since > 0.1 && since < 1.2) {
      props.push({ kind: 'popup', x: hitX + 4, y: 34 + since * 22, text: `+${NANNUKK_REWARD}`, alpha: 1 - clamp01((since - 0.7) / 0.5) });
    }
    const burst = cookieBurst(t, hitAt + 0.1, hitX + 4, 14, NANNUKK_REWARD);
    props.push(...burst.flying);
    cookies += burst.arrived;
  });

  return { scroll: t * NANNUKK_SPEED, hero: { x: POWER_HERO_X, y: 0, anim, frame }, props, cookies, aura: star.aura };
}

// ------------------------------------------------------------------------------- Zack: escarcha serena

const ZACK_SPEED = 56;
const ZACK_STAR_AT = 1.0;
const ZACK_REWARD = 2;
const THROWER_X = 198;
/** Una bellota sale del lanzador cada `ZACK_EVERY` s y tarda `ZACK_FLIGHT` en llegar; el aliento la alcanza a mitad de camino. */
const ZACK_FIRST = 0.05;
const ZACK_EVERY = 1.9;
const ZACK_FLIGHT = 1.25;
const ZACK_THROWS = 4;
const ZACK_FREEZE_AT = 0.62;
/** Lo que tarda el copo en caer hasta la mano de Zack tras congelarse. */
const ZACK_FLAKE_FALL = 0.85;

function zackFrame(t: number): PowerFrame {
  const props: PowerProp[] = [];
  const star = starState(t, ZACK_SPEED, ZACK_STAR_AT);
  if (star.prop) props.push(star.prop);

  let wind = 0;
  let cookies = 0;
  let anim = 'run';
  let frame: number | undefined;
  const handX = POWER_HERO_X + 16;

  for (let k = 0; k < ZACK_THROWS; k++) {
    const thrown = ZACK_FIRST + k * ZACK_EVERY;
    if (t < thrown) continue;
    // El lanzador se balancea medio segundo antes de tirar (avisa)
    const p = (t - thrown) / ZACK_FLIGHT;
    const arc = (q: number): { x: number; y: number } => ({
      x: lerp(THROWER_X - 10, handX + 14, q),
      y: lerp(40, 22, q) + 24 * Math.sin(Math.PI * q),
    });
    const frozenAt = thrown + ZACK_FLIGHT * ZACK_FREEZE_AT;
    if (t < frozenAt) {
      props.push({ kind: 'acorn', ...arc(clamp01(p)) });
      continue;
    }
    // Zack exhala: nubecita de vaho hacia la bellota, que se vuelve un copo y cae despacio hasta su mano
    const since = t - frozenAt;
    const born = arc(ZACK_FREEZE_AT);
    if (since < 0.7) {
      anim = 'freeze';
      frame = since < 0.3 ? 0 : 1;
      props.push({ kind: 'vapor', x: lerp(POWER_HERO_X + 22, born.x, ease(since / 0.4)), y: lerp(24, born.y, ease(since / 0.4)), size: 1 + ease(since / 0.5) });
    }
    if (since < ZACK_FLAKE_FALL) {
      const q = ease(since / ZACK_FLAKE_FALL);
      props.push({ kind: 'flake', x: lerp(born.x, handX, q), y: lerp(born.y, 22, q) });
    } else {
      const got = since - ZACK_FLAKE_FALL;
      if (got < 1.0) {
        props.push({ kind: 'popup', x: handX, y: 36 + got * 20, text: `+${ZACK_REWARD}`, alpha: 1 - clamp01((got - 0.5) / 0.5) });
      }
      const burst = cookieBurst(t, frozenAt + ZACK_FLAKE_FALL, handX, 22, ZACK_REWARD);
      props.push(...burst.flying);
      cookies += burst.arrived;
    }
  }
  // El lanzador (una pieza violeta, como las súbditas del Rey de las Sombras) se balancea justo antes de cada tiro
  for (let k = 0; k < ZACK_THROWS; k++) {
    const until = ZACK_FIRST + k * ZACK_EVERY - t;
    if (until > 0 && until < 0.5) wind = 1 - until / 0.5;
  }
  props.push({ kind: 'thrower', x: THROWER_X, wind });

  return { scroll: t * ZACK_SPEED, hero: { x: POWER_HERO_X, y: 0, anim, frame }, props, cookies, aura: star.aura };
}

// ----------------------------------------------------------------- Kiana: desentierra galletas

const KIANA_SPEED = 60;
const KIANA_STAR_AT = 1.0;
const KIANA_REWARD = 1;
/** Cuándo llega cada galleta enterrada al hocico de Kiana (donde cava), y las galletas del camino que se le juntan solas. */
const KIANA_DIGS = [2.8, 4.1, 5.4, 6.7];
const KIANA_PATH = [215, 245, 275, 305];
/** Desde dónde (x) empieza a atraerlas y lo que tardan en llegar. */
const KIANA_PULL_FROM = 150;
const KIANA_PULL_SECONDS = 0.6;
/** El hocico de Kiana, donde está el montoncito de su pose `dig`. */
const KIANA_MUZZLE = POWER_HERO_X + 16;

function kianaFrame(t: number): PowerFrame {
  const props: PowerProp[] = [];
  const star = starState(t, KIANA_SPEED, KIANA_STAR_AT);
  if (star.prop) props.push(star.prop);

  let cookies = 0;
  let anim = 'run';
  let frame: number | undefined;
  KIANA_DIGS.forEach((hitAt) => {
    const x = KIANA_MUZZLE + (hitAt - t) * KIANA_SPEED;
    // Con la estrella husmea: los brillos del suelo solo se ven mientras dura el poder
    if (t >= KIANA_STAR_AT && t < hitAt - 0.15 && x < POWER_STAGE_W + 10) props.push({ kind: 'glint', x });
    const since = t - (hitAt - 0.15);
    if (since >= 0 && since < 0.75) {
      anim = 'dig';
      frame = since < 0.35 ? 0 : 1;
    }
    // Al terminar de cavar, la galleta sale del montoncito y vuela al contador
    if (t >= hitAt + 0.35) {
      const burst = cookieBurst(t, hitAt + 0.35, KIANA_MUZZLE, 8, KIANA_REWARD);
      props.push(...burst.flying);
      cookies += burst.arrived;
      const gone = t - (hitAt + 0.35);
      if (gone < 1.0) {
        props.push({ kind: 'popup', x: KIANA_MUZZLE, y: 30 + gone * 18, text: `+${KIANA_REWARD}`, alpha: 1 - clamp01((gone - 0.5) / 0.5) });
      }
    }
  });

  // Las galletas del camino se le juntan solas con la estrella
  KIANA_PATH.forEach((x0) => {
    const worldX = x0 - t * KIANA_SPEED;
    const pullAt = Math.max(KIANA_STAR_AT, (x0 - KIANA_PULL_FROM) / KIANA_SPEED);
    const p = t >= pullAt ? clamp01((t - pullAt) / KIANA_PULL_SECONDS) : 0;
    if (p >= 1) {
      cookies += KIANA_REWARD;
      return;
    }
    if (worldX < POWER_STAGE_W + 10) {
      props.push({ kind: 'cookie', x: lerp(worldX, POWER_HERO_X + 6, ease(p)), y: POWER_GROUND_Y - 22 });
    }
  });

  return { scroll: t * KIANA_SPEED, hero: { x: POWER_HERO_X, y: 0, anim, frame }, props, cookies, aura: star.aura };
}

/** Las demos que existen, por id de personaje. Los demás poderes se añaden cuando su personaje esté en el estilo nuevo. */
export const POWER_DEMOS: Readonly<Record<string, PowerDemo>> = {
  nannukk_monstruo: { id: 'nannukk_monstruo', duration: 8.6, reward: NANNUKK_REWARD, frame: nannukkFrame },
  zack_monstruo: { id: 'zack_monstruo', duration: 9.0, reward: ZACK_REWARD, frame: zackFrame },
  kiana_monstruo: { id: 'kiana_monstruo', duration: 8.6, reward: KIANA_REWARD, frame: kianaFrame },
};

export function demoFor(id: string): PowerDemo | null {
  return POWER_DEMOS[id] ?? null;
}
