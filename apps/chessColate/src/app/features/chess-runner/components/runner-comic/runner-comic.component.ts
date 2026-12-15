import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { arrowBackOutline, brushOutline, chevronBackOutline, chevronForwardOutline, lockClosedOutline, mapOutline, timeOutline } from 'ionicons/icons';

import { Comic, ComicPage, ComicPanel, isDraft } from '../../comics/runner-comics';
import { LEVELS } from '../../levels/runner-levels';
import { StoryScene } from '../../story/story-scenes';
import { RunnerStoryComponent } from '../runner-story/runner-story.component';

/** Una viñeta lista para enseñar: su escena (nueva cada vez que se abre la página) y dónde va cada bocadillo. */
interface PanelView {
  scene: StoryScene;
  panel: ComicPanel;
  /** Dónde va cada bocadillo y su colita (ver `sayPlace`). */
  says: SayPlace[];
}

/**
 * Un bocadillo pegado al lado de quien habla (a la izquierda, a la derecha o centrado) para que nunca se salga de la viñeta; su colita
 * apunta a `x` en unidades del ancho de la viñeta (`cqw`).
 */
interface SayPlace {
  left: string | null;
  right: string | null;
  shift: string;
  tailLeft: string | null;
  tailRight: string | null;
}

function sayPlace(x: number): SayPlace {
  const at = x * 100;
  if (at < 40) {
    return { left: '3%', right: null, shift: '0%', tailLeft: `calc(${(at - 3).toFixed(1)}cqw)`, tailRight: null };
  }
  if (at > 60) {
    return { left: null, right: '3%', shift: '0%', tailLeft: null, tailRight: `calc(${(97 - at).toFixed(1)}cqw)` };
  }
  return { left: `${at}%`, right: null, shift: '-50%', tailLeft: '50%', tailRight: null };
}

/**
 * El lector del **cómic de la manada** (`comics/runner-comics.ts`): una página cada vez, con sus viñetas como en un cómic (enteras o
 * medias, dos en fila). Cada viñeta se mueve cuando aparece en pantalla (`@defer on viewport`) y encima saltan sus bocadillos,
 * onomatopeyas y la cartela del narrador; los recuerdos se ven en sepia. Arriba, dónde vive la página en el mapa. Una página con candado
 * enseña su primera viñeta a oscuras y dónde se abre. Avisa de cada página que se lee (`read`); no guarda nada.
 */
@Component({
  selector: 'app-runner-comic',
  standalone: true,
  imports: [IonIcon, TranslocoPipe, RunnerStoryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  styles: `
    .comic-sfx {
      position: absolute;
      z-index: 2;
      font-size: 1.8rem;
      font-weight: 900;
      line-height: 1;
      white-space: nowrap;
      color: #ffd23f;
      -webkit-text-stroke: 2px #1b1b1b;
      paint-order: stroke fill;
      text-shadow: 3px 3px 0 #1b1b1b;
      opacity: 0;
      pointer-events: none;
      transform: translateX(-50%) rotate(var(--tilt)) scale(0.2);
    }
    .comic-sfx.small {
      font-size: 1rem;
      -webkit-text-stroke: 1px #1b1b1b;
      text-shadow: 2px 2px 0 #1b1b1b;
    }
    .comic-say {
      position: absolute;
      z-index: 2;
      width: max-content;
      max-width: 88%;
      text-align: center;
      line-height: 1.15;
      border: 2px solid #1b1b1b;
      border-radius: 1rem;
      background: #fffdf5;
      color: #1b1b1b;
      padding: 0.2rem 0.6rem;
      font-size: 0.9rem;
      font-weight: 800;
      opacity: 0;
      pointer-events: none;
      transform: translateX(var(--shift)) scale(0.5);
    }
    /* La colita sale de debajo del bocadillo y apunta a quien habla (en unidades del ancho de la viñeta) */
    .comic-tail {
      position: absolute;
      top: 100%;
      width: 0;
      height: 0;
      border-left: 6px solid transparent;
      border-right: 6px solid transparent;
      border-top: 10px solid #1b1b1b;
      transform: translateX(-50%);
    }
    .comic-tail.from-right {
      transform: translateX(50%);
    }
    .comic-caption {
      position: absolute;
      z-index: 2;
      left: 0;
      top: 0;
      max-width: 80%;
      border-right: 2px solid #1b1b1b;
      border-bottom: 2px solid #1b1b1b;
      background: #ffe08a;
      color: #1b1b1b;
      padding: 0.15rem 0.5rem;
      font-size: 0.75rem;
      font-weight: 800;
      font-style: italic;
    }
    .comic-go .comic-sfx {
      animation: comic-pop 0.35s cubic-bezier(0.3, 1.6, 0.5, 1) forwards;
      animation-delay: var(--at);
    }
    .comic-go .comic-say {
      animation: comic-say 0.25s ease-out forwards;
      animation-delay: var(--at);
    }
    @keyframes comic-pop {
      to {
        opacity: 1;
        transform: translateX(-50%) rotate(var(--tilt)) scale(1);
      }
    }
    @keyframes comic-say {
      to {
        opacity: 1;
        transform: translateX(var(--shift)) scale(1);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .comic-go .comic-sfx,
      .comic-go .comic-say {
        animation-duration: 0.01s;
      }
    }
  `,
  template: `
<div class="mx-auto flex w-full max-w-[720px] flex-col gap-3 px-3 pb-8 pt-3" data-testid="comic">
  @if (!strip) {
  <header class="flex items-center gap-2">
    <button type="button" class="btn btn-square btn-ghost btn-sm" (click)="back.emit()" [attr.aria-label]="'CHESS_RUNNER.comics.back' | transloco" data-testid="comic-back">
      <ion-icon name="arrow-back-outline" class="h-5 w-5"></ion-icon>
    </button>
    <h2 class="min-w-0 flex-1 truncate text-lg font-extrabold leading-tight" data-testid="comic-title">{{ 'CHESS_RUNNER.comics.title' | transloco }}</h2>
    <span class="text-sm font-bold text-base-content/50" data-testid="comic-page">{{ index + 1 }}/{{ comic.pages.length }}</span>
  </header>
  }

  <div class="flex flex-col gap-0.5">
    <span class="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-base-content/60" data-testid="comic-place">
      <ion-icon name="map-outline" aria-hidden="true"></ion-icon>
      @if (place; as p) {
      {{ p.zone ? ('CHESS_RUNNER.world.zoneNames.' + p.zone | transloco) + ' · ' : '' }}{{ p.key | transloco: p.params }}
      }
    </span>
    <h3 class="text-xl font-extrabold" data-testid="comic-page-title">{{ text('title') | transloco }}</h3>
  </div>

  @if (draft) {
  <!-- Una tira por dibujar: su guion, para revisarlo -->
  <div class="flex flex-col gap-2 rounded-box border-[3px] border-dashed border-base-content/40 bg-base-200 p-4" data-testid="comic-draft">
    <span class="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-base-content/60">
      <ion-icon name="brush-outline" aria-hidden="true"></ion-icon>{{ 'CHESS_RUNNER.comics.draft' | transloco }}
    </span>
    <p class="text-base">{{ text('plan') | transloco }}</p>
  </div>
  } @else if (isOpen) {
  <div class="grid grid-cols-2 gap-2">
  @for (view of views; track view) {
  <figure
    class="relative overflow-hidden rounded-box border-[3px] border-base-content bg-base-300 [container-type:inline-size]"
    [class.col-span-2]="!view.panel.half"
    [class.comic-go]="playing.has($index)"
    data-testid="comic-panel"
  >
    <!-- La viñeta es una franja: se ve el suelo y lo que pasa encima, sin el cielo alto -->
    <div class="flex h-60 flex-col items-center justify-end overflow-hidden" [style.filter]="view.panel.flashback ? 'sepia(0.85) contrast(1.05)' : null">
      @defer (on viewport) {
      <app-runner-story [scene]="view.scene" [pixelScale]="2" (started)="onStarted($index)"></app-runner-story>
      } @placeholder {
      <div class="h-60 w-full"></div>
      }
    </div>
    @if (view.panel.caption; as caption) {
    <span class="comic-caption" data-testid="comic-caption">{{ text(caption) | transloco }}</span>
    } @else if (view.panel.flashback) {
    <span class="absolute left-2 top-2 z-[2] flex h-7 w-7 items-center justify-center rounded-full bg-[#5b3b1a] text-[#f5deb3]" data-testid="comic-flashback">
      <ion-icon name="time-outline" class="h-4 w-4" aria-hidden="true"></ion-icon>
    </span>
    }
    @if (view.panel.sfx; as sfx) {
    <span class="comic-sfx" [class.small]="sfx.size === 'small'" [style.left.%]="(sfx.x ?? 0.5) * 100" [style.top.px]="sfx.y ?? 14" [style.--tilt]="(sfx.tilt ?? -8) + 'deg'" [style.--at]="(sfx.at ?? 0.5) + 's'">{{
      'CHESS_RUNNER.comics.sfx.' + sfx.text | transloco
    }}</span>
    }
    @for (say of view.panel.say ?? []; track $index) {
    @if (view.says[$index]; as place) {
    <span class="comic-say" [style.left]="place.left" [style.right]="place.right" [style.--shift]="place.shift" [style.top.px]="say.y ?? (view.panel.caption ? 30 : 10)" [style.--at]="(say.at ?? 0.5) + 's'" data-testid="comic-say"
      >{{ text(say.text) | transloco }}<span class="comic-tail" [class.from-right]="!!place.tailRight" [style.left]="place.tailLeft" [style.right]="place.tailRight" aria-hidden="true"></span
    ></span>
    }
    }
  </figure>
  }
  </div>
  } @else {
  <!-- Una página que aún no se puede leer: su primera viñeta, a oscuras, y dónde se abre -->
  <figure class="relative overflow-hidden rounded-box border-[3px] border-base-content/60 bg-base-300" data-testid="comic-locked">
    <div class="flex h-60 flex-col items-center justify-end overflow-hidden [filter:brightness(0.18)_blur(1px)]">
      @if (teaser) {
      <app-runner-story [scene]="teaser" [pixelScale]="2"></app-runner-story>
      }
    </div>
    <div class="absolute inset-0 flex flex-col items-center justify-center gap-1 px-4 text-center text-white">
      <ion-icon name="lock-closed-outline" class="h-9 w-9" aria-hidden="true"></ion-icon>
      <p class="font-bold drop-shadow">{{ 'CHESS_RUNNER.comics.lockedAt' | transloco }}</p>
      @if (place; as p) {
      <p class="text-lg font-extrabold drop-shadow">{{ p.zone ? ('CHESS_RUNNER.world.zoneNames.' + p.zone | transloco) + ' · ' : '' }}{{ p.key | transloco: p.params }}</p>
      }
    </div>
  </figure>
  }

  @if (strip) {
  <button type="button" class="btn btn-primary btn-block" (click)="back.emit()" data-testid="comic-continue">{{ 'CHESS_RUNNER.comics.continue' | transloco }}</button>
  } @else {
  <nav class="flex items-center justify-between gap-2">
    <button type="button" class="btn btn-ghost" [disabled]="index === 0" (click)="go(index - 1)" [attr.aria-label]="'CHESS_RUNNER.comics.prev' | transloco" data-testid="comic-prev">
      <ion-icon name="chevron-back-outline" class="h-5 w-5"></ion-icon>
    </button>
    <span class="flex flex-wrap justify-center gap-1" aria-hidden="true">
      @for (p of comic.pages; track $index) {
      <span [class]="dot($index)"></span>
      }
    </span>
    <button type="button" class="btn btn-primary" [disabled]="index >= comic.pages.length - 1" (click)="go(index + 1)" [attr.aria-label]="'CHESS_RUNNER.comics.next' | transloco" data-testid="comic-next">
      <ion-icon name="chevron-forward-outline" class="h-5 w-5"></ion-icon>
    </button>
  </nav>
  }
</div>
  `,
})
export class RunnerComicComponent implements OnChanges {
  constructor() {
    addIcons({ arrowBackOutline, brushOutline, chevronBackOutline, chevronForwardOutline, lockClosedOutline, mapOutline, timeOutline });
  }

  @Input({ required: true }) comic!: Comic;
  /** Qué páginas se pueden leer (una por página). */
  @Input() open: readonly boolean[] = [];
  /** La página con que se abre. */
  @Input() start = 0;
  /** Una tira sola, como sale al terminar su punto: sin cabecera ni flechas, con «¡Seguir!» (que avisa con `back`). */
  @Input() strip = false;

  @Output() back = new EventEmitter<void>();
  /** Se enseñó una página que se puede leer (su índice). */
  @Output() read = new EventEmitter<number>();

  index = 0;
  views: PanelView[] = [];
  /** La primera viñeta de una página con candado, a oscuras. */
  teaser: StoryScene | null = null;
  /** Las viñetas que ya se mueven (sus palabras saltan desde ahí). */
  playing = new Set<number>();

  get page(): ComicPage {
    return this.comic.pages[this.index];
  }

  /** ¿La página aún es solo guion? */
  get draft(): boolean {
    return !!this.page && isDraft(this.page);
  }

  get isOpen(): boolean {
    return this.open[this.index] ?? false;
  }

  /** Dónde sale la página en el mapa: la zona y el punto, o el principio de la historia. */
  get place(): { zone: number | null; key: string; params?: Record<string, unknown> } {
    const point = this.page.point;
    if (!point) return { zone: null, key: 'CHESS_RUNNER.comics.atStart' };
    const level = LEVELS.find((def) => def.id === point);
    return { zone: level?.zone ?? null, key: 'CHESS_RUNNER.comics.point', params: { n: level?.order ?? point } };
  }

  /** El puntito de cada página: la actual, una que se puede leer o una con candado. */
  dot(page: number): string {
    const tone = page === this.index ? 'bg-primary' : this.open[page] ? 'bg-base-content/30' : 'bg-base-content/10';
    return `h-2 w-2 rounded-full ${tone}`;
  }

  text(path: string): string {
    return `CHESS_RUNNER.comics.pages.${this.page.id}.${path}`;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['comic'] || changes['start']) {
      this.go(Math.min(this.start, this.comic.pages.length - 1));
    }
  }

  onStarted(i: number): void {
    this.playing = new Set(this.playing).add(i);
  }

  go(index: number): void {
    this.index = Math.max(0, Math.min(index, this.comic.pages.length - 1));
    this.playing = new Set();
    const readable = this.isOpen;
    // Escenas nuevas: cada viñeta vuelve a moverse al abrir la página
    this.views = readable
      ? this.page.panels.map((panel) => ({
          scene: panel.scene(),
          panel,
          // En media viñeta no cabe de lado: va centrado
          says: (panel.say ?? []).map((say) => sayPlace(panel.half ? 0.5 : say.x ?? 0.5)),
        }))
      : [];
    this.teaser = readable ? null : this.page.panels[0]?.scene() ?? null;
    if (readable) {
      this.read.emit(this.index);
    }
  }
}
