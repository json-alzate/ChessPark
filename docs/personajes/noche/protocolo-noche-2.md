# Protocolo de la noche 2 — monstruos, mapa de papel y jefes con escudo

> Lo ejecuta cada agente que lanza el schedule de Paseo («ChessPark: noche de monstruos»), cada 30 min entre las 21:00 y las 08:00
> (America/Bogota). **Cada agente empieza sin memoria: todo lo que necesita está en archivos.** Estado y bitácora:
> [`estado-noche-2.md`](./estado-noche-2.md). Mecánica general (lock, auditoría, cuota, prohibiciones): la de la noche 1,
> [`protocolo-noche.md`](./protocolo-noche.md) §3 a §7, **con lo que cambia aquí** (carpeta de control `docs/local/noche2`, piezas nuevas,
> tocar la app solo donde se dice). Contrato de los assets: [`../ASSETS_SPEC.md`](../ASSETS_SPEC.md) y reglas de los monstruos:
> [`nannukk-monstruo.md`](./../nannukk-monstruo.md#reglas-de-diseño-de-los-monstruos-para-toda-la-manada).

## Principios de Jheison (valen para todo lo de esta noche)

- **El juego es una capa divertida sobre el entrenamiento táctico**: reduce su **fricción** y ayuda a crear el **hábito** de entrenar, para que los usuarios **vuelvan**. **No hay que complejizarlo**: nada que obligue a aprender reglas nuevas o alargue la espera hasta el ejercicio.
- En los textos para personas se dice **«tema táctico»** (nunca «truco»); en el código, «patrón» es lo mismo.
- Los **poderes** son de estrella, solo en el juego y sin tocar las mecánicas ([`../PODERES.md`](../PODERES.md)). Lo decidido y las propuestas: [`../HISTORIA.md`](../HISTORIA.md).
- Los monstruos son **amables, nunca terroríficos** (adultos y niños).

## 0. Antes de leer nada más (comando, no lectura)

Desde `/Users/jheisonalzate/Documents/Projects/ChessPark`:

```bash
N=docs/local/noche2
[ -f $N/PARAR ] && echo "PARAR" ; \
[ -f $N/.lock ] && echo "lock hace $(( $(date +%s) - $(cat $N/.lock) )) s" ; \
[ -f $N/.inicio_epoch_noche ] || echo "sin orden" ; \
TZ=America/Bogota date '+Bogotá: %F %T'
```

- Existe `PARAR` → termina con una línea: «detenido por PARAR». No hagas nada más.
- El lock tiene **menos de 2.100 s (35 min)** → hay otro agente vivo. Termina con una línea: «otro agente activo». No leas ni escribas más.
- Dice «sin orden» → termina: «sin orden».
- Hora Bogotá entre 08:01 y 20:59 → termina: «fuera de la ventana nocturna».
- Si pasas todos los filtros: `date +%s > $N/.lock` y sigue. **Refresca el lock a mano** después de cada unidad de trabajo (≤10 min). Al terminar tu turno, borra el lock.

## 1. Orientación (máx. 5 min)

1. Lee `estado-noche-2.md` (tabla de piezas y bitácora) y este protocolo.
2. Elige la pieza (§2), anota en la bitácora hora + pieza + qué vas a hacer, y empieza.

## 2. Qué toca (en este orden, una pieza a la vez)

Las piezas y su estado están en `estado-noche-2.md`. Una pieza construida pero sin auditar pasa por delante de empezar otra nueva. **Esta noche hay que cubrir todo; el tiempo manda el orden.**

1. **M0 Mapa de papel** (§3). Corta y se entiende sola.
2. **M0b Repasada de Nannukk** (§4.0): antes de usarlo como base de los demás.
3. **B1 Fallos del juego** (§3.5) → **B2 Pantalla inicial de Chess Runner** (§3.6) → **B3 Fondos por zona** (§3.7): lo que el usuario ve y toca; por eso va antes de los demás monstruos.
4. **M1 `monster_kit.py`** (§4.1) y **M2 a M10 los monstruos** (§4), en este orden: Zack, Kiana, Tony, Romeo, Maryluna, Tormenta, Chocolate, Luna, NG. (Nannukk ya está: `monster_nannukk.py`.) **Esta noche, máximo 2 rondas de auditoría por monstruo** para que dé tiempo a todos.
5. **M11 Jefes y escudos de armas** (§5).
6. **M12 Documento de niveles** (§6).
7. **M13 Ensamblado y prueba en vivo** solo cuando lo anterior esté ✅ (o con las rondas hechas): levantar la app con `devctl`, ver el Laboratorio y la pantalla inicial, e informe.
8. Si todo está ✅, **pulir**: re-audita con otro enfoque lo más flojo del informe y mejóralo.

## 3. M0 — Mapa de papel: el jefe va al FINAL de cada zona

**El fallo (lo dijo Jheison):** hoy cada parada de jefe del mapa de papel está en la **entrada** de su zona (`map_paper.py`, `layout()`: «cada parada va a la ENTRADA de su zona»;
a progreso 0 la huella está junto a la primera parada) y, por tanto, **el jefe aparece en los primeros puntos**. Tiene que ser como en las zonas: **el jefe es lo último de cada zona**.

Qué hacer:
- `tools/stream-assets/map_paper.py`: en `layout()` (y en la cabecera/docstring) pon cada parada **después de las galletas de su zona** (la del jefe es la última galleta; la parada va justo detrás), no antes.
  El rastro de galletas sigue igual (43, con su `zone`). La huella a progreso 0 queda **al inicio de la ruta (la panadería)**, antes de la primera galleta.
- `apps/chessColate/src/app/features/chess-runner/utils/pack-lab.util.ts`: `markerAt` hoy usa `stops[0]` para el progreso 0; debe usar el **inicio del rastro** (antes de `trail[0]`).
  Actualiza `apps/chessColate/tests/unit/features/chess-runner/utils/pack-lab.util.spec.ts` y revisa cualquier otra pieza que asuma «la parada antes que las galletas» (`stopZoneId`, el docstring de `trailCookie`).
- Docs: `ASSETS_SPEC.md` (sección «Mapa de papel»), `HISTORIA.md` («El mapa de papel») y `docs/ARQUITECTURA.md` (párrafo del Laboratorio) con lo nuevo.
- Mide: `export_map.py` (escribe) + `--check`, `test_map_assets.py`, `preview_map.py` mirado con `Read`, y `npx nx test chessColate --testPathPattern=pack-lab` y el lint de lo que toques. Mira el Laboratorio en vivo.
- Es **lo único de la app que se toca esta noche** (aparte de lo que cite este protocolo). Nada de commits.

## 3.5 B1 — Fallos del juego (arreglar primero)

Son fallos que Jheison ha visto jugando (`apps/chessColate/src/app/features/chess-runner/`; lee antes `docs/ARQUITECTURA.md` §5.2c y `docs/implementado/CHESS_RUNNER_FLOW.md`). Para cada uno: **reprodúcelo** (levanta la app con `devctl`; usa `/chesscolate:probar` o Playwright a 393×852), encuentra la causa, arréglalo, añade una prueba y míralo en vivo.
1. **Pantalla negra en «Cargando ejercicio»**: a veces queda negra. Mira `ChessRunnerPage.loadNext()` (`status = 'loading'`, `prefetched`, `fetchFor`, `loadPieces`), la red lenta o caída del catálogo, y los cambios de estado que dejen la vista vacía. Nunca debe quedar una pantalla vacía: siempre **spinner, o error con reintento, con un tiempo máximo**.
2. **Al rescatar a un jefe (o vencerlo) no se avanza hasta pulsar «siguiente»**: es fricción. La celebración debe **avanzar sola tras su escena** (con un toque para saltarla) y sin callejones sin salida. Mira `showCard`/`closeCard`, `playScene`/`endScene` y el estado `story`/`card`. Reprodúcelo antes de decidir cómo.
3. **Quitar el contador de metros y el récord de distancia** (decidido por Jheison: «ya no aplica, entonces no va»): fuera de la carrera, de la pantalla inicial («Récord: … m») y del fin de partida (`over.meters`, `newRecord`, el titular «700 m»…). Quita también su lógica y su guardado (`RunnerRecordService`, la clave `chessColate_runner_best_m`) **donde salga limpio**, **sin borrar la campaña guardada del usuario** (`chessColate_runner_campaign`), y actualiza textos es/en, pruebas, E2E y `ARQUITECTURA.md`. En su lugar, el fin de partida cuenta lo que sí importa (ejercicios resueltos, galletas, corazones, dónde va en el mapa) sin añadir complejidad.
4. **Quitar la tarjeta del mapa tras el prólogo** (decidido por Jheison): hoy, al acabar el prólogo, sale la tarjeta «El camino hasta el frasco» (`showCard({ kind: 'journey' })`, `RunnerCardComponent`). **No se muestra**: con las zonas que hay al inicio basta. El prólogo pasa directo a lo siguiente (la lección del primer tema, o la carrera). Actualiza el E2E «la primera vez cuenta el prólogo…» (`chess-runner.spec.ts`) y las pruebas. La tarjeta del **poder nuevo** (`kind: 'power'`) se queda.
Actualiza `ARQUITECTURA.md` si cambia un flujo. `npx nx test chessColate` y el lint de lo que toques; la suite E2E de Playwright (`apps/chessColate-e2e`) es la red de seguridad: córrela si puedes y arregla lo que rompas.

## 3.6 B2 — Pantalla inicial de Chess Runner

Hoy lo primero que se ve es el panel `runner-game-over` con `reason = 'lobby'` (título, récord, cuatro datos, «Jugar», mapa de zona, poderes y armario) y **Jheison dice que no está tan bien**. Rediséñala (la pantalla de **fin de partida** puede quedar aparte).
- **Objetivo:** que dé ganas de jugar y **quite fricción**: **un solo toque para jugar o continuar**, a la vista sin hacer scroll en 393×852; que se vea **dónde vas** (el mapa de la zona como protagonista, compacto), **qué toca ahora** (el siguiente **tema táctico**) y **repasos sugeridos** ("conviene repasar X": los temas flojos y también los ya dominados, al nivel de ahora); **hábito** (días seguidos, una meta corta del día, el recordatorio que ya existe); el **monstruo líder** (Nannukk o el elegido) con vida; ELO y galletas discretos. **Sin recargar.**
- Aplica la skill **ui-style-guide** y `docs/STYLE_GUIDE.md`. Textos en `es.json`/`en.json` **sin reformatear el resto** del archivo; accesibilidad; `data-testid`s; actualiza los E2E y las pruebas.
- Proceso: haz **dos bocetos rápidos** (descríbelos en `docs/local/noche2/pendiente/b2-bocetos.md`), elige uno y constrúyelo; míralo en vivo con capturas numeradas en `docs/local/noche2/capturas/`; audítalo con un agente distinto (¿se entiende qué hacer en 2 segundos?, ¿cabe sin scroll?, ¿es agradable?, ¿se ve igual de bien con la lista de poderes y el armario?). Máx. 2 rondas.
- **La primera sesión** (decidido por Jheison): se muestra **una historia muy corta y que lo diga todo** (como hoy el frasco), con **cortos que no son largos** (que se pueda saltar con un toque, que quepan en pocos segundos) y **sin la tarjeta del mapa** (B1.4); las zonas del inicio ya se ven en la pantalla inicial. Revisa que el prólogo actual cumpla («muy corto y diciente»); si dura demasiado, acórtalo.
- Usa los monstruos que ya existan en `pack.json` (hoy Nannukk monstruo); si todavía no hay más, deja el hueco preparado.

## 3.7 B3 — Fondos por zona en el runner

Hoy el fondo del runner depende solo de **la hora del día** (`RunnerWorld`: `day`, `sunset`, `night`, `mist`, `dawn`, `storm`, por capítulo; `rendering/scenery.ts`) y **siempre dibuja las montañas** (`scene-hills`). Jheison: «si está en la pradera no se deben mostrar montañas, sino más lo de la zona que se está jugando».
- Cada **zona** (las siete del mapa, `map.json`: nombre, jefe, oscuridad; escenas `map-zone-N`) necesita **su propio fondo** del runner: sus **capas de cielo, lejanía, cercanía y decorado del suelo** coherentes con el bioma (bosque, pradera sin montañas, selva, cañón…, mira los nombres y las escenas de `map.json`/`map_zoneN.py`) y con su **oscuridad progresiva**. Mantén la iluminación del `world` (la hora del día) como un tinte encima.
- Se genera **por código** en `tools/stream-assets/` (como `scenery.py`/`export_runner.py`): capas nuevas por zona, un manifiesto (puede ser `runner.json` ampliado o uno nuevo), `--check`, vista previa y pruebas. **No cambies las capas existentes del directo** (`apps/live-stream/`): añade, no sustituyas, y deja `export_runner.py --check` y `export_assets.py --check` en verde.
- En la app (`rendering/scenery.ts`, `RunnerCanvasComponent`, `RunnerGame`): elige el fondo por **zona del punto o capítulo actual** (el mapa capítulo→zona proporcional ya está en `utils/runner-world.util.ts`). Sin montañas donde no toca. **Sin lastrar el rendimiento** (móvil) y sin complejizar el código. Pruebas y vista en vivo.

## 4. M1 a M10 — Los monstruos

Cada monstruo se hace **desde su ficha** (`docs/personajes/<id>-monstruo.md`; Chocolate es `chocolate-monstruo.md` y la gatita `gatita-monstruo.md`) y desde sus **fotos**
(`docs/local/referencias/<id>-N.jpg`, míralas con `Read`; Chocolate: `choco-N.jpg`; la gatita: `gatita-1.jpg`). **La referencia de estilo es Nannukk**:
`tools/stream-assets/monster_nannukk.py` (+ `preview_monster_nannukk.py`, `test_monster_nannukk.py`, `pack_char_nannukk_monstruo.py`). Mira sus PNG en `docs/local/` antes de dibujar.

### 4.0 M0b — Repasada de Nannukk (antes del kit)

Jheison pidió «una repasada» al monstruo de Nannukk (lo aceptó como «aceptable», no como acabado). **Se puede cambiar `monster_nannukk.py`** (y regenerar y re-exportar), manteniendo lo decidido en su ficha:
lengua siempre afuera, collar rosa al cuello (`#ee6f86`) con su chapita, ojos tiernos, cola en rollo de canela, cuernitos romos, celda 70×56, 5 animaciones + `howl`, `smash` y `land` + retrato 32×32, **amable y nada de miedo**.
Lo que ya se sabe que está flojo (ficha, «Por pulir»): **el puño de la derecha** se ve como una mancha; **en `howl` la cabeza casi no se levanta** (tiene que verse un aullido: cabeza hacia atrás); **el retrato** es sencillo; el collar y la lengua son rosas parecidos (que se distingan más).
Además, mira con ojos frescos y mejora lo que veas: **legibilidad a 1× y 2×** (es como se ve en el móvil), que **se lea el brazo como brazo y no como un círculo**, el **ciclo de `run`** (que se sienta potente y pesada), la **silueta** en negro, y que **no parezca un perro**.
Compara con las referencias de la noche 1 (`docs/local/noche/`) y con lo que se ve en el Laboratorio. Audita con un agente distinto (rúbrica de §4.2, 3 rondas máx.), actualiza `nannukk-monstruo.md` («Estado de los sprites») y deja `export_pack.py --check`, `unittest` y `test_monster_nannukk.py` en verde.

### 4.1 M1 — `monster_kit.py` (una vez)

Extrae de `monster_nannukk.py` lo reutilizable (`_ell`, `_fluff`, `_eye` y estados, `_tongue`, la receta de `_arm`/`_foot`/`_horn`, helpers de polvo/estrellas/ondas de aullido) a `tools/stream-assets/monster_kit.py`,
**sin cambiar un píxel de Nannukk** respecto a como quede tras M0b: tras refactorizarlo, `test_monster_nannukk.py` y `export_pack.py --check` siguen en verde. Si el refactor no sale limpio, deja el kit **copiado** (sin tocar a Nannukk).

### 4.2 Cada monstruo (M2…M10)

Crea, por monstruo `<id>` (`zack`, `kiana`, `tony`, `romeo`, `maryluna`, `tormenta`, `choco`, `luna`, `gatita`):
- `tools/stream-assets/monster_<id>.py` con `META`, `animations()`, `portrait()` y el dibujo (importando `monster_kit`).
- `tools/stream-assets/pack_char_<id>_monstruo.py` (adaptador, como `pack_char_nannukk_monstruo.py`): `META = {'id': '<id>_monstruo', 'name': 'Nombre (monstruo)', 'family': 'monstruo', 'size': ..., 'collar': ..., 'notes': ...}`. **El perro original NO se toca.**
- `tools/stream-assets/test_monster_<id>.py`: celda, pies, **collar visible en todas las poses**, lo propio de su ficha (la lengua de Nannukk no aplica a los demás; sí su exageración, su adorno y su `howl`).
- Una fila nueva en `EXPECTED_HEIGHT` de `test_pack_assets.py` (`'<id>_monstruo': (lo, hi)` con el rango de abajo) y su vista previa en `preview_monster_<id>.py` (o amplía el de Nannukk): poses etiquetadas, **tallas contra los demás**, **silueta en negro** y 1×/2×.
- `export_pack.py` (escribe) + `export_pack.py --check` + `python -m unittest` (todo en verde).

**Qué tiene que cumplir** (de las fichas y de las reglas de la manada):
1. **Amable, nunca terrorífico** (público de adultos y niños): formas redondas, sin colmillos ni garras ni caras de miedo. **Ya no es un perro**: sin hocico, sin orejas de lobo, sin cuatro patas de perro. Cada uno es un animal o criatura reconocible **más un giro**, con **una sola exageración** (la de su ficha).
2. **Adorno del color de su collar**, **al cuello** y visible en todas las poses (solo el color; sin logos ni marcas). Tonos estándar: ver la tabla «Collares de la manada» de `README.md` y las fichas. Un personaje y su versión monstruo comparten collar.
3. **Silueta distinta de todos los demás** (en especial de los de su misma talla): se comprueba con la silueta en negro. No uses el «bolón con dos pies» de Nannukk para todos: Zack alto y vertical, Kiana como cojín, Tony ágil y alargado, Maryluna diminuta de orejas gigantes, Romeo pequeño con las orejitas torcidas, Tormenta irregular con un remolino, Chocolate el más expresivo, Luna una «piraña con patas» diminuta, NG de cola en signo de interrogación (están en sus fichas).
4. **Tallas** (alto de celda − 1, rango de `EXPECTED_HEIGHT`): choco (40, 42) · tormenta (38, 42) · tony (38, 42) · kiana (44, 48) · zack (44, 48) · romeo (34, 36) · maryluna (31, 34) · luna (29, 32) · gatita (27, 30) · nannukk (53, 56). La relación entre ellos se respeta también en el ancho.
5. **Animaciones**: las cinco del contrato (`run` 4, `jump` 3, `hurt` 2, `idle` 2, `happy` 2) **+ `howl` (todos aúllan)** + la **pose de poder** y las extra que pida su ficha (sección «Sprites extra»; los poderes son de estrella y están en [`../PODERES.md`](../PODERES.md)), y el retrato de 32×32. Las poses extra son **propuestas (💡)**: dibújalas si caben; si no, anótalo.
6. **El salto y la carrera se ven como su ficha** (Zack ligero y elegante, Nannukk pesada, Tormenta impredecible…): es **animación y personalidad**, no cambia la física.
7. Sin negro puro; pies en la última fila (salvo en el aire); determinista (misma salida siempre).
8. **Luna y NG** («ya no están»): se dibujan como los demás, con ternura y **sin ninguna imagen dura**. No hace falta la versión luminosa esta noche (queda ❓ en su ficha).

**Auditoría** (por un agente distinto, ojos frescos, mirando los PNG y las fotos), nota 1–10 en cada punto; cualquiera < 8 → se corrige y se vuelve a auditar (**esta noche, máx. 2 rondas por monstruo**; Nannukk y los jefes, hasta 3):
parecido con su ficha y sus fotos · **que no parezca un perro** · **amable (nada de miedo)** · legibilidad a 1× y 2× · silueta distinta de los demás · proporción y talla · animación (pies, `jump`, `howl`) · coherencia de estilo con Nannukk · el adorno se ve siempre.
Informe en `docs/local/noche2/informes/<pieza>-rN.md`.

Cada 2 o 3 monstruos, **mira el Laboratorio en vivo** (`~/.local/bin/devctl restart chesscolate` si no recoge los cambios; ruta `/chess-runner/laboratorio`, 393×852 con Playwright) y guarda una captura en `docs/local/noche2/capturas/`.

## 5. M11 — Jefes con sus animales y su escudo de armas (para el Home)

**Qué son:** los seis jefes de zona, uno por plan de ChessColate (tabla de `HISTORIA.md`, «Mapa»): **Ardilla** (Bullet 1 min, zona 1) · **Conejo** (Blitz 3, zona 2) · **Mono** (Blitz+ 5, zona 3) · **Caballo** (Rápida 10, zona 4) ·
**Elefante** (Rápida+ 20, zona 5) · **Tortuga** (Clásica 30, zona 6). Hoy el Home usa los iconos `apps/chessColate/src/assets/images/plan-icons/plan1|3|5|10|20|30.png` (uno por animal). **No se tocan ni se sustituyen**: esta noche se **diseñan** y se
dejan listos los assets; integrarlos en el Home es otro paso (de Jheison). **El Rey de las Sombras queda fuera** (su concepto sigue ❓).

**Cada jefe es un monstruo-animal**, amable y gracioso (las mismas reglas de §4: nada de miedo), pero **reconocible como su animal** (ardilla: cola en «?»; conejo: orejas largas; mono: orejas redondas y antifaz; caballo: cara larga con crin; elefante: orejazas y trompa; tortuga: caparazón) y **más grande que la manada** (un jefe de zona), con su giro monstruoso y su personalidad. Lleva una pista del panadero sin explicarla.
Escribe `docs/personajes/jefes/<animal>.md` (ficha corta: animal + giro, exageración, territorio de su zona, plan al que representa, qué tira o hace —las piezas y los jefes **tiran cosas**, como en Mario—, paleta) **y un `README.md` de la carpeta** con la tabla. Lo no decidido va como 💡/❓.

**Assets** (código en `tools/stream-assets/`, determinista, como todo): `boss_<animal>.py` + `export_bosses.py` (con `--check`) + `preview_bosses.py` + `test_boss_assets.py`; salida a `apps/chessColate/src/assets/images/bosses/` con un `bosses.json`:
- **Sprite del jefe**: celda única por jefe, ≈1,3 a 1,6 veces la de Nannukk (70×56) para que se note que es jefe; animaciones `idle` (2), `throw` (3, lanza algo), `hurt` (2) y `defeated` (2), y un retrato de 48×48.
- **Escudo de armas** (`crest-<animal>.png`, **64×72** y una versión **32×36**): un escudo heráldico en pixel art con el **emblema del monstruo-animal** (la cabeza o la silueta), borde ornamental y un campo de color **por zona** (de claro y cálido en la 1 a oscuro y frío en la 6, como el mapa se va oscureciendo). Una pequeña «carga» heráldica puede insinuar el tiempo del plan (reloj de arena más grande cuanto más lento). **Sin texto, sin marcas, sin logos.**
- Una **hoja de comparación** (`preview_bosses.py` → `docs/local/preview/`): cada jefe, su escudo y, al lado, el icono actual del plan (`plan-icons`), para que se vea cómo encajaría en las tarjetas del Home.
- Pruebas: tamaños exactos, sin negro puro, transparencia donde toca, determinismo, los seis distintos entre sí (silueta y color de escudo) y escudo legible a 32×36.
- Auditoría como las demás (parecido con su animal, amabilidad, silueta, legibilidad del escudo a tamaño pequeño, coherencia con la manada, 3 rondas máx.).

## 6. M12 — Documento de niveles (solo escribir, sin código)

Escribe `docs/personajes/NIVELES.md`. Parte de lo **decidido (✅)** en `HISTORIA.md` («Niveles al estilo Mario», «Temas, ELO y repaso», «Luna y NG») y de `PODERES.md`; lo demás va como **propuesta (💡)** o pregunta (❓). **Sin código.** Debe cubrir, en lenguaje sencillo (sin jerga: «tema táctico», no «patrón» ni «truco»):
- **Qué es cada punto del mapa** (tipos `pattern`, `boss`, `rescue`, `camp`, `door`, `king`; llevan tema táctico `pattern`, `boss` y las puertas de la zona 7). 💡 El **campamento** es un descanso opcional con un **repaso mixto** de temas ya vistos, sin presión, y el sitio al que se vuelve a practicar si falla el examen de un jefe;
  el **rescate** es el punto donde se libera a uno o dos monstruos de la manada (Luna y NG también se rescatan: ✅ y en un punto de la historia se van).
- 💡 **Cada punto de tema táctico es un nivel («mundo» al estilo Mario) y, dentro, varios ejercicios del tema son las llaves de las puertas**; cada punto es como **jugar un plan** (un bloque del mismo tema con el ELO subiendo) y cada zona/animal coincide con un plan de ChessColate. ✅ **Antes de la puerta se muestran todas las piezas del ejercicio.**
  Cuántos ejercicios por punto (💡 3 y 5 en los jefes), qué pasa al fallar, cómo se ve la puerta, los **vacíos**, las **piezas-enemigo que tiran cosas**, la **estrella** y los **poderes de estrella** (de `PODERES.md`), y cómo se enlaza con el identificador **`zona:orden`**.
- **Generación por procedimiento** (✅ «lo decides tú»): propón el método concreto (esqueleto por tema y bioma, semilla `zona:orden` + ejercicio, piezas del ejercicio antes de la puerta, variedad sin repetirse, dificultad por ELO) y cómo se prueba que **no se repite demasiado** y **siempre se puede pasar**.
- **Repasos y maestría** (✅ de Jheison): **repetir un punto superado pide ejercicios del ELO de ahora** (ataque doble a 800, repasado a 1600 → ejercicios de 1600); **el propio juego ofrece repasos**, de los **temas flojos y también de los dominados**. 💡 **ELO por tema** (el juego ya guarda aciertos y fallos por tema; la sección «Temas, ELO y repaso» lo plantea), repasar mejora la **medalla** del punto (estrellas `done1/2/3`) y da galletas, y **fallar un repaso no quita nada**; el campamento ofrece el repaso mixto.
  Incluye un **ejemplo con números** y **cuándo y cómo el juego ofrece cada repaso** (en el recorrido, en el campamento, en la pantalla inicial).
- Cuántos temas hacen falta (hoy `CHAPTERS` tiene 20 y el mapa tiene 43 puntos con tema) y qué opciones hay (más temas, o el mismo tema a más ELO).
- **Qué hace falta en el código** (visión general) y **riesgos**: duración de un nivel y fricción hasta el ejercicio. ✅ **Decidido:** el juego es **independiente** del perfil de ChessColate (no toca el ELO del perfil ni crea Plan), pero **lleva su propio ELO por tema, calculado como en las rutinas normales** (`ProfileService.calculateEloPuzzlePlan`, `common-utils/elo`; se guardaría en `RunnerCampaign`, versión 3 con migración). ✅ **El catálogo alcanza**, y **los temas más comunes van al principio**.
- ✅ **La primera sesión:** historia muy corta y diciente (como la del frasco), cortos breves, **sin tarjeta del mapa** (B1.4).
- ❓ Lista de **preguntas abiertas** para Jheison, cortas. No inventes decisiones: deja 💡 y ❓.

## 7. Prohibido (además de lo de la noche 1)

- **Commits, pushes, ramas, deploys.** Tocar `apps/live-stream/` o la carpeta de producción del directo.
- Tocar código de la app **fuera de** `apps/chessColate/src/app/features/chess-runner/**` (y sus pruebas, sus textos de `es.json`/`en.json` sin reformatear el resto, los E2E del Chess Runner y `docs/ARQUITECTURA.md`). **No** tocar el Home de ChessColate ni los iconos de planes (`plan-icons`), ni otras funciones de la app.
- Modificar los módulos de los **perros** (`pack_char_<id>.py`, `pack_body_*.py`, `dog*.py`, `cat.py`). Los **assets del runner de hoy** (`assets/images/runner/`, `runner.json`, `runner.py`, `export_runner.py`) solo se amplían en B3 **añadiendo** (sin cambiar lo que ya genera: sus `--check` siguen en verde).
- Cambiar `monster_nannukk.py` más allá de M0b (la repasada) y del refactor de M1 con salida idéntica.
- Borrar nada que no hayas creado tú (si algo sobra, a `docs/local/noche2/descartes/`). Escribir «hecho» sin medir. Reformatear archivos ajenos.
- Subagentes: máx. 2 a la vez, **siempre en primer plano**; **nunca termines tu turno con un subagente vivo**; **prohibido dejar un refrescador del lock en segundo plano**; ante un límite de cuota (429 / «usage limit»), anota y termina sin reintentar en bucle.

## 8. Informe de la mañana (el último agente antes de las 08:00)

Cualquier relevo que arranque a las **07:00 o más tarde** termina lo que tenga en curso y escribe `docs/personajes/noche/informe-noche-2.md`: horas reales trabajadas, cortes por cuota, decisiones tomadas, **qué se hizo por pieza** (archivos y medidas verificadas, notas de la última auditoría, lo flojo), cómo ver el resultado
(`devctl`, `/chess-runner/laboratorio`, `docs/local/preview/` y `docs/local/noche2/capturas/`), lo que **no** se hizo y los **supuestos que Jheison debe confirmar** (tonos de collar, poses extra, el tamaño de los jefes…).
