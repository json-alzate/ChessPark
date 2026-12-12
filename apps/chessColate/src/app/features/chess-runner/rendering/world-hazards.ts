import { SHOT_STYLES } from '../config/runner.config';
import { RunnerShot } from '../models/runner.model';
import { FEET_Y } from './scenery';

/**
 * Los obstáculos del mundo de las zonas 2 a 7 (`levels/runner-unlocks.ts`), dibujados con código y **vestidos por la zona**: la misma
 * regla (lo que vuela a media altura no se salta; lo alto pide el doble salto…) se ve como algo propio de cada sitio.
 *
 * | Cosa | Pradera (2) | Selva (3) | Cañón (4) | Sabana (5) | Pantano (6) | Guarida (7) |
 * |---|---|---|---|---|---|---|
 * | Vacío | madriguera | — | — | — | — | — |
 * | Valla (baja / alta) | — | — | valla de rancho | — | — | verja de sombra |
 * | Termitero | — | — | — | termitero | — | túmulo de sombra |
 * | Burbuja | — | — | — | — | nenúfar | — |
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
    case 'fence':
    case 'fenceHigh':
      shadowUnder(ctx, x, w + 3, 0);
      drawFence(ctx, x, top, w, h, zone);
      return true;
    case 'mound':
      shadowUnder(ctx, x, w, 0);
      drawMound(ctx, x, top, w, h, zone);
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

// ------------------------------------------------------------------ lo de cada zona

/** La valla del Cañón (la verja en la Guarida): postes y travesaños; la alta, con más travesaños y un remate, pide el doble salto. */
function drawFence(ctx: CanvasRenderingContext2D, x: number, top: number, w: number, h: number, zone: number | null): void {
  const shadow = zone === 7;
  const post = shadow ? '#3a2f4a' : '#7a4a26';
  const light = shadow ? '#6a5a84' : '#b0773e';
  const bottom = top + h;
  // Dos postes (el ancho de choque es el del poste de delante; el de detrás asoma un poco)
  for (const px of [x, x + w + 3]) {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(px - 1, top - 1, w + 2, h + 1);
    ctx.fillStyle = post;
    ctx.fillRect(px, top, w, h);
    ctx.fillStyle = light;
    ctx.fillRect(px + 1, top + 1, 2, h - 2);
    // El remate en punta
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(px + 1, top - 3, w - 2, 2);
    ctx.fillStyle = post;
    ctx.fillRect(px + 2, top - 2, w - 4, 1);
  }
  // Los travesaños, cada 9 px
  for (let y = top + 3; y < bottom - 3; y += 9) {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 3, y - 1, w + 12, 5);
    ctx.fillStyle = light;
    ctx.fillRect(x - 2, y, w + 10, 3);
  }
}

/** El termitero de la Sabana (un túmulo de sombra en la Guarida): una torre de tierra con chimeneas, más alta que un salto. */
function drawMound(ctx: CanvasRenderingContext2D, x: number, top: number, w: number, h: number, zone: number | null): void {
  const shadow = zone === 7;
  const base = shadow ? '#2f2440' : '#b5653a';
  const dark = shadow ? '#1c1428' : '#8a4726';
  const light = shadow ? '#5a4a70' : '#d9925a';
  const bottom = top + h;
  // Se estrecha hacia arriba: tres pisos
  const floors = [
    { y: top, w: Math.round(w * 0.45) },
    { y: top + Math.round(h * 0.3), w: Math.round(w * 0.75) },
    { y: top + Math.round(h * 0.62), w },
  ];
  floors.forEach((floor, i) => {
    const end = i < floors.length - 1 ? floors[i + 1].y : bottom;
    const left = Math.round(x + (w - floor.w) / 2);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(left - 1, floor.y - 1, floor.w + 2, end - floor.y + 1);
    ctx.fillStyle = base;
    ctx.fillRect(left, floor.y, floor.w, end - floor.y);
    ctx.fillStyle = light;
    ctx.fillRect(left + 1, floor.y + 1, 2, end - floor.y - 2);
    ctx.fillStyle = dark;
    ctx.fillRect(left + floor.w - 3, floor.y + 1, 2, end - floor.y - 2);
  });
  // Agujeritos
  ctx.fillStyle = dark;
  ctx.fillRect(Math.round(x + w / 2) - 1, top + 6, 2, 2);
  ctx.fillRect(Math.round(x + w / 2) + 2, top + Math.round(h * 0.45), 2, 2);
  ctx.fillRect(Math.round(x + w / 2) - 4, top + Math.round(h * 0.75), 2, 2);
}

/** La tierra removida a los lados de una madriguera de la Pradera (sobre el suelo, a cada canto del vacío). */
export function drawBurrowRims(ctx: CanvasRenderingContext2D, x: number, w: number, groundY: number): void {
  for (const side of [-1, 1]) {
    const cx = side < 0 ? x - 3 : x + w + 3;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx - 5, groundY - 4, 10, 4);
    ctx.fillRect(cx - 3, groundY - 6, 6, 2);
    ctx.fillStyle = '#8a5a32';
    ctx.fillRect(cx - 4, groundY - 3, 8, 3);
    ctx.fillRect(cx - 2, groundY - 5, 4, 2);
    ctx.fillStyle = '#b07a46';
    ctx.fillRect(cx - 2, groundY - 4, 2, 1);
  }
}

/** Un nenúfar del Pantano (la burbuja de esa zona): una hoja redonda con su muesca y una flor, que se mece sobre el agua. */
export function drawLilyPad(ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number, id: number): void {
  const y = Math.round(cy + Math.sin(time * 3 + id));
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.ellipse(cx, y, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f9a3a';
  ctx.beginPath();
  ctx.ellipse(cx, y, 11, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fd06a';
  ctx.fillRect(Math.round(cx - 7), y - 2, 6, 1);
  // La muesca
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(Math.round(cx + 4), y - 1, 4, 1);
  // La flor
  ctx.fillStyle = '#ff9ac2';
  ctx.fillRect(Math.round(cx - 2), y - 5, 4, 3);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(Math.round(cx - 1), y - 4, 2, 1);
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
