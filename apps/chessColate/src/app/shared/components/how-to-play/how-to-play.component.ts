import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnInit, untracked } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { checkmarkOutline, helpCircle } from 'ionicons/icons';

import { HowToPlayService } from './how-to-play.service';

addIcons({ checkmarkOutline, helpCircle });

/**
 * Tarjeta «Cómo se juega» de un modo: 2–4 pasos cortos y «Entendido».
 *
 * Sale sola la primera vez que se entra al modo y, tras «Entendido», solo vuelve con el botón
 * `<app-how-to-play-button>` (mismo `mode`). En escritorio va en el panel, junto al tablero; en móvil se
 * fija abajo (se ve sin desplazar y tapa solo la parte baja). No bloquea: se puede jugar con ella abierta.
 *
 * ```html
 * <app-how-to-play mode="coordinates" [steps]="['COORDINATES.howTo.s1', 'COORDINATES.howTo.s2']"
 *   [hideAuto]="isPlaying" />
 * ```
 */
@Component({
  selector: 'app-how-to-play',
  standalone: true,
  imports: [IonIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (visible()) {
      <!-- Móvil: fija abajo, para que se vea sin desplazar y tape solo la parte baja de la pantalla.
           Escritorio: en el panel, junto al tablero. -->
      <section
        class="cc-rise fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 max-h-[55vh] overflow-y-auto rounded-2xl border border-primary/25 bg-base-100 p-3 shadow-2xl lg:static lg:inset-auto lg:z-auto lg:max-h-none lg:overflow-visible lg:shadow-sm"
        [attr.id]="'howto-' + mode()"
        [attr.aria-labelledby]="'howto-title-' + mode()"
        [attr.data-testid]="'howto-' + mode()"
      >
        <h3 [id]="'howto-title-' + mode()" class="flex items-center gap-1.5 text-sm font-bold">
          <ion-icon name="help-circle" class="text-lg text-primary" aria-hidden="true"></ion-icon>
          {{ 'HOW_TO_PLAY.title' | transloco }}
        </h3>
        <ol class="mt-2 space-y-1.5">
          @for (step of steps(); track step; let i = $index) {
            <li class="flex items-start gap-2 text-sm leading-snug text-base-content/80">
              <span
                class="mt-px flex size-5 shrink-0 items-center justify-center rounded-md bg-primary/15 text-[11px] font-black text-primary"
                aria-hidden="true"
                >{{ i + 1 }}</span
              >
              <span>{{ step | transloco }}</span>
            </li>
          }
        </ol>
        <div class="mt-2.5 flex items-center justify-between gap-2">
          @if (noteKey()) {
            <p class="flex min-w-0 items-center gap-1.5 text-xs text-base-content/60">
              @if (noteIcon()) {
                <ion-icon [name]="noteIcon()" class="shrink-0" aria-hidden="true"></ion-icon>
              }
              <span>{{ noteKey() | transloco }}</span>
            </p>
          } @else {
            <span></span>
          }
          <button type="button" class="cc-press btn btn-sm btn-primary shrink-0 font-bold" (click)="dismiss()">
            <ion-icon name="checkmark-outline" aria-hidden="true"></ion-icon>
            {{ 'HOW_TO_PLAY.gotIt' | transloco }}
          </button>
        </div>
      </section>
    }
  `,
})
export class HowToPlayComponent implements OnInit {
  private readonly howToPlay = inject(HowToPlayService);

  /** Modo: da nombre a la clave de localStorage (`chessColate_howto_<mode>`) y enlaza con su botón. */
  readonly mode = input.required<string>();
  /** Claves de transloco de cada paso (2–4, cortos: «Toca…», no «Haz clic…»). */
  readonly steps = input.required<string[]>();
  /** Línea opcional al pie (p. ej. «El reloj empieza con tu primer salto»). */
  readonly noteKey = input<string>();
  readonly noteIcon = input<string>();
  /** Esconde la tarjeta que salió sola (p. ej. mientras se juega); la abierta con el botón se queda. */
  readonly hideAuto = input(false);

  readonly visible = computed(() => this.howToPlay.isVisible(this.mode()));

  constructor() {
    effect(() => {
      const mode = this.mode();
      const hidden = this.hideAuto();
      untracked(() => this.howToPlay.setAutoHidden(mode, hidden));
    });
  }

  ngOnInit(): void {
    this.howToPlay.register(this.mode());
  }

  dismiss(): void {
    this.howToPlay.dismiss(this.mode());
  }
}
