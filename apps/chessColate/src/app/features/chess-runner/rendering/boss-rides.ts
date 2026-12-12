/**
 * Los cacharros de los jefes: cada uno huye por delante del perrito **montado en la máquina de hojalata que le regaló Antirex**
 * (latón, remaches, engranajes que giran y vapor), hecha con código (pixel art sencillo, sin archivos), y tira lo suyo hacia atrás. Van
 * «de espaldas»: el cacharro corre hacia la derecha (por eso no se queda atrás) y el jefe mira al perrito. Las ruedas y los engranajes
 * giran con el suelo, el vapor, el humo y las llamas se quedan atrás.
 *
 * - **Ardilla** (Zip): la bellotamóvil, un carrito de hojalata con su chimenea y una catapulta detrás (de ahí salen las bellotas).
 * - **Conejo** (Boing): un pogo de hojalata con muelle: bota sin parar, como sus zanahorias.
 * - **Mono** (Barbanana): la platanoneta, un patinete de latón con forma de plátano y un cubo de hojalata con cáscaras y cocos detrás.
 * - **Caballo** (Cataclop): un carruaje blindado de hojalata… con motor, pistones, chimenea y humo.
 * - **Elefante** (Splash): una bañera de zinc con ruedas, caldera y espuma: el agua le sale por la trompa.
 * - **Tortuga** (Nitro): una patineta de hojalata con cohetes.
 * - **Antirex**: una plataforma de hojalata que flota sobre dos chorros de vapor.
 *
 * Cada cacharro se dibuja en dos capas (detrás y delante del jefe: la caja tapa sus patas, como si fuera sentado) y dice cuánto sube al
 * jefe (`lift`) y por dónde sale lo que tira (`muzzle`): lo tirado no se ve hasta que pasa por ahí, así parece salir de él.
 */
import { RunnerShot } from '../models/runner.model';
import { SHOT_STYLES } from '../config/runner.config';

const OUTLINE = '#2a1d14';

/** Lo que el cacharro necesita saber para dibujarse. */
export interface RideView {
  /** Centro del jefe y línea del suelo (px lógicos). */
  cx: number;
  gy: number;
  time: number;
  /** Lo que ha corrido el suelo: gira las ruedas. */
  distance: number;
  /** Lo que hace el jefe: coger impulso (`wind`), tirar (`toss`) o nada. */
  action: 'wind' | 'toss' | null;
  /** Segundos en esa fase. */
  timer: number;
  /** Lo que ya ha tirado y aún vuela (para el chorro de la trompa). */
  shots: readonly RunnerShot[];
}

export interface BossRide {
  /** Cuánto sube al jefe (px), según el momento: el pogo bota. */
  lift(view: RideView): number;
  /** Por dónde sale lo que tira: px desde el centro del jefe (negativo: hacia el perrito). */
  muzzle: number;
  /** Si al tirar usa su tira de lanzar (con lo de antes en la mano) o se queda con la de siempre y lanza el cacharro. */
  throwSprite: boolean;
  back?(ctx: CanvasRenderingContext2D, view: RideView, lift: number): void;
  front(ctx: CanvasRenderingContext2D, view: RideView, lift: number): void;
}

// --------------------------------------------------------------------------------------------- piezas sueltas

/** Una rueda que gira con el suelo: neumático, llanta y radios. */
function wheel(ctx: CanvasRenderingContext2D, x: number, cy: number, r: number, distance: number, rim = '#94a2b2', hub = '#e0b04a'): void {
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(x, cy, r - 1.5, 0, Math.PI * 2);
  ctx.fill();
  // Radios: giran como gira la rueda al rodar hacia la derecha (el suelo pasa hacia la izquierda por debajo)
  const angle = distance / r;
  ctx.fillStyle = OUTLINE;
  for (let k = 0; k < 4; k++) {
    const a = angle + (k * Math.PI) / 2;
    for (let d = 1; d < r - 1.5; d += 1) {
      ctx.fillRect(Math.round(x + Math.cos(a) * d - 0.5), Math.round(cy + Math.sin(a) * d - 0.5), 1, 1);
    }
  }
  ctx.fillStyle = hub;
  ctx.fillRect(Math.round(x - 1), Math.round(cy - 1), 2, 2);
}

/** Una bocanada redonda (humo, polvo, espuma). */
function puff(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(Math.round(x), Math.round(y), Math.max(1, r), 0, Math.PI * 2);
  ctx.fill();
}

/** Bocanadas que salen de un punto y se van hacia atrás (la izquierda) y arriba, en bucle. */
function trail(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, color: (fade: number) => string, rise = 10, back = 22, size = 3): void {
  for (let i = 0; i < 3; i++) {
    const t = (time * 1.6 + i / 3) % 1;
    puff(ctx, x - back * t, y - rise * t, size * (0.6 + t), color(1 - t));
  }
}

/** El polvo que levantan las ruedas por detrás. */
function dust(ctx: CanvasRenderingContext2D, x: number, gy: number, time: number): void {
  trail(ctx, x, gy - 2, time * 1.4, (f) => `rgba(214, 190, 150, ${(0.55 * f).toFixed(2)})`, 4, 16, 2);
}

/** Una llama de cohete que apunta a la izquierda, temblando. */
function flame(ctx: CanvasRenderingContext2D, x: number, cy: number, len: number, time: number, thick = 4): void {
  const flicker = Math.floor(time * 30) % 3;
  const l = len + flicker * 2;
  const layers: [string, number, number][] = [
    ['#e0483c', l, thick],
    ['#ff9a3c', l * 0.7, thick - 1],
    ['#ffe27a', l * 0.4, Math.max(1, thick - 2)],
  ];
  for (const [color, length, half] of layers) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, cy - half / 2 - 0.5);
    ctx.lineTo(x - length, cy);
    ctx.lineTo(x, cy + half / 2 + 0.5);
    ctx.closePath();
    ctx.fill();
  }
}

// --------------------------------------------------------------------------------------------- hojalata

/** La paleta de la hojalata de Antirex (la de `boss_kit.TIN`): lata, su luz y su sombra, y el latón de remaches y engranajes. */
const TIN = { tin: '#b8c4d0', hi: '#e4ecf4', mid: '#94a2b2', dk: '#66748a', deep: '#3e4858', brass: '#e0b04a', brassHi: '#ffe08a', brassDk: '#a8762a' };

/** Una placa de hojalata: borde oscuro, lata, filo de luz arriba, sombra abajo y una fila de remaches de latón cada `step` px. */
function tinBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill = TIN.tin, step = 8): void {
  box(ctx, x, y, w, h, fill);
  const X = Math.round(x);
  const Y = Math.round(y);
  const W = Math.round(w);
  const H = Math.round(h);
  ctx.fillStyle = TIN.hi;
  ctx.fillRect(X + 1, Y + 1, W - 2, 1);
  ctx.fillStyle = TIN.dk;
  ctx.fillRect(X + 1, Y + H - 2, W - 2, 1);
  if (H >= 7 && step > 0) rivets(ctx, X + 3, Y + 3, W - 6, step);
}

/** Una fila de remaches de latón (1 px con su sombra) desde `x`, cada `step` px, a lo largo de `w`. */
function rivets(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, step = 8): void {
  for (let rx = x; rx <= x + w; rx += step) {
    ctx.fillStyle = TIN.brassHi;
    ctx.fillRect(Math.round(rx), Math.round(y), 1, 1);
    ctx.fillStyle = TIN.brassDk;
    ctx.fillRect(Math.round(rx) + 1, Math.round(y) + 1, 1, 1);
  }
}

/** Un engranaje de latón que gira (`angle` en radianes): dientes, cuerpo y el eje de hierro. */
function cog(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number, teeth = 8): void {
  ctx.fillStyle = OUTLINE;
  for (let k = 0; k < teeth; k++) {
    const a = angle + (k * Math.PI * 2) / teeth;
    ctx.fillRect(Math.round(x + Math.cos(a) * (r + 1) - 1), Math.round(y + Math.sin(a) * (r + 1) - 1), 2, 2);
  }
  puff(ctx, x, y, r, OUTLINE);
  puff(ctx, x, y, r - 1, TIN.brass);
  ctx.fillStyle = TIN.brassHi;
  ctx.fillRect(Math.round(x - r / 2), Math.round(y - r / 2), 1, 1);
  puff(ctx, x, y, Math.max(1, r / 3), TIN.deep);
}

/** Vapor blanco que sale de un punto hacia atrás y arriba. */
function steam(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, size = 3): void {
  trail(ctx, x, y, time, (f) => `rgba(196, 210, 224, ${(0.7 * f).toFixed(2)})`, 12, 22, size + 1);
  trail(ctx, x, y - 1, time, (f) => `rgba(238, 244, 250, ${(0.9 * f).toFixed(2)})`, 12, 22, size);
}

/** Una chimenea de hojalata con su boca de latón. */
function stack(ctx: CanvasRenderingContext2D, x: number, y: number, h: number): void {
  box(ctx, x, y, 5, h, TIN.mid);
  ctx.fillStyle = TIN.hi;
  ctx.fillRect(x + 1, y + 1, 1, h - 2);
  box(ctx, x - 2, y - 2, 9, 3, TIN.brass);
}

/** Una caja con borde oscuro. */
function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string): void {
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x) + 1, Math.round(y) + 1, Math.round(w) - 2, Math.round(h) - 2);
}

/** El traqueteo del motor: un píxel arriba y abajo. */
const rattle = (time: number): number => (Math.floor(time * 14) % 2 === 0 ? 0 : 1);

// --------------------------------------------------------------------------------------------- los cacharros

/** La bellotamóvil de Zip: carrito de hojalata remachada con chimenea, banderín y una catapulta de lata detrás. */
const ARDILLA: BossRide = {
  lift: (v) => 10 - rattle(v.time),
  muzzle: -30,
  throwSprite: true,
  back(ctx, v) {
    const { cx, gy } = v;
    // La catapulta: se carga hacia atrás al coger impulso y da el latigazo al tirar
    const rest = -2.0;
    const angle =
      v.action === 'wind' ? rest - 0.9 * Math.min(1, v.timer / 0.3) : v.action === 'toss' ? -1.2 + Math.min(1, v.timer / 0.12) * -0.2 : rest;
    const px = cx - 22;
    const py = gy - 17;
    const len = 20;
    const tx = px + Math.cos(angle) * len;
    const ty = py + Math.sin(angle) * len;
    ctx.lineCap = 'round';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.strokeStyle = TIN.mid;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.lineCap = 'butt';
    // El eje de la catapulta: un engranaje que gira al cargarla
    cog(ctx, px, py, 3, angle * 2, 6);
    // La cuchara de latón, con una bellota mientras se carga
    puff(ctx, tx, ty, 4, OUTLINE);
    puff(ctx, tx, ty, 3, TIN.brass);
    if (v.action === 'wind') {
      puff(ctx, tx, ty - 2, 2.5, '#c98a3e');
      ctx.fillStyle = '#5e3b1c';
      ctx.fillRect(Math.round(tx - 2), Math.round(ty - 5), 4, 2);
    }
    // La chimenea, que echa vapor hacia atrás
    stack(ctx, cx + 12, gy - 32 + rattle(v.time), 13);
    steam(ctx, cx + 14, gy - 36 + rattle(v.time), v.time, 2);
    // El banderín delante, ondeando
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx + 24, gy - 40, 1, 22);
    const wave = Math.floor(v.time * 8) % 2;
    ctx.fillStyle = '#e0483c';
    ctx.beginPath();
    ctx.moveTo(cx + 25, gy - 40);
    ctx.lineTo(cx + 34, gy - 37 + wave);
    ctx.lineTo(cx + 25, gy - 34);
    ctx.closePath();
    ctx.fill();
  },
  front(ctx, v) {
    const { cx, gy } = v;
    const r = rattle(v.time);
    dust(ctx, cx - 24, gy, v.time);
    // La caja del carrito, de hojalata remachada, con las juntas de las placas
    tinBox(ctx, cx - 30, gy - 20 + r, 58, 13);
    ctx.fillStyle = TIN.dk;
    for (const x of [cx - 12, cx + 8]) ctx.fillRect(x, gy - 18 + r, 1, 9);
    // Una bellota de latón pintada en el costado
    puff(ctx, cx - 2, gy - 12 + r, 2.5, TIN.brass);
    ctx.fillStyle = TIN.brassDk;
    ctx.fillRect(cx - 4, gy - 16 + r, 5, 2);
    wheel(ctx, cx - 18, gy - 6, 6, v.distance);
    wheel(ctx, cx + 17, gy - 6, 6, v.distance);
  },
};

/** El pogo de hojalata de Boing: bota sin parar sobre un muelle. */
const conejoBounce = (time: number): number => Math.abs(Math.sin(time * 7));
const CONEJO: BossRide = {
  lift: (v) => 17 + Math.round(conejoBounce(v.time) * 9),
  muzzle: -14,
  throwSprite: true,
  front(ctx, v, lift) {
    const { cx, gy } = v;
    const plate = gy - lift + 1;
    const foot = gy - 4;
    // El muelle: más apretado cuanto más abajo está el conejo
    const coils = 5;
    const span = Math.max(4, foot - (plate + 3));
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx - 1, plate, 3, foot - plate);
    for (let i = 0; i <= coils; i++) {
      const y = Math.round(plate + 3 + (span * i) / coils);
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(cx - 5, y - 1, 11, 3);
      ctx.fillStyle = i % 2 === 0 ? '#c9ccd6' : '#9da2b0';
      ctx.fillRect(cx - 4, y, 9, 1);
    }
    // La pata de goma
    box(ctx, cx - 4, foot, 9, 4, '#4a4a58');
    // El reposapiés de hojalata, bajo sus patas, con un engranaje en medio que gira con cada bote
    box(ctx, cx - 14, plate - 1, 29, 5, TIN.tin);
    ctx.fillStyle = TIN.hi;
    ctx.fillRect(cx - 13, plate, 27, 1);
    rivets(ctx, cx - 11, plate + 1, 22, 11);
    cog(ctx, cx, plate + 1, 3, v.time * 6, 6);
    // Polvo al tocar el suelo
    if (conejoBounce(v.time) < 0.25) {
      puff(ctx, cx - 9, gy - 2, 2, 'rgba(214, 190, 150, 0.6)');
      puff(ctx, cx + 9, gy - 2, 2, 'rgba(214, 190, 150, 0.6)');
    }
  },
  back(ctx, v, lift) {
    const { cx, gy } = v;
    // El palo del pogo sube por detrás hasta el manillar (asoma por encima de sus hombros)
    const plate = gy - lift + 1;
    const top = plate - 46;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx + 9, top, 3, plate - top);
    ctx.fillStyle = TIN.hi;
    ctx.fillRect(cx + 10, top + 1, 1, plate - top - 2);
    box(ctx, cx + 2, top - 2, 17, 4, TIN.brass);
    ctx.fillStyle = TIN.brassHi;
    ctx.fillRect(cx + 3, top - 1, 15, 1);
    // Los puños, dos zanahorias
    ctx.fillStyle = '#ff8a2a';
    ctx.fillRect(cx + 1, top - 2, 2, 3);
    ctx.fillRect(cx + 18, top - 2, 2, 3);
    ctx.fillStyle = '#4d7a2a';
    ctx.fillRect(cx + 1, top - 3, 2, 1);
    ctx.fillRect(cx + 18, top - 3, 2, 1);
  },
};

/** La platanoneta de Barbanana: un patinete de latón con forma de plátano, remachado, y un cubo de hojalata detrás. */
const MONO: BossRide = {
  lift: (v) => 9 - rattle(v.time),
  muzzle: -32,
  throwSprite: true,
  back(ctx, v) {
    const { cx, gy } = v;
    // El manillar, delante (detrás del mono, que va de espaldas)
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx + 22, gy - 44, 3, 32);
    ctx.fillStyle = TIN.hi;
    ctx.fillRect(cx + 23, gy - 43, 1, 30);
    box(ctx, cx + 17, gy - 46, 13, 4, TIN.brass);
    // Una banderita pirata en el manillar
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx + 29, gy - 56, 1, 11);
    ctx.fillStyle = '#2a2a34';
    ctx.fillRect(cx + 30, gy - 56 + (Math.floor(v.time * 8) % 2), 7, 5);
    ctx.fillStyle = '#f4f1e6';
    ctx.fillRect(cx + 32, gy - 55 + (Math.floor(v.time * 8) % 2), 2, 2);
  },
  front(ctx, v) {
    const { cx, gy } = v;
    const r = rattle(v.time);
    dust(ctx, cx - 22, gy, v.time);
    // La tabla: un plátano con las puntas hacia arriba
    const y = gy - 15 + r;
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.moveTo(cx - 34, y - 5);
    ctx.quadraticCurveTo(cx, y + 14, cx + 34, y - 5);
    ctx.lineTo(cx + 31, y - 6);
    ctx.quadraticCurveTo(cx, y + 3, cx - 31, y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = TIN.brass;
    ctx.beginPath();
    ctx.moveTo(cx - 32, y - 4);
    ctx.quadraticCurveTo(cx, y + 12, cx + 32, y - 4);
    ctx.quadraticCurveTo(cx, y + 4, cx - 32, y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = TIN.brassHi;
    ctx.fillRect(cx - 14, y + 2, 28, 1);
    // Remaches a lo largo del plátano
    for (const dx of [-20, -8, 4, 16]) {
      ctx.fillStyle = TIN.brassDk;
      ctx.fillRect(cx + dx, y + 4 - Math.round(Math.abs(dx) / 8), 1, 1);
    }
    ctx.fillStyle = TIN.deep;
    ctx.fillRect(cx - 35, y - 7, 3, 3);
    ctx.fillRect(cx + 32, y - 7, 3, 3);
    // El cubo de hojalata de atrás, con cáscaras y un coco
    tinBox(ctx, cx - 40, y - 12, 13, 10, TIN.tin, 5);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(cx - 38, y - 15, 2, 4);
    ctx.fillRect(cx - 33, y - 16, 2, 5);
    puff(ctx, cx - 30, y - 13, 2.5, '#6b4423');
    wheel(ctx, cx - 20, gy - 5, 5, v.distance);
    wheel(ctx, cx + 20, gy - 5, 5, v.distance);
  },
};

/** El carruaje blindado de Cataclop: caja de hojalata remachada con ribete de latón, rueda grande detrás y motor con chimenea delante. */
const CABALLO: BossRide = {
  lift: (v) => 11 - rattle(v.time),
  muzzle: -30,
  throwSprite: true,
  back(ctx, v) {
    const { cx, gy } = v;
    const r = rattle(v.time);
    // La chimenea del motor, echando humo hacia atrás
    stack(ctx, cx + 27, gy - 40 + r, 18);
    trail(ctx, cx + 29, gy - 44 + r, v.time, (f) => `rgba(60, 54, 62, ${(0.8 * f).toFixed(2)})`, 14, 30, 4.5);
    trail(ctx, cx + 29, gy - 45 + r, v.time, (f) => `rgba(222, 216, 226, ${(0.85 * f).toFixed(2)})`, 14, 30, 3);
  },
  front(ctx, v) {
    const { cx, gy } = v;
    const r = rattle(v.time);
    dust(ctx, cx - 26, gy, v.time);
    // El motor, con sus pistones que suben y bajan
    const piston = Math.floor(v.time * 16) % 2;
    box(ctx, cx + 19, gy - 28 + r + piston * 2, 5, 5, TIN.brass);
    box(ctx, cx + 26, gy - 26 + r - piston * 2, 5, 5, TIN.brass);
    tinBox(ctx, cx + 16, gy - 24 + r, 19, 14, TIN.mid, 6);
    cog(ctx, cx + 25, gy - 16 + r, 3, v.distance / 4, 6);
    // El faro
    ctx.fillStyle = '#ffe27a';
    ctx.fillRect(cx + 34, gy - 20 + r, 2, 4);
    // La caja del carruaje, con su puerta
    tinBox(ctx, cx - 32, gy - 26 + r, 50, 17, TIN.tin, 7);
    ctx.fillStyle = TIN.brass;
    ctx.fillRect(cx - 31, gy - 12 + r, 48, 1);
    ctx.strokeStyle = TIN.brass;
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 12.5, gy - 21.5 + r, 13, 8);
    // Una herradura de latón en la puerta
    ctx.fillStyle = TIN.brassDk;
    ctx.fillRect(cx - 8, gy - 19 + r, 1, 4);
    ctx.fillRect(cx - 4, gy - 19 + r, 1, 4);
    ctx.fillRect(cx - 7, gy - 15 + r, 3, 1);
    wheel(ctx, cx - 18, gy - 9, 9, v.distance);
    wheel(ctx, cx + 26, gy - 6, 6, v.distance);
  },
};

/** Dónde tiene la punta de la trompa el Elefante (px desde su centro y desde el suelo, ya subido a su bañera). */
const TRUNK = { dx: -34, y: 48 };

/** La bañera de zinc de Splash: remachada, con su caldera humeante, espuma, su patito y el agua por la trompa. */
const ELEFANTE: BossRide = {
  lift: (v) => 14 - rattle(v.time),
  muzzle: TRUNK.dx,
  throwSprite: false,
  front(ctx, v) {
    const { cx, gy } = v;
    const r = rattle(v.time);
    drawTrunkWater(ctx, v);
    // La caldera de atrás, con su chimenea echando vapor
    const top = gy - 23 + r;
    stack(ctx, cx - 36, top - 10, 12);
    steam(ctx, cx - 34, top - 14, v.time, 2);
    // La bañera: de zinc, con el borde redondo, remaches y un ancla de latón
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.roundRect(cx - 30, top, 58, 16, [3, 3, 9, 9]);
    ctx.fill();
    ctx.fillStyle = TIN.tin;
    ctx.beginPath();
    ctx.roundRect(cx - 29, top + 1, 56, 14, [2, 2, 8, 8]);
    ctx.fill();
    ctx.fillStyle = TIN.mid;
    ctx.fillRect(cx - 25, top + 11, 48, 2);
    ctx.fillStyle = TIN.hi;
    ctx.fillRect(cx - 29, top + 1, 56, 2);
    rivets(ctx, cx - 24, top + 5, 46, 8);
    ctx.fillStyle = TIN.brassDk;
    ctx.fillRect(cx - 3, top + 6, 1, 5);
    ctx.fillRect(cx - 5, top + 7, 5, 1);
    ctx.fillRect(cx - 5, top + 10, 1, 1);
    ctx.fillRect(cx - 1, top + 10, 1, 1);
    // La espuma del borde, que bulle
    for (let i = 0; i < 6; i++) {
      const bx = cx - 22 + i * 8;
      const by = top - 1 - ((Math.floor(v.time * 6) + i) % 3 === 0 ? 1 : 0);
      puff(ctx, bx, by, 3, '#ffffff');
      puff(ctx, bx + 1, by - 1, 1.5, '#dff3ff');
    }
    // Pompas que suben
    for (let i = 0; i < 3; i++) {
      const t = (v.time * 0.9 + i / 3) % 1;
      ctx.strokeStyle = `rgba(160, 210, 255, ${(0.9 - t * 0.8).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx - 10 + i * 12 + Math.sin(t * 6 + i) * 2, top - 4 - t * 22, 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    // El patito de goma, en la punta de delante
    puff(ctx, cx + 23, top - 3, 3.5, OUTLINE);
    puff(ctx, cx + 23, top - 3, 2.5, '#ffd84a');
    puff(ctx, cx + 25, top - 6, 2, '#ffd84a');
    ctx.fillStyle = '#ff8a2a';
    ctx.fillRect(cx + 27, top - 6, 2, 1);
    wheel(ctx, cx - 20, gy - 5, 5, v.distance);
    wheel(ctx, cx + 18, gy - 5, 5, v.distance);
  },
};

/**
 * El agua sale de la trompa: mientras coge impulso le gotea la punta; al tirar, una salpicadura; y cada chorro que asoma queda unido a la
 * trompa por un hilo de agua (el bajo, curvándose hasta el suelo) hasta que se aleja.
 */
function drawTrunkWater(ctx: CanvasRenderingContext2D, v: RideView): void {
  const tipX = v.cx + TRUNK.dx;
  const tipY = v.gy - TRUNK.y;
  if (v.action === 'wind') {
    const t = (v.time * 3) % 1;
    puff(ctx, tipX - 1, tipY + 2 + t * 6, 1.5, 'rgba(90, 170, 240, 0.9)');
  }
  if (v.action === 'toss') {
    const t = Math.min(1, v.timer / 0.25);
    for (const [dx, dy] of [[-4, -3], [-5, 1], [-2, 4]]) {
      puff(ctx, tipX + dx * (1 + t * 2), tipY + dy * (1 + t), 1.5, `rgba(150, 210, 255, ${(1 - t).toFixed(2)})`);
    }
  }
  for (const shot of v.shots) {
    if (shot.style !== 'waterLow' && shot.style !== 'waterHigh') continue;
    const style = SHOT_STYLES[shot.style];
    const tail = shot.x + style.w;
    const gone = tipX - tail;
    // Solo mientras sale (la cola aún pegada a la trompa) y hasta que se aleja un poco
    if (shot.x > tipX || gone > 46) continue;
    const alpha = 1 - Math.max(0, gone) / 46;
    const endX = Math.min(tail, tipX);
    const endY = v.gy - shot.y - style.h / 2;
    ctx.strokeStyle = `rgba(30, 90, 170, ${(0.85 * alpha).toFixed(2)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(endX + (tipX - endX) * 0.2, endY < tipY + 6 ? tipY : tipY + (endY - tipY) * 0.1, endX, endY);
    ctx.stroke();
    ctx.strokeStyle = `rgba(110, 185, 245, ${(0.95 * alpha).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** La patineta de hojalata con su cohete de Nitro (los propulsores grandes los lleva ella sobre el caparazón, son armadura). */
const TORTUGA: BossRide = {
  lift: (v) => 10 - rattle(v.time),
  muzzle: -36,
  throwSprite: false,
  front(ctx, v) {
    const { cx, gy } = v;
    const r = rattle(v.time);
    // La tabla, con las puntas levantadas
    const y = gy - 12 + r;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx - 30, y, 60, 4);
    ctx.fillRect(cx - 34, y - 3, 5, 4);
    ctx.fillRect(cx + 29, y - 3, 5, 4);
    ctx.fillStyle = TIN.tin;
    ctx.fillRect(cx - 29, y + 1, 58, 2);
    ctx.fillRect(cx - 33, y - 2, 4, 2);
    ctx.fillRect(cx + 29, y - 2, 4, 2);
    ctx.fillStyle = TIN.hi;
    ctx.fillRect(cx - 29, y, 58, 1);
    rivets(ctx, cx - 25, y + 1, 50, 10);
    // El cohete de abajo, entre las ruedas
    const ry = gy - 8 + r;
    flame(ctx, cx - 16, ry + 2, v.action === 'toss' ? 14 : 8, v.time + 0.3, 3);
    box(ctx, cx - 17, ry, 24, 5, TIN.brass);
    ctx.fillStyle = TIN.brassDk;
    ctx.fillRect(cx - 10, ry + 1, 2, 3);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx + 7, ry + 1, 2, 3);
    // Las ruedas de la patineta
    wheel(ctx, cx - 21, gy - 3, 3, v.distance);
    wheel(ctx, cx + 21, gy - 3, 3, v.distance);
    // Al tirar: una bocanada por detrás, de donde sale el caparazón
    if (v.action === 'toss') {
      const t = Math.min(1, v.timer / 0.25);
      puff(ctx, cx - 38 - t * 6, gy - 8 - t * 4, 4 + t * 3, `rgba(230, 230, 230, ${(0.8 * (1 - t)).toFixed(2)})`);
    }
  },
};

/** La plataforma de Antirex: una placa de hojalata remachada que flota sobre dos chorros de vapor, con un engranaje que gira. */
const REY: BossRide = {
  lift: (v) => 24 + Math.round(Math.sin(v.time * 3) * 3),
  muzzle: -26,
  throwSprite: true,
  front(ctx, v, lift) {
    const { cx, gy } = v;
    const base = gy - lift + 1;
    // Los dos chorros de vapor hacia el suelo
    for (const dx of [-22, 18]) {
      for (let i = 0; i < 4; i++) {
        const t = (v.time * 2 + i / 4) % 1;
        puff(ctx, cx + dx + Math.sin(t * 9 + dx) * 2, base + 8 + t * (lift - 6), 2 + t * 3, `rgba(238, 244, 250, ${(0.85 * (1 - t)).toFixed(2)})`);
      }
      box(ctx, cx + dx - 3, base + 5, 7, 4, TIN.brass);
    }
    tinBox(ctx, cx - 38, base - 1, 76, 7, TIN.tin, 9);
    ctx.fillStyle = TIN.brass;
    ctx.fillRect(cx - 37, base + 4, 74, 1);
    cog(ctx, cx, base + 2, 3, v.time * 4, 6);
  },
};

/** El jefe montado se dibuja algo más a la izquierda de donde está (px): con su cacharro, si no, se saldría por el borde del móvil. */
export const RIDE_SHIFT = -10;

export const BOSS_RIDES: Readonly<Record<string, BossRide>> = {
  ardilla: ARDILLA,
  conejo: CONEJO,
  mono: MONO,
  caballo: CABALLO,
  elefante: ELEFANTE,
  tortuga: TORTUGA,
  rey: REY,
};
