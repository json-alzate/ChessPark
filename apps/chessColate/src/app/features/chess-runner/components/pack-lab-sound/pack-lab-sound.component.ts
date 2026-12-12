import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, OnDestroy, OnInit } from '@angular/core';
// @ts-ignore
import { Howler } from 'howler';

import { SoundsService } from '@chesspark/common-utils';

import { RunnerMusicService } from '../../services/runner-music.service';

/**
 * Prueba de sonido del Laboratorio (para diagnosticar en el móvil): enseña el estado de los dos motores de sonido —Howler, el de las
 * piezas del tablero, y el sintetizador del juego— y deja tocar un sonido de cada uno y uno con un `<audio>` normal, para saber cuál
 * falla en un dispositivo. No guarda nada.
 */
@Component({
  selector: 'app-pack-lab-sound',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="space-y-3" data-testid="lab-sound">
      <h3 class="text-xl font-semibold mb-2">Prueba de sonido</h3>
      <p class="text-sm text-base-content/60">Toca cada botón y dime cuál suena. Los estados deberían quedar en «running».</p>
      <div class="grid grid-cols-1 gap-2">
        <button type="button" class="btn btn-soft btn-primary justify-between" (click)="piece()" data-testid="lab-sound-piece">
          <span>1 · Pieza del tablero (Howler)</span><span class="font-mono text-xs">{{ howler }}</span>
        </button>
        <button type="button" class="btn btn-soft btn-primary justify-between" (click)="game()" data-testid="lab-sound-game">
          <span>2 · Efecto del juego (sintetizador)</span><span class="font-mono text-xs">{{ synth }}</span>
        </button>
        <button type="button" class="btn btn-soft btn-primary justify-between" (click)="plain()" data-testid="lab-sound-plain">
          <span>3 · Audio normal del navegador</span><span class="font-mono text-xs">{{ plainState }}</span>
        </button>
      </div>
      <p class="break-all font-mono text-xs text-base-content/60" data-testid="lab-sound-info">{{ info }}</p>
    </section>
  `,
})
export class PackLabSoundComponent implements OnInit, OnDestroy {
  private readonly sounds = inject(SoundsService);
  private readonly music = inject(RunnerMusicService);
  private readonly cdr = inject(ChangeDetectorRef);
  private timer: ReturnType<typeof setInterval> | null = null;

  howler = '—';
  synth = '—';
  plainState = '—';
  info = '';

  ngOnInit(): void {
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 500);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  piece(): void {
    void Howler.ctx?.resume?.();
    this.sounds.playMoveSound();
    this.refresh();
  }

  game(): void {
    this.music.testSfx();
    this.refresh();
  }

  plain(): void {
    const audio = new Audio('assets/sounds/lisp/Capture.mp3');
    audio
      .play()
      .then(() => (this.plainState = 'ok'))
      .catch((error: unknown) => (this.plainState = String((error as Error)?.name ?? error)))
      .finally(() => this.cdr.markForCheck());
  }

  private refresh(): void {
    const ctx = Howler.ctx as AudioContext | undefined;
    const d = this.music.diagnose();
    this.howler = `${ctx?.state ?? 'sin ctx'}${Howler.usingWebAudio ? '' : ' (html5)'}${Howler._muted ? ' MUTE' : ''}`;
    this.synth = `${d.state}${d.enabled ? '' : ' (apagado)'}`;
    this.info = `${navigator.userAgent} · volumen Howler ${Howler.volume()}`;
    this.cdr.markForCheck();
  }
}
