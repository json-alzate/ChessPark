# Informe de la mañana — noche 3 (2026-10-30 → 31): caritas, castillo, niveles y recorrido de la manada

> Resumen para Jheison. El detalle, hora a hora, está en la bitácora de [`estado-noche-3.md`](./estado-noche-3.md); las auditorías de assets, en
> `docs/local/noche3/informes/` (no versionado). **No hay commits, ni push, ni deploy**: todo queda en el working tree, mezclado con lo que ya había sin commitear en la rama.

## En una frase

**El mapa entero ya se juega**: hay niveles para todos los puntos, cada personaje lleva su ruta y sus medallas, se rescata en jaulas, se lleva ELO por tema y la puerta del castillo se abre con 8 de 8.
Todas las piezas están ✅ salvo L7 (pulir), que siguió abierta a propósito: 13 rondas. **Una persona todavía no lo ha jugado**: todo lo visto es con un bot y eso deja preguntas abiertas de dificultad y de economía.

## Horas reales

- Trabajo de **22:00 a ~06:35** (Bogotá; la orden de arranque es de las 21:54), más el relevo de las 07:00, que escribe el informe, y el de las 07:30 (hasta ~07:50), que lo actualiza. Relevos de unos 30 min, con huecos entre uno y otro (por ejemplo, 03:02 → 03:30).
- **Cortes por cuota: ninguno registrado** (ni 429 ni «usage limit» en la bitácora).

## Cómo verlo

- **La app:** `~/.local/bin/devctl up chesscolate`, URL `https://mac-mini-de-jheison.tail23d06b.ts.net:8443`. El Chess Runner está en su ruta de siempre; el laboratorio, en `/chess-runner/laboratorio`.
- **Capturas en vivo:** `docs/local/noche3/capturas/` (485, a 393×852). Las más útiles: `L7r10-*` y `L7r11-*` (partida nueva de Tony), `L5-*` (puerta), `L7r2-prologo-4` (prólogo), `L7r11-k-*` (inicio con varios).
- **Hojas de assets:** `docs/local/preview/`: `noche3-markers.png`, `noche3-levels.png`, `noche3-lecciones.png`, `noche3-jefes.png`, `noche3-jaula2.png`, `noche3-jaula3.png`.
- **Partida de Tony a las puertas del castillo:** `docs/local/noche3/estado-navegador-tony-ronda11.json`. El navegador de pruebas quedó con otra (los ocho, Choco en `1:5`).

## Qué se hizo, por pieza

### Assets (`tools/stream-assets/`, solo se añadió; `export_pack.py` se amplió para exportar las caritas)

| Pieza | Archivos | Qué se vio |
|---|---|---|
| **A1 Caritas** | `pack_markers.py`; `assets/images/pack/pack-<id>-marker.png`, clave `marker` en `pack.json` | En hoja (1×, 2×, sobre bosque, guarida y papel) y en el mapa. 2 rondas de auditoría, notas ≥ 8. Tony pierde silueta en la guarida: se reconoce por ojos y collar |
| **A2 Puerta** | `map_castle.py`; `map-gate` (5 cuadros), `map-gate-lit`; `zones.7.gate` en `map.json` | En hoja y en el mapa: 7 de 8 cerrada, 8 de 8 abierta, con el Rey encima |
| **A3 Jaulas** | `map_rescue.py`; `map-cage`, `map-cage-big`, `map-status-*` | Jaula en el mapa y jaula grande en las tarjetas de rescate. Las insignias de estado (`map-status-*`) van en la barra de personajes (`runner-pack-bar`), no sobre los nodos del mapa |
| **A4 Piezas por bioma** | `level_kit.py`, `export_levels.py`; `images/runner-levels/`, `levels.json` | 7 zonas en hoja y dentro de los niveles |

### Niveles y recorrido (`features/chess-runner/**`)

- **L1 Generador** (`levels/runner-level-points.ts`, `runner-level-gen.ts`): 55 puntos, 49 jugables (48 generados más `1:1` a mano) y 6 rescates. El motor ganó plataformas y piezas que tiran. Visto con bot.
- **L2 ELO por tema** (`campaign/runner-theme-elo.util.ts`): campaña v3 con migración desde v2, K de las rutinas (`EloCalculatorService`). Visto: tema y general se mueven a la vez, y un tema flojo se pide a su ELO.
- **L3 Recorrido** (`campaign/runner-pack.util.ts`): ruta y medallas por personaje, cambio de activo y migración de partidas v2 a medias y con la ronda acabada. Visto.
- **L4 Elegir y rescatar** (`runner-pack-choose`, `runner-pack-bar`, `runner-cage`): visto con 1, 3 y 8 de inicio, rescates simples y dobles y la salida de Luna y NG.
- **L5 Mapa** (`faceSpots` en `runner-world.util.ts`): caritas en abanico si coinciden y puerta del castillo.
- **L6 Historia:** prólogo con 3 jaulas y uno libre, sin alargar la espera. Rescates y despedidas van en **tarjetas**, no en escenas (ver preguntas).
- **L8 Docs:** `ARQUITECTURA.md`, `NIVELES.md`, `HISTORIA.md`, `CHESS_RUNNER_FLOW.md`, `ASSETS_SPEC.md`.

### L7, lo que salió jugando

- **Partida nueva sin sembrar, de la campaña borrada a la puerta:** Tony de `1:1` a `7:8` con jugadas reales en el tablero y fallos moviendo mal, 0 errores de página. **Nadie se pierde en las jaulas** en esa partida.
- **Puertas demasiado largas:** la 3 tardaba 34–38 s, tope de 9 piezas; un punto queda en unos 62–71 s. La puerta 3 sigue en 24–27 s, por encima de los 15–20 s de `NIVELES.md`.
- **Se colgaba la despedida:** `ConfettiService.stop()` lanzaba `InvalidStateError`. Se quitó la llamada, sin tocar la librería.
- **Estrella:** 6 s y más baja (`STAR_Y` de 34 a 50), porque si se saltaba antes de tiempo se pasaba por encima.
- **Lecciones:** añadidas las de los 10 temas que no tenían; `mateIn4` y `mateIn5` con mates distintos (Philidor y Damiano).
- **Repaso sin presión:** fallar en un repaso o en el campamento no quita corazones ni cuenta fallos; repasar da 3 galletas por puerta y 10 más si sube la medalla.
- **Jefes en el juego:** retrato en el anuncio del examen y escudo con «¡El Mono te deja pasar!» en la tarjeta (su arte solo se veía en el laboratorio).
- **Textos que se contradecían** al llegar al castillo y antes de una despedida; «Racha» de la carrera pasa a «Combo»; «Armario de Choco»; nombres de zona traducidos.
- **Otros:** «1 tropiezos» / «1 stumbles» en el resumen de la carrera, cabecera recortada tras hacer scroll, confeti entre puertas, Nannukk que tapaba la carrera y que asomaba por la jaula, «¡Libre!» que salía antes de abrirse.

## Lo que no se hizo o no se comprobó

- **Ninguna persona lo ha jugado.** El bot llama a `jump` con ±50–100 ms de ruido y casi no choca; no dice si es fácil, ni si se entiende, ni si engancha.
- **«Siempre superable» no está demostrado por semillas:** `NIVELES.md` hablaba de miles y no se escriben pruebas. Lo comprobado es una sola semilla por punto en lo jugado.
- **Solo Tony hizo la ruta entera seguida.** Kiana llegó a `7:8` con tramos sembrados; Maryluna solo jugó `7:8`. Los inicios con 3 y con 8 solo llegaron a `1:5`.
- **La puerta con 8 de 8 nunca se alcanzó jugando las 8 rutas:** se vio con los demás puestos a mano. Tampoco el final tras el Rey en partida nueva (la escena ya estaba vista en ese navegador).
- **Que se entienda el cambio de activo tras la despedida de Luna y NG:** sin responder. Se ve a Choco marcado, a Luna apagada y el mapa en la zona 1, sin aviso escrito.
- **Inglés:** visto en la mayoría de tarjetas, incluida `level.descLast` (`L7r12-en-descLast.png`), con `setActiveLang` a mano y tarjetas forzadas con `showCard`. Jugada en inglés solo la zona 1 y el arranque de `2:1`, desde la campaña borrada: sin restos en español (`L7r13-en-*`). Una partida entera en inglés, no.
- **«Repasar» tras la lección:** no se hizo; añade un botón y un mini-nivel, queda para que lo decidas.
- **Sin analítica de elegir y rescatar:** `core/analytics` queda fuera de las carpetas permitidas esta noche.
- **Dificultad de los tres primeros puntos, medida solo en parte:** 180 ejercicios por tema pedidos al servicio real a ELO 800, 900 y 1000 (60 por ELO). `1:1` (`hangingPiece`): 68 piden 1 jugada propia, 96 piden 2, 16 piden 3 y ninguno 4 o más; el de 5 jugadas que salió en una partida es raro. `1:2` (`mateIn1`): los 180 piden 1. `1:3` (`fork`): 164 piden 2, 15 piden 3 y 1 pide 4. Lo que no se sabe es si 2 jugadas ya son mucho para un primer ejercicio: en `1:1` el 62 % pide 2 o más, más que en `1:2`, que viene después. Cuento las jugadas como la mitad de `moves`, y es una sola muestra por tema.

## Fallos vistos y sin arreglar (fuera de lo permitido)

- **Coronación en todo el tablero** (`libs/board`, `cm-chessboard`): el diálogo sale media casilla desplazado y tocar el centro de la casilla de destino lo cancela. Una persona puede creer que no funciona.
- **jsDelivr da 403** en bastantes archivos de temas (`libs/puzzles-provider`): al menos 9 distintos en una partida; uno comprobado con `curl`, da 200 en `raw.githubusercontent.com`. Siempre hubo ejercicio, tirando de rangos vecinos, y por eso pueden salir desvíos de ELO.

## Pruebas que podrían romperse

No se corrió ninguna. Las que fijan lo anterior, una línea cada una:

- `test_pack_assets.test_no_sobra_ningun_archivo`: no cuenta `marker`.
- `test_runner_assets` / `test_map_assets`: podrían fijar la forma de `nodes` (`zones.7.gate`, `nodes.cage*`, `nodes.statuses`).
- `runner-engine.*.spec`: `noEvents()` o `createRun` con igualdad exacta (`struck`, `platforms`, `throwers`, `shots`; `jump` añade `floor`).
- `runner-engine.util.spec`, `runner-balance.spec`: `STAR_Y` o `cookiesFor` con estrella a 34; las que fijen `STAR_SECONDS = 4`.
- `runner-campaign.util.spec`, `runner-game.spec`: `version: 2`, campaña sin `themeElos`, K 24, `game.ratingFor(offset)` con un argumento, `targetRating` tras un tema flojo.
- `chess-runner.page.spec`: `bossKey`, `ionViewWillEnter` sin `loadNext`, `playAgain` sin nivel, `playableLevels`, estado `choose`, `launchTheme` por ejercicio, 10 galletas en repaso, corazones o `strikes` en repaso y campamento, `showCard` con igualdad exacta, `status` como campo simple, `IonContent` sin `scrollToTop`.
- `runner-start.component.spec`: `start-chapter`, entradas nuevas, `fetch` de `runner-pack-bar` y `runner-leader`.
- `runner-world-map.component.spec`: `faces`, `gate`, `name` del manifiesto en `world-zone-name`.
- `runner-card.component.spec`: objeto `level` o `castle` con igualdad exacta (`boss`, `replay`, `castle`, `next`, `last`), `level-desc` con 0 galletas, `level-flag` siempre, `castle-count` con 8.
- `runner-story.component.spec`: `loadCharacter` en la carga.
- `runner-cage`, si hay spec: `flex-col` o `zoom`.
- `pack-manifest.util.spec`: zonas con igualdad exacta (`gate`).
- `runner-missions.spec`: misión de una semilla (cambió el orden).
- `runner-start.util.spec`: los temas de `mastery` ya cuentan como aprendidos.
- `runner-lessons` spec: lista de 20 lecciones, FEN o forma de `mateIn4/5`.
- `runner-sequence` spec: más de 9 piezas en `buildAntechamber`.
- E2E y capturas de referencia del Chess Runner: textos «Racha» y «Armario», tarjetas de rescate.

## Para que confirmes

**Tensión «varios al empezar / solo uno libre».** Se siguió la propuesta del protocolo: el líder se escapó y liberó de un golpe a quienes eliges; los demás siguen en las jaulas.

**Supuestos tomados por defecto, no decididos por ti:**

1. 3 ejercicios por punto y 5 en el jefe, que es un examen de la zona (se pasa con 4 de 5).
2. Tras fallar al jefe el campamento se sugiere; límite de 3 ejercicios fallidos por partida.
3. «ELO de ahora»: un tema no flojo se pone al día con el general y uno flojo se pide a su ELO. Consecuencia que conviene mirar: **el segundo personaje empieza `1:1` al ELO que ya tengas**, así que el repaso no es fácil (con el bot, 2600).
4. Estrella: una por punto, 6 s, la gana quien corre. Corre el personaje activo.
5. Un rescate libera a uno; los que sobran, dobles al final. Luna en `2:4` y NG en `3:4`; se despiden al llegar **ellas** a `5:6` y `6:6`.
6. Quien acaba `7:8` se para en su casilla, y `7:9` queda tras la puerta.
7. Fallar un repaso mueve el ELO del tema, pero no quita medalla, ni galletas, ni corazones; repasar da 3 galletas por puerta y 10 más si sube la medalla.
8. Collares provisionales de `README.md`; solo-carita, Tormenta `#5b6478` y Kiana `#a85f78`.

**Decisiones que esperan a ti, sin cambios hechos:**

1. **Galletas:** la carrera da mucho más que la bandera. Tony acaba la ruta con más de 12.000 (bot que coge casi todo) frente a 7.400 de los 5 pelajes de pago.
2. **Rescates y despedidas:** tarjeta (no alarga la espera, es lo que hay) o escena animada.
3. **Jefe como rival en la carrera:** tiene `throw`, `hurt`, proyectil y `defeated` sin usar.
4. **«Repasar» tras la lección.**
5. **Coronación de `libs/board`:** arreglarla afecta a todo el tablero, no solo al juego.
6. **Despedida de Luna y NG:** si debe decir a quién le toca («Ahora le toca a Choco»), como ya hace el castillo.
7. **«Nivel» o «Punto»:** la tarjeta dice «Nivel 1:2» y la pantalla inicial «Punto 2/55» para lo mismo.
