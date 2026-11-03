# Arquitectura de ChessColate — mapa general

> Para qué sirve: entender **dónde vive cada cosa y por dónde pasa cada flujo**
> sin leer 50 archivos. Es un mapa, no una referencia. El detalle de cada
> funcionalidad está en [`implementado/`](./implementado/) (cómo funciona) y
> [`features/`](./features/) (qué se planeó); la deuda conocida, en
> [`DEUDA_TECNICA.md`](./DEUDA_TECNICA.md).
>
> `apps/Chesscolate-old` es código legacy congelado que se conserva a propósito
> como referencia de migración ([`MIGRACION_CHESSCOLATE.md`](./MIGRACION_CHESSCOLATE.md)).
> Nada de lo activo depende de él.

---

## 1. El workspace de un vistazo

```
apps/
  chessColate/        App principal (Angular 20 + Ionic 8 + Capacitor). Todo lo de abajo trata de esta.
  chess-extension/    Extensión de navegador (aparte).
  Chesscolate-old/    Legacy congelado. No tocar.
libs/
  models/             Tipos compartidos (Plan, Block, Puzzle, Profile…). Sin lógica.
  state/              NgRx: auth, plan, plansElos, customPlans, public-plans (+ facades).
  puzzles-provider/   Descarga y cachea el catálogo de puzzles (IndexedDB).
  chess-com-provider/ Cliente de la API de chess.com.
  lichess-provider/   Cliente de la API de lichess.
  games-provider/     Catálogo de partidas incluidas en la app.
  game-reporter/      Archivo de partidas descargadas + reportes/estadísticas.
  board/              Componentes de tablero (puzzle, partida, heatmap, 960…).
  stockfish-wasm/     Motor Stockfish en worker.
  common-utils/       Misceláneo: storage, uid, elo, sonidos, confetti, fechas.
  revenuecat/         Compras / suscripciones.
```

Dependen "hacia abajo": `apps/chessColate` → `libs/*`; `libs/*` casi nunca
dependen entre sí salvo todas de `models`.

**Alias de importación** (en `apps/chessColate/tsconfig.json`): `@chesspark/<lib>` para las libs
y, dentro de la app, `@core/*`, `@features/*`, `@shared/*` (carpetas de `src/app`),
`@app/*` (cualquier ruta de `src/app`) y `@tests/*` (`tests/`, para el apoyo de las pruebas).

---

## 2. Cómo está organizada la app

`apps/chessColate/src/app` se organiza **por funcionalidad**, no por tipo de archivo:
para entender o cambiar algo (rutinas, recordatorios, partidas…) todo está en una carpeta.

```
src/app/
  app.component.ts / app.routes.ts   Arranque y rutas (cada ruta carga su página bajo demanda)
  core/        Lo que usa toda la app                       (@core/*)
    account/     sesión (AuthService) y perfil (ProfileService + ProfileRepository)
    analytics/   AnalyticsService, eventos y manejador de errores de Crashlytics
    app/         ajustes de la app: idioma, apariencia, tamaño del tablero, PWA, AppService
    firestore/   conexión única a Firestore y serialización
    guards/      auth.guard
  features/    Una carpeta por funcionalidad                (@features/*)
    training/      rutinas: entrenar, resumen, historial, rutinas propias y públicas,
                   bloques, sesión, cronómetro, pool infinito, planes y sus repositorios
    streak/        modo Racha
    woodpecker/    Método del Pájaro Carpintero: set fijo que se repite en vueltas
    custom-puzzles/ ejercicios propios: lee un PGN y lo convierte en puzzles (lo usa woodpecker)
    chess-runner/  Chess Runner: carrera del perrito sobre las piezas del ejercicio, antes de resolverlo
    records/       récords de Racha y Reto 333 y su sincronización con el perfil
    reminders/     recordatorios de entrenamiento
    games/         reproductor de partidas
    game-reflection/ lo mejor y lo que mejorar de una partida propia, con tags (Firestore)
    game-analytics/ análisis de partidas (chess.com / lichess)
    app-review/    pedir la calificación de la app
    home/ settings/ donation/ privacy/ coordinates/ knight-tour/ chess960/
  shared/      Lo que usan varias funcionalidades            (@shared/*)
    components/  navbar, login, onboarding, donación, selector de apariencia, asa para redimensionar el tablero, count-up…
    pipes/ utils/
```

Dentro de cada funcionalidad, **siempre el mismo orden**; solo existen las carpetas que hacen falta:

```
features/<nombre>/
  pages/        Lo que enruta app.routes.ts: pantallas completas             *.page.ts
  containers/   Piezas con lógica (inyectan servicios) dentro de una página,
                p. ej. los modales con lógica                                *.component.ts
  components/   Piezas solo visuales: @Input/@Output, sin servicios de datos *.component.ts
  services/     Servicios (orquestan, tienen estado) y storage del dispositivo
  data/         Repositorios de Firestore                                    *.repository.ts
  models/       Tipos exclusivos de la funcionalidad                         *.model.ts
  utils/        Funciones puras                                              *.util.ts
  config/       Tablas de configuración                                      *.config.ts
  guards/       Guards de ruta propios de la funcionalidad
```

**Si algo está en `pages/`, tiene ruta; si no tiene ruta, no está ahí.**

**Una funcionalidad con varias pantallas** (training, games, settings) **tiene una subcarpeta por pantalla** dentro de
`pages/`, igual que cada componente tiene la suya: `pages/<pantalla>/<pantalla>.page.{ts,html,scss}`.
Con una sola pantalla (chess960, streak, home…) los tres archivos van directo en `pages/`.

```
features/training/pages/
  training/              training.page.ts · .html · .scss
  plans-history/         plans-history.page.ts · .html · .scss
  custom-plan-form/      …
```

### La cadena de capas

Dentro de una funcionalidad, una capa solo habla con la de abajo:

```
pages/ · containers/ · components/   Pintan y reaccionan. Delegan.
   │
   ▼
services/*.service.ts                Orquestan la funcionalidad. Tienen estado.
   │            │
   │            └──► libs/state (facades NgRx)   Estado compartido entre pantallas
   ▼
data/*.repository.ts                 Leen/escriben Firestore (un repositorio por agregado)
services/*-storage.service.ts        Leen/escriben el dispositivo (localStorage / IndexedDB)
   │
utils/*.util.ts                      Funciones PURAS: calculan, no inyectan nada, no hacen I/O
```

### Reglas

- **Las páginas, containers y componentes no inyectan repositorios.** Lo impide una
  regla de lint (`apps/chessColate/eslint.config.mjs`, `no-restricted-imports`).
  Lo que necesitan lo piden a un `service` o lo leen del store.
- **`*.util.ts` = función pura.** Recibe datos, devuelve datos. Si una función
  necesita Angular, Firestore o `localStorage`, no es un util: es un servicio.
- **`*.repository.ts` = Firestore. `*-storage.service.ts` = dispositivo.**
- **La conexión a Firestore es única** (`FirestoreConnection`, se inicia en
  `AppComponent`); los repositorios la comparten.
- **Un tipo exclusivo de una funcionalidad vive en su `models/`.** Si lo comparten
  varias funcionalidades, apps o libs, va a `libs/models`.
- **Entre funcionalidades**: cualquiera puede usar `core/`, `shared/` y `libs/`. Una
  funcionalidad que necesita algo de otra lo importa de su `services/` o `utils/`, y lo que
  usan varias sin ser de ninguna va a `shared/` (p. ej. `shared/utils/date.util.ts`).
  Dependencias que hay hoy (sacadas de los imports):
  `training` → `records`, `reminders`, `app-review` · `home` → `training`, `records`, `woodpecker` ·
  `streak` → `records`, `reminders` · `woodpecker` → `streak` (la lista de temas que no son tácticos), `reminders`, `custom-puzzles` ·
  `chess-runner` → `streak` (ídem), `reminders` ·
  `game-analytics` → `games`, `training` · `games` → `game-reflection` ·
  `settings` → `training`, `games`, `game-analytics`, `app-review` (borra sus datos locales).
  **Conocido:** `reminders` y `training` se importan mutuamente (recordatorios lee el historial
  de `PlanStorageService`; entrenamiento le avisa al empezar y terminar una sesión). Es
  acoplamiento anterior a la reorganización y no se resolvió.
- **Dónde va una carpeta nueva:** una funcionalidad nueva es `features/<nombre>/`;
  algo que usa toda la app es `core/`; algo que usan varias funcionalidades es `shared/`.

---

## Las pruebas

Las pruebas **no viven junto al código**: `apps/chessColate/tests/unit/` es un **espejo** de
`src/app/`, con el mismo árbol de carpetas y el nombre del archivo más `.spec.ts`
(`src/app/features/reminders/utils/reminder-time.util.ts` →
`tests/unit/features/reminders/utils/reminder-time.util.spec.ts`). Los dobles y datos que se
comparten van en `tests/support/` (alias `@tests/*`). Convenciones en
[`apps/chessColate/tests/README.md`](../apps/chessColate/tests/README.md).

- **Unitarias (Jest):** `npx nx test chessColate`. Cubren servicios, repositorios, guards,
  rutas, páginas y componentes. Tablero, Ionic, Chart.js y Stockfish se sustituyen por dobles.
- **E2E (Playwright):** proyecto aparte, `apps/chessColate-e2e`
  ([README](../apps/chessColate-e2e/README.md)). Abre la app compilada en un navegador de
  móvil con la red externa cortada y compara cada pantalla con una captura de referencia.
  Es lo que verifica que un movimiento de archivos no rompió ninguna pantalla.
- Los problemas que aparecieron al escribirlas, sin corregir, están en
  [`HALLAZGOS_PRUEBAS.md`](./HALLAZGOS_PRUEBAS.md).

---

## 3. Arranque de la app

`app.component.ts → initApp()`:

1. `initializeApp(firebase)` y se habilita Analytics/Crashlytics.
2. `AuthService.init()` y `FirestoreConnection.init()`.
3. `TrainingReminderService.init()` (listeners de notificaciones; pronto, para
   atrapar el tap de una notificación en arranque en frío).
4. Se escucha `AuthService.getAuthState()`:
   - **Con usuario:** `ProfileService.checkProfile()` (lee/crea el perfil en
     Firestore y lo pone en el store) → `UserRecordsService.syncFromProfile()`
     (fusiona récords del dispositivo con los del perfil) → RevenueCat →
     analítica con el UID.
   - **Sin usuario:** `ProfileService.clearProfile()`.
   - En ambos casos termina con `AuthService.markAsInitialized()`.
   - **La carga del usuario no puede colgar el arranque:** `AppComponent.waitForUserSession()` espera como
     mucho `SESSION_LOAD_WAIT_MS` (6 s) y, si falla (sin red, Firestore caído), lo apunta y lo reintenta
     al volver `online`. Un rechazo dentro del `switchMap` mataría el flujo de sesión entero y la app se
     quedaría en «Cargando…» para siempre; por eso `loadUserSession()` captura sus errores. Mientras no
     hay perfil la interfaz se comporta como la de un invitado (no se escribe nada en el perfil).

El **perfil** (`ProfileService`, estado en `libs/state`) es el dato central: elo
global, elos por tema/plan, idioma, cuentas. Casi todos los flujos lo leen.

---

## 4. Mapa de pantallas → de qué dependen

Rutas en `app.routes.ts` (todas con `loadComponent`, cargan bajo demanda). La página de cada
ruta está en `features/<funcionalidad>/pages/`.

| Ruta | Funcionalidad | Servicios principales |
|---|---|---|
| `home` | `home` (menú de rutinas en `containers/training-menu`) | `BlockService`, `PlanService`, `InfinityPuzzlePoolService`, `StreakStorageService`, `Reto333StorageService` |
| `puzzles/training` | `training` · **Entrenamiento (rutina)** | ver flujo 5.1 |
| `puzzles/plan-played` | `training` · Resumen de la rutina | `PlanFacadeService`, `PlanStorageService` |
| `puzzles/plans-history` | `training` · Historial | `PlanStorageService` |
| `puzzles/custom-plans*` | `training` · Rutinas propias (requiere sesión) | `CustomPlansService` → `CustomPlanRepository` |
| `puzzles/public-plans` | `training` · Rutinas públicas | `PublicPlansService` → `PublicPlanRepository` |
| `streak` | `streak` · Modo Racha | `StreakService`, `StreakStorageService`, `UserRecordsService` |
| `games`, `games/viewer`, `games/:id` | `games` · Reproductor de partidas (con «Mi reflexión» en partidas propias) | `GamesService`, `GameReviewService`, `GameReflectionService` |
| `analytics` | `game-analytics` · Análisis de partidas | `GameAnalyticsService` |
| `reminders` | `reminders` · Recordatorios | `TrainingReminderService` |
| `woodpecker` | `woodpecker` · El set del Pájaro Carpintero: configurar, panel y evolución | `WoodpeckerService`, `WoodpeckerSetService` |
| `woodpecker/play` | `woodpecker` · Una vuelta del set | `WoodpeckerService`, `TrainingReminderService` |
| `chess-runner` | `chess-runner` · Carrera previa al ejercicio y el ejercicio | `RunnerPuzzleService`, `RunnerSpritesService`, `RunnerPiecesService`, `RunnerRecordService`, `TrainingReminderService` |
| `chess-runner/laboratorio` | `chess-runner` · Laboratorio de la manada: pantalla de prueba de los sprites de la manada y del mapa (solo se llega por el **matraz de la barra del Chess Runner, que existe únicamente en desarrollo** —`isDevMode()`—; en la versión publicada no hay enlace) | `PackAssetsService` |
| `coordinates`, `knight-tour`, `chess960` | una funcionalidad cada una · Minijuegos | Servicios propios / `libs/board` |
| `settings`, `settings/storage`, `settings/credits` | `settings` · Ajustes, descargas y créditos (la de créditos es pública y solo lee `config/credits.config.ts` y el `music-credits.config.ts` generado) | `AppService`, `AppearanceService`, `LanguageService`, caché de `puzzles-provider` |
| `donation`, `privacy` | `donation`, `privacy` | `RevenueCatService` (donación) |

---

## 5. Los flujos clave

### 5.1 Entrenar una rutina (el flujo principal)

El más largo y el que más cuesta seguir. En orden:

**Crear la rutina**
1. La pantalla (`home.page`, `training-menu` o "repetir" en `plan-played`) llama a `BlockService.generateBlocksForPlan(tipo)`
   → una lista de `Block` según una tabla por tipo de plan
   (`features/training/config/plan-blocks.config.ts`). Un bloque = un tema/apertura + elo + tiempo +
   número de ejercicios.
2. `PlanService.newPlan(blocks, tipo)` crea el `Plan` (uid, bloques), lo pone en
   el store (`PlanFacadeService.setPlan`), registra `routine_started` y avisa a
   `TrainingReminderService.onSessionStarted()` para no molestar en plena sesión.
3. Navega a `puzzles/training`.

**Jugar** (`TrainingPage`, la pantalla es la que orquesta)
4. `TrainingSessionService` (máquina de estados) lleva el plan, el bloque actual
   y los contadores. **No sabe** de sonidos, modales, cronómetro ni navegación.
   `TrainingTimerService` solo cuenta el tiempo del bloque. Ambos se proveen en
   el componente (mueren con la pantalla).
5. Por cada bloque: se muestra su presentación (`buildBlockPresentation`, util
   puro) → `BlockService.getPuzzlesForBlock()` pide puzzles a `PuzzlesProvider`
   (libs/puzzles-provider; descarga + caché en IndexedDB) → se pinta el tablero
   (`libs/board`, `board-puzzle`).
   - Un bloque puede quedarse **sin ejercicios** (tema sin archivos a ese nivel, red lenta).
     `PlanService.makeCustomPlanForPlay` prueba hasta 2 temas más si el sorteado deja el bloque vacío;
     `selectPuzzleToPlay()` espera la descarga con el tablero tapado (`isLoadingPuzzles`) y el reloj del
     bloque parado, y si sigue vacío salta al siguiente bloque. Si en toda la sesión no llegó ni un
     ejercicio, `abortWithoutPuzzles()` avisa y vuelve en vez de abrir un resumen vacío.
   - `PuzzlesProvider` limita cada descarga a 8 s (con un reintento que va al espejo
     `raw.githubusercontent.com` si la ruta es de jsDelivr; un 404 no lo consulta), corta la búsqueda de ELOs vecinos
     cuando falla un grupo entero de archivos y no devuelve el mismo ejercicio dos veces. `StreakService` y
     `RunnerPuzzleService` añaden un presupuesto de tiempo para no encadenar esperas con el CDN caído.
6. Cada puzzle termina en `onPuzzleCompleted(puzzle, resultado)`, que en orden:
   - ignora resultados tardíos si ya se está cambiando de bloque;
   - construye el `UserPuzzle` (`buildUserPuzzle`, util);
   - manda analítica `puzzle_completed` (**antes** de registrar, a propósito);
   - `session.registerPuzzleResult()`;
   - **actualiza elos** según el tipo de plan:
     `custom` → `PlansElosService.calculatePlanElos` (Firestore, por plan);
     `reto333` → elo local que sube por paso;
     resto → `ProfileService.calculateEloPuzzlePlan` (perfil);
   - suena el efecto, y según el bloque: muestra solución, la reproduce o sigue.
7. `session.nextStepAfterPuzzle()` decide: otro ejercicio / siguiente bloque /
   fin del plan. La pantalla ejecuta esa decisión (`follow(step)`).

**Terminar** (`endPlan()`)
8. Marca el plan como terminado, lo actualiza en el store, lo guarda en el
   dispositivo (`PlanStorageService`), llama a
   `TrainingReminderService.onSessionCompleted()` (reprograma el recordatorio),
   suma "veces jugado" si es custom, limpia recursos y navega a `plan-played`.

```
Home ─► BlockService.generateBlocksForPlan ─► PlanService.newPlan ─► [store: plan]
                                                                        │
TrainingPage      ◄──────────────── TrainingSessionService (estado) ◄──┘
   │  getPuzzlesForBlock ─► PuzzlesProvider ─► IndexedDB / red
   │  onPuzzleCompleted ─► elos (Profile | PlansElos) + analítica + sonido
   └─ endPlan ─► PlanStorageService (local) ─► plan-played
```

### 5.2 Modo Racha

Muerte súbita: el primer fallo termina. `StreakService` pide un puzzle a la vez a
`PuzzlesProvider` con la rampa de elo (+15 por acierto, sin repetir); el récord va
a `StreakStorageService` (dispositivo, en `features/records`) y `UserRecordsService` lo sincroniza con el
perfil. No toca el elo del usuario. Detalle: [`implementado/RACHA_STREAK_FLOW.md`](./implementado/RACHA_STREAK_FLOW.md).

### 5.2b Método del Pájaro Carpintero

Un set **fijo** de ejercicios que se repite en varias vueltas, cada una con menos tiempo. Todo en
`features/woodpecker/`. El usuario elige tamaño, rango de ELO, temas, vueltas, orden y ritmo;
`WoodpeckerSetService` arma el set con pocos archivos del catálogo repartidos por el rango
(`utils/woodpecker-set.util.ts` decide cuáles y qué ejercicios se quedan) y lo **congela**: el set
completo y el progreso (vueltas, orden de cada una, resultados) van a `localStorage` por separado
(`WoodpeckerStorageService`), y el progreso se escribe tras cada ejercicio para poder reanudar.
`WoodpeckerService` orquesta y registra la analítica; las transiciones del progreso (`startCycle`,
`recordResult`, `finishCycle`) y la medición entre vueltas son funciones puras en `utils/`.
El set puede salir también de un **PGN propio** (`features/custom-puzzles/`, [`implementado/RUTINA_PGN_FLOW.md`](./implementado/RUTINA_PGN_FLOW.md)):
`source: 'pgn'`, sin descargas. **No crea un `Plan`**, no toca el ELO del perfil y no necesita sesión. La pantalla `woodpecker` es el
panel; `woodpecker/play` juega una vuelta sobre el tablero de puzzles de siempre. Detalle:
[`implementado/PAJARO_CARPINTERO_FLOW.md`](./implementado/PAJARO_CARPINTERO_FLOW.md).

### 5.2c Chess Runner

Un juego de **partidas con historia** que entrena patrones tácticos antes de cada ejercicio, en `features/chess-runner/`, con **un
solo control: tocar para saltar** (dos toques seguidos, doble salto). Una **campaña** de 20 capítulos por ronda
(`campaign/runner-curriculum.ts`): cada uno es un patrón (el tema del catálogo) y sus ejercicios son **siempre del mismo tema**
(bloques de 5 con el ELO subiendo, un repaso espaciado del patrón más flojo entre capítulo y capítulo, y otra ronda más difícil al
vencer al rey); el perrito tiene su **propio ELO** (`campaign.rating`, calculado como el de ajedrez) con el que se pide cada ejercicio;
`campaign/` es lógica pura (qué ejercicio toca, ELO, estrellas, repaso, días seguidos, datos rotos) y `RunnerPuzzleService` pide al
catálogo un tema fijo. La carrera es una
**simulación pura** (`utils/runner-engine.util.ts`, sin canvas ni reloj) que mueve `RunnerCanvasComponent`: física del salto y del
doble salto, el movimiento propio de cada pieza (`PIECE_BEHAVIOR`: la torre se desliza, el caballo y la dama saltan en L, el alfil
flota), falanges, galletas con figuras variadas (`runner-cookies.util.ts`), saltos perfectos, la estrella, escudo y choques; las
piezas salen del FEN en **oleadas** con respiros de galletas y un ritmo que se aprieta con el nivel (`runner-sequence.util.ts`, ~25–32 s). Las piezas son **las del set que el usuario eligió en Ajustes**: `RunnerPiecesService` parte el
sprite SVG de `cm-chessboard` en doce imágenes.

`game/runner-game.ts` (`RunnerGame`, sin Angular) junta campaña y partida; la página solo decide qué se ve y cuándo.
Una **partida** (`game/runner-session.ts`: 3 corazones y 3 ejercicios fallidos como máximo, resueltos y galletas) es aparte de
la campaña, que sigue donde iba. **No hay metros ni récord de distancia** (se quitaron: lo que cuenta es lo entrenado). Los **poderes** que se ganan al dominar cada patrón (`config/runner-powers.ts`) cambian las reglas de la
carrera y el aspecto del perrito (`rendering/dog-gear.ts`); cada carrera trae una **misión** corta (`game/runner-missions.ts`) que, cumplida,
da tiempo extra para el ejercicio; las galletas se guardan y compran **pelajes** (`rendering/dog-skins.ts`). La **historia se cuenta sin
letreros** (`story/`, `rendering/stage.ts`: escenas que son funciones puras del tiempo, con globos de dibujitos) y cada patrón se enseña
con una **lección** (`lessons/`: un tablero pequeño animado con frases que explican la idea, qué mirar, qué se juega, por qué
funciona y cómo reconocerlo; ejemplos comprobados con `chess.js`). `ChessRunnerPage` lleva el flujo (historia → lección → carrera → ejercicio →
victoria → poder) con el tablero del ejercicio y el de su resultado en **la misma vista** (un solo `@if` fuera del `@switch`): con un `@case`
por estado Angular lo destruía al resolver y el tablero repetía la primera jugada del rival. **Ningún estado deja la pantalla vacía**:
lo que depende de fuera tiene un tiempo máximo (`utils/runner-timeout.util.ts`): el ejercicio, 20 s y luego el error con «Reintentar»;
el set de piezas, 8 s y se sigue sin él; los dibujos de la escena y de la carrera, 6 y 10 s y se salta la escena o se juega el ejercicio
a secas; y cada escena se da por terminada a su duración + 8 s aunque el lienzo no avise. Tras vencer a un guardián todo **sigue solo**
(escena de victoria → tarjeta del poder, que se cierra sola a los 7 s o al tocarla → lo siguiente); tras el prólogo no hay tarjeta del
camino: va directo a la lección o a la carrera. **No crea un `Plan`** y no toca el ELO del perfil.
Lo único que guarda en el dispositivo es **la campaña (ELO, galletas, pelajes, días seguidos)** (`RunnerRecordService`, `localStorage`
`chessColate_runner_campaign`); el antiguo récord de distancia (`chessColate_runner_best_m`) se borra al crear el servicio. Los sprites del
perrito y el escenario los genera `tools/stream-assets/export_runner.py` (el mismo pipeline que el directo 24/7); el resto del arte
(galleta, frasco, iconos, equipo, guardianes teñidos) está dibujado con código. **El fondo de la carrera es el de la zona del mapa**
en la que cae el capítulo (bosque, praderas sin montañas, selva, cañón, sabana, pantano/costa, guarida; cada vez más oscuro):
`RunnerCanvasComponent` recibe `chapter`, `zoneIndexForChapter` (`utils/runner-world.util.ts`, el mismo reparto proporcional que el
mapa) elige la zona y `rendering/scenery.ts` dibuja sus cuatro capas con paralaje (`drawImage` de tiles ya cargados) y el tono del
mundo encima, más suave (la niebla, aún más). Las capas y `zones.json` (en `assets/images/runner-zones/`, aparte de `runner/`) los
genera `tools/stream-assets/export_runner_zones.py`; `RunnerSpritesService.loadZoneForChapter()` baja `zones.json` una vez y **solo
las cuatro capas de la zona del capítulo** (cada zona una vez), valida el manifiesto (cielo primero, fila, ancho y paralaje) y nunca
falla: sin ellas (o si tardan más de 4 s) se usa el escenario de siempre. Las **escenas de la historia** (`RunnerStoryComponent` →
`StageAssets.backdrop`) usan el mismo fondo: la intro y la victoria, el de su capítulo; el prólogo, el bosque; el epílogo, la
guarida. En las zonas oscuras (pantano y guarida, `darkness >= 5`) el perrito y las piezas negras llevan un filo claro de 1 px
(`rimSilhouette`/`drawRim` de `rendering/stage.ts`, siluetas cacheadas). Detalle:
[`implementado/CHESS_RUNNER_FLOW.md`](./implementado/CHESS_RUNNER_FLOW.md).

**Niveles** (`levels/`, lógica pura; diseño en [`personajes/NIVELES.md`](./personajes/NIVELES.md)): un punto del mapa `zona:orden` es un nivel de varias **puertas**.
`runner-level.model.ts` define un nivel como datos (`RunnerLevelDef`: tema, dificultad, y por puerta un ELO relativo, un **tramo** de `RunnerSpan` y el tipo de
antesala); `runner-levels.ts` son los **55 puntos del mapa** (`LEVELS`): el `1:1` escrito a mano (puerta 1 llana, puerta 2 con el primer vacío y la estrella, puerta 3 con dos vacíos y desfile) y el resto salido de la tabla `runner-level-points.ts` (`ZONE_PLANS`: tipo de cada punto y temas de cada zona; un tema por `pattern`, jefes, portales y Rey mezclan, por puerta, `LevelDoor.theme`; los `rescue` aún no tienen puertas y no se juegan, `isPlayable`). `runner-level-gen.ts` (`generateTrack`) genera el tramo de cada puerta que trae `track: null`: encadena piezas de un catálogo (`CHUNKS`, cada una justa por sí misma) con pesos por zona (`ZONE_WEIGHTS`), estrena lo de la zona en su primer punto, no repite la pieza anterior ni una secuencia de tres, y la semilla es `zona:orden`, ronda, puerta y ejercicio; tras fallar, un tramo corto y tranquilo. Los jefes, el Rey y el campamento llevan `passMark` (examen: una oportunidad por puerta y se cuenta al final, `levelEnd`; el jefe y el Rey se pasan con 4 de 5, el campamento con 0, y sus temas salen de lo jugado al entrar, `withCampThemes`). El jefe de cada zona (`zoneBoss`, arte en `assets/images/bosses/`) se enseña en el anuncio de cada carrera de su examen (`levelBossPortrait`) y, al vencerlo por primera vez, con su escudo en la tarjeta de la bandera (`RunnerCard.boss`); en la carrera no aparece como rival. Además, 
`runner-level.util.ts` arma la carrera de cada puerta (`buildLevelRun` = tramo + antesala con las piezas del FEN, `buildAntechamber` en `runner-sequence.util.ts`, con 9 piezas como máximo), pide el ELO
(`doorElo`, con la llave de repuesto 100 más fácil tras un fallo), avanza el nivel (`applyDoorResult` → `doorOpened`/`doorStays`/`levelDone` con medalla) y comprueba las
reglas de diseño de una definición (`levelProblems`). El motor entiende dos entradas nuevas en la cola (`RunnerPiece.span`): una **cinta de galletas** (con la estrella si se pide)
y un **vacío** en el suelo (`state.holes`): si el perrito está en el suelo con el centro dentro cae (`fallsInto`: un choque; el escudo lo aguanta; con la estrella pasa volando) y el
suelo se recompone con tablas (`events.fell`, dibujado en `drawHoles`). También una **plataforma** (`state.platforms`, `dog.floor`: se aterriza encima al caer, se atraviesa por debajo y al acabarse queda un salto en el aire) y una **pieza que tira** (`state.throwers`, `state.shots`: no choca; llega, avisa medio segundo, tira una cosa que rueda y se va; que le dé es un choque, `events.struck`). Se dibujan con las piezas de nivel de la zona (`assets/images/runner-levels/levels.json`, `RunnerSpritesService.loadLevelKit`, `RunnerCanvasComponent [levelZone]`, `RunnerRenderer.kit`; sin ellas, formas sencillas). Los tramos no cuentan como piezas (`total`). `ChessRunnerPage` juega un nivel cuando recibe `?nivel=<id>` (o desde
el atajo de desarrollo de la barra): `levelDef`/`levelRun` hacen que `step` devuelva las puertas como un bloque, que el ejercicio se pida a `doorElo` y que el resultado vaya a
`RunnerGame.recordLevelResult` (estadísticas del tema y ELO del perrito, **sin** avanzar el capítulo); la bandera guarda la medalla (`campaign.medals`, por `zona:orden`) y da 10 galletas; si es un repaso (el personaje activo ya pasó de ese punto), 3 por puerta abierta y las 10 solo si la medalla sube (`ChessRunnerPage.flagCookies`). El campamento y los repasos no acaban la partida (`ChessRunnerPage.underPressure`): los choques no quitan corazones y los fallos no cuentan, aunque el ELO sí se mueve.
**La puerta**: con `goal: 'door'` (`RunnerCanvasComponent [door]`, siempre en un nivel) la carrera no acaba con el perrito saliendo de la pantalla: tras lo último que sale (`DOOR_GAP`) llega la puerta
(`state.door`, dibujada por `rendering/door.ts`), el suelo va frenando hasta que toca al perrito y ahí se para; la página lo deja un momento (`DOOR_HOLD_MS`). La **primera** vez que se llega a una
puerta (`seenKeys.doorIntro`), `toPuzzle()` pone antes la cinemática `doorScene` (`story/story-scenes.ts`: la empuja, un globo con tablero → flecha → llave, la cerradura brilla y se abre; el prop `door` de `rendering/stage.ts`);
después, el ejercicio sale directo. **Los ejercicios de las puertas se piden por adelantado** (`prefetchLevel`, `levelPrefetch`, clave `nivel|puerta|fallos`): el de la primera puerta al ver el mapa
de la pantalla inicial, el de la siguiente mientras se corre la actual y el de la llave de repuesto mientras se mira la solución; así «Buscando ejercicio» no llega a verse (si el catálogo tarda, sigue ahí de respaldo).
El avance a mitad de nivel no se guarda.

**ELO por tema** (`campaign/runner-theme-elo.util.ts`, puro): además del general (`campaign.rating`), cada tema lleva el suyo (`campaign.themeElos`). Como en una sesión de las rutinas, cada ejercicio mueve su tema y el general con la fórmula y el K de `EloCalculatorService`, y cada puerta se pide al ELO de su tema (`game.ratingFor(desvío, tema)`). El «ELO de ahora» (`themeRating`): la primera vez, el general; si el tema cuesta (`isWeak`), el suyo; si no, el mayor entre el suyo y el general. Por eso repasar un punto da ejercicios del nivel de hoy. Los capítulos antiguos conservan su K general (`ratingAfter`).

**La manada y sus rutas** (`campaign/runner-pack.util.ts`, puro; `campaign.pack`, `null` hasta elegir): cada personaje tiene su ruta por los 55 puntos (`ROUTE`), con su punto, sus medallas y su estado (`freed`, `road`, `castle`, `gone`; quien no está en `members` sigue en su jaula, `pack.rescues`). «Jugar» (`ChessRunnerPage.playRoute`) abre lo que le toca al personaje activo, que corre él mismo (`RunnerCanvasComponent [character]`, `RunnerSpritesService.loadCharacter`: las tiras de `pack.json` con los nombres del perrito, reducidas si son muy grandes; Choco sigue siendo el perrito, con pelajes y equipo). La bandera (`game.recordMedal` → `advanceRoute`) lo avanza solo si ese era su punto: si no, es un repaso. Las jaulas vacías se pasan de largo (`settle`); la que tiene alguien se abre (`rescueAt`) y quien sale empieza en `1:1`. Luna y NG (`RESCUE_ONLY_IDS`) no se eligen, y se despiden al llegar ellas a `5:6` y `6:6`. Quien acaba `7:8` se para en su casilla; con los ocho (`isGateOpen`) se abre `7:9`, y vencer al Rey lleva al final y al panadero libre. Las escenas de historia y la cinemática de la puerta las protagoniza también el personaje activo (`RunnerStoryComponent [character]`). La primera vez: prólogo (el Rey se lleva el frasco y caen las jaulas, el prop `cage` de `rendering/stage.ts`; solo el perrito queda fuera) → `components/runner-pack-choose` → primer punto. `sanitizeCampaign` migra la versión 2 sin perder nada (`migratePack`: lo jugado lo lleva Choco en el punto que le enseñaba el mapa, y las jaulas que deja atrás se abren). El flujo antiguo por capítulos sigue en el código (`applyResult`, `currentStep`), pero la pantalla ya no entra en él.

**Laboratorio de la manada** (`pages/pack-lab/`, ruta `chess-runner/laboratorio`, con un atajo solo en desarrollo): solo sirve para revisar los assets
nuevos de la manada y del mapa (contrato en [`personajes/ASSETS_SPEC.md`](./personajes/ASSETS_SPEC.md)). `PackAssetsService` lee
`assets/images/pack/pack.json`, `assets/images/map/map.json`, `assets/images/runner/runner.json` y `assets/images/bosses/bosses.json` **sin caché** (los exportadores
de `tools/stream-assets/` los reescriben mientras se revisan; «Recargar» los pide con `?v=` y `cache: 'no-store'`) y
`utils/pack-manifest.util.ts` los normaliza **sin listas fijas** de personajes ni zonas: lo que falte llega vacío y la pantalla
muestra un estado vacío. Tras cargar, la página prueba cada PNG de los manifiestos (`labImages` + `brokenImages`, con `Image()`)
y avisa «falta X» de los que no cargan; también mide en un `canvas` el alto visible del primer cuadro de `run`
(`visibleHeight` + `opaqueHeight`; «—» si no se puede). `utils/pack-lab.util.ts` (puro) decide el cuadro de cada instante, el «Recorrido», el
salto por fases, el sprite de cada estado de un punto, a qué zona va cada parada del papel (por jefe), el rastro de galletas del
papel y dónde va la huella (`markerAt`: en el último checkpoint alcanzado o, a progreso 0, al inicio de la ruta antes de la primera
galleta; en el papel la parada de cada jefe va al final de su zona); `components/pack-sprite` pinta un cuadro de una tira con
zoom entero y `components/pack-lab-map` el mapa por zonas y el de papel (con el zoom de la página, salvo que no quepa a lo ancho:
mide su ancho con `ResizeObserver`, aplazando la medida un fotograma, y baja al mayor entero que quepa, `fitScale`; con 393 px queda a ×1). `components/pack-lab-power` es la sección **«Poderes de estrella»**: un lienzo donde el personaje coge la estrella y usa su poder (hoy Nannukk, que rompe torres y gana 5 galletas por cada una, Zack, que congela las bellotas del lanzador y las recoge como copos, +2, y Kiana, que desentierra galletas ocultas, +1, y atrae las del camino); las demos son funciones puras del tiempo en `utils/pack-lab-power.util.ts` (el juego aún no usa estos poderes) y los personajes con `style: 'minimalista'` en `pack.json` (opcional) salen en el botón **«Estilo nuevo»**. `components/pack-lab-bosses` enseña los **jefes de zona con su escudo de armas** (`bosses.json`, normalizado por `normalizeBosses`): por jefe, el escudo grande, el pequeño a 1× y 2×, el retrato, el jefe animado (selector de animación para todos) con su proyectil, y al lado el **icono actual del plan** del Home (`plan-icons/plan<minutos>.png`) para ver cómo encajaría; con el zoom de la página limita al jefe a ×2 y al escudo a ×3. No guarda nada.

**La pantalla inicial** (`components/runner-start`, estado `start` de `ChessRunnerPage`; solo para quien ya jugó, la primera vez va directo
al prólogo): sin scroll en 393×852, el mapa compacto, el siguiente tema táctico presentado por el monstruo líder (`components/runner-leader`,
tira `idle` de `pack.json`; sin ella, el perrito), **un solo botón «Jugar»**, hasta dos temas que conviene repasar (el que de verdad se falla, `isWeak`, y uno
dominado, `campaign/runner-start.util.ts`, puro; tocarlos abre su lección, no cambia lo que se juega) y la racha con la meta de hoy
(resolver uno: sale de `lastDay`, no se guarda nada nuevo). Debajo, poderes y armario (`components/runner-locker`, compartido con el final).

**El mapa** (`components/runner-world-map`, lo usan `runner-game-over`, el final de una partida, y la pantalla inicial con `compact`): enseña **la zona del mapa en la que va el perrito**, con su camino, sus
puntos y las animaciones de ambiente, **ampliado con CSS al ancho de la pantalla** (no a un zoom entero, para que ocupe el panel), y un selector para mirar las otras seis (las que aún no se alcanzan salen apagadas y con candado).
En la versión compacta solo se ve una ventana de la zona del perrito (240 px de alto), que empieza centrada en su punto y **se desplaza con el dedo**, con el nombre de la zona encima y dos flechas para pasar a las otras zonas. Los puntos que tienen nivel jugable (`playable`) y no están cerrados **se tocan** y emiten `levelSelected`; la pantalla inicial lo reenvía a la página (`openLevel`). Lee `map.json` con
`PackAssetsService`, y con `route` (la ruta del personaje activo) `utils/runner-world.util.ts` (puro, `routeNodeStates`) pinta sus puntos y medallas; sin ella, reparte los capítulos en proporción como antes. Sobre cada punto `rescue` dibuja `map-cage`, cerrada si aún hay alguien dentro (`RouteView.cages`) y abierta si no. `faceSpots` coloca las caritas de la manada (`pack-<id>-marker.png`): sobre su punto, en abanico si coinciden, y en su casilla de la puerta del castillo (`zones.7.gate`, `MapGate`, abierta con los ocho). Encima, `components/runner-pack-bar` enseña a toda la manada con su estado y cambia al personaje activo. Sin mapa o sin zonas, enseña el camino de
guardianes de `components/runner-map` como antes (ya no hay tarjeta del camino tras el prólogo). No guarda nada.

### 5.3 Recordatorios de entrenamiento

Todo vive en `features/reminders/`:
- `utils/reminder-time.util.ts` — **cálculo puro de la hora**: sugerida según
  cuándo suele entrenar, efectiva y formato legible.
- `utils/reminder-schedule.util.ts` — **cálculo puro de la agenda**: próximas
  fechas, días de la semana, racha de días y qué texto usar.
- `models/reminder.model.ts` — los tipos y el estado por defecto.
- `services/training-reminder-storage.service.ts` — **guarda** el estado en el dispositivo.
- `services/training-reminder.service.ts` — **orquesta** y agenda las notificaciones
  locales (no-op en web). Se dispara al abrir la app, al volver de background y
  al terminar una sesión; regla: no notificar si ya entrenó hoy.
- `containers/` — los dos modales (permiso y recordatorio manual).

Pantalla: `features/reminders/pages/reminders.page.ts`. Detalle: [`implementado/RECORDATORIOS_ENTRENAMIENTO_FLOW.md`](./implementado/RECORDATORIOS_ENTRENAMIENTO_FLOW.md).

### 5.4 Análisis de partidas (Game Analytics)

`GameAnalyticsService` es una fachada: la pantalla (`features/game-analytics/pages/analytics.page.ts`) conecta una
cuenta, pide "ponerse al día" y recibe partidas **ya normalizadas**; no sabe si
vienen de chess.com o lichess.
`chess-com-provider` / `lichess-provider` descargan → `game-reporter`
(`createGamesArchive`) las guarda en IndexedDB y calcula reportes → el servicio las
mantiene en memoria mientras dura la navegación (para filtrar rápido).
`game-analytics.util.ts` tiene los cálculos de pantalla (rangos de meses,
porcentajes, aperturas a practicar). Los ajustes van a `localStorage`.
Detalle: [`implementado/GAME_ANALYTICS_FLOW.md`](./implementado/GAME_ANALYTICS_FLOW.md).

### 5.5 Reproductor de partidas

`GamesService` (catálogo + PGN) y `GameReviewService` (revisión con
`libs/stockfish-wasm`). `games.util.ts` guarda filtros y ajustes de reproducción.
Detalle: [`implementado/REPRODUCTOR_PARTIDAS_FLOW.md`](./implementado/REPRODUCTOR_PARTIDAS_FLOW.md).

### 5.5b Reflexión de partidas

Al ver una partida propia en el reproductor, `features/game-reflection/` deja anotar hasta 2 cosas bien hechas y 3 por
mejorar, como **tags** (sugeridos o creados por el usuario, nombres cortos y sin traducir). Se guarda en Firestore
(`Users/{uid}/gameReflections/{gameKey}` y `Users/{uid}/gameTags/{tagId}`), con la clave de la partida en su
plataforma (`lichess:<id>`, `chesscom:<uuid>`), así que sobrevive a borrar la descarga y reinstalar. Detalle:
[`implementado/REFLEXION_PARTIDAS_FLOW.md`](./implementado/REFLEXION_PARTIDAS_FLOW.md).

### 5.6 Rutinas propias y públicas

`CustomPlansService` / `PublicPlansService` van por **NgRx** (`libs/state`:
actions → effects → repositorio Firestore → reducer → selectors, expuestos por
una facade). Las pantallas leen el store; los guards (`custom-plans.guard` y
`public-plans.guard` en `features/training/guards/`, `auth.guard` en `core/guards/`) controlan el acceso.

---

## 6. Dónde se guarda cada dato

| Dato | Dónde | Quién lo toca |
|---|---|---|
| Perfil (elo, idioma, elos por tema) | Firestore + store | `ProfileService` → `ProfileRepository` |
| Elos de rutinas propias | Firestore + store | `PlansElosService` → `PlanElosRepository` |
| Rutinas propias / públicas | Firestore + store | `CustomPlans*` / `PublicPlans*` |
| **Historial de rutinas jugadas** | **`localStorage`** (`chessColate_plans_history`) | `PlanStorageService` |
| Récords de Racha y Reto 333 | Dispositivo, sincronizado con el perfil | `*StorageService` + `UserRecordsService` |
| **Set del Pájaro Carpintero** (ejercicios congelados) y **su progreso** | **`localStorage`** (`chessColate_woodpecker_set` y `chessColate_woodpecker_progress`), solo local | `WoodpeckerStorageService` |
| **Récord de distancia y campaña del Chess Runner** (ronda y capítulo, ELO general y por tema, dominio de cada patrón, la manada con la ruta y las medallas de cada uno y quién sigue en cada jaula, poderes, estrellas, galletas y pelajes, días seguidos, lo visto de la historia) | **`localStorage`** (`chessColate_runner_best_m` y `chessColate_runner_campaign`), solo local | `RunnerRecordService` |
| Recordatorios | Dispositivo | `TrainingReminderStorageService` |
| Puzzles descargados / pool infinito | IndexedDB | `libs/puzzles-provider` (`CacheService`) |
| Partidas de chess.com/lichess | IndexedDB | `libs/game-reporter` (`createGamesArchive`) |
| Reflexión de cada partida (tags de lo mejor y a mejorar) y tags propios | Firestore (`Users/{uid}/gameReflections`, `…/gameTags`) | `GameReflectionService` → `GameReflectionRepository` |
| Ajustes de análisis | `localStorage` | `GameAnalyticsService` |
| Tamaño del tablero en escritorio | `localStorage` (`chessColate_board_size`) + variable CSS `--cc-board-size` | `BoardSizeService` |

### Cosas que no son obvias leyendo el código

- **El historial de rutinas jugadas es solo local, a propósito.** La sincronización
  con Firestore está preparada pero **sin habilitar**: `PlanService.savePlan` y
  `PlanRepository` existen y `endPlan()` lleva un `TODO(premium)` donde se
  conectaría. Se activará más adelante, posiblemente como función de la versión
  premium. Mientras tanto el historial no sobrevive a reinstalar la app ni pasa
  de un dispositivo a otro. `UserPuzzleRepository` (historial de puzzles
  resueltos) está en la misma situación: acceso completo, sin consumidores aún.
  Para buscar estos puntos: `grep -rn "TODO(premium)" apps libs`.
- **El estado vive en dos sitios** (store NgRx y servicios con estado propio). La
  regla práctica: lo que comparten varias pantallas (perfil, plan activo, rutinas
  propias/públicas) va al store; lo que es de una sola pantalla (sesión de
  entrenamiento, cronómetro) vive en un servicio provisto por el componente.
- **`TrainingSessionService` y `TrainingTimerService` no son `root`.** Se proveen
  en `TrainingPage` para que cada pantalla arranque limpia. Ionic puede
  reutilizar la instancia entre rutinas; por eso `start()`/`reset()` limpian todo.
- **`TrainingPage` sigue siendo grande (~1100 líneas).** Ya delegó sesión,
  cronómetro y utils, pero aún coordina elos, sonidos, modales, analítica y
  navegación. Es el primer sitio donde buscar al seguir el flujo 5.1.

---

## 7. Glosario rápido

| Término | Qué es |
|---|---|
| **Plan / rutina** | Una sesión de entrenamiento: lista ordenada de bloques. |
| **Block / bloque** | Tramo del plan: un tema (o apertura), un elo, un tiempo y N ejercicios. |
| **UserPuzzle** | Registro de un ejercicio jugado (resultado, elo del usuario en ese momento). |
| **Facade** (`*FacadeService`) | Envoltorio de un trozo del store: dispatch + selectors, para que nadie use NgRx directo. |
| **Repository** | Acceso a Firestore de un agregado. |
| **Storage service** | Acceso a `localStorage`/IndexedDB de una funcionalidad. |
| **Util** | Función pura, sin Angular ni I/O. Se prueba en `tests/unit/`. |
| **Reto 333 / Racha** | Modos de juego con récord propio, fuera del sistema de elos del perfil. |

---

## 8. Dónde mirar según lo que quieras cambiar

| Quiero… | Empieza por |
|---|---|
| Cambiar qué bloques tiene una rutina | `features/training/config/plan-blocks.config.ts` → `BlockService.generateBlocksForPlan` |
| Cambiar cómo se calcula el elo | `ProfileService.calculateEloPuzzlePlan` / `PlansElosService`; fórmula en `libs/common-utils/elo-calculator.service` |
| Cambiar el flujo entre ejercicios/bloques | `TrainingSessionService` (decisión) y `TrainingPage.follow` (efecto) |
| Cambiar de dónde salen los puzzles | `libs/puzzles-provider` |
| Cambiar la hora/texto de los recordatorios | `features/reminders/utils/` (cálculo), `features/reminders/services/training-reminder.service.ts` (agenda) |
| Cambiar los topes de la reflexión o los tags sugeridos | `features/game-reflection/config/game-reflection.config.ts` (y `GAME_REFLECTION.systemTags` en las traducciones) |
| Añadir una estadística a Análisis | `libs/game-reporter` (reporte) + `features/game-analytics/utils/game-analytics.util.ts` (presentación) |
| Añadir un dato a Firestore | un `*.repository.ts` en `data/` de la funcionalidad + su service (la página nunca lo inyecta) |
| Cambiar el formato del PGN de ejercicios propios, sus topes o su informe | `features/custom-puzzles/utils/pgn-puzzles.util.ts` (formato) · `config/custom-puzzles.config.ts` (topes) · `config/custom-pgn-template.ts` (ejemplo de la ayuda) |
| Cambiar cómo se arma el set del Pájaro Carpintero o cómo baja el tiempo por vuelta | `features/woodpecker/utils/woodpecker-set.util.ts` · `woodpecker-cycle.util.ts` · `config/woodpecker.config.ts` |
| Afinar lo difícil que es una pieza del Chess Runner | `features/chess-runner/config/runner.config.ts` (y las pruebas de ventanas de `runner-engine.util.spec.ts` y de jugadores simulados de `runner-balance.spec.ts`) |
| Cambiar los patrones, el orden o los poderes de la campaña del Chess Runner | `features/chess-runner/campaign/runner-curriculum.ts` (y `config/runner-powers.ts`; las lecciones, en `lessons/runner-lessons.data.ts`) |
| Cambiar el tamaño del tablero en escritorio o añadir el asa a una pantalla | [`implementado/TABLERO_REDIMENSIONABLE_FLOW.md`](./implementado/TABLERO_REDIMENSIONABLE_FLOW.md) |
| Añadir un evento de analítica | `core/analytics/analytics-events.util.ts` y `AnalyticsService` |

---

*Mantenimiento: si cambia una capa, un flujo o un lugar de persistencia, actualiza
la sección correspondiente. Si crece más allá de lo que se lee de una sentada,
mueve el detalle a `implementado/` y deja aquí solo el mapa.*
