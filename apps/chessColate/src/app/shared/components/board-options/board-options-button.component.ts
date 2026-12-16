import { ChangeDetectionStrategy, Component, booleanAttribute, inject, input } from '@angular/core';
import { IonIcon, ModalController } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { closeOutline, optionsOutline } from 'ionicons/icons';

import { BoardOptionsPanelComponent } from './board-options-panel.component';

addIcons({ closeOutline, optionsOutline });

/**
 * Contenido del modal «Opciones del tablero». Lo abre `app-board-options-button` con
 * `ModalController`, así vive en `ion-app` y no depende de la barra donde está el botón.
 */
@Component({
  selector: 'app-board-options-modal',
  standalone: true,
  imports: [IonIcon, TranslocoPipe, BoardOptionsPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="board-options-sheet bg-base-100 text-base-content" data-testid="board-options-modal">
      <div class="flex items-center justify-between gap-2 px-4 pt-3">
        <h2 class="flex items-center gap-2 text-lg font-bold">
          <ion-icon name="options-outline" class="text-xl text-primary" aria-hidden="true"></ion-icon>
          {{ 'BOARD_OPTIONS.title' | transloco }}
        </h2>
        <button
          type="button"
          class="btn btn-circle btn-ghost size-11 lg:size-9"
          (click)="close()"
          [attr.aria-label]="'COMMON.actions.close' | transloco"
          data-testid="board-options-close"
        >
          <ion-icon name="close-outline" class="text-2xl" aria-hidden="true"></ion-icon>
        </button>
      </div>
      <app-board-options-panel class="px-4 pb-[max(1rem,env(safe-area-inset-bottom))]" />
    </div>
  `,
})
export class BoardOptionsModalComponent {
  private readonly modalCtrl = inject(ModalController);

  close(): void {
    void this.modalCtrl.dismiss();
  }
}

/**
 * Botón «Opciones del tablero» (icono `options-outline`): abre un modal con las piezas, el
 * estilo del tablero y el Sonido. Hoja inferior en el móvil y diálogo centrado en escritorio;
 * los cambios se ven al momento en el tablero de atrás.
 *
 * Colocación (STYLE_GUIDE, «Pantallas con tablero»): en la fila de controles bajo el tablero,
 * junto al botón de girar y con su mismo tamaño y forma (`square` si girar es `btn-square`).
 * Sin botón de girar, en esa misma zona bajo el tablero, alineado a la derecha. En las pantallas
 * con `lib-board-puzzle` se proyecta en su fila: `<app-board-options-button boardControls square />`.
 */
@Component({
  selector: 'app-board-options-button',
  standalone: true,
  imports: [IonIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  template: `
    <button
      type="button"
      class="btn btn-ghost size-11 lg:size-9"
      [class.btn-circle]="!square()"
      [class.btn-square]="square()"
      (click)="open()"
      [attr.aria-label]="'BOARD_OPTIONS.title' | transloco"
      [title]="'BOARD_OPTIONS.title' | transloco"
      aria-haspopup="dialog"
      data-testid="board-options-open"
    >
      <ion-icon name="options-outline" class="text-xl" aria-hidden="true"></ion-icon>
    </button>
  `,
})
export class BoardOptionsButtonComponent {
  private readonly modalCtrl = inject(ModalController);
  private opening = false;

  /** Cuadrado en vez de redondo, para ir junto a un botón de girar `btn-square`. */
  readonly square = input(false, { transform: booleanAttribute });

  async open(): Promise<void> {
    if (this.opening) return;
    this.opening = true;
    try {
      const desktop = window.innerWidth >= 1024;
      const modal = await this.modalCtrl.create({
        component: BoardOptionsModalComponent,
        cssClass: 'board-options-modal',
        // Móvil: hoja que sube y mide lo que su contenido (se cierra deslizando o tocando fuera)
        ...(desktop ? {} : { breakpoints: [0, 1], initialBreakpoint: 1 }),
      });
      await modal.present();
    } finally {
      this.opening = false;
    }
  }
}
