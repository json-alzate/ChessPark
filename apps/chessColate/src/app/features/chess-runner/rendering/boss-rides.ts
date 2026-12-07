/**
 * Los cacharros de los jefes: cada uno huye por delante del perrito **montado en un invento suyo**, hecho con código (pixel art sencillo,
 * sin archivos), y tira lo suyo hacia atrás. Van «de espaldas»: el cacharro corre hacia la derecha (por eso no se queda atrás) y el jefe
 * mira al perrito. Las ruedas giran con el suelo, el humo y las llamas se quedan atrás.
 *
 * - **Ardilla**: la bellotamóvil, un carrito de madera con una catapulta detrás (de ahí salen las bellotas y los troncos al cielo).
 * - **Conejo**: un pogo saltarín con muelle: bota sin parar, como sus zanahorias.
 * - **Mono**: la platanoneta, un patinete con forma de plátano y una cesta de cáscaras y cocos detrás.
 * - **Caballo**: un carruaje de los de caballos… pero con motor, chimenea y humo.
 * - **Elefante**: una bañera con ruedas, con espuma y su patito: el agua le sale por la trompa.
 * - **Tortuga**: una patineta con cohetes.
 * - **Rey**: una alfombra voladora.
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
function wheel(ctx: CanvasRenderingContext2D, x: number, cy: number, r: number, distance: number, rim: string, hub = '#d8d2c4'): void {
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

/** La bellotamóvil de la Ardilla: carrito de madera, banderín y catapulta detrás. */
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
    ctx.strokeStyle = '#c88a4a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.lineCap = 'butt';
    // La cuchara, con una bellota mientras se carga
    puff(ctx, tx, ty, 4, OUTLINE);
    puff(ctx, tx, ty, 3, '#8a5a2e');
    if (v.action === 'wind') {
      puff(ctx, tx, ty - 2, 2.5, '#c98a3e');
      ctx.fillStyle = '#5e3b1c';
      ctx.fillRect(Math.round(tx - 2), Math.round(ty - 5), 4, 2);
    }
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
    // La caja del carrito, de tablas
    box(ctx, cx - 30, gy - 20 + r, 58, 13, '#b0703a');
    ctx.fillStyle = '#8a5428';
    ctx.fillRect(cx - 29, gy - 14 + r, 56, 1);
    for (const x of [cx - 12, cx + 8]) ctx.fillRect(x, gy - 19 + r, 1, 11);
    ctx.fillStyle = '#e0a868';
    ctx.fillRect(cx - 29, gy - 19 + r, 56, 1);
    // Una bellota pintada en el costado
    puff(ctx, cx - 2, gy - 12 + r, 2.5, '#c98a3e');
    ctx.fillStyle = '#5e3b1c';
    ctx.fillRect(cx - 4, gy - 16 + r, 5, 2);
    wheel(ctx, cx - 18, gy - 6, 6, v.distance, '#a86a32');
    wheel(ctx, cx + 17, gy - 6, 6, v.distance, '#a86a32');
  },
};

/** El pogo saltarín del Conejo: bota sin parar sobre un muelle. */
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
    // El reposapiés, bajo sus patas, y el manillar con puños de zanahoria
    box(ctx, cx - 13, plate - 1, 27, 4, '#e07a2a');
    ctx.fillStyle = '#ffb066';
    ctx.fillRect(cx - 12, plate, 25, 1);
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
    ctx.fillStyle = '#9da2b0';
    ctx.fillRect(cx + 10, top + 1, 1, plate - top - 2);
    box(ctx, cx + 2, top - 2, 17, 4, '#ff8a2a');
    ctx.fillStyle = '#4d7a2a';
    ctx.fillRect(cx + 1, top - 3, 2, 3);
    ctx.fillRect(cx + 18, top - 3, 2, 3);
  },
};

/** La platanoneta del Mono: un patinete con forma de plátano y una cesta detrás. */
const MONO: BossRide = {
  lift: (v) => 9 - rattle(v.time),
  muzzle: -32,
  throwSprite: true,
  back(ctx, v) {
    const { cx, gy } = v;
    // El manillar, delante (detrás del mono, que va de espaldas)
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx + 22, gy - 44, 3, 32);
    ctx.fillStyle = '#9da2b0';
    ctx.fillRect(cx + 23, gy - 43, 1, 30);
    box(ctx, cx + 17, gy - 46, 13, 4, '#3a3a46');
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
    ctx.fillStyle = '#ffd84a';
    ctx.beginPath();
    ctx.moveTo(cx - 32, y - 4);
    ctx.quadraticCurveTo(cx, y + 12, cx + 32, y - 4);
    ctx.quadraticCurveTo(cx, y + 4, cx - 32, y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff1a0';
    ctx.fillRect(cx - 14, y + 2, 28, 1);
    ctx.fillStyle = '#5e3b1c';
    ctx.fillRect(cx - 35, y - 7, 3, 3);
    ctx.fillRect(cx + 32, y - 7, 3, 3);
    // La cesta de atrás, con cáscaras y un coco
    box(ctx, cx - 40, y - 12, 13, 10, '#9a6332');
    ctx.fillStyle = '#6e4220';
    ctx.fillRect(cx - 39, y - 8, 11, 1);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(cx - 38, y - 15, 2, 4);
    ctx.fillRect(cx - 33, y - 16, 2, 5);
    puff(ctx, cx - 30, y - 13, 2.5, '#6b4423');
    wheel(ctx, cx - 20, gy - 5, 5, v.distance, '#e8d890');
    wheel(ctx, cx + 20, gy - 5, 5, v.distance, '#e8d890');
  },
};

/** El carruaje con motor del Caballo: caja con ribete dorado, rueda grande detrás y motor con chimenea delante. */
const CABALLO: BossRide = {
  lift: (v) => 11 - rattle(v.time),
  muzzle: -30,
  throwSprite: true,
  back(ctx, v) {
    const { cx, gy } = v;
    const r = rattle(v.time);
    // La chimenea del motor, echando humo hacia atrás
    box(ctx, cx + 27, gy - 40 + r, 5, 18, '#3a3a46');
    box(ctx, cx + 25, gy - 42 + r, 9, 3, '#3a3a46');
    trail(ctx, cx + 29, gy - 44 + r, v.time, (f) => `rgba(60, 54, 62, ${(0.8 * f).toFixed(2)})`, 14, 30, 4.5);
    trail(ctx, cx + 29, gy - 45 + r, v.time, (f) => `rgba(222, 216, 226, ${(0.85 * f).toFixed(2)})`, 14, 30, 3);
  },
  front(ctx, v) {
    const { cx, gy } = v;
    const r = rattle(v.time);
    dust(ctx, cx - 26, gy, v.time);
    // El motor, con sus pistones que suben y bajan
    box(ctx, cx + 16, gy - 24 + r, 19, 14, '#5b5b66');
    ctx.fillStyle = '#9da2b0';
    ctx.fillRect(cx + 17, gy - 23 + r, 17, 2);
    const piston = Math.floor(v.time * 16) % 2;
    box(ctx, cx + 19, gy - 28 + r + piston * 2, 5, 5, '#c9ccd6');
    box(ctx, cx + 26, gy - 26 + r - piston * 2, 5, 5, '#c9ccd6');
    // El faro
    ctx.fillStyle = '#ffe27a';
    ctx.fillRect(cx + 34, gy - 20 + r, 2, 4);
    // La caja del carruaje, con su puerta
    box(ctx, cx - 32, gy - 26 + r, 50, 17, '#8e2b2b');
    ctx.fillStyle = '#e6b84a';
    ctx.fillRect(cx - 31, gy - 25 + r, 48, 1);
    ctx.fillRect(cx - 31, gy - 12 + r, 48, 1);
    ctx.strokeStyle = '#e6b84a';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 12.5, gy - 22.5 + r, 13, 9);
    wheel(ctx, cx - 18, gy - 9, 9, v.distance, '#a86a32', '#e6b84a');
    wheel(ctx, cx + 26, gy - 6, 6, v.distance, '#a86a32', '#e6b84a');
  },
};

/** Dónde tiene la punta de la trompa el Elefante (px desde su centro y desde el suelo, ya subido a su bañera). */
const TRUNK = { dx: -31, y: 41 };

/** La bañera con ruedas del Elefante: espuma, su patito y el agua por la trompa. */
const ELEFANTE: BossRide = {
  lift: (v) => 14 - rattle(v.time),
  muzzle: TRUNK.dx,
  throwSprite: false,
  front(ctx, v) {
    const { cx, gy } = v;
    const r = rattle(v.time);
    drawTrunkWater(ctx, v);
    // La bañera: blanca, con el borde redondo
    const top = gy - 23 + r;
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.roundRect(cx - 30, top, 58, 16, [3, 3, 9, 9]);
    ctx.fill();
    ctx.fillStyle = '#f4f6fb';
    ctx.beginPath();
    ctx.roundRect(cx - 29, top + 1, 56, 14, [2, 2, 8, 8]);
    ctx.fill();
    ctx.fillStyle = '#c9d2e0';
    ctx.fillRect(cx - 25, top + 11, 48, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 29, top + 1, 56, 2);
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
    wheel(ctx, cx - 20, gy - 5, 5, v.distance, '#c9ccd6', '#e6b84a');
    wheel(ctx, cx + 18, gy - 5, 5, v.distance, '#c9ccd6', '#e6b84a');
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

/** La patineta con cohetes de la Tortuga. */
const TORTUGA: BossRide = {
  lift: (v) => 10 - rattle(v.time),
  muzzle: -36,
  throwSprite: false,
  back(ctx, v) {
    const { cx, gy } = v;
    const r = rattle(v.time);
    // Un cohete grande atado detrás, por encima de la tabla
    const y = gy - 24 + r;
    flame(ctx, cx - 30, y + 3, v.action === 'toss' ? 18 : 11, v.time, 5);
    box(ctx, cx - 31, y, 26, 7, '#e0483c');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 22, y + 1, 2, 5);
    ctx.fillStyle = '#ff8a7a';
    ctx.fillRect(cx - 30, y + 1, 24, 1);
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.moveTo(cx - 6, y);
    ctx.lineTo(cx - 1, y + 3.5);
    ctx.lineTo(cx - 6, y + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9ccd6';
    ctx.beginPath();
    ctx.moveTo(cx - 6, y + 1);
    ctx.lineTo(cx - 2.5, y + 3.5);
    ctx.lineTo(cx - 6, y + 6);
    ctx.closePath();
    ctx.fill();
  },
  front(ctx, v) {
    const { cx, gy } = v;
    const r = rattle(v.time);
    // La tabla, con las puntas levantadas
    const y = gy - 12 + r;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx - 30, y, 60, 4);
    ctx.fillRect(cx - 34, y - 3, 5, 4);
    ctx.fillRect(cx + 29, y - 3, 5, 4);
    ctx.fillStyle = '#c0623a';
    ctx.fillRect(cx - 29, y + 1, 58, 2);
    ctx.fillRect(cx - 33, y - 2, 4, 2);
    ctx.fillRect(cx + 29, y - 2, 4, 2);
    ctx.fillStyle = '#3a2a2a';
    ctx.fillRect(cx - 29, y, 58, 1);
    // El cohete de abajo, entre las ruedas
    const ry = gy - 8 + r;
    flame(ctx, cx - 16, ry + 2, v.action === 'toss' ? 14 : 8, v.time + 0.3, 3);
    box(ctx, cx - 17, ry, 24, 5, '#ffd84a');
    ctx.fillStyle = '#e0483c';
    ctx.fillRect(cx - 10, ry + 1, 2, 3);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx + 7, ry + 1, 2, 3);
    // Las ruedas de la patineta
    wheel(ctx, cx - 21, gy - 3, 3, v.distance, '#f4f1e6');
    wheel(ctx, cx + 21, gy - 3, 3, v.distance, '#f4f1e6');
    // Al tirar: una bocanada por detrás, de donde sale el caparazón
    if (v.action === 'toss') {
      const t = Math.min(1, v.timer / 0.25);
      puff(ctx, cx - 38 - t * 6, gy - 8 - t * 4, 4 + t * 3, `rgba(230, 230, 230, ${(0.8 * (1 - t)).toFixed(2)})`);
    }
  },
};

/** La alfombra voladora del Rey: ondea y deja chispas. */
const REY: BossRide = {
  lift: (v) => 24 + Math.round(Math.sin(v.time * 3) * 3),
  muzzle: -26,
  throwSprite: true,
  front(ctx, v, lift) {
    const { cx, gy } = v;
    const base = gy - lift + 1;
    for (let x = -38; x < 38; x += 2) {
      const wave = Math.round(Math.sin(v.time * 8 + x * 0.22) * 2);
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(cx + x, base + wave - 1, 2, 8);
      ctx.fillStyle = '#b8323c';
      ctx.fillRect(cx + x, base + wave, 2, 6);
      // Una greca dorada por el medio y el borde de arriba más claro
      ctx.fillStyle = '#e6b84a';
      ctx.fillRect(cx + x, base + wave + ((x / 2) % 2 === 0 ? 2 : 3), 2, 1);
      ctx.fillStyle = '#e65a5a';
      ctx.fillRect(cx + x, base + wave, 2, 1);
    }
    // Los flecos dorados de las puntas
    ctx.fillStyle = '#e6b84a';
    for (const x of [-41, 38]) {
      const wave = Math.round(Math.sin(v.time * 8 + x * 0.22) * 2);
      for (let i = 0; i < 4; i++) ctx.fillRect(cx + x, base + wave + i * 2 - 1, 3, 1);
    }
    // Chispas que caen
    for (let i = 0; i < 5; i++) {
      const t = (v.time * 1.2 + i / 5) % 1;
      ctx.fillStyle = `rgba(255, 226, 122, ${(1 - t).toFixed(2)})`;
      ctx.fillRect(Math.round(cx - 28 + i * 14 - t * 10), Math.round(base + 8 + t * (lift - 8)), 1, 1);
    }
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
