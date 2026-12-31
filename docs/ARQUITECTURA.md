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
    account/     sesión (AuthService; «Cerrar sesión» con confirmación en LogoutConfirmService, lo usan el menú y Ajustes), perfil (ProfileService + ProfileRepository), foto (AvatarRepository, Storage) y países
    analytics/   AnalyticsService, eventos y manejador de errores de Crashlytics
    app/         ajustes de la app: idioma, apariencia, sonido (SoundSettingsService), tamaño del tablero, PWA, AppService; menú lateral fijo en escritorio (split-pane.util: en qué pantallas; SideMenuService: contraído a iconos) y colores del tema para Chart.js (theme-colors)
    firestore/   conexión única a Firestore y serialización
    guards/      auth.guard
  features/    Una carpeta por funcionalidad                (@features/*)
    training/      rutinas: entrenar, resumen, historial, rutinas propias y públicas,
                   bloques, sesión, cronómetro, pool infinito, planes y sus repositorios
    streak/        modo Racha
    woodpecker/    Método del Pájaro Carpintero: set fijo que se repite en vueltas
    custom-puzzles/ ejercicios propios: lee un PGN y lo convierte en puzzles (lo usa woodpecker)
    chess-runner/  Chess Runner: carrera del perrito sobre las piezas del ejercicio, antes de resolverlo
    topo/          Topo: ajedrez a ciegas; la IA dicta la posición, responde preguntas y juega el rival (texto o voz)
    records/       récords de Racha y Reto 333 y su sincronización con el perfil
    reminders/     recordatorios de entrenamiento
    games/         reproductor de partidas
    game-reflection/ lo mejor y lo que mejorar de una partida propia, con tags (Firestore)
    game-analytics/ análisis de partidas (chess.com / lichess)
    app-review/    pedir la calificación de la app
    home/ settings/ donation/ privacy/ coordinates/ knight-tour/ chess960/
  shared/      Lo que usan varias funcionalidades            (@shared/*)
    components/  navbar, login, onboarding, donación, selector de apariencia, opciones del tablero (board-options: botón + modal
                 con piezas, tablero y Sonido), asa para redimensionar el tablero, count-up,
                 «Cómo se juega» de cada modo (how-to-play: tarjeta, botón y HowToPlayService)…
    celebration/ celebrar un logro en cualquier modo: CelebrationService (confeti dorado + jingle sintetizado) y el icono con destellos (STYLE_GUIDE, «Estilo con alma de juego»)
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
  `training` → `records`, `reminders`, `app-review` · `home` → `training`, `records`, `woodpecker`, `chess-runner` (el banner lee el set de piezas del Runner) ·
  el menú lateral (`AppComponent`) → `home` (`Reto333LauncherService`: el Reto 333 no tiene pantalla propia y arranca igual desde el inicio y desde el menú) ·
  `streak` → `records`, `reminders` · `woodpecker` → `streak` (la lista de temas que no son tácticos), `reminders`, `custom-puzzles` ·
  `chess-runner` → `streak` (ídem), `reminders` · `topo` → ninguna (solo `core/account` y `libs/`) ·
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
     analítica con el UID. Si el perfil no tiene apodo (`name`) ni `profileSetupSeen`,
     `AppComponent.maybeAskForProfile()` abre una vez la ventanita del perfil
     (`shared/components/profile-modal`), cuando no quede otra ventanita abierta.
   - **Sin usuario:** `ProfileService.clearProfile()`.
   - En ambos casos termina con `AuthService.markAsInitialized()`.
   - **La carga del usuario no puede colgar el arranque:** `AppComponent.waitForUserSession()` espera como
     mucho `SESSION_LOAD_WAIT_MS` (6 s) y, si falla (sin red, Firestore caído), lo apunta y lo reintenta
     al volver `online`. Un rechazo dentro del `switchMap` mataría el flujo de sesión entero y la app se
     quedaría en «Cargando…» para siempre; por eso `loadUserSession()` captura sus errores. Mientras no
     hay perfil la interfaz se comporta como la de un invitado (no se escribe nada en el perfil).

El **perfil** (`ProfileService`, estado en `libs/state`) es el dato central: elo
global, elos por tema/plan, idioma, cuentas. Casi todos los flujos lo leen.

**Foto, apodo y país.** Se editan en `ProfileModalComponent` (sola tras el primer inicio de sesión, o desde
la tarjeta «Perfil» de Ajustes) y se muestran en el menú lateral y el navbar:

- **Apodo** = `Profile.name` (el mismo campo que usaba la app vieja). Es único: `ProfileRepository.claimNickname`
  reserva `nickNames/{apodo en minúsculas}`, suelta el anterior y escribe `Users/{uid}.name` en una sola
  transacción. Las reservas viejas (id aleatorio) se siguen respetando al revisar si está libre.
- **Foto** = `Profile.photoURL`. Por defecto la de Google (se copia al crear el perfil o al primer inicio de
  sesión sin foto). La que sube el usuario se recorta en el dispositivo a 256 px JPEG (`avatar-image.util.ts`)
  y va a Storage en `avatars/{uid}/{marca de tiempo}.jpg` con caché de un año; la anterior se borra.
- **País** = `Profile.country`, código ISO de dos letras. La bandera es un emoji y el nombre sale de
  `Intl.DisplayNames` (`countries.util.ts`): cero peticiones.
- Las reglas que lo permiten (`nickNames` en Firestore, `avatars/{uid}` en Storage) están en `firestore.rules` y
  `storage.rules`, en la raíz del repo; se despliegan con `npm run firebase:deploy:rules`.

---

## 4. Mapa de pantallas → de qué dependen

Rutas en `app.routes.ts` (todas con `loadComponent`, cargan bajo demanda). La página de cada
ruta está en `features/<funcionalidad>/pages/`.

| Ruta | Funcionalidad | Servicios principales |
|---|---|---|
| `home` | `home` (menú de rutinas en `containers/training-menu`; banner del Chess Runner en `components/chess-runner-banner`: toda la manada, en fila y repartida a lo ancho (achicada si no cabe), corre sobre el suelo de tablero del juego —con el piso de la tienda, `RunnerRecordService.shopFloor()`— por las zonas saltando piezas (las mueve el componente cuadro a cuadro, en pausa mientras no se ve) del set elegido en la tienda del Runner —`RunnerRecordService.shopPieces()`— o, si nunca compró uno, del de Ajustes; enlaza a `/chess-runner`; «Retos»: los mismos modos que el grupo «Retos» del menú lateral; el Reto 333 arranca con `services/reto333-launcher.service`; la primera vez abre el onboarding y su «Jugar» final arranca el entrenamiento continuo) | `BlockService`, `PlanService`, `InfinityPuzzlePoolService`, `StreakStorageService`, `Reto333StorageService`, `RunnerRecordService`, `RunnerPiecesService` |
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
| `topo` | `topo` · Ajedrez a ciegas (página en `pages/topo/`) | `TopoPuzzleService`, `TopoStorageService`, `TopoSpeechService`, `TopoLlmService` |
| `chess-runner` | `chess-runner` · Carrera previa al ejercicio y el ejercicio | `RunnerPuzzleService`, `RunnerSpritesService`, `RunnerPiecesService`, `RunnerRecordService`, `TrainingReminderService` |
| `chess-runner/laboratorio` | `chess-runner` · Laboratorio de la manada: pantalla de prueba de los sprites de la manada y del mapa (solo se llega por el **matraz de la barra del Chess Runner, que existe únicamente en desarrollo** —`isDevMode()`—; en la versión publicada no hay enlace) | `PackAssetsService` |
| `coordinates`, `knight-tour`, `chess960` | una funcionalidad cada una · Minijuegos (los finales de Coordenadas y del Caballo celebran con `shared/celebration`) | `StorageService` de Coordenadas, `KnightTourStorageService`, `CelebrationService` / `libs/board` |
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
   - suena el efecto y se ve el aviso del resultado sobre el tablero (`flashFeedback` →
     `app-move-feedback`, el mismo que usa el entrenamiento continuo del inicio: borde y píldora
     durante ~1 s, sin frenar el ejercicio siguiente); según el bloque: muestra solución, la reproduce o sigue.
     «Muestra solución» (`showPuzzleSolution`) no abre nada solo: `holdOnFailure` deja el tablero con el fallo, para el
     reloj del bloque y pone bajo el tablero el aviso con «Siguiente», «Reintentar» (el modal `BoardPuzzleSolutionComponent`
     con `startWith: 'practice'` y `failedResult`, que titula «Inténtalo otra vez») y «Ver solución» (`startWith: 'solution'`,
     el modal se abre reproduciéndola). Al cerrar el modal o pulsar «Siguiente», `resumeAfterSolution` sigue la sesión.
     En el `reto333` un fallo termina el reto en un solo paso: `showReto333Alert()` guarda el intento
     (`Reto333StorageService.saveAttempt`) y abre el resultado, que lleva «Ver solución» como botón.
7. `session.nextStepAfterPuzzle()` decide: otro ejercicio / siguiente bloque /
   fin del plan. La pantalla ejecuta esa decisión (`follow(step)`).

**Terminar** (`endPlan()`)
8. El `reto333` no llega al resumen genérico: completar los 333 va a `showReto333Alert()` (guarda el intento,
   «¡Reto completado!» y celebración). Para el resto de planes, marca el plan como terminado, lo actualiza en el store, lo guarda en el
   dispositivo (`PlanStorageService`), llama a
   `TrainingReminderService.onSessionCompleted()` (reprograma el recordatorio),
   suma "veces jugado" si es custom, limpia recursos y navega a `plan-played`.
   El resumen calcula su marcador (aciertos y %; sin tiempo, que ya lo fija la rutina) con `summarizePlan` (`utils/plan-summary.util.ts`)
   a partir del plan guardado, así que el invitado también lo ve; solo el ELO y las estadísticas por tema piden cuenta.

**Salir a medias** (`onExitTraining()`): en continuo se sale directo; en una sesión por bloques se confirma
diciendo que no se guarda, y el reloj del bloque queda en pausa mientras el diálogo está abierto.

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

### 5.2a Topo (ajedrez a ciegas)

Tablero vacío; la IA dicta la posición y contesta. **Los hechos los dice el código**: `BlindPosition`
(`utils/blind-position.util.ts`, sobre `chess.js`, con la identidad de cada pieza) es la única fuente de verdad.

```
texto o voz ─► parseIntent (reglas es/en) ──unknown──► TopoLlmService.toQuery (opcional, JSON cerrado)
                    │
                    ▼
            BlindRound.answer ─► BlindFact (hecho) ─► phraseFor (plantilla es/en)
                                                         │
                                       TopoLlmService.rewrite (opcional) ─► verifyPhrase ─ falla ─► plantilla
                                                         ▼
                                              pantalla + speechSynthesis (voz encendida por defecto)
                                                         │ onboundary (palabra a palabra)
                                                         ▼
                                              casilla nombrada resaltada en el tablero vacío
```

`TopoPuzzleService` pide un puzzle a la vez a `PuzzlesProvider` (archivo exacto del ELO de Topo) y lo filtra por
**número de piezas**: el tope sale del ELO de Topo y de los ejercicios resueltos (`topo-difficulty.util.ts`). La primera
jugada del puzzle es «la que se acaba de jugar»; se acepta la de la solución o cualquier mate. El ELO va al perfil
(`elos.topoTotal`, vía `calculateEloPuzzlePlan(…, 'topo', …, 800)`) si hay sesión y siempre al dispositivo. Sin fin: uno
tras otro. La voz entra por `@capacitor-community/speech-recognition` (nativo) o la API web: un toque en el micrófono empieza a
escuchar y otro (o una pausa al hablar) envía. En iOS la voz se desbloquea al levantar el dedo o con un clic, y el audio
pide la sesión «playback» (`core/app/audio-session.util.ts`) para que el interruptor de silencio no la calle.
El modelo local (`@huggingface/transformers`, importación dinámica) solo se descarga si el usuario lo activa.
Detalle: [`implementado/TOPO_FLOW.md`](./implementado/TOPO_FLOW.md).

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
flota), falanges, galletas con figuras variadas (`runner-cookies.util.ts`), saltos perfectos, la estrella (dibujada como una **botella de leche**, `MILK_BOTTLE_ART`; no sale en las batallas con un jefe ni con el Rey: `createRun(…, star)`, `state.noStar`, que el lienzo apaga con `levelBoss`; además **acelera la carrera**: el suelo corre `STAR_SPEEDUP` más mientras dura y vuelve a su
velocidad en su último segundo, `starBoost`), escudo y choques; las
piezas salen del FEN en **oleadas** con respiros de galletas y un ritmo que se aprieta con el nivel (`runner-sequence.util.ts`, ~25–32 s). Las piezas son **las del set comprado y elegido en la tienda del Runner** (no las de Ajustes; ver pestaña **Estilo** más abajo): `RunnerPiecesService` parte el
sprite SVG de `cm-chessboard` en doce imágenes.

`game/runner-game.ts` (`RunnerGame`, sin Angular) junta campaña y partida; la página solo decide qué se ve y cuándo.
Una **partida** (`game/runner-session.ts`: 3 corazones y 3 ejercicios fallidos como máximo, resueltos y galletas) es aparte de
la campaña, que sigue donde iba. **No hay metros ni récord de distancia** (se quitaron: lo que cuenta es lo entrenado). Los **poderes** que se ganan al dominar cada patrón (`config/runner-powers.ts`) cambian las reglas de la
carrera y el aspecto del perrito (`rendering/dog-gear.ts`); las **misiones** de la carrera (`game/runner-missions.ts`) y la **racha**
(combo) ya no se enseñan; las galletas de la partida **se acumulan** (`RunnerSession.addCookies`; ya no hay un «x/60» que cura un
corazón y vuelve a cero: los corazones se recuperan resolviendo) y un choque hace caer algunas; las carreras **no se saltan** (ya no hay botón
«Saltar carrera») y ya no sale el aviso de «dos toques, doble salto»; con la estrella, arrollar una pieza da su valor de ajedrez ×3 en galletas (`smashCookies`: peón 3, caballo y alfil 9, torre 15, rey 12, dama 27; sale encima) y el «¡Salto perfecto! +3» dice lo que da pasar una pieza en lo más alto del salto; lo que tiran las piezas se dibuja (y choca)
al doble de su tamaño (`SHOT_SCALE`), con halo y sombra en el suelo; las galletas se guardan y compran **pelajes** (`rendering/dog-skins.ts`). La **historia se cuenta sin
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
Lo único que guarda es **la campaña (ELO, galletas, pelajes, días seguidos, la manada…)** (`RunnerRecordService`): siempre en el
dispositivo (`localStorage` `chessColate_runner_campaign`, la copia con la que se juega) y, **con sesión, también en Firestore**
(`RunnerCloudRepository`, `Users/{uid}/runner/campaign`: `{ campaign }` como texto JSON, `puzzles`, `version`, `updatedAt`). Cada guardado
se sube unos 2 s después (y al ocultar la app). Al abrir el juego (`ionViewWillEnter` espera a `RunnerRecordService.ready()`, 2,5 s como
mucho) o al iniciar sesión con el juego abierto (`remoteChange`, que vuelve a leer la partida si no se está jugando) se **sincroniza una vez
por usuario**: gana la más avanzada (más `puzzles`) entre la del dispositivo y la de la nube, así que **la que solo estaba en el dispositivo
se sube** sin perderse y en un dispositivo nuevo se recupera la de la nube. El dispositivo recuerda de quién es su copia
(`chessColate_runner_campaign_owner`): la de otro usuario no se mezcla (se usa la de la nube del nuevo, o se empieza de cero). Borrar el
documento en la consola reinicia al jugador (en su próximo dispositivo; en el suyo gana la copia local si va más avanzada). El antiguo récord
de distancia (`chessColate_runner_best_m`) se borra al crear el servicio. Los sprites del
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

**El sonido** (`audio/`, todo sintetizado con WebAudio, **sin archivos de audio**; las melodías son originales):
- `audio/runner-songs.ts`: las canciones escritas como texto (melodía nota a nota, acordes por compás, patrones de bajo, arpegio y
  batería, secciones con su batería o capas calladas y un redoble al final de cada una): una por zona (bosque saltarín, praderas en
  6/8, selva con marimba, galope del cañón, sabana con columpio, pantano a hurtadillas, guarida a todo galope), la de los jefes y el
  Rey, la del **mapa** (`MAP_SONG`) y los fondos de las cinemáticas (`SCENE_BEDS`: panadería, tensión, suspense, persecución,
  amanecer, curiosa). `audio/runner-sfx.ts`: los efectos (`SFX`, capas de tono o ruido) y los jingles (`JINGLES`).
- `audio/runner-synth.ts`: `compileSong` (puro) pasa una canción a pasos; `SongPlayer` la toca en bucle con un planificador con
  margen, una mezcla por capas (**intensidad** 0–2) y un factor de **tempo**; `RunnerAudio` es el único contexto, con el canal de la
  música, el del fondo de escena y el de efectos, colgados de dos grupos con el volumen del jugador (`setVolumes`: música y fondo, y
  efectos con los de las escenas; la curva es cuadrática para que la mitad del control suene a la mitad) y un atenuado de la música
  para la pausa (`duckMusic`).
- `RunnerMusicService` (raíz) decide qué suena. **Por pantalla** (`ChessRunnerPage.syncMusic`, `SCREEN_MUSIC`): la del mapa en la
  inicial, el viaje y la tienda; **nada** en el ejercicio, la lección, el resultado, las tarjetas (cada una toca su jingle,
  `CARD_JINGLE`) y las cinemáticas. **La carrera** arranca su canción cuando el lienzo empieza a correr (`RunnerCanvasComponent
  (started)` → `raceStart`), siempre desde el principio, y la sigue: entra suave y gana capas con el avance (`raceProgress`), acelera
  con la estrella (`STAR_SPEEDUP`, el mismo factor con el que corre el suelo) y en el tramo final, se encoge en un choque, se corta al caer y remata con el jingle de llegada (`raceEvent`, que
  también toca los efectos de saltos, galletas, setas, escudo…). **Las cinemáticas** traen su banda sonora en la propia escena
  (`StoryScene.sound`: fondo y efectos por segundo, con los mismos tiempos que el dibujo; las jaulas del prólogo salen de `dropTime`)
  y `RunnerStoryComponent` la arranca con el mismo reloj que la animación (`playScene`) y la corta al cambiar de escena o
  destruirse. Se congela con la app en segundo plano y espera al primer toque si el navegador aún no deja sonar. El altavoz de la
  barra de la partida y el de la pantalla inicial abren el **panel de volumen** (`RunnerVolumeComponent`): encender o apagar todo ese
  sonido y, aparte, el volumen de la música y el de los efectos en barras de 10 escalones (`RunnerMusicService.setVolume`; al mover
  el de efectos suena una galleta). Los sonidos del tablero del ejercicio no dependen de él.
- **Pausa de la carrera** (`ChessRunnerPage.pauseRace`/`resumeRace`): el botón de pausa de la barra, P o Esc, y sola si la app se va
  a segundo plano en mitad de la carrera. `RunnerCanvasComponent [paused]` para el bucle en el fotograma en que está (al seguir,
  reinicia su reloj para no dar un salto) e ignora los toques; la música baja (`setPaused`) y sigue sonando, y encima sale el menú
  de pausa (seguir, volumen y salir). No se puede pausar cayendo ni ante la puerta (`canPause`); cambiar de pantalla la cierra.

**Niveles** (`levels/`, lógica pura; diseño en [`personajes/NIVELES.md`](./personajes/NIVELES.md)): un punto del mapa `zona:orden` es un nivel de varias **puertas**.
`runner-level.model.ts` define un nivel como datos (`RunnerLevelDef`: tema, dificultad, y por puerta un ELO relativo, un **tramo** de `RunnerSpan` y el tipo de
antesala); `runner-levels.ts` son los **55 puntos del mapa** (`LEVELS`): el `1:1` escrito a mano (puerta 1 llana, puerta 2 con el primer vacío y la estrella, puerta 3 con dos vacíos y desfile) y el resto salido de la tabla `runner-level-points.ts` (`ZONE_PLANS`: tipo de cada punto y temas de cada zona; cada uno de los 30 temas con lección se estrena una vez, solo, en su `pattern`, de lo más visual a lo más fino y por familias, y luego vuelve mezclado: la jaula, el campamento, el jefe —todos los de su zona, el último en la ronda más dura—, los portales —los tres últimos de su zona— y el Rey (`KING_THEMES`), por puerta, `LevelDoor.theme`; la progresión, en [`personajes/NIVELES.md`](./personajes/NIVELES.md#los-temas-tácticos-a-lo-largo-del-mapa); los `rescue` aún no tienen puertas y no se juegan, `isPlayable`). `runner-level-gen.ts` (`generateTrack`) genera el tramo de cada puerta que trae `track: null`: encadena piezas de un catálogo (`CHUNKS`, cada una justa por sí misma) con pesos por zona (`ZONE_WEIGHTS`), estrena lo de la zona en su primer punto, no repite la pieza anterior ni una secuencia de tres, y la semilla es `zona:orden`, ronda, puerta y ejercicio; tras fallar, un tramo corto y tranquilo. Los jefes, el Rey y el campamento llevan `passMark` (examen: una oportunidad por puerta y se cuenta al final, `levelEnd`; el jefe y el Rey se pasan con 4 de 5, el campamento con 0, y sus temas salen de lo jugado al entrar, `withCampThemes`: hasta dos que cuestan y luego, alternados, los de la zona y los más olvidados). El jefe de cada zona (`zoneBoss`, arte en `assets/images/bosses/`) se enseña en el anuncio de cada carrera de su examen (`levelBossPortrait`) y, al vencerlo por primera vez, con su escudo en la tarjeta de la bandera (`RunnerCard.boss`); en la carrera no aparece como rival. Además, 
`runner-level.util.ts` arma la carrera de cada puerta (`buildLevelRun` = tramo + antesala con **todas** las piezas del FEN, una vez cada una y con su color, `buildAntechamber` en `runner-sequence.util.ts`: primero un ejemplar de cada tipo y luego el resto mezclado, con un respiro cada seis), pide el ELO
(`doorElo`, con la llave de repuesto 100 más fácil tras un fallo; el desvío de cada puerta ya lleva el del mapa, que sube de −150 en `1:1` a −50 en el Rey, `MAP_ELO_START`/`MAP_ELO_END` en `runner-levels.ts`: al principio se acierta más), avanza el nivel (`applyDoorResult` → `doorOpened`/`doorStays`/`levelDone` con medalla) y comprueba las
reglas de diseño de una definición (`levelProblems`). El motor entiende dos entradas nuevas en la cola (`RunnerPiece.span`): una **cinta de galletas** (con la estrella si se pide)
y un **vacío** en el suelo (`state.holes`): si el perrito está en el suelo con el centro dentro cae (`fallsInto`: un choque; el escudo lo aguanta y entonces el
suelo se recompone con tablas, dibujado en `drawHoles`; con la estrella pasa volando). También una **plataforma** (`state.platforms`, `dog.floor`: se aterriza encima al caer, se atraviesa por debajo y al acabarse queda un salto en el aire) y una **pieza que tira** (`state.throwers`, `state.shots`: una pieza de ajedrez del set, negra, que no choca; llega, se echa hacia atrás medio segundo, tira algo propio de su tipo —`SHOTS`: piedrita, bala de cañón, herradura, rayo diagonal, joya o corona, cada uno con su vuelo— que acaba rodando, y se va; que le dé es un choque, `events.struck`). Caer a un vacío es morir (`events.fell`; lo mismo si lo tumba lo que tira el jefe, `events.knocked`): `RunnerCanvasComponent` deja de avanzar el motor (`dead`: el mundo se queda quieto y solo corre el reloj) y `RunnerRenderer.die`/`drawDeath` animan la muerte; en el vacío el impulso lo lleva al centro del hueco, se queda un instante en el aire con cara de susto y cae por él recortado al hueco, apagándose en la oscuridad; tumbado por el jefe, se queda aturdido con estrellas y sale despedido hacia arriba para caer atravesando el suelo. La página espera a que acabe (`FALL_PAUSE_MS`, por causa), cobra 5 galletas (`ChessRunnerPage.onFell`, `RunnerGame.spend`; en el campamento, ninguna), enseña la tarjeta `fell` y repite la carrera de esa puerta desde el principio **con otro ejercicio** (se pide mientras cae, `prefetchLevel`, y luego `loadNext`; en las zonas 2 a 7 eso trae también otro tramo); no quita corazones. Dos entradas más, al estilo Mario y sin control nuevo: la **seta saltarina** (`{ kind: 'spring' }`, `state.springs`, `SPRING` en `runner.config.ts`: quien pasa corriendo por encima o cae sobre ella sale lanzado solo, `events.sprung`; saltarla la evita) y el **tramo armado** (`{ kind: 'set', width, holes, platforms, springs, cookies }`: vacíos, plataformas, setas y galletas sueltas colocados a mano a su distancia del borde del tramo; así caben un barranco largo con tocones encima, dos caminos o una seta que sube a un tronco alto). Para que cada nivel estrene algo hay, además, sin control nuevo: **ramas que se mecen** (`SetPlatform.move`, suben y bajan y llevan consigo al personaje, `dog.on`), **rocas que se desmoronan** (`crumble`: al pisarlas tiemblan `CRUMBLE.delay` y caen; queda un salto en el aire), **troncos que se hunden** (`sink`), la **seta del tocón** (una seta a la altura de una plataforma, `SetSpring`, que lanza hasta `SPRING_PEAK`, `springVelocity`), **burbujas** (`bubble`: se rebota al caerles encima y revientan), la **bajada** (`{ kind: 'slope', width }`, `state.slopes`: con el personaje encima el suelo corre `SLOPE_SPEEDUP` más; flechas en el suelo), la **cueva oscura y la niebla** (`{ kind: 'shade', shade }`, `state.shade`: cambian al llegar su marca al personaje; `RunnerRenderer.drawShade` deja ver solo la luz del personaje o borra lo lejano, y las galletas y lo que se tira brillan por encima) y la **ráfaga** (una pieza que se queda y tira `limit` veces, `RunnerSpan` `thrower` con `stay`). `levelProblems` exige que un vacío más ancho que un salto (medido a la velocidad de esa puerta) lleve una plataforma encima, una seta o burbuja, o que sea un barranco de doble salto (`SetHole.double`) que el doble alcance, y como mucho una estrella por puerta. Los tramos del **Bosque** (`1:2` a `1:8`) están escritos a mano en `levels/runner-levels-zone1.ts` (`ZONE1_TRACKS`, sustituyen a los generados; tras fallar una puerta, la llave de repuesto llega por un tramo generado corto y tranquilo) y se miden con el banco de pruebas `tools/runner-playtest/` (sin pantalla, con el motor real; ver [`personajes/NIVELES.md`](./personajes/NIVELES.md#zona-1-el-bosque-escrita-a-mano)). Los de las **zonas 2 a 7** **se generan en cada intento** (`levels/runner-level-world.ts`, `generateWorldTrack`, semilla `world|zona:orden|puerta|ronda|ejercicio`: otro ejercicio, otra mezcla) con la **tabla de desbloqueos** (`levels/runner-unlocks.ts`, `UNLOCKS`): cada nivel estrena sobre todo un **poder de las piezas del ejercicio** (`PieceMove`) o, menos, un obstáculo **propio de su zona**, y desde ahí entra en el repertorio (`unlockedAt`) y puede volver al azar en cualquier nivel posterior. Lo que estrena el nivel sale siempre (en la primera puerta, de primero y fácil); lo demás se elige con más peso para lo de la zona (`homeZone`; en los portales de la 7, lo de la zona que repasan), y la dificultad sube con el avance del mapa (`progress`) y la puerta: cuántas cosas se mezclan y en qué escalón (`tier` 0–2) sale cada una (`CHUNKS`). Las piezas del tramo están en `levels/runner-track-parts.ts` (vacíos en ritmo, setas en cadena, doble salto, ramas, burbujas, lo que rueda y lo que cae; todo en función de la velocidad del suelo `v`, así que las distancias se piensan en tiempo). El campamento solo lleva cosas que no hacen daño. La primera puerta anuncia la novedad en la cabecera de la carrera («Nuevo: …», `bannerHint` `discovery`, `CHESS_RUNNER.discoveries`). Lo nuevo del mundo, sin control nuevo: lo que **vuela o cuelga** (estilos `birdLow` se salta, `birdMid` y `branch` se pasan por debajo, `flock` pide el doble salto), la **estampida** (`stampede`), la **hierba alta** (`shade: 'grass'`: lo que viene se ve tarde) y lo **propio de cada zona**: las madrigueras de la Pradera (vacíos con tierra removida, `drawBurrowRims`), las vallas y la reja del Cañón (`fence` se salta, `fenceHigh` pide el doble salto; `gate` cuelga, cae al acercarse y se queda), el termitero de la Sabana (`mound`, doble salto: todo lo de `TALL_HEIGHT`) y los nenúfares del Pantano (las burbujas de esa zona, `drawLilyPad`). (El charco que no dejaba saltar, el barro y el viento se quitaron.) **Los poderes de las piezas** (`assignMoves` en la antesala, del 35 al 70 % de las piezas según el mapa; ninguna pieza se quita y no en la batalla con un jefe) cambian lo que hay que hacer y **avisan en cuanto asoman** (en el móvil una pieza se ve menos de un segundo; `moveWarning` y `RunnerRenderer.drawWarningSign`): el peón se echa hacia delante («»» celeste) y avanza dos casillas, llegando `PIECE_MOVES.march.ahead` s antes (`march`: saltar antes); la torre tiembla («↑») y crece sobre ladrillos hasta `TALL_HEIGHT` (`tower`: doble salto; `placeObstacle` le sube la caja de choque); el caballo se agacha («!») y salta alto (`hop`: se pasa por debajo); el alfil cae del cielo en diagonal con su marca roja en el suelo (`leap`: se salta al aterrizar); la dama hace lo de la torre o lo del alfil; y el rey se tambalea («?») y se aparta un paso (`step`, llega `PIECE_MOVES.step.delay` s más tarde). El hueco de más que piden el peón y la torre lo pone el motor al sacar la pieza de antes (`leadInFor`); tras la torre queda el de aterrizar de una falange; los poderes de ayuda (fantasma, huella) cuentan la llegada real (`arrivalShift`). El caballo y la dama sin poder ya no dan el salto en L de adorno. **Las piezas que tiran** también son poderes, pero van en el tramo: el caballo herradurero (`kick`: alterna la herradura que rueda, que se salta, con la dorada que salta en L, que no) y la torre cañonera (`cannon`: bala baja que se salta y alta que no), una ráfaga con `RunnerSpan` `thrower` `styles`. **Cada zona viste lo suyo** (`rendering/world-hazards.ts`, `RunnerRenderer.zone`): lo que vuela, golondrina, guacamayo, murciélago, buitre, libélula o cuervo de sombra; lo que rueda en la Pradera, una bala de heno. En el mundo hay además **cosas que ruedan** (`{ kind: 'roll', style }`: troncos, rocas, barriles) y **cosas que caen** (`set.drops`: cocos, estalactitas), con los mismos estilos de los jefes. El campamento va siempre en modo tranquilo (`calm`). Se dibujan con las piezas de nivel de la zona (`assets/images/runner-levels/levels.json`, `RunnerSpritesService.loadLevelKit`, `RunnerCanvasComponent [levelZone]`, `RunnerRenderer.kit`; sin ellas, formas sencillas). Los tramos no cuentan como piezas (`total`). `ChessRunnerPage` juega un nivel cuando recibe `?nivel=<id>` (o desde

**Versiones, vueltas, ecos y velocidad** (2026-12-10): **cada personaje tiene su versión de cada nivel**: `ChessRunnerPage` pasa a `buildLevelRun` quién corre (`member`) y su **vuelta** (`RunnerGame.lapAt` → `lapAt` en `campaign/runner-pack.util.ts`: cuántos otros de la manada tienen medalla en ese punto, hasta 2). La semilla del tramo y de los poderes lleva su nombre, lo que le gusta (`MEMBER_TASTE` en `levels/runner-level-world.ts`) pesa el triple y cada vuelta sube un escalón, añade una cosa al tramo, más poderes en la antesala y un poco de velocidad (`LAP_LEVEL_STEP`, `doorDifficulty(def, run, lap)`); en el Bosque, escrito a mano, añade un trozo al final (`forestRemix`) y en los jefes la batalla empieza una ronda por delante (`bossBattle(…, run.door + lap)`). La primera puerta lo anuncia (`bannerHint` `lap`). **La zona 7** abre cada puerta con el **eco de un jefe** (`echo`, `RunnerSpan` `thrower` con `echo`): una dama de sombra tira sus andanadas; el motor quita `boss` a lo que tira (choque normal) y el renderer la dibuja como pieza, sin cacharro ni arena. Ataques nuevos de los jefes en `SHOT_STYLES`: el **géiser** (`pulse`: su altura sale de `pulseHeight`, contada en tiempo de llegada; la caja de choque y el dibujo la usan) y el **resorte** de Boing (`spring`: pisarlo lanza con `SPRING.velocity`, `events.sprung`). La velocidad sube ~10 % por zona (`ZONE_LEVEL_STEP` = 2 en `levels/runner-levels.ts`).
el atajo de desarrollo de la barra): `levelDef`/`levelRun` hacen que `step` devuelva las puertas como un bloque, que el ejercicio se pida a `doorElo` y que el resultado vaya a
`RunnerGame.recordLevelResult` (estadísticas del tema y ELO del perrito, **sin** avanzar el capítulo); la bandera guarda la medalla (`campaign.medals`, por `zona:orden`) y da 10 galletas; si es un repaso (el personaje activo ya pasó de ese punto), 3 por puerta abierta y las 10 solo si la medalla sube (`ChessRunnerPage.flagCookies`). Los repasos no acaban la partida (`ChessRunnerPage.underPressure`): los choques no quitan corazones y los fallos no cuentan, aunque el ELO sí se mueve; el campamento sí cuenta, como cualquier nivel. Tocar en el mapa un nivel ya pasado pide **confirmación** antes de entrar (`confirmReplay`). **Temporal, para probar:** con `UNLOCK_ALL_LEVELS` (`config/runner.config.ts`) en `true` se puede tocar y jugar cualquier punto jugable aunque esté cerrado y sin esa confirmación; hay que volver a ponerlo en `false` antes de publicar.
**La pantalla de la carrera:** arriba, una barra de una línea (salir, «zona · nivel», los resueltos y el ELO; sin los atajos de desarrollo,
que están en la pantalla inicial) y la cabecera de la carrera: el tema con sus puntos y los corazones, la franja del jefe en su batalla y la
barra de avance con las galletas en juego al lado. El lienzo lleva **más cielo** (`SKY_EXTRA` en `runner.config.ts`: el suelo, `GROUND_Y`, y
las capas del fondo de cada zona bajan eso y el cielo se estira por arriba), pensado para cosas curiosas que pasen sin robarle protagonismo
a la carrera. **Sin scroll:** el lienzo se dibuja a escala entera según el ancho, pero si a lo alto no cabe se enseña más pequeño
(`fitScale` en `utils/runner-input.util.ts`; el ancho lógico, y por tanto la carrera, no cambia): la carrera mide lo que le queda en la
zona de juego dejando 40 px de tierra (`RunnerCanvasComponent [fitIn]`/`[fitBelow]`, y el subsuelo copia su `displayScale`); en pantalla
ancha (≥ 1024 px, `ChessRunnerPage.fitWeb`) las escenas de la historia hacen lo mismo con la ventana
(`RunnerStoryComponent [fitBelow]`, que vuelve a medir si cambia la ventana o lo de debajo).
**El subsuelo** (`components/runner-underground`): debajo del lienzo de la carrera, una franja que ocupa lo que sobra de pantalla hasta 130 px (al menos 40; siempre menor que la carrera), la
tierra en capas con el color de la zona, piedritas y raíces, que se desplaza con el suelo (`RunnerCanvasComponent.distance`) en su propio
lienzo; de vez en cuando asoma algo **enterrado**, siempre lo mismo en el mismo sitio del camino: cosas que se reconocen de un vistazo: esqueletos
enteros (un T-rex, un dinosaurio de cuello largo, un esqueleto que descansa con las manos tras la cabeza), un hueso de perro, una calavera con
un gusano y tesoros y cosas raras (un cofre pirata, un ánfora, el yelmo y la espada de un caballero, una estatua de piedra de un rey de
ajedrez, una botella con un mensaje, un ancla): `assets/images/underground/` + `underground.json`, de
`tools/stream-assets/export_underground.py`; sale más o menos uno cada 1000 px de camino (`SEGMENT`, `FIND_CHANCE`) y el laboratorio los enseña todos (`components/pack-lab-underground`). No recoge toques (tocarlo también hace saltar).
**La batalla con un jefe** (`kind: 'boss'`, zonas 1–6): cada puerta es **una ronda**. En su carrera el jefe se planta desde el principio y
**no para de tirar** **en el compás de las piezas del ejercicio**, que salen todas como siempre (`bossBattle`, en `levels/runner-level.util.ts`): un
`thrower` con `boss`, `stay`, `scripted` y `round` (se planta en `BOSS_ENTRY` s) y, cada dos piezas (cada tres si su andanada trae tres
cosas), un turno suyo (`{ kind: 'volley' }`). Del tramo generado no quedan las cintas de galletas ni los respiros de la antesala (`rest`): la
carrera no tiene ratos sin piezas. Al salir el turno el jefe ya sabe cuándo tirar
(`volleyPlan`): lo suyo llega en el hueco donde iría lo siguiente, con un respiro antes (`VOLLEY_BREATH`), y la pieza de después llega con el
hueco medio del nivel tras lo último que tiró (un poco más si pasa por encima, `OVERHEAD_EXTRA`), así que nunca llegan dos cosas a destiempo. **Con vacíos** (`battleHole`: los del tramo que se saltan con un salto normal y, de `BOSS_MIN_HOLES` a `BOSS_MAX_HOLES`, añadidos si faltan, repartidos entre las piezas en el lugar de un turno del jefe); un vacío cuenta en el compás como una andanada, así que el jefe nunca tira mientras se cruza. Sin plataformas. Se
va cuando asoma la puerta (si asoma mientras coge impulso, ya no tira), y la carrera no entra en su final, en el que ya no se salta,
mientras quede algo de lo tirado por delante del perrito.
Cada jefe tiene **su guion de ataque** (`BOSS_ATTACKS` en `runner.config.ts`, `bossRound`): por ronda, cada cuánto tira y una lista de
andanadas que se repite; cada andanada es uno o varios tiros con su estilo (`ShotStyleId`, `SHOT_STYLES`) y su desfase. **Cada jefe tiene su verbo**
(tabla en [`personajes/NIVELES.md`](./personajes/NIVELES.md)): la ardilla, bellotas y el tronco que cae de pie, alto (un salto en su punto o el doble;
`passesOverhead` cuenta lo que mide `OVERHEAD_TALL` o más); el conejo, zanahorias que botan; el mono, el plátano bumerán que amaga
(`ShotStyle.feint`, `RunnerShot.turn`, `feintArrival` para su compás), cáscaras en hilera y el coco que rueda deprisa (`coconutRoll`); el caballo, herraduras que cambian de altura en L (`pop`
sube, `dropAt` baja); el elefante, chorros de agua bajos y largos o altos (`waterLow`, `waterHigh`); y la tortuga caparazones que se pueden **pisar**
(un saltito, `STOMP_BOUNCE`, y galletas, `STOMP_COOKIES`, `events.stomped`; los de pinchos, `shellSpiky`, no), y el Rey (en las puertas del `7:9`,
`king` en `runner-track-parts.ts`) peones de hojalata y lo más difícil de cada jefe. El compás va **en segundos de llegada**:
`volleyLaunches` cuenta todas las cosas de una ronda desde el mismo momento y saca de ahí dónde sale cada una (lo que cae del cielo, más
lejos), así que el guion se cumple igual en cualquier pantalla y a cualquier velocidad; lo que bota sale con el impulso justo para llegar en
lo alto o tocando el suelo (`hopAt`, `hopLaunch`). El Rey del `7:9` (en sus tramos) tira con su compás (`every`): aguanta el tiro mientras llegaría
a destiempo de una pieza, no salen piezas mientras coge impulso y la siguiente espera a que pase lo tirado (`BOSS_CLEARANCE`,
`BOSS_HOLD_MAX`, `shotArrival`). `moveShot` (en `runner-engine.util.ts`) mueve cada estilo —colgar y caer
cuando el perrito está a tiro (`hang`, `DROP_LEAD`), quedarse (`rest`), botar (`hop`), saltar en L (`pop`), flotar a una altura (`float`)— y
`rendering/hazards.ts` (`drawStyledShot`) los dibuja, con la sombra y el «!» de lo que va a caer; el cielo se tiñe como una
arena (`RunnerRenderer.drawArena`) y `drawBossThrower` lo dibuja con sus tiras de `bosses.json` (`RunnerSpritesService.loadBoss`, también su
proyectil y, si lleva armadura de hojalata, sus tiras con menos piezas `boss-idle-aN`/`boss-throw-aN` y las piezas sueltas `boss-armor`; la
página pasa las que le quedan, `bossFight.left`, por `RunnerCanvasComponent [bossArmor]` → `RunnerRenderer.bossArmor`)
**montado en su cacharro de hojalata** (`rendering/boss-rides.ts`, `BOSS_RIDES`, hecho con código: la bellotamóvil con catapulta, el pogo, la
platanoneta, el carruaje blindado con motor, la bañera de zinc con caldera, la patineta con cohetes y la plataforma de vapor de Antirex): una capa detrás y otra
delante del jefe, lo sube (`lift`) y lo corre `RIDE_SHIFT` para que quepa; lo que tira se recorta hasta su boca (`muzzle`; la trompa en el
elefante, con el hilo de agua hasta el chorro), así parece salir del cacharro. El elefante y la tortuga no usan su tira de lanzar
(`throwSprite`). **Lo que tira mata** (`events.knocked` → `ChessRunnerPage.onFell('boss')`, como caer a un vacío). Entre ronda y ronda, el
ejercicio de la puerta (los temas de la zona, `LevelDoor.theme`; como la carrera dura lo que tarden en pasar sus piezas, en las batallas —jefes y el Rey del `7:9`— se elige entre la cuarta parte con más piezas de lo que trae el catálogo, `RunnerPuzzleService.next` con `manyPieces`) con **el tiempo de su plan** (`bossPuzzleSeconds`: Bullet 1 min… Clásica
30 min, repartidos entre sus puertas, de 20 s a 5 min); cada uno resuelto es **un golpe** (`bossFight`: su barra de vida, tantos como pide
el examen) y una tarjeta lo enseña encajándolo (`bossHit`, su tira `hurt` ya con una pieza de armadura menos, `boss-<id>-hurt-a<n>.png`,
y la pieza que sale volando, `boss-<id>-armor.png`, con el efecto `clang`); al vencerlo, sentado y mareado (`defeated`, sin armadura) con su
escudo y lo que devuelve del panadero.
**La puerta**: con `goal: 'door'` (`RunnerCanvasComponent [door]`, siempre en un nivel) la carrera no acaba con el perrito saliendo de la pantalla: tras lo último que sale (`DOOR_GAP`) llega la puerta
(`state.door`, dibujada por `rendering/door.ts`), el suelo va frenando hasta que toca al perrito y ahí se para; la página lo deja un momento (`DOOR_HOLD_MS`). La **primera** vez que se llega a una
puerta (`seenKeys.doorIntro`), `toPuzzle()` pone antes la cinemática `doorScene` (`story/story-scenes.ts`: la empuja, un globo con tablero → flecha → llave, la cerradura brilla y se abre; el prop `door` de `rendering/stage.ts`);
después, el ejercicio sale directo. **Los ejercicios de las puertas se piden por adelantado** (`prefetchLevel`, `levelPrefetch`, clave `nivel|puerta|fallos`): el de la primera puerta al ver el mapa
de la pantalla inicial, el de la siguiente mientras se corre la actual y el de la llave de repuesto mientras se mira la solución; así «Buscando ejercicio» no llega a verse (si el catálogo tarda, sigue ahí de respaldo).
El avance a mitad de nivel no se guarda.

**ELO por tema** (`campaign/runner-theme-elo.util.ts`, puro): además del general (`campaign.rating`), cada tema lleva el suyo (`campaign.themeElos`). Como en una sesión de las rutinas, cada ejercicio mueve su tema y el general con la fórmula y el K de `EloCalculatorService`, y cada puerta se pide al ELO de su tema (`game.ratingFor(desvío, tema)`). El «ELO de ahora» (`themeRating`): la primera vez, el general; si el tema cuesta (`isWeak`), el suyo; si no, el mayor entre el suyo y el general. Por eso repasar un punto da ejercicios del nivel de hoy. Los capítulos antiguos conservan su K general (`ratingAfter`).

**La manada y sus rutas** (`campaign/runner-pack.util.ts`, puro; `campaign.pack`, `null` hasta empezar): cada personaje tiene su ruta por los 55 puntos (`ROUTE`), con su punto, sus medallas y su estado (`freed`, `road`, `castle`, `gone`). Se empieza siempre con **Luna** (`newPack`, `STARTER_ID`); los otros ocho del castillo (`CASTLE_IDS`, Choco incluido) se **liberan con galletas** (`buyMember`, precio creciente `memberPrice`/`MEMBER_PRICES`, lo cobra `RunnerGame.buyMember`) y empiezan en `1:1` como el que se juega. Solo NG espera en una jaula (`pack.rescues`, en `3:4`; `CAGE_POINTS`; en el mapa, su carita dentro de la jaula cerrada, `RouteView.cageOwners`). **Abrir la jaula es jugar un nivel**: el punto de rescate tiene 3 puertas que repasan los temas de la zona ya jugados; al llegar a él no pasa nada solo, «Abrir la jaula» lo juega y, al pasarlo, la jaula se abre (`RunnerGame.rescue`), se ve **la cinemática de la liberación** (`story/rescue-scene.ts`, ~6 s: quien corre llega, sacude la jaula, la jaula salta por los aires y quien estaba dentro sale de un brinco; se van juntos) y luego la tarjeta de «¡Libre!». Si la jaula se pasa desde otro punto (con los niveles abiertos para probar) también se abre, pero quien corre no se mueve de su sitio: el resto de puntos `rescue` quedan vacíos y se pasan de largo, y el mapa no les dibuja jaula (`RouteView.cageSpots`). Tampoco a una jaula que ya no tiene a nadie (una ya abierta): solo se dibujan las que aún tienen a alguien dentro (`cageSpots` = `cages`), porque el camino las pasa de largo y verlas engañaba. Las partidas guardadas con alguno de los ocho aún en su jaula lo pasan a comprable (`sanitizePack`). «Jugar» (`ChessRunnerPage.playRoute`) abre lo que le toca al personaje activo, que corre él mismo (`RunnerCanvasComponent [character]`, `RunnerSpritesService.loadCharacter`: las tiras de `pack.json` con los nombres del perrito, reducidas si son muy grandes; también Choco corre con su monstruo, y el perrito con pelajes y equipo queda solo de respaldo si la tira no carga). La bandera (`game.recordMedal` → `advanceRoute`) lo avanza solo si ese era su punto: si no, es un repaso. Las jaulas vacías se pasan de largo (`settle`); la que tiene alguien se abre (`rescueAt`) y quien sale empieza en `1:1`. NG (`RESCUE_ONLY_IDS`) no se compra: espera en su jaula desde el principio (`assignRescues`) y se despide al llegar ella a `6:6` (`farewellOf`): antes de la tarjeta de despedida, la escena del campamento (`farewellScene`). Luna no se va nunca: `sanitizePack` se la da a quien no la tenga (en `1:1`) y devuelve al camino a quien la tuviera despedida. Quien acaba `7:8` se para en su casilla: la puerta tiene **8 casillas** (`GATE_SEATS`) para los **9** que pueden llegar; se abre con los ocho primeros (`isGateOpen`, cualquiera de ellos), la casilla de cada uno sale del orden de `CASTLE_IDS` entre los que ya llegaron (`castleSeat`) y el noveno espera junto a la puerta ya abierta. Vencer a Antirex lleva al final y al panadero libre. Las escenas de historia y la cinemática de la puerta las protagoniza también el personaje activo (`RunnerStoryComponent [character]`). Mientras no se haya jugado ningún ejercicio: prólogo (`story/prologue.ts`, guion en [`personajes/GUION.md`](./personajes/GUION.md); ~14 s: la cámara recorre el patio de la panadería con los diez, el panadero resuelve y le saltan galletas al frasco, se nubla y baja con chorros de vapor Antirex —el caballero de hojalata de `bosses.json` (id `rey`), `StoryScene.bosses` y el prop `boss` de `rendering/stage.ts`, con sus tiras `fly`, `idle` y `shush`, y el efecto `gears`—, manda callar y el mundo se apaga (`StageFrame.gloom`), se lleva al panadero y el frasco y, al volar sobre el patio, suelta una lata-jaula de galletas sobre cada uno (`cage` con `shadow`, dibujada por `drawShadowCage`); a Choco lo pilla la suya persiguiendo a NG; NG corre junto a Luna, que se planta gruñendo, y la última queda en el aire sobre las dos) → `prologueEscape()` (~7 s: Luna salta fuera, dos peones de hojalata se llevan a NG en la lata mientras Luna les ladra, la llama aullando y sigue el rastro de galletas; no se elige con quién empezar: si la manada no existe o la activa no es Luna sin nada jugado, `RunnerGame.startPack` la reinicia con Luna) → **el viaje en el mapa de papel** (`components/runner-journey`, estado `journey`: el pergamino de `map.json` con el rastro de galletas dibujándose desde la panadería, las paradas de las zonas en silueta y el castillo-taller con el yelmo de Antirex encendido al final; un texto corto con la meta y «¡Al camino!») → primer punto (`playRoute`). Mientras no se haya jugado ningún ejercicio, cada entrada repite ese recorrido. Si todos los que corren esperan ya ante la puerta cerrada y no queda nadie en el camino, `needsNewRunner` y «Jugar» lleva a la tienda. **Las escenas del viaje** (`story/zone-scenes.ts`, guion en [`personajes/GUION.md`](./personajes/GUION.md)): la primera vez que se entra al primer punto de una zona (`seenKeys.zone`, en `beginLevel`), `zoneIntroScene` (~4.4 s: Antirex cruza el cielo con el panadero, que suelta una galleta; al fondo, el jefe de la zona **gris** con el engranaje-núcleo latiendo en el pecho —props `boss` con `grey` y `gear` de `rendering/stage.ts`—; en la 7, Antirex en persona); al vencer a un jefe por primera vez, antes de la tarjeta, `bossFreedScene` (~5 s: el engranaje le salta del pecho y se rompe, se sienta y recupera el color); la despedida de NG (`farewellScene`, ~10.5 s: la manada junto a la fogata —prop `campfire`—, NG se va y no vuelve, aúllan y aparece su estrellita); y al vencer a Antirex (`playBakerFreed`), `finaleScene` (~13 s: se le traba el tablero-cerebro, el panadero sale de su lata, amanece y le da la galleta dorada; Antirex se ríe) seguida de `bakeryEpilogueScene` (~9.5 s: la panadería de noche, la manada aúlla, el panadero y Antirex juegan y él saca la tarjeta perforada de la revancha; iconos de globo `card`, `bang` y `star` en `rendering/pixel-art.ts`). En un móvil el lienzo mide unos 180 px lógicos: las escenas con varios personajes enseñan menos cuando `w` es estrecho. **El cómic de la manada** (`comics/`, puro; historias en [`personajes/COMICS.md`](./personajes/COMICS.md)): una **introducción para todos** (`INTRO_PAGES` en `pack-comic.ts`: «El invento» y «La última partida», `ComicPage.point = null`) y **una historia propia de cada personaje** en tiras cortas (`comics/strips/*.strips.ts`, `ComicPage.heroes = [id]`) que viven en **algunos puntos normales** del mapa (nunca jefes ni campamentos). Las que aún no se dibujan son guion (`strips/planned.strips.ts`: sin viñetas, `isDraft`; su texto en `CHESS_RUNNER.comics.pages.<id>.plan`). `heroComic(hero)` arma lo que ve cada uno (la introducción y sus tiras en el orden del camino, solo las de su tramo: `heroSpan`, NG de su jaula a su despedida); `stripAt` busca la de un punto; una tira se puede leer cuando su personaje ya terminó su punto (`isPageUnlocked`/`openPages`) y lo leído se recuerda por id (`comicSeenKey`, en `campaign.seen`). Cada viñeta es una `StoryScene` corta (id `comic`, sin sonido, se queda quieta al acabar) montada con `comic-kit.ts` (`shot`, `m`, `boss`, `cookie` —prop `piece` con `tint` `cookie`/`gold`—, `emote`/`sweat`/`dizzy`/`splash` —prop `icon`—, y `closeUp`: la **cámara** del escenario, `StageFrame.camera`, que acerca el plano sin mover el suelo), con bocadillos cortos (`say`), onomatopeyas (`sfx`, `CHESS_RUNNER.comics.sfx`), cartelas (`caption`), medias viñetas (`half`) y recuerdos en sepia (`flashback`). El lector (`components/runner-comic`) enseña la página con su zona y punto y las viñetas en rejilla de dos columnas (todas con el píxel a escala 2, `RunnerStoryComponent [pixelScale]`; cada una se pone en marcha al entrar en pantalla, `@defer (on viewport)`); con `[strip]` enseña una tira sola, sin cabecera ni flechas y con «¡Seguir!»; una tira por dibujar enseña su guion. **De momento el cómic vive solo en el Laboratorio**: `COMIC_IN_GAME` (`comics/runner-comics.ts`) está en `false`. En el Laboratorio, `components/pack-lab-comic` enseña el mapa unido con todo el camino abierto (`RouteView.open`) y la carita del personaje elegido: tocar un punto la lleva ahí, «Terminar el punto» la avanza al siguiente (los rescates vacíos se pasan de largo) y, si en el que terminó vive una tira suya, la enseña encima como saldrá en el juego; abajo, su historia entera y la introducción. Con `COMIC_IN_GAME` encendido: al volver de un nivel (`leaveLevel`), si en ese punto vive una tira de quien lo jugó y aún no la vio, se enseña sola (`ChessRunnerPage.showStrip`, estado `comic`); el botón del librito de `runner-start` (`[comicEnabled]`, `comicNew`) abre el cómic de quien juega. Desde que NG se va, su estrellita sale en el cielo de las escenas que vienen. Las escenas cargan las tiras de la manada con todas sus animaciones (`RunnerSpritesService.loadCharacter(id, true)`: `sleep`, `scared`, `howl`…, `StageMember.anim`) y las del jefe (`loadBoss`). En la pantalla inicial, la barra (`runner-pack-bar`) enseña con candado a los que se compran; se liberan en la tienda (`components/runner-shop`, ver «La pantalla inicial»). `sanitizeCampaign` migra la versión 2 sin perder nada (`migratePack`: lo jugado lo lleva Luna en el punto que le enseñaba el mapa, y las jaulas que deja atrás se abren). El flujo antiguo por capítulos sigue en el código (`applyResult`, `currentStep`), pero la pantalla ya no entra en él.

**Laboratorio de la manada** (`pages/pack-lab/`, ruta `chess-runner/laboratorio`, con un atajo solo en desarrollo): solo sirve para revisar los assets
nuevos de la manada y del mapa (contrato en [`personajes/ASSETS_SPEC.md`](./personajes/ASSETS_SPEC.md)). `PackAssetsService` lee
`assets/images/pack/pack.json`, `assets/images/map/map.json`, `assets/images/runner/runner.json` y `assets/images/bosses/bosses.json` **sin caché** (los exportadores
de `tools/stream-assets/` los reescriben mientras se revisan; «Recargar» los pide con `?v=` y `cache: 'no-store'`) y
`utils/pack-manifest.util.ts` los normaliza **sin listas fijas** de personajes ni zonas: lo que falte llega vacío y la pantalla
muestra un estado vacío. De `pack.json` solo enseña a los monstruos (`family: 'monstruo'`, `monstersOf`): los perritos del estilo anterior
siguen en el manifiesto pero no salen en el laboratorio. Los jefes (`components/pack-lab-bosses`) son los seis de zona y Antirex
(el caballero de hojalata de la zona 7, id `rey`, con sus animaciones extra `fly`, `shush` y `happy`). Tras cargar, la página prueba cada PNG de los manifiestos (`labImages` + `brokenImages`, con `Image()`)
y avisa «falta X» de los que no cargan; también mide en un `canvas` el alto visible del primer cuadro de `run`
(`visibleHeight` + `opaqueHeight`; «—» si no se puede). `utils/pack-lab.util.ts` (puro) decide el cuadro de cada instante, el «Recorrido», el
salto por fases, el sprite de cada estado de un punto, a qué zona va cada parada del papel (por jefe), el rastro de galletas del
papel y dónde va la huella (`markerAt`: en el último checkpoint alcanzado o, a progreso 0, al inicio de la ruta antes de la primera
galleta; en el papel la parada de cada jefe va al final de su zona); `components/pack-sprite` pinta un cuadro de una tira con
zoom entero y `components/pack-lab-map` el mapa por zonas y el de papel (con el zoom de la página, salvo que no quepa a lo ancho:
mide su ancho con `ResizeObserver`, aplazando la medida un fotograma, y baja al mayor entero que quepa, `fitScale`; con 393 px queda a ×1). `components/pack-lab-power` es la sección **«Poderes de estrella»**: un lienzo donde el personaje coge la estrella y usa su poder (los diez de la manada; el detalle de cada uno en [`personajes/PODERES.md`](./personajes/PODERES.md#verlos-en-el-laboratorio); las piezas violetas, cajas, bloques secretos y el remolino son props del lienzo, `PowerProp`); las demos son funciones puras del tiempo en `utils/pack-lab-power.util.ts` (el juego aún no usa estos poderes) y los personajes con `style: 'minimalista'` en `pack.json` (opcional) salen en el botón **«Estilo nuevo»**. `components/pack-lab-bosses` enseña los **jefes de zona con su escudo de armas** (`bosses.json`, normalizado por `normalizeBosses`): por jefe, el escudo grande, el pequeño a 1× y 2×, el retrato, el jefe animado (selector de animación para todos) con su proyectil, y al lado el **icono actual del plan** del Home (`plan-icons/plan<minutos>.png`) para ver cómo encajaría; con el zoom de la página limita al jefe a ×2 y al escudo a ×3. No guarda nada.
`components/pack-lab-scenes` es la sección **«Cinemáticas»**: reproduce en un `runner-story` cualquier escena de la historia, en su orden (prólogo, huida, primera puerta, llegada a una zona, liberación de NG, jefe liberado, despedida de NG, el final y el epílogo con la revancha), con el personaje que se elija como protagonista y su sonido; las de una zona (llegada y jefe liberado) enseñan además un selector de zona. Al cambiar de escena en el mismo lienzo, `runner-story` carga las tiras de personajes y jefes que la nueva traiga. `runner-story` avisa al quitar el spinner (`markForCheck`) para funcionar dentro de un padre OnPush.

**La pantalla inicial** (`components/runner-start`, estado `start` de `ChessRunnerPage`; mientras no se haya jugado ningún ejercicio, `campaign.puzzles === 0`, cada entrada abre
antes con el prólogo, aunque ya se viera o se saltara, y sin personaje sigue a elegirlo): con la barra de la app arriba (`app-navbar`, con el menú, como las demás pantallas; la de la partida solo sale jugando, `menuScreen`), y sin scroll, la barra de la manada, el mapa (protagonista: ocupa todo el alto que deja libre lo demás, medido en la pantalla, desde 280 px, sin rótulo de «toca un nivel»), el siguiente tema táctico presentado por el monstruo líder (`components/runner-leader`,
tira `idle` de `pack.json`; sin ella, el perrito), **un solo botón «Jugar»** y a su lado el de la **tienda** (con las galletas y un puntito cuando ya alcanzan para liberar a alguien). Ya no
enseña temas que «conviene repasar»: el repaso irá dentro del propio juego. El ELO del juego va en la tarjeta del tema que sigue
(con los atajos de desarrollo). Ya no lleva la meta de hoy, ni poderes ni armario (`components/runner-locker` ya no se usa en ninguna pantalla).
**La economía de galletas** (`campaign/runner-economy.ts`, puro): las galletas **se acumulan sin tope** y se enseñan en corto (`formatCookies`,
`CookiesPipe`: 1.2k, 12k, 1.2M). Cada carrera es **una apuesta**: lo que se coge queda **en juego** (`ChessRunnerPage.stake`, en la cabecera de la
carrera junto a la bolsa) y pasa a la bolsa al **resolver** el ejercicio de su puerta (`bankStake`); **fallarlo** lo pierde (`loseStake`), **chocar**
hace caer una cuarta parte (`crashLoss`) y **morir** (vacío o el jefe) pierde todo lo que estaba en juego y además un 5 % de la bolsa
(`deathCost`, al menos 5); acabar la partida pierde lo que estaba en juego. La bandera da un premio por medalla (`flagReward`). Los monstruos
cuestan mucho más (`MEMBER_PRICES`: de 3000 a 20 000) porque las galletas se acumulan y se pueden ganar más repitiendo niveles. En desarrollo, la
tarjeta del tema que sigue lleva un botón para **borrar todo el progreso** (`resetProgress` → `RunnerRecordService.clearCampaign`, en el
dispositivo y, con sesión, en la nube) y probar como alguien nuevo.

**La tienda** (`components/runner-shop`, estado `shop`): los diez monstruos con su estado (en la manada, por liberar con su precio, o «en la historia»
para NG); tocar uno por liberar abre `components/runner-pack-unlock`. Se llega con el botón de la pantalla inicial o tocando a uno con candado
en la barra de la manada (abre su hoja, `shopFocus`); liberar enseña la tarjeta de «¡Libre!» y vuelve a la pantalla inicial con él como activo.
Tiene tres pestañas: **Manada** (lo anterior), **Accesorios** (`components/runner-shop-gear`): **zapatillas, bandas de sudor y muñequeras**
(catálogo y reglas puras en `campaign/runner-accessories.ts`, `RUNNER_ACCESSORIES`, de 120 a 4000 galletas). Arriba se elige a quién de la
manada se viste (empieza por el activo) y se le ve con lo puesto; cada accesorio se compra **una vez** (`RunnerGame.buyAccessory`, que además se
lo pone) y sirve para todos (`toggleAccessory` lo pone o lo quita; uno por sitio: pies, frente y muñecas). Se guarda en la campaña
(`accessories`, `outfits` por id de la manada). **Cómo se ven:** cada animación de `pack.json` trae su tira de partes (`parts`, ver
`personajes/ASSETS_SPEC.md`) y `rendering/runner-outfit.ts` recolorea esos píxeles cuadro a cuadro (`paintOutfit`, puro; `dressStrip` en un
`canvas`). `services/runner-wardrobe.service.ts` tiene lo que lleva cada uno en memoria (la página lo copia de la campaña al entrar y al
comprar o cambiar, `outfitStore.set`) y las tiras vestidas en caché; con eso `RunnerSpritesService.loadCharacter` carga al monstruo ya vestido
para la carrera y las escenas, y `runner-leader` (pantalla inicial, tienda, tarjetas, final de partida) lo enseña vestido y se actualiza solo
al cambiarle algo. El perrito de respaldo y el Laboratorio no se visten.
La tercera pestaña, **Estilo** (`components/runner-shop-looks`), vende con galletas el **set de piezas** (los diez de la app; el clásico,
`cburnett`, gratis) y el **piso** (los colores de los tableros de la app; el de siempre del Runner, gratis). Catálogo, precios y reglas puras en
`campaign/runner-looks.ts`; se compra una vez (`RunnerGame.buyLook`, que lo deja puesto) y luego se elige (`useLook`). Se guarda en la campaña
(`pieceSets`, `pieces`, `floors`, `floor`) y **solo vale en el Chess Runner**: lo de Ajustes no cuenta aquí. La página copia lo elegido a
`RunnerPiecesService.choose` al entrar y al comprar o cambiar; de ahí lo leen la carrera, las escenas y las lecciones (`load()` sin argumento da
el set elegido) y `rendering/runner-floor.ts` (`withFloor`) repinta las casillas de la tira `scene-floor` con los colores del piso. El **tablero del reto** (`lib-board-puzzle`) toma la apariencia global de `@chesspark/board`: la página la cambia con `setChessboardAppearance` al piso y las piezas del Runner (`boardStyleOf`: el piso de siempre se ve como `chessboard-js`) y, al salir (`ionViewWillLeave`/`ngOnDestroy`), la devuelve a la de Ajustes (`AppearanceService`), sin tocar lo guardado del usuario. El rey de «Tu turno» también usa el set del Runner (`kingImage`).

**El final de una partida** (`components/runner-game-over`, estado `gameover`, con la barra de la app): solo al perder (sin corazones o con tres fallos). El monstruo que corría, por qué acabó, punto, ELO, resueltos y galletas, «Jugar otra vez» y «Volver al mapa» (la pantalla inicial del Chess Runner); sin mapa, poderes ni armario. **Salir a propósito** (la ✕ o «Salir» de la pausa) no pasa por aquí: vuelve al mapa (`quitToMap` → `backToMap`) y, si hay galletas en juego, antes lo confirma con un `ion-alert` que dice cuántas se pierden (`confirmQuit`).

**El mapa** (`components/runner-world-map`, lo usa la pantalla inicial con `compact`): en la versión `compact`, **un solo mapa continuo**
(`map-world.png`, 220×3156, de `tools/stream-assets/map_world.py`: las siete zonas de abajo —el Bosque— a arriba —la Guarida— con una
**franja de transición** de 36 px entre cada dos, donde el suelo pasa de un bioma al otro con un tramado, el camino sigue recto por x≈110 y la
oscuridad se interpola; los objetos de cada zona van enteros, sin cortarse en su borde; `map.json` → `world.zoneTops` dice dónde empieza cada
zona). Se dibuja en **un único `<canvas>` del tamaño de la ventana**, que se repinta (a lo sumo ~24 veces por segundo, y nada con la app oculta) desde una **capa fija** pintada una sola vez a tamaño lógico (`buildStatic`: fondo, camino, puntos quietos, jaulas, puerta y niebla; se rehace al cambiar el avance o llegar una imagen) más lo que se mueve (el ambiente, los puntos que laten, las nubecitas de la niebla y las caritas); al cambiar de personaje, la ventana viaja suave hasta él (`glideTo`). Antes se repintaba todo cada fotograma desde lo desplazado (`draw`: el trozo visible
del mapa, el ambiente de las zonas alcanzadas, el camino de puntitos, los puntos, las jaulas, la puerta, **la niebla** sobre las zonas a las que
aún no se llega —se deshace en la franja que las separa, con nubecitas a la deriva— y las caritas): así, al desplazar rápido en el móvil no
quedan huecos sin pintar (con capas grandes de CSS, Safari los dejaba en negro). Encima va la capa que se desplaza con el dedo, transparente,
con una zona que se toca sobre cada punto (`world-node`). El camino de puntitos va **por el trazado pintado** (`zone.path`, la curva de cada
`map_zoneN.py` que exporta `export_map.py`) y cruza recto las franjas. El rótulo dice la zona del centro de la ventana y la ventana se abre
centrada en el punto actual.
**El avance:** recuerda en `sessionStorage` (`chessColate_runner_map_faces`) el punto en que vio a cada personaje; si el activo vuelve más
adelante (ganó un nivel), su carita **camina** el camino (por el mismo trazado) desde el punto de antes hasta el nuevo: cada tramo a su ritmo
(de 0,75 a 1,5 s según lo largo, con pasitos), una pausa corta en cada punto de en medio y un botecito al llegar, sin pasar de 6 s
(`moveSchedule`); la ventana la sigue (`maybeAnimate`/`runMove`; sin animación si el sistema pide menos movimiento). Los **puntos de rescate
sin jaula** (todos menos el de NG) no se dibujan ni se tocan: la partida los pasa de largo y el camino sigue recto por ellos. Sin `compact`, una zona cada vez con su
selector, como antes (sus escenas `map-zone-N` siguen exportándose; `mapkit.grade` ya no oscurece arriba ni abajo de cada zona, solo a los lados). Las **animaciones de ambiente** se exportan con el triple de cuadros (`mapkit.SMOOTH`: lo que se mueve va fluido, misma duración) y el lienzo las pinta con el reloj real, a ~30 por segundo.
Todo **ampliado con CSS al ancho de la pantalla** (no a un zoom entero, para que ocupe el panel).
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
| Perfil (elo, idioma, elos por tema, apodo, país, URL de la foto) | Firestore + store | `ProfileService` → `ProfileRepository` |
| Apodos reservados (únicos) | Firestore (`nickNames/{apodo en minúsculas}`) | `ProfileRepository.claimNickname` |
| **Foto de perfil subida** | **Firebase Storage** (`avatars/{uid}/…jpg`) | `ProfileService.setPhoto` → `AvatarRepository` |
| Elos de rutinas propias | Firestore + store | `PlansElosService` → `PlanElosRepository` |
| Rutinas propias / públicas | Firestore + store | `CustomPlans*` / `PublicPlans*` |
| **Historial de rutinas jugadas** | **`localStorage`** (`chessColate_plans_history`) | `PlanStorageService` |
| Récords de Racha y Reto 333 | Dispositivo, sincronizado con el perfil | `*StorageService` + `UserRecordsService` |
| **Set del Pájaro Carpintero** (ejercicios congelados) y **su progreso** | **`localStorage`** (`chessColate_woodpecker_set` y `chessColate_woodpecker_progress`), solo local | `WoodpeckerStorageService` |
| **Récord de distancia y campaña del Chess Runner** (ronda y capítulo, ELO general y por tema, dominio de cada patrón, la manada con la ruta y las medallas de cada uno y quién sigue en cada jaula, poderes, estrellas, galletas y pelajes, accesorios deportivos comprados y lo que lleva puesto cada monstruo, sets de piezas y pisos comprados y los elegidos, días seguidos, lo visto de la historia) | **`localStorage`** (`chessColate_runner_campaign` y `chessColate_runner_campaign_owner`) y, con sesión, **Firestore** (`Users/{uid}/runner/campaign`); se queda la más avanzada | `RunnerRecordService` → `RunnerCloudRepository` |
| **Sonido del Chess Runner encendido o apagado** (música, efectos y cinemáticas) | **`localStorage`** (`chessColate_runner_music`: `'off'` si se apagó; por defecto suena), solo local | `RunnerMusicService` |
| **Volumen del Chess Runner** (música y efectos, 0–1) | **`localStorage`** (`chessColate_runner_volume`: `{ music, sfx }`; por defecto, al máximo), solo local | `RunnerMusicService` |
| **Progreso y preferencias de Topo** (ELO local, resueltos, rachas, últimos 300 ejercicios, voz, confirmar jugadas, IA local) | **`localStorage`** (`chessColate_topo_progress`); con sesión el ELO también en el perfil (`elos.topo*`) | `TopoStorageService` |
| **Modelo local de Topo** (~0,5–0,8 GB) | Cache API del navegador (`transformers-cache`) + variante que funcionó (`chessColate_topo_llm_variant`) | `TopoLlmService` |
| Recordatorios | Dispositivo | `TrainingReminderStorageService` |
| Puzzles descargados / pool infinito | IndexedDB | `libs/puzzles-provider` (`CacheService`) |
| Partidas de chess.com/lichess | IndexedDB | `libs/game-reporter` (`createGamesArchive`) |
| Reflexión de cada partida (tags de lo mejor y a mejorar) y tags propios | Firestore (`Users/{uid}/gameReflections`, `…/gameTags`) | `GameReflectionService` → `GameReflectionRepository` |
| Ajustes de análisis | `localStorage` | `GameAnalyticsService` |
| Tamaño del tablero en escritorio | `localStorage` (`chessColate_board_size`) + variable CSS `--cc-board-size` | `BoardSizeService` |
| **Sonido de la app encendido o apagado** (jugadas, acierto, error, poco tiempo y el jingle de las celebraciones; no la voz de Topo ni la música/efectos del Chess Runner) | **`localStorage`** (`chessColate_sound`: `'off'` si se apagó; por defecto suena), solo local | `SoundSettingsService` (`core/app`) → `SoundsService.setEnabled` y `CelebrationService` |
| Menú lateral de escritorio contraído a solo iconos | `localStorage` (`chessColate_menu_collapsed`: `'true'` si se contrajo), solo local | `SideMenuService` |
| **Mejor tiempo y mejor marca del Recorrido del caballo** (mejor tiempo de un recorrido completo, más casillas visitadas, recorridos completos) | **`localStorage`** (`chessColate_knight_tour_record`), solo local | `KnightTourStorageService` |
| Partidas y ajustes de Coordenadas (récord por color sale de las partidas) | `localStorage` (`chessColate_coordinates_games`, `chessColate_coordinates_gameSettings`), solo local | `StorageService` de `features/coordinates` |
| «Cómo se juega» ya leído en cada modo (Coordenadas, Topo, Caballo, Chess960, Racha) | `localStorage` (`chessColate_howto_<modo>`: `coordinates`, `topo`, `knight-tour`, `chess960`, `streak`), solo local | `HowToPlayService` (`shared/components/how-to-play`) |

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
| Rehacer un nivel del Bosque del Chess Runner (tocones, setas, barrancos) y medirlo | `features/chess-runner/levels/runner-levels-zone1.ts`; medirlo con `node tools/runner-playtest/run.mjs 1` (deja `docs/local/niveles-zona1/playtest.md`) |
| Cambiar los patrones, el orden o los poderes de la campaña del Chess Runner | `features/chess-runner/campaign/runner-curriculum.ts` (y `config/runner-powers.ts`; las lecciones, en `lessons/runner-lessons.data.ts`) |
| Cambiar el tamaño del tablero en escritorio o añadir el asa a una pantalla | [`implementado/TABLERO_REDIMENSIONABLE_FLOW.md`](./implementado/TABLERO_REDIMENSIONABLE_FLOW.md) |
| Añadir un evento de analítica | `core/analytics/analytics-events.util.ts` y `AnalyticsService` |

---

*Mantenimiento: si cambia una capa, un flujo o un lugar de persistencia, actualiza
la sección correspondiente. Si crece más allá de lo que se lee de una sentada,
mueve el detalle a `implementado/` y deja aquí solo el mapa.*
