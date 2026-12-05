import { ChangeDetectionStrategy, Component, EventEmitter, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { play } from 'ionicons/icons';

import { PACK_NAMES, STARTER_IDS } from '../../campaign/runner-pack.util';
import { RunnerLeaderComponent } from '../runner-leader/runner-leader.component';

/**
 * Elegir con quién empezar: Luna o NG, las dos que no se compran. La otra espera en su jaula del camino y a los ocho del castillo se les
 * libera con galletas en la tienda. Con Luna ya marcada, un toque basta para empezar. Solo pinta: lo elegido lo recibe la página.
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
      <div class="grid grid-cols-2 gap-2" role="radiogroup" [attr.aria-label]="'CHESS_RUNNER.pack.chooseTitle' | transloco">
        @for (id of ids; track id) {
        <button type="button" role="radio" class="flex flex-col items-center gap-1 rounded-2xl border-2 border-base-content/10 bg-base-100 p-2"
          [class.!border-primary]="isChosen(id)" [attr.aria-checked]="isChosen(id)" [attr.data-member]="id" (click)="chosen = id">
          <app-runner-leader [characterId]="id + '_monstruo'" [zoom]="2"></app-runner-leader>
          <span class="text-sm font-extrabold" [class.text-primary]="isChosen(id)">{{ names[id] }}</span>
          <span class="text-[11px] font-semibold leading-tight text-base-content/70">{{ 'CHESS_RUNNER.pack.who.' + id | transloco }}</span>
        </button>
        }
      </div>
      <button type="button" class="btn btn-primary btn-lg w-full font-extrabold" (click)="start.emit(chosen)" data-testid="pack-start">
        <ion-icon name="play" class="h-6 w-6"></ion-icon>
        <span>{{ 'CHESS_RUNNER.pack.chooseStart' | transloco: { name: names[chosen] } }}</span>
      </button>
    </div>
  `,
})
export class RunnerPackChooseComponent {
  readonly ids = STARTER_IDS;
  readonly names = PACK_NAMES;
  chosen = STARTER_IDS[0];

  @Output() start = new EventEmitter<string>();

  constructor() {
    addIcons({ play });
  }

  isChosen(id: string): boolean {
    return this.chosen === id;
  }
}
