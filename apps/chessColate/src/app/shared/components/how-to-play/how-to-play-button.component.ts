import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { helpCircleOutline } from 'ionicons/icons';

import { HowToPlayService } from './how-to-play.service';

addIcons({ helpCircleOutline });

/**
 * Botón pequeño «Cómo se juega» (icono `help-circle-outline`): abre o cierra la tarjeta
 * `<app-how-to-play>` del mismo `mode`. Va en el título o en la barra del juego.
 */
@Component({
  selector: 'app-how-to-play-button',
  standalone: true,
  imports: [IonIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  template: `
    <button
      type="button"
      class="btn btn-circle btn-ghost btn-sm"
      [class.text-primary]="open()"
      (click)="toggle()"
      [attr.aria-label]="'HOW_TO_PLAY.title' | transloco"
      [title]="'HOW_TO_PLAY.title' | transloco"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="'howto-' + mode()"
      [attr.data-testid]="'howto-open-' + mode()"
    >
      <ion-icon name="help-circle-outline" class="text-xl" aria-hidden="true"></ion-icon>
    </button>
  `,
})
export class HowToPlayButtonComponent {
  private readonly howToPlay = inject(HowToPlayService);

  readonly mode = input.required<string>();
  readonly open = computed(() => this.howToPlay.isVisible(this.mode()));

  toggle(): void {
    this.howToPlay.toggle(this.mode());
  }
}
