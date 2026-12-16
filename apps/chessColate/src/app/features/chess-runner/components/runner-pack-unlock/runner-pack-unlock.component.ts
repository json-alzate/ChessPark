import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { CookiesPipe } from '../../pipes/cookies.pipe';
import { addIcons } from 'ionicons';
import { closeOutline, lockClosed } from 'ionicons/icons';

import { PackBarMember } from '../runner-pack-bar/runner-pack-bar.component';
import { RunnerLeaderComponent } from '../runner-leader/runner-leader.component';

/**
 * Un personaje que aún no corre, en una hoja sobre la pantalla inicial: si es de los ocho, cuánto cuesta liberarlo con galletas (y
 * cuántas faltan); si es Luna o NG, dónde espera en su jaula (se liberan en la historia, al llegar allí). Se cierra con la equis o
 * tocando fuera. Solo enseña: quien cobra y libera es la página (`buy`).
 */
@Component({
  selector: 'app-runner-pack-unlock',
  standalone: true,
  imports: [CookiesPipe, IonIcon, TranslocoPipe, RunnerLeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center', '(click)': 'close.emit()' },
  styles: `
    .cookie-icon {
      display: inline-block;
      width: 14px;
      height: 10.5px;
      background: url('/assets/images/cookie-logo.png') center / contain no-repeat;
      image-rendering: pixelated;
    }
  `,
  template: `
    <section class="flex w-full max-w-md flex-col items-center gap-3 rounded-t-3xl bg-base-100 px-5 pb-8 pt-4 text-center sm:rounded-3xl"
      role="dialog" aria-modal="true" [attr.aria-label]="member.name" data-testid="pack-unlock" [attr.data-member]="member.id" [attr.data-state]="member.state"
      (click)="$event.stopPropagation()">
      <div class="flex w-full justify-end">
        <button type="button" class="btn btn-ghost btn-circle size-11 lg:size-9" (click)="close.emit()" [attr.aria-label]="'CHESS_RUNNER.pack.unlockClose' | transloco" data-testid="pack-unlock-close">
          <ion-icon name="close-outline" class="h-5 w-5"></ion-icon>
        </button>
      </div>
      <app-runner-leader class="-mt-6" [characterId]="member.id + '_monstruo'" [zoom]="2"></app-runner-leader>
      <div>
        <h2 class="text-2xl font-extrabold">{{ member.name }}</h2>
        <p class="text-sm font-semibold text-base-content/70">{{ 'CHESS_RUNNER.pack.who.' + member.id | transloco }}</p>
      </div>
      @if (member.state === 'locked') {
      <p class="text-sm font-semibold text-base-content/80">{{ 'CHESS_RUNNER.pack.unlockDesc' | transloco }}</p>
      <button type="button" class="btn btn-primary btn-lg w-full font-extrabold" [disabled]="wallet < price" (click)="buy.emit(member.id)" data-testid="pack-unlock-buy">
        <ion-icon name="lock-closed" class="h-5 w-5" aria-hidden="true"></ion-icon>
        <span>{{ 'CHESS_RUNNER.pack.unlockBuy' | transloco }}</span>
        <span class="flex items-center gap-1"><span class="cookie-icon" aria-hidden="true"></span>{{ price | cookies }}</span>
      </button>
      <p class="flex items-center gap-1 text-xs font-semibold text-base-content/70" data-testid="pack-unlock-wallet">
        <span class="cookie-icon" aria-hidden="true"></span>
        @if (wallet >= price) {
        {{ 'CHESS_RUNNER.pack.unlockHave' | transloco: { count: (wallet | cookies) } }}
        } @else {
        {{ 'CHESS_RUNNER.pack.unlockMissing' | transloco: { count: (wallet | cookies), missing: (price - wallet | cookies) } }}
        }
      </p>
      } @else {
      <p class="text-sm font-semibold text-base-content/80" data-testid="pack-unlock-cage">{{ 'CHESS_RUNNER.pack.unlockCage' | transloco: { zone: cageZone } }}</p>
      }
    </section>
  `,
})
export class RunnerPackUnlockComponent {
  constructor() {
    addIcons({ closeOutline, lockClosed });
  }

  @Input({ required: true }) member!: PackBarMember;
  /** Lo que cuesta liberarlo y las galletas que se tienen. */
  @Input() price = 0;
  @Input() wallet = 0;
  /** Dónde espera en su jaula (hoy, NG), como `zona:orden`. */
  @Input() cagePoint = '';

  /** La zona de su jaula, que es lo que se le dice al jugador. */
  get cageZone(): string {
    return this.cagePoint.split(':')[0];
  }

  @Output() buy = new EventEmitter<string>();
  @Output() close = new EventEmitter<void>();
}
