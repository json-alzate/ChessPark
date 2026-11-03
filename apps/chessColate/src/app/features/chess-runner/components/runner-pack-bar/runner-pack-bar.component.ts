import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { PackMemberState } from '../../campaign/runner-campaign.model';
import { PackAssetsService } from '../../services/pack-assets.service';

/** Un personaje en la barra: su estado, también si sigue en su jaula. */
export interface PackBarMember {
  id: string;
  name: string;
  state: PackMemberState | 'caged';
}

/**
 * La manada de un vistazo: la carita de cada personaje con su estado. Tocar a uno que tenga camino lo pone a jugar (el mapa pasa a
 * enseñar su ruta). Solo pinta: quien cambia al activo es la página.
 */
@Component({
  selector: 'app-runner-pack-bar',
  standalone: true,
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  template: `
    <div class="flex items-center justify-between gap-0.5" role="group" [attr.aria-label]="'CHESS_RUNNER.pack.barLabel' | transloco" data-testid="pack-bar">
      @for (member of members; track member.id) {
      <button type="button" class="relative flex h-11 min-w-0 flex-1 items-center justify-center rounded-lg border-2 border-transparent bg-base-content/10"
        [class.!border-primary]="member.id === active" [class.opacity-40]="!canPlay(member)" [disabled]="!canPlay(member)"
        [attr.aria-pressed]="member.id === active" [attr.data-state]="member.state" [attr.data-member]="member.id"
        [attr.aria-label]="member.name + ': ' + ('CHESS_RUNNER.pack.state.' + member.state | transloco)" (click)="selected.emit(member.id)">
        <img [src]="face(member.id)" alt="" width="24" height="24" class="[image-rendering:pixelated]" />
        <img [src]="status(member.state)" alt="" width="9" height="9" class="absolute bottom-0 right-0 [image-rendering:pixelated]" />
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
