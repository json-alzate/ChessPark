import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnDestroy,
  Output,
  ViewChild,
  inject,
} from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { BASE_MODIFIERS, RunnerModifiers } from '../../config/runner-powers';
import {
  difficultyForLevel,
  PERFECT_COOKIES,
  RUNNER_CANVAS_HEIGHT,
  smashCookies,
  RunnerDifficulty,
  SCATTER_COOKIES,
  STOMP_COOKIES,
} from '../../config/runner.config';
import { CHAPTERS, RunnerPowerId, RunnerWorld } from '../../campaign/runner-curriculum';
import { DEFAULT_SKIN, withSkin } from '../../rendering/dog-skins';
import { withFloor } from '../../rendering/runner-floor';
import { RunnerPiece, RunnerState, RunnerStats } from '../../models/runner.model';
import { RunnerPiecesService } from '../../services/runner-pieces.service';
import { RunnerLevelKit, RunnerSprite, RunnerSpritesService, RunnerZoneBackdrop } from '../../services/runner-sprites.service';
import { createRun, jump, metersOf, runnerStats, stepRun } from '../../utils/runner-engine.util';
import { withTimeout } from '../../utils/runner-timeout.util';
import { fitScale, isJumpKey, logicalWidth, runnerScale } from '../../utils/runner-input.util';
import { RunnerRenderer } from './runner-renderer';

/** Lo que el lienzo le cuenta a la pantalla para que suene y avise. */
export type RunnerEventName =
  | 'jump'
  | 'doubleJump'
  | 'fell'
  /** Lo que tiró el jefe le dio: el personaje muere (como al caer a un vacío). */
  | 'knocked'
  | 'landed'
  | 'cleared'
  | 'stumble'
  | 'shield'
  | 'cookie'
  | 'perfect'
  | 'star'
  | 'smash'
  | 'starEnd'
  /** Una seta lo lanzó. */
  | 'spring'
  /** Pisó un caparazón: lo rompe y rebota. */
  | 'stomp'
  | 'finishing';

export interface RunnerProgress {
  cleared: number;
  total: number;
  stumbles: number;
  /** Piezas seguidas sin tropezar. */
  combo: number;
  /** Metros corridos y galletas cogidas en esta carrera. */
  meters: number;
  cookies: number;
  /** Saltos perfectos, la mayor racha y estrellas cogidas (para las misiones). */
  perfects: number;
  bestCombo: number;
  stars: number;
}

/** Paso fijo de la simulación: los números del juego se afinaron con él, no con el de la pantalla. */
const STEP = 1 / 120;
/** Si la pestaña estuvo en segundo plano, no se simula todo lo perdido de golpe. */
const MAX_FRAME = 0.05;
/** Lo más que se espera a los sprites y las piezas antes de avisar con `failed`. */
const ASSETS_TIMEOUT_MS = 10_000;
/** Lo más que se espera al fondo de la zona: si no llega, se corre con el escenario de siempre. */
const BACKDROP_TIMEOUT_MS = 4_000;

/**
 * El lienzo del Chess Runner: dibuja la carrera, la mueve con un paso fijo y convierte un toque (o
 * Espacio) en un salto. Toda la lógica del juego está en `utils/runner-engine.util.ts`; aquí solo está lo que necesita
 * el navegador (lienzo, `requestAnimationFrame`, eventos).
 *
 * El bucle corre fuera de la zona de Angular para no provocar una detección de cambios por fotograma;
 * solo se vuelve a entrar en ella cuando hay algo que contar.
 */
@Component({
  selector: 'app-runner-canvas',
  standalone: true,
  imports: [TranslocoPipe],
  // Sin esto el host es `inline` y mide 0: el lienzo no sabría de qué ancho disponer
  host: { class: 'block w-full' },
  template: `<canvas
    #canvas
    class="block mx-auto select-none"
    style="touch-action: none; image-rendering: pixelated"
    data-testid="runner-canvas"
    role="img"
    [attr.aria-label]="'CHESS_RUNNER.canvasLabel' | transloco"
  ></canvas>`,
})
export class RunnerCanvasComponent implements AfterViewInit, OnDestroy {
  private zone = inject(NgZone);
  private spritesService = inject(RunnerSpritesService);
  private piecesService = inject(RunnerPiecesService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private transloco = inject(TranslocoService);

  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  /** Las piezas de la carrera, en orden. */
  @Input({ required: true }) sequence: RunnerPiece[] = [];
  /** Lo rápida y exigente que es la carrera. */
  @Input() difficulty: RunnerDifficulty = difficultyForLevel(1);
  /** El mundo en el que se corre (el tono del escenario). */
  @Input() world: RunnerWorld = 'day';
  /** El capítulo de la campaña: decide la zona del mapa cuyo fondo se ve (`zoneIndexForChapter`). */
  @Input() chapter = 0;
  /** La zona del nivel que se corre: de ella salen las piezas de los vacíos, las plataformas y lo que tira; sin nivel, `null`. */
  @Input() levelZone: number | null = null;
  /** En el nivel de un jefe, cuál es (id de `bosses.json`): sus tiras para cuando salga a tirar cosas. */
  @Input() levelBoss: string | null = null;
  /** Las piezas de armadura que le quedan al jefe de la batalla (4 … 1); `null` si no hay batalla. */
  @Input() bossArmor: number | null = null;
  /** La pieza del jefe del capítulo, si esta carrera es la del jefe (`bn`, `bk`…). */
  @Input() boss: string | null = null;
  /** Galletas que lleva hacia el próximo corazón: un choque hace saltar hasta `SCATTER_COOKIES` de ellas. */
  @Input() carrying = 0;
  /** La carrera acaba en una puerta (un nivel): el perrito corre hasta ella y se para, en vez de salirse de la pantalla. */
  @Input() door = false;
  /** Los poderes que lleva el perrito, que se ven en su aspecto. */
  @Input() gear: readonly RunnerPowerId[] = [];
  /** El pelaje del perrito. */
  @Input() skin = DEFAULT_SKIN;
  /** El personaje de `pack.json` que corre en lugar del perrito; `null`, el perrito. */
  @Input() character: string | null = null;
  /** Las reglas con esos poderes. */
  @Input() mods: RunnerModifiers = BASE_MODIFIERS;
  /** Ancho máximo del lienzo en px; en escritorio un tablero de 1000 px sería exagerado. */
  @Input() maxWidth = 720;
  /**
   * Zona que recoge los toques. Por defecto el propio lienzo; en el móvil conviene toda la zona
   * de juego, porque el pulgar está en la parte baja de la pantalla.
   */
  @Input() tapZone: HTMLElement | null = null;
  /**
   * La caja de alto fijo en la que tiene que caber (la zona de juego): si a lo alto no cabe, el lienzo se enseña más pequeño
   * en vez de que la pantalla haga scroll. `fitBelow`: lo que hay que dejar libre debajo de él (px).
   */
  @Input() fitIn: HTMLElement | null = null;
  @Input() fitBelow = 0;

  /** La pausa de la carrera: se congela en el fotograma en que está y, al seguir, sigue justo desde ahí (sin un salto de tiempo). */
  @Input()
  set paused(value: boolean) {
    if (value === this.pausedNow) return;
    this.pausedNow = value;
    if (value) {
      cancelAnimationFrame(this.frameRequest);
      this.frameRequest = 0;
    } else if (this.renderer && this.state && this.state.phase !== 'done' && !this.destroyed) {
      this.zone.runOutsideAngular(() => {
        this.lastTime = performance.now();
        this.frameRequest = requestAnimationFrame((now) => this.frame(now));
      });
    }
  }
  get paused(): boolean {
    return this.pausedNow;
  }

  @Output() runnerEvent = new EventEmitter<RunnerEventName>();
  @Output() progress = new EventEmitter<RunnerProgress>();
  @Output() finished = new EventEmitter<RunnerStats>();
  /** La carrera empieza a correr de verdad (ya hay dibujos): la música de la carrera arranca aquí. */
  @Output() started = new EventEmitter<void>();
  /** Los assets no se pudieron cargar: la pantalla pasa directo al ejercicio. */
  @Output() failed = new EventEmitter<void>();

  private state!: RunnerState;

  /** Lo recorrido por el suelo (px lógicos): el subsuelo de debajo (`RunnerUndergroundComponent`) se desplaza con él. */
  get distance(): number {
    return this.state?.distance ?? 0;
  }

  /** Cuántos px de pantalla ocupa cada px lógico (0 hasta que se mide): el subsuelo de debajo usa la misma. */
  displayScale = 0;

  private renderer: RunnerRenderer | null = null;
  private frameRequest = 0;
  private lastTime = 0;
  private accumulator = 0;
  private destroyed = false;
  /** En pausa el bucle se para (el último dibujo se queda) y los toques no hacen saltar. */
  private pausedNow = false;
  /** El personaje murió (cayó a un vacío o lo tumbó el jefe): la carrera ya no avanza; solo se anima su caída hasta la tarjeta. */
  private dead = false;
  private resizeObserver?: ResizeObserver;
  private zoneElement: HTMLElement | null = null;

  private readonly onKeyDown = (event: KeyboardEvent) => this.handleKeyDown(event);

  async ngAfterViewInit(): Promise<void> {
    let sprites;
    let pieces;
    let backdrop: RunnerZoneBackdrop | null;
    let kit: RunnerLevelKit | null;
    let character: ReadonlyMap<string, RunnerSprite> | null;
    let bossKit: ReadonlyMap<string, RunnerSprite> | null;
    try {
      // Con un tiempo máximo: si los dibujos se quedan colgados, la pantalla pasa al ejercicio en vez de quedarse en blanco
      [sprites, pieces, backdrop, kit, character, bossKit] = await withTimeout(
        Promise.all([
          this.spritesService.load(),
          this.piecesService.load(),
          this.loadBackdrop(),
          this.loadLevelKit(),
          this.character ? this.spritesService.loadCharacter(this.character) : null,
          this.levelBoss ? this.spritesService.loadBoss(this.levelBoss) : null,
        ]),
        ASSETS_TIMEOUT_MS
      );
    } catch (error) {
      console.error('Chess Runner: no se cargaron los sprites ni las piezas', error);
      if (!this.destroyed) {
        this.zone.run(() => this.failed.emit());
      }
      return;
    }
    if (this.destroyed) {
      return;
    }

    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      this.zone.run(() => this.failed.emit());
      return;
    }

    const width = this.layout();
    // En las batallas con un jefe o con el Rey no sale la botella de leche
    this.dead = false;
    this.state = createRun(this.sequence, width, this.difficulty, this.mods, this.door ? 'door' : 'exit', !this.levelBoss);
    this.renderer = new RunnerRenderer(ctx, new Map([...withFloor(withSkin(sprites, this.skin), this.piecesService.floor), ...(character ?? [])]), pieces.images, width);
    this.renderer.world = this.world;
    this.renderer.backdrop = backdrop;
    this.renderer.kit = kit;
    this.renderer.bossKit = bossKit;
    this.renderer.bossArmor = this.bossArmor;
    this.renderer.gear = this.gear;
    this.renderer.boss = this.boss;
    this.renderer.zone = this.levelZone;
    this.zone.run(() => {
      this.progress.emit(this.currentProgress());
      this.started.emit();
    });

    this.zoneElement = this.tapZone ?? canvas;
    const zoneElement = this.zoneElement;
    this.zone.runOutsideAngular(() => {
      zoneElement.addEventListener('pointerdown', this.pointerDown);
      window.addEventListener('keydown', this.onKeyDown);
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(() => this.onResize());
        this.resizeObserver.observe(this.host.nativeElement);
        if (this.fitIn) {
          this.resizeObserver.observe(this.fitIn);
        }
      }
      // Si se pausó mientras cargaba, el bucle arranca al seguir
      this.renderer?.draw(this.state);
      if (this.pausedNow) return;
      this.lastTime = performance.now();
      this.frameRequest = requestAnimationFrame((now) => this.frame(now));
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameRequest);
    this.resizeObserver?.disconnect();
    const zoneElement = this.zoneElement;
    zoneElement?.removeEventListener('pointerdown', this.pointerDown);
    window.removeEventListener('keydown', this.onKeyDown);
  }

  /**
   * El fondo de la zona del capítulo (solo sus capas); nunca falla ni se hace esperar más de la cuenta: sin él, `null` y el
   * escenario de siempre.
   */
  private loadBackdrop(): Promise<RunnerZoneBackdrop | null> {
    return withTimeout(
      Promise.resolve().then(() => this.spritesService.loadZoneForChapter(this.chapter, CHAPTERS.length)),
      BACKDROP_TIMEOUT_MS
    ).catch(() => null);
  }

  /** Las piezas de nivel de la zona; como el fondo, nunca falla ni se hace esperar: sin ellas, `null` y unas formas sencillas. */
  private loadLevelKit(): Promise<RunnerLevelKit | null> {
    if (this.levelZone === null) {
      return Promise.resolve(null);
    }
    const zone = this.levelZone;
    return withTimeout(Promise.resolve().then(() => this.spritesService.loadLevelKit(zone)), BACKDROP_TIMEOUT_MS).catch(() => null);
  }

  // ------------------------------------------------------------------ tamaño

  /** Fija el tamaño del lienzo (escala entera) y devuelve el ancho lógico. */
  private layout(): number {
    const canvas = this.canvasRef.nativeElement;
    const available = Math.min(this.host.nativeElement.clientWidth || 360, this.maxWidth);
    const scale = runnerScale(available);
    const width = logicalWidth(available);
    // Para que el píxel siga siendo cuadrado y nítido en pantallas de alta densidad
    const density = Math.max(1, Math.round(window.devicePixelRatio || 1));

    // Se dibuja a la escala entera y, si a lo alto no cabe, se enseña más pequeño (el navegador lo reduce sin suavizar)
    const shown = fitScale(scale, this.room(), RUNNER_CANVAS_HEIGHT);
    this.displayScale = shown;

    canvas.style.width = `${width * shown}px`;
    canvas.style.height = `${RUNNER_CANVAS_HEIGHT * shown}px`;
    canvas.width = width * scale * density;
    canvas.height = RUNNER_CANVAS_HEIGHT * scale * density;
    const ctx = canvas.getContext('2d');
    ctx?.setTransform(scale * density, 0, 0, scale * density, 0, 0);
    return width;
  }

  /**
   * Cuánto alto le queda al lienzo en `fitIn` (`null` sin caja): el de la caja menos lo que va encima de él y `fitBelow`. Lo de
   * encima se mide desde el primer elemento de la caja y no desde su borde, porque la zona centra su contenido y ese
   * desplazamiento depende del propio lienzo.
   */
  private room(): number | null {
    const box = this.fitIn;
    if (!box || !box.clientHeight) {
      return null;
    }
    const style = getComputedStyle(box);
    const first = box.firstElementChild ?? box;
    const above = this.host.nativeElement.getBoundingClientRect().top - first.getBoundingClientRect().top;
    return box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - above - this.fitBelow;
  }

  private onResize(): void {
    if (!this.renderer || !this.state) {
      return;
    }
    const width = this.layout();
    if (width !== this.state.width) {
      this.state = { ...this.state, width };
      this.renderer.resize(width);
    }
  }

  // ------------------------------------------------------------------- bucle

  private frame(now: number): void {
    if (this.destroyed || this.pausedNow) {
      return;
    }
    this.accumulator += Math.min((now - this.lastTime) / 1000, MAX_FRAME);
    this.lastTime = now;

    const collected: RunnerEventName[] = [];
    let progressed = false;
    let finishedNow = false;
    const metersBefore = metersOf(this.state);

    while (this.accumulator >= STEP && this.state.phase !== 'done') {
      if (this.dead) {
        // Murió: el mundo se queda quieto y solo corre el reloj (su caída, el polvo y las galletas que salieron volando)
        this.state = { ...this.state, time: this.state.time + STEP };
        this.accumulator -= STEP;
        continue;
      }
      const { state, events } = stepRun(this.state, STEP);
      this.state = state;
      this.accumulator -= STEP;

      if (events.landed) {
        collected.push('landed');
        this.renderer?.addFx('dust', state.dog.x, 0, state.time);
      }
      if (events.sprung) {
        // La seta lanza: una chispa y polvo a sus pies, y su «boing»
        collected.push('spring');
        this.renderer?.addFx('dust', state.dog.x, 0, state.time);
        this.renderer?.addFx('spark', state.dog.x, 10, state.time);
      }
      if (events.doubleJumped) {
        // Una chispa en el aire marca el segundo impulso
        collected.push('doubleJump');
        this.renderer?.addFx('spark', state.dog.x, state.dog.y, state.time);
      }
      if (events.cookies > 0) {
        collected.push('cookie');
        progressed = true;
      }
      if (events.cleared.length > 0) {
        collected.push('cleared');
        progressed = true;
        // Una chispa sobre cada pieza que se acaba de dejar atrás
        for (const obstacle of events.cleared) {
          this.renderer?.addFx(
            'spark',
            obstacle.x + obstacle.width / 2,
            obstacle.y + obstacle.height + 4,
            state.time
          );
        }
      }
      if (events.perfect.length > 0) {
        collected.push('perfect');
        progressed = true;
        for (const obstacle of events.perfect) {
          this.renderer?.addPopup(this.transloco.translate('CHESS_RUNNER.popup.perfect', { count: PERFECT_COOKIES }), state.dog.x, state.dog.y + 34, state.time, '#7dffa0');
          this.renderer?.addFx('spark', obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height + 6, state.time);
        }
      }
      if (events.stomped) {
        // Pisó un caparazón: lo rompe con una chispa, rebota y caen sus galletas
        collected.push('stomp');
        progressed = true;
        this.renderer?.addPopup(`+${STOMP_COOKIES}`, state.dog.x, state.dog.y + 30, state.time, '#ffd24a');
        this.renderer?.addFx('spark', events.stomped.x + 8, events.stomped.y + 8, state.time);
        this.renderer?.addFx('dust', events.stomped.x + 8, 0, state.time);
      }
      if (events.starTaken) {
        collected.push('star');
        progressed = true;
        this.renderer?.addPopup(this.transloco.translate('CHESS_RUNNER.popup.star'), state.dog.x, state.dog.y + 40, state.time, '#ffd24a');
        this.renderer?.addFx('spark', state.dog.x, state.dog.y + 14, state.time);
      }
      if (events.smashed.length > 0) {
        collected.push('smash');
        progressed = true;
        for (const obstacle of events.smashed) {
          // Lo que vale la pieza arrollada, en galletas, sobre ella
          this.renderer?.addPopup(`+${smashCookies(obstacle.kind, obstacle.count)}`, obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height + 12, state.time, '#ffd24a');
          const x = obstacle.x + obstacle.width / 2;
          this.renderer?.addFx('spark', x, obstacle.y + obstacle.height / 2, state.time);
          this.renderer?.burst(3, x, obstacle.y + obstacle.height, state.time);
        }
      }
      if (events.starEnded) {
        collected.push('starEnd');
      }
      if (events.shielded) {
        // El escudo se rompe con una chispa y un golpe sordo
        collected.push('shield');
        progressed = true;
        this.renderer?.addFx('spark', state.dog.x + 6, state.dog.y + 12, state.time);
      }
      if (events.fell) {
        // Caer a un vacío es morir: el mundo se para y el personaje cae por el hueco (la página cobra galletas y repite el tramo)
        collected.push('fell');
        progressed = true;
        this.dead = true;
        this.renderer?.addFx('dust', events.fell.x + events.fell.width / 2, 0, state.time);
        this.renderer?.die('hole', state.time, events.fell);
        this.renderer?.burst(Math.min(this.carrying, SCATTER_COOKIES), state.dog.x, state.dog.y + 18, state.time);
      }
      if (events.knocked) {
        // Lo del jefe tumba al personaje: un golpe con chispas y las galletas que llevaba por el aire
        collected.push('knocked');
        progressed = true;
        this.dead = true;
        this.renderer?.die('hit', state.time);
        this.renderer?.addFx('spark', state.dog.x + 4, state.dog.y + 14, state.time);
        this.renderer?.addFx('dust', state.dog.x, state.dog.y, state.time);
        this.renderer?.burst(Math.min(this.carrying, 12), state.dog.x, state.dog.y + 18, state.time);
      }
      if (events.struck) {
        collected.push('stumble');
        progressed = true;
        this.renderer?.addFx('dust', state.dog.x, state.dog.y, state.time);
        this.renderer?.burst(Math.min(this.carrying, SCATTER_COOKIES), state.dog.x, state.dog.y + 18, state.time);
      }
      if (events.stumbled) {
        collected.push('stumble');
        progressed = true;
        this.renderer?.addFx('dust', state.dog.x, 0, state.time);
        // Las galletas que llevaba salen despedidas
        this.renderer?.burst(Math.min(this.carrying, SCATTER_COOKIES), state.dog.x, state.dog.y + 18, state.time);
      }
      if (events.finishing) collected.push('finishing');
      if (events.done) finishedNow = true;
    }

    this.renderer?.draw(this.state);

    // Los metros suben a cada poco: se avisa al cambiar de metro, no en cada fotograma
    if (metersOf(this.state) !== metersBefore) {
      progressed = true;
    }
    if (collected.length > 0 || progressed || finishedNow) {
      this.zone.run(() => {
        // Primero el avance: al reaccionar a un choque la pantalla ya sabe cuántos metros llevaba
        if (progressed) {
          this.progress.emit(this.currentProgress());
        }
        collected.forEach((name) => this.runnerEvent.emit(name));
        if (finishedNow) {
          this.finished.emit(runnerStats(this.state));
        }
      });
    }

    if (this.state.phase !== 'done') {
      this.frameRequest = requestAnimationFrame((time) => this.frame(time));
    }
  }

  private currentProgress(): RunnerProgress {
    return {
      cleared: this.state.cleared,
      total: this.state.total,
      stumbles: this.state.stumbles,
      combo: this.state.combo,
      meters: metersOf(this.state),
      cookies: this.state.cookies,
      perfects: this.state.perfects,
      bestCombo: this.state.bestCombo,
      stars: this.state.starsTaken,
    };
  }

  // ---------------------------------------------------------------- entrada

  /** Un toque: el perrito salta (y suena, si despegó). */
  private jump(): void {
    if (!this.state || this.pausedNow || this.dead) {
      return;
    }
    const result = jump(this.state);
    this.state = result.state;
    if (result.jumped) {
      if (result.double) {
        this.renderer?.addFx('spark', this.state.dog.x, this.state.dog.y, this.state.time);
      } else {
        // Polvo al despegar
        this.renderer?.addFx('dust', this.state.dog.x, 0, this.state.time);
      }
      this.zone.run(() => this.runnerEvent.emit(result.double ? 'doubleJump' : 'jump'));
    }
  }

  private readonly pointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    // Los botones de la pantalla (saltar la carrera, salir) siguen siendo botones
    if ((event.target as HTMLElement | null)?.closest('button, a, [role="button"]')) {
      return;
    }
    event.preventDefault();
    this.jump();
  };

  private handleKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) {
      return;
    }
    if (!isJumpKey(event.key)) {
      return;
    }
    // Espacio y las flechas desplazarían la página
    event.preventDefault();
    if (!event.repeat) {
      this.jump();
    }
  }
}
