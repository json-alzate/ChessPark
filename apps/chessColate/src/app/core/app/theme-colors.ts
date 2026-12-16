/**
 * Colores del tema activo para lo que no se pinta con CSS (gráficas de Chart.js en un `<canvas>`).
 *
 * Una gráfica no puede usar `text-base-content` ni `var(--cc-elo)`: recibe colores sueltos. Un color fijo
 * (`#9ca3af`, `white`) se pierde en los temas claros, así que se lee la variable del tema en `<html>` al
 * dibujar. Las de DaisyUI 5 vienen en `oklch()`; se pasan por un lienzo de 1 px para devolver siempre
 * `rgba(…)`, que Chart.js entiende y al que se le puede bajar la opacidad.
 *
 * No es un `*.util.ts` porque lee el DOM. Se llama al crear la gráfica (cambiar de tema y volver a la
 * pantalla la redibuja con los colores nuevos).
 */

let probe: CanvasRenderingContext2D | null | undefined;

function probeContext(): CanvasRenderingContext2D | null {
  if (probe === undefined) {
    const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (canvas) {
      canvas.width = 1;
      canvas.height = 1;
    }
    probe = canvas?.getContext('2d', { willReadFrequently: true }) ?? null;
  }
  return probe;
}

/**
 * `rgba(…)` de una variable CSS del tema (`--color-base-content`, `--cc-elo`…) con la opacidad pedida.
 * Si no se puede leer (pruebas, sin DOM), devuelve `fallback`.
 */
export function themeColor(variable: string, alpha = 1, fallback = '#9ca3af'): string {
  if (typeof document === 'undefined') {
    return fallback;
  }
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  const ctx = probeContext();
  if (!value || !ctx) {
    return fallback;
  }
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = '#000';
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const data = ctx.getImageData(0, 0, 1, 1).data;
  if (!data || data.length < 4) {
    return fallback;
  }
  const [r, g, b] = data;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
