const nxPreset = require('@nx/jest/preset').default;

/**
 * Límite de recursos para que una corrida no tumbe el equipo (8 GB de RAM): cada worker de Jest
 * con Angular + ts-jest ronda 1 GB, y por defecto Jest abre uno por núcleo menos uno (7).
 *
 * - `maxWorkers`: 2 por defecto. Se sube con `JEST_WORKERS=4 npx nx test chessColate`.
 * - `workerIdleMemoryLimit`: un worker que pasa de este tamaño se reinicia entre archivos, así
 *   la memoria que va acumulando ts-jest no crece sin freno.
 */
module.exports = {
  ...nxPreset,
  maxWorkers: process.env.JEST_WORKERS || 2,
  workerIdleMemoryLimit: '1GB',
};
