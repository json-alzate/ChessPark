import { Component, inject } from '@angular/core';
import { NgClass } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add, musicalNotes, remove, sparkles, volumeHigh, volumeMute } from 'ionicons/icons';
import { TranslocoPipe } from '@jsverse/transloco';

import { RunnerMusicService, RunnerVolumes } from '../../services/runner-music.service';

/** Cuántos escalones tiene cada control (cada uno, un 10 %). */
const STEPS = 10;

interface VolumeRow {
  kind: keyof RunnerVolumes;
  icon: string;
  /** Clases del escalón encendido (cada control, su color). */
  lit: string;
  text: string;
}

const ROWS: readonly VolumeRow[] = [
  { kind: 'music', icon: 'musical-notes', lit: 'bg-primary shadow-[0_0_10px] shadow-primary/70', text: 'text-primary' },
  { kind: 'sfx', icon: 'sparkles', lit: 'bg-warning shadow-[0_0_10px] shadow-warning/70', text: 'text-warning' },
];

/**
 * El panel de volumen del Chess Runner: encender o apagar el sonido y, por separado, el volumen de la música y el de los efectos,
 * como un ecualizador de barras que crecen. Lo guarda `RunnerMusicService` (se recuerda); al mover el de efectos suena una galleta.
 */
@Component({
  selector: 'app-runner-volume',
  standalone: true,
  imports: [IonIcon, NgClass, TranslocoPipe],
  template: `
    <div class="flex flex-col gap-4" data-testid="volume-panel">
      <!-- Todo el sonido, de un toque -->
      <label class="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-base-200 px-4 py-3">
        <span class="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider">
          <ion-icon [name]="enabled() ? 'volume-high' : 'volume-mute'" class="h-5 w-5"></ion-icon>
          {{ 'CHESS_RUNNER.volume.sound' | transloco }}
        </span>
        <input type="checkbox" class="toggle toggle-primary" [checked]="enabled()" (change)="music.toggle()" data-testid="volume-sound" />
      </label>

      @for (row of rows; track row.kind) {
      <div class="flex flex-col gap-2 transition-opacity" [class.opacity-40]="!enabled()" [attr.data-testid]="'volume-' + row.kind">
        <div class="flex items-center justify-between px-1">
          <span class="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-base-content/70">
            <ion-icon [name]="row.icon" class="h-4 w-4" [ngClass]="row.text"></ion-icon>
            {{ 'CHESS_RUNNER.volume.' + row.kind | transloco }}
          </span>
          <span class="font-black tabular-nums" [ngClass]="row.text" [attr.data-testid]="'volume-' + row.kind + '-value'">{{ percent(row.kind) }}%</span>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" class="btn btn-square size-11 lg:size-9 btn-ghost bg-base-200" (click)="nudge(row.kind, -1)"
            [attr.aria-label]="'CHESS_RUNNER.volume.down' | transloco: { name: ('CHESS_RUNNER.volume.' + row.kind | transloco) }">
            <ion-icon name="remove" class="h-5 w-5"></ion-icon>
          </button>
          <!-- Las barras: tocar una deja el volumen ahí; con el teclado, las flechas -->
          <div class="flex h-10 flex-1 items-end gap-1 rounded-xl bg-base-300/60 px-2 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-primary"
            role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="percent(row.kind)"
            [attr.aria-label]="'CHESS_RUNNER.volume.' + row.kind | transloco" (keydown)="onKey(row.kind, $event)">
            @for (step of steps; track step) {
            <button type="button" tabindex="-1" class="flex-1 rounded-[3px] transition-all duration-100"
              [style.height.%]="34 + step * (66 / (steps.length - 1))"
              [ngClass]="step < level(row.kind) ? row.lit : 'bg-base-content/15'"
              (click)="set(row.kind, step + 1 === level(row.kind) ? step : step + 1)" [attr.aria-hidden]="true"></button>
            }
          </div>
          <button type="button" class="btn btn-square size-11 lg:size-9 btn-ghost bg-base-200" (click)="nudge(row.kind, 1)"
            [attr.aria-label]="'CHESS_RUNNER.volume.up' | transloco: { name: ('CHESS_RUNNER.volume.' + row.kind | transloco) }">
            <ion-icon name="add" class="h-5 w-5"></ion-icon>
          </button>
        </div>
      </div>
      }
    </div>
  `,
})
export class RunnerVolumeComponent {
  readonly music = inject(RunnerMusicService);
  readonly enabled = this.music.enabled;
  readonly rows = ROWS;
  readonly steps = Array.from({ length: STEPS }, (_, i) => i);

  constructor() {
    addIcons({ add, remove, musicalNotes, sparkles, volumeHigh, volumeMute });
  }

  /** En qué escalón está (0–`STEPS`). */
  level(kind: keyof RunnerVolumes): number {
    return Math.round(this.music.volumes()[kind] * STEPS);
  }

  percent(kind: keyof RunnerVolumes): number {
    return this.level(kind) * (100 / STEPS);
  }

  /** Lo deja en el escalón `level`; tocar el escalón en el que ya está lo baja uno (así se puede llegar a 0 tocando el primero). */
  set(kind: keyof RunnerVolumes, level: number): void {
    this.music.setVolume(kind, Math.min(STEPS, Math.max(0, level)) / STEPS);
  }

  nudge(kind: keyof RunnerVolumes, by: number): void {
    this.set(kind, this.level(kind) + by);
  }

  onKey(kind: keyof RunnerVolumes, event: KeyboardEvent): void {
    const by = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
    if (event.key === 'Home') this.set(kind, 0);
    else if (event.key === 'End') this.set(kind, STEPS);
    else if (by) this.nudge(kind, by);
    else return;
    event.preventDefault();
    // Que las flechas no hagan saltar al perrito ni desplacen la página
    event.stopPropagation();
  }
}
