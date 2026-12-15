# Ajedrez a ciegas con IA local — Feature Document

> **Estado:** ✅ implementado como **Topo** (2026-11-05). Cómo funciona: [`implementado/TOPO_FLOW.md`](../implementado/TOPO_FLOW.md). **ID:** F20.
> Lo decidido al construirlo (manda sobre lo que sigue en este documento) está en [Decisiones de la implementación](#decisiones-de-la-implementación-2026-11-05).
> Es la evolución del "a ciegas" que ya existe (las piezas se ocultan tras N segundos; ver
> [`MIGRACION_CHESSCOLATE.md` §3.1](../MIGRACION_CHESSCOLATE.md)): aquí el tablero **nunca se
> muestra** y una voz te cuenta la posición y responde tus preguntas.

## Concepto

Se presenta un ejercicio con el **tablero vacío**. Una voz (la "IA") te dicta dónde está cada pieza y
cuál fue la última jugada. Tú resuelves el ejercicio de memoria y, cuando quieras, le **preguntas**
a la IA: _"¿dónde estaba el rey blanco?"_, _"¿qué hay en c5?"_. También le **dices tu jugada** y ella
responde con la jugada del rival.

Entrena visualización del tablero, memoria de posición y notación: lo que cuesta del ajedrez a
ciegas real, pero con un compañero que nunca se equivoca de casilla.

### Experiencia del usuario

1. El usuario entra a un ejercicio en modo ciego. El tablero aparece vacío (o con un icono de ojo tachado).
2. **La IA dicta la posición**, por colores y empezando por los reyes:
   _"Rey blanco en c2, dama blanca en h3, … rey negro en e8, … Se acaba de jugar torre blanca a g4."_
3. El usuario piensa y, cuando quiere hablar, **mantiene pulsado el botón del micrófono** (ver
   [Voz](#voz-pulsar-para-hablar)) y dice una pregunta o una jugada.
4. **Pregunta** → la IA responde con un dato comprobado, en lenguaje natural:
   _"El rey blanco estaba en c2 y sigue ahí."_
5. **Jugada** → la IA la entiende, la valida y contesta con la respuesta del rival:
   _"Dama h3 por g4, jaque. El negro responde rey f8."_
6. Al terminar el ejercicio se revela el tablero con la secuencia jugada.

---

## Principio de diseño: los hechos los dice el código, el modelo solo los cuenta

Un modelo de lenguaje pequeño **no lleva bien un tablero en la cabeza**: si le pasas la posición y le
preguntas dónde está el rey, a veces inventa. Por eso **el modelo nunca es la fuente de la
verdad**. El reparto es:

| Quién | Hace | No hace |
|---|---|---|
| **Oráculo de posición** (código determinista sobre `chess.js`) | Sabe la posición, el historial de cada pieza, las jugadas legales y la respuesta del rival. Calcula **todas** las respuestas factuales. | Redactar frases naturales. |
| **Modelo local (LLM)** | (a) Traduce lo que dice el usuario a una **consulta estructurada**; (b) redacta en lenguaje natural un **hecho ya calculado**. | Calcular posiciones, jugadas o historial. |
| **Verificador** | Comprueba que la frase del modelo no contradice el hecho; si lo hace, la descarta y usa una plantilla. | — |

```
voz ──► STT ──► texto ──► [LLM: texto → Consulta]  (o parser de reglas)
                               │
                               ▼
                    Oráculo (chess.js) → Hecho { tipo, piezas, casillas }
                               │
                  ┌────────────┴───────────┐
                  ▼                        ▼
        [LLM: Hecho → frase]        Plantilla (sin LLM)
                  │                        │
                  ▼                        │
            Verificador ── falla ──────────┘
                  │ ok
                  ▼
                 TTS ──► voz
```

### Consultas que entiende el oráculo (conjunto cerrado)

```typescript
type Consulta =
  | { tipo: 'queHayEn'; casilla: string }                 // "¿qué hay en c5?"
  | { tipo: 'dondeEsta'; pieza: PiezaRef }                // "¿dónde está el rey blanco?"
  | { tipo: 'dondeEstaba'; pieza: PiezaRef; hacia?: number } // "¿dónde estaba el rey blanco?" (antes de la última jugada)
  | { tipo: 'listar'; color?: 'w' | 'b'; pieza?: string } // "dime las piezas negras", "¿dónde están los peones?"
  | { tipo: 'ultimaJugada' }                              // "¿qué se jugó?"
  | { tipo: 'repetir' }                                   // "repite la posición"
  | { tipo: 'jugar'; texto: string }                      // "caballo f3", "enroque corto"
  | { tipo: 'rendirse' | 'ayuda' };
```

Todo lo que no encaje aquí recibe una respuesta fija ("No te entendí; puedes preguntar dónde está una
pieza, qué hay en una casilla o decirme tu jugada"). **El modelo no responde preguntas fuera de este
conjunto**: así no hay forma de que invente.

### Historial de piezas (para "¿dónde estaba…?")

`chess.js` conoce la posición pero no la **identidad** de cada pieza. El oráculo mantiene un mapa
`idPieza → casilla` que se actualiza jugada a jugada (incluye capturas, enroque, captura al paso y
coronación). Así puede responder _"el caballo de g1 está ahora en f3, vino de g1"_ o _"el rey blanco
estaba en c2 antes de la última jugada"_. Si la pieza fue capturada, lo dice
(_"esa dama fue capturada en h3"_).

### Verificador de la frase

Después de que el modelo redacta, el verificador extrae del texto las **casillas** (`[a-h][1-8]`), las
**piezas** y los **colores** y comprueba que:

- cada casilla y pieza mencionadas están en el `Hecho` (no aparecen casillas ni piezas extra);
- no falta ninguna del `Hecho`;
- no se menciona una jugada que el oráculo no calculó.

Si falla, **se usa la plantilla determinista** (siempre correcta, algo más seca) y se cuenta el
fallo en analítica (`blind_llm_rejected`) para saber cuánto miente el modelo elegido.

---

## Niveles de entrega

| Nivel | Qué incluye | Modelo |
|---|---|---|
| **Nivel 0 — Voz y oráculo, sin LLM** | Dictado de la posición, preguntas con un parser de reglas (verbos y piezas en es/en) y respuestas por plantilla; jugadas dichas y validadas. Ya es una feature completa. | Ninguno |
| **Nivel 1 — LLM local** | El modelo entiende frases libres (_"oye, ¿y mi rey dónde andaba?"_) y varía el tono de las respuestas. Siempre con el verificador. | Local, pequeño (ver [Modelo local](#modelo-local)) |

El Nivel 0 es el **suelo**: si el modelo no carga, no cabe en el dispositivo o falla la
verificación, la feature sigue funcionando. Conviene construirlo primero y medir qué le falta antes de
meter el modelo.

---

## Dictado de la posición

- **Orden:** reyes, damas, torres, alfiles, caballos, peones; blancas primero. Los peones se agrupan
  (_"peones blancos en a2, b2 y c3"_).
- **Final:** _"Se acaba de jugar torre blanca a g4."_ (la última jugada de la posición del ejercicio).
- Con 32 piezas el dictado es largo. Opciones en Ajustes: dictado **completo**, **solo piezas
  relevantes** (las que intervienen en la solución, como en [Geo Hunt](./PUZZLE_GEO_HUNT.md)) o **solo
  lo que cambió** desde la última vez. En cualquier momento: _"repite"_, _"solo las negras"_.
- La velocidad de la voz es configurable (como la velocidad del reproductor de partidas).

## Jugadas dichas

1. El STT entrega texto (_"caballo f tres"_, _"torre toma g cuatro"_, _"enroque corto"_).
2. Un **normalizador** lo lleva a SAN: nombres de pieza (es: rey, dama, torre, alfil, caballo, peón;
   en: king, queen, rook, bishop, knight, pawn), columnas y filas dichas de varias formas, "toma",
   "jaque", "enroque corto/largo", coronación.
3. Se busca en las **jugadas legales de `chess.js`**. Una sola coincidencia → se juega. Varias
   (_"caballo a e2"_ con dos caballos posibles) → la IA pregunta (_"¿el caballo de c3 o el de g1?"_).
   Ninguna → _"Esa jugada no es legal"_ (sin revelar la solución).
4. **Eco de confirmación** antes de aplicarla, porque el STT confunde letras (b/d/e, c/z):
   _"¿Caballo a f3?"_ — el usuario confirma con el botón o con "sí". Se puede quitar en Ajustes.
5. Se aplica la jugada con el mismo motor del ejercicio (la validación contra la solución del puzzle ya
   existe en [`board-puzzle`](../../libs/board/src/lib/board-puzzle/board-puzzle.component.ts)); si es
   correcta, la IA dice la respuesta del rival y la posición actualizada (_"el negro responde rey f8"_).
6. Si falla el ejercicio, se revela el tablero (como hoy en el modo a ciegas).

---

## Voz: pulsar para hablar

**Decisión:** el micrófono **no escucha todo el tiempo**. Se habla mientras se mantiene pulsado un
botón (o con un toque para empezar y corte automático por silencio, configurable).

Por qué:

- **Privacidad y confianza:** nada se graba si no lo pides; en una app de entrenamiento eso importa.
- **Batería y calor:** el reconocimiento continuo en el móvil es de lo que más gasta.
- **Sin falsos disparos:** el usuario piensa en voz alta, hay ruido, hay otra gente. Una palabra de
  activación ("oye Gosh") exigiría un modelo más siempre encendido y falla en entornos ruidosos.
- **Sin eco:** mientras la IA habla, el micrófono está cerrado, así que no se escucha a sí misma ni
  confunde su propia voz con una jugada.
- **Permisos más simples:** el permiso de micrófono se pide la primera vez que se pulsa el botón.

> Nota: no encontré registro escrito de esta decisión en los docs ni en la memoria del proyecto; la
> dejo aquí para que quede documentada.

Siempre debe existir un **campo de texto** como alternativa (sin micrófono, en silencio, o si el
reconocimiento falla): el oráculo responde igual.

### Reconocimiento y síntesis de voz (STT / TTS)

Por validar en una prueba de concepto antes de elegir (no se ha comprobado aún qué funciona en la
WebView de Capacitor de Android/iOS):

- **STT:** reconocimiento nativo del sistema vía plugin de Capacitor (ligero, pero algunos motores
  envían el audio a un servidor salvo que haya modelo offline instalado) frente a un Whisper pequeño
  en el dispositivo (privado y offline, pero pesa y gasta más). Debe medirse la tasa de acierto con
  **coordenadas y notación** (_"efe cuatro"_, _"be tres"_), que es donde más fallan.
- **TTS:** voz nativa del sistema, en español y en inglés, con cola de frases y posibilidad de
  interrumpirla.

La app tiene hoy Capacitor 7 y no usa voz en ningún sitio, así que esto es dependencia nueva.

---

## Modelo local

Solo se necesita en el Nivel 1, y su trabajo es pequeño (clasificar una frase en una `Consulta` y
redactar una frase corta a partir de un `Hecho`), así que **un modelo muy pequeño basta**. Candidatos
a evaluar:

- Modelo del sistema, si el dispositivo lo ofrece (p. ej. Gemini Nano en Android) — sin descargar nada.
- Un modelo abierto de ~0,5–1,5 B parámetros cuantizado (familia Qwen o Gemma pequeña) ejecutado
  con `llama.cpp` mediante un plugin nativo de Capacitor. La WebView no es un buen sitio para esto
  (WebGPU poco fiable en móviles).

Criterios de elección: tamaño de la descarga (se bajaría como un paquete opcional, igual que el
catálogo de partidas), latencia por respuesta (< ~1,5 s objetivo), consumo y **tasa de frases
rechazadas por el verificador**. Para la clasificación de la consulta se le pide salida
estructurada (JSON con un esquema cerrado), no texto libre.

---

## Dónde encaja en la app

- **Bloque de rutina:** una opción nueva en la configuración del bloque junto a "A ciegas"
  (`goshPuzzle` / `goshPuzzleTime`): un modo `ciegoVoz` en el bloque. Hoy `goshPuzzleTime` oculta las
  piezas pasados N segundos; el modo nuevo las oculta **desde el principio** y no las vuelve a mostrar
  hasta el final.
- **Acceso directo:** una entrada propia ("Entrena a ciegas") que lanza ejercicios sueltos, sin
  necesidad de montar una rutina.
- **Lógica nueva:** un servicio de oráculo en `apps/chessColate/src/app/features/` (o una lib si
  Geo Hunt u otra feature quiere reusarlo) con `chess.js`; la voz y el modelo detrás de interfaces
  para poder cambiarlos sin tocar el oráculo.

## Datos y persistencia

Todo local, sin backend. En el almacenamiento que ya usa la app (Preferences): voz activada, idioma,
velocidad, modo de dictado (completo / relevantes / cambios), confirmación de jugadas, nivel (0 o 1).
El modelo descargado vive en la caché del dispositivo y se puede borrar desde Almacenamiento
(como en [Gestión de Descargas](../implementado/GESTION_DESCARGAS_PUZZLES_FLOW.md)). El audio no se
guarda.

## Analítica

Eventos sobre el `AnalyticsService` existente: inicio de ejercicio ciego, preguntas hechas por tipo,
jugadas dichas (entendidas / ambiguas / ilegales), uso del campo de texto, frases rechazadas por el
verificador, aciertos del ejercicio. Mide si la gente usa la voz o prefiere escribir.

---

## Preguntas abiertas

1. **¿Las consultas cuentan?** Opción simple: no penalizan. Alternativa: contar cuántas preguntas se
   hicieron y mostrarlo en el resumen (o limitarlas en retos).
2. **¿Cuenta para ELO y rachas?** Es un ejercicio más difícil; decidir si puntúa igual que uno normal.
3. **¿Qué ejercicios?** ¿Cualquier puzzle del catálogo, o solo los de pocas piezas y mate en 1–2 al
   principio? Con 25 piezas el dictado es muy largo.
4. **Idioma:** es/en desde el inicio (la app ya tiene ambos) o solo español primero.
5. **STT:** ¿nativo del sistema o Whisper en el dispositivo? Depende de la prueba de concepto.
6. **¿Se puede jugar sin hablar?** Previsto: sí, con el campo de texto. Confirmar que cuenta igual.

## Decisiones de la implementación (2026-11-05)

- **Sesión propia, Topo**, con su animal (un topo) y página aparte (`/topo`), fuera de las rutinas; **no** es una opción del
  bloque de rutina (`ciegoVoz`) ni usa `board-puzzle`: el tablero se dibuja vacío y la ronda la lleva `BlindRound`.
- **Español e inglés** desde el inicio.
- **Sin límite** de ejercicios ni de tiempo (como el entrenamiento continuo). **Preguntar no penaliza** (respuesta a la
  pregunta abierta 1). **Sí puntúa**: ELO propio de Topo (pregunta 2).
- **ELO inicial 800** (`TOPO_INITIAL_ELO`) y **el ELO manda sobre el número de piezas**: tope `6 + (ELO − 800)/90` (6–24) y tope
  por experiencia `6 + resueltos`; se usa el menor, se prefieren posiciones entre límite − 4 y límite, y el límite solo se
  salta como último recurso (pregunta 3: al principio, finales y mates cortos de pocas piezas).
- **Se puede jugar sin hablar** y cuenta igual (pregunta 6): el campo de texto siempre está.
- **Voz:** plugin `@capacitor-community/speech-recognition` en el móvil y API web en el navegador, tras una interfaz común;
  pulsar para hablar; TTS con `speechSynthesis` (pregunta 5: STT del sistema, no Whisper).
- **Modelo local también en la web**, no con `llama.cpp` nativo: Transformers.js en el navegador con
  `Qwen2.5-0.5B-Instruct` cuantizado, WebGPU con respaldo WASM, opcional y descargable; autoprueba al cargar. Medidas y
  variantes en [`TOPO_FLOW.md`](../implementado/TOPO_FLOW.md#ia-local-opcional).
- El verificador compara la frase del modelo con la **plantilla** del mismo hecho (que es la verdad), no con el hecho en bruto.
- Las preferencias van en `localStorage` (`chessColate_topo_progress`), no en Preferences.

## Orden de trabajo sugerido

1. Oráculo + historial de piezas + plantillas (con el modo texto, sin voz): ya se puede jugar.
2. TTS para el dictado y las respuestas.
3. Botón de pulsar para hablar + STT + normalizador de jugadas.
4. Opción en el bloque de rutina y entrada directa.
5. Prueba de concepto del LLM local y, si el verificador lo aprueba, Nivel 1.
