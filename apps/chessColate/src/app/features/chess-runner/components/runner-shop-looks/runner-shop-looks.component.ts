import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { checkmarkCircle } from 'ionicons/icons';

import { PiecesStyle } from '@chesspark/models';

import { DEFAULT_FLOOR, floorById, RUNNER_FLOORS, RUNNER_PIECE_SETS, RunnerLookKind } from '../../campaign/runner-looks';
import { CookiesPipe } from '../../pipes/cookies.pipe';

/** Lo que se tiene y lo que se usa (sale de la campaña). */
export interface RunnerLooks {
  pieceSets: readonly string[];
  pieces: PiecesStyle;
  floors: readonly string[];
  floor: string;
}

/** Un set de piezas o un piso con su estado. */
interface LookCard {
  id: string;
  price: number;
  state: 'used' | 'owned' | 'affordable' | 'locked';
}

/**
 * La pestaña de **estilo** de la tienda: el set de piezas y el piso del tablero por el que se corre (ver `campaign/runner-looks.ts`).
 * Arriba se ve cómo queda (el piso con un par de piezas encima); abajo, cada set y cada piso con su precio, o «Usar» si ya se tiene.
 * Solo valen dentro del Chess Runner. Solo enseña: quien cobra y elige es la página (`RunnerGame.buyLook`, `useLook`).
 */
@Component({
  selector: 'app-runner-shop-looks',
  standalone: true,
  imports: [CookiesPipe, IonIcon, NgTemplateOutlet, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  styles: `
    .cookie-icon {
      display: inline-block;
      width: 14px;
      height: 10.5px;
      background: url('/assets/images/cookie-logo.png') center / contain no-repeat;
      image-rendering: pixelated;
    }
    .floor {
      background: repeating-linear-gradient(90deg, var(--light) 0 var(--square), var(--dark) var(--square) calc(var(--square) * 2));
      box-shadow: inset 0 3px 0 rgb(255 255 255 / 0.35);
    }
    .wood {
      background: #5a3a26;
      box-shadow: inset 0 2px 0 #7a5538;
    }
  `,
  template: `
<div class="flex flex-col gap-4" data-testid="shop-looks">
  <div class="overflow-hidden rounded-2xl bg-gradient-to-b from-sky-200 to-sky-100" data-testid="looks-preview">
    <div class="flex h-20 items-end justify-center gap-6 pb-0.5">
      <img [src]="sample(looks.pieces, 'wn')" alt="" class="h-12 w-12" />
      <img [src]="sample(looks.pieces, 'bk')" alt="" class="h-12 w-12" />
    </div>
    <div class="floor h-6" [style]="floorStyle(looks.floor, 24)"></div>
    <div class="wood h-3"></div>
  </div>

  <section class="flex flex-col gap-2" data-kind="pieces">
    <h3 class="text-base font-extrabold">{{ 'CHESS_RUNNER.shop.looks.pieces' | transloco }}</h3>
    <div class="grid grid-cols-3 gap-2">
      @for (card of pieceCards; track card.id) {
      <div class="flex flex-col items-center gap-1 rounded-2xl border-2 border-base-content/10 bg-base-100 p-2 text-center"
        [class.!border-primary]="card.state === 'used'" [attr.data-look]="card.id" [attr.data-state]="card.state" data-testid="look-item">
        <div class="flex h-9 items-end justify-center" [class.grayscale]="card.state === 'locked'">
          <img [src]="sample(card.id, 'wn')" alt="" class="h-9 w-9" />
          <img [src]="sample(card.id, 'bk')" alt="" class="-ml-2 h-9 w-9" />
        </div>
        <span class="text-[11px] font-extrabold leading-tight">{{ 'APPEARANCE.piecesNames.' + card.id | transloco }}</span>
        <ng-container *ngTemplateOutlet="action; context: { $implicit: card, kind: 'pieces' }"></ng-container>
      </div>
      }
    </div>
  </section>

  <section class="flex flex-col gap-2" data-kind="floor">
    <h3 class="text-base font-extrabold">{{ 'CHESS_RUNNER.shop.looks.floor' | transloco }}</h3>
    <div class="grid grid-cols-3 gap-2">
      @for (card of floorCards; track card.id) {
      <div class="flex flex-col items-center gap-1 rounded-2xl border-2 border-base-content/10 bg-base-100 p-2 text-center"
        [class.!border-primary]="card.state === 'used'" [attr.data-look]="card.id" [attr.data-state]="card.state" data-testid="look-item">
        <div class="w-full overflow-hidden rounded-md">
          <div class="floor h-6 w-full" [style]="floorStyle(card.id, 12)"></div>
          <div class="wood h-1.5 w-full"></div>
        </div>
        <span class="text-[11px] font-extrabold leading-tight">{{ floorName(card.id) | transloco }}</span>
        <ng-container *ngTemplateOutlet="action; context: { $implicit: card, kind: 'floor' }"></ng-container>
      </div>
      }
    </div>
  </section>

  <p class="text-xs font-semibold text-base-content/60">{{ 'CHESS_RUNNER.shop.looks.hint' | transloco }}</p>
</div>

<ng-template #action let-card let-kind="kind">
  @switch (card.state) {
  @case ('used') {
  <span class="btn btn-xs btn-soft btn-primary pointer-events-none w-full gap-1" data-testid="look-used">
    <ion-icon name="checkmark-circle" class="h-3.5 w-3.5" aria-hidden="true"></ion-icon>{{ 'CHESS_RUNNER.shop.looks.used' | transloco }}
  </span>
  }
  @case ('owned') {
  <button type="button" class="btn btn-xs btn-ghost w-full" data-testid="look-use" (click)="use.emit({ kind, id: card.id })">
    {{ 'CHESS_RUNNER.shop.looks.use' | transloco }}
  </button>
  }
  @default {
  <button type="button" class="btn btn-xs w-full gap-1" [class.btn-primary]="card.state === 'affordable'" [disabled]="card.state === 'locked'"
    [attr.aria-label]="'CHESS_RUNNER.shop.gear.buyAria' | transloco: { price: card.price }" data-testid="look-buy"
    (click)="buy.emit({ kind, id: card.id })">
    <span class="cookie-icon" aria-hidden="true"></span>{{ card.price | cookies }}
  </button>
  }
  }
</ng-template>
  `,
})
export class RunnerShopLooksComponent {
  constructor() {
    addIcons({ checkmarkCircle });
  }

  @Input({ required: true }) looks!: RunnerLooks;
  @Input() wallet = 0;

  @Output() buy = new EventEmitter<{ kind: RunnerLookKind; id: string }>();
  @Output() use = new EventEmitter<{ kind: RunnerLookKind; id: string }>();

  get pieceCards(): LookCard[] {
    return RUNNER_PIECE_SETS.map(({ id, price }) => ({ id, price, state: this.state(id, price, this.looks.pieces, this.looks.pieceSets) }));
  }

  get floorCards(): LookCard[] {
    return RUNNER_FLOORS.map(({ id, price }) => ({ id, price, state: this.state(id, price, this.looks.floor, this.looks.floors) }));
  }

  /** Una pieza suelta del set, para las tarjetas (las mismas muestras que Ajustes). */
  sample(style: string, piece: 'wn' | 'bk'): string {
    return `assets/images/pieces/${style}-${piece}.svg`;
  }

  /** Las casillas del piso como variables para el CSS (`.floor`), con casillas de `square` píxeles. */
  floorStyle(id: string, square: number): string {
    const floor = floorById(id);
    return `--light: ${floor.light}; --dark: ${floor.dark}; --square: ${square}px`;
  }

  floorName(id: string): string {
    return id === DEFAULT_FLOOR ? 'CHESS_RUNNER.shop.looks.runnerFloor' : `APPEARANCE.boardsNames.${id}`;
  }

  private state(id: string, price: number, used: string, owned: readonly string[]): LookCard['state'] {
    if (id === used) {
      return 'used';
    }
    if (owned.includes(id)) {
      return 'owned';
    }
    return this.wallet >= price ? 'affordable' : 'locked';
  }
}
