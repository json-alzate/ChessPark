import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { checkmarkCircle, closeCircle, time } from 'ionicons/icons';

/** Cómo se cerró un ejercicio, para el aviso: resuelto, fallado o sin tiempo. */
export type MoveFeedbackResult = 'good' | 'bad' | 'timeOut';

/**
 * El aviso de acierto o fallo de un ejercicio, el mismo en las sesiones y en el entrenamiento continuo
 * del inicio (F1 de la auditoría UX): con el móvil en silencio, el sonido no basta.
 *
 * - `flash`: va encima del tablero (el padre es `relative`). Un borde del color del resultado que se
 *   apaga solo y una píldora en el borde de abajo del tablero; todo dura menos de un segundo, no
 *   captura toques y no hace esperar al ejercicio siguiente. Para repetirlo, el padre lo vuelve a crear.
 * - `inline`: solo la píldora, quieta, para una fila de estado.
 *
 * El tablero en sí rebota (`cc-pop`) o se sacude (`cc-shake`): eso lo pone el padre en su contenedor.
 * Sin texto de castigo: un fallo se nombra como un hecho (GUIA_DE_TONO, «Feedback en la partida»).
 */
@Component({
  selector: 'app-move-feedback',
  standalone: true,
  imports: [IonIcon, NgTemplateOutlet, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': "mode() === 'flash' ? 'mf-flash pointer-events-none absolute inset-x-0 top-0 z-10 block aspect-square' : 'inline-flex'",
    '[attr.data-result]': 'result()',
  },
  template: `
    @if (mode() === 'flash') {
      <span class="mf-ring absolute inset-0" aria-hidden="true"></span>
      @if (label()) {
      <span class="absolute bottom-0 left-1/2 flex -translate-x-1/2 translate-y-1/2 justify-center">
        <ng-container *ngTemplateOutlet="pill"></ng-container>
      </span>
      }
    } @else {
      <ng-container *ngTemplateOutlet="pill"></ng-container>
    }
    <ng-template #pill>
      <span class="mf-pill inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-base-100 px-3 py-1.5 text-sm font-bold shadow-md ring-1" role="status">
        <ion-icon [name]="icon()" class="mf-icon h-5 w-5 shrink-0" aria-hidden="true"></ion-icon>
        <span>{{ textKey() | transloco }}</span>
      </span>
    </ng-template>
  `,
  styles: `
    :host {
      --mf-color: var(--color-success);
    }
    :host([data-result='bad']) {
      --mf-color: var(--color-error);
    }
    :host([data-result='timeOut']) {
      --mf-color: var(--color-warning);
    }
    .mf-icon {
      color: var(--mf-color);
    }
    .mf-pill {
      --tw-ring-color: color-mix(in oklab, var(--mf-color) 45%, transparent);
    }
    .mf-ring {
      box-shadow: inset 0 0 0 4px color-mix(in oklab, var(--mf-color) 70%, transparent),
        inset 0 0 28px color-mix(in oklab, var(--mf-color) 30%, transparent);
      opacity: 0;
      animation: mf-ring 0.75s ease-out forwards;
    }
    :host(.mf-flash) .mf-pill {
      opacity: 0;
      animation: mf-pill 1.1s ease-out forwards;
    }
    @keyframes mf-ring {
      15%,
      60% {
        opacity: 1;
      }
      to {
        opacity: 0;
      }
    }
    @keyframes mf-pill {
      0% {
        opacity: 0;
        transform: translateY(6px) scale(0.9);
      }
      15%,
      75% {
        opacity: 1;
        transform: none;
      }
      to {
        opacity: 0;
        transform: none;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .mf-ring {
        animation: mf-fade 0.75s linear forwards;
      }
      :host(.mf-flash) .mf-pill {
        animation: mf-fade 1.1s linear forwards;
      }
      @keyframes mf-fade {
        0%,
        75% {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }
    }
  `,
})
export class MoveFeedbackComponent {
  readonly result = input.required<MoveFeedbackResult>();
  readonly mode = input<'flash' | 'inline'>('flash');
  /** En `flash`, si lleva la píldora con el texto (sin ella, solo el borde: el texto va en otra parte). */
  readonly label = input(true);

  constructor() {
    addIcons({ checkmarkCircle, closeCircle, time });
  }

  icon(): string {
    const result = this.result();
    return result === 'good' ? 'checkmark-circle' : result === 'timeOut' ? 'time' : 'close-circle';
  }

  textKey(): string {
    return `TRAINING.feedback.${this.result()}`;
  }
}
