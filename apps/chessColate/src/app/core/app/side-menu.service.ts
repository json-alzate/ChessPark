import { Injectable, signal } from '@angular/core';

const COLLAPSED_KEY = 'chessColate_menu_collapsed';

/**
 * Preferencia del menú lateral fijo de escritorio: expandido (iconos y nombres) o contraído a una franja con
 * solo los iconos, como en la web de Gemini. Se recuerda en el dispositivo (`localStorage`). En el móvil el menú
 * es un cajón y siempre sale expandido: la preferencia solo cuenta con el menú fijo a la vista.
 */
@Injectable({ providedIn: 'root' })
export class SideMenuService {
  readonly collapsed = signal(this.read());

  toggle(): void {
    const next = !this.collapsed();
    this.collapsed.set(next);
    try {
      if (next) {
        localStorage.setItem(COLLAPSED_KEY, 'true');
      } else {
        localStorage.removeItem(COLLAPSED_KEY);
      }
    } catch {
      // Sin almacenamiento (modo privado) la preferencia dura lo que la sesión
    }
  }

  private read(): boolean {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  }
}
