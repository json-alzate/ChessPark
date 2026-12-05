# Índice de Features — ChessColate

Este documento es el **índice de todas las features propuestas** (carpeta [`docs/features/`](.)) y su **orden de implementación recomendado**. Las features ya implementadas viven en [`docs/implementado/`](../implementado/).

El orden busca cuatro cosas, en este equilibrio: **(1)** despachar primero lo de **esfuerzo bajo y valor inmediato**, **(2)** construir los _bloques compartidos_ que abaratan las siguientes, **(3)** priorizar features de **alto valor / esfuerzo contenido** (retención, hábito) y **(4)** dejar para el final lo que depende de **backend, hardware o infra pesada** (PvP, GPS/AR, APIs externas).

---

## Orden recomendado

Las filas están ordenadas por **prioridad de trabajo** (primero lo ya hecho, luego lo
siguiente a atacar), pero el **ID es fijo**: se asigna una vez y no cambia nunca, aunque
la feature se implemente o cambie de posición. Por eso los IDs se leen salteados.

| Estado | ID | Feature | Valor | Esfuerzo | Depende de |
|:------:|----|---------|-------|----------|------------|
| ✅ | F01 | [Observabilidad — Tracking](../implementado/OBSERVABILITY_TRACKING.md) | Alto (base) | Medio | — |
| ✅ | F02 | [Recordatorios de Entrenamiento](../implementado/RECORDATORIOS_ENTRENAMIENTO_FLOW.md) | Alto (retención) | Medio | — |
| ✅ | F03 | [Racha de Puzzles](../implementado/RACHA_STREAK_FLOW.md) | Alto (retención) | Medio | `board-puzzle` |
| ✅ | F04 | [Gestión de Descargas de Puzzles](../implementado/GESTION_DESCARGAS_PUZZLES_FLOW.md) | Medio (confianza/espacio) | Bajo-Medio | Caché de `puzzles-provider` (ya existe) |
| ✅ | F05 | [Calificar la App (In-App Review)](../implementado/CALIFICAR_APP_FLOW.md) | Alto (negocio) | Bajo | `@capacitor-community/in-app-review` |
| ✅ | F06 | [Reproductor / TV de Partidas](../implementado/REPRODUCTOR_PARTIDAS_FLOW.md) | Alto | Medio-Alto | — (estrenó el lector de PGN y el catálogo de partidas) |
| ✅ | F12 | [Análisis de Partidas (Game Analytics)](../implementado/GAME_ANALYTICS_FLOW.md) | Alto | Alto | APIs externas (chess.com/lichess) |
| ✅ | F08 | [Método del Pájaro Carpintero](../implementado/PAJARO_CARPINTERO_FLOW.md) | Alto | Medio | — (estrenó el set congelado; usa solo el catálogo de puzzles que ya existe) |
| ✅ | F11 | [Chess Runner](../implementado/CHESS_RUNNER_FLOW.md) | Medio | Medio | — (el perrito y el pipeline de pixel art del directo) |
| ✅ | F07 | [Rutina con BD de Puzzles Personalizada (PGN)](../implementado/RUTINA_PGN_FLOW.md) | Alto | Medio | F06 (lector de PGN, ya hecho); reutiliza el set congelado de F08. 1ª entrega: el Pájaro Carpintero con PGN propio; faltan las rutinas por bloques |
| ⬜ | F09 | [Analizador de Partidas (capas de dibujo)](./ANALIZADOR_PARTIDAS.md) | Alto (estudio) | Alto | F06 (lector de PGN + reproducción, ya hechos) |
| ⬜ | F10 | [Puzzle Feed](./PUZZLE_FEED.md) | Alto (engagement) | Medio-Alto | — |
| ⬜ | F13 | [Sparring Personalizado (IA con tu estilo)](./SPARRING_PERSONALIZADO.md) | Alto | Alto (Nivel 1) / Muy Alto (Nivel 2) | F12 (ingesta de partidas, ya hecha) + `stockfish-wasm` |
| ✅ | F20 | [Ajedrez a ciegas con IA local — Topo (voz + oráculo verificado)](../implementado/TOPO_FLOW.md) | Alto (diferenciador) | Medio (Nivel 0) / Alto (con LLM) | `chess.js`; voz con `@capacitor-community/speech-recognition` + API web; modelo local opcional con `@huggingface/transformers` |
| ⬜ | F14 | [Cuadros de Conquista](./CUADROS_DE_CONQUISTA.md) | Alto | Muy Alto | Backend + matchmaking |
| ⬜ | F15 | [Puzzle Racer (Multijugador)](./PUZZLE_RACER.md) | Alto (competitivo/viral) | Alto | RTDB + matchmaking (sin backend propio) |
| ⬜ | F16 | [Puzzle Geo Hunt](./PUZZLE_GEO_HUNT.md) | Medio (nicho) | Muy Alto | GPS + AR + permisos |
| ⬜ | F17 | [Jugar en Lichess (Board API)](./JUGAR_EN_LICHESS.md) | Alto (adquisición) | Alto | OAuth lichess (Board API) + `@chesspark/board` |
| ⬜ | F18 | [Transmisión 24/7 a YouTube (Canal de Puzzles Lofi)](./TRANSMISION_24_7.md) | Medio-Alto (adquisición/marca) | Medio-Alto | `board-game-player`, `puzzles-provider`; `ffmpeg` + Mac mini 24/7 |
| ⬜ | F19 | [SEO con Prerender de las Páginas Públicas](./SEO_PRERENDER.md) | Medio-Alto (adquisición) | Bajo (Fase 0) / Medio | — (la Fase 0 no toca el build) |

> ✅ = ya implementado (detalle en [Ya implementado](#ya-implementado)) · ⬜ = pendiente.
> **Regla del ID:** una feature nueva toma el siguiente número libre (F17, F18, …) y se
> queda con él para siempre. Un ID no se reutiliza aunque la feature se descarte.

---

## Por qué este orden

### F08 · [Método del Pájaro Carpintero](../implementado/PAJARO_CARPINTERO_FLOW.md) ✅
**Implementado.** No dependía de nada pendiente. Genera su set una sola vez con los puzzles que ya se descargan del catálogo ([`PuzzlesProvider`](../../libs/puzzles-provider/src/lib/puzzles-provider.ts) / `getPuzzlesForBlock`), lo **congela y lo persiste** (`WoodpeckerSet`), y encima añade **vueltas + timing decreciente + comparación entre pasadas**. Estrena el patrón de **"set de puzzles congelado y persistido"** que antes se le atribuía a F07.

### F07 · [Rutina con BD de Puzzles Personalizada (PGN)](../implementado/RUTINA_PGN_FLOW.md) ✅ (1ª entrega)
**Primera entrega implementada:** el Pájaro Carpintero acepta un PGN propio como fuente del set (`source: 'pgn'`), con la guía del formato y un informe de importación tolerante a fallos. Quedan las rutinas personalizadas por bloques y los estudios cuya posición ya empieza con el turno del usuario.

Va **después de F08**: reutiliza el lector de PGN que dejó F06 y, en vez de inventar su propio `CustomPuzzleSet`, se apoya en el set congelado de F08 cambiando solo la **fuente** (un archivo PGN en lugar del catálogo). Es también la "2ª iteración" prevista de F08 (set del Pájaro Carpintero armado desde un PGN propio). Alto valor para entrenadores y estudio dirigido.

### F09 · [Analizador de Partidas (capas de dibujo)](./ANALIZADOR_PARTIDAS.md)
**La versión activa de F06 (ya implementado)**: donde el reproductor deja mirar la partida, el analizador deja intervenirla — ramificar en variantes, comentar posiciones y dibujar encima del tablero (varias "láminas" por posición, alternables). Comparte con F06 el lector de PGN y la navegación, que ya están hechos; va tras el bloque de estudio (F08–F07) porque es **claramente el más caro de los cuatro**: árbol de variantes, persistencia propia y motor de dibujo sobre `canvas`.

### F10 · [Puzzle Feed](./PUZZLE_FEED.md)
**Motor de engagement** estilo TikTok/Reels sobre puzzles. Reutiliza [`board-puzzle`](../../libs/board/src/lib/board-puzzle/board-puzzle.component.ts) y el catálogo; el algoritmo de recomendación puede empezar **local** (ELO + temas + historial) sin backend. Alto potencial de uso, independiente de F06–F09.

### F11 · [Chess Runner](../implementado/CHESS_RUNNER_FLOW.md) ✅
**Implementado.** Capa de gamificación (mini-juego previo al puzzle). Autocontenido, sin dependencias de datos externas; encaja cuando ya hay volumen de puzzles jugándose. Esfuerzo medio (animación/gameplay).

### F13 · [Sparring Personalizado (IA con tu estilo)](./SPARRING_PERSONALIZADO.md)
**Consume directamente la ingesta de F12, que ya está hecha**: los conectores de chess.com/lichess, el archivo local de partidas y el modelo `ChessGame`. A partir de ahí construye un **perfil de estilo** y un rival jugable que aproxima tu fuerza y tus manías. El **Nivel 1** (perfil estadístico + Stockfish sesgado con [`stockfish-wasm`](../../libs/stockfish-wasm/src/lib/)) es **on-device, sin backend** — de ahí que llegue justo tras F12. El **Nivel 2** (clon neuronal tipo Maia fine-tuneado) es I+D con GPU/backend y **no bloquea** el lanzamiento.

### F20 · [Ajedrez a ciegas con IA local — Topo](../implementado/TOPO_FLOW.md) ✅
**Implementado como Topo** (página `/topo`, tarjeta en Retos): Nivel 0 y Nivel 1 en web. Diseño original: [`AJEDREZ_A_CIEGAS_CON_IA.md`](./AJEDREZ_A_CIEGAS_CON_IA.md).
**Tablero vacío y una voz que dicta la posición y responde preguntas** (_¿dónde estaba el rey blanco?_) y jugadas. Las respuestas salen de un oráculo determinista sobre `chess.js`; el modelo local solo traduce la frase a una consulta y redacta el hecho ya calculado, con un verificador que descarta lo que lo contradiga. Se habla **pulsando un botón**, nunca con el micrófono abierto. Nivel 0 (sin LLM) ya es una feature completa; el LLM llega después. Evoluciona el "a ciegas" actual (`goshPuzzle`).

### F14 · [Cuadros de Conquista](./CUADROS_DE_CONQUISTA.md)
**PvP asíncrono** con matchmaking, economía de poderes y estado compartido → **requiere backend**. Complejidad alta; conviene atacarlo cuando la base de usuarios (que la Racha y F10 ayudan a crecer) lo justifique.

### F15 · [Puzzle Racer (Multijugador)](./PUZZLE_RACER.md)
**PvP en tiempo real** estilo [Puzzle Racer de Lichess](https://lichess.org/racer): varios jugadores compiten sobre la **misma secuencia de puzzles** contra el reloj. A diferencia de F14, está diseñado para correr **sin backend propio**: Firebase solo transporta enteros diminutos por un canal efímero de **Realtime Database** y el contenido de los puzzles sale del CDN + caché que ya existe — el objetivo explícito es que **casi no consuma recursos de Firebase** (~10 000 carreras por dólar de ancho de banda). Estrena el bloque compartido de **RTDB + matchmaking client-side** que F14 puede reutilizar. Alto valor competitivo/viral; llega en el clúster PvP porque el matchmaking y la sincronización son la parte más delicada.

### F16 · [Puzzle Geo Hunt](./PUZZLE_GEO_HUNT.md)
**GPS + AR + permisos de cámara/ubicación.** El más caro en hardware/plataforma y el más de nicho. Último, como apuesta diferenciadora una vez consolidado el núcleo.

### F17 · [Jugar en Lichess (Board API)](./JUGAR_EN_LICHESS.md)
**Apoyarse en la audiencia de lichess en vez de construir matchmaking propio**: conecta la cuenta de lichess del usuario (OAuth) y lo empareja con rivales reales vía `POST /api/board/seek`, jugando la partida con el tablero propio de ChessColate. No requiere backend (el "servidor" de la partida es lichess), pero sí OAuth con manejo de tokens, deep links en Capacitor y aislar por completo el Stockfish embebido de esta pantalla (fair play de lichess). Independiente del resto del roadmap — puede paralelizarse igual que F12.

### F18 · [Transmisión 24/7 a YouTube (Canal de Puzzles Lofi)](./TRANSMISION_24_7.md)
**Escaparate permanente de la marca, sin tocar la app de usuario.** Una app Nx aparte (`apps/live-stream`) resuelve puzzles sola, rota tema y ELO por programa horario y pinta una escena lofi con ciclo del día; un runner de Node (Puppeteer + `ffmpeg`) la emite a YouTube desde el Mac mini, sin OBS. Reutiliza `board-game-player` y `puzzles-provider`, así que no depende de ninguna feature pendiente. Va al final por ser **infra propia (Mac mini 24/7)** y por tener una incógnita técnica fuerte (¿el screencast aguanta 30 fps?) que se resuelve con una **Fase 0** de prueba de concepto; es independiente del resto y puede adelantarse si la prioridad es difusión.

### F19 · [SEO con Prerender de las Páginas Públicas](./SEO_PRERENDER.md)
**Que Google y las vistas previas vean algo más que un `<app-root>` vacío.** En vez de SSR (que exigiría servidor y plan Blaze), prerenderiza en el build solo las rutas públicas (`home`, `games`, `donation`, `privacy`) y deja Hosting estático. La **Fase 0** (metadatos coherentes, `robots.txt`, `sitemap.xml`) es casi gratis y no toca el build, así que puede adelantarse a todo lo demás; el resto depende de decidir el idioma indexable (uno o dos).

---

## Bloques compartidos (construir una vez, reutilizar)

Conviene tratarlos como piezas transversales, no re-implementarlas por feature:

- **Lector de PGN** (`chess.js`) → **ya existe**: lo estrenó F06 en [`libs/games-provider`](../../libs/games-provider/src/lib/pgn.ts), con lectura en dos pasos (cabeceras primero, posiciones al abrir una partida). Lo reutilizan F07 y F09 (F08 no lo necesitó: su set sale del catálogo).
- **Set de puzzles congelado y persistido** → **ya existe**: lo estrenó F08 (`WoodpeckerSet`, en [`features/woodpecker/`](../../apps/chessColate/src/app/features/woodpecker/)) y lo reutilizará F07 con otra fuente (PGN propio): guarda su `source` para añadir `'pgn'` sin migrar. Evita el _strip_ actual de `puzzles` al guardar planes.
- **Motor de reproducción de jugadas** (tablero + secuencia de posiciones + controles) → **ya existe**: [`board-game-player`](../../libs/board/src/lib/board-game-player/board-game-player.component.ts), tablero de solo mirar con su propio reloj. F09 lo extiende con el árbol de variantes.
- **Board de puzzles** [`board-puzzle`](../../libs/board/src/lib/board-puzzle/board-puzzle.component.ts) → ya existe; lo consumen la Racha, F08, F07, F10, F11, F15 y F16.
- **Catálogo descargable con índice remoto** (un archivo por jugador, índice en el CDN, caché propia en IndexedDB) → **ya existe**: lo estrenó F06 en [`libs/games-provider`](../../libs/games-provider/). A diferencia del de puzzles, su índice se descarga, así que publicar contenido nuevo no exige sacar versión.
- **Metadata del caché de puzzles** (tema + rango de ELO + tamaño por archivo descargado) → **ya existe**: la estrenó la [Gestión de Descargas](../implementado/GESTION_DESCARGAS_PUZZLES_FLOW.md) y deja medible cuánto espacio ocupa la app.
- **RTDB + matchmaking client-side** (canal efímero de tiempo real, transacciones de lobby, `onDisconnect`) → lo estrena F15 y lo puede reutilizar F14 (Cuadros de Conquista) para su capa PvP. RTDB no está cableada hoy (solo Firestore).
- **Conectores de chess.com y lichess + archivo local de partidas propias** → **ya existe**: lo estrenó F12 en [`libs/chess-com-provider`](../../libs/chess-com-provider/), [`libs/lichess-provider`](../../libs/lichess-provider/) y [`libs/game-reporter`](../../libs/game-reporter/), con el modelo común `ChessGame` y descarga mes a mes cacheada en IndexedDB. Lo reutiliza F13 (Sparring Personalizado) y lo puede consumir F06 como fuente "mis partidas".
- **AnalyticsService** [(catálogo)](../implementado/OBSERVABILITY_TRACKING.md) → todas instrumentan sobre la base ya implementada.

---

## Leyenda

- **Estado**: ✅ implementado · ⬜ pendiente.
- **ID**: identificador **fijo y permanente** de la feature (`F01`, `F02`, …). No indica prioridad ni cambia al implementarla: sirve para referirse a la feature en commits, ramas y conversaciones sin ambigüedad. La prioridad la marca **el orden de las filas** de la tabla, que sí se reordena.
- **Valor**: impacto esperado en retención/engagement/diferenciación (o en negocio).
- **Esfuerzo**: tamaño relativo de implementación (incl. infra y plataforma).
- El orden es una **recomendación**, no un contrato: F12 (Game Analytics) es lo bastante independiente como para paralelizarse; F10 (Puzzle Feed) puede adelantarse si la prioridad es crecimiento antes que las herramientas de estudio (F06–F09).

---

## Ya implementado

- [Observabilidad — Tracking](../implementado/OBSERVABILITY_TRACKING.md) · [Referencia](../implementado/OBSERVABILITY_REFERENCIA.md) — Firebase Analytics + Crashlytics y el `AnalyticsService` que reutilizan todas las features.
- [Recordatorios de Entrenamiento](../implementado/RECORDATORIOS_ENTRENAMIENTO_FLOW.md) — recordatorio automático que aprende tu hora habitual, más alarmas manuales por día. Idea original en [`NOTIFICACIONES_ENTRENAMIENTO.md`](./NOTIFICACIONES_ENTRENAMIENTO.md).
- [Racha de Puzzles](../implementado/RACHA_STREAK_FLOW.md) — modo de muerte súbita con dificultad creciente y récord personal. Idea original en [`RACHA_STREAK.md`](./RACHA_STREAK.md).
- [Pool de Puzzles del Entrenamiento Continuo](../implementado/INFINITY_PUZZLE_POOL_FLOW.md) — 50 puzzles pre-cargados en IndexedDB que comparten la tarjeta del home y la sesión de entrenamiento continuo, para no repetir peticiones al CDN.
- [Gestión de Descargas de Puzzles](../implementado/GESTION_DESCARGAS_PUZZLES_FLOW.md) — pantalla de Almacenamiento que lista los archivos descargados por tema y rango de ELO, con su tamaño, y permite borrarlos. Idea original en [`GESTION_DESCARGAS_PUZZLES.md`](./GESTION_DESCARGAS_PUZZLES.md).
- [Calificar la App (In-App Review)](../implementado/CALIFICAR_APP_FLOW.md) — invitación silenciosa a calificar en la Play Store, solo tras una rutina que salió bien y como mucho cada 90 días, más un acceso manual en Ajustes. Idea original en [`CALIFICAR_APP.md`](./CALIFICAR_APP.md).
- [Reproductor / TV de Partidas](../implementado/REPRODUCTOR_PARTIDAS_FLOW.md) — catálogo de campeones del mundo descargable desde el CDN, reproducción jugada a jugada con velocidad configurable y modo TV que encadena la colección. Idea original en [`REPRODUCTOR_PARTIDAS.md`](./REPRODUCTOR_PARTIDAS.md).
- [Método del Pájaro Carpintero](../implementado/PAJARO_CARPINTERO_FLOW.md) — set fijo de ejercicios armado con tu rango de ELO y tus temas, que repites en varias vueltas con menos tiempo cada una, midiendo cuánto mejoras. Todo en el dispositivo. Idea original en [`METODO_PAJARO_CARPINTERO.md`](./METODO_PAJARO_CARPINTERO.md).
- [Chess Runner](../implementado/CHESS_RUNNER_FLOW.md) — el perrito corre y salta las piezas del ejercicio (las de tu set del tablero) con un solo toque, como el dinosaurio de Chrome, en una campaña de patrones con historia sin palabras, antes de que aparezca el tablero; al resolver, la siguiente carrera arranca sola. Motor propio probado sin dibujar. Idea original en [`CHESS_RUNNER.md`](./CHESS_RUNNER.md).
- [Análisis de Partidas](../implementado/GAME_ANALYTICS_FLOW.md) — conectas tu cuenta de chess.com o de lichess y la app descarga tus partidas públicas para enseñarte evolución del rating, porcentaje de puntuación, rendimiento por color y por apertura y mapa de actividad. Todo en el dispositivo, sin backend. Idea original en [`GAME_ANALYTICS.md`](./GAME_ANALYTICS.md).
