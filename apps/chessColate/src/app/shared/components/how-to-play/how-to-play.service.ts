import { Injectable, signal } from '@angular/core';

/** Prefijo de la clave de localStorage que recuerda que ya se leyó el «Cómo se juega» de un modo. */
export const HOW_TO_PLAY_KEY_PREFIX = 'chessColate_howto_';

/**
 * Cómo está la tarjeta de un modo:
 * - `auto`: sale sola porque es la primera vez (la pantalla puede esconderla mientras se juega).
 * - `manual`: el jugador la abrió con el botón; se queda hasta que la cierre.
 * - `closed`: cerrada.
 */
type HowToPlayState = 'auto' | 'manual' | 'closed';

/**
 * Estado de las tarjetas «Cómo se juega» de cada modo (Coordenadas, Topo, Caballo, Chess960, Racha).
 *
 * La primera vez que se entra a un modo la tarjeta sale sola; al tocar «Entendido» se recuerda en
 * `localStorage` (`chessColate_howto_<modo>`, solo en el dispositivo) y ya no vuelve a salir sola.
 * El botón «Cómo se juega» la vuelve a abrir cuando se quiera.
 */
@Injectable({ providedIn: 'root' })
export class HowToPlayService {
  private readonly states = signal<Record<string, HowToPlayState>>({});
  /** Modos cuya pantalla esconde ahora la tarjeta que salió sola (p. ej. mientras se juega). */
  private readonly autoHidden = signal<Record<string, boolean>>({});

  /** La primera vez en la sesión que se pinta la tarjeta de un modo: sale sola si nunca se leyó. */
  register(mode: string): void {
    if (this.states()[mode]) return;
    this.set(mode, this.wasSeen(mode) ? 'closed' : 'auto');
  }

  /** La pantalla esconde (o vuelve a dejar ver) la tarjeta que salió sola; la abierta con el botón se queda. */
  setAutoHidden(mode: string, hidden: boolean): void {
    if ((this.autoHidden()[mode] ?? false) === hidden) return;
    this.autoHidden.update((all) => ({ ...all, [mode]: hidden }));
  }

  /** Si la tarjeta se ve ahora mismo. */
  isVisible(mode: string): boolean {
    const state = this.states()[mode];
    return state === 'manual' || (state === 'auto' && !this.autoHidden()[mode]);
  }

  /** El botón «Cómo se juega»: la cierra si está a la vista; si no, la abre. */
  toggle(mode: string): void {
    if (this.isVisible(mode)) {
      this.dismiss(mode);
    } else {
      this.set(mode, 'manual');
    }
  }

  /** «Entendido»: se cierra y no vuelve a salir sola. */
  dismiss(mode: string): void {
    this.set(mode, 'closed');
    try {
      localStorage.setItem(HOW_TO_PLAY_KEY_PREFIX + mode, '1');
    } catch {
      // localStorage no disponible: se cierra igual, solo que volverá a salir la próxima vez
    }
  }

  private wasSeen(mode: string): boolean {
    try {
      return localStorage.getItem(HOW_TO_PLAY_KEY_PREFIX + mode) === '1';
    } catch {
      return false;
    }
  }

  private set(mode: string, state: HowToPlayState): void {
    this.states.update((all) => ({ ...all, [mode]: state }));
  }
}
