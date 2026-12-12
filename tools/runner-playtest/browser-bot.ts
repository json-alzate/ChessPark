/**
 * El jugador del banco de pruebas, para el navegador: `tools/runner-playtest/bot.mjs` lo empaqueta como `window.RunnerBot` y el recorrido
 * en vivo (Playwright) lo usa para jugar la carrera de verdad: lee el estado del lienzo y toca (Espacio) donde apuntaría una persona.
 */
import { aimFor, gauss, rng, tolerantPolicy } from './player';

(globalThis as unknown as { RunnerBot: unknown }).RunnerBot = { aimFor, tolerantPolicy, gauss, rng };
