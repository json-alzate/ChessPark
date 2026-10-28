import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { checkmarkCircle } from 'ionicons/icons';

import { RunnerPowerId } from '../../campaign/runner-curriculum';
import { powerIconUrl } from '../../rendering/power-icons';

/** Un pelaje del armario y cómo está: puesto, desbloqueado, comprable o por ganar. */
export interface RunnerWardrobeItem {
  id: string;
  price: number;
  swatch: string;
  state: 'worn' | 'owned' | 'affordable' | 'locked';
}

/**
 * Lo que lleva el perrito: los poderes ganados (con lo que hace cada uno) y el armario de pelajes, que se compran con las
 * galletas guardadas. Lo comparten la pantalla inicial y el final de la partida. Solo enseña: lo que se compra o se pone lo
 * decide la pantalla (`buy`, `wear`).
 */
@Component({
  selector: 'app-runner-locker',
  standalone: true,
  imports: [IonIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex w-full flex-col gap-3' },
  // La galleta en miniatura (la de la página no llega aquí: sus estilos son solo suyos)
  styles: `
    .cookie-icon {
      display: inline-block;
      width: 0.75rem;
      height: 0.75rem;
      border-radius: 50%;
      background:
        radial-gradient(circle at 30% 35%, #3a1f0c 0 8%, transparent 9%),
        radial-gradient(circle at 65% 60%, #3a1f0c 0 8%, transparent 9%),
        radial-gradient(circle at 55% 25%, #3a1f0c 0 7%, transparent 8%), #d99a52;
      border: 1px solid #6b3d17;
    }
  `,
  template: `
  <!-- Lo que ha ganado el perrito y para qué sirve -->
  @if (powers.length > 0) {
  <section class="flex w-full flex-col gap-2 text-left" data-testid="powers">
    <h3 class="text-xs font-bold uppercase tracking-wide text-base-content/60">{{ 'CHESS_RUNNER.powers.title' | transloco }}</h3>
    <ul class="flex w-full flex-col gap-2" data-testid="powers-list">
      @for (power of powers; track power) {
      <li class="flex items-center gap-3 rounded-xl border border-base-content/10 bg-base-100 p-2" data-testid="power-item">
        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/15">
          <img [src]="powerIcon(power)" alt="" class="h-7 w-auto [image-rendering:pixelated]" />
        </span>
        <span class="min-w-0">
          <span class="block text-sm font-extrabold">{{ 'CHESS_RUNNER.powers.' + power + '.name' | transloco }}</span>
          <span class="block text-xs leading-snug text-base-content/70">{{ 'CHESS_RUNNER.powers.' + power + '.desc' | transloco }}</span>
        </span>
      </li>
      }
    </ul>
  </section>
  }
  <!-- El armario: los pelajes del perrito, que se compran con las galletas guardadas -->
  <section class="flex w-full flex-col gap-2 text-left" data-testid="wardrobe">
    <div class="flex items-center justify-between">
      <h3 class="text-xs font-bold uppercase tracking-wide text-base-content/60">{{ 'CHESS_RUNNER.wardrobe.title' | transloco }}</h3>
      <span class="flex items-center gap-1 text-sm font-extrabold" data-testid="wallet"><span class="cookie-icon" aria-hidden="true"></span>{{ wallet }}</span>
    </div>
    <div class="grid grid-cols-3 gap-2">
      @for (item of wardrobe; track item.id) {
      <button type="button" class="relative flex flex-col items-center gap-1 rounded-xl border-2 bg-base-100 p-2 text-center transition"
        [class.border-primary]="item.state === 'worn'" [class.border-base-content/10]="item.state !== 'worn'"
        [class.opacity-60]="item.state === 'locked'" [disabled]="item.state === 'locked' || item.state === 'worn'"
        (click)="item.state === 'affordable' ? buy.emit(item.id) : wear.emit(item.id)" [attr.data-state]="item.state" data-testid="skin"
        [attr.aria-label]="'CHESS_RUNNER.wardrobe.aria' | transloco: { name: ('CHESS_RUNNER.wardrobe.skins.' + item.id | transloco), state: ('CHESS_RUNNER.wardrobe.state.' + item.state | transloco: { price: item.price }) }">
        <span class="flex h-14 w-full items-center justify-center overflow-hidden rounded-lg" [style.background]="item.swatch + '33'">
          @if (previews.get(item.id); as preview) {
          <img [src]="preview" alt="" class="h-12 w-auto [image-rendering:pixelated]" />
          }
        </span>
        <span class="text-xs font-bold leading-tight">{{ 'CHESS_RUNNER.wardrobe.skins.' + item.id | transloco }}</span>
        <span class="flex min-h-4 items-center gap-1 text-[11px] font-extrabold" data-testid="skin-price">
          @if (item.state === 'worn') {
          <ion-icon name="checkmark-circle" class="text-primary"></ion-icon>
          } @else if (item.state === 'owned') {
          {{ 'CHESS_RUNNER.wardrobe.wear' | transloco }}
          } @else {
          <span class="cookie-icon" aria-hidden="true"></span>{{ item.price }}
          }
        </span>
      </button>
      }
    </div>
  </section>
  `,
})
export class RunnerLockerComponent {
  constructor() {
    addIcons({ checkmarkCircle });
  }

  @Input() powers: readonly RunnerPowerId[] = [];
  @Input() wardrobe: readonly RunnerWardrobeItem[] = [];
  /** Las imágenes del perrito con cada pelaje (hasta que cargan, ninguna). */
  @Input() previews: ReadonlyMap<string, string> = new Map();
  /** Las galletas guardadas. */
  @Input() wallet = 0;

  @Output() buy = new EventEmitter<string>();
  @Output() wear = new EventEmitter<string>();

  powerIcon(power: RunnerPowerId): string {
    return powerIconUrl(power, 4);
  }
}
