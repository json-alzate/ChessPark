import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { flag, playOutline, star, starOutline } from 'ionicons/icons';

import { RunnerPowerId } from '../../campaign/runner-curriculum';
import { CASTLE_IDS } from '../../campaign/runner-pack.util';
import { powerIconUrl } from '../../rendering/power-icons';
import { PackAssetsService } from '../../services/pack-assets.service';
import { RunnerCageComponent } from '../runner-cage/runner-cage.component';
import { RunnerLeaderComponent } from '../runner-leader/runner-leader.component';

/** Una tarjeta entre escenas: el poder recién ganado o la bandera de un nivel superado. */
export type RunnerCard =
  | { kind: 'power'; power: RunnerPowerId }
  /** La bandera de un nivel: su medalla (1 a 3), el tema que se entrenó y las galletas que regala. */
  | { kind: 'level'; id: string; theme: string; medal: number; cookies: number; replay?: boolean; boss?: string | null; castle?: boolean; last?: boolean }
  /** Se abrió una jaula: quiénes salen, con su nombre. */
  | { kind: 'rescue'; ids: readonly string[]; names: string }
  /** Luna o NG se despiden. */
  | { kind: 'farewell'; id: string; name: string }
  /** Un personaje llega a su casilla de la puerta del castillo y, si cambia, quién corre ahora. */
  | { kind: 'castle'; id: string; name: string; count: number; next?: string | null }
  /** Se venció al Rey: el panadero queda libre. */
  | { kind: 'baker' }
  /** Un examen que no salió: cuántos se resolvieron de los que pedía. */
  | { kind: 'examFailed'; solved: number; needed: number };

/**
 * La tarjeta que se enseña tras la escena de victoria al ganar un poder nuevo: **su icono, su nombre y lo que hace**. Tocarla
 * (o su botón) la cierra (`next`); si la pantalla le da `autoMs`, el botón se va llenando en ese tiempo para que se vea que
 * sigue sola (quien la enseña es quien la cierra al acabar).
 */
@Component({
  selector: 'app-runner-card',
  standalone: true,
  imports: [IonIcon, TranslocoPipe, RunnerCageComponent, RunnerLeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  styles: `
    .card-fill {
      animation: card-fill linear forwards;
      transform-origin: left;
    }
    @keyframes card-fill {
      from {
        transform: scaleX(0);
      }
      to {
        transform: scaleX(1);
      }
    }
    /* «¡Libre!» sale cuando la jaula ya se abrió y da el brinco (runner-cage), no antes */
    .rescue-badge {
      animation: rescue-badge 200ms ease-out 1200ms both;
    }
    @keyframes rescue-badge {
      from {
        opacity: 0;
        transform: scale(0.8);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .card-fill {
        display: none;
      }
      .rescue-badge {
        animation: none;
      }
    }
  `,
  template: `
<div class="mx-auto flex w-full max-w-md cursor-pointer flex-col items-center gap-5 px-4 py-8 text-center" data-testid="card" (click)="next.emit()">
  @if (card.kind === 'power') {
  <!-- Un poder nuevo: qué es y qué cambia -->
  <div class="power-card-icon flex h-28 w-28 items-center justify-center rounded-3xl bg-primary/15 shadow-lg" data-testid="power-icon">
    <img [src]="powerIcon(card.power)" alt="" class="h-20 w-auto [image-rendering:pixelated]" />
  </div>
  <span class="badge badge-warning badge-lg font-bold">{{ 'CHESS_RUNNER.powers.new' | transloco }}</span>
  <h2 class="text-2xl font-extrabold" data-testid="power-name">{{ 'CHESS_RUNNER.powers.' + card.power + '.name' | transloco }}</h2>
  <p class="text-base font-semibold text-base-content/80" data-testid="power-desc">{{ 'CHESS_RUNNER.powers.' + card.power + '.desc' | transloco }}</p>
  } @else if (card.kind === 'rescue') {
  <!-- Una jaula que se abre: quien sale va al principio del camino -->
  <app-runner-cage [ids]="card.ids"></app-runner-cage>
  <span class="rescue-badge badge badge-warning badge-lg font-bold" data-testid="rescue-badge">{{ 'CHESS_RUNNER.pack.rescueBadge' | transloco }}</span>
  <h2 class="text-2xl font-extrabold" data-testid="rescue-names">{{ card.names }}</h2>
  <p class="text-base font-semibold text-base-content/80">{{ (card.ids.length > 1 ? 'CHESS_RUNNER.pack.rescueDescMany' : 'CHESS_RUNNER.pack.rescueDesc') | transloco }}</p>
  } @else if (card.kind === 'farewell') {
  <!-- Una despedida: con ternura -->
  <app-runner-leader [characterId]="card.id + '_monstruo'" [zoom]="2"></app-runner-leader>
  <h2 class="text-2xl font-extrabold" data-testid="farewell-name">{{ 'CHESS_RUNNER.pack.farewellTitle' | transloco: { name: card.name } }}</h2>
  <p class="text-base font-semibold text-base-content/80">{{ 'CHESS_RUNNER.pack.farewell.' + card.id | transloco }}</p>
  } @else if (card.kind === 'castle') {
  <!-- Una casilla más de la puerta -->
  <app-runner-leader [characterId]="card.id + '_monstruo'" [zoom]="2"></app-runner-leader>
  <h2 class="text-2xl font-extrabold" data-testid="castle-name">{{ 'CHESS_RUNNER.pack.castleTitle' | transloco: { name: card.name } }}</h2>
  <p class="text-base font-semibold text-base-content/80" data-testid="castle-count">{{ (card.count === 8 ? 'CHESS_RUNNER.pack.castleOpen' : 'CHESS_RUNNER.pack.castleCount') | transloco: { count: card.count } }}</p>
  @if (card.next) {
  <p class="text-base font-semibold text-base-content/80" data-testid="castle-next">{{ 'CHESS_RUNNER.pack.castleNext' | transloco: { name: card.next } }}</p>
  }
  } @else if (card.kind === 'baker') {
  <!-- El final del recorrido -->
  <div class="flex flex-wrap justify-center gap-1" aria-hidden="true">
    @for (id of castleIds; track id) {
    <img [src]="face(id)" alt="" width="36" height="36" class="[image-rendering:pixelated]" />
    }
  </div>
  <span class="badge badge-warning badge-lg font-bold">{{ 'CHESS_RUNNER.pack.rescueBadge' | transloco }}</span>
  <h2 class="text-2xl font-extrabold" data-testid="baker-title">{{ 'CHESS_RUNNER.pack.bakerTitle' | transloco }}</h2>
  <p class="text-base font-semibold text-base-content/80">{{ 'CHESS_RUNNER.pack.bakerDesc' | transloco }}</p>
  } @else if (card.kind === 'examFailed') {
  <!-- Un examen que no salió: no se pierde nada -->
  <h2 class="text-2xl font-extrabold" data-testid="exam-title">{{ 'CHESS_RUNNER.pack.examTitle' | transloco: { solved: card.solved, needed: card.needed } }}</h2>
  <p class="text-base font-semibold text-base-content/80">{{ 'CHESS_RUNNER.pack.examDesc' | transloco }}</p>
  } @else {
  <!-- La bandera de un nivel: su medalla y lo que se entrenó -->
  @if (card.boss; as boss) {
  <!-- Se venció al jefe de la zona: su escudo es el premio -->
  <img [src]="crest(boss)" alt="" class="h-36 w-32 [image-rendering:pixelated]" data-testid="level-crest" />
  <h2 class="text-2xl font-extrabold" data-testid="level-boss">{{ 'CHESS_RUNNER.pack.bossBeaten.' + boss | transloco }}</h2>
  } @else {
  <div class="flex h-28 w-28 items-center justify-center rounded-3xl bg-primary/15 shadow-lg" data-testid="level-flag">
    <ion-icon name="flag" class="h-16 w-16 text-primary"></ion-icon>
  </div>
  }
  <span class="badge badge-warning badge-lg font-bold" data-testid="level-id">{{ 'CHESS_RUNNER.level.done' | transloco: { id: card.id } }}</span>
  <div class="flex items-center gap-1" data-testid="level-medal" [attr.data-medal]="card.medal" role="img"
    [attr.aria-label]="'CHESS_RUNNER.level.medal' | transloco: { count: card.medal }">
    @for (slot of [1, 2, 3]; track slot) {
    <ion-icon [name]="slot <= card.medal ? 'star' : 'star-outline'" class="h-9 w-9"
      [class]="slot <= card.medal ? 'h-9 w-9 text-warning' : 'h-9 w-9 opacity-30'"></ion-icon>
    }
  </div>
  @if (card.cookies > 0) {
  <p class="text-base font-semibold text-base-content/80" data-testid="level-desc">{{ (card.replay ? 'CHESS_RUNNER.level.descReplay' : card.castle ? 'CHESS_RUNNER.level.descCastle' : card.last ? 'CHESS_RUNNER.level.descLast' : 'CHESS_RUNNER.level.desc') | transloco: { cookies: card.cookies } }}</p>
  }
  }
  <button class="btn btn-primary btn-lg relative w-full max-w-xs overflow-hidden font-extrabold" (click)="next.emit(); $event.stopPropagation()"
    data-testid="card-continue">
    @if (autoMs > 0) {
    <!-- Se llena mientras la tarjeta espera: al llenarse, sigue sola -->
    <span class="card-fill pointer-events-none absolute inset-0 bg-primary-content/20" [style.animation-duration.ms]="autoMs"
      aria-hidden="true" data-testid="card-auto"></span>
    }
    <ion-icon name="play-outline" class="relative h-6 w-6"></ion-icon>
    <span class="relative">{{ 'CHESS_RUNNER.continue' | transloco }}</span>
  </button>
</div>
  `,
})
export class RunnerCardComponent {
  constructor() {
    addIcons({ flag, playOutline, star, starOutline });
  }

  @Input({ required: true }) card!: RunnerCard;
  /** En cuánto sigue sola la tarjeta (para llenar el botón); 0, sin aviso. */
  @Input() autoMs = 0;

  @Output() next = new EventEmitter<void>();

  readonly castleIds = CASTLE_IDS;

  face(id: string): string {
    return PackAssetsService.url(PackAssetsService.PACK_BASE, `pack-${id}-marker.png`);
  }

  crest(boss: string): string {
    return PackAssetsService.url(PackAssetsService.BOSSES_BASE, `crest-${boss}.png`);
  }

  /** El icono de un poder, ampliado. */
  powerIcon(power: RunnerPowerId): string {
    return powerIconUrl(power, 8);
  }
}
