/**
 * Menú lateral fijo en escritorio.
 *
 * Desde 1280 px el menú deja de ser un cajón tras la hamburguesa y se queda a la izquierda
 * (`ion-split-pane`), así los modos se ven sin abrir nada. En las pantallas de juego a pantalla completa
 * (las que llevan su propia barra en vez de `app-navbar`: una sesión, Racha, Topo, Pájaro carpintero,
 * Chess Runner y el reproductor de una partida) no se muestra: ahí manda el tablero y salir es la ✕ de
 * la barra del juego. Por debajo de 1280 px todo sigue como en el móvil.
 */
export const SPLIT_PANE_QUERY = '(min-width: 1280px)';

const FULLSCREEN_GAME_SCREENS = [
  '/puzzles/training',
  '/streak',
  '/topo',
  '/woodpecker/play',
  '/chess-runner',
  '/games/viewer',
];

/** La media query del menú fijo para esa ruta, o `false` si es una pantalla de juego a pantalla completa. */
export function splitPaneWhen(url: string): string | false {
  const path = url.split(/[?#]/)[0];
  const isGame = FULLSCREEN_GAME_SCREENS.some((screen) => path === screen || path.startsWith(`${screen}/`));
  return isGame ? false : SPLIT_PANE_QUERY;
}
