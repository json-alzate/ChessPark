import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { PackAssetsService } from '../../services/pack-assets.service';
import { RunnerLeaderComponent } from '../runner-leader/runner-leader.component';

/** Medidas de `map-cage-big.png` (`nodes.cageBig` de `map.json`): cerrada, abriéndose dos cuadros y abierta. */
const CAGE_W = 84;
const CAGE_H = 72;
const CAGE_FRAMES = 4;

/**
 * La jaula grande de un rescate: quien está dentro espera tras los barrotes, la jaula se abre sola una vez (por CSS, a saltos) y da
 * un brinco al quedar libre. Solo pinta. Con menos movimiento se enseña ya abierta.
 */
@Component({
  selector: 'app-runner-cage',
  standalone: true,
  imports: [RunnerLeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block', 'aria-hidden': 'true' },
  styles: `
    .cage {
      position: relative;
      image-rendering: pixelated;
      background-repeat: no-repeat;
      animation: cage-open 900ms steps(3) 300ms forwards;
    }
    @keyframes cage-open {
      to {
        background-position-x: calc(var(--cage-w) * -3);
      }
    }
    .inside {
      position: absolute;
      inset: 14px 10px 10px;
      /* Nada asoma por los lados de la jaula (dos apretados, o un personaje ancho); arriba queda sitio para el brinco */
      clip-path: inset(-16px 0 0);
    }
    /* Brinca quien sale, no el fondo que tiene detrás */
    .inside app-runner-leader {
      animation: cage-hop 500ms ease-out 1200ms;
    }
    @keyframes cage-hop {
      40% {
        transform: translateY(-12px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .cage {
        animation: none;
        background-position-x: calc(var(--cage-w) * -3);
      }
      .inside app-runner-leader {
        animation: none;
      }
    }
  `,
  template: `
    <!-- Detrás de los barrotes, con el fondo suave de siempre: sin él, el pelaje oscuro se funde con la tarjeta -->
    <div class="inside flex items-end justify-center rounded-lg bg-base-content/10">
      @for (id of ids; track id) {
      <!-- Dos en la misma jaula caben apretados: las tiras traen aire a los lados -->
      <app-runner-leader class="!bg-transparent !p-0" [class.-mx-6]="ids.length > 1" [characterId]="id + '_monstruo'" [zoom]="2" data-testid="rescued"></app-runner-leader>
      }
    </div>
    <div class="cage" data-testid="rescue-cage" [style.--cage-w.px]="width" [style.width.px]="width" [style.height.px]="height"
      [style.background-image]="image" [style.background-size]="size"></div>
  `,
})
export class RunnerCageComponent {
  @Input({ required: true }) ids: readonly string[] = [];

  readonly width = CAGE_W * 2;
  readonly height = CAGE_H * 2;
  readonly image = `url("${PackAssetsService.url(PackAssetsService.MAP_BASE, 'map-cage-big.png')}")`;
  readonly size = `${CAGE_W * 2 * CAGE_FRAMES}px ${CAGE_H * 2}px`;
}
