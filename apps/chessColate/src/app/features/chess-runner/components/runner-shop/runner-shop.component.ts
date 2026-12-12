import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { CookiesPipe } from '../../pipes/cookies.pipe';
import { addIcons } from 'ionicons';
import { arrowBack, checkmarkCircle, lockClosed } from 'ionicons/icons';

import { PackBarMember } from '../runner-pack-bar/runner-pack-bar.component';
import { RunnerLeaderComponent } from '../runner-leader/runner-leader.component';
import { RunnerPackUnlockComponent } from '../runner-pack-unlock/runner-pack-unlock.component';
import { RunnerShopGearComponent } from '../runner-shop-gear/runner-shop-gear.component';
import { RunnerOutfit } from '../../campaign/runner-accessories';
import { RunnerLookKind } from '../../campaign/runner-looks';
import { RunnerLooks, RunnerShopLooksComponent } from '../runner-shop-looks/runner-shop-looks.component';

/**
 * La tienda del Chess Runner, en tres pestañas. **Manada:** los monstruos; los que ya corren se ven con su marca, los que se liberan con
 * galletas con su precio (tocar uno abre la hoja para liberarlo, `runner-pack-unlock`) y NG, «en la historia» (Luna corre desde el principio). **Accesorios:**
 * zapatillas, bandas y muñequeras para vestir a la manada (`runner-shop-gear`). **Estilo:** el set de piezas y el piso del tablero
 * por el que se corre, solo para el Chess Runner (`runner-shop-looks`). Se llega desde el botón de la pantalla inicial (o tocando
 * a uno con candado en la barra de la manada, que abre su hoja directamente). Solo enseña: quien cobra, libera y viste es la página
 * (`buyMember`, `buyAccessory`, `toggleAccessory`, `buyLook`, `useLook`).
 */
@Component({
  selector: 'app-runner-shop',
  standalone: true,
  imports: [CookiesPipe, IonIcon, TranslocoPipe, RunnerLeaderComponent, RunnerPackUnlockComponent, RunnerShopGearComponent, RunnerShopLooksComponent],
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
<div class="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-8 pt-3" data-testid="shop">
  <div class="flex items-center justify-between gap-2">
    <button type="button" class="btn btn-ghost btn-sm gap-1 px-2" (click)="back.emit()" data-testid="shop-back">
      <ion-icon name="arrow-back" class="h-5 w-5" aria-hidden="true"></ion-icon>
      <span>{{ 'CHESS_RUNNER.shop.back' | transloco }}</span>
    </button>
    <span class="flex items-center gap-1 rounded-full bg-base-100 px-3 py-1 text-base font-extrabold" data-testid="shop-wallet"
      [attr.aria-label]="'CHESS_RUNNER.shop.walletAria' | transloco: { count: wallet }">
      <span class="cookie-icon" aria-hidden="true"></span>{{ wallet | cookies }}
    </span>
  </div>
  <div>
    <h2 class="text-2xl font-extrabold">{{ 'CHESS_RUNNER.shop.title' | transloco }}</h2>
    <p class="text-sm font-semibold text-base-content/70">{{ 'CHESS_RUNNER.shop.subtitle' | transloco }}</p>
  </div>

  <div role="tablist" class="tabs tabs-box" data-testid="shop-tabs">
    <button type="button" role="tab" class="tab flex-1 font-extrabold" [class.tab-active]="tab === 'pack'" [attr.aria-selected]="tab === 'pack'"
      data-testid="shop-tab-pack" (click)="tab = 'pack'">{{ 'CHESS_RUNNER.shop.tabs.pack' | transloco }}</button>
    <button type="button" role="tab" class="tab flex-1 font-extrabold" [class.tab-active]="tab === 'gear'" [attr.aria-selected]="tab === 'gear'"
      data-testid="shop-tab-gear" (click)="tab = 'gear'">{{ 'CHESS_RUNNER.shop.tabs.gear' | transloco }}</button>
    <button type="button" role="tab" class="tab flex-1 font-extrabold" [class.tab-active]="tab === 'looks'" [attr.aria-selected]="tab === 'looks'"
      data-testid="shop-tab-looks" (click)="tab = 'looks'">{{ 'CHESS_RUNNER.shop.tabs.looks' | transloco }}</button>
  </div>

  @if (tab === 'looks') {
  <app-runner-shop-looks [looks]="looks" [wallet]="wallet" (buy)="buyLook.emit($event)" (use)="useLook.emit($event)"></app-runner-shop-looks>
  } @else if (tab === 'gear') {
  <app-runner-shop-gear [members]="members" [activeId]="activeId" [wallet]="wallet" [owned]="accessories" [outfits]="outfits"
    (buy)="buyAccessory.emit($event)" (toggle)="toggleAccessory.emit($event)"></app-runner-shop-gear>
  } @else {
  <div class="grid grid-cols-2 gap-2">
    @for (m of ordered; track m.id) {
    <button type="button" class="flex flex-col items-center gap-1 rounded-2xl border-2 border-base-content/10 bg-base-100 p-2 text-center"
      [class.!border-primary]="m.state === 'locked' && wallet >= price(m.id)" [class.opacity-70]="m.state === 'caged'"
      [disabled]="!waiting(m)" [attr.data-member]="m.id" [attr.data-state]="m.state" data-testid="shop-member" (click)="inspect(m.id)">
      <app-runner-leader [characterId]="m.id + '_monstruo'" [class.grayscale]="m.state === 'locked'"></app-runner-leader>
      <span class="text-sm font-extrabold">{{ m.name }}</span>
      <span class="text-[11px] font-semibold leading-tight text-base-content/70">{{ 'CHESS_RUNNER.pack.who.' + m.id | transloco }}</span>
      <span class="mt-0.5 flex min-h-5 items-center gap-1 text-xs font-extrabold">
        @if (m.state === 'locked') {
        <ion-icon name="lock-closed" class="h-3.5 w-3.5" aria-hidden="true"></ion-icon>
        <span class="cookie-icon" aria-hidden="true"></span>{{ price(m.id) | cookies }}
        } @else if (m.state === 'caged') {
        <span class="text-base-content/70">{{ 'CHESS_RUNNER.pack.inStory' | transloco }}</span>
        } @else {
        <ion-icon name="checkmark-circle" class="h-4 w-4 text-success" aria-hidden="true"></ion-icon>
        <span class="text-base-content/80">{{ 'CHESS_RUNNER.shop.owned' | transloco }}</span>
        }
      </span>
    </button>
    }
  </div>
  <p class="text-xs font-semibold text-base-content/60">{{ 'CHESS_RUNNER.shop.hint' | transloco }}</p>
  }

  @if (inspecting; as m) {
  <app-runner-pack-unlock [member]="m" [price]="price(m.id)" [wallet]="wallet" [cagePoint]="cagePoints[m.id] ?? ''"
    (buy)="buyMember.emit($event); inspecting = null" (close)="inspecting = null"></app-runner-pack-unlock>
  }
</div>
  `,
})
export class RunnerShopComponent implements OnChanges {
  constructor() {
    addIcons({ arrowBack, checkmarkCircle, lockClosed });
  }

  @Input() members: readonly PackBarMember[] = [];
  /** Lo que cuesta liberar a cada uno (por id) y las galletas que se tienen. */
  @Input() prices: Readonly<Record<string, number>> = {};
  @Input() wallet = 0;
  /** Dónde espera cada una de las que se liberan en la historia (hoy, NG), como `zona:orden`. */
  @Input() cagePoints: Readonly<Record<string, string>> = {};
  /** Si se llegó tocando a uno con candado, su hoja se abre sola. */
  @Input() focus: string | null = null;

  /** El que juega, los accesorios comprados y lo que lleva cada uno (la pestaña de accesorios). */
  @Input() activeId = '';
  @Input() accessories: readonly string[] = [];
  @Input() outfits: Readonly<Record<string, RunnerOutfit>> = {};

  @Output() buyMember = new EventEmitter<string>();
  @Output() buyAccessory = new EventEmitter<{ id: string; wearer: string }>();
  @Output() toggleAccessory = new EventEmitter<{ id: string; wearer: string }>();

  /** Los sets de piezas y pisos que se tienen y los que se usan (la pestaña de estilo). */
  @Input({ required: true }) looks!: RunnerLooks;
  @Output() buyLook = new EventEmitter<{ kind: RunnerLookKind; id: string }>();
  @Output() useLook = new EventEmitter<{ kind: RunnerLookKind; id: string }>();

  /** La pestaña que se ve: la manada, los accesorios o el estilo. */
  tab: 'pack' | 'gear' | 'looks' = 'pack';
  @Output() back = new EventEmitter<void>();

  /** El personaje que aún no corre y se está mirando (la hoja de liberarlo). */
  inspecting: PackBarMember | null = null;

  ngOnChanges(): void {
    if (this.focus) {
      this.inspect(this.focus);
    }
  }

  price(id: string): number {
    return this.prices[id] ?? 0;
  }

  /** Primero los que se liberan con galletas, luego los de la historia y al final los que ya corren. */
  get ordered(): PackBarMember[] {
    // Los que se compran, del más barato al más caro
    const rank = (m: PackBarMember) => (m.state === 'locked' ? 0 : m.state === 'caged' ? 1 : 2);
    return [...this.members].sort((a, b) => rank(a) - rank(b) || this.price(a.id) - this.price(b.id));
  }

  waiting(member: PackBarMember): boolean {
    return member.state === 'locked' || member.state === 'caged';
  }

  inspect(id: string): void {
    const member = this.members.find((m) => m.id === id);
    this.inspecting = member && this.waiting(member) ? member : null;
  }
}
