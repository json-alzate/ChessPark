import {
  AfterViewInit,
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
import { RunnerPiecesService } from '../../services/runner-pieces.service';
import { RunnerSprite, RunnerSpritesService, RunnerZoneBackdrop } from '../../services/runner-sprites.service';
import { StoryScene } from '../../story/story-scenes';
import { logicalWidth, runnerScale } from '../../utils/runner-input.util';
import { withTimeout } from '../../utils/runner-timeout.util';

/** Ancho máximo del lienzo en px (el mismo que el de la carrera). */
const MAX_WIDTH = 720;
/** Lo más que se espera a los dibujos: si no llegan, la escena se salta (`failed`) en vez de dejar la pantalla vacía. */
const ASSETS_TIMEOUT_MS = 6_000;
/** Lo más que se espera al fondo de la zona: si no llega, la escena va con el escenario de siempre. */
const BACKDROP_TIMEOUT_MS = 4_000;

/**
 * El capítulo cuya zona del mapa se ve detrás de la escena: el suyo (la intro y la victoria); el prólogo, en la primera zona
 * (el bosque de casa) y el epílogo, en la última (la guarida del Rey).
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
  private spritesService = inject(RunnerSpritesService);
  private piecesService = inject(RunnerPiecesService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  @Input({ required: true }) scene!: StoryScene;
  /** El pelaje del perrito. */
  @Input() skin = DEFAULT_SKIN;
  /** Quien protagoniza la escena, si no es el perrito (`<id>_monstruo`). */
  @Input() character: string | null = null;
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
    // la escena puede cambiar mientras carga: el fondo es el de la escena que se pidió, y si cambió, `play` pide el suyo
    const firstScene = this.scene;
    try {
      [sprites, pieces, backdrop, character] = await withTimeout(
        Promise.all([this.spritesService.load(), this.piecesService.load(), this.loadBackdrop(firstScene), this.character ? this.spritesService.loadCharacter(this.character) : null]),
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

    const available = Math.min(this.host.nativeElement.clientWidth || 360, MAX_WIDTH);
    const scale = runnerScale(available);
    const width = logicalWidth(available);
    const density = Math.max(1, Math.round(window.devicePixelRatio || 1));
    canvas.style.width = `${width * scale}px`;
    canvas.style.height = `${RUNNER_CANVAS_HEIGHT * scale}px`;
    canvas.width = width * scale * density;
    canvas.height = RUNNER_CANVAS_HEIGHT * scale * density;
    ctx.setTransform(scale * density, 0, 0, scale * density, 0, 0);
    const assets: StageAssets = { sprites: new Map([...withSkin(sprites, this.skin), ...(character ?? [])]), pieces: pieces.images, backdrop, character: !!character };
    let backdropChapter = sceneChapter(firstScene);
    this.loading = false;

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
        cancelAnimationFrame(this.frameRequest);
        this.done = false;
        this.startedAt = performance.now();
        this.frameRequest = requestAnimationFrame(tick);
      });
    this.play();
  }

  /** El fondo de la zona de la escena; nunca falla ni se hace esperar más de `BACKDROP_TIMEOUT_MS`: sin él, `null`. */
  private loadBackdrop(scene: StoryScene): Promise<RunnerZoneBackdrop | null> {
    return withTimeout(
      Promise.resolve().then(() => this.spritesService.loadZoneForChapter(sceneChapter(scene), CHAPTERS.length)),
      BACKDROP_TIMEOUT_MS
    ).catch(() => null);
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameRequest);
  }
}
