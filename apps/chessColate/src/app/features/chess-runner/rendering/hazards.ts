import { SHOT_STYLES } from '../config/runner.config';
import { RunnerShot, ShotStyleId } from '../models/runner.model';
import { pulseHeight } from '../utils/runner-engine.util';
import { FEET_Y } from './scenery';

/**
 * Lo que tiran los jefes y lo que rueda o cae en el mundo, dibujado con código (pixel art a mano, sin archivos): troncos, rocas, barriles,
 * piñas, cocos, estalactitas, la onda del pisotón y lo propio de cada jefe (el tronco, la cáscara, los chorros, los caparazones…). Lo que cuelga se avisa con su sombra en el suelo, que se hace más oscura y más
 * pequeña a medida que cae: así se ve **dónde** va a caer antes de que caiga.
 */

/** Un proyectil de un jefe ya cargado (su tira de `bosses.json`). */
export interface BossProjectile {
  image: CanvasImageSource;
  frameW: number;
  frameH: number;
  frames: number;
  fps: number;
}

/** Los que se lanzan al cielo y caen: mientras van por arriba no se ven, solo su sombra (y un aviso parpadeante en lo alto). */
const SKY_STYLES: readonly ShotStyleId[] = ['acornRain', 'doughDrop', 'shadowDrop', 'trunkDrop'];

const OUTLINE = '#2a1d14';

/** La sombra de aviso de lo que va a caer: en el suelo bajo ello; más oscura cuanto más cerca está. */
function drawDropShadow(ctx: CanvasRenderingContext2D, cx: number, height: number, w: number, time: number): void {
  const near = 1 - Math.min(1, height / 120);
  const pulse = 0.5 + 0.5 * Math.sin(time * 14);
  ctx.fillStyle = `rgba(0, 0, 0, ${(0.18 + 0.32 * near + 0.08 * pulse).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(cx, FEET_Y - 1, w * (0.9 - 0.35 * near) + 2, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Una marca roja en el suelo mientras aún cuelga: «aquí cae algo»
  if (height > 60) {
    ctx.fillStyle = `rgba(255, 90, 70, ${(0.35 + 0.35 * pulse).toFixed(2)})`;
    ctx.fillRect(Math.round(cx) - 1, FEET_Y - 6, 2, 3);
  }
}

/** Una cosa que gira: cuatro posiciones, para que ruede. */
const spin4 = (time: number, speed = 10): number => Math.floor(time * speed) % 4;

function drawLog(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number): void {
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = '#a87240';
  ctx.fillRect(x + 1, y + 2, w - 2, 2);
  // La corteza gira: rayas que se mueven
  ctx.fillStyle = '#5e3b1c';
  const offset = spin4(time, 14) * 4;
  for (let i = -4; i < w; i += 8) {
    const sx = x + 1 + ((i + offset) % (w - 2) + (w - 2)) % (w - 2);
    ctx.fillRect(sx, y + 2, 1, h - 4);
  }
  // El anillo del corte, a la izquierda
  ctx.fillStyle = '#e0b878';
  ctx.fillRect(x + 1, y + 3, 3, h - 6);
  ctx.fillStyle = '#b8864e';
  ctx.fillRect(x + 2, y + Math.floor(h / 2) - 1, 1, 2);
}

function drawBoulder(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number): void {
  const r = s / 2;
  const cx = x + r;
  const cy = y + r;
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8b8378';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9a196';
  ctx.beginPath();
  ctx.arc(cx - 2, cy - 2, r - 5, 0, Math.PI * 2);
  ctx.fill();
  // Manchas que giran con la roca
  const a = -time * 9;
  ctx.fillStyle = '#5f584f';
  for (let i = 0; i < 3; i++) {
    const t = a + (i * Math.PI * 2) / 3;
    ctx.fillRect(Math.round(cx + Math.cos(t) * (r - 4)) - 1, Math.round(cy + Math.sin(t) * (r - 4)) - 1, 2, 2);
  }
}

function drawBarrel(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number): void {
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x + 1, y, s - 2, s);
  ctx.fillRect(x, y + 2, s, s - 4);
  ctx.fillStyle = '#9b6232';
  ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
  ctx.fillStyle = '#b97a42';
  ctx.fillRect(x + 3, y + 1, 3, s - 2);
  // Aros de hierro que giran
  ctx.fillStyle = '#3c3c46';
  const band = spin4(time, 12);
  ctx.fillRect(x + 1, y + 3 + (band % 2), s - 2, 2);
  ctx.fillRect(x + 1, y + s - 5 - (band % 2), s - 2, 2);
}

function drawPinecone(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 2, w, h - 4);
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = '#a8703a';
  for (let row = 0; row < h - 3; row += 3) {
    ctx.fillRect(x + 2 + ((row / 3) % 2), y + 2 + row, w - 5, 1);
  }
  ctx.fillStyle = '#4d7a2a';
  ctx.fillRect(x + Math.floor(w / 2) - 1, y - 2, 2, 2);
}

function drawCoconut(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  const r = s / 2;
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(x + r, y + r, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4224';
  ctx.beginPath();
  ctx.arc(x + r, y + r, r - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8c5a32';
  ctx.fillRect(x + 3, y + 3, 3, 2);
  ctx.fillStyle = '#2a170a';
  ctx.fillRect(x + r - 3, y + r - 1, 2, 2);
  ctx.fillRect(x + r + 1, y + r - 1, 2, 2);
  ctx.fillRect(x + r - 1, y + r + 2, 2, 2);
}

/** Una estalactita (o un carámbano): un pico que apunta abajo; cuelga del techo, cae y se clava. */
function drawSpike(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ice: boolean): void {
  const cx = x + w / 2;
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.moveTo(x - 1, y);
  ctx.lineTo(x + w + 1, y);
  ctx.lineTo(cx, y + h + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ice ? '#bfe9ff' : '#8d8578';
  ctx.beginPath();
  ctx.moveTo(x, y + 1);
  ctx.lineTo(x + w, y + 1);
  ctx.lineTo(cx, y + h - 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ice ? '#ffffff' : '#b3ab9e';
  ctx.fillRect(Math.round(cx - 2), y + 2, 1, Math.round(h / 2));
}

/** La onda del pisotón del Elefante: un arco de polvo y tierra que corre por el suelo. */
function drawWave(ctx: CanvasRenderingContext2D, x: number, w: number, h: number, time: number): void {
  const wobble = Math.sin(time * 30) * 1.2;
  ctx.fillStyle = 'rgba(120, 84, 44, 0.85)';
  ctx.beginPath();
  ctx.moveTo(x, FEET_Y);
  ctx.quadraticCurveTo(x + w * 0.35, FEET_Y - h * 2 - wobble, x + w, FEET_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 178, 120, 0.9)';
  ctx.beginPath();
  ctx.moveTo(x + 3, FEET_Y);
  ctx.quadraticCurveTo(x + w * 0.35, FEET_Y - h * 1.4 + wobble, x + w - 4, FEET_Y);
  ctx.closePath();
  ctx.fill();
  // Piedritas que salta la onda
  ctx.fillStyle = OUTLINE;
  for (let i = 0; i < 3; i++) {
    const t = (time * 3 + i / 3) % 1;
    ctx.fillRect(Math.round(x + w * (0.2 + 0.3 * i)), Math.round(FEET_Y - h - 6 * Math.sin(t * Math.PI)), 2, 2);
  }
}

/** Los colores de una herradura: de hierro (rueda), dorada (sube en L) o roja (baja en L). */
const HORSESHOE_METAL = { iron: ['#b8bcc8', '#e8ebf2'], gold: ['#ffd24a', '#fff2a8'], red: ['#e0533a', '#ffb19a'] } as const;

/** Una herradura (la del caballo herradurero): una U de hierro, dorada si sube en L o roja si baja en L; gira al rodar. */
function drawHorseshoe(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, metalOf: keyof typeof HORSESHOE_METAL): void {
  const [metal, light] = HORSESHOE_METAL[metalOf];
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(-spin4(time, 8) * (Math.PI / 2));
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(-6, -6, 12, 4);
  ctx.fillRect(-6, -6, 4, 12);
  ctx.fillRect(2, -6, 4, 12);
  ctx.fillStyle = metal;
  ctx.fillRect(-5, -5, 10, 2);
  ctx.fillRect(-5, -5, 2, 10);
  ctx.fillRect(3, -5, 2, 10);
  ctx.fillStyle = light;
  ctx.fillRect(-4, -5, 3, 1);
  ctx.restore();
}

/** Una bala de cañón de la torre cañonera: hierro con brillo; la alta deja humo detrás. */
function drawCannonball(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, smoke: boolean): void {
  if (smoke) {
    ctx.fillStyle = 'rgba(220, 220, 220, 0.5)';
    ctx.fillRect(x + s + 1, y + 3, 6, 3);
    ctx.fillRect(x + s + 8, y + 2, 4, 3);
  }
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a3a44';
  ctx.beginPath();
  ctx.arc(x + s / 2, y + s / 2, s / 2 - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a8a9a';
  ctx.fillRect(x + 2, y + 2, 2, 2);
}

/** La reja del Cañón: barrotes de hierro con puntas abajo; mientras cuelga, de su cadena. */
function drawGate(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, hanging: boolean, time: number): void {
  if (hanging) {
    // La cadena hasta arriba, que tintinea
    ctx.fillStyle = '#5d5866';
    const sway = Math.floor(time * 10) % 2;
    for (let cy = 0; cy < y; cy += 4) {
      ctx.fillRect(x + Math.floor(w / 2) - 1 + ((cy / 4) % 2 === 0 ? sway : 0), cy, 2, 3);
    }
  }
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x - 1, y - 1, w + 2, h - 2);
  ctx.fillStyle = '#4a4652';
  ctx.fillRect(x, y, w, 2);
  ctx.fillRect(x, y + Math.round(h / 2) - 2, w, 2);
  // Barrotes
  ctx.fillStyle = '#8f8aa0';
  for (let bx = x; bx < x + w; bx += 4) {
    ctx.fillRect(bx, y + 2, 2, h - 5);
    // La punta
    ctx.fillRect(bx, y + h - 3, 2, 1);
    ctx.fillStyle = '#cfcadc';
    ctx.fillRect(bx, y + h - 2, 1, 2);
    ctx.fillStyle = '#8f8aa0';
  }
}


/** El tronco de la Ardilla, clavado de pie: alto (un salto en su punto o el doble). Anillos arriba y corteza con vetas. */
function drawTrunk(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x - 1, y, w + 2, h);
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(x, y + 1, w, h - 1);
  ctx.fillStyle = '#5a3416';
  for (let row = 6; row < h - 2; row += 9) {
    ctx.fillRect(x + 2 + (row % 2), y + row, 2, 5);
    ctx.fillRect(x + w - 4, y + row + 4, 2, 4);
  }
  // La cara de arriba, con sus anillos
  ctx.fillStyle = '#e0b072';
  ctx.fillRect(x, y + 1, w, 3);
  ctx.fillStyle = '#a8703a';
  ctx.fillRect(x + 3, y + 2, w - 6, 1);
  // Una hoja que aún le cuelga
  ctx.fillStyle = '#4d7a2a';
  ctx.fillRect(x + w, y + 10, 3, 2);
}

/** La cáscara del Mono: plana en el suelo, con sus tres tiras abiertas (no es el plátano entero que viene y vuelve). */
function drawPeel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const cx = Math.round(x + w / 2);
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x, y + h - 3, w, 3);
  ctx.fillRect(cx - 3, y, 6, h);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(x + 1, y + h - 2, 4, 1);
  ctx.fillRect(x + w - 5, y + h - 2, 4, 1);
  ctx.fillRect(cx - 2, y + 1, 4, h - 2);
  ctx.fillStyle = '#c99a1e';
  ctx.fillRect(cx - 1, y, 2, 1);
}

/** Un chorro de agua de la trompa del Elefante: un chorro largo con espuma delante y gotas que saltan. */
function drawWaterJet(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number): void {
  const wobble = Math.round(Math.sin(time * 28));
  // El chorro, en trozos que ondulan y se hacen más finos y transparentes hacia la cola (sale de la trompa, a la derecha)
  const step = 4;
  for (let at = 0; at < w; at += step) {
    const tail = at / w;
    const thick = Math.max(2, Math.round((h - 1) * (1 - 0.55 * tail)));
    const dy = Math.round(Math.sin(time * 18 - at * 0.35) * 1.2 * tail) + wobble;
    const top = y + Math.round((h - thick) / 2) + dy;
    ctx.fillStyle = `rgba(30, 90, 170, ${(0.9 - 0.4 * tail).toFixed(2)})`;
    ctx.fillRect(x + at, top, step, thick);
    ctx.fillStyle = `rgba(90, 170, 240, ${(0.95 - 0.4 * tail).toFixed(2)})`;
    ctx.fillRect(x + at, top + 1, step, Math.max(1, thick - 2));
  }
  ctx.fillStyle = 'rgba(220, 245, 255, 0.9)';
  for (let i = 0; i < w - 6; i += 7) {
    ctx.fillRect(x + 3 + ((i + Math.floor(time * 40)) % (w - 6)), y + 3 + wobble, 3, 1);
  }
  // La cabeza del chorro, con espuma: redonda en el fino; en el torrente, una cresta de borbotones a lo alto del frente
  ctx.fillStyle = 'rgba(220, 245, 255, 0.95)';
  if (h <= 12) {
    ctx.beginPath();
    ctx.arc(x + 2, y + h / 2 + wobble, h / 2 + 1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(x, y + 2 + wobble, 4, h - 4);
    for (let at = 3; at < h - 2; at += 6) {
      const r = 2.5 + ((at + Math.floor(time * 20)) % 3) * 0.6;
      ctx.beginPath();
      ctx.arc(x + 1, y + at + wobble, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Gotas que salpican por detrás
  ctx.fillStyle = 'rgba(120, 190, 250, 0.9)';
  for (let i = 0; i < 3; i++) {
    const t = (time * 2.5 + i / 3) % 1;
    ctx.fillRect(Math.round(x + w * (0.3 + 0.25 * i)), Math.round(y - 6 * Math.sin(t * Math.PI)), 2, 2);
  }
}

/**
 * El géiser de la bañera de Splash: un charco que burbujea y, a su compás, brota en una columna de agua con espuma arriba. Justo antes de
 * brotar el charco hierve (`soon`): así se ve venir.
 */
function drawGeyser(ctx: CanvasRenderingContext2D, x: number, w: number, height: number, soon: boolean, ending: boolean, time: number): void {
  const cx = x + w / 2;
  // El charco
  ctx.fillStyle = 'rgba(30, 90, 170, 0.85)';
  ctx.beginPath();
  ctx.ellipse(cx, FEET_Y - 1, w * 0.85, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(90, 170, 240, 0.9)';
  ctx.beginPath();
  ctx.ellipse(cx, FEET_Y - 1.5, w * 0.6, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (height <= 0) {
    // Burbujas: pocas en calma, muchas y más altas justo antes de brotar
    const count = soon ? 5 : 2;
    ctx.fillStyle = 'rgba(220, 245, 255, 0.95)';
    for (let i = 0; i < count; i++) {
      const t = (time * (soon ? 4 : 1.6) + i / count) % 1;
      const bx = Math.round(x + 1 + ((i * 5 + 3) % Math.max(2, w - 2)));
      ctx.fillRect(bx, Math.round(FEET_Y - 2 - t * (soon ? 9 : 4)), soon ? 2 : 1, soon ? 2 : 1);
    }
    return;
  }
  // La columna: borde oscuro, centro claro y vetas que suben. Si se va a desplomar, parpadea (se ve que se acaba)
  if (ending && Math.floor(time * 12) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  const top = Math.round(FEET_Y - height);
  ctx.fillStyle = 'rgba(30, 90, 170, 0.9)';
  ctx.fillRect(x, top, w, height);
  ctx.fillStyle = 'rgba(90, 170, 240, 0.95)';
  ctx.fillRect(x + 2, top, w - 4, height);
  ctx.fillStyle = 'rgba(220, 245, 255, 0.85)';
  for (let at = 0; at < height; at += 9) {
    const y = top + ((at + Math.floor(time * 60)) % Math.max(1, height));
    ctx.fillRect(x + 3 + (at % 2) * 4, y, 2, 4);
  }
  // La espuma de arriba, más ancha, y gotas que saltan
  ctx.fillStyle = 'rgba(235, 250, 255, 0.95)';
  ctx.beginPath();
  ctx.ellipse(cx, top + 1, w * 0.75, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(120, 190, 250, 0.9)';
  for (let i = 0; i < 4; i++) {
    const t = (time * 3 + i / 4) % 1;
    const side = i % 2 === 0 ? -1 : 1;
    ctx.fillRect(Math.round(cx + side * (3 + t * 8)), Math.round(top - 2 - 7 * Math.sin(t * Math.PI)), 2, 2);
  }
  ctx.globalAlpha = 1;
}

/** El resorte de hojalata de Boing: base, muelle y un plato naranja con hojitas; pisado, se queda encogido. Una flecha verde dice «písalo». */
function drawSpringPad(ctx: CanvasRenderingContext2D, x: number, w: number, used: boolean, time: number): void {
  const base = FEET_Y;
  const coil = used ? 2 : 6;
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x, base - 2, w, 2);
  ctx.fillStyle = '#94a2b2';
  ctx.fillRect(x + 1, base - 2, w - 2, 1);
  // El muelle, en zigzag
  for (let i = 0; i < coil; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#c9d3de' : '#6c7a8a';
    ctx.fillRect(x + 3 + (i % 2) * 2, base - 3 - i, w - 8, 1);
  }
  // El plato: una zanahoria aplastada con sus hojas
  const plate = base - 4 - coil;
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x, plate - 1, w, 3);
  ctx.fillStyle = '#ff8a2a';
  ctx.fillRect(x + 1, plate - 1, w - 2, 2);
  ctx.fillStyle = '#5cc84a';
  ctx.fillRect(x + w - 4, plate - 3, 2, 2);
  ctx.fillRect(x + w - 2, plate - 4, 2, 3);
  if (!used && Math.floor(time * 4) % 2 === 0) {
    ctx.fillStyle = '#7dffa0';
    const cx = x + Math.floor(w / 2);
    ctx.fillRect(cx - 2, plate - 9, 5, 1);
    ctx.fillRect(cx - 1, plate - 8, 3, 1);
    ctx.fillRect(cx, plate - 7, 1, 1);
  }
}

/** Una zanahoria tumbada (la punta hacia el personaje), con sus hojas. */
function drawCarrot(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const mid = y + Math.floor(h / 2);
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x + 2, mid - 2, w - 5, 5);
  ctx.fillRect(x, mid - 1, 3, 3);
  ctx.fillStyle = '#ff8a2a';
  ctx.fillRect(x + 3, mid - 1, w - 7, 3);
  ctx.fillRect(x + 1, mid, 2, 1);
  ctx.fillStyle = '#c9561a';
  ctx.fillRect(x + 5, mid + 1, 2, 1);
  ctx.fillRect(x + 9, mid - 1, 1, 1);
  ctx.fillStyle = '#5cc84a';
  ctx.fillRect(x + w - 4, mid - 3, 2, 2);
  ctx.fillRect(x + w - 3, mid - 1, 3, 1);
  ctx.fillRect(x + w - 4, mid + 1, 2, 2);
}

/** El montón de zanahorias de Boing: una torre de zanahorias tumbadas, más alta que un salto. */
function drawCarrotStack(ctx: CanvasRenderingContext2D, x: number, top: number, w: number, h: number): void {
  for (let y = top + h - 7; y >= top; y -= 6) {
    const nudge = Math.round((y * 7) % 3) - 1;
    drawCarrot(ctx, x + nudge, y, w, 7);
  }
}

/** Un plátano (el bumerán y el alto del Mono, cuando no hay tira del jefe): media luna amarilla. */
function drawBanana(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.rotate(spin4(time, 10) * (Math.PI / 2));
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(-6, -2, 12, 4);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(-5, -1, 10, 2);
  ctx.fillRect(-6, -3, 2, 2);
  ctx.fillStyle = '#6b4a1a';
  ctx.fillRect(5, -2, 2, 2);
  ctx.restore();
}

/** Un caparazón de la Tortuga: verde, con sus placas; el de pinchos lleva tres pinchos grises encima (ese no se pisa). */
function drawTurtleShell(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, spiky: boolean): void {
  const dome = spiky ? h - 4 : h;
  const base = y + h;
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, base, w / 2 + 1, dome + 1, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#3f8f3a';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, base, w / 2, dome, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#7cc46a';
  ctx.fillRect(Math.round(x + w / 2 - 2), base - dome + 2, 4, 3);
  ctx.fillRect(Math.round(x + 3), base - Math.round(dome / 2), 3, 2);
  ctx.fillRect(Math.round(x + w - 6), base - Math.round(dome / 2), 3, 2);
  // El borde de abajo
  ctx.fillStyle = '#c9b56a';
  ctx.fillRect(x, base - 2, w, 2);
  if (spiky) {
    // Tres pinchos grandes, con la punta roja: se ven de lejos
    for (const at of [0.2, 0.5, 0.8]) {
      const sx = Math.round(x + w * at);
      const foot = Math.round(base - dome * (at === 0.5 ? 1 : 0.75));
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.moveTo(sx - 3, foot + 1);
      ctx.lineTo(sx + 3, foot + 1);
      ctx.lineTo(sx, foot - 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e6e9ef';
      ctx.beginPath();
      ctx.moveTo(sx - 2, foot);
      ctx.lineTo(sx + 2, foot);
      ctx.lineTo(sx, foot - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff5a46';
      ctx.fillRect(sx, foot - 5, 1, 2);
    }
  }
}

/** Una flechita que parpadea encima de algo: hacia arriba (`up`) o hacia abajo. */
function drawArrow(ctx: CanvasRenderingContext2D, cx: number, y: number, up: boolean, color: string, time: number): void {
  if (Math.floor(time * 5) % 2 !== 0) return;
  ctx.fillStyle = color;
  const rows = up ? [1, 3, 5] : [5, 3, 1];
  rows.forEach((width, i) => ctx.fillRect(Math.round(cx - (width - 1) / 2), y + i, width, 1));
  ctx.fillRect(Math.round(cx), up ? y + 3 : y - 2, 1, 2);
}

/** Lo que tira un jefe con su propia tira (bellota, zanahoria…), girando, ajustado a la caja de su estilo. */
function drawProjectile(ctx: CanvasRenderingContext2D, sprite: BossProjectile, x: number, y: number, w: number, h: number, time: number): void {
  const frame = Math.floor(time * sprite.fps) % sprite.frames;
  const scale = Math.max(w / sprite.frameW, h / sprite.frameH) * 1.25;
  const dw = Math.round(sprite.frameW * scale);
  const dh = Math.round(sprite.frameH * scale);
  ctx.drawImage(sprite.image, frame * sprite.frameW, 0, sprite.frameW, sprite.frameH, Math.round(x + w / 2 - dw / 2), Math.round(y + h / 2 - dh / 2), dw, dh);
}

/**
 * Dibuja algo con estilo (`SHOT_STYLES`): lo de un jefe con su tira si la hay; lo del mundo, a mano. Lo que cuelga, con su sombra de
 * aviso; lo que se lanzó al cielo, solo con la sombra y un aviso en lo alto hasta que asoma cayendo.
 */
export function drawStyledShot(ctx: CanvasRenderingContext2D, shot: RunnerShot, time: number, projectile: BossProjectile | null, speed = 0): void {
  const styleId = shot.style;
  if (!styleId) return;
  const style = SHOT_STYLES[styleId];
  const { w, h } = style;
  const x = Math.round(shot.x);
  const top = Math.round(FEET_Y - shot.y - h);
  const sky = SKY_STYLES.includes(styleId);

  // Lo que se queda en el suelo a su compás (el géiser) o se pisa (el resorte) y el montón de zanahorias: sin sombra ni tira del jefe
  if (style.pulse) {
    const height = pulseHeight(style, shot, speed);
    const later = pulseHeight(style, { x: shot.x - Math.max(1, speed) * 0.3 }, speed);
    drawGeyser(ctx, x, w, height, height <= 0 && later > 0, height > 0 && later <= 0, time);
    return;
  }
  if (style.spring) {
    drawSpringPad(ctx, x, w, !!shot.popped, time);
    return;
  }
  if (styleId === 'carrotStack') {
    drawCarrotStack(ctx, x, top, w, h);
    return;
  }

  if (style.hang && !shot.resting && shot.y > 0) {
    drawDropShadow(ctx, x + w / 2, shot.y, styleId === 'trunkDrop' ? w * 2 : w, time);
    if (sky && shot.hang) {
      // Va por el cielo: un aviso que parpadea en lo alto, encima de su sombra
      if (Math.floor(time * 6) % 2 === 0) {
        ctx.fillStyle = '#ff5a46';
        ctx.fillRect(x + Math.floor(w / 2) - 1, 4, 3, 7);
        ctx.fillRect(x + Math.floor(w / 2) - 1, 13, 3, 3);
      }
      return;
    }
  } else if (!style.float || styleId === 'bananaHigh' || styleId === 'shoeDrop' || styleId === 'waterHigh') {
    // Su sombra en el suelo (dice dónde está si va por el aire)
    const air = Math.min(1, shot.y / 60);
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.32 - air * 0.18).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, FEET_Y - 1, w * (0.55 - air * 0.2), 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (styleId === 'stompWave') {
    drawWave(ctx, x, w, h, time);
    return;
  }
  if (styleId === 'shoeL') {
    // La herradura dorada: brilla, para que se distinga de la que solo rueda (esta salta en L: no hay que saltar)
    const pulse = 0.5 + 0.5 * Math.sin(time * 12);
    ctx.fillStyle = `rgba(255, 214, 74, ${(0.35 + 0.3 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x + w / 2, top + h / 2, w * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }
  if (styleId === 'bananaHigh') {
    // El plátano alto deja una estela: va recto, por encima de la cabeza
    ctx.fillStyle = 'rgba(255, 236, 140, 0.45)';
    ctx.fillRect(x + w, top + Math.floor(h / 2) - 1, 14, 2);
  }
  if (styleId === 'shell' || styleId === 'shellFast') {
    // Se puede pisar: una flechita encima que lo dice
    if (Math.floor(time * 4) % 2 === 0) {
      ctx.fillStyle = '#7dffa0';
      ctx.fillRect(x + Math.floor(w / 2) - 2, top - 7, 5, 1);
      ctx.fillRect(x + Math.floor(w / 2) - 1, top - 6, 3, 1);
      ctx.fillRect(x + Math.floor(w / 2), top - 5, 1, 1);
    }
  }

  // Lo propio de cada jefe que no es su tira de siempre: se dibuja a mano, para que cada cosa se lea distinta de lejos
  switch (styleId) {
    case 'trunkDrop':
      drawTrunk(ctx, x, top, w, h);
      return;
    case 'peel':
      drawPeel(ctx, x, top, w, h);
      return;
    case 'coconutRoll': {
      // El coco del Mono rueda deprisa: gira (sus tres ojitos dan la vuelta) y levanta polvo
      drawCoconut(ctx, x, top, w);
      const turn = spin4(time, 16);
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x + 3 + (turn % 2) * 5, top + 3 + (turn > 1 ? 4 : 0), 2, 2);
      ctx.fillStyle = 'rgba(214, 190, 150, 0.6)';
      ctx.fillRect(x + w, FEET_Y - 3, 3, 2);
      ctx.fillRect(x + w + 4, FEET_Y - 5, 2, 2);
      return;
    }
    case 'waterLow':
    case 'waterHigh':
      drawWaterJet(ctx, x, top, w, h, time);
      return;
    case 'shell':
    case 'shellFast':
    case 'shellSpiky':
      drawTurtleShell(ctx, x, top, w, h, styleId === 'shellSpiky');
      return;
    case 'shoeDrop':
      drawHorseshoe(ctx, x, top, w, h, time, 'red');
      if (!shot.popped) drawArrow(ctx, x + w / 2, top - 8, false, '#ff7a5c', time);
      return;
    case 'shoeL':
      if (!shot.popped) drawArrow(ctx, x + w / 2, top - 8, true, '#ffd24a', time);
      break;
    case 'boomerang': {
      // El bumerán deja una estela curva: de ida, detrás; volviendo hacia el jefe, delante
      const back = shot.turn !== undefined && shot.turn > 0;
      ctx.fillStyle = 'rgba(255, 236, 140, 0.5)';
      for (let i = 1; i <= 3; i++) {
        ctx.fillRect(back ? x - 4 * i : x + w + 4 * (i - 1), top + Math.floor(h / 2) - 1 + (i % 2), 3, 2);
      }
      break;
    }
  }

  if (projectile && shot.boss) {
    drawProjectile(ctx, projectile, x, top, w, h, time);
    return;
  }
  switch (styleId) {
    case 'carrotHop':
    case 'carrotHopHigh':
      drawCarrot(ctx, x, top, w, h);
      return;
    case 'boomerang':
    case 'bananaHigh':
      drawBanana(ctx, x, top, w, h, time);
      return;
    case 'log':
      drawLog(ctx, x, top, w, h, time);
      return;
    case 'boulder':
      drawBoulder(ctx, x, top, w, time);
      return;
    case 'barrel':
      drawBarrel(ctx, x, top, w, time);
      return;
    case 'pinecone':
    case 'acornRain':
      drawPinecone(ctx, x, top, w, h);
      return;
    case 'coconut':
    case 'doughDrop':
      drawCoconut(ctx, x, top, w);
      return;
    case 'stalactite':
    case 'icicle':
    case 'shadowDrop':
      drawSpike(ctx, x, top, w, h, styleId === 'icicle');
      return;
    case 'shoeRoll':
    case 'shoeL':
      drawHorseshoe(ctx, x, top, w, h, time, styleId === 'shoeL' ? 'gold' : 'iron');
      return;
    case 'cannonLow':
    case 'cannonHigh':
      drawCannonball(ctx, x, top, w, styleId === 'cannonHigh');
      return;
    case 'gate':
      drawGate(ctx, x, top, w, h, !!shot.hang, time);
      return;
    default:
      // Sin tira: un bloque con su color (zanahoria naranja, cáscara amarilla, peón de sombra…)
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x, top, w, h);
      ctx.fillStyle = FALLBACK_COLOR[styleId] ?? '#9a948a';
      ctx.fillRect(x + 1, top + 1, w - 2, h - 2);
  }
}

const FALLBACK_COLOR: Partial<Record<ShotStyleId, string>> = {
  carrotHop: '#ff8a2a',
  carrotHopHigh: '#ff8a2a',
  peel: '#ffe066',
  bananaHigh: '#ffe066',
  boomerang: '#ffe066',
  shoeRoll: '#b8bcc8',
  shoeL: '#ffd24a',
  shadowPawn: '#3a2c52',
};
