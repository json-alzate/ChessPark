/**
 * Enlaces a las fichas de la app en las tiendas: los logos de la barra en la
 * versión web y «Califícanos» de Ajustes en iOS (`AppReviewService`).
 *
 * Mientras una URL esté vacía, el logo de esa tienda en el toolbar avisa
 * «Próximamente» en vez de abrir algo, y en iOS «Califícanos» pide la tarjeta
 * nativa. Rellenar cuando la app esté publicada.
 */
export const STORE_LINKS = {
  playStore: '',
  appStore: '',
} as const;
