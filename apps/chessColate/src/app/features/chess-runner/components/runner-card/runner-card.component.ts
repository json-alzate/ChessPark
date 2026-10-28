import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { playOutline } from 'ionicons/icons';

import { RunnerPowerId } from '../../campaign/runner-curriculum';
import { powerIconUrl } from '../../rendering/power-icons';

/** Una tarjeta entre escenas: el poder recién ganado. */
export type RunnerCard = { kind: 'power'; power: RunnerPowerId };

/**
 * La tarjeta que se enseña tras la escena de victoria al ganar un poder nuevo: **su icono, su nombre y lo que hace**. Tocarla
 * (o su botón) la cierra (`next`); si la pantalla le da `autoMs`, el botón se va llenando en ese tiempo para que se vea que
 * sigue sola (quien la enseña es quien la cierra al acabar).
 */
@Component({
  selector: 'app-runner-card',
  standalone: true,
  imports: [IonIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  styles: `
    .card-fill {
      animation: card-fill linear forwards;
      transform-origin: left;
    }
    @keyframes card-fill {
      from {
        transform: scaleX(0);
      }
      to {
        transform: scaleX(1);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .card-fill {
        display: none;
      }
    }
  `,
  template: `
<div class="mx-auto flex w-full max-w-md cursor-pointer flex-col items-center gap-5 px-4 py-8 text-center" data-testid="card" (click)="next.emit()">
  <!-- Un poder nuevo: qué es y qué cambia -->
  <div class="power-card-icon flex h-28 w-28 items-center justify-center rounded-3xl bg-primary/15 shadow-lg" data-testid="power-icon">
    <img [src]="powerIcon(card.power)" alt="" class="h-20 w-auto [image-rendering:pixelated]" />
  </div>
  <span class="badge badge-warning badge-lg font-bold">{{ 'CHESS_RUNNER.powers.new' | transloco }}</span>
  <h2 class="text-2xl font-extrabold" data-testid="power-name">{{ 'CHESS_RUNNER.powers.' + card.power + '.name' | transloco }}</h2>
  <p class="text-base font-semibold text-base-content/80" data-testid="power-desc">{{ 'CHESS_RUNNER.powers.' + card.power + '.desc' | transloco }}</p>
  <button class="btn btn-primary btn-lg relative w-full max-w-xs overflow-hidden font-extrabold" (click)="next.emit(); $event.stopPropagation()"
    data-testid="card-continue">
    @if (autoMs > 0) {
    <!-- Se llena mientras la tarjeta espera: al llenarse, sigue sola -->
    <span class="card-fill pointer-events-none absolute inset-0 bg-primary-content/20" [style.animation-duration.ms]="autoMs"
      aria-hidden="true" data-testid="card-auto"></span>
    }
    <ion-icon name="play-outline" class="relative h-6 w-6"></ion-icon>
    <span class="relative">{{ 'CHESS_RUNNER.continue' | transloco }}</span>
  </button>
</div>
  `,
})
export class RunnerCardComponent {
  constructor() {
    addIcons({ playOutline });
  }

  @Input({ required: true }) card!: RunnerCard;
  /** En cuánto sigue sola la tarjeta (para llenar el botón); 0, sin aviso. */
  @Input() autoMs = 0;

  @Output() next = new EventEmitter<void>();

  /** El icono de un poder, ampliado. */
  powerIcon(power: RunnerPowerId): string {
    return powerIconUrl(power, 8);
  }
}
