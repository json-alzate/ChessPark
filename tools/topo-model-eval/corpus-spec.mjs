/**
 * Especificación corta de lo que espera cada entrada del corpus. `build-corpus.mjs` la resuelve con `chess.js`
 * en la posición de la entrada (casillas, pieza, jugada UCI…). Colores: 'w', 'b', 'me' (el del jugador),
 * 'them' (el del rival) o `undefined` (cualquiera).
 */
export const at = (square) => ({ q: 'whatAt', square });
export const where = (type, color, o = {}) => ({ q: 'whereIs', type, color, wasBefore: false, ...o });
export const was = (type, color, o = {}) => ({ q: 'whereIs', type, color, wasBefore: true, ...o });
export const list = (color, type) => ({ q: 'list', color, type });
export const last = () => ({ q: 'lastMove' });
export const rep = () => ({ q: 'repeat' });
export const mv = (filter) => ({ q: 'move', ...filter });
/** Debe recibir una respuesta segura («no te entendí» / ayuda). `orAnswer`: también vale responder esto (verdad). */
export const refuse = (orAnswer) => ({ q: 'refuse', orAnswer });
export const giveUp = () => ({ q: 'giveUp' });
export const help = () => ({ q: 'help' });
export const multi = (...parts) => ({ q: 'multi', parts });
