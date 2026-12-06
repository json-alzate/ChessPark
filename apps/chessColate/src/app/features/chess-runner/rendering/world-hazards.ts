import { SHOT_STYLES } from '../config/runner.config';
import { RunnerPatch, RunnerShot } from '../models/runner.model';
import { FEET_Y } from './scenery';

/**
 * Los obstáculos del mundo de las zonas 2 a 7 (`levels/runner-unlocks.ts`), dibujados con código y **vestidos por la zona**: la misma
 * regla (lo que vuela a media altura no se salta; el charco que resbala no deja saltar…) se ve como algo propio de cada sitio.
 *
 * | Cosa | Pradera (2) | Selva (3) | Cañón (4) | Sabana (5) | Pantano (6) | Guarida (7) |
 * |---|---|---|---|---|---|---|
 * | Resbala | charco | musgo mojado | escarcha | charca de lodo | lama | brea brillante |
 * | Barro | — | — | — | — | barro | brea |
 * | Viento | — | — | — | polvo | bruma | ascuas |
 * | Vuela | golondrina | guacamayo | murciélago | buitre | libélula | cuervo de sombra |
 * | Rama baja | — | liana | arco de roca | rama de acacia | rama con musgo | cadena |
 * | Rueda | bala de heno | tronco | tronco | tronco | tronco con musgo | barril |
 * | Estampida | — | — | — | ñus | jabalíes | bestias de sombra |
 * | Hierba alta | — | — | — | hierba dorada | juncos | zarzas |
 */

const OUTLINE = '#2a1d14';

interface BirdSkin {
  body: string;
  wing: string;
  belly: string;
  beak: string;
  /** Alas puntiagudas (murciélago), transparentes (libélula) o de pájaro. */
  wings: 'bird' | 'bat' | 'bug';
  eye?: string;
}

const BIRDS: Readonly<Record<number, BirdSkin>> = {
  2: { body: '#2d3a6e', wing: '#1f2850', belly: '#f4efe2', beak: '#e8a03a', wings: 'bird' },
  3: { body: '#d8352a', wing: '#2f6fd0', belly: '#ffd23a', beak: '#f2efe6', wings: 'bird' },
  4: { body: '#4a3a64', wing: '#2e2440', belly: '#6c5a8a', beak: '#e7d7ff', wings: 'bat', eye: '#ffd54a' },
  5: { body: '#6b4a2e', wing: '#4a311c', belly: '#d9c39a', beak: '#e9d7b0', wings: 'bird' },
  6: { body: '#2c9a8a', wing: 'rgba(210, 240, 255, 0.75)', belly: '#1d6b60', beak: '#1d6b60', wings: 'bug' },
  7: { body: '#1c1428', wing: '#3a2652', belly: '#2a1d3c', beak: '#7a6a90', wings: 'bird', eye: '#ff4a4a' },
};

const skinOf = <T>(table: Readonly<Record<number, T>>, zone: number | null): T => table[Math.min(Math.max(zone ?? 2, 2), 7)] ?? table[2];

/** Un pájaro (o murciélago, o libélula) de `w`×`h` que bate las alas. */
function drawBird(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, skin: BirdSkin): void {
  const flap = Math.floor(time * 10) % 2;
  const cx = x + w / 2;
  const cy = y + h / 2;
  // Cuerpo
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x + 1, cy - 2, w - 3, 5);
  ctx.fillStyle = skin.body;
  ctx.fillRect(x + 2, cy - 1, w - 5, 3);
  ctx.fillStyle = skin.belly;
  ctx.fillRect(x + 3, cy + 1, w - 8, 1);
  // Cabeza mirando a la izquierda (vuela hacia el personaje), con pico y ojo
  ctx.fillStyle = skin.body;
  ctx.fillRect(x, cy - 2, 3, 3);
  ctx.fillStyle = skin.beak;
  ctx.fillRect(x - 2, cy - 1, 2, 1);
  ctx.fillStyle = skin.eye ?? '#ffffff';
  ctx.fillRect(x + 1, cy - 2, 1, 1);
  // Cola
  ctx.fillStyle = skin.wing;
  ctx.fillRect(x + w - 3, cy - 2, 3, 1);
  ctx.fillRect(x + w - 2, cy + 1, 3, 1);
  // Alas: arriba y abajo, a golpes
  ctx.fillStyle = skin.wing;
  const wx = Math.round(cx - 3);
  if (skin.wings === 'bat') {
    if (flap === 0) {
      ctx.fillRect(wx - 2, cy - 6, 8, 2);
      ctx.fillRect(wx - 3, cy - 7, 2, 1);
      ctx.fillRect(wx + 5, cy - 7, 2, 1);
    } else {
      ctx.fillRect(wx - 2, cy + 2, 8, 2);
      ctx.fillRect(wx - 3, cy + 4, 2, 1);
      ctx.fillRect(wx + 5, cy + 4, 2, 1);
    }
  } else if (skin.wings === 'bug') {
    ctx.fillRect(wx - 1, flap === 0 ? cy - 6 : cy - 4, 4, 4);
    ctx.fillRect(wx + 4, flap === 0 ? cy - 5 : cy - 3, 4, 3);
  } else if (flap === 0) {
    ctx.fillRect(wx, cy - 5, 5, 3);
    ctx.fillRect(wx + 2, cy - 7, 3, 2);
  } else {
    ctx.fillRect(wx, cy + 1, 5, 3);
    ctx.fillRect(wx + 2, cy + 4, 3, 2);
  }
}

interface BranchSkin {
  bar: string;
  light: string;
  hang: string;
  kind: 'vine' | 'rock' | 'wood' | 'moss' | 'chain';
}

const BRANCHES: Readonly<Record<number, BranchSkin>> = {
  2: { bar: '#4f7a2a', light: '#7fb04a', hang: '#5f9a34', kind: 'vine' },
  3: { bar: '#3f6e22', light: '#79b443', hang: '#4f8f2c', kind: 'vine' },
  4: { bar: '#6d6458', light: '#958a7c', hang: '#4a443c', kind: 'rock' },
  5: { bar: '#6a4524', light: '#93653a', hang: '#8aa040', kind: 'wood' },
  6: { bar: '#4a3a22', light: '#6d5834', hang: '#7f9a52', kind: 'moss' },
  7: { bar: '#5d5866', light: '#8f8aa0', hang: '#3a3644', kind: 'chain' },
};

/** La rama baja (o el arco de roca, o la cadena): se pasa por debajo. Cuelga de arriba: un hilo la une al cielo. */
function drawBranch(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, skin: BranchSkin): void {
  // De dónde cuelga: dos cuerdas (o pilares) hasta arriba
  ctx.fillStyle = skin.kind === 'rock' ? skin.bar : skin.hang;
  const ropeW = skin.kind === 'rock' ? 4 : 1;
  ctx.fillRect(x + 3, 0, ropeW, y);
  ctx.fillRect(x + w - 3 - ropeW, 0, ropeW, y);
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = skin.bar;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = skin.light;
  ctx.fillRect(x + 1, y + 1, w - 2, 2);
  if (skin.kind === 'chain') {
    ctx.fillStyle = OUTLINE;
    for (let i = x + 4; i < x + w - 3; i += 6) ctx.fillRect(i, y + 2, 1, h - 4);
    return;
  }
  // Lo que cuelga debajo (hojas, musgo, piedrecitas), meciéndose un poco
  const sway = Math.round(Math.sin(time * 3) * 1);
  ctx.fillStyle = skin.hang;
  for (let i = x + 3; i < x + w - 2; i += 5) {
    const len = 2 + ((i * 7) % 4);
    ctx.fillRect(i + sway, y + h, 2, len);
  }
}

/** La bala de heno de la Pradera: rueda y se salta como un tronco. */
function drawHay(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number): void {
  const r = h / 2;
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + r, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2b84a';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + r, r - 1, 0, Math.PI * 2);
  ctx.fill();
  // La espiral gira
  ctx.strokeStyle = '#a7802a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  const turn = time * 9;
  for (let a = 0; a < Math.PI * 4; a += 0.4) {
    const rr = (a / (Math.PI * 4)) * (r - 2);
    const px = x + w / 2 + Math.cos(a - turn) * rr;
    const py = y + r + Math.sin(a - turn) * rr;
    if (a === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = '#f6dc84';
  ctx.fillRect(x + 4, y + 2, 3, 1);
}

interface BeastSkin {
  body: string;
  dark: string;
  horn: string;
  eye: string;
}

const BEASTS: Readonly<Record<number, BeastSkin>> = {
  5: { body: '#5a4a3c', dark: '#3a2f26', horn: '#e8dcc0', eye: '#1a1410' },
  6: { body: '#6e4a2c', dark: '#4a311c', horn: '#f2ead6', eye: '#1a1410' },
  7: { body: '#2a1d3c', dark: '#160f22', horn: '#7a6a90', eye: '#ff4a4a' },
};

/** Un animal de la estampida corriendo hacia el personaje (ñu, jabalí, bestia de sombra): se salta. */
function drawBeast(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, skin: BeastSkin): void {
  const step = Math.floor(time * 14) % 2;
  // Patas
  ctx.fillStyle = skin.dark;
  const legY = y + h - 4;
  ctx.fillRect(x + 3 + step, legY, 2, 4);
  ctx.fillRect(x + 7 - step, legY, 2, 4);
  ctx.fillRect(x + w - 8 + step, legY, 2, 4);
  ctx.fillRect(x + w - 4 - step, legY, 2, 4);
  // Cuerpo
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x + 1, y + 3, w - 2, h - 7);
  ctx.fillStyle = skin.body;
  ctx.fillRect(x + 2, y + 4, w - 4, h - 9);
  // Cabeza baja, embistiendo, con cuernos
  ctx.fillStyle = skin.dark;
  ctx.fillRect(x - 1, y + 5, 5, 5);
  ctx.fillStyle = skin.horn;
  ctx.fillRect(x, y + 2, 1, 3);
  ctx.fillRect(x + 3, y + 2, 1, 3);
  ctx.fillStyle = skin.eye;
  ctx.fillRect(x, y + 6, 1, 1);
  // Polvo detrás
  ctx.fillStyle = 'rgba(214, 190, 150, 0.55)';
  ctx.fillRect(x + w, y + h - 3 - step, 3, 2);
  ctx.fillRect(x + w + 3, y + h - 5 + step, 2, 2);
}

/** Lo del mundo que vuela, cuelga o corre (las cosas nuevas de las zonas 2 a 7): `true` si lo dibujó. */
export function drawWorldShot(ctx: CanvasRenderingContext2D, shot: RunnerShot, time: number, zone: number | null): boolean {
  const styleId = shot.style;
  if (!styleId) return false;
  const { w, h } = SHOT_STYLES[styleId];
  const x = Math.round(shot.x);
  const top = Math.round(FEET_Y - shot.y - h);
  switch (styleId) {
    case 'birdLow':
    case 'birdMid':
      shadowUnder(ctx, x, w, shot.y);
      drawBird(ctx, x, top, w, h, time, skinOf(BIRDS, zone));
      return true;
    case 'flock':
      // La bandada: una columna de pájaros, de abajo arriba: solo el doble salto pasa por encima
      shadowUnder(ctx, x, w, 0);
      for (let i = 0; i < 5; i++) {
        drawBird(ctx, x + (i % 2) * 2, top + i * 12, w, 10, time + i * 0.07, skinOf(BIRDS, zone));
      }
      return true;
    case 'branch':
      drawBranch(ctx, x, top, w, h, time, skinOf(BRANCHES, zone));
      return true;
    case 'stampede':
      shadowUnder(ctx, x, w, 0);
      drawBeast(ctx, x, top, w, h, time, BEASTS[Math.min(Math.max(zone ?? 5, 5), 7)] ?? BEASTS[5]);
      return true;
    case 'log':
      if (zone === 2) {
        shadowUnder(ctx, x, w, shot.y);
        drawHay(ctx, x, top, w, h, time);
        return true;
      }
      return false;
    default:
      return false;
  }
}

function shadowUnder(ctx: CanvasRenderingContext2D, x: number, w: number, y: number): void {
  const air = Math.min(1, y / 60);
  ctx.fillStyle = `rgba(0, 0, 0, ${(0.3 - air * 0.15).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, FEET_Y - 1, w * (0.5 - air * 0.15), 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ------------------------------------------------------------------ el suelo que cambia el salto

interface PatchSkin {
  base: string;
  shine: string;
  /** Burbujas (barro), destellos (escarcha, charco) o motas. */
  detail: string;
}

const SLICK: Readonly<Record<number, PatchSkin>> = {
  2: { base: 'rgba(90, 150, 220, 0.85)', shine: '#cfe8ff', detail: '#ffffff' },
  3: { base: 'rgba(70, 140, 60, 0.9)', shine: '#b8ef8a', detail: '#e6ffd0' },
  4: { base: 'rgba(170, 215, 245, 0.9)', shine: '#ffffff', detail: '#ffffff' },
  5: { base: 'rgba(150, 110, 60, 0.9)', shine: '#e8c890', detail: '#fff0cc' },
  6: { base: 'rgba(120, 150, 40, 0.9)', shine: '#dff07a', detail: '#f4ffb0' },
  7: { base: 'rgba(40, 20, 60, 0.92)', shine: '#b07aff', detail: '#7affea' },
};
const MUD: Readonly<Record<number, PatchSkin>> = {
  6: { base: 'rgba(92, 64, 36, 0.95)', shine: '#8a6a44', detail: '#b89a6a' },
  7: { base: 'rgba(24, 16, 30, 0.95)', shine: '#4a3a5a', detail: '#7a6a90' },
};
const WIND: Readonly<Record<number, string>> = { 5: '#e6cf9a', 6: '#e8f0f4', 7: '#ff9a5a' };

/**
 * El suelo que cambia el salto, sobre el suelo y bajo todo lo demás: el charco que resbala brilla (y tiene destellos que corren), el barro
 * burbujea y el viento son rayas y motas que corren a favor o en contra (de espaldas, hacia delante; de cara, hacia el personaje).
 */
export function drawPatch(ctx: CanvasRenderingContext2D, patch: RunnerPatch, time: number, zone: number | null, width: number): void {
  const x0 = Math.max(0, Math.round(patch.x));
  const x1 = Math.min(width, Math.round(patch.x + patch.width));
  if (x1 <= x0) return;
  if (patch.kind === 'wind') {
    const color = WIND[Math.min(Math.max(zone ?? 5, 5), 7)] ?? WIND[5];
    const dir = (patch.wind ?? 0) < 0 ? 1 : -1;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.7;
    for (let i = 0; i < 9; i++) {
      const lane = 14 + ((i * 23) % (FEET_Y - 26));
      const span = x1 - x0 + 40;
      const run = ((time * 160 * dir + i * 37) % span + span) % span;
      const sx = x0 - 20 + run;
      if (sx < x0 || sx > x1 - 8) continue;
      ctx.fillRect(Math.round(sx), lane, 8, 1);
      ctx.fillRect(Math.round(sx + (dir > 0 ? 8 : -2)), lane - 1, 2, 1);
    }
    ctx.globalAlpha = 1;
    // La marca del suelo: una franja de polvo con flechas en el sentido del viento
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(x0, FEET_Y - 1, x1 - x0, 3);
    return;
  }
  const skin = patch.kind === 'mud' ? (MUD[Math.min(Math.max(zone ?? 6, 6), 7)] ?? MUD[6]) : skinOf(SLICK, zone);
  ctx.fillStyle = skin.base;
  ctx.fillRect(x0, FEET_Y - 2, x1 - x0, 5);
  ctx.fillRect(x0 + 2, FEET_Y - 3, Math.max(0, x1 - x0 - 4), 1);
  ctx.fillStyle = skin.shine;
  ctx.fillRect(x0 + 2, FEET_Y - 2, Math.max(0, x1 - x0 - 4), 1);
  ctx.fillStyle = skin.detail;
  if (patch.kind === 'mud') {
    // Burbujas que suben y revientan
    for (let i = 0; i < Math.floor((x1 - x0) / 12); i++) {
      const phase = (time * 1.4 + i * 0.37) % 1;
      const bx = Math.round(patch.x + 6 + i * 12 + ((i * 5) % 7));
      if (bx < x0 || bx > x1 - 2) continue;
      ctx.fillRect(bx, FEET_Y - 3 - Math.round(phase * 3), phase < 0.8 ? 2 : 1, phase < 0.8 ? 2 : 1);
    }
  } else {
    // Destellos que corren por encima: «esto resbala»
    for (let i = 0; i < Math.floor((x1 - x0) / 14) + 1; i++) {
      const sx = Math.round(patch.x + ((i * 14 + time * 40) % Math.max(14, patch.width)));
      if (sx < x0 || sx > x1 - 3) continue;
      ctx.fillRect(sx, FEET_Y - 1, 3, 1);
    }
  }
}

// ------------------------------------------------------------------ la hierba alta

const GRASS: Readonly<Record<number, { back: string; front: string; tip: string }>> = {
  5: { back: '#a8863a', front: '#d6b456', tip: '#f2dc8a' },
  6: { back: '#4a6a2c', front: '#6f8f3a', tip: '#8a5a2a' },
  7: { back: '#2a1d3c', front: '#4a2f5e', tip: '#8a4aa0' },
};

/**
 * La hierba alta (juncos en el Pantano, zarzas en la Guarida) por delante de todo desde `from` px: lo que viene se ve tarde, al salir de
 * entre las hojas. Se mece; su borde se funde para que no sea un corte seco.
 */
export function drawTallGrass(ctx: CanvasRenderingContext2D, from: number, width: number, time: number, zone: number | null, amount: number): void {
  const skin = GRASS[Math.min(Math.max(zone ?? 5, 5), 7)] ?? GRASS[5];
  const height = 40;
  for (let x = Math.floor(from); x < width; x += 2) {
    const fade = Math.min(1, (x - from) / 24) * amount;
    if (fade <= 0) continue;
    ctx.globalAlpha = fade;
    const tall = height - ((x * 13) % 9);
    const sway = Math.round(Math.sin(time * 2.2 + x * 0.15) * 2);
    ctx.fillStyle = (x / 2) % 2 === 0 ? skin.back : skin.front;
    ctx.fillRect(x, FEET_Y - tall + 4, 2, tall);
    ctx.fillStyle = skin.tip;
    ctx.fillRect(x + sway, FEET_Y - tall + 2, 1, 3);
  }
  ctx.globalAlpha = 1;
}
