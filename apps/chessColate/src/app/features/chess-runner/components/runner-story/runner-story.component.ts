import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  inject,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { CHAPTERS } from '../../campaign/runner-curriculum';
import { RUNNER_CANVAS_HEIGHT } from '../../config/runner.config';
import { drawStage, StageAssets } from '../../rendering/stage';
import { DEFAULT_SKIN, withSkin } from '../../rendering/dog-skins';
import { withFloor } from '../../rendering/runner-floor';
import { RunnerMusicService } from '../../services/runner-music.service';
import { RunnerPiecesService } from '../../services/runner-pieces.service';
import { RunnerSprite, RunnerSpritesService, RunnerZoneBackdrop } from '../../services/runner-sprites.service';
import { StoryScene } from '../../story/story-scenes';
import { fitScale, logicalWidth, runnerScale } from '../../utils/runner-input.util';
import { withTimeout } from '../../utils/runner-timeout.util';

/** Ancho máximo del lienzo en px (el mismo que el de la carrera). */
const MAX_WIDTH = 720;
/** Lo más que se espera a los dibujos: si no llegan, la escena se salta (`failed`) en vez de dejar la pantalla vacía. */
const ASSETS_TIMEOUT_MS = 6_000;
/** Lo más que se espera al fondo de la zona: si no llega, la escena va con el escenario de siempre. */
const BACKDROP_TIMEOUT_MS = 4_000;

/**
 * El capítulo cuya zona del mapa se ve detrás de la escena: el suyo (las de una zona lo traen); el prólogo, en la primera zona
 * (el bosque de casa) y el epílogo antiguo, en la última (la guarida de Antirex).
 */
export function sceneChapter(scene: StoryScene): number {
  return scene.chapter ?? (scene.id === 'epilogue' ? CHAPTERS.length : 0);
}

/**
 * Una escena de la historia: reproduce la animación de `scene` en un lienzo del mismo tamaño que el de la carrera,
 * con el perrito, las piezas del set del usuario y, detrás, el fondo de la zona del mapa de su capítulo (como la carrera que
 * viene después; sin él, el escenario de siempre). No tiene texto. Avisa al terminar (`finished`) y, si
 * no se pueden cargar los dibujos (o tardan más de `ASSETS_TIMEOUT_MS`), con `failed` para que la pantalla siga sin escena.
 * Mientras cargan se ve un spinner. Si la pantalla le cambia la escena (una detrás de otra, sin nada entre medias), la
 * nueva empieza desde el principio y vuelve a avisar al terminar.
 */
@Component({
  selector: 'app-runner-story',
  standalone: true,
  imports: [TranslocoPipe],
  host: { class: 'block w-full' },
  template: `@if (loading) {
    <div class="flex h-48 items-center justify-center" data-testid="story-loading">
      <span class="loading loading-spinner loading-lg text-primary"></span>
    </div>
    }
    <canvas
      #canvas
      class="mx-auto block"
      [class.hidden]="loading"
      style="image-rendering: pixelated"
      data-testid="story-canvas"
      role="img"
      [attr.aria-label]="'CHESS_RUNNER.story.' + scene.id | transloco"
    ></canvas>`,
})
export class RunnerStoryComponent implements AfterViewInit, OnChanges, OnDestroy {
  private zone = inject(NgZone);
  private cdr = inject(ChangeDetectorRef);
  private spritesService = inject(RunnerSpritesService);
  private piecesService = inject(RunnerPiecesService);
  private music = inject(RunnerMusicService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  @Input({ required: true }) scene!: StoryScene;
  /** El pelaje del perrito. */
  @Input() skin = DEFAULT_SKIN;
  /** Quien protagoniza la escena, si no es el perrito (`<id>_monstruo`). */
  @Input() character: string | null = null;
  /**
   * Para que la pantalla no haga scroll: lo que va debajo de la escena (un elemento, que se mide, o px). Con él, la escena se
   * enseña más pequeña si a lo alto no cabe en la ventana; `null`, solo cuenta el ancho.
   */
  @Input() fitBelow: HTMLElement | number | null = null;
  /** El tamaño del píxel, fijo (los cómics: las medias viñetas dibujan igual de grande que las enteras); sin él, el que da el ancho. */
  @Input() pixelScale: number | null = null;
  /** La escena empieza a moverse (ya hay dibujos): lo que va encima, como las palabras de los cómics, cuenta desde aquí. */
  @Output() started = new EventEmitter<void>();
  @Output() finished = new EventEmitter<void>();
  @Output() failed = new EventEmitter<void>();

  /** Los dibujos todavía no han llegado: se ve el spinner. */
  loading = true;

  private frameRequest = 0;
  private startedAt = 0;
  private destroyed = false;
  private done = false;
  /** Empieza (o vuelve a empezar) la escena que toque; existe cuando ya hay dibujos y lienzo. */
  private play: (() => void) | null = null;
  /** Vuelve a medir el lienzo (la ventana cambió de tamaño) y repinta el momento en que va la escena. */
  private relayout: (() => void) | null = null;
  private readonly onWindowResize = () => this.relayout?.();
  /** Lo de debajo cambia de alto (sus imágenes llegan después que la escena): se vuelve a medir. */
  private belowObserver?: ResizeObserver;

  /**
   * Otra escena en el mismo lienzo: empieza desde el principio (sin esto se quedaría la imagen final de la anterior). La
   * primera escena la arranca `ngAfterViewInit`, cuando ya hay dibujos (hasta entonces `play` no existe).
   */
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['scene'] && this.play) {
      this.play();
    }
  }

  async ngAfterViewInit(): Promise<void> {
    let sprites;
    let pieces;
    let backdrop: RunnerZoneBackdrop | null;
    let character: ReadonlyMap<string, RunnerSprite> | null;
    let cast: ReadonlyMap<string, ReadonlyMap<string, RunnerSprite>>;
    let bosses: ReadonlyMap<string, ReadonlyMap<string, RunnerSprite>>;
    // la escena puede cambiar mientras carga: el fondo es el de la escena que se pidió, y si cambió, `play` pide el suyo
    const firstScene = this.scene;
    try {
      [sprites, pieces, backdrop, character, cast, bosses] = await withTimeout(
        Promise.all([
          this.spritesService.load(),
          this.piecesService.load(),
          this.loadBackdrop(firstScene),
          this.character ? this.spritesService.loadCharacter(this.character) : null,
          this.loadCast(firstScene),
          this.loadBosses(firstScene),
        ]),
        ASSETS_TIMEOUT_MS
      );
    } catch (error) {
      console.error('Chess Runner: no se cargaron los dibujos de la escena', error);
      if (!this.destroyed) {
        this.zone.run(() => this.failed.emit());
      }
      return;
    }
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (this.destroyed) {
      return;
    }
    if (!ctx) {
      this.zone.run(() => this.failed.emit());
      return;
    }

    const layout = (): number => {
      const available = Math.min(this.host.nativeElement.clientWidth || 360, MAX_WIDTH);
      const scale = this.pixelScale ?? runnerScale(available);
      const logical = this.pixelScale ? Math.floor(available / this.pixelScale) : logicalWidth(available);
      const density = Math.max(1, Math.round(window.devicePixelRatio || 1));
      // Se dibuja a la escala entera y, si a lo alto no cabe, se enseña más pequeño (el navegador lo reduce sin suavizar)
      const shown = fitScale(scale, this.room(), RUNNER_CANVAS_HEIGHT);
      canvas.style.width = `${logical * shown}px`;
      canvas.style.height = `${RUNNER_CANVAS_HEIGHT * shown}px`;
      canvas.width = logical * scale * density;
      canvas.height = RUNNER_CANVAS_HEIGHT * scale * density;
      ctx.setTransform(scale * density, 0, 0, scale * density, 0, 0);
      return logical;
    };
    let width = layout();
    const assets: StageAssets = { sprites: new Map([...withFloor(withSkin(sprites, this.skin), this.piecesService.floor), ...(character ?? [])]), pieces: pieces.images, backdrop, character: !!character, cast, bosses };
    let backdropChapter = sceneChapter(firstScene);
    this.loading = false;
    // Dentro de un padre OnPush (el Laboratorio) el spinner no se quitaría solo
    this.cdr.markForCheck();

    const tick = (now: number) => {
      if (this.destroyed) {
        return;
      }
      const t = (now - this.startedAt) / 1000;
      drawStage(ctx, assets, width, t, this.scene.frame(Math.min(t, this.scene.duration), width));
      if (t >= this.scene.duration) {
        if (!this.done) {
          this.done = true;
          this.zone.run(() => this.finished.emit());
        }
        // La imagen final se queda: no hace falta seguir pintando
        return;
      }
      this.frameRequest = requestAnimationFrame(tick);
    };
    this.relayout = () => {
      width = layout();
      if (this.done) {
        // La imagen final ya no se repinta sola
        drawStage(ctx, assets, width, this.scene.duration, this.scene.frame(this.scene.duration, width));
      }
    };
    this.zone.runOutsideAngular(() => {
      window.addEventListener('resize', this.onWindowResize);
      if (this.fitBelow instanceof HTMLElement && typeof ResizeObserver !== 'undefined') {
        this.belowObserver = new ResizeObserver(this.onWindowResize);
        this.belowObserver.observe(this.fitBelow);
      }
    });
    this.play = () =>
      this.zone.runOutsideAngular(() => {
        // Otra escena de otro capítulo: su fondo llega enseguida (son pocos KB) y entra mientras la escena sale del negro
        const scene = this.scene;
        if (sceneChapter(scene) !== backdropChapter) {
          backdropChapter = sceneChapter(scene);
          void this.loadBackdrop(scene).then((next) => {
            if (this.scene === scene) assets.backdrop = next;
          });
        }
        // Y sus personajes y jefes, si la anterior no los traía (en el Laboratorio se cambia de escena en el mismo lienzo): entran en
        // cuanto cargan
        const cast = (scene.cast ?? []).filter((id) => !assets.cast?.has(id));
        const bosses = (scene.bosses ?? []).filter((id) => !assets.bosses?.has(id));
        if (cast.length > 0) {
          void this.loadCast({ ...scene, cast }).then((loaded) => (assets.cast = new Map([...(assets.cast ?? []), ...loaded])));
        }
        if (bosses.length > 0) {
          void this.loadBosses({ ...scene, bosses }).then((loaded) => (assets.bosses = new Map([...(assets.bosses ?? []), ...loaded])));
        }
        cancelAnimationFrame(this.frameRequest);
        this.done = false;
        this.startedAt = performance.now();
        // Su banda sonora arranca con el mismo reloj que el dibujo
        this.music.playScene(this, scene.sound);
        this.frameRequest = requestAnimationFrame(tick);
        this.zone.run(() => this.started.emit());
      });
    this.play();
  }

  /**
   * Las tiras de los personajes de la manada que salen en la escena (el prólogo: los diez), con sus animaciones de personalidad;
   * el que no cargue, no sale.
   */
  private async loadCast(scene: StoryScene): Promise<ReadonlyMap<string, ReadonlyMap<string, RunnerSprite>>> {
    const ids = scene.cast ?? [];
    const loaded = await Promise.all(ids.map(async (id) => [id, await this.spritesService.loadCharacter(id, true)] as const));
    return new Map(loaded.filter((entry): entry is readonly [string, ReadonlyMap<string, RunnerSprite>] => entry[1] !== null));
  }

  /** Las tiras de los jefes de la escena (el prólogo: el Rey); el que no cargue, no sale. */
  private async loadBosses(scene: StoryScene): Promise<ReadonlyMap<string, ReadonlyMap<string, RunnerSprite>>> {
    const ids = scene.bosses ?? [];
    const loaded = await Promise.all(ids.map(async (id) => [id, await this.spritesService.loadBoss(id)] as const));
    return new Map(loaded.filter((entry): entry is readonly [string, ReadonlyMap<string, RunnerSprite>] => entry[1] !== null));
  }

  /** El fondo de la zona de la escena; nunca falla ni se hace esperar más de `BACKDROP_TIMEOUT_MS`: sin él, `null`. */
  private loadBackdrop(scene: StoryScene): Promise<RunnerZoneBackdrop | null> {
    return withTimeout(
      Promise.resolve().then(() => this.spritesService.loadZoneForChapter(sceneChapter(scene), CHAPTERS.length)),
      BACKDROP_TIMEOUT_MS
    ).catch(() => null);
  }

  /** Cuánto alto le cabe a la escena en la ventana sin que haga scroll (`null` si no se pidió). */
  private room(): number | null {
    if (this.fitBelow === null) {
      return null;
    }
    const below = typeof this.fitBelow === 'number' ? this.fitBelow : this.fitBelow.offsetHeight;
    return Math.floor(window.innerHeight - this.host.nativeElement.getBoundingClientRect().top - below);
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.music.stopScene(this);
    cancelAnimationFrame(this.frameRequest);
    window.removeEventListener('resize', this.onWindowResize);
    this.belowObserver?.disconnect();
  }
}
