# Informe de la mañana — noche 2 (2026-10-27 → 28): monstruos, mapa de papel y jefes con escudo

> Resumen para Jheison. El detalle, hora a hora, está en la bitácora de [`estado-noche-2.md`](./estado-noche-2.md); los informes de cada
> auditoría, en `docs/local/noche2/informes/` (no versionado). **No hay commits, ni push, ni deploy**: todo queda en el working tree.

## En una frase

**Todas las piezas del encargo están ✅**: el mapa de papel con el jefe al final de cada zona, la repasada de Nannukk, los 4 fallos del juego,
la pantalla inicial nueva, un fondo del runner por zona, los **9 monstruos que faltaban** (10 con Nannukk), los **6 jefes con su escudo de armas**
y el documento de niveles. Tras eso hubo 3 rondas de pulido de los monstruos más flojos. Quedan **7 preguntas para ti** (al final).

## Horas reales

- Trabajo efectivo de **21:00 a 07:20** (Bogotá), en relevos de unos 30 min.
- **Dos cortes, ninguno por cuota.** No se registró ningún 429 ni «usage limit».
  - **01:09 → 02:00:** un relevo se cortó a mitad de la r2 de Kiana y dejó 3 pruebas en rojo. El de las 02:00 las arregló.
  - **06:20 → 07:00:** el relevo que lanzó el último pulido de Maryluna y Luna murió antes de aplicarlo. Se rehízo a las 07:01.
- Siempre con **2 subagentes como máximo y en primer plano**. Una vez (≈02:07) dos auditores salieron en segundo plano por un descuido; el relevo esperó a que volvieran antes de terminar.

## Cómo verlo

- **La app:** `~/.local/bin/devctl up chesscolate` (puerto 4301; la URL HTTPS sale en `devctl list`).
  - El Chess Runner muestra la pantalla inicial nueva.
  - El **Laboratorio** está en `/chess-runner/laboratorio`: 20 personajes (10 perros + 10 monstruos), «La manada a escala» y las 7 zonas como fondo.
- **Hojas de vista previa** (`docs/local/preview/`):
  - `pack-<id>.png` y `pack-sizes.png`: monstruos con poses, tallas, silueta y 1×/2×;
  - `bosses.png`, `bosses-1x.png` y `bosses-silueta.png`: jefes, escudos y, al lado, el icono actual del plan;
  - `runner-zones.png` y `runner-zone-N.png`: fondos por zona;
  - `map-paper.png`: el mapa de papel.
- **Capturas numeradas en vivo:** `docs/local/noche2/capturas/` (65 capturas, a 393×852).

| Capturas | Qué muestran |
|---|---|
| 01–04 | M0 y M0b |
| 10–20 | B1 |
| 30–45 | B2 |
| 50–63 | B3 |
| 70–92 | El Laboratorio con la manada |
| 93–98 | La pantalla inicial y el líder |

- **Antes/después de cada ronda:** `docs/local/noche2/informes/*-antes-despues.png`.

## Medidas verificadas al cierre (07:11–07:14)

Medidas desde `tools/stream-assets`:

| Medida | Resultado |
|---|---|
| `./.venv/bin/python -m unittest` | **394 pruebas OK** (eran 77 al empezar la noche) |
| `export_pack.py --check` | **149** archivos OK |
| `export_map.py --check` | 94 OK |
| `export_runner.py --check` | 14 OK |
| `export_assets.py --check` (el directo) | 20 OK |
| `export_bosses.py --check` | 49 OK |
| `export_runner_zones.py --check` | 29 OK |

App: `npx nx test chessColate --testPathPattern=chess-runner` → **46 suites, 1.208 pruebas OK**. Nx sirvió el resultado de su caché: los cambios de la última hora fueron solo de PNG del pack, que no son entrada de esas pruebas.

Las medidas completas se tomaron antes, durante la noche:
- `nx test chessColate`: **4.181 OK** (tras B3);
- E2E del Chess Runner: **30/30** (tras B2), con `E2E_REBUILD=1 E2E_PORT=4320`. **Ojo:** el puerto por defecto del E2E, 4310, lo ocupa `lana-server` de devctl;
- eslint: 0 errores en lo tocado.

## Qué se hizo, por pieza

### M0 — Mapa de papel: el jefe al final de cada zona ✅ (1 ronda; notas 10/8/9/8/9)

- **Assets:** en `map_paper.py`, `layout()` pone ahora las galletas de la zona y, **detrás**, su parada. El Rey queda junto a la torre. La huella, a progreso 0, sale en la panadería, antes de la primera galleta.
- **App:** `pack-lab.util.ts` (`markerAt`) usa el inicio del rastro. Specs y fixture actualizados.
- **Pruebas y docs:** prueba nueva `test_el_jefe_es_lo_ultimo_de_su_zona`. Docs al día: `ASSETS_SPEC.md`, `HISTORIA.md` y `ARQUITECTURA.md`.
- **Flojo:** con progreso, la huella tapa la galleta dorada del jefe (ya pasaba antes). `ASSETS_SPEC.md` aún nombra `paper-map.png` a secas.

### M0b — Repasada de Nannukk ✅ (3 rondas, más dos pulidos)

- **Cambios:**
  - lengua coral `#ff8f78`, que ya se distingue del collar rosa;
  - puño lejano con nudillos y manga;
  - en `howl`, la cabeza de verdad hacia atrás;
  - `run` con aplaste y polvo;
  - retrato nuevo, con cuernitos romos y anillo, y collar y chapita que caben;
  - brazo corto sin el hombro en «rosquilla», con la manopla con contorno (ya no se funde con la mejilla).
- **Última auditoría (pulido r2):** 7 / 8 / 9 / 7,5 / 8,5 / 8 / 8 / 9, retrato 8.
- **Flojo:** silueta y parecido rondan el 7.

### B1 — Fallos del juego ✅ (vistos en vivo, capturas 10–20)

1. **Pantalla negra en «Cargando ejercicio».** Ninguna espera tenía tope. Ahora `utils/runner-timeout.util.ts` (`withTimeout`) pone estos límites:
   - ejercicio: 20 s, y luego un error con «Reintentar»;
   - piezas: 8 s;
   - dibujos de la historia: 6 s;
   - dibujos de la carrera: 10 s.

   Además, la historia ya no se congela al cambiar de escena, y `playScene` tiene un vigilante.
2. **Tras rescatar o vencer a un jefe** solo esperaba un toque la tarjeta del poder nuevo. Ahora **sigue sola a los 7 s** (el botón se va llenando) y un toque la salta.
3. **Fuera metros y récord** en todos estos sitios:
   - el HUD, el inicio y el fin de partida;
   - `RunnerGame`, `RunnerSession` y `RunnerRecordService`;
   - los textos en es y en, y la analítica.

   Se borra la clave vieja `chessColate_runner_best_m`. La campaña del usuario se conserva, con una prueba que lo fija. El fin de partida cuenta ahora ejercicios, galletas, corazones y dónde vas.
4. **Sin la tarjeta del mapa tras el prólogo**: se pasa directo a la lección. La tarjeta de poder se queda.

Docs: `ARQUITECTURA.md` §5.2c y `implementado/CHESS_RUNNER_FLOW.md`.

### B2 — Pantalla inicial ✅ (2 rondas; r2: 9/10/9/9/8/7→arreglado/9/9/9)

- **Boceto elegido:** el A, «el mapa manda» (`docs/local/noche2/pendiente/b2-bocetos.md`).
- **Componentes nuevos:**
  - `runner-start`;
  - `runner-leader`, con Nannukk monstruo en `idle` y un fondo suave para que no se funda;
  - `runner-locker`, compartido con el fin de partida;
  - `runner-world-map` en modo compacto;
  - `campaign/runner-start.util.ts`.
- **Qué muestra, a 393×852:**
  - «Jugar» a 423–471 px, sin scroll;
  - el mapa de la zona («Bosque · zona 1 de 7»);
  - el siguiente **tema táctico**;
  - 2 chips de repaso, uno de un tema flojo y otro de uno dominado; abren la lección del tema;
  - la racha (desde 2 días) y la meta «resuelve 1 hoy»;
  - el ELO y las galletas, discretos.
- **Prólogo:** dura 8,9 s y se dejó igual.
- **E2E:** la línea de base visual `chess-runner-carrera.png` se regeneró (sin metros).

### B3 — Fondos por zona ✅ (2 rondas; r2: zonas 9/9/8/9/8/8/9, sin montañas 10)

- **Assets:** `runner_zones.py`, `export_runner_zones.py` (con `--check`), `preview_runner_zones.py` y `test_runner_zones.py` generan `assets/images/runner-zones/`: un `zones.json` y 28 PNG, 4 capas por zona.
  - La paleta sale de cada `map_zoneN.py` y la oscuridad va en aumento.
  - **La pradera no tiene montañas** (lo fija una prueba).
  - Va en una carpeta aparte para no tocar `runner/` ni su `--check`.
- **App:**
  - `RunnerCanvasComponent` elige la zona por capítulo (`runner-world.util.ts`, con la misma regla que el mapa);
  - la hora del día va encima como tinte;
  - carga perezosa (solo las 4 capas de la zona);
  - filo claro en el perrito y las piezas negras en las zonas oscuras;
  - las escenas de historia usan el fondo de su zona;
  - 16,7 ms de mediana por cuadro.
- **Flojo:**
  - el contraste del perrito en los capítulos de noche de las zonas 3–4;
  - la rampa entre los capítulos 8–14 es casi plana;
  - hay constantes copiadas a mano entre Python y TS.

### M1 — `monster_kit.py` ✅

Lo común sale de Nannukk al kit, y Nannukk queda **idéntico píxel a píxel** (lo fija `test_monster_kit.py`). Los 9 monstruos nuevos importan el kit.

### M2–M10 — Los nueve monstruos ✅ (2 rondas de auditoría cada uno, más los pulidos)

Cada uno tiene su `monster_<id>.py`, `pack_char_<id>_monstruo.py`, `test_monster_<id>.py` y `preview_monster_<id>.py`, y su fila en `EXPECTED_HEIGHT`. Todos llevan las 5 animaciones del contrato, `howl`, sus poses extra y el retrato de 32×32. Los perros no se tocaron.

| Monstruo | Qué es | Collar | Notas de la última auditoría | Lo flojo |
|---|---|---|---|---|
| Zack | yeti de nieve alto, ojo azul grande, `freeze` | `#ffd447` ❓ | 8/9/8/7/8/8/7/8/9 | algo de pingüino; legibilidad 7 |
| Kiana | cojín cobrizo con botón, `dig`/`sleep` | `#c98a9c` | 8/8/9/7/9/8/7/8/8 | puede leerse como hámster |
| Tony | hurón-peluche de dos patas, antenas en «V», `pounce`/`scared` | `#3d7be0` | 8/7/9/8/8/8/7/8/10; «no perro» 8 tras pulir | — |
| Romeo | monstruito-terrier, cuernito en espiral, `bark`/`brave` | `#e5483f` | 8/6/9/7/8/7/7/8/10; «no perro» 7,5 tras pulir | **aún puede parecer perrito** |
| Maryluna | monstruita orejuda diminuta, `listen`/`scared` | `#e8338a` ❓ | «no perro» **6,5** tras el pulido 3 (autonota) | **se lee como fenec/chihuahua/Eevee** |
| Tormenta | monstruito-torbellino con remolino frío, `spin`/`dizzy` | `#2a2a31` ❓ | 8/8/9/8/8/9/8/8/9 | cabeza grande; `spin` ruidoso |
| Chocolate | bufón expresivo de cejas canosas, `dash`/`stare` | `#7fd35a` + franja naranja | 8/8/9/8/8/8/8/8/9 | dientecito de pala (nada de colmillo) |
| Luna | «piraña con patas», cola de pez, `bite` | `#ea9ec4` | legibilidad 1× 7,5 y collar 8 tras el pulido 3 | **ocupa más que Maryluna** (581 contra 525 px) |
| NG (gatita) | calicó diminuta, cola en «?», `flip`/`curious` | `#b79be6` | 8/7/9/8/8/9/7/8/9 | `idle` a 0,74 de Zack |

**Último pulido (07:01–07:12)**, sin auditoría independiente porque era la última ronda permitida:
- **Maryluna:**
  - cuernitos con anillo berenjena, que se leen como nudos;
  - la punta de la oreja curvada 1 px;
  - las ondas de `listen` en el azul del aullido, que se ven sobre crema;
  - retrato con margen.
- **Luna:**
  - una costura entre la mandíbula y el collar (el rosa ya no parece lengua);
  - la cola grande solo al correr;
  - ojos de `hurt` en X;
  - orejas de 9 donde caben.

### M11 — Jefes y escudos de armas ✅ (3 rondas; r3: jefes 8/9/9/8/9/8; escudos 8/9/10/7)

- **Fichas:** `docs/personajes/jefes/` (`README.md` con la tabla y una ficha por animal).
- **Assets:** `boss_kit.py`, `boss_<animal>.py` ×6, `export_bosses.py` (con `--check`), `preview_bosses.py` y `test_boss_assets.py`. Salen a `assets/images/bosses/`: `bosses.json` y 48 PNG.
- **Los seis jefes:**
  - Ardilla, 100×84: cola en «?» y manopla de horno;
  - Conejo, 92×88: cuernitos de jackalope y delantal;
  - Mono, 104×80: rodillo en la cola;
  - Caballo, 96×88: cuernito de unicornio ❓ y pañuelo;
  - Elefante, 112×84: oreja enorme y mechones de mamut;
  - Tortuga, 112×76: caparazón-galleta de damero y gafas.
- **Animaciones:** `idle` 2, `throw` 3, `hurt` 2 y `defeated` 2, retrato de 48×48 y el proyectil.
- **Escudos:**
  - 64×72 y 32×36;
  - campo por zona, de verde claro a turquesa noche;
  - emblema con la cabeza del jefe;
  - reloj de arena que crece con el plan;
  - sin texto.
- **El Home y los `plan-icons` no se tocaron.**
- **Flojo:**
  - la cola del caballo en cuña y sin oreja;
  - 12–15 filas vacías arriba en el mono, el elefante y la tortuga;
  - los cuernitos del mono parecen orejitas de oso;
  - el escudo pequeño de la ardilla se parece a un zorro.

### M12 — `docs/personajes/NIVELES.md` ✅

- **Qué cubre:**
  - qué es cada punto del mapa;
  - el nivel por dentro: 3 ejercicios (5 en los jefes) son las llaves de las puertas, y hay una llave de repuesto 100 más fácil;
  - la generación por tramos con la semilla `zona:orden` + ronda + ejercicio, y cómo probarla;
  - los repasos con un ejemplo numérico y la regla «ELO de ahora»;
  - el ELO por tema en `RunnerCampaign` v3;
  - 30 temas recomendados;
  - riesgos.
- **Preguntas:** deja 11 ❓. Sin código.

### M13 — Ensamblado y prueba en vivo ✅

- **Laboratorio:** «20 de 20». Los 10 monstruos se ven a 3× con su pose extra sobre las zonas 1–7, sin cortes ni fondos (capturas 80–92).
- **Pantalla inicial:** vista en vivo (93–98).
- **Arreglado:** el lomo gris de Nannukk ya no se funde con la tarjeta del líder.

## Lo que NO se hizo

- **Lo que no salió del último pulido.** A Maryluna, los cuernitos 1 px más altos y la curva de oreja de 2 px rompían sus pruebas de pose. A Luna no se la pudo dejar por debajo de Maryluna en área.
- **Detalles del Laboratorio** (solo de desarrollo): los nombres se cortan a 2× y 3×.
- **Integrar los escudos y los jefes en el Home:** queda para ti, como se pidió.
- **La versión luminosa de Luna y NG:** sigue ❓ en su ficha.
- **La meta del día de 3 ejercicios:** pediría guardar un contador nuevo. Hoy es «resuelve 1».

## Lo que tienes que confirmar (supuestos y preguntas)

1. **Pantalla inicial para quien ya vio el prólogo pero aún no resolvió ninguno.** Hoy entra directo a la carrera (`ionViewWillEnter` solo muestra el inicio si `campaign.puzzles > 0`) y, si no toca nada, acaba en «Fin de la partida» a los ~6 s. Propuesta: mostrar la pantalla inicial también a quien ya vio el prólogo. No se cambió porque es una decisión de producto y hay pruebas que fijan lo de hoy.
2. **La tarjeta del poder nuevo sigue sola a los 7 s.** ¿Te vale? La lección del tema nuevo sigue esperando «Empezar» a propósito.
3. **Collares provisionales:**
   - Zack `#ffd447`: el estándar `#ffd23f` choca con el perro de Tormenta;
   - Maryluna `#e8338a`: la perra lleva `#ff6fb0`;
   - Tormenta negro `#2a2a31`.

   El resto va en la tabla de `README.md`.
4. **Escudos en el Home:** la propuesta del auditor es ponerlos **en lugar** del icono del plan, 64×72 a `w-8 h-9` con `pixelated`. ¿O al lado?
5. **Tamaño de los jefes** (≈1,3–1,6 veces Nannukk), el **cuernito de unicornio del caballo** y el diseño de los escudos: son propuestas.
6. **Poses extra y poderes de estrella** de cada ficha (`PODERES.md`): son propuestas 💡. Las reglas de los poderes sí son tuyas.
7. **Maryluna y Romeo** siguen siendo los que más «parecen perro» (6,5 y 7,5). ¿Prefieres que Maryluna se parezca menos a la perrita (orejas menos de fenec), o que siga así? Las 11 ❓ de `NIVELES.md` también esperan respuesta.

## Archivos (resumen)

- **App** (solo `features/chess-runner/**`, sus pruebas, `es.json`/`en.json`, el E2E del runner y `ARQUITECTURA.md`):
  - componentes nuevos `runner-start`, `runner-leader`, `runner-locker` y `runner-world-map`;
  - `utils/runner-timeout.util.ts`, `utils/runner-world.util.ts` y `campaign/runner-start.util.ts`;
  - cambios en la página, la historia, el lienzo, `scenery.ts`/`stage.ts`, `RunnerGame`/`RunnerSession`, `RunnerRecordService`, `RunnerSpritesService` y `pack-lab.util.ts`.
- **Assets nuevos:**
  - `assets/images/runner-zones/` y `assets/images/bosses/`;
  - en `assets/images/pack/`, 88 PNG de monstruos sin versionar (los 9 nuevos y los de Nannukk monstruo, que tampoco estaban en git), más el cambio en `pack.json`.
- **Generadores** (`tools/stream-assets/`): `monster_*.py`, `pack_char_*_monstruo.py`, `test_monster_*.py`, `preview_monster_*.py`, `monster_kit.py`, `boss_*.py`, `export_bosses.py`, `runner_zones.py`, `export_runner_zones.py` y sus pruebas y previas. Además, `map_paper.py`, `preview_map.py`, `test_map_assets.py` y `test_pack_assets.py`.
- **Docs:**
  - las fichas `docs/personajes/<id>-monstruo.md`, `jefes/`, `NIVELES.md` y `PODERES.md`;
  - `HISTORIA.md`, `README.md` y `ASSETS_SPEC.md`;
  - `docs/ARQUITECTURA.md` e `implementado/CHESS_RUNNER_FLOW.md`.
- **Fuera de la noche:** `.firebase/hosting…cache` y `assetPerros/` ya estaban en el working tree y no son de esta noche. Déjalos fuera de cualquier commit.
