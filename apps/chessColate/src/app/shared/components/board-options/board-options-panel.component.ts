import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { volumeHighOutline, volumeMuteOutline } from 'ionicons/icons';

import { SoundSettingsService } from '@core/app/sound-settings.service';
import { AppearancePickerComponent } from '@shared/components/appearance-picker/appearance-picker.component';

addIcons({ volumeHighOutline, volumeMuteOutline });

/**
 * «Tablero y sonido»: el selector de piezas y tablero (con su tablero de muestra) y el
 * interruptor global de Sonido. Lo usan el modal de `app-board-options-button` y Ajustes (con el tema).
 * Todo se aplica al momento: los tableros abiertos cambian sin recrearse.
 */
@Component({
  selector: 'app-board-options-panel',
  standalone: true,
  imports: [IonIcon, TranslocoPipe, AppearancePickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  template: `
    <app-appearance-picker [tabbed]="true" [showTheme]="showTheme()" />

    <!-- Toda la fila es el interruptor: más fácil de tocar que el toggle solo -->
    <label class="flex min-h-14 cursor-pointer items-center gap-3 rounded-box bg-base-200/60 px-4 py-2">
      <!-- Dos iconos con nombre fijo: con [name] dinámico, dentro del modal el icono salía vacío -->
      @if (sound.enabled()) {
      <ion-icon name="volume-high-outline" class="h-5 w-5 shrink-0 text-base-content/60" aria-hidden="true"></ion-icon>
      } @else {
      <ion-icon name="volume-mute-outline" class="h-5 w-5 shrink-0 text-base-content/60" aria-hidden="true"></ion-icon>
      }
      <span class="min-w-0 flex-1">
        <span class="block font-semibold">{{ 'BOARD_OPTIONS.sound' | transloco }}</span>
        <span class="block text-xs text-base-content/60">{{ 'BOARD_OPTIONS.soundHint' | transloco }}</span>
      </span>
      <input
        type="checkbox"
        class="toggle toggle-primary"
        [checked]="sound.enabled()"
        (change)="sound.setEnabled($any($event.target).checked)"
        data-testid="board-options-sound"
      />
    </label>
  `,
})
export class BoardOptionsPanelComponent {
  readonly sound = inject(SoundSettingsService);

  /** Ajustes también ofrece aquí el tema de toda la app; en el tablero, solo piezas y tablero. */
  readonly showTheme = input(false);
}
