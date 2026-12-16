import { Injectable, inject } from '@angular/core';
import { ConfettiService } from '@chesspark/common-utils';

import { SoundSettingsService } from '@core/app/sound-settings.service';

import { CELEBRATION_JINGLES, CelebrationSound, midiToHz } from './celebration-jingles';

/**
 * Cuánto se celebra, según lo logrado (STYLE_GUIDE, «Estilo con alma de juego»):
 * - `record`: récord nuevo. Confeti dorado y fanfarria.
 * - `goal`: meta cumplida (recorrido completo, set terminado, reto superado). Confeti dorado y arpegio.
 * - `improve`: mejora sin récord (una vuelta mejor que la anterior, igualar el récord). Un golpe corto de confeti y dos notas.
 * Un fin normal o una derrota no se celebran: no se llama.
 */
export type CelebrationLevel = CelebrationSound;

export interface CelebrateOptions {
  /** Si suena (un modo puede callarla). Por encima manda el ajuste global «Sonido»: apagado, nunca suena. */
  sound?: boolean;
}

/**
 * Las celebraciones de toda la app: confeti y un jingle corto al estilo del Chess Runner.
 *
 * Con «reducir movimiento» no hay confeti (el sonido sí, si está activo). Con el ajuste global «Sonido»
 * apagado (`SoundSettingsService`) solo hay confeti. Nunca bloquea
 * ni hace esperar: lanza y vuelve. No toca la sesión de audio de iOS: con el iPhone en silencio, la
 * celebración también calla y no corta la música de otras apps (eso queda para el Runner y Topo).
 */
@Injectable({ providedIn: 'root' })
export class CelebrationService {
  private readonly confetti = inject(ConfettiService);
  private readonly soundSettings = inject(SoundSettingsService);
  private ctx: AudioContext | null = null;

  celebrate(level: CelebrationLevel, options: CelebrateOptions = {}): void {
    if (!this.reducedMotion()) {
      if (level === 'improve') {
        this.confetti.launchFromPosition(0.5, 0.35, undefined, { particleCount: 70, spread: 80, startVelocity: 35 });
      } else {
        this.confetti.launchTheme('gold', level === 'goal' ? { ticks: 70 } : undefined);
      }
    }
    if (options.sound !== false) this.play(level);
  }

  /** Solo el jingle, sin confeti (para logros pequeños dentro de una partida). */
  play(sound: CelebrationSound): void {
    if (!this.soundSettings.enabled()) return;
    const ctx = this.context();
    if (!ctx) return;
    const jingle = CELEBRATION_JINGLES[sound];
    const start = ctx.currentTime + 0.02;
    const out = ctx.createGain();
    out.gain.value = jingle.volume;
    out.connect(ctx.destination);
    for (const note of jingle.notes) {
      const at = start + note.at * jingle.step;
      const end = at + note.len * jingle.step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = midiToHz(note.midi);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(1, at + 0.005);
      gain.gain.setValueAtTime(1, Math.max(at + 0.006, end - 0.03));
      gain.gain.exponentialRampToValueAtTime(0.0001, end + 0.06);
      osc.connect(gain);
      gain.connect(out);
      osc.start(at);
      osc.stop(end + 0.08);
      osc.onended = () => gain.disconnect();
    }
  }

  private context(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.ctx ??= new Ctor();
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }

  private reducedMotion(): boolean {
    return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }
}
