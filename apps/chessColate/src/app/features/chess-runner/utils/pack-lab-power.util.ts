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
  /** El gato bonus que cruza el nivel: `phase` mueve las patas. */
  | { kind: 'cat'; x: number; phase: number }
  /** Una pieza del Rey de las Sombras (violeta): de pie, o volando dando vueltas (`turn`) si la arrasan; `flee` la hace huir de espaldas. */
  | { kind: 'piece'; type: 'pawn' | 'knight' | 'bishop' | 'queen' | 'king'; x: number; y: number; turn: number; flee?: boolean }
  /** Una caja de madera en el suelo (las rompe Luna) y sus astillas. */
  | { kind: 'crate'; x: number }
  | { kind: 'splinter'; x: number; y: number; turn: number }
  /** Un bloque secreto en el aire: invisible hasta que Maryluna lo oye (`shown` 0 a 1); `rings` son las ondas de su sonido; `open` ya soltó lo suyo. */
  | { kind: 'secret'; x: number; y: number; shown: number; rings: number; open: boolean }
  /** Un remolino de viento alrededor del personaje (Tormenta). */
  | { kind: 'swirl'; x: number; phase: number }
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

// ------------------------------------------------------------ Chocolate: persecución de gatos

const CHOCO_SPEED = 60;
const CHOCO_STAR_AT = 1.0;
/** Ve al gato (embobado), sale tras él y lo alcanza; mientras corre el suelo pasa el doble de rápido. */
const CHOCO_SEES = 1.9;
const CHOCO_DASH_FROM = 2.4;
const CHOCO_CATCH = 4.3;
const CHOCO_CAT_FROM = 2.0;
const CHOCO_REWARD = 10;
/** Dónde alcanza al gato (x): el frente de Chocolate. */
const CHOCO_CONTACT = POWER_HERO_X + 24;

function chocoFrame(t: number): PowerFrame {
  const props: PowerProp[] = [];
  const star = starState(t, CHOCO_SPEED, CHOCO_STAR_AT);
  if (star.prop) props.push(star.prop);

  // El gato bonus sale por la derecha y, como Chocolate va más rápido, se le va acercando hasta que lo alcanza
  if (t >= CHOCO_CAT_FROM && t < CHOCO_CATCH) {
    const p = ease((t - CHOCO_CAT_FROM) / (CHOCO_CATCH - CHOCO_CAT_FROM));
    props.push({ kind: 'cat', x: lerp(POWER_STAGE_W + 8, CHOCO_CONTACT, p), phase: t });
  }

  let anim = 'run';
  let frame: number | undefined;
  if (t >= CHOCO_SEES && t < CHOCO_DASH_FROM) {
    anim = 'stare';
    frame = t < CHOCO_SEES + 0.25 ? 0 : 1;
  } else if (t >= CHOCO_DASH_FROM && t < CHOCO_CATCH) {
    anim = 'dash';
  } else if (t >= CHOCO_CATCH && t < CHOCO_CATCH + 1.3) {
    anim = 'happy';
  }

  let cookies = 0;
  if (t >= CHOCO_CATCH) {
    const since = t - CHOCO_CATCH;
    if (since < 0.6) props.push({ kind: 'dust', x: CHOCO_CONTACT, y: 6, phase: since * 0.8 });
    if (since < 1.3) {
      props.push({ kind: 'popup', x: CHOCO_CONTACT - 4, y: 38 + since * 20, text: `+${CHOCO_REWARD}`, alpha: 1 - clamp01((since - 0.8) / 0.5) });
    }
    const burst = cookieBurst(t, CHOCO_CATCH + 0.1, CHOCO_CONTACT, 14, CHOCO_REWARD);
    props.push(...burst.flying);
    cookies = burst.arrived;
  }

  const dashing = clamp01((t - CHOCO_DASH_FROM) / (CHOCO_CATCH - CHOCO_DASH_FROM)) * (CHOCO_CATCH - CHOCO_DASH_FROM);
  return { scroll: t * CHOCO_SPEED + dashing * CHOCO_SPEED, hero: { x: POWER_HERO_X, y: 0, anim, frame }, props, cookies, aura: star.aura };
}

// ------------------------------------------------------------ Maryluna: oído fino

const MARYLUNA_SPEED = 55;
const MARYLUNA_STAR_AT = 1.0;
/** Cuándo pasa cada bloque secreto sobre ella (los oye un poco antes, con la pose `listen`). */
const MARYLUNA_BLOCKS = [3.0, 4.9, 6.8];
const MARYLUNA_HEAR_BEFORE = 1.0;
const MARYLUNA_REWARD = 3;
const MARYLUNA_BLOCK_Y = 42;

function marylunaFrame(t: number): PowerFrame {
  const props: PowerProp[] = [];
  const star = starState(t, MARYLUNA_SPEED, MARYLUNA_STAR_AT);
  if (star.prop) props.push(star.prop);

  let cookies = 0;
  let anim = 'run';
  let frame: number | undefined;
  MARYLUNA_BLOCKS.forEach((overAt) => {
    const x = POWER_HERO_X + 8 + (overAt - t) * MARYLUNA_SPEED;
    const hearAt = overAt - MARYLUNA_HEAR_BEFORE;
    // Lo oye: gira las orejas y el bloque empieza a sonar (ondas) y a aparecer
    if (t >= hearAt && t < hearAt + 0.7) {
      anim = 'listen';
      frame = Math.floor((t - hearAt) * 4) % 2;
    }
    const shown = t >= MARYLUNA_STAR_AT ? clamp01((t - hearAt) / 0.5) : 0;
    const open = t >= overAt;
    if (x > -20 && x < POWER_STAGE_W + 20) {
      props.push({ kind: 'secret', x, y: MARYLUNA_BLOCK_Y, shown, rings: t >= hearAt && !open ? (t - hearAt) % 0.6 : -1, open });
    }
    // Al pasar debajo, el bloque se abre y suelta sus galletas
    if (open) {
      const burst = cookieBurst(t, overAt, x, MARYLUNA_BLOCK_Y + 6, MARYLUNA_REWARD);
      props.push(...burst.flying);
      cookies += burst.arrived;
      const since = t - overAt;
      if (since < 1.0) props.push({ kind: 'popup', x, y: MARYLUNA_BLOCK_Y + 14 + since * 16, text: `+${MARYLUNA_REWARD}`, alpha: 1 - clamp01((since - 0.5) / 0.5) });
      if (since < 0.5) anim = 'happy';
    }
  });

  return { scroll: t * MARYLUNA_SPEED, hero: { x: POWER_HERO_X, y: 0, anim, frame }, props, cookies, aura: star.aura };
}

// ------------------------------------------------------------ Tormenta: remolino

const TORMENTA_SPEED = 80;
const TORMENTA_STAR_AT = 1.0;
/** Cuándo llega cada peón a ella: con el remolino los arrasa y salen volando. */
const TORMENTA_PAWNS = [2.6, 3.5, 4.4, 5.6, 6.5];
const TORMENTA_REWARD = 2;
/** Las galletas del camino que el remolino aspira. */
const TORMENTA_PATH = [330, 400, 470];
const TORMENTA_PULL_FROM = 130;
const TORMENTA_SPIN_FROM = 1.3;
const TORMENTA_SPIN_UNTIL = TORMENTA_STAR_AT + STAR_SECONDS;

function tormentaFrame(t: number): PowerFrame {
  const props: PowerProp[] = [];
  const star = starState(t, TORMENTA_SPEED, TORMENTA_STAR_AT);
  if (star.prop) props.push(star.prop);

  const spinning = t >= TORMENTA_SPIN_FROM && t < TORMENTA_SPIN_UNTIL;
  if (spinning) props.push({ kind: 'swirl', x: POWER_HERO_X, phase: t });
  let cookies = 0;
  const front = POWER_HERO_X + 14;
  TORMENTA_PAWNS.forEach((hitAt) => {
    if (t < hitAt) {
      const x = front + (hitAt - t) * TORMENTA_SPEED;
      if (x < POWER_STAGE_W + 12) props.push({ kind: 'piece', type: 'pawn', x, y: 0, turn: 0 });
      return;
    }
    // Arrasado: sale volando hacia atrás y arriba, dando vueltas
    const since = t - hitAt;
    if (since < 1.0) {
      props.push({ kind: 'piece', type: 'pawn', x: front - since * 90, y: since * 70 - since * since * 60, turn: since * 14 });
    }
    const burst = cookieBurst(t, hitAt + 0.1, front, 10, TORMENTA_REWARD);
    props.push(...burst.flying);
    cookies += burst.arrived;
    if (since < 0.9) props.push({ kind: 'popup', x: front, y: 34 + since * 18, text: `+${TORMENTA_REWARD}`, alpha: 1 - clamp01((since - 0.45) / 0.45) });
  });
  // Las galletas cercanas se le van al remolino
  TORMENTA_PATH.forEach((x0) => {
    const worldX = x0 - t * TORMENTA_SPEED;
    const pullAt = Math.max(TORMENTA_SPIN_FROM, (x0 - TORMENTA_PULL_FROM) / TORMENTA_SPEED);
    const p = t >= pullAt ? clamp01((t - pullAt) / 0.5) : 0;
    if (p >= 1) {
      cookies += 1;
      return;
    }
    if (worldX < POWER_STAGE_W + 10) {
      const spin = ease(p) * Math.PI * 2;
      props.push({ kind: 'cookie', x: lerp(worldX, POWER_HERO_X, ease(p)) + Math.sin(spin) * 6 * p, y: POWER_GROUND_Y - lerp(22, 18, p) - Math.cos(spin) * 6 * p });
    }
  });

  const anim = spinning ? 'spin' : t >= TORMENTA_SPIN_UNTIL && t < TORMENTA_SPIN_UNTIL + 1.0 ? 'dizzy' : 'run';
  return { scroll: t * TORMENTA_SPEED, hero: { x: POWER_HERO_X, y: 0, anim }, props, cookies, aura: star.aura };
}

// ------------------------------------------------------------ Luna: mordisco de piraña

const LUNA_SPEED = 60;
const LUNA_STAR_AT = 1.0;
/** Cuándo llega cada caja a su boca. */
const LUNA_CRATES = [2.6, 4.0, 5.4, 6.8];
const LUNA_REWARD = 3;
const LUNA_MOUTH = POWER_HERO_X + 14;

function lunaFrame(t: number): PowerFrame {
  const props: PowerProp[] = [];
  const star = starState(t, LUNA_SPEED, LUNA_STAR_AT);
  if (star.prop) props.push(star.prop);

  let cookies = 0;
  let anim = 'run';
  let frame: number | undefined;
  LUNA_CRATES.forEach((biteAt) => {
    if (t < biteAt) {
      const x = LUNA_MOUTH + 6 + (biteAt - t) * LUNA_SPEED;
      if (x < POWER_STAGE_W + 12) props.push({ kind: 'crate', x });
      // Abre la bocaza justo antes
      if (biteAt - t < 0.25) {
        anim = 'bite';
        frame = 0;
      }
      return;
    }
    const since = t - biteAt;
    if (since < 0.3) {
      anim = 'bite';
      frame = 1;
    }
    // La caja salta en astillas
    if (since < 0.9) {
      for (let i = 0; i < 5; i++) {
        const vx = (i - 1) * 18 + 10;
        const vy = 50 + (i % 3) * 14;
        props.push({ kind: 'splinter', x: LUNA_MOUTH + 6 + vx * since - since * LUNA_SPEED * 0.5, y: 6 + vy * since - 120 * since * since, turn: since * (6 + i) });
      }
    }
    const burst = cookieBurst(t, biteAt + 0.1, LUNA_MOUTH, 8, LUNA_REWARD);
    props.push(...burst.flying);
    cookies += burst.arrived;
    if (since < 0.9) props.push({ kind: 'popup', x: LUNA_MOUTH, y: 34 + since * 18, text: `+${LUNA_REWARD}`, alpha: 1 - clamp01((since - 0.45) / 0.45) });
  });

  return { scroll: t * LUNA_SPEED, hero: { x: POWER_HERO_X, y: 0, anim, frame }, props, cookies, aura: star.aura };
}

// ------------------------------------------------------------ NG: acrobacia

const NG_SPEED = 65;
const NG_STAR_AT = 1.0;
/** Los arcos de galletas del aire: cuándo empieza cada voltereta, lo que dura y cuántas galletas lleva. */
const NG_ARCS = [2.4, 4.6];
const NG_ARC_SECONDS = 1.3;
const NG_ARC_COOKIES = 6;
const NG_ARC_HEIGHT = 42;
const NG_REWARD = 1;
const NG_BONUS = 5;

/** La altura de la voltereta en el instante `t`, si está en un arco. */
function ngHeight(t: number): number {
  for (const start of NG_ARCS) {
    const p = (t - start) / NG_ARC_SECONDS;
    if (p >= 0 && p <= 1) return 4 * NG_ARC_HEIGHT * p * (1 - p);
  }
  return 0;
}

function ngFrame(t: number): PowerFrame {
  const props: PowerProp[] = [];
  const star = starState(t, NG_SPEED, NG_STAR_AT);
  if (star.prop) props.push(star.prop);

  let cookies = 0;
  let anim = 'run';
  let frame: number | undefined;
  NG_ARCS.forEach((start) => {
    const p = (t - start) / NG_ARC_SECONDS;
    if (p >= 0 && p <= 1) {
      anim = 'flip';
      frame = Math.floor(p * 6) % 2;
    }
    // Cada galleta del arco está donde la cogerá en el aire; al cogerla, cuenta
    for (let i = 0; i < NG_ARC_COOKIES; i++) {
      const at = start + ((i + 0.5) / NG_ARC_COOKIES) * NG_ARC_SECONDS;
      if (t < at) {
        const x = POWER_HERO_X + (at - t) * NG_SPEED;
        if (x < POWER_STAGE_W + 10) props.push({ kind: 'cookie', x, y: POWER_GROUND_Y - ngHeight(at) - 16 });
      } else {
        cookies += NG_REWARD;
      }
    }
    // Arco completo: +5
    const end = start + NG_ARC_SECONDS;
    if (t >= end) {
      const burst = cookieBurst(t, end, POWER_HERO_X, 20, NG_BONUS);
      props.push(...burst.flying);
      cookies += burst.arrived;
      const since = t - end;
      if (since < 1.0) props.push({ kind: 'popup', x: POWER_HERO_X, y: 40 + since * 16, text: `+${NG_BONUS}`, alpha: 1 - clamp01((since - 0.5) / 0.5) });
      if (since < 0.4) anim = 'happy';
    }
  });

  return { scroll: t * NG_SPEED, hero: { x: POWER_HERO_X, y: ngHeight(t), anim, frame }, props, cookies, aura: star.aura };
}

// ------------------------------------------------------------ Romeo: valiente ante todo

const ROMEO_SPEED = 50;
const ROMEO_STAR_AT = 1.0;
/** Cuándo se le planta delante cada pieza grande (dama y rey): él se planta con `brave`, ella se da la vuelta y huye soltando galletas. */
const ROMEO_FACES: readonly { at: number; type: 'queen' | 'king' }[] = [
  { at: 2.8, type: 'queen' },
  { at: 5.3, type: 'king' },
];
const ROMEO_STAND = 0.8;
const ROMEO_REWARD = 4;
const ROMEO_GAP = 30;

function romeoFrame(t: number): PowerFrame {
  const props: PowerProp[] = [];
  const star = starState(t, ROMEO_SPEED, ROMEO_STAR_AT);
  if (star.prop) props.push(star.prop);

  let cookies = 0;
  let anim = 'run';
  let frame: number | undefined;
  // Mientras se planta, el mundo se para: el suelo solo avanza fuera de los plantones
  let stopped = 0;
  ROMEO_FACES.forEach(({ at }) => (stopped += clamp01((t - at) / ROMEO_STAND) * ROMEO_STAND));
  const scroll = (t - stopped) * ROMEO_SPEED;
  ROMEO_FACES.forEach(({ at, type }) => {
    const meet = POWER_HERO_X + ROMEO_GAP;
    if (t < at) {
      const x = meet + (at - t) * ROMEO_SPEED;
      if (x < POWER_STAGE_W + 14) props.push({ kind: 'piece', type, x, y: 0, turn: 0 });
      return;
    }
    const since = t - at;
    if (since < ROMEO_STAND) {
      // Se planta (ladra al principio) y la pieza tiembla
      anim = since < 0.35 ? 'bark' : 'brave';
      frame = Math.floor(since * 6) % 2;
      props.push({ kind: 'piece', type, x: meet + Math.sin(since * 60) * 1, y: 0, turn: 0 });
      return;
    }
    // Huye de espaldas, a saltitos, y suelta sus galletas
    const run = since - ROMEO_STAND;
    if (run < 1.6) props.push({ kind: 'piece', type, x: meet + run * 110, y: Math.abs(Math.sin(run * 12)) * 5, turn: 0, flee: true });
    const burst = cookieBurst(t, at + ROMEO_STAND, meet, 10, ROMEO_REWARD);
    props.push(...burst.flying);
    cookies += burst.arrived;
    if (run < 1.0) props.push({ kind: 'popup', x: meet, y: 44 + run * 16, text: `+${ROMEO_REWARD}`, alpha: 1 - clamp01((run - 0.5) / 0.5) });
  });

  return { scroll, hero: { x: POWER_HERO_X, y: 0, anim, frame }, props, cookies, aura: star.aura };
}

// ------------------------------------------------------------ Tony: cacería

const TONY_SPEED = 65;
const TONY_STAR_AT = 1.0;
/** Las piezas que se mueven (caballos y alfiles) que caza: cuándo salta sobre cada una. */
const TONY_PREY: readonly { at: number; type: 'knight' | 'bishop' }[] = [
  { at: 2.7, type: 'knight' },
  { at: 4.1, type: 'bishop' },
  { at: 5.5, type: 'knight' },
  { at: 6.9, type: 'bishop' },
];
const TONY_REWARD = 3;
const TONY_REACH = 34;

function tonyFrame(t: number): PowerFrame {
  const props: PowerProp[] = [];
  const star = starState(t, TONY_SPEED, TONY_STAR_AT);
  if (star.prop) props.push(star.prop);

  let cookies = 0;
  let anim = 'run';
  let frame: number | undefined;
  let heroX = POWER_HERO_X;
  let heroY = 0;
  TONY_PREY.forEach(({ at, type }) => {
    const target = POWER_HERO_X + TONY_REACH;
    if (t < at) {
      // La pieza viene a su manera: el caballo a saltos en L, el alfil flotando
      const x = target + (at - t) * TONY_SPEED;
      const y = type === 'knight' ? Math.abs(Math.sin((at - t) * 5)) * 10 : 3 + Math.sin(t * 6) * 2;
      if (x < POWER_STAGE_W + 12) props.push({ kind: 'piece', type, x, y, turn: 0 });
      // Se agazapa y salta sobre ella
      const to = at - t;
      if (t >= TONY_STAR_AT && to < 0.55) {
        anim = 'pounce';
        frame = to > 0.3 ? 0 : 1;
        if (to <= 0.3) {
          const p = 1 - to / 0.3;
          heroX = lerp(POWER_HERO_X, target - 6, p);
          heroY = Math.sin(Math.PI * p) * 14;
        }
      }
      return;
    }
    const since = t - at;
    // Cazada: sale despedida dando vueltas y vuelve a su sitio
    if (since < 0.9) props.push({ kind: 'piece', type, x: target + since * 40, y: since * 60 - since * since * 70, turn: since * 12 });
    if (since < 0.35) {
      anim = 'happy';
      heroX = lerp(target - 6, POWER_HERO_X, since / 0.35);
    }
    const burst = cookieBurst(t, at + 0.05, target, 12, TONY_REWARD);
    props.push(...burst.flying);
    cookies += burst.arrived;
    if (since < 0.9) props.push({ kind: 'popup', x: target, y: 40 + since * 18, text: `+${TONY_REWARD}`, alpha: 1 - clamp01((since - 0.45) / 0.45) });
  });

  return { scroll: t * TONY_SPEED, hero: { x: heroX, y: heroY, anim, frame }, props, cookies, aura: star.aura };
}

/** Las demos que existen, por id de personaje: los diez de la manada. */
export const POWER_DEMOS: Readonly<Record<string, PowerDemo>> = {
  nannukk_monstruo: { id: 'nannukk_monstruo', duration: 8.6, reward: NANNUKK_REWARD, frame: nannukkFrame },
  zack_monstruo: { id: 'zack_monstruo', duration: 9.0, reward: ZACK_REWARD, frame: zackFrame },
  kiana_monstruo: { id: 'kiana_monstruo', duration: 8.6, reward: KIANA_REWARD, frame: kianaFrame },
  choco_monstruo: { id: 'choco_monstruo', duration: 8.0, reward: CHOCO_REWARD, frame: chocoFrame },
  maryluna_monstruo: { id: 'maryluna_monstruo', duration: 8.4, reward: MARYLUNA_REWARD, frame: marylunaFrame },
  tormenta_monstruo: { id: 'tormenta_monstruo', duration: 8.6, reward: TORMENTA_REWARD, frame: tormentaFrame },
  luna_monstruo: { id: 'luna_monstruo', duration: 8.2, reward: LUNA_REWARD, frame: lunaFrame },
  gatita_monstruo: { id: 'gatita_monstruo', duration: 7.6, reward: NG_REWARD, frame: ngFrame },
  romeo_monstruo: { id: 'romeo_monstruo', duration: 8.6, reward: ROMEO_REWARD, frame: romeoFrame },
  tony_monstruo: { id: 'tony_monstruo', duration: 8.4, reward: TONY_REWARD, frame: tonyFrame },
};

export function demoFor(id: string): PowerDemo | null {
  return POWER_DEMOS[id] ?? null;
}
