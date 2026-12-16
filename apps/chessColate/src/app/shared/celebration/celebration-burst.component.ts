import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';

/**
 * El icono de un logro como al pasar de fase en un juego: entra de golpe con un rebote y detrás giran
 * unos destellos. Es la misma pieza que la bandera de «Nivel superado» del Chess Runner.
 *
 * `tone` elige el color del tema (`primary` para metas, `warning` para récords, `success` para
 * completar). Con «reducir movimiento» se queda quieto. El icono se registra donde se usa (`addIcons`).
 */
@Component({
  selector: 'app-celebration-burst',
  standalone: true,
  imports: [IonIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative flex h-36 w-36 shrink-0 items-center justify-center', 'aria-hidden': 'true' },
  template: `
    <span class="burst-rays pointer-events-none absolute inset-0 rounded-full" [style.--burst]="'var(--color-' + tone() + ')'"></span>
    <span
      class="burst-tile relative flex h-24 w-24 items-center justify-center rounded-3xl shadow-lg ring-2"
      [style.--burst]="'var(--color-' + tone() + ')'"
    >
      <ion-icon [name]="icon()" class="h-14 w-14" [style.color]="'var(--color-' + tone() + ')'"></ion-icon>
    </span>
  `,
  styles: `
    .burst-rays {
      background: repeating-conic-gradient(color-mix(in oklab, var(--burst) 30%, transparent) 0deg 12deg, transparent 12deg 30deg);
      mask-image: radial-gradient(circle, black 30%, transparent 70%);
      animation: burst-rays 12s linear infinite;
    }
    .burst-tile {
      background: color-mix(in oklab, var(--burst) 18%, var(--color-base-100));
      --tw-ring-color: color-mix(in oklab, var(--burst) 50%, transparent);
      animation: burst-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    @keyframes burst-rays {
      to {
        transform: rotate(360deg);
      }
    }
    @keyframes burst-pop {
      from {
        opacity: 0;
        transform: scale(0.4) rotate(-10deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .burst-rays,
      .burst-tile {
        animation: none;
      }
    }
  `,
})
export class CelebrationBurstComponent {
  readonly icon = input.required<string>();
  readonly tone = input<'primary' | 'warning' | 'success'>('primary');
}
