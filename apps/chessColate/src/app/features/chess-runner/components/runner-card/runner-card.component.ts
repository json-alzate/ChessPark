import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { CookiesPipe } from '../../pipes/cookies.pipe';
import { addIcons } from 'ionicons';
import { flag, playOutline, refreshOutline, star, starOutline } from 'ionicons/icons';

import { RunnerPowerId } from '../../campaign/runner-curriculum';
import { CASTLE_IDS, GATE_SEATS } from '../../campaign/runner-pack.util';
import { powerIconUrl } from '../../rendering/power-icons';
import { PackAssetsService } from '../../services/pack-assets.service';
import { RunnerCageComponent } from '../runner-cage/runner-cage.component';
import { RunnerLeaderComponent } from '../runner-leader/runner-leader.component';
import { RunnerQuoteComponent } from '../runner-quote/runner-quote.component';

/** Una tarjeta entre escenas: el poder recién ganado o la bandera de un nivel superado. */
export type RunnerCard =
  | { kind: 'power'; power: RunnerPowerId }
  /** La bandera de un nivel: su medalla (1 a 3), el tema que se entrenó y las galletas que regala. */
  | { kind: 'level'; id: string; theme: string; medal: number; cookies: number; purse?: number; replay?: boolean; boss?: string | null; castle?: boolean; last?: boolean }
  /** Se abrió una jaula: quiénes salen, con su nombre. */
  | { kind: 'rescue'; ids: readonly string[]; names: string }
  /** NG se despide. */
  | { kind: 'farewell'; id: string; name: string }
  /** Un personaje llega a su casilla de la puerta del castillo y, si cambia, quién corre ahora. */
  | { kind: 'castle'; id: string; name: string; count: number; next?: string | null }
  /** Se venció al Rey: el panadero queda libre. */
  | { kind: 'baker' }
  /** Cayó a un vacío: el personaje muere, se cobran galletas y se repite el tramo desde el principio de la puerta. */
  /** Murió: cayó a un vacío o lo tumbó lo que tiró el jefe (`boss`). `lost`: lo que estaba en juego; `cost`: lo que se le quitó de la bolsa. */
  | { kind: 'fell'; id: string; cost: number; lost?: number; boss?: string | null }
  /** Un golpe al jefe en la batalla (un ejercicio resuelto): cuánta vida le queda. */
  | { kind: 'bossHit'; boss: string; left: number; total: number }
  /** Un examen que no salió: cuántos se resolvieron de los que pedía. */
  | { kind: 'examFailed'; solved: number; needed: number };

/**
 * La tarjeta que se enseña tras la escena de victoria al ganar un poder nuevo: **su icono, su nombre y lo que hace**. Tocarla
 * (o su botón) la cierra (`next`); si la pantalla le da `autoMs`, el botón se va llenando en ese tiempo para que se vea que
 * sigue sola (quien la enseña es quien la cierra al acabar).
 */
/** Celda de las tiras de cada jefe (la de `bosses.json`). */
const BOSS_CELLS: Readonly<Record<string, { w: number; h: number }>> = {
  ardilla: { w: 100, h: 84 },
  conejo: { w: 92, h: 88 },
  mono: { w: 104, h: 80 },
  caballo: { w: 96, h: 88 },
  elefante: { w: 112, h: 84 },
  tortuga: { w: 112, h: 76 },
  rey: { w: 120, h: 104 },
};
/** Las piezas de armadura de hojalata de cada jefe animal: pierde una por golpe (sueltas en `boss-<id>-armor.png`, de 28×28). */
const ARMOR_PIECES = 4;

@Component({
  selector: 'app-runner-card',
  standalone: true,
  imports: [CookiesPipe, IonIcon, TranslocoPipe, RunnerCageComponent, RunnerLeaderComponent, RunnerQuoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  styles: `
    /* El jefe vencido: su tira de dos cuadros, a saltos (steps), cuatro veces por segundo */
    /* La pieza de armadura que se cae con el golpe: salta del jefe, da vueltas y cae rebotando */
    .armor-piece {
      background-repeat: no-repeat;
      animation: armor-off 1.1s cubic-bezier(0.3, 0.7, 0.6, 1) 0.12s both;
    }
    @keyframes armor-off {
      0% {
        transform: translate(0, 0) rotate(0deg);
        opacity: 1;
      }
      35% {
        transform: translate(54px, -70px) rotate(200deg);
      }
      75% {
        transform: translate(96px, 30px) rotate(400deg);
        opacity: 1;
      }
      88% {
        transform: translate(104px, 14px) rotate(430deg);
      }
      100% {
        transform: translate(112px, 30px) rotate(450deg);
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .armor-piece {
        animation: none;
        opacity: 0;
      }
    }
    .boss-ko {
      background-repeat: no-repeat;
      background-position: 0 0;
      animation: boss-ko 0.5s steps(2) infinite;
    }
    @keyframes boss-ko {
      to {
        background-position: calc(var(--strip) * -1) 0;
      }
    }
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
    /* La caída: centrada en la pantalla, como un «KO» de juego */
    .card-centered {
      min-height: calc(100dvh - 56px - env(safe-area-inset-top, 0px));
      justify-content: center;
    }
    /* El personaje cae en su casilla y rebota; el «KO» se estampa después; el golpe de galletas tiembla */
    .fell-drop {
      animation: fell-drop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    @keyframes fell-drop {
      from {
        opacity: 0;
        transform: translateY(-40px) rotate(-8deg);
      }
    }
    .fell-ko {
      animation: fell-ko 0.3s ease-out 0.45s both;
    }
    @keyframes fell-ko {
      from {
        opacity: 0;
        transform: scale(2.2);
      }
    }
    .fell-cost {
      animation: fell-cost 0.45s ease-out 0.25s both;
    }
    @keyframes fell-cost {
      0% {
        opacity: 0;
        transform: scale(0.6);
      }
      50% {
        opacity: 1;
        transform: scale(1.08);
      }
      65% {
        transform: translateX(-4px);
      }
      80% {
        transform: translateX(4px);
      }
      100% {
        transform: none;
      }
    }
    /* La bandera: entra de golpe; detrás, unos destellos que giran despacio */
    .level-pop {
      animation: level-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    @keyframes level-pop {
      from {
        opacity: 0;
        transform: scale(0.4) rotate(-10deg);
      }
    }
    .level-rays {
      background: repeating-conic-gradient(color-mix(in oklab, var(--color-primary) 30%, transparent) 0deg 12deg, transparent 12deg 30deg);
      mask-image: radial-gradient(circle, black 30%, transparent 70%);
      animation: level-rays 12s linear infinite;
    }
    @keyframes level-rays {
      to {
        transform: rotate(360deg);
      }
    }
    .level-star {
      animation: level-star 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    .level-star-on {
      filter: drop-shadow(0 0 8px color-mix(in oklab, var(--color-warning) 60%, transparent));
    }
    @keyframes level-star {
      from {
        opacity: 0;
        transform: translateY(-24px) scale(1.6);
      }
    }
    .level-cookies {
      animation: level-star 0.4s ease-out 0.9s both;
    }
    @media (prefers-reduced-motion: reduce) {
      .level-pop,
      .level-rays,
      .level-star,
      .level-cookies,
      .fell-drop,
      .fell-ko,
      .fell-cost {
        animation: none;
      }
      .card-fill {
        display: none;
      }
      .rescue-badge {
        animation: none;
      }
    }
  `,
  template: `
<div class="mx-auto flex w-full max-w-md cursor-pointer flex-col items-center gap-5 px-4 py-8 text-center" data-testid="card" (click)="next.emit()"
  [class.card-centered]="card.kind === 'fell' || card.kind === 'level'">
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
  } @else if (card.kind === 'fell') {
  <!-- Murió (un vacío o lo que tiró el jefe): pierde lo que tenía en juego y algo de la bolsa, y vuelve al principio del tramo. Como
       una pantalla de «KO»: el personaje cae en su casilla, el golpe de galletas en grande y, debajo, de dónde salió cada parte -->
  <div class="fell-drop relative flex h-28 w-28 items-center justify-center rounded-3xl bg-error/15 ring-2 ring-error/40" data-testid="fell-face">
    <app-runner-leader [characterId]="card.id + '_monstruo'" [zoom]="2" class="grayscale"></app-runner-leader>
    <span class="fell-ko absolute -right-3 -top-3 rotate-12 rounded-lg bg-error px-2 py-0.5 text-sm font-black tracking-wider text-error-content shadow-lg" aria-hidden="true">KO</span>
  </div>
  <h2 class="text-3xl font-extrabold text-error" data-testid="fell-title">
    {{ card.boss ? ('CHESS_RUNNER.fell.byBoss.' + card.boss | transloco) : ('CHESS_RUNNER.fell.title' | transloco) }}
  </h2>
  @if ((card.lost ?? 0) + card.cost > 0) {
  <p class="fell-cost -mt-2 flex items-center gap-2 rounded-2xl bg-error/10 px-5 py-2 text-5xl font-black tabular-nums text-error" data-testid="fell-cost">
    −{{ (card.lost ?? 0) + card.cost | cookies }}<img src="assets/images/cookie-logo.png" alt="" width="44" height="33" class="[image-rendering:pixelated]" />
  </p>
  <!-- De dónde salen: lo que llevaba en la carrera y lo que se cobra de la bolsa -->
  <dl class="-mt-1 flex w-full max-w-xs gap-2" data-testid="fell-breakdown"
    [attr.aria-label]="'CHESS_RUNNER.fell.breakdown' | transloco: { lost: card.lost ?? 0, cost: card.cost }">
    <div class="flex-1 rounded-xl bg-base-100 px-2 py-2 ring-1 ring-base-content/10" [class.opacity-50]="!(card.lost ?? 0)">
      <dt class="text-[10px] font-bold uppercase tracking-wide text-base-content/60">{{ 'CHESS_RUNNER.fell.stakeLabel' | transloco }}</dt>
      <dd class="text-lg font-extrabold tabular-nums text-error">−{{ card.lost ?? 0 | cookies }}</dd>
    </div>
    <div class="flex-1 rounded-xl bg-base-100 px-2 py-2 ring-1 ring-base-content/10" [class.opacity-50]="!card.cost">
      <dt class="text-[10px] font-bold uppercase tracking-wide text-base-content/60">{{ 'CHESS_RUNNER.fell.purseLabel' | transloco }}</dt>
      <dd class="text-lg font-extrabold tabular-nums text-error">−{{ card.cost | cookies }}</dd>
    </div>
  </dl>
  }
  <p class="flex max-w-xs items-start gap-2 text-left text-sm font-semibold text-base-content/70">
    <ion-icon name="refresh-outline" class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true"></ion-icon>
    <span>{{ (card.boss ? 'CHESS_RUNNER.fell.descBoss' : 'CHESS_RUNNER.fell.desc') | transloco: { name: card.boss ? ('CHESS_RUNNER.bossFight.name.' + card.boss | transloco) : '' } }}</span>
  </p>
  } @else if (card.kind === 'bossHit') {
  <!-- Un golpe al jefe: lo encaja (su tira de golpe) y se ve cuánta vida le queda -->
  <!-- Un golpe al jefe: lo encaja (su tira de golpe, ya con una pieza de armadura menos) y la pieza sale volando -->
  @if (bossCell(card.boss); as cell) {
  <div class="relative" [style.width.px]="cell.w * 2" [style.height.px]="cell.h * 2">
    <div class="boss-ko [image-rendering:pixelated]" data-testid="boss-hit" [attr.data-armor]="card.left" [style.width.px]="cell.w * 2" [style.height.px]="cell.h * 2"
      [style.background-image]="'url(' + bossHurt(card.boss, card.left) + ')'" [style.background-size]="cell.w * 4 + 'px ' + cell.h * 2 + 'px'"
      [style.--strip]="cell.w * 4 + 'px'"></div>
    @if (lostPiece(card.left); as piece) {
    <div class="armor-piece pointer-events-none absolute [image-rendering:pixelated]" data-testid="boss-armor-piece" aria-hidden="true"
      [style.left.px]="cell.w - 28" [style.top.px]="cell.h * 0.6 - 28" [style.width.px]="56" [style.height.px]="56"
      [style.background-image]="'url(' + armorStrip(card.boss) + ')'" [style.background-size]="(56 * 4) + 'px 56px'"
      [style.background-position]="(-56 * piece.index) + 'px 0'"></div>
    }
  </div>
  }
  <h2 class="text-3xl font-extrabold text-error" data-testid="boss-hit-title">{{ 'CHESS_RUNNER.bossFight.hitTitle' | transloco }}</h2>
  <div class="flex w-56 gap-1.5" role="img" [attr.aria-label]="'CHESS_RUNNER.bossFight.hp' | transloco: { left: card.left, total: card.total }">
    @for (slot of pips(card.total); track slot) {
    <span class="h-3 flex-1 rounded-full" [class.bg-error]="slot < card.left" [class.bg-base-content/15]="slot >= card.left"></span>
    }
  </div>
  <p class="text-base font-semibold text-base-content/80" data-testid="boss-hit-left">
    {{ (card.left > 1 ? 'CHESS_RUNNER.bossFight.hitLeft' : card.left === 1 ? 'CHESS_RUNNER.bossFight.hitLeftOne' : 'CHESS_RUNNER.bossFight.hitLast')
       | transloco: { name: ('CHESS_RUNNER.bossFight.name.' + card.boss | transloco), who: ('CHESS_RUNNER.bossFight.who.' + card.boss | transloco), left: card.left } }}
  </p>
  } @else if (card.kind === 'farewell') {
  <!-- Una despedida: con ternura -->
  <app-runner-leader [characterId]="card.id + '_monstruo'" [zoom]="2"></app-runner-leader>
  <h2 class="text-2xl font-extrabold" data-testid="farewell-name">{{ 'CHESS_RUNNER.pack.farewellTitle' | transloco: { name: card.name } }}</h2>
  <p class="text-base font-semibold text-base-content/80">{{ 'CHESS_RUNNER.pack.farewell.' + card.id | transloco }}</p>
  } @else if (card.kind === 'castle') {
  <!-- Una casilla más de la puerta -->
  <app-runner-leader [characterId]="card.id + '_monstruo'" [zoom]="2"></app-runner-leader>
  <h2 class="text-2xl font-extrabold" data-testid="castle-name">{{ 'CHESS_RUNNER.pack.castleTitle' | transloco: { name: card.name } }}</h2>
  <p class="text-base font-semibold text-base-content/80" data-testid="castle-count">{{ (card.count >= gateSeats ? 'CHESS_RUNNER.pack.castleOpen' : 'CHESS_RUNNER.pack.castleCount') | transloco: { count: card.count } }}</p>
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
  <!-- Se venció al jefe de la zona: sentado y mareado (su animación de vencido), con su escudo; recupera su color y devuelve lo del panadero -->
  <div class="flex items-end gap-3" data-testid="level-boss-ko">
    @if (bossCell(boss); as cell) {
    <div class="boss-ko [image-rendering:pixelated]" data-testid="level-boss-defeated" [style.width.px]="cell.w * 2" [style.height.px]="cell.h * 2"
      [style.background-image]="'url(' + bossStrip(boss) + ')'" [style.background-size]="cell.w * 4 + 'px ' + cell.h * 2 + 'px'"
      [style.--strip]="cell.w * 4 + 'px'"></div>
    }
    <img [src]="crest(boss)" alt="" class="h-20 w-[4.5rem] [image-rendering:pixelated]" data-testid="level-crest" />
  </div>
  <h2 class="text-2xl font-extrabold" data-testid="level-boss">{{ 'CHESS_RUNNER.bossFight.won.' + boss | transloco }}</h2>
  <p class="text-base font-semibold text-base-content/80" data-testid="level-boss-tool">{{ 'CHESS_RUNNER.bossFight.tool.' + boss | transloco }}</p>
  } @else {
  <!-- La bandera, con destellos que giran detrás, como al pasar de fase en un juego -->
  <div class="relative flex h-40 w-40 items-center justify-center">
    <span class="level-rays pointer-events-none absolute inset-0 rounded-full" aria-hidden="true"></span>
    <div class="level-pop relative flex h-28 w-28 items-center justify-center rounded-3xl bg-primary/20 shadow-lg ring-2 ring-primary/50" data-testid="level-flag">
      <ion-icon name="flag" class="h-16 w-16 text-primary"></ion-icon>
    </div>
  </div>
  }
  <span class="badge badge-warning badge-lg -mt-2 font-extrabold" data-testid="level-id">{{ 'CHESS_RUNNER.level.done' | transloco: { id: card.id } }}</span>
  <!-- Las estrellas caen una a una; las ganadas brillan -->
  <div class="flex items-end gap-2" data-testid="level-medal" [attr.data-medal]="card.medal" role="img"
    [attr.aria-label]="'CHESS_RUNNER.level.medal' | transloco: { count: card.medal }">
    @for (slot of [1, 2, 3]; track slot) {
    <ion-icon [name]="slot <= card.medal ? 'star' : 'star-outline'" [style.animation-delay.ms]="250 + slot * 180"
      [class]="'level-star ' + (slot === 2 ? 'h-14 w-14 ' : 'h-11 w-11 ') + (slot <= card.medal ? 'level-star-on text-warning' : 'opacity-25')"></ion-icon>
    }
  </div>
  <!-- El premio en grande; la frase dice qué pasa en el camino -->
  @if (card.cookies > 0) {
  <p class="level-cookies -my-1 flex items-center gap-2 rounded-2xl bg-warning/10 px-5 py-1.5 text-4xl font-black tabular-nums text-warning" data-testid="level-cookies">
    +{{ card.cookies | cookies }}<img src="assets/images/cookie-logo.png" alt="" width="40" height="30" class="[image-rendering:pixelated]" />
  </p>
  }
  <p class="text-base font-semibold text-base-content/80" data-testid="level-desc">{{ (card.replay ? 'CHESS_RUNNER.level.descReplay' : card.castle ? 'CHESS_RUNNER.level.descCastle' : card.last ? 'CHESS_RUNNER.level.descLast' : 'CHESS_RUNNER.level.desc') | transloco: { cookies: card.cookies } }}</p>
  @if (card.purse) {
  <p class="-mt-4 text-xs font-semibold text-base-content/60" data-testid="level-purse">{{ 'CHESS_RUNNER.level.purse' | transloco: { cookies: card.cookies, max: card.purse } }}</p>
  }
  <!-- Una frase corta de ajedrez que va cambiando mientras la tarjeta espera (y cada bandera empieza por otra) -->
  <app-runner-quote class="max-w-xs" [rotate]="true" data-testid="level-quote"></app-runner-quote>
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
    addIcons({ flag, playOutline, refreshOutline, star, starOutline });
  }

  @Input({ required: true }) card!: RunnerCard;
  /** En cuánto sigue sola la tarjeta (para llenar el botón); 0, sin aviso. */
  @Input() autoMs = 0;

  @Output() next = new EventEmitter<void>();

  readonly castleIds = CASTLE_IDS;
  readonly gateSeats = GATE_SEATS;

  face(id: string): string {
    return PackAssetsService.url(PackAssetsService.PACK_BASE, `pack-${id}-marker.png`);
  }

  /** El tamaño de la celda de cada jefe (sus tiras, `bosses.json`). */
  bossCell(boss: string): { w: number; h: number } | null {
    return BOSS_CELLS[boss] ?? null;
  }

  /** La tira de «golpe» de un jefe (2 cuadros), con las piezas de armadura que le quedan (`armor`, 1–3; si no, entero). */
  bossHurt(boss: string, armor?: number): string {
    const suffix = armor !== undefined && armor >= 1 && armor < ARMOR_PIECES && boss !== 'rey' ? `-a${armor}` : '';
    return PackAssetsService.url(PackAssetsService.BOSSES_BASE, `boss-${boss}-hurt${suffix}.png`);
  }

  /** Las piezas sueltas de la armadura de un jefe, en el orden en que se pierden. */
  armorStrip(boss: string): string {
    return PackAssetsService.url(PackAssetsService.BOSSES_BASE, `boss-${boss}-armor.png`);
  }

  /** La pieza que acaba de perder, quedándole `left` golpes: la primera de la tira con el primer golpe, el peto con el último. */
  lostPiece(left: number): { index: number } | null {
    const index = ARMOR_PIECES - left - 1;
    return index >= 0 && index < ARMOR_PIECES ? { index } : null;
  }

  pips(total: number): number[] {
    return Array.from({ length: total }, (_, i) => i);
  }

  /** La tira de «vencido» de un jefe (sentado y mareado, 2 cuadros). */
  bossStrip(boss: string): string {
    return PackAssetsService.url(PackAssetsService.BOSSES_BASE, `boss-${boss}-defeated.png`);
  }

  crest(boss: string): string {
    return PackAssetsService.url(PackAssetsService.BOSSES_BASE, `crest-${boss}.png`);
  }

  /** El icono de un poder, ampliado. */
  powerIcon(power: RunnerPowerId): string {
    return powerIconUrl(power, 8);
  }
}
