import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { CHESSBOARD_ASSETS_URL, getChessboardAppearance, PIECES_FILES } from '@chesspark/board';

import { splitPieceParts } from '../utils/topo-message-pieces.util';

/**
 * Texto de un mensaje de la IA donde el nombre de cada pieza («rey», «dama blanca», «black knight»…)
 * se dibuja con la figura del set de piezas que eligió el usuario, el mismo que usa el tablero de la app.
 * El nombre queda como etiqueta accesible. Solo pinta: no sabe nada de la partida.
 */
@Component({
  selector: 'app-topo-message-text',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@for (part of parts(); track $index) {@if (part.kind === 'text') {{{ part.text }}} @else {<svg class="topo-piece" [class.topo-piece-black]="part.color === 'b'" viewBox="0 0 40 40" role="img" [attr.aria-label]="part.label"><title>{{ part.label }}</title><use [attr.href]="spriteUrl() + '#' + part.color + part.type"></use></svg>}}`,
  styles: [
    `
      :host {
        display: inline;
      }
      .topo-piece {
        display: inline-block;
        width: 1.7em;
        height: 1.7em;
        vertical-align: -0.55em;
        margin: -0.25em 0;
      }
      /* Las piezas negras se pierden sobre fondos oscuros: un halo claro las separa. */
      .topo-piece-black {
        filter: drop-shadow(0 0 1px rgba(255, 255, 255, 0.95)) drop-shadow(0 0 1px rgba(255, 255, 255, 0.6));
      }
    `,
  ],
})
export class TopoMessageTextComponent {
  readonly text = input.required<string>();

  readonly parts = computed(() => splitPieceParts(this.text()));

  /** Sprite del set de piezas vigente (el mismo archivo que carga el tablero). */
  spriteUrl(): string {
    return `${CHESSBOARD_ASSETS_URL}${PIECES_FILES[getChessboardAppearance().pieces]}`;
  }
}
