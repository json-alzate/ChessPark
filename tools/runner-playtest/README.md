# Banco de pruebas de los niveles del Chess Runner

Juega los niveles con el **motor real** (`features/chess-runner/utils/runner-engine.util.ts`), sin pantalla, para medir un diseño antes y
después de cambiarlo. No es una suite de pruebas: es la herramienta de autoevaluación del diseño (ver `docs/personajes/NIVELES.md`
§ «Zona 1: el Bosque»).

```bash
node tools/runner-playtest/run.mjs 1          # zona 1 → docs/local/niveles-zona1/playtest.{md,json} (~7 min)
node tools/runner-playtest/debug.mjs 1:5 3 1 0.12   # nivel, puerta, posición de ejemplo, σ: qué hace chocar al jugador
node tools/runner-playtest/bot.mjs            # empaqueta el bot del navegador (.build/runner-bot.js) para jugar en vivo
```

- `player.ts`: el jugador perfecto, la **tolerancia** (error de tiempo con el que se sigue pasando sabiendo reaccionar) y el jugador que
  **reacciona** (ve la ventana entera en la que tocar le sirve y apunta a su centro con un error gaussiano).
- `playtest.ts` + `run.mjs`: cada puerta de una zona con tres posiciones de ejemplo; tabla con lo anterior, galletas y duraciones.
- `browser-bot.ts` + `live-driver.js`: lo mismo en el navegador. Con Playwright se inyectan (`addScriptTag({ path })`) en
  `/chess-runner?nivel=<id>`: el bot juega la carrera (Espacio) y el conductor pasa lección, historia y tarjetas y da el ejercicio por
  resuelto. Deja en `window.__live` cada carrera y cada bandera, y en `window.__live.moments` los momentos que vale la pena fotografiar.

Se empaqueta con `esbuild` (ya está en el monorepo) y usa los alias de `tsconfig.base.json`.
