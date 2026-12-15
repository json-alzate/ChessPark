import { COOKIE_SIZE, OBSTACLE_SHAPES, PIECE_BEHAVIOR, PIECE_DRAW_SIZE, SHOT_SCALE, SHOT_STYLES, SHOTS, SPRING } from '../../config/runner.config';
import { arrivalShift, CONTACT_X, MoveWarning, moveWarning } from '../../utils/runner-engine.util';
import { COOKIE_DRAW_H, COOKIE_DRAW_W, drawCookieArt, drawPixelArt, MILK_BOTTLE_ART, MILK_BOTTLE_PALETTE } from '../../rendering/pixel-art';
import { drawGround, drawScenery, FEET_Y, GROUND_Y, RUNNER_HEIGHT, Sprites } from '../../rendering/scenery';
import { RunnerPowerId, RunnerWorld } from '../../campaign/runner-curriculum';
import { drawDogGear } from '../../rendering/dog-gear';
import { drawDoor } from '../../rendering/door';
import { drawStyledShot } from '../../rendering/hazards';
import { BOSS_RIDES, RIDE_SHIFT, RideView } from '../../rendering/boss-rides';
import { drawBurrowRims, drawLilyPad, drawTallGrass, drawWorldShot } from '../../rendering/world-hazards';
import { drawPiece, drawRim, RIM_DARKNESS, rimSilhouette } from '../../rendering/stage';
import { RunnerCookie, RunnerObstacle, RunnerShot, RunnerSpring, RunnerState, RunnerThrower } from '../../models/runner.model';
import { RunnerPieceSet } from '../../services/runner-pieces.service';
import { RunnerLevelKit, RunnerSprite, RunnerZoneBackdrop } from '../../services/runner-sprites.service';
import { pieceKey } from '../../utils/runner-sequence.util';

export { FEET_Y, GROUND_Y, RUNNER_HEIGHT } from '../../rendering/scenery';

/** Lo que baja el cuadro de la pieza bajo el suelo: las piezas dejan un margen vacío abajo. */
const PIECE_FOOT_PADDING = 2;
/** El jefe que sale a tirar cosas, a esta escala de su tira (las celdas miden 76–88 px de alto y la escena, 176). */
const BOSS_THROWER_SCALE = 0.72;
/**
 * Morir (caer a un vacío o que lo tumbe el jefe): el mundo se para y el personaje hace su animación. En el vacío se queda un instante
 * en el aire con cara de susto (`HOLE_HANG` s, tiritando) y cae por el hueco hasta perderse; tumbado por el jefe, se queda aturdido
 * (`HIT_HOLD` s, con estrellas) y sale despedido hacia arriba para caer atravesando el suelo, fuera de la escena.
 */
const HOLE_HANG = 0.22;
/** Lo que tarda en llegar, con el impulso, al centro del hueco. */
const HOLE_GLIDE = 0.18;
const HIT_HOLD = 0.3;
const HIT_HOP = 210;
const DEATH_GRAVITY = 900;
/** Lo que tarda en apagarse al hundirse en la oscuridad del vacío (px bajo el suelo hasta desaparecer). */
const HOLE_FADE_PX = 56;
/** Lo que dura la sacudida tras un tropiezo, en segundos. */
const SHAKE_TIME = 0.25;
/** Cuántos píxeles de suelo recorre el perrito entre un fotograma de su carrera y el siguiente. */
const STRIDE_PX = 11;
/** En la hierba alta, lo que viene se ve a partir de esta distancia del perrito (px): ~0,6 s antes de llegar. */
const GRASS_REVEAL = 100;


/** Un efecto breve (polvo, chispa) que se dibuja mientras dura su animación. */
export type RunnerFxKind = 'dust' | 'spark';

/** Un texto que sube y se desvanece (¡Perfecto!). */
interface Popup {
  text: string;
  x: number;
  y: number;
  color: string;
  start: number;
}

/** Una galleta que sale volando (de una pieza arrollada o de un choque) y cae. */
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  start: number;
}

const POPUP_SECONDS = 0.9;
const PARTICLE_SECONDS = 0.9;
const PARTICLE_GRAVITY = 320;

interface ActiveFx {
  kind: RunnerFxKind;
  x: number;
  y: number;
  /** Segundo de la carrera en que nació. */
  start: number;
}

/**
 * Dibuja un instante del runner. No sabe de Angular ni del bucle: recibe el estado y pinta. Todo en
 * píxeles lógicos; quien lo crea fija la escala del lienzo. El perrito y el escenario son pixel art (sin
 * suavizado); las piezas son las del set que el usuario eligió para el tablero, que son vectoriales.
 */
export class RunnerRenderer {
  private fx: ActiveFx[] = [];
  private popups: Popup[] = [];
  private particles: Particle[] = [];
  /** El mundo en el que se corre: tiñe el escenario. */
  world: RunnerWorld = 'day';
  /** El fondo de la zona del mapa en la que se corre; sin él, el escenario de siempre. */
  backdrop: RunnerZoneBackdrop | null = null;
  /** Las piezas de nivel de la zona; sin ellas, unas formas sencillas. */
  kit: RunnerLevelKit | null = null;
  /** Las tiras del jefe del nivel (`boss-idle`, `boss-throw`, `boss-projectile`…), si es el nivel de un jefe. */
  bossKit: ReadonlyMap<string, RunnerSprite> | null = null;
  /** Las piezas de armadura de hojalata que aún lleva el jefe (4 entero … 1): con menos, sus tiras `boss-idle-aN`/`boss-throw-aN`. */
  bossArmor: number | null = null;
  /** La pieza del jefe del capítulo (`bn`, `bk`…), que asoma al fondo al acabar la carrera; sin jefe, `null`. */
  boss: string | null = null;
  /** Lo que lleva puesto el perrito: los poderes que ha ganado. */
  gear: readonly RunnerPowerId[] = [];
  /** La zona del mapa del nivel (2 a 7): viste los obstáculos del mundo a su manera (`rendering/world-hazards.ts`). */
  zone: number | null = null;

  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly sprites: Sprites,
    private readonly pieces: RunnerPieceSet['images'],
    private width: number
  ) {}

  resize(width: number): void {
    this.width = width;
  }

  /** En las zonas oscuras (`RIM_DARKNESS`) el perrito y las piezas negras se recortan con un filo claro. */
  private get rimmed(): boolean {
    return (this.backdrop?.darkness ?? 0) >= RIM_DARKNESS;
  }

  /** Suelta un efecto en (x, y): `y` es la altura sobre el suelo. */
  /** La última sombra que hubo (la cueva o la niebla), para fundirla al despejarse. */
  private lastShade: 'dark' | 'fog' | 'grass' = 'dark';

  /** La velocidad del suelo en este fotograma (el géiser lleva su compás contado en tiempo de llegada). */
  private groundSpeed = 0;

  /** El personaje murió: cómo, cuándo (`state.time`) y, si fue en un vacío, en cuál (el mundo ya no se mueve). */
  private death: { kind: 'hole' | 'hit'; at: number; hole: { x: number; width: number } | null } | null = null;

  /** El personaje murió: desde aquí se dibuja su caída (la escena deja de avanzar; solo corre el reloj). */
  die(kind: 'hole' | 'hit', time: number, hole: { x: number; width: number } | null = null): void {
    this.death = { kind, at: time, hole };
  }

  addFx(kind: RunnerFxKind, x: number, y: number, time: number): void {
    this.fx.push({ kind, x, y, start: time });
  }

  /** Un texto breve que sube desde (x, y) (`y` es la altura sobre el suelo). */
  addPopup(text: string, x: number, y: number, time: number, color = '#ffffff'): void {
    this.popups.push({ text, x, y, color, start: time });
  }

  /** Suelta `count` galletas que salen despedidas desde (x, y) y caen. */
  burst(count: number, x: number, y: number, time: number): void {
    for (let i = 0; i < count; i++) {
      const spread = count > 1 ? i / (count - 1) - 0.5 : 0;
      this.particles.push({ x, y, vx: spread * 120 + (i % 2 ? 8 : -8), vy: 85 + (i % 3) * 28, start: time });
    }
  }

  draw(state: RunnerState): void {
    const { ctx } = this;
    this.groundSpeed = state.speed;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.width, RUNNER_HEIGHT);

    // Un tropiezo sacude la escena un instante
    // …y el pisotón del Elefante también: mientras la onda sale de sus patas, la tierra tiembla
    const stomping = state.shots.some((shot) => shot.style === 'stompWave' && shot.x > this.width - 90);
    // Al morir el tropiezo queda congelado: la sacudida sale del reloj de la muerte (solo el golpe del jefe sacude)
    const sinceDeath = this.death ? state.time - this.death.at : 0;
    const shaking = this.death
      ? this.death.kind === 'hit' && sinceDeath < SHAKE_TIME
      : state.dog.stumble > state.mods.stumbleTime - SHAKE_TIME || stomping;
    if (shaking) {
      ctx.save();
      const strength = this.death ? 1 - sinceDeath / SHAKE_TIME : stomping ? 1 : (state.dog.stumble - (state.mods.stumbleTime - SHAKE_TIME)) / SHAKE_TIME;
      ctx.translate(Math.round(Math.sin(state.time * 90) * 2 * strength), Math.round(Math.cos(state.time * 70) * 1.5 * strength));
    }
    drawScenery(ctx, this.sprites, {
      width: this.width,
      distance: state.distance,
      time: state.time,
      world: this.world,
      backdrop: this.backdrop,
    });
    drawGround(ctx, this.sprites, this.width, state.distance);
    if (state.throwers.some((t) => t.stay && t.boss && !t.echo)) {
      this.drawArena();
    }
    this.drawHoles(state);
    this.drawSlopes(state);
    this.drawPlatforms(state);
    this.drawSprings(state);
    if (state.door && state.door.x < this.width) {
      // La puerta del final del tramo: la cerradura late mientras espera
      drawDoor(this.ctx, state.door.x, 0, 0.5 + 0.5 * Math.sin(state.time * 6));
    }
    this.drawBoss(state);
    for (const cookie of state.pickups) {
      if (cookie.kind === 'star') {
        this.drawPowerStar(cookie, state.time);
      } else {
        this.drawCookie(cookie, state.time);
      }
    }
    if (state.mods.ghosts) {
      this.drawGhosts(state);
    }
    for (const obstacle of state.obstacles) {
      this.drawObstacle(obstacle, state);
    }
    this.drawThrowers(state);
    this.drawFx(state);
    if (state.starTime > 0) {
      this.drawStarAura(state);
    }
    this.drawDog(state);
    this.drawParticles(state);
    this.drawShade(state);
    this.drawPopups(state);
    if (state.mods.tapCue) {
      this.drawTapCue(state);
    }
    if (state.shields > 0) {
      this.drawShield(state);
    }
    this.drawSpeedLines(state);
    if (shaking) {
      ctx.restore();
    }
  }

  /**
   * Los vacíos del suelo: un hueco oscuro con el canto marcado (se ve venir) o, si el perrito cayó, el suelo recompuesto con tres
   * tablas. Se pintan sobre el suelo y bajo todo lo demás.
   */
  private drawHoles(state: RunnerState): void {
    const { ctx } = this;
    for (const hole of state.holes) {
      if (hole.x > this.width || hole.x + hole.width < 0) {
        continue;
      }
      const x = Math.round(hole.x);
      const w = Math.round(hole.width);
      // El vacío que se pasó con el escudo queda tapado con tablas; en el que cayó el personaje sigue abierto
      if (hole.fell && !this.death) {
        ctx.fillStyle = '#8a5a2b';
        ctx.fillRect(x, GROUND_Y, w, 5);
        ctx.fillStyle = '#5c3a1a';
        for (let i = 1; i < 3; i++) {
          ctx.fillRect(x + Math.round((w * i) / 3), GROUND_Y, 1, 5);
        }
        ctx.fillRect(x, GROUND_Y + 5, w, 1);
        continue;
      }
      const tile = this.kit?.get('void');
      const edge = this.kit?.get('void-edge');
      if (tile && edge) {
        // El fondo sigue bajando bajo el tablero con su color más oscuro, para que no se vea dónde acaba el dibujo
        ctx.fillStyle = '#17131f';
        ctx.fillRect(x, GROUND_Y, w, RUNNER_HEIGHT - GROUND_Y);
        const frame = Math.floor(state.time * tile.fps) % tile.frames;
        for (let at = 0; at < w; at += tile.frameW) {
          const part = Math.min(tile.frameW, w - at);
          ctx.drawImage(tile.image, frame * tile.frameW, 0, part, tile.frameH, x + at, GROUND_Y, part, tile.frameH);
        }
        ctx.drawImage(edge.image, x, GROUND_Y);
        ctx.save();
        ctx.translate(x + w, GROUND_Y);
        ctx.scale(-1, 1);
        ctx.drawImage(edge.image, 0, 0);
        ctx.restore();
        if (this.zone === 2) {
          drawBurrowRims(ctx, x, w, GROUND_Y);
        }
        continue;
      }
      ctx.fillStyle = '#17131f';
      ctx.fillRect(x, GROUND_Y, w, RUNNER_HEIGHT - GROUND_Y);
      // El canto claro a cada lado, para verlo venir
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(x - 1, GROUND_Y, 1, 6);
      ctx.fillRect(x + w, GROUND_Y, 1, 6);
      ctx.fillStyle = '#2c2438';
      ctx.fillRect(x + 2, GROUND_Y + 10, w - 4, 2);
      if (this.zone === 2) {
        drawBurrowRims(ctx, x, w, GROUND_Y);
      }
    }
  }

  /**
   * Las bajadas: el suelo se tiñe de tierra suelta y unas flechas corren hacia la izquierda más deprisa que él; se ve que ahí todo
   * se embala sin leer nada.
   */
  private drawSlopes(state: RunnerState): void {
    const { ctx } = this;
    for (const slope of state.slopes ?? []) {
      const x0 = Math.max(0, Math.round(slope.x));
      const x1 = Math.min(this.width, Math.round(slope.x + slope.width));
      if (x1 <= x0) {
        continue;
      }
      ctx.fillStyle = 'rgba(255, 214, 120, 0.22)';
      ctx.fillRect(x0, GROUND_Y, x1 - x0, 8);
      ctx.fillStyle = 'rgba(255, 236, 170, 0.75)';
      const shift = Math.floor(state.time * 90) % 18;
      for (let x = Math.round(slope.x) + 18 - shift; x < slope.x + slope.width - 4; x += 18) {
        if (x < x0 || x > x1 - 4) continue;
        // Un chevrón «<<» pequeño: la tierra va hacia atrás
        ctx.fillRect(x + 2, GROUND_Y + 2, 1, 1);
        ctx.fillRect(x + 1, GROUND_Y + 3, 1, 1);
        ctx.fillRect(x, GROUND_Y + 4, 1, 1);
        ctx.fillRect(x + 1, GROUND_Y + 5, 1, 1);
        ctx.fillRect(x + 2, GROUND_Y + 6, 1, 1);
      }
    }
  }

  /**
   * La cueva oscura y la niebla. En la cueva solo se ve lo que alumbra el personaje (un poco por delante) y, en la niebla, lo de más allá
   * se borra. En las dos, las galletas y lo que tiran las piezas brillan por encima: marcan el camino y nada pilla por sorpresa.
   */
  private drawShade(state: RunnerState): void {
    const shade = state.shade ?? 'clear';
    const since = state.time - (state.shadeSince ?? -10);
    let amount: number;
    if (shade === 'clear') {
      amount = Math.max(0, 1 - since / 0.8);
    } else {
      this.lastShade = shade;
      amount = Math.min(1, since / 0.8);
    }
    if (amount <= 0) {
      return;
    }
    const { ctx } = this;
    const { dog } = state;
    const cx = dog.x + 34;
    const cy = FEET_Y - dog.y - 20;
    ctx.save();
    if (this.lastShade === 'grass') {
      // La hierba alta tapa lo que viene hasta que está cerca; lo que vuela o rueda se intuye entre las hojas
      drawTallGrass(ctx, dog.x + GRASS_REVEAL, this.width, state.time, this.zone, amount);
      ctx.globalAlpha = 0.6;
      for (const shot of state.shots) {
        if (shot.x > dog.x + GRASS_REVEAL) this.drawShot(shot, state.time);
      }
      ctx.restore();
      return;
    }
    if (this.lastShade === 'dark') {
      const light = ctx.createRadialGradient(cx, cy, 34, cx, cy, 118);
      light.addColorStop(0, 'rgba(6, 6, 20, 0)');
      light.addColorStop(1, `rgba(6, 6, 20, ${(0.9 * amount).toFixed(2)})`);
      ctx.fillStyle = light;
    } else {
      const mist = ctx.createLinearGradient(dog.x + 60, 0, dog.x + 170, 0);
      mist.addColorStop(0, 'rgba(226, 232, 238, 0)');
      mist.addColorStop(1, `rgba(226, 232, 238, ${(0.88 * amount).toFixed(2)})`);
      ctx.fillStyle = mist;
    }
    ctx.fillRect(0, 0, this.width, RUNNER_HEIGHT);
    // Lo que guía y lo que hace daño, siempre a la vista
    ctx.globalAlpha = 0.55 + 0.45 * (1 - amount) + (this.lastShade === 'dark' ? 0.25 * amount : 0);
    for (const cookie of state.pickups) {
      if (cookie.x > dog.x + 30) {
        if (this.lastShade === 'dark') {
          ctx.fillStyle = 'rgba(255, 220, 120, 0.25)';
          ctx.beginPath();
          ctx.arc(cookie.x + COOKIE_SIZE / 2, FEET_Y - cookie.y - COOKIE_SIZE / 2, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        if (cookie.kind === 'star') {
          this.drawPowerStar(cookie, state.time);
        } else {
          this.drawCookie(cookie, state.time);
        }
      }
    }
    for (const shot of state.shots) {
      this.drawShot(shot, state.time);
    }
    ctx.restore();
  }

  /** Las plataformas: un canto a cada lado y el centro repetido; sin piezas de nivel, una tabla sencilla. */
  private drawPlatforms(state: RunnerState): void {
    const { ctx } = this;
    const sprite = this.kit?.get('platform');
    for (const platform of state.platforms) {
      if (platform.x > this.width || platform.x + platform.width < 0) {
        continue;
      }
      // La que se desmorona tiembla al pisarla y luego cae (y se desvanece); la que se mece ya trae su altura de ahora
      const dropped = platform.droppedAt != null ? state.time - platform.droppedAt : -1;
      if (dropped > 0.9) {
        continue;
      }
      const shaking = platform.crumble && platform.steppedAt != null && dropped < 0;
      const shake = shaking ? (Math.floor(state.time * 30) % 2 === 0 ? 1 : -1) : 0;
      const fall = dropped > 0 ? Math.round(0.5 * 820 * dropped * dropped) : 0;
      const x = Math.round(platform.x) + shake;
      const y = Math.round(FEET_Y - platform.height) + fall;
      ctx.save();
      if (dropped > 0) {
        ctx.globalAlpha = Math.max(0, 1 - dropped / 0.9);
      }
      if (!sprite) {
        ctx.fillStyle = '#8a5a2b';
        ctx.fillRect(x, y, platform.width, 6);
      } else {
        const w = sprite.frameW;
        for (let at = 0; at < platform.width; at += w) {
          const part = Math.min(w, platform.width - at);
          const frame = at === 0 ? 0 : at + w >= platform.width ? 2 : 1;
          ctx.drawImage(sprite.image, frame * w, 0, part, sprite.frameH, x + at, y, part, sprite.frameH);
        }
      }
      if (platform.crumble) {
        this.drawCracks(platform.width, x, y, platform.id);
      }
      if (platform.move) {
        // Una liana que la sostiene desde arriba: se entiende que se mece
        ctx.fillStyle = 'rgba(46, 92, 38, 0.85)';
        ctx.fillRect(x + Math.round(platform.width / 2) - 1, 0, 2, y);
        ctx.fillStyle = 'rgba(120, 180, 80, 0.9)';
        for (let ly = 6; ly < y - 4; ly += 14) ctx.fillRect(x + Math.round(platform.width / 2) + (ly % 28 === 6 ? 1 : -3), ly, 3, 2);
      }
      ctx.restore();
    }
  }

  /** Grietas sobre una plataforma que se desmorona: se ve venir que no aguanta. */
  private drawCracks(width: number, x: number, y: number, id: number): void {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(30, 18, 10, 0.85)';
    for (let at = 8 + (id % 5); at < width - 6; at += 17) {
      ctx.fillRect(x + at, y, 1, 3);
      ctx.fillRect(x + at + 1, y + 2, 1, 3);
      ctx.fillRect(x + at - 1, y + 4, 1, 2);
    }
    ctx.fillStyle = 'rgba(255, 236, 200, 0.35)';
    ctx.fillRect(x + 2, y, width - 4, 1);
  }

  /**
   * Las setas saltarinas: un sombrero rojo con lunares sobre un pie crema (o el de las piezas de nivel, si lo traen). Al lanzar se aplastan un
   * momento y rebotan: así se ve que fue la seta y no un salto.
   */
  private drawSprings(state: RunnerState): void {
    const { ctx } = this;
    const sprite = this.kit?.get('spring');
    for (const spring of state.springs) {
      const x = Math.round(spring.x);
      if (x > this.width || x + SPRING.width < 0) {
        continue;
      }
      const since = spring.sprungAt === null ? Infinity : state.time - spring.sprungAt;
      if (spring.bubble) {
        // En el Pantano las burbujas son nenúfares que flotan sobre el agua
        if (this.zone === 6 && !spring.popped) {
          drawLilyPad(ctx, x + SPRING.width / 2, FEET_Y - (spring.height ?? 0) + 8, state.time, spring.id);
          continue;
        }
        this.drawBubble(spring, x, since, state.time);
        continue;
      }
      const squash = since < SPRING.squashSeconds ? Math.round(3 * (1 - since / SPRING.squashSeconds)) : 0;
      // La de un tocón se dibuja sobre él: todo sube su altura
      const feet = FEET_Y - Math.round(spring.height ?? 0);
      if (sprite) {
        const frame = squash > 0 ? Math.min(1, sprite.frames - 1) : 0;
        ctx.drawImage(sprite.image, frame * sprite.frameW, 0, sprite.frameW, sprite.frameH, x + Math.round((SPRING.width - sprite.frameW) / 2), feet - sprite.frameH, sprite.frameW, sprite.frameH);
        continue;
      }
      // Más grande que las setitas del decorado y de otro color (dorada con lunares), y respira: se ve venir que es para saltar
      const breathe = squash > 0 ? 0 : Math.round((Math.sin(state.time * 5 + spring.id) + 1) / 2);
      const w = 20;
      const left = x + Math.round((SPRING.width - w) / 2);
      const top = feet - 15 + squash + breathe;
      // Pie, con su muelle
      ctx.fillStyle = '#3a2418';
      ctx.fillRect(left + 6, top + 7, 8, feet - top - 7);
      ctx.fillStyle = '#f3e6c8';
      ctx.fillRect(left + 7, top + 7, 6, feet - top - 7);
      ctx.fillStyle = '#c9b48c';
      for (let y = top + 9; y < feet - 1; y += 2) ctx.fillRect(left + 7, y, 6, 1);
      // Sombrero dorado con lunares
      ctx.fillStyle = '#3a2418';
      ctx.fillRect(left, top + 2, w, 6);
      ctx.fillRect(left + 2, top, w - 4, 2);
      ctx.fillRect(left + 5, top - 1, w - 10, 1);
      ctx.fillStyle = '#f2a93b';
      ctx.fillRect(left + 1, top + 2, w - 2, 5);
      ctx.fillRect(left + 3, top + 1, w - 6, 1);
      ctx.fillStyle = '#ffd36b';
      ctx.fillRect(left + 3, top + 2, w - 8, 1);
      ctx.fillStyle = '#fff6e0';
      ctx.fillRect(left + 3, top + 3, 3, 2);
      ctx.fillRect(left + 9, top + 2, 3, 2);
      ctx.fillRect(left + 15, top + 4, 2, 2);
    }
  }

  /**
   * Una burbuja que flota: redonda, transparente y con brillo; al caerle encima lanza y revienta en gotitas. Sube y baja un pelín para
   * que se vea que flota.
   */
  private drawBubble(spring: RunnerSpring, x: number, since: number, time: number): void {
    const { ctx } = this;
    const cx = x + SPRING.width / 2;
    const cy = FEET_Y - (spring.height ?? 0) + 6 + Math.round(Math.sin(time * 3 + spring.id));
    if (spring.popped) {
      if (since > 0.35) return;
      ctx.fillStyle = `rgba(200, 240, 255, ${(0.9 * (1 - since / 0.35)).toFixed(2)})`;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const r = 6 + since * 40;
        ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 2, 2);
      }
      return;
    }
    ctx.fillStyle = 'rgba(160, 220, 255, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 248, 255, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(Math.round(cx - 5), Math.round(cy - 6), 3, 2);
    ctx.fillRect(Math.round(cx - 6), Math.round(cy - 4), 1, 2);
  }

  /**
   * Las piezas que tiran cosas: son piezas de ajedrez del set del usuario (negras, como las súbditas de Antirex), no un
   * personaje aparte. Avisan echándose hacia atrás (`wind`), se lanzan hacia delante al tirar (`toss`) y se van. Lo que tiran depende de
   * la pieza (`SHOTS`): piedrita, bala de cañón, herradura, rayo, joya o corona.
   */
  private drawThrowers(state: RunnerState): void {
    const { ctx } = this;
    for (const thrower of state.throwers) {
      // (el eco de un jefe es una pieza de sombra: se dibuja la pieza)
      if (thrower.boss && !thrower.echo && this.drawBossThrower(thrower, state)) {
        continue;
      }
      const image = this.pieces.get(pieceKey(thrower.piece, 'b'));
      const centerX = Math.round(thrower.x + PIECE_DRAW_SIZE / 2);
      const lean = thrower.phase === 'wind' ? -0.22 * Math.min(1, thrower.timer / 0.2) + Math.sin(state.time * 40) * 0.04 : thrower.phase === 'toss' ? 0.2 : 0;
      this.drawShadow(centerX, PIECE_DRAW_SIZE * 0.5, 1);
      if (!image) {
        ctx.fillStyle = '#2b2236';
        ctx.fillRect(Math.round(thrower.x), FEET_Y - 24, 14, 24);
        continue;
      }
      const top = FEET_Y + PIECE_FOOT_PADDING - PIECE_DRAW_SIZE;
      const rim = this.rimmed ? rimSilhouette(image, PIECE_DRAW_SIZE, PIECE_DRAW_SIZE) : null;
      ctx.save();
      // Gira sobre su base: hacia atrás para coger impulso, hacia delante al lanzar
      ctx.translate(centerX, FEET_Y + PIECE_FOOT_PADDING);
      ctx.rotate(lean);
      ctx.translate(-centerX, -(FEET_Y + PIECE_FOOT_PADDING));
      ctx.imageSmoothingEnabled = true;
      const left = Math.round(centerX - PIECE_DRAW_SIZE / 2);
      if (rim) {
        drawRim(ctx, rim, [0, 0, PIECE_DRAW_SIZE, PIECE_DRAW_SIZE], left, top, PIECE_DRAW_SIZE, PIECE_DRAW_SIZE);
      }
      ctx.drawImage(image, left, top, PIECE_DRAW_SIZE, PIECE_DRAW_SIZE);
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
      // El aviso: unas rayitas sobre la pieza mientras coge impulso
      if (thrower.phase === 'wind') {
        ctx.fillStyle = '#ffe9a8';
        ctx.fillRect(centerX - 1, top - 6, 2, 4);
        ctx.fillRect(centerX - 6, top - 3, 2, 2);
        ctx.fillRect(centerX + 4, top - 3, 2, 2);
      }
    }
    // Lo del jefe sale de su cacharro (la catapulta, la cesta, la trompa…): no se ve hasta que pasa por ahí
    const boss = state.throwers.find((t) => t.boss && !t.echo && BOSS_RIDES[t.boss]);
    const ride = boss?.boss ? BOSS_RIDES[boss.boss] : null;
    const muzzleX = boss && ride ? Math.round(boss.x + PIECE_DRAW_SIZE / 2 + RIDE_SHIFT + ride.muzzle) : null;
    for (const flying of state.shots) {
      // (lo que cae del cielo no: se ve caer donde cae; y lo que ya salió tampoco asoma por detrás del cacharro, como la cola del chorro)
      const fromRide = muzzleX !== null && flying.boss && !(flying.style && SHOT_STYLES[flying.style].hang);
      if (fromRide) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, muzzleX, RUNNER_HEIGHT);
        ctx.clip();
        this.drawShot(flying, state.time);
        ctx.restore();
      } else {
        this.drawShot(flying, state.time);
      }
    }
  }

  /** La batalla con el jefe: el cielo se tiñe de rojo oscuro por arriba y los bordes se oscurecen, como una arena. */
  private drawArena(): void {
    const { ctx } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, FEET_Y);
    sky.addColorStop(0, 'rgba(110, 16, 28, 0.38)');
    sky.addColorStop(1, 'rgba(110, 16, 28, 0)');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, FEET_Y);
    for (const [x0, x1] of [[0, 26], [this.width, this.width - 26]]) {
      const side = ctx.createLinearGradient(x0, 0, x1, 0);
      side.addColorStop(0, 'rgba(20, 6, 10, 0.45)');
      side.addColorStop(1, 'rgba(20, 6, 10, 0)');
      ctx.fillStyle = side;
      ctx.fillRect(Math.min(x0, x1), 0, 26, RUNNER_HEIGHT);
    }
  }

  /**
   * El jefe del nivel saliendo a tirar cosas: entra quieto (`idle`), coge impulso y lanza (`throw`) y se va. Mira hacia el personaje (a
   * la izquierda) y se dibuja algo más pequeño que su tira para que quepa. Devuelve `false` si no hay tiras (sale una pieza en su lugar).
   */
  private drawBossThrower(thrower: RunnerThrower, state: RunnerState): boolean {
    const time = state.time;
    const kit = this.bossKit;
    const ride = thrower.boss ? BOSS_RIDES[thrower.boss] : undefined;
    const throwing = (thrower.phase === 'wind' || thrower.phase === 'toss') && (ride?.throwSprite ?? true);
    const anim = throwing ? 'boss-throw' : 'boss-idle';
    const sprite = (this.bossArmor !== null ? kit?.get(`${anim}-a${this.bossArmor}`) : undefined) ?? kit?.get(anim);
    if (!sprite) {
      return false;
    }
    const { ctx } = this;
    const scale = BOSS_THROWER_SCALE;
    const w = Math.round(sprite.frameW * scale);
    const h = Math.round(sprite.frameH * scale);
    const centerX = Math.round(thrower.x + PIECE_DRAW_SIZE / 2 + (ride ? RIDE_SHIFT : 0));
    let frame = Math.floor(time * sprite.fps) % sprite.frames;
    if (throwing && thrower.phase === 'wind') frame = 0;
    if (throwing && thrower.phase === 'toss') frame = Math.min(sprite.frames - 1, 1 + Math.floor(thrower.timer * 8));
    // Va montado en su cacharro (`BOSS_RIDES`): se dibuja detrás y delante de él, y lo sube
    const view: RideView = {
      cx: centerX,
      gy: FEET_Y + 1,
      time,
      distance: state.distance,
      action: thrower.phase === 'wind' || thrower.phase === 'toss' ? thrower.phase : null,
      timer: thrower.timer,
      shots: state.shots.filter((shot) => shot.boss),
    };
    const lift = ride ? ride.lift(view) : 0;
    this.drawShadow(centerX, ride ? 64 : w * 0.4, 1);
    if (ride?.back) {
      ctx.save();
      ride.back(ctx, view, lift);
      ctx.restore();
    }
    const left = centerX - Math.round(w / 2);
    // Sin tira de lanzar (el Elefante, la Tortuga), se echa un poco hacia atrás al coger impulso y da un saltito al tirar
    const nudge = ride && !ride.throwSprite ? (thrower.phase === 'wind' ? 1 : thrower.phase === 'toss' ? -2 : 0) : 0;
    const top = FEET_Y + 2 - h - lift + nudge;
    ctx.save();
    ctx.translate(centerX * 2, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(sprite.image, frame * sprite.frameW, 0, sprite.frameW, sprite.frameH, left, top, w, h);
    ctx.restore();
    if (ride) {
      ctx.save();
      ride.front(ctx, view, lift);
      ctx.restore();
    }
    return true;
  }

  /** Lo que tira cada pieza, en pixel art: se reconoce por la forma y gira mientras vuela. */
  private drawShot(shot: RunnerShot, time: number): void {
    const { ctx } = this;
    if (shot.style) {
      // Lo del mundo de las zonas 2 a 7, vestido por la zona
      if (!shot.boss && drawWorldShot(ctx, shot, time, this.zone)) {
        return;
      }
      // Lo de los jefes y lo del mundo, cada uno con su forma de moverse y su aviso
      const projectile = shot.boss ? (this.bossKit?.get('boss-projectile') ?? null) : null;
      drawStyledShot(ctx, shot, time, projectile, this.groundSpeed);
      return;
    }
    const size = SHOTS[shot.kind].size;
    const big = size * SHOT_SCALE;
    const px = Math.round(shot.x);
    const py = Math.round(FEET_Y - shot.y - big);
    // Su sombra en el suelo (dice dónde caerá) y un halo claro detrás, para que se vea sobre cualquier fondo
    const air = Math.min(1, shot.y / 60);
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.35 - air * 0.2).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(px + big / 2, FEET_Y - 1, big * (0.55 - air * 0.2), 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 244, 214, 0.55)';
    ctx.beginPath();
    ctx.arc(px + big / 2, py + big / 2, big * 0.72, 0, Math.PI * 2);
    ctx.fill();
    // Lo que tira un jefe: su propio proyectil (bellota, zanahoria…), girando
    const bossShot = shot.boss ? this.bossKit?.get('boss-projectile') : undefined;
    if (bossShot) {
      const frame = Math.floor(time * bossShot.fps) % bossShot.frames;
      const s = Math.max(big, bossShot.frameH * 1.5);
      ctx.drawImage(bossShot.image, frame * bossShot.frameW, 0, bossShot.frameW, bossShot.frameH, px + big / 2 - s / 2, py + big / 2 - s / 2, s, s);
      return;
    }
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(SHOT_SCALE, SHOT_SCALE);
    const x = 0;
    const y = 0;
    const spin = Math.floor(time * 12) % 2;
    const dark = '#2a1d14';
    ctx.fillStyle = dark;
    switch (shot.kind) {
      case 'rook': {
        // Bala de cañón: negra con brillo
        ctx.fillRect(x + 1, y, size - 2, size);
        ctx.fillRect(x, y + 1, size, size - 2);
        ctx.fillStyle = '#4a4a58';
        ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
        ctx.fillStyle = '#c9c9d6';
        ctx.fillRect(x + 2, y + 2, 2, 1);
        break;
      }
      case 'knight': {
        // Herradura: una U gris (con su borde) que da vueltas: abierta arriba o de lado
        const arms = spin === 0
          ? [[0, 0, 3, size], [size - 3, 0, 3, size], [0, size - 3, size, 3]]
          : [[0, 0, size, 3], [0, size - 3, size, 3], [0, 0, 3, size]];
        for (const [ax, ay, aw, ah] of arms) ctx.fillRect(x + ax, y + ay, aw, ah);
        ctx.fillStyle = '#b8bcc8';
        for (const [ax, ay, aw, ah] of arms) ctx.fillRect(x + ax + 1, y + ay + 1, Math.max(1, aw - 2), Math.max(1, ah - 2));
        break;
      }
      case 'bishop': {
        // Rayo en diagonal: un rombo blanco con borde
        const c = Math.floor(size / 2);
        for (let i = 0; i < size; i++) {
          const w = i <= c ? i : size - 1 - i;
          ctx.fillStyle = dark;
          ctx.fillRect(x + c - w - 1, y + i, 2 * w + 3, 1);
          ctx.fillStyle = '#f4f1ff';
          ctx.fillRect(x + c - w, y + i, 2 * w + 1, 1);
        }
        break;
      }
      case 'queen': {
        // Joya: un rombo morado con destello
        const c = Math.floor(size / 2);
        for (let i = 0; i < size; i++) {
          const w = i <= c ? i : size - 1 - i;
          ctx.fillStyle = dark;
          ctx.fillRect(x + c - w - 1, y + i, 2 * w + 3, 1);
          ctx.fillStyle = i < c ? '#c57bff' : '#8a3fd1';
          ctx.fillRect(x + c - w, y + i, 2 * w + 1, 1);
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + c - 1, y + 1 + spin, 1, 1);
        break;
      }
      case 'king': {
        // Corona dorada con tres puntas
        ctx.fillRect(x, y + 2, size, size - 2);
        ctx.fillRect(x, y, 2, 3);
        ctx.fillRect(x + size / 2 - 1, y, 2, 3);
        ctx.fillRect(x + size - 2, y, 2, 3);
        ctx.fillStyle = '#ffd24a';
        ctx.fillRect(x + 1, y + 3, size - 2, size - 4);
        ctx.fillRect(x + size / 2 - 0.5, y + 1, 1, 2);
        ctx.fillStyle = '#e0483c';
        ctx.fillRect(x + size / 2 - 1, y + 4, 2, 1);
        break;
      }
      default: {
        // Peón: una piedrita gris
        ctx.fillRect(x, y + 1, size, size - 1);
        ctx.fillRect(x + 1, y, size - 2, size);
        ctx.fillStyle = '#9a948a';
        ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
        ctx.fillStyle = '#c9c3b6';
        ctx.fillRect(x + 1, y + 1, 1, 1);
      }
    }
    ctx.restore();
  }

  /**
   * El jefe del capítulo: al pasar de los dos tercios de la carrera, el guardián (una pieza oscura enorme) asoma por el
   * borde derecho y se planta al fondo, con los ojos encendidos, esperando al perrito.
   */
  private drawBoss(state: RunnerState): void {
    const image = this.boss ? this.pieces.get(this.boss) : null;
    if (!image) {
      return;
    }
    const progress = state.total > 0 ? state.cleared / state.total : 0;
    const arrive = Math.min(Math.max((progress - 0.66) / 0.3, 0), 1);
    if (arrive <= 0 && state.phase === 'running') {
      return;
    }
    const eased = arrive * arrive * (3 - 2 * arrive);
    const size = Math.round(PIECE_DRAW_SIZE * 2.6);
    const x = this.width + size / 2 - eased * (size * 0.85);
    drawPiece(this.ctx, image, x, 0, size, { shadow: true, eyes: 0.4 + 0.6 * eased, alpha: 0.9 });
  }

  /**
   * El poder del fantasma: donde llegará de verdad una pieza que se desliza o tiene un poder (el sitio donde estaría si fuera quieta; el
   * peón que avanza, más adelante; el rey que se aparta, más atrás), como una silueta tenue en el suelo. Se salta cuando la pieza llega a
   * su fantasma.
   */
  private drawGhosts(state: RunnerState): void {
    const { ctx } = this;
    for (const obstacle of state.obstacles) {
      const behavior = PIECE_BEHAVIOR[obstacle.kind];
      if (obstacle.hit || obstacle.cleared || (behavior.slide <= 1 && !obstacle.move)) {
        continue;
      }
      const image = this.pieces.get(pieceKey(obstacle.kind, obstacle.color));
      if (!image || obstacle.plan > this.width) {
        continue;
      }
      const centerX = obstacle.plan + arrivalShift(obstacle, state.speed) + obstacle.width / 2;
      ctx.globalAlpha = 0.28;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(
        image,
        Math.round(centerX - PIECE_DRAW_SIZE / 2),
        Math.round(FEET_Y + PIECE_FOOT_PADDING - behavior.lift - PIECE_DRAW_SIZE),
        PIECE_DRAW_SIZE,
        PIECE_DRAW_SIZE
      );
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 1;
    }
  }

  /**
   * El poder de la huella: un destello bajo las patas cuando es buen momento de tocar para la siguiente pieza (según la
   * hora a la que llega de verdad, no donde se ve).
   */
  private drawTapCue(state: RunnerState): void {
    // (el caballo que salta alto no se salta: no cuenta)
    const arrives = (o: RunnerObstacle) => o.plan + arrivalShift(o, state.speed);
    const next = state.obstacles.find((o) => !o.hit && !o.cleared && o.move !== 'hop' && arrives(o) > CONTACT_X - 4);
    if (!next || state.dog.y > 0) {
      return;
    }
    const toContact = (arrives(next) - CONTACT_X) / Math.max(state.speed, 1);
    if (toContact < 0.1 || toContact > 0.3) {
      return;
    }
    const { ctx } = this;
    const strength = 1 - Math.abs(toContact - 0.2) / 0.1;
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.35 + 0.5 * Math.max(0, strength)).toFixed(2)})`;
    const x = Math.round(state.dog.x);
    ctx.fillRect(x - 12, FEET_Y + 2, 24, 1);
    ctx.fillRect(x - 8, FEET_Y + 4, 16, 1);
    ctx.fillRect(x - 4, FEET_Y + 6, 8, 1);
  }

  /** El escudo: una burbuja azul y translúcida alrededor del perrito mientras no se ha gastado. */
  private drawShield(state: RunnerState): void {
    const { ctx } = this;
    const cx = state.dog.x;
    const cy = FEET_Y - state.dog.y - 18;
    const wobble = Math.sin(state.time * 6) * 0.6;
    ctx.fillStyle = 'rgba(90, 160, 255, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 31 + wobble, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150, 205, 255, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 31 + wobble, 25, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fillRect(Math.round(cx - 20), Math.round(cy - 14), 3, 2);
    ctx.fillRect(Math.round(cx - 17), Math.round(cy - 17), 2, 2);
  }

  /** Rayitas que cruzan el aire cuando el suelo va rápido: se nota la velocidad sin leer ningún número. */
  private drawSpeedLines(state: RunnerState): void {
    const base = state.difficulty.startSpeed;
    const star = state.starTime > 0;
    const boost = star ? 1 : Math.min(1, Math.max(0, (state.speed - base) / 60 + (state.difficulty.level - 1) / 12));
    if (boost <= 0.05) {
      return;
    }
    const { ctx } = this;
    // Con la estrella, rayas doradas y más: se nota que la carrera se ha embalado
    ctx.fillStyle = star ? 'rgba(255, 226, 120, 0.55)' : `rgba(255, 255, 255, ${(0.18 + 0.2 * boost).toFixed(2)})`;
    const lines = 2 + Math.round(boost * 4) + (star ? 4 : 0);
    for (let i = 0; i < lines; i++) {
      const lane = 24 + ((i * 37) % 80);
      const length = 8 + ((i * 11) % 10) + Math.round(boost * 10);
      const x = this.width - ((state.distance * (1.6 + (i % 3) * 0.4) + i * 61) % (this.width + length));
      ctx.fillRect(Math.round(x), lane, length, 1);
    }
  }

  private drawFx(state: RunnerState): void {
    this.fx = this.fx.filter((effect) => {
      const sprite = this.sprites.get(`fx-${effect.kind}`);
      if (!sprite) {
        return false;
      }
      const frame = Math.floor((state.time - effect.start) * sprite.fps);
      if (frame >= sprite.frames) {
        return false;
      }
      this.ctx.drawImage(
        sprite.image,
        frame * sprite.frameW,
        0,
        sprite.frameW,
        sprite.frameH,
        Math.round(effect.x - sprite.frameW / 2),
        Math.round(FEET_Y - effect.y - sprite.frameH),
        sprite.frameW,
        sprite.frameH
      );
      return true;
    });
  }

  // ----------------------------------------------------------------- galletas

  private drawCookie(cookie: RunnerCookie, time: number): void {
    const bob = Math.round(Math.sin(time * 5 + cookie.id) * 1);
    // La galleta-logo, centrada sobre la caja que se coge (`COOKIE_SIZE`)
    drawCookieArt(
      this.ctx,
      Math.round(cookie.x + COOKIE_SIZE / 2 - COOKIE_DRAW_W / 2),
      Math.round(FEET_Y - cookie.y - COOKIE_SIZE / 2 - COOKIE_DRAW_H / 2) + bob
    );
  }

  /** La estrella del juego, dibujada como una botella de leche: flota, late y brilla (no usa la `star` de las piezas de nivel). */
  private drawPowerStar(cookie: RunnerCookie, time: number): void {
    const { ctx } = this;
    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    const cx = Math.round(cookie.x + COOKIE_SIZE / 2);
    const cy = Math.round(FEET_Y - cookie.y - COOKIE_SIZE / 2);
    ctx.fillStyle = `rgba(255, 220, 90, ${(0.16 + 0.14 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 8 + pulse * 2, 0, Math.PI * 2);
    ctx.fill();
    drawPixelArt(ctx, MILK_BOTTLE_ART, MILK_BOTTLE_PALETTE, cx - 4, cy - 6 + Math.round(Math.sin(time * 5)));
  }

  /** Mientras dura la estrella: un resplandor dorado que parpadea al acabarse, chispas y una barrita de lo que queda. */
  private drawStarAura(state: RunnerState): void {
    const { ctx } = this;
    const { dog } = state;
    // Parpadea en el último segundo para avisar de que se acaba
    if (state.starTime < 1 && Math.floor(state.time * 10) % 2 === 0) {
      return;
    }
    const cx = Math.round(dog.x + 2);
    const cy = Math.round(FEET_Y - dog.y - 14);
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 14);
    ctx.fillStyle = `rgba(255, 210, 74, ${(0.2 + 0.15 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 + pulse * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 245, 190, 0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    for (let i = 0; i < 4; i++) {
      const angle = state.time * 7 + (i * Math.PI) / 2;
      ctx.fillRect(Math.round(cx + Math.cos(angle) * 22), Math.round(cy + Math.sin(angle) * 14), 2, 2);
    }
    // Lo que queda de estrella
    const left = Math.min(1, state.starTime / 4);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(cx - 12, cy - 34, 24, 3);
    ctx.fillStyle = '#ffd24a';
    ctx.fillRect(cx - 12, cy - 34, Math.round(24 * left), 3);
  }

  private drawParticles(state: RunnerState): void {
    const { ctx } = this;
    this.particles = this.particles.filter((p) => {
      const age = state.time - p.start;
      if (age > PARTICLE_SECONDS) {
        return false;
      }
      const y = Math.max(0, p.y + p.vy * age - 0.5 * PARTICLE_GRAVITY * age * age);
      // Se lleva el suelo (que pasa a la velocidad de la carrera) y se apaga al final
      const x = p.x + p.vx * age - state.speed * age * 0.6;
      ctx.globalAlpha = age > PARTICLE_SECONDS * 0.7 ? Math.max(0, 1 - (age - PARTICLE_SECONDS * 0.7) / (PARTICLE_SECONDS * 0.3)) : 1;
      drawCookieArt(ctx, Math.round(x - COOKIE_DRAW_W / 2), Math.round(FEET_Y - y - COOKIE_DRAW_H));
      ctx.globalAlpha = 1;
      return true;
    });
  }

  private drawPopups(state: RunnerState): void {
    const { ctx } = this;
    this.popups = this.popups.filter((popup) => {
      const age = (state.time - popup.start) / POPUP_SECONDS;
      if (age >= 1) {
        return false;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, 2.2 * (1 - age));
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(40, 20, 0, 0.85)';
      const x = Math.round(Math.min(Math.max(popup.x, 30), this.width - 30));
      const y = Math.round(FEET_Y - popup.y - 14 * age);
      ctx.strokeText(popup.text, x, y);
      ctx.fillStyle = popup.color;
      ctx.fillText(popup.text, x, y);
      ctx.restore();
      return true;
    });
  }

  // ------------------------------------------------------------- obstáculos

  private drawObstacle(obstacle: RunnerObstacle, state: RunnerState): void {
    // Lo que arrolló el perrito con la estrella ya no está
    if (obstacle.smashed) {
      return;
    }
    const { ctx } = this;
    const image = this.pieces.get(pieceKey(obstacle.kind, obstacle.color));
    if (!image) {
      return;
    }
    const behavior = PIECE_BEHAVIOR[obstacle.kind];
    // La torre se desliza: una estela detrás para verla llegar
    if (behavior.slide > 1 && !obstacle.move && obstacle.x < this.width) {
      this.drawTrail(obstacle);
    }
    // El aviso de su poder, desde que asoma hasta que lo hace (`moveWarning`): cada uno con su gesto y su señal encima
    const warning = obstacle.move ? moveWarning(obstacle, state.speed) : null;
    const blink = Math.floor(state.time * 8) % 2 === 0;
    const jitter = warning === 'shake' ? (Math.floor(state.time * 30) % 2 === 0 ? -1 : 1) : 0;
    const squash = warning === 'crouch' ? 0.8 : 1;
    // El peón se echa hacia el perrito; el rey se tambalea
    const tilt = warning === 'lean' ? -0.22 : warning === 'wobble' ? Math.sin(state.time * 18) * 0.14 : 0;
    // La torre que crece se sube a sus ladrillos (lo que crece su caja de choque)
    const grown = obstacle.move === 'tower' && obstacle.count === 1 ? Math.max(0, obstacle.height - OBSTACLE_SHAPES[obstacle.kind].height) : 0;
    const flying = Math.max(0, obstacle.y);
    const lifted = flying + grown;
    if (warning === 'drop') {
      // El alfil que cae del cielo: una marca roja donde aterrizará (late, siempre a la vista)
      ctx.fillStyle = blink ? '#ff8a7a' : '#ff5a46';
      ctx.fillRect(Math.round(obstacle.plan + obstacle.width / 2) - 1, FEET_Y - 6, 3, 4);
    }
    // En las zonas oscuras las piezas negras llevan filo claro: si no, se pierden contra el fondo
    const rim = this.rimmed && obstacle.color === 'b' ? rimSilhouette(image, PIECE_DRAW_SIZE, PIECE_DRAW_SIZE) : null;
    for (let i = 0; i < obstacle.count; i++) {
      const pieceX = obstacle.x + i * obstacle.spacing;
      const centerX = pieceX + (obstacle.width - (obstacle.count - 1) * obstacle.spacing) / 2;
      // La sombra se queda en el suelo aunque la pieza flote o salte; la del alfil que cae, donde aterrizará
      const shadowX = obstacle.move === 'leap' ? obstacle.plan + obstacle.width / 2 : centerX;
      this.drawShadow(shadowX, PIECE_DRAW_SIZE * 0.5, 1 - Math.min(0.5, flying / 60));

      // Un obstáculo con el que ya se chocó se queda atrás, apagado
      ctx.globalAlpha = obstacle.hit ? 0.35 : 1;
      if (grown > 0) {
        this.drawBricks(Math.round(centerX) + jitter, grown);
      }
      // El set de piezas es vectorial: se dibuja suavizado para que no salga con dientes de sierra
      ctx.imageSmoothingEnabled = true;
      const drawW = Math.round(PIECE_DRAW_SIZE * (squash < 1 ? 1.1 : 1));
      const drawH = Math.round(PIECE_DRAW_SIZE * squash);
      const left = Math.round(centerX - drawW / 2) + jitter;
      const top = Math.round(FEET_Y + PIECE_FOOT_PADDING - lifted - drawH);
      ctx.save();
      // Gira sobre su base (el peón que se echa hacia delante, el rey que se tambalea)
      ctx.translate(left + drawW / 2, top + drawH);
      ctx.rotate(tilt);
      if (rim) {
        drawRim(ctx, rim, [0, 0, PIECE_DRAW_SIZE, PIECE_DRAW_SIZE], -drawW / 2, -drawH, drawW, drawH);
      }
      ctx.drawImage(image, -drawW / 2, -drawH, drawW, drawH);
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 1;
      if (warning && !obstacle.hit) {
        this.drawWarningSign(warning, Math.round(centerX), top - 12, blink);
      }
    }
  }

  /**
   * La señal del poder que viene, encima de la pieza: «!» (el caballo salta alto: no saltar), ««» celeste, que no se confunda con las
   * galletas (el peón avanza: saltar antes), «?» (el
   * rey se aparta: esperar) y «↑» (la torre crece: doble salto). El alfil que cae avisa con su marca en el suelo.
   */
  private drawWarningSign(warning: MoveWarning, cx: number, top: number, bright: boolean): void {
    const { ctx } = this;
    const rects: [number, number, number, number][] =
      warning === 'crouch'
        ? [[-1, 0, 3, 6], [-1, 8, 3, 2]]
        : warning === 'wobble'
          ? [[-2, 0, 5, 2], [1, 2, 2, 2], [-1, 4, 3, 2], [-1, 8, 3, 2]]
          : warning === 'lean'
            ? [[-4, 4, 2, 2], [-2, 2, 2, 2], [-2, 6, 2, 2], [1, 4, 2, 2], [3, 2, 2, 2], [3, 6, 2, 2]]
            : warning === 'shake'
              ? [[-1, 0, 3, 1], [-2, 1, 5, 1], [-3, 2, 7, 1], [-1, 3, 3, 7]]
              : [];
    // Siempre a la vista (en un móvil la pieza se ve menos de un segundo); late entre su color y uno más claro
    const color = warning === 'shake' ? (bright ? '#ff8a7a' : '#ff5a46') : warning === 'lean' ? (bright ? '#c4f4ff' : '#6fe3ff') : bright ? '#fff0a0' : '#ffd54a';
    // Con su sombra oscura detrás, para que se lea sobre cualquier cielo
    for (const [fill, dx] of [['rgba(30, 20, 14, 0.85)', 1], [color, 0]] as const) {
      ctx.fillStyle = fill;
      for (const [x, y, w, h] of rects) {
        ctx.fillRect(cx + x + dx, top + y + dx, w, h);
      }
    }
  }

  /** La columna de ladrillos sobre la que sube la torre que crece. */
  private drawBricks(cx: number, height: number): void {
    const { ctx } = this;
    const w = 16;
    const left = cx - w / 2;
    const bottom = FEET_Y + 1;
    ctx.fillStyle = '#2a1d14';
    ctx.fillRect(left - 1, bottom - height - 1, w + 2, height + 1);
    for (let row = 0; row * 5 < height; row++) {
      const h = Math.min(5, height - row * 5);
      const yy = bottom - row * 5 - h;
      ctx.fillStyle = row % 2 === 0 ? '#a0522d' : '#8c4526';
      ctx.fillRect(left, yy, w, h - 1);
      // Las juntas, alternadas como en un muro
      ctx.fillStyle = '#d9b48a';
      const offset = row % 2 === 0 ? 4 : 0;
      for (let x = left + offset; x < left + w; x += 8) {
        ctx.fillRect(x, yy, 1, h - 1);
      }
    }
  }

  /** Rayas de velocidad detrás de una pieza que se desliza. */
  private drawTrail(obstacle: RunnerObstacle): void {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    const baseY = FEET_Y - Math.round(obstacle.height / 2);
    for (let i = 0; i < 3; i++) {
      const length = 14 - i * 3;
      ctx.fillRect(Math.round(obstacle.x + obstacle.width + 2 + i * 2), baseY - 5 + i * 5, length, 1);
    }
  }

  /** Sombra elíptica sobre el suelo; más pequeña cuanto más alto está lo que la proyecta. */
  private drawShadow(centerX: number, width: number, scale: number): void {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(40, 24, 14, 0.28)';
    const w = Math.max(6, Math.round(width * scale));
    ctx.fillRect(Math.round(centerX - w / 2), FEET_Y + 1, w, 2);
    ctx.fillRect(Math.round(centerX - w / 2 + 2), FEET_Y + 3, Math.max(2, w - 4), 1);
  }

  // ------------------------------------------------------------------ el perrito

  private dogSprite(state: RunnerState): { sprite: RunnerSprite | undefined; frame: number } {
    const { dog } = state;
    const airborne = dog.y > (dog.floor ?? 0) || dog.vy > 0;
    const named = (name: string) => this.sprites.get(`dog-${name}`);
    const animated = (sprite: RunnerSprite | undefined) =>
      sprite ? Math.floor(state.time * sprite.fps) % sprite.frames : 0;
    // Corre al compás del suelo: más rápido el suelo, más rápidas las patas
    const stride = (sprite: RunnerSprite | undefined) =>
      sprite ? Math.floor(state.distance / STRIDE_PX) % sprite.frames : 0;

    if (this.death || dog.stumble > state.mods.stumbleTime - 0.5) {
      const sprite = named('hurt');
      return { sprite, frame: animated(sprite) };
    }
    if (state.phase === 'done') {
      const sprite = named('happy');
      return { sprite, frame: animated(sprite) };
    }
    if (airborne) {
      // Sube, en la cima y baja
      const frame = dog.vy > 120 ? 0 : dog.vy < -120 ? 2 : 1;
      return { sprite: named('jump'), frame };
    }
    const sprite = named('run');
    return { sprite, frame: state.phase === 'running' ? stride(sprite) : animated(sprite) };
  }

  private drawDog(state: RunnerState): void {
    const { ctx } = this;
    const { dog } = state;
    const { sprite, frame } = this.dogSprite(state);
    if (!sprite) {
      return;
    }
    if (this.death) {
      this.drawDeath(state, sprite, frame, this.death);
      return;
    }

    this.drawShadow(dog.x + 2, 30, 1 - Math.min(0.6, dog.y / 120));

    // Mientras es invulnerable parpadea, para que se vea que no puede chocar
    const blinking = dog.stumble > 0 && Math.floor(dog.stumble * 12) % 2 === 0;
    ctx.globalAlpha = blinking ? 0.45 : 1;
    const width = Math.round(sprite.frameW * (sprite.scale ?? 1));
    const height = Math.round(sprite.frameH * (sprite.scale ?? 1));
    const left = Math.round(dog.x - width / 2);
    const top = Math.round(FEET_Y - dog.y - height);
    const source = [frame * sprite.frameW, 0, sprite.frameW, sprite.frameH] as const;
    const rim = this.rimmed ? rimSilhouette(sprite.image, sprite.frameW * sprite.frames, sprite.frameH) : null;
    if (rim) {
      drawRim(ctx, rim, source, left, top, width, height);
    }
    ctx.drawImage(sprite.image, ...source, left, top, width, height);
    // Lo que lleva puesto por los patrones dominados (solo si corre: en el tropiezo y la meta el sprite cambia de forma)
    if (this.gear.length > 0 && (sprite === this.sprites.get('dog-run') || sprite === this.sprites.get('dog-jump'))) {
      drawDogGear(ctx, this.gear, Math.round(dog.x - sprite.frameW / 2), Math.round(FEET_Y - dog.y - sprite.frameH), {
        time: state.time,
        airborne: dog.y > 0,
      });
    }
    ctx.globalAlpha = 1;

    if (dog.stumble > state.mods.stumbleTime - 0.5) {
      this.drawStars(state, FEET_Y - dog.y - height);
    }
  }

  /**
   * El personaje muere. **En un vacío:** se queda un instante en el aire sobre el hueco, tiritando con cara de susto, y cae por él
   * (recortado al hueco: el suelo de los lados queda delante) apagándose en la oscuridad. **Tumbado por el jefe:** aturdido, con
   * estrellas, da un brinco hacia arriba y cae atravesando el suelo hasta salir de la escena.
   */
  private drawDeath(state: RunnerState, sprite: RunnerSprite, frame: number, death: NonNullable<RunnerRenderer['death']>): void {
    const { ctx } = this;
    const { dog } = state;
    const t = state.time - death.at;
    const width = Math.round(sprite.frameW * (sprite.scale ?? 1));
    const height = Math.round(sprite.frameH * (sprite.scale ?? 1));
    let x = dog.x;
    let y = dog.y;
    if (death.kind === 'hole') {
      // Cae justo al pisar el borde: el impulso lo lleva hasta el centro del hueco (sin él, medio cuerpo quedaría sobre el suelo)
      if (death.hole) {
        const glide = Math.min(1, t / HOLE_GLIDE);
        x += (death.hole.x + death.hole.width / 2 - dog.x) * (1 - (1 - glide) * (1 - glide));
      }
      if (t < HOLE_HANG) {
        x += Math.round(Math.sin(t * 70));
      } else {
        const fall = t - HOLE_HANG;
        y = dog.y - (DEATH_GRAVITY * fall * fall) / 2;
      }
    } else if (t >= HIT_HOLD) {
      const hop = t - HIT_HOLD;
      y = dog.y + HIT_HOP * hop - (DEATH_GRAVITY * hop * hop) / 2;
    }
    const left = Math.round(x - width / 2);
    const top = Math.round(FEET_Y - y - height);
    if (top > RUNNER_HEIGHT) {
      return;
    }
    ctx.save();
    if (death.kind === 'hole' && death.hole) {
      // Se ve por encima del suelo y, por debajo, solo dentro del hueco; cuanto más hondo, más se lo traga la oscuridad
      ctx.beginPath();
      ctx.rect(0, 0, this.width, GROUND_Y + 1);
      ctx.rect(Math.round(death.hole.x), GROUND_Y, Math.round(death.hole.width), RUNNER_HEIGHT - GROUND_Y);
      ctx.clip();
      ctx.globalAlpha = Math.max(0, Math.min(1, 1 + y / HOLE_FADE_PX));
    }
    const source = [frame * sprite.frameW, 0, sprite.frameW, sprite.frameH] as const;
    const rim = this.rimmed ? rimSilhouette(sprite.image, sprite.frameW * sprite.frames, sprite.frameH) : null;
    if (rim) {
      drawRim(ctx, rim, source, left, top, width, height);
    }
    ctx.drawImage(sprite.image, ...source, left, top, width, height);
    ctx.restore();
    if (death.kind === 'hit' && t < HIT_HOLD) {
      this.drawStars(state, top);
    }
  }

  /** Tres estrellitas girando sobre la cabeza tras un tropiezo. */
  private drawStars(state: RunnerState, headY: number): void {
    const { ctx } = this;
    ctx.fillStyle = '#ffd24a';
    for (let i = 0; i < 3; i++) {
      const angle = state.time * 9 + (i * Math.PI * 2) / 3;
      const x = Math.round(state.dog.x + 4 + Math.cos(angle) * 14);
      const y = Math.round(headY + 6 + Math.sin(angle) * 4);
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
    }
  }
}
