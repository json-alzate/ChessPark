import { ChangeDetectionStrategy, Component, EventEmitter, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { play } from 'ionicons/icons';

import { CASTLE_IDS, PACK_NAMES } from '../../campaign/runner-pack.util';
import { RunnerLeaderComponent } from '../runner-leader/runner-leader.component';

/**
 * Elegir con quién empezar: uno o varios de los ocho (Luna y NG solo se rescatan). Los demás se quedan en sus jaulas. Con Choco ya
 * marcado, un toque basta para empezar. Solo pinta: lo elegido lo recibe la página.
 */
@Component({
  selector: 'app-runner-pack-choose',
  standalone: true,
  imports: [IonIcon, TranslocoPipe, RunnerLeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  template: `
    <div class="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-8 pt-4" data-testid="pack-choose">
      <div class="text-center">
        <h2 class="text-2xl font-extrabold">{{ 'CHESS_RUNNER.pack.chooseTitle' | transloco }}</h2>
        <p class="mt-1 text-sm font-semibold text-base-content/80" data-testid="pack-story">{{ 'CHESS_RUNNER.pack.chooseStory' | transloco }}</p>
        <p class="mt-1 text-sm font-semibold text-base-content/70">{{ 'CHESS_RUNNER.pack.chooseHint' | transloco }}</p>
      </div>
      <div class="grid grid-cols-2 gap-2">
        @for (id of ids; track id) {
        <button type="button" class="flex flex-col items-center gap-1 rounded-2xl border-2 border-base-content/10 bg-base-100 p-2"
          [class.!border-primary]="isChosen(id)" [attr.aria-pressed]="isChosen(id)" [attr.data-member]="id" (click)="toggle(id)">
          <app-runner-leader [characterId]="id + '_monstruo'"></app-runner-leader>
          <span class="text-sm font-extrabold" [class.text-primary]="isChosen(id)">{{ names[id] }}</span>
        </button>
        }
      </div>
      <button type="button" class="btn btn-primary btn-lg w-full font-extrabold" [disabled]="chosen.size === 0" (click)="start.emit(selection)" data-testid="pack-start">
        <ion-icon name="play" class="h-6 w-6"></ion-icon>
        <span>{{ 'CHESS_RUNNER.pack.chooseStart' | transloco: { count: chosen.size } }}</span>
      </button>
    </div>
  `,
})
export class RunnerPackChooseComponent {
  readonly ids = CASTLE_IDS;
  readonly names = PACK_NAMES;
  chosen = new Set<string>(['choco']);

  @Output() start = new EventEmitter<readonly string[]>();

  constructor() {
    addIcons({ play });
  }

  get selection(): string[] {
    return this.ids.filter((id) => this.chosen.has(id));
  }

  isChosen(id: string): boolean {
    return this.chosen.has(id);
  }

  toggle(id: string): void {
    const next = new Set(this.chosen);
    if (!next.delete(id)) {
      next.add(id);
    }
    this.chosen = next;
  }
}
