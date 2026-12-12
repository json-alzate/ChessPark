import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { lockClosed } from 'ionicons/icons';

import { PackMemberState } from '../../campaign/runner-campaign.model';
import { PackAssetsService } from '../../services/pack-assets.service';

/** Un personaje en la barra: su estado, también si aún se libera con galletas (`locked`) o sigue en su jaula de la historia (`caged`). */
export interface PackBarMember {
  id: string;
  name: string;
  state: PackMemberState | 'caged' | 'locked';
}

/**
 * La manada de un vistazo: la carita de cada personaje con su estado. Tocar a uno que tenga camino lo pone a jugar (el mapa pasa a
 * enseñar su ruta); tocar a uno que aún no corre (por liberar con galletas o en su jaula) pide verlo (`inspect`). Solo pinta: quien
 * cambia al activo o lo libera es la página.
 */
@Component({
  selector: 'app-runner-pack-bar',
  standalone: true,
  imports: [IonIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  template: `
    <div class="flex items-center justify-between gap-0.5" role="group" [attr.aria-label]="'CHESS_RUNNER.pack.barLabel' | transloco" data-testid="pack-bar">
      @for (member of members; track member.id) {
      <button type="button" class="relative flex h-11 min-w-0 flex-1 items-center justify-center rounded-lg border-2 border-transparent bg-base-content/10"
        [class.!border-primary]="member.id === active" [class.opacity-40]="!canPlay(member) && !waiting(member)" [disabled]="!canPlay(member) && !waiting(member)"
        [attr.aria-pressed]="member.id === active" [attr.data-state]="member.state" [attr.data-member]="member.id"
        [attr.aria-label]="member.name + ': ' + ('CHESS_RUNNER.pack.state.' + member.state | transloco)"
        (click)="waiting(member) ? inspect.emit(member.id) : selected.emit(member.id)">
        <img [src]="face(member.id)" alt="" width="24" height="24" class="[image-rendering:pixelated]" [class.opacity-50]="waiting(member)" [class.grayscale]="member.state === 'locked'" />
        @if (member.state === 'locked') {
        <span class="absolute bottom-0 right-0 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-base-100" aria-hidden="true">
          <ion-icon name="lock-closed" class="h-2.5 w-2.5 text-base-content/80"></ion-icon>
        </span>
        } @else {
        <img [src]="status(member.state)" alt="" width="9" height="9" class="absolute bottom-0 right-0 [image-rendering:pixelated]" />
        }
      </button>
      }
    </div>
  `,
})
export class RunnerPackBarComponent {
  @Input() members: readonly PackBarMember[] = [];
  @Input() active = '';
  /** Con la puerta del castillo abierta se puede jugar el último punto con cualquiera de los que están allí. */
  @Input() gateOpen = false;
  @Output() selected = new EventEmitter<string>();
  /** Se tocó a uno que aún no corre: por liberar con galletas o en su jaula. */
  @Output() inspect = new EventEmitter<string>();

  constructor() {
    addIcons({ lockClosed });
  }

  /** Aún no corre: se libera con galletas o en la historia. */
  waiting(member: PackBarMember): boolean {
    return member.state === 'locked' || member.state === 'caged';
  }

  canPlay(member: PackBarMember): boolean {
    return member.state === 'freed' || member.state === 'road' || (member.state === 'castle' && this.gateOpen);
  }

  face(id: string): string {
    return PackAssetsService.url(PackAssetsService.PACK_BASE, `pack-${id}-marker.png`);
  }

  status(state: PackBarMember['state']): string {
    return PackAssetsService.url(PackAssetsService.MAP_BASE, `map-status-${state}.png`);
  }
}
