# Protocolo de la noche 3 — caritas, castillo, niveles y recorrido de la manada

> Lo ejecuta cada agente que lanza el schedule de Paseo («ChessPark: noche de niveles»), cada 30 min entre las 21:00 y las 07:59
> (America/Bogota). **Cada agente empieza sin memoria: todo lo que necesita está en archivos.** Estado y bitácora:
> [`estado-noche-3.md`](./estado-noche-3.md). Mecánica general (subagentes, cuota, auditoría de assets): la de la noche 1,
> [`protocolo-noche.md`](./protocolo-noche.md) §3 a §6, **con lo que cambia aquí**. Contrato de assets: [`../ASSETS_SPEC.md`](../ASSETS_SPEC.md).
> Diseño: [`../HISTORIA.md`](../HISTORIA.md) («La manada recorre el mapa», «Decisiones del 2026-10-30») y [`../NIVELES.md`](../NIVELES.md).

## Principios de Jheison

- **El juego es una capa divertida sobre el entrenamiento táctico**: reduce la **fricción** y crea el **hábito**. Nada que obligue a aprender reglas nuevas ni alargue la espera hasta el ejercicio.
- En textos para personas: **«tema táctico»**, nunca «truco» ni «patrón» (en el código es lo mismo).
- Poderes **de estrella**, solo en el juego ([`../PODERES.md`](../PODERES.md)). Los monstruos son **amables**.
- **No hay que acortar el recorrido**: cada personaje recorre el mapa entero, y eso es el repaso.

## 0. Antes de leer nada más (comando, no lectura)

Desde `/Users/jheisonalzate/Documents/Projects/ChessPark`:

```bash
N=docs/local/noche3
[ -f $N/PARAR ] && echo "PARAR" ; \
[ -f $N/.lock ] && echo "lock hace $(( $(date +%s) - $(cat $N/.lock) )) s" ; \
[ -f $N/.inicio_epoch_noche ] || echo "sin orden" ; \
TZ=America/Bogota date '+Bogotá: %F %T'
```

- Existe `PARAR` → una línea: «detenido por PARAR». Nada más.
- Lock con **menos de 2.100 s** → «otro agente activo». No leas ni escribas más.
- «sin orden» → «sin orden».
- Hora Bogotá entre 08:01 y 20:59 → «fuera de la ventana nocturna».
- Si pasas todo: `date +%s > $N/.lock` y sigue. **Refresca el lock a mano** tras cada unidad de trabajo (≤10 min). Al terminar tu turno, bórralo.

## 1. Lo decidido por Jheison (2026-10-30, noche) — manda sobre cualquier ❓ de los docs

1. **Cada personaje tiene su propia ruta, separada**: no se unen en una sola manada al alcanzarse. Por eso hay repaso. Cada uno recorre el mapa entero.
2. **Rescates**: un punto de rescate libera a uno (o a los que toque). **Al empezar se pueden elegir varios personajes** (no solo uno), **menos Luna y NG**, que solo se rescatan.
3. **Historia**: a todos los dejaron **atrapados**; **solo uno quedó libre** y es quien va liberando a los demás. Por eso a todos les toca recorrer el camino.
4. **ELO**: el K es **el mismo que usan las rutinas** (`ProfileService.calculateEloPuzzlePlan`, `common-utils/elo`), y el ELO se **distribuye a lo largo del recorrido como en las sesiones** de las rutinas.
5. Ya decidido antes: **puerta del castillo con 8 casillas** (los 8 deben estar parados); Luna y NG se van en el camino; el juego es independiente del perfil y lleva **su propio ELO por tema**.
6. El resto de los ❓ de `NIVELES.md` toma el **valor por defecto** de `estado-noche-3.md` («Supuestos»). Márcalos como supuestos en el informe, no los presentes como decididos.

> 💡 Tensión a resolver con criterio (y dejar anotada): «se eligen varios al empezar» vs. «solo uno quedó libre». Propuesta: el prólogo cuenta que el líder se escapó y liberó
> de un golpe a quienes el jugador elija llevar de inicio; los demás siguen atrapados en las jaulas de los puntos de rescate.

## 2. Qué toca (en este orden, una pieza a la vez)

Estado y notas de cada pieza: `estado-noche-3.md`. Una pieza construida y sin revisar pasa por delante de empezar otra.

**Assets** (pixel art por código en `tools/stream-assets/`, determinista, **sin editar PNG a mano**, sin tocar lo existente: solo se añade):
1. **A1 Caritas** `pack-<id>-marker.png` 12×12 de los **10** personajes (camino de `monster_nannukk_min.py`); legibles a 1× sobre bosque y sobre papel; collar visible y distinto. Se exportan a `assets/images/pack/` y se registran en `pack.json`.
2. **A2 Puerta del castillo** con **8 casillas** (fila de peones) cerrada/abriéndose/abierta; para la zona 7.
3. **A3 Jaulas de rescate** (cerrada/abierta) y el marcador de estado (liberado, en el camino, en el castillo, se fue).
4. **A4 Piezas de nivel por bioma** (6 zonas + castillo): plataformas, vacíos, piezas-enemigo que tiran cosas, estrella, bandera. Cada zona se distingue de las demás y se oscurece más que la anterior.

**Niveles y recorrido** (código en `apps/chessColate/src/app/features/chess-runner/**`):
5. **L1 Generador de niveles** por procedimiento: semilla `zona:orden` + ejercicio, esqueleto por tema táctico y bioma, **siempre superable**, sin repetirse demasiado, dificultad por ELO. Reemplaza que solo exista `1:1`. Se escriben todos los puntos del mapa (≈55).
6. **L2 ELO por tema** (K de las rutinas, distribuido como sesión) y ejercicios «del ELO de ahora» al repasar.
7. **L3 Recorrido por personaje**: estado por personaje (liberado · en el camino · en el castillo · se fue), ruta y medallas propias, el avance del mapa es el del personaje activo; `RunnerCampaign` pasa de versión con **migración** (sin perder lo guardado).
8. **L4 Pantalla de elegir con quién empezar** (varios, sin Luna ni NG), **rescates** en los puntos `rescue` (jaula → libera a uno; los que sobran, rescates dobles) y la **salida de Luna y NG**.
9. **L5 Mapa**: dibuja la carita de cada personaje en su punto (se escalonan unos píxeles si coinciden) y la **puerta del castillo**: con 8 de 8 se abre y se rescata al panadero.
10. **L6 Historia**: prólogo corto (todos atrapados, uno libre) y las escenas de rescate; textos en `es.json`/`en.json` sin reformatear el resto.
11. **L7 Jugarlo y pulir** (ver §3), rondas hasta el amanecer. Si todo está ✅, busca lo flojo y mejóralo; ideas de **mecánicas** de otros juegos, sin copiar arte ni marcas.
12. **L8 Docs**: `ARQUITECTURA.md` (capas, flujos, persistencia), `NIVELES.md`, `HISTORIA.md`, `CHESS_RUNNER_FLOW.md`.

## 3. Cómo se verifica (cambia respecto a las noches 1 y 2)

**No se corren ni se escriben pruebas**: nada de `unittest`, `nx test`, `nx lint`, `tsc` de verificación, E2E de Playwright ni `--check` como suite, y no se crean pruebas nuevas.
Es una regla de Jheison para todos sus proyectos. Si crees que una prueba existente fija el comportamiento viejo, **anótalo en una línea** en el informe en vez de correrla o arreglarla.

La verificación es **ver**:
- Assets: vista previa a `docs/local/preview/` y mírala con `Read` (1× y 2×). Auditoría por un subagente distinto, con la rúbrica de `protocolo-noche.md` §4 (máx. 2 rondas por pieza).
- Niveles: levanta la app (`~/.local/bin/devctl restart chesscolate`; URL con `devctl list`), **juégala tú** en móvil 393×852 con el MCP de Playwright (bot de salto, capturas, congelar escenas). Trampas conocidas: memoria `probar-con-playwright-mcp` (el modal se autocierra a 5 s, `page.H` persiste, no usar `page.clock`).
  Pasa **varias rutas de personajes distintos** y un punto de rescate; comprueba que todo nivel generado se puede pasar. Capturas numeradas en `docs/local/noche3/capturas/`.
- Criterio de «hecho»: lo viste funcionando en la app, no «compila».

## 4. Prohibido

- **Commits, pushes, ramas, PRs, deploys.** Tocar `apps/live-stream/` o la carpeta de producción del directo. El working tree ya trae cambios sin commitear (incluido `.firebase/hosting…cache` y `assetPerros/`): no son tuyos, déjalos como están.
- Código de la app **fuera de** `features/chess-runner/**` (y sus textos es/en, `docs/ARQUITECTURA.md`). **No** tocar el Home de ChessColate, los iconos de planes, ni otras funciones.
- Modificar los módulos de los perros (`pack_char_<id>.py`, `pack_body_*.py`, `dog*.py`, `cat.py`) ni los assets del runner de hoy (`assets/images/runner/`, `runner.json`, `export_runner.py`): solo se **añade**.
- Borrar lo que no creaste (lo que sobre va a `docs/local/noche3/descartes/`). Escribir «hecho» sin haberlo visto. Reformatear archivos ajenos.
- Subagentes: máx. 2 a la vez, **siempre en primer plano**; **nunca termines tu turno con un subagente vivo**; **prohibido dejar un refrescador del lock en segundo plano**; ante 429 / «usage limit», anota y termina sin reintentar en bucle.
- Si tocas la app, lee antes `docs/ARQUITECTURA.md` y usa la skill `ui-style-guide` con `docs/STYLE_GUIDE.md`.

## 5. Informe de la mañana (el último agente antes de las 08:00)

Cualquier relevo que arranque a las **07:00 o más tarde** termina lo que tenga en curso y escribe `docs/personajes/noche/informe-noche-3.md`: horas reales trabajadas, cortes por cuota,
decisiones tomadas, **qué se hizo por pieza** (archivos y lo que se vio en vivo), cómo verlo (`devctl`, rutas, `docs/local/noche3/capturas/`), lo que **no** se hizo, **pruebas existentes que podrían romperse** (una línea cada una),
y los **supuestos que Jheison debe confirmar** (los por defecto y la tensión «varios al empezar / solo uno libre»).
