import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { checkmarkCircle } from 'ionicons/icons';

import { ACCESSORY_SLOTS, AccessorySlot, RUNNER_ACCESSORIES, RunnerAccessory, RunnerOutfit } from '../../campaign/runner-accessories';
import { CookiesPipe } from '../../pipes/cookies.pipe';
import { PackBarMember } from '../runner-pack-bar/runner-pack-bar.component';
import { RunnerLeaderComponent } from '../runner-leader/runner-leader.component';

/** Un accesorio con su estado para quien se está vistiendo. */
interface GearCard {
  accessory: RunnerAccessory;
  state: 'worn' | 'owned' | 'affordable' | 'locked';
}

/** El dibujito de cada sitio, en píxeles: `M` color principal, `A` raya, `T` suela o detalle. */
const ICONS: Readonly<Record<AccessorySlot, readonly string[]>> = {
  feet: ['..MMM.....', '..MMMM....', '.MAAMMMM..', '.MMMMMMMMT', '.TTTTTTTTT'],
  head: ['MMMMMMMTTM', 'MMMMMMMTTM'],
  wrists: ['..MMMMMM..', '.MMMMMMMM.', '.TTTTTTTT.', '.MMMMMMMM.', '..MMMMMM..'],
};

/**
 * La pestaña de **accesorios deportivos** de la tienda: zapatillas, bandas para la frente y muñequeras. Arriba se elige a quién de la
 * manada se viste (empieza por el que juega) y se le ve con lo que lleva; abajo, cada accesorio con su precio, o «Poner»/«Quitar» si
 * ya se tiene (se compran una vez y sirven para todos). Solo enseña: quien cobra y viste es la página (`RunnerGame.buyAccessory`,
 * `toggleAccessory`).
 */
@Component({
  selector: 'app-runner-shop-gear',
  standalone: true,
  imports: [CookiesPipe, IonIcon, TranslocoPipe, RunnerLeaderComponent],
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
  `,
  template: `
@if (wearers.length === 0) {
<p class="text-sm font-semibold text-base-content/70" data-testid="gear-empty">{{ 'CHESS_RUNNER.shop.gear.empty' | transloco }}</p>
} @else {
<div class="flex flex-col gap-4" data-testid="shop-gear">
  <div class="flex items-center gap-3 rounded-2xl bg-base-100 p-3">
    @for (id of [wearer]; track id) {
    <app-runner-leader [characterId]="id + '_monstruo'" [zoom]="2" data-testid="gear-preview"></app-runner-leader>
    }
    <div class="flex min-w-0 flex-col gap-2">
      <span class="text-sm font-extrabold">{{ 'CHESS_RUNNER.shop.gear.wearer' | transloco }}</span>
      <div class="flex flex-wrap gap-1" role="group" [attr.aria-label]="'CHESS_RUNNER.shop.gear.wearer' | transloco">
        @for (m of wearers; track m.id) {
        <button type="button" class="btn btn-xs" [class.btn-primary]="m.id === wearer" [class.btn-ghost]="m.id !== wearer"
          [attr.aria-pressed]="m.id === wearer" [attr.data-wearer]="m.id" data-testid="gear-wearer" (click)="wearer = m.id">{{ m.name }}</button>
        }
      </div>
    </div>
  </div>

  @for (slot of slots; track slot) {
  <section class="flex flex-col gap-2" [attr.data-slot]="slot">
    <h3 class="text-base font-extrabold">{{ 'CHESS_RUNNER.shop.gear.slots.' + slot | transloco }}</h3>
    <div class="grid grid-cols-3 gap-2">
      @for (card of cards(slot); track card.accessory.id) {
      <div class="flex flex-col items-center gap-1 rounded-2xl border-2 border-base-content/10 bg-base-100 p-2 text-center"
        [class.!border-primary]="card.state === 'worn'" [attr.data-accessory]="card.accessory.id" [attr.data-state]="card.state" data-testid="gear-item">
        <svg class="h-8 w-14" [attr.viewBox]="'0 0 10 ' + icon(slot).length" shape-rendering="crispEdges" aria-hidden="true">
          @for (px of pixels(card.accessory); track $index) {
          <rect [attr.x]="px.x" [attr.y]="px.y" width="1" height="1" [attr.fill]="px.color" />
          }
        </svg>
        <span class="text-[11px] font-extrabold leading-tight">{{ 'CHESS_RUNNER.shop.gear.items.' + card.accessory.id | transloco }}</span>
        @switch (card.state) {
        @case ('worn') {
        <button type="button" class="btn btn-xs btn-soft btn-primary w-full gap-1" data-testid="gear-toggle" (click)="toggle.emit({ id: card.accessory.id, wearer })">
          <ion-icon name="checkmark-circle" class="h-3.5 w-3.5" aria-hidden="true"></ion-icon>{{ 'CHESS_RUNNER.shop.gear.takeOff' | transloco }}
        </button>
        }
        @case ('owned') {
        <button type="button" class="btn btn-xs btn-ghost w-full" data-testid="gear-toggle" (click)="toggle.emit({ id: card.accessory.id, wearer })">
          {{ 'CHESS_RUNNER.shop.gear.wear' | transloco }}
        </button>
        }
        @default {
        <button type="button" class="btn btn-xs w-full gap-1" [class.btn-primary]="card.state === 'affordable'" [disabled]="card.state === 'locked'"
          [attr.aria-label]="'CHESS_RUNNER.shop.gear.buyAria' | transloco: { price: card.accessory.price }" data-testid="gear-buy"
          (click)="buy.emit({ id: card.accessory.id, wearer })">
          <span class="cookie-icon" aria-hidden="true"></span>{{ card.accessory.price | cookies }}
        </button>
        }
        }
      </div>
      }
    </div>
  </section>
  }
  <p class="text-xs font-semibold text-base-content/60">{{ 'CHESS_RUNNER.shop.gear.hint' | transloco }}</p>
</div>
}
  `,
})
export class RunnerShopGearComponent implements OnChanges {
  constructor() {
    addIcons({ checkmarkCircle });
  }

  /** La manada: solo se viste a los que ya corren. */
  @Input() members: readonly PackBarMember[] = [];
  /** El que juega: es a quien se viste al entrar. */
  @Input() activeId = '';
  @Input() wallet = 0;
  /** Los accesorios comprados y lo que lleva cada uno. */
  @Input() owned: readonly string[] = [];
  @Input() outfits: Readonly<Record<string, RunnerOutfit>> = {};

  @Output() buy = new EventEmitter<{ id: string; wearer: string }>();
  @Output() toggle = new EventEmitter<{ id: string; wearer: string }>();

  readonly slots = ACCESSORY_SLOTS;
  /** A quién se está vistiendo. */
  wearer = '';

  ngOnChanges(): void {
    if (!this.wearers.some((m) => m.id === this.wearer)) {
      this.wearer = this.wearers.some((m) => m.id === this.activeId) ? this.activeId : (this.wearers[0]?.id ?? '');
    }
  }

  /** Los que se pueden vestir: los que ya están en la manada (no los que se liberan con galletas ni los de las jaulas). */
  get wearers(): PackBarMember[] {
    return this.members.filter((m) => m.state === 'freed' || m.state === 'road' || m.state === 'castle');
  }

  cards(slot: AccessorySlot): GearCard[] {
    const outfit = this.outfits[this.wearer] ?? {};
    return RUNNER_ACCESSORIES.filter((a) => a.slot === slot).map((accessory) => ({
      accessory,
      state:
        outfit[slot] === accessory.id
          ? 'worn'
          : this.owned.includes(accessory.id)
            ? 'owned'
            : this.wallet >= accessory.price
              ? 'affordable'
              : 'locked',
    }));
  }

  icon(slot: AccessorySlot): readonly string[] {
    return ICONS[slot];
  }

  /** Los píxeles del dibujito del accesorio, con sus colores. */
  pixels(accessory: RunnerAccessory): { x: number; y: number; color: string }[] {
    const colors: Record<string, string> = { M: accessory.main, A: accessory.accent, T: accessory.trim };
    return ICONS[accessory.slot].flatMap((row, y) =>
      [...row].flatMap((ch, x) => (colors[ch] ? [{ x, y, color: colors[ch] }] : [])),
    );
  }
}
