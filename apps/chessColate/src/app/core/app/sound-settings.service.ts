import { Injectable, inject, signal } from '@angular/core';
import { SoundsService } from '@chesspark/common-utils';

/** Clave de localStorage: `'off'` si el usuario apagó el sonido; sin valor (o `'on'`), suena. */
const SOUND_STORAGE_KEY = 'chessColate_sound';

/**
 * Ajuste global «Sonido» (sí/no) de toda la app, guardado solo en el dispositivo.
 *
 * Manda sobre los sonidos de las jugadas, el acierto y el error (`SoundsService`) y sobre el
 * jingle de las celebraciones (`CelebrationService`: apagado, solo confeti). No toca la voz de
 * Topo (es parte del juego y tiene su propio ajuste) ni la música y los efectos del Chess Runner
 * (tiene su propio mezclador).
 */
@Injectable({ providedIn: 'root' })
export class SoundSettingsService {
  private readonly sounds = inject(SoundsService);

  readonly enabled = signal(true);

  /** Aplica lo guardado en el dispositivo. Se llama una vez al arrancar la app. */
  init(): void {
    this.apply(this.readStored());
  }

  setEnabled(enabled: boolean): void {
    if (enabled === this.enabled()) return;
    this.apply(enabled);
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {
      // Si localStorage no está disponible, el ajuste dura hasta cerrar la app
    }
  }

  toggle(): void {
    this.setEnabled(!this.enabled());
  }

  private apply(enabled: boolean): void {
    this.enabled.set(enabled);
    this.sounds.setEnabled(enabled);
  }

  private readStored(): boolean {
    try {
      return localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
    } catch {
      return true;
    }
  }
}
