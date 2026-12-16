# Flujo de Topo — ajedrez a ciegas con voz e IA local

El tablero está **vacío**. Una IA te **dicta la posición**, responde tus preguntas («¿qué hay en c5?», «¿dónde estaba
el rey blanco?») y, cuando dices tu jugada, contesta con la del rival. Entrena visualización y memoria del tablero.

> Cómo funciona lo implementado. La idea original está en
> [`../features/AJEDREZ_A_CIEGAS_CON_IA.md`](../features/AJEDREZ_A_CIEGAS_CON_IA.md) (F20).

---

## Reglas

| Regla | Comportamiento |
|---|---|
| **Entrada** | Tarjeta «Topo» en **Retos** del Home → `/topo`. Fuera del flujo de rutinas (como la Racha). |
| **Sesión** | **Sin fin**: un ejercicio tras otro, como el entrenamiento continuo, hasta que el usuario sale. Sin reloj. |
| **Preguntar** | **No penaliza.** Se cuentan las preguntas y se muestran en el resultado. |
| **Jugada aceptada** | La de la solución **o cualquier jaque mate**. Una jugada legal distinta termina el ejercicio y revela la solución. |
| **Rendirse** | «Me rindo» (botón o frase): cuenta como fallo y revela la solución. Solo lo decide el usuario (el modelo no puede). El botón va aparte de los atajos y pide confirmación diciendo cuánto ELO se pierde (`TopoStorageService.eloLossIfFailed`); la frase escrita o dicha no se confirma. |
| **ELO** | Propio, empieza en **800** (`TOPO_INITIAL_ELO`). Misma fórmula que una rutina predefinida. |
| **Piezas** | **El ELO manda sobre el número de piezas** que hay que retener (ver abajo). |
| **Idiomas** | Español e inglés (el de la app). Entiende las dos lenguas siempre. |
| **Sonido** | Ninguno salvo la voz, y solo si el usuario activa «Leer en voz alta» (apagado por defecto). |

## Dificultad: el ELO decide cuántas piezas

Se cuentan **todas** las piezas (reyes y peones incluidos) de la posición que se dicta, es decir, **después** de la primera
jugada del puzzle (`topo-difficulty.util.ts`):

- Tope por ELO: `clamp(round(6 + (elo − 800) × 26 / 2000), 6, 32)` → 800→6, 1000→9, 1200→11, 1500→15, 2000→22, 2800→32 (tablero completo). El ELO de Topo va de 400 a 2800, como el catálogo.
- Tope por experiencia: `6 + ejercicios resueltos en Topo` (quien empieza ve pocas piezas aunque su ELO sea alto).
- **Límite = el menor de los dos.** Se prefieren posiciones entre `límite − 4` y `límite`, para que las piezas crezcan con el ELO.

`TopoPuzzleService` busca así (mismo patrón que la Racha: archivo exacto del ELO, sin repetir, 25 s de presupuesto):

1. Temas que tienen posiciones de pocas piezas, según el límite: con límite ≤ 9, los **finales** (peones, torres, alfiles,
   caballos, damas: archivos ligeros con cientos de posiciones de ≤ 8 piezas); desde 10 se suman `mateIn1`/`mateIn2`; desde 15,
   tácticos (`fork`, `pin`, `skewer`…). Primero los que ya están en caché.
2. Los mismos temas a **ELOs vecinos más bajos** (de 20 en 20, hasta 80 por debajo).
3. Cualquier posición vista con ≤ límite piezas (la más cercana al límite).
4. Temas grandes de respaldo (`endgame`, `mateIn1`).
5. **Último recurso**: el de menos piezas, con `console.warn` (para que siempre haya ejercicio).

Catálogo medido (un archivo de 20 puntos de ELO, piezas tras la 1.ª jugada):

| tema@ELO | total | ≤ 6 | 7–8 | 9–10 | 11–13 | 14–16 | 17–19 | 20–24 | 25+ | peso |
|---|---|---|---|---|---|---|---|---|---|---|
| pawnEndgame@800 | 482 | 229 | 106 | 67 | 68 | 12 | 0 | 0 | 0 | 188 KB |
| pawnEndgame@2000 | 1195 | 181 | 255 | 303 | 301 | 154 | 1 | 0 | 0 | 474 KB |
| rookEndgame@800 | 1840 | 284 | 279 | 331 | 507 | 361 | 71 | 7 | 0 | 703 KB |
| mateIn1@800 | 9540 | 78 | 129 | 252 | 759 | 1557 | 1785 | 2855 | 2125 | 3,7 MB |
| mateIn2@2000 | 1158 | 4 | 7 | 33 | 107 | 237 | 344 | 334 | 92 | 460 KB |
| endgame@800 | 20126 | 812 | 1095 | 1680 | 3953 | 6407 | 4823 | 1356 | 0 | 7,6 MB |

---

## ¿Cómo está montado?

Todo en `apps/chessColate/src/app/features/topo/`:

```mermaid
flowchart TD
  UI["pages/topo · TopoPage"] --> PUZ["TopoPuzzleService · qué ejercicio (piezas ≤ límite)"]
  UI --> STO["TopoStorageService · progreso, ELO, preferencias"]
  UI --> SPK["TopoSpeechService · tocar para hablar + leer en voz alta"]
  UI --> LLM["TopoLlmService · modelo local opcional"]
  UI --> ROUND["BlindRound · una ronda"]
  ROUND --> POS["BlindPosition · oráculo sobre chess.js"]
  ROUND --> MOVE["parseSpokenMove · jugada dicha → jugada legal"]
  UI --> INTENT["parseIntent · frase → consulta cerrada"]
  UI --> PHR["phraseFor · hecho → frase es/en"]
  LLM --> VER["verifyPhrase · la frase del modelo dice lo mismo que la plantilla"]
  PUZ --> PROV["PuzzlesProvider · catálogo + caché"]
  STO --> PROF["ProfileService · elos.topo* (con sesión)"]
```

| Pieza | Archivo | Qué hace |
|---|---|---|
| Oráculo | `utils/blind-position.util.ts` | Envuelve `chess.js` y sigue la **identidad** de cada pieza (recorrido, capturas, enroque, al paso, coronación). Única fuente de verdad. |
| Ronda | `utils/blind-round.util.ts` | Dictado, respuestas (`BlindFact`), jugada del usuario, respuesta del rival, solución, confirmación «sí/no». |
| Preguntas | `utils/blind-intent.util.ts` | Reglas es/en → `BlindQuery` (conjunto cerrado). Normaliza casillas dichas («efe tres» → `f3`); «mi»/«su» = color del jugador/rival. |
| Jugadas | `utils/blind-move-parser.util.ts` | Notación es/en (`Cf3`/`Nf3`, `Tg4`/`Rg4`, `exd5`, `e8=D`, `O-O`, `g1f3`, minúsculas del móvil) y frases. Solo elige entre las legales; varias → pregunta; `R` (rey/torre) se prueba de las dos formas. Una casilla sola que no es jugada de peón pide confirmación. |
| Frases | `utils/blind-phrases.util.ts` | Plantillas es/en, con versión para la voz («ce cinco»/«see five»). |
| Verificador | `utils/blind-verifier.util.ts` | Mismas casillas, ninguna pieza o color de más, misma negación y jaque/mate que la plantilla. |
| Texto de la IA | `components/topo-message-text.component.ts` + `utils/topo-message-pieces.util.ts` | En los mensajes de la IA, el nombre de la pieza («rey», «dama blanca», «black knight») se **dibuja como la figura del set de piezas del usuario** (mismo sprite que el tablero), con el nombre como etiqueta accesible. El color sale del adjetivo, del encabezado «Blancas:/Negras:» o del último color del mensaje; si no hay ninguno se deja la palabra. Solo cambia lo que se ve: la voz y el verificador usan el texto original. |
| Pantalla | `pages/topo/topo.page.html` | Montada **como Entrenamiento y Racha**: el tablero va en `cc-board-column` (ancho completo en móvil; en escritorio, tamaño y **asa de redimensionar** compartidos con el resto de la app), y a su lado (o debajo, en móvil) la columna con los datos del ejercicio, los atajos, la entrada y el resultado. El **chat** está **oculto por defecto** tras un botón de la barra superior (💬) que **solo existe en modo desarrollo** (`isDevMode()`): el producto final no lleva chat (se recuerda en `chatVisible`). Con el chat oculto, lo que pide respuesta —elegir entre jugadas, «¿sí o no?»— se enseña en una tarjeta aparte para poder jugar sin verlo. |
| Tablero | `lib-fen-board` (`libs/board`) | **El mismo tablero que usa toda la app**, con el color y el set de piezas que eligió el usuario (Ajustes → Apariencia). Vacío mientras se juega (`8/8/8/8/8/8/8/8`), de cara al lado del jugador (`orientation`); tocar una casilla emite `squareSelect` = «¿qué hay en…?». Al terminar se pinta la posición real con sus piezas. Se añadieron al componente los inputs `orientation` y `squareSelectable` y el output `squareSelect` (retrocompatibles). |
| Dificultad | `utils/topo-difficulty.util.ts` | `TOPO_INITIAL_ELO`, topes de piezas, temas por límite, piezas tras la 1.ª jugada. |

## Una ronda

1. `TopoPuzzleService.getPuzzle(elo, resueltos, ya jugados)` → puzzle con piezas ≤ límite.
2. `new BlindRound(fen, moves)`: juega la primera jugada (la del rival) y dicta la **posición final**, con esa jugada ya hecha; a lo último cuenta la jugada («Se acaba de jugar: …») solo como información, sin que haya que aplicarla mentalmente. Dictado: blancas y negras por tipo
   (rey, dama, torres, alfiles, caballos, peones), «Se acaba de jugar: …» y «Juegas con las blancas/negras».
3. El usuario escribe (o dice) algo, o toca una casilla (= «¿qué hay en…?») o un atajo (Repite, Última jugada, Ayuda, Me rindo).
4. `parseIntent` → consulta. Si las reglas no la entienden y la IA local está lista, `TopoLlmService.toQuery` lo intenta.
5. `BlindRound.answer` → hechos → `phraseFor` → mensajes. Jugada correcta: «Responden las negras: …. Te toca.»
6. Al resolver, fallar o rendirse: se revela el tablero (desde el lado del jugador), se mueve el ELO una sola vez y aparece
   «Siguiente» con fichas de ELO, racha y preguntas. Resolver lleva el sello «¡Resuelto a ciegas!» y un jingle corto
   (`CelebrationService.play('improve')`, solo con la voz encendida y nunca mientras escucha el micrófono). Fallar o rendirse
   enseña la solución en el panel (`BlindRound.remainingSolution`) y marca su primera jugada en el tablero.

## Voz (tocar para hablar)

`TopoSpeechService` ofrece la misma interfaz en el móvil y en la web:

- **Entrada:** `@capacitor-community/speech-recognition` en Capacitor (permiso al primer uso, resultados parciales) y
  `SpeechRecognition`/`webkitSpeechRecognition` en el navegador. El micrófono es el botón grande del centro de la barra de
  control: **un toque empieza a escuchar** (se pone rojo y late) y otro toque envía; también se envía solo tras 1,4 s de pausa
  al hablar o si el navegador corta la escucha. Antes de escuchar se corta la voz de la IA (sin eco) y la sesión de audio
  vuelve a «auto». El micrófono y el lápiz (abre el campo de texto) solo aparecen si hay reconocimiento; si no, el campo de
  texto está siempre a la vista.
- **Salida:** `speechSynthesis`, en el idioma de la app, con «Leer en voz alta» (**encendido por defecto**). A la izquierda del micrófono está el **altavoz**: repite la posición y, mientras la voz habla, se vuelve «parar» (la tecla **Esc** hace lo mismo): `stopVoice()` corta lo que suena sin apagar «Leer en voz alta». Mientras dicta, la casilla que nombra se **resalta en el tablero** con el color primario: `toSpeechWithSquares` apunta dónde queda cada casilla en el texto hablado y el `onboundary` de cada palabra dice cuál toca (las voces de red que no avisan palabra a palabra hablan sin resaltar). Al cambiar de frase, el aviso de final de la frase cancelada se ignora (cada frase solo apaga su propio estado).
- **iOS (Safari y Chrome, que usa su motor WebKit):** `speechSynthesis` no suena hasta que una frase haya empezado **dentro de un toque del usuario**; y Topo habla desde código asíncrono al cargar el ejercicio. Por eso: el primer toque en la pantalla (al levantar el dedo o con un clic: `pointerdown` no cuenta como gesto en iOS) y el interruptor «Leer en voz alta» **desbloquean** la voz (`TopoSpeechService.unlock()`, una frase muda); si una frase no empieza en 1,5 s se marca `blocked` y aparece el botón **«Toca para escuchar»**, que desbloquea y repite el dictado; y los ajustes traen **«Probar la voz»**. Sin voces listadas, el idioma de respaldo es `es-MX`/`en-US` (`es-CO` puede no existir en iOS). Solo se cancela una frase propia que siga sonando (cancelar «por si acaso» cortaba la frase muda del desbloqueo) y, tras cortar, la siguiente espera 120 ms (WebKit perdía la frase pegada al `cancel`); si una voz elegida no arranca o falla, se repite una vez con la del sistema. La voz y el sintetizador del Chess Runner piden la sesión de audio «playback» (`core/app/audio-session.util.ts`) para que el interruptor de silencio del iPhone no los calle. La preferencia «Leer en voz alta» se guarda **por dispositivo** (`localStorage`). Confirmado en un iPhone real (Chrome) el 2026-12-07.
- Las jugadas dichas por voz piden «¿Caballo blanco de g1 a f3? Di sí o no» (se puede quitar en ajustes).
- Permisos nativos: `NSMicrophoneUsageDescription` y `NSSpeechRecognitionUsageDescription` (iOS), `RECORD_AUDIO` (Android).
  Hace falta `npx cap sync` antes de compilar.

## IA local (opcional)

`TopoLlmService` con `onnx-community/Qwen2.5-0.5B-Instruct` vía `@huggingface/transformers` (**importación dinámica**: no
pesa en la app hasta que se activa). «Activar IA local» en la hoja de ajustes (el engranaje de la barra superior; se cierra con la X, deslizando hacia abajo o tocando fuera) descarga el modelo con progreso; queda en
la Cache API del navegador (`transformers-cache`), se pide `navigator.storage.persist()`, **se carga solo** al volver si ya
estaba y se puede borrar.

- **Autoprueba al cargar.** Variantes en orden: WebGPU `q4f16` (490 MB) → WebGPU `q4` (793 MB) → WASM `q8` (519 MB). Cada una
  repite dos frases de control (e4 y g1) con el prompt real; si falla, se borran sus pesos y se prueba la siguiente. La que
  funciona se recuerda (`chessColate_topo_llm_variant`). Motivo: en el Chromium de pruebas `q4f16` daba texto roto
  («are are are…») según la casilla.
- **Usos:** (1) frase libre → `BlindQuery` en JSON cerrado (rechaza casillas que el usuario no dijo, jugadas sin pieza ni
  casilla y rendirse; una jugada que solo entendió el modelo siempre se confirma); (2) reescribir respuestas cortas
  (`whatAt` con pieza, `whereIs`, `lastMove`) con ejemplos, **siempre** pasando por `verifyPhrase`; si no pasa, se queda la
  plantilla. Nunca el dictado.
- **Medido** (Chromium de Playwright en el Mac mini, WebGPU): `q4` carga en 13,7 s desde la caché; reescritura 0,7–1,4 s;
  frase libre → consulta ~1 s. WASM `q8`: ~5 s por reescritura y ~8,5 s por consulta. El verificador rechazó casillas
  inventadas (`c5`) y que faltaban (`b4`).
- Las frases reescritas llevan la marca «· IA».

## Dónde se guarda

| Dato | Dónde |
|---|---|
| Resueltos, intentos, racha y mejor racha, ELO local, últimos 300 ejercicios, voz, confirmar jugadas, IA activada | `localStorage` `chessColate_topo_progress` (`TopoStorageService`) |
| ELO de Topo con sesión | Perfil: `elos.topoTotal`, `elos.topo`, `elos.topoMaxTotal`, `elos.topoMax` (manda sobre el local) |
| Modelo local | Cache API `transformers-cache` + `chessColate_topo_llm_variant` |
| Audio | En ninguna parte |

`ProfileService.calculateEloPuzzlePlan` recibió un parámetro opcional `defaultElo` (1500 por defecto): Topo pasa 800.

## Pendiente / ideas

- Analítica (`AnalyticsService`): preguntas por tipo, jugadas entendidas/ambiguas/ilegales, texto frente a voz, frases rechazadas.
- Modo de dictado «solo lo que cambió» y velocidad de la voz.
- Probar la voz en iOS/Android reales (no se pudo en la noche de construcción: regla de silencio).
