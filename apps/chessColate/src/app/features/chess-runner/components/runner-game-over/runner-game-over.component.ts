import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { checkmarkCircle, flag, refreshOutline, trendingUp } from 'ionicons/icons';

import { RunnerWardrobeItem } from '../runner-locker/runner-locker.component';
import { RunnerLeaderComponent } from '../runner-leader/runner-leader.component';
import { RunnerQuoteComponent } from '../runner-quote/runner-quote.component';

/** Por qué se acabó la partida y cómo quedó. */
export interface RunnerGameOver {
  /** Cómo se llegó aquí: perdiendo (`hits`, `strikes`) o saliendo a mitad (`quit`). Al entrar se ve la pantalla inicial. */
  reason: 'hits' | 'strikes' | 'quit';
  /** Capítulo (1 a 20) y ronda (1…) en que se quedó. */
  chapter: number;
  round: number;
  /** El ELO del perrito al terminar y lo que ganó (o perdió) en la partida. */
  rating: number;
  ratingGain: number;
  solved: number;
  cookies: number;
}

export type { RunnerWardrobeItem };

/**
 * El final de una partida, como una pantalla de fin de juego: el monstruo que corría (con su «KO» si perdió), por qué acabó, cómo quedó
 * en fichas (nivel del mapa, ELO, retos resueltos y galletas), una frase de ajedrez que rota, «Jugar otra vez» y volver al inicio del Chess Runner (el mapa ya está allí). Sin poderes ni armario.
 */
@Component({
  selector: 'app-runner-game-over',
  standalone: true,
  imports: [IonIcon, TranslocoPipe, RunnerLeaderComponent, RunnerQuoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  styles: `
    /* Centrado en la pantalla bajo la barra de la app, como una pantalla de fin de juego */
    .game-over-screen {
      min-height: calc(100dvh - 64px - env(safe-area-inset-top, 0px));
    }
    .go-hero {
      animation: go-hero 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    @keyframes go-hero {
      from {
        opacity: 0;
        transform: translateY(-30px) rotate(-6deg);
      }
    }
    .go-ko {
      animation: go-ko 0.3s ease-out 0.45s both;
    }
    @keyframes go-ko {
      from {
        opacity: 0;
        transform: scale(2.2);
      }
    }
    /* Las fichas entran una detrás de otra */
    .go-tile {
      animation: go-tile 0.35s ease-out both;
    }
    @keyframes go-tile {
      from {
        opacity: 0;
        transform: translateY(10px) scale(0.92);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .go-hero,
      .go-ko,
      .go-tile {
        animation: none;
      }
    }
  `,
  template: `
<div class="game-over-screen mx-auto flex w-full max-w-md flex-col items-center justify-center gap-5 px-4 py-6 text-center" data-testid="game-over">
  <!-- El monstruo que corría: si perdió, gris y con su «KO»; si salió, tal cual -->
  <div class="go-hero relative flex h-28 w-28 items-center justify-center rounded-3xl ring-2"
    [class.bg-error/15]="lost" [class.ring-error/40]="lost" [class.bg-primary/15]="!lost" [class.ring-primary/40]="!lost">
    <app-runner-leader [characterId]="character + '_monstruo'" [zoom]="2" [class.grayscale]="lost"></app-runner-leader>
    @if (lost) {
    <span class="go-ko absolute -right-3 -top-3 rotate-12 rounded-lg bg-error px-2 py-0.5 text-sm font-black tracking-wider text-error-content shadow-lg" aria-hidden="true">KO</span>
    }
  </div>
  <div class="flex flex-col gap-1">
    <h2 class="text-3xl font-extrabold leading-tight" [class.text-error]="lost" data-testid="game-over-title">{{ 'CHESS_RUNNER.gameOver.title' | transloco }}</h2>
    <p class="text-sm font-semibold text-base-content/70" data-testid="game-over-reason">{{ 'CHESS_RUNNER.gameOver.' + over.reason | transloco }}</p>
  </div>

  <!-- Cómo quedó, en fichas grandes -->
  <dl class="grid w-full grid-cols-2 gap-2 text-center">
    <div class="go-tile flex flex-col items-center gap-0.5 rounded-2xl border border-base-content/10 bg-base-100 px-2 py-3" style="animation-delay: 150ms">
      <dt class="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-base-content/60">
        <ion-icon name="flag" class="h-3.5 w-3.5 text-primary" aria-hidden="true"></ion-icon>{{ 'CHESS_RUNNER.gameOver.point' | transloco }}
      </dt>
      <dd class="flex items-baseline gap-1 text-2xl font-black tabular-nums leading-tight">
        <span data-testid="game-over-level">{{ over.chapter }}</span><span class="text-sm font-bold text-base-content/60">/{{ chapterCount }}</span>
        @if (over.round > 1) {
        <span class="badge badge-warning badge-sm font-bold" data-testid="game-over-round">{{ 'CHESS_RUNNER.round' | transloco: { count: over.round } }}</span>
        }
      </dd>
    </div>
    <div class="go-tile flex flex-col items-center gap-0.5 rounded-2xl border border-base-content/10 bg-base-100 px-2 py-3" style="animation-delay: 250ms">
      <dt class="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-base-content/60">
        <ion-icon name="trending-up" class="h-3.5 w-3.5" style="color: #bf811c" aria-hidden="true"></ion-icon>{{ 'CHESS_RUNNER.rating' | transloco }}
      </dt>
      <dd class="flex items-baseline gap-1 text-2xl font-black tabular-nums leading-tight">
        <span style="color: #bf811c" data-testid="game-over-rating">{{ over.rating }}</span>
        @if (over.ratingGain !== 0) {
        <span class="text-sm font-bold" [class.text-success]="over.ratingGain > 0" [class.text-error]="over.ratingGain < 0" data-testid="game-over-rating-gain">{{ over.ratingGain > 0 ? '+' : '' }}{{ over.ratingGain }}</span>
        }
      </dd>
    </div>
    <div class="go-tile flex flex-col items-center gap-0.5 rounded-2xl border border-base-content/10 bg-base-100 px-2 py-3" style="animation-delay: 350ms">
      <dt class="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-base-content/60">
        <ion-icon name="checkmark-circle" class="h-3.5 w-3.5 text-success" aria-hidden="true"></ion-icon>{{ 'CHESS_RUNNER.gameOver.solved' | transloco }}
      </dt>
      <dd class="text-2xl font-black tabular-nums leading-tight" data-testid="game-over-solved">{{ over.solved }}</dd>
    </div>
    <div class="go-tile flex flex-col items-center gap-0.5 rounded-2xl border border-base-content/10 bg-base-100 px-2 py-3" style="animation-delay: 450ms">
      <dt class="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-base-content/60">
        <img src="assets/images/cookie-logo.png" alt="" width="16" height="12" class="[image-rendering:pixelated]" />{{ 'CHESS_RUNNER.gameOver.cookies' | transloco }}
      </dt>
      <dd class="text-2xl font-black tabular-nums leading-tight text-warning" data-testid="game-over-cookies">{{ over.cookies }}</dd>
    </div>
  </dl>

  <!-- Una frase de ajedrez para volver con ganas -->
  <app-runner-quote></app-runner-quote>

  <div class="flex w-full flex-col gap-2">
    <button class="btn btn-primary btn-lg w-full font-extrabold" (click)="again.emit()" data-testid="play-again">
      <ion-icon name="refresh-outline" class="h-6 w-6"></ion-icon>
      <span>{{ 'CHESS_RUNNER.gameOver.again' | transloco }}</span>
    </button>
    <button class="btn btn-ghost font-bold" (click)="exit.emit()" data-testid="game-over-exit">{{ 'CHESS_RUNNER.gameOver.toStart' | transloco }}</button>
  </div>
</div>
  `,
})
export class RunnerGameOverComponent {
  constructor() {
    addIcons({ checkmarkCircle, flag, refreshOutline, trendingUp });
  }

  @Input({ required: true }) over!: RunnerGameOver;
  /** El personaje que corría (su monstruo encabeza la pantalla). */
  @Input() character = 'choco';
  /** Cuántos puntos tiene el mapa. */
  @Input() chapterCount = 0;

  @Output() again = new EventEmitter<void>();

  /** Perdió (sin corazones o con tres fallos): el monstruo sale gris y con su «KO»; si salió, no. */
  get lost(): boolean {
    return this.over.reason !== 'quit';
  }
  /** Volver a la pantalla inicial del Chess Runner. */
  @Output() exit = new EventEmitter<void>();
}
