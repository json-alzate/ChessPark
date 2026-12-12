# Jefes de zona (M11)

> Los seis jefes medios del Chess Runner, uno por plan de ChessColate y por zona del mapa ([`../HISTORIA.md`](../HISTORIA.md), «Mapa»).
> Son animales con **cara de jefe** y, desde el 2026-12-10, **armadura y máquinas de hojalata** de Antirex (ver [Rediseño de hojalata](#rediseño-de-hojalata-la-armadura-que-se-cae--2026-12-10)) (las reglas de la manada: [`../nannukk-monstruo.md`](../nannukk-monstruo.md#reglas-de-diseño-de-los-monstruos-para-toda-la-manada)),
> más grandes que la manada, reconocibles como su animal, con **un giro de monstruo**, **una exageración** y **una pista del panadero sin explicarla**.
> Las piezas y los jefes **tiran cosas**, como en Mario. El jefe final, el **Antirex**, es un caballero de hojalata con cuernos, un autómata
> ajedrecista ([ficha](./rey.md)): usa el mismo kit, con su zona 7 y tres animaciones más para la historia. Él les dio a los seis su tecnología
> (ver [Los regalos de Antirex](#los-regalos-del-antirrey)).
>
> **Leyenda:** ✅ decidido por Jheison · 💡 propuesta, por confirmar · ❓ abierto.

| Zona | Jefe | Plan (✅) | Exageración | Armadura de hojalata, en el orden en que la pierde (✅ 2026-12-10) | Tira | Pista del panadero | Campo del escudo |
|---|---|---|---|---|---|---|---|
| 1 Bosque | [Zip](./ardilla.md) (ardilla roja piloto) | Bullet · 1 min | cola en penacho que sube por la espalda | casco en punta de bala → aros de la cola → hombrera con engranaje → peto | bellotas con sombrerito de latón | manopla de horno de cuadros | verde hoja `#a8d860`, borde de oro |
| 2 Praderas | [Boing](./conejo.md) (liebre caramelo) | Blitz · 3 min | orejas larguísimas y pies enormes | orejeras → guantelete con muelle → botas de muelle → peto | zanahorias | el delantal azul | coral de amapola `#e88a68` |
| 3 Selva | [Barbanana](./mono.md) (mono pirata) | Blitz+ · 5 min | cola larga en espiral con manita | tricornio → parche-catalejo → brazo con garfio → peto con chimenea | plátanos | el rodillo, en la cola al vencerlo | verde hondo `#3f9256` |
| 4 Cañón | [Cataclop](./caballo.md) (caballo castaño, de pie) | Rápida · 10 min | cuello y cabeza de caballo de ajedrez | hombrera con chimenea → crinera → testera → peto | herraduras de acero | el pañuelo, atado al cuello | tierra roja `#9a5040`, oro viejo |
| 5 Sabana | [Splash](./elefante.md) (elefante gris frío) | Rápida+ · 20 min | orejaza de abanico y trompa en «J» | bicornio → boquilla de la trompa → charretera → peto de caldera | bolas de masa (y agua por la trompa) | la masa | ocre apagado `#5c4e2e`, peltre |
| 6 Costa y pantano | [Nitro](./tortuga.md) (tortuga de tierra, de perfil) | Clásica · 30 min | caparazón alto en cúpula | propulsores → placas del caparazón → casco de piloto → peto | caparazones | el molde de galletas | azul de noche `#1c3e50`, plata |
| 7 Castillo-taller (final) | [Antirex](./rey.md) (autómata) | — (sin plan) | cuernos de latón | caballero de hojalata con silueta de rey de ajedrez: visor de vitral, tablero-cerebro, llave de cuerda | peones de hojalata a cuerda | lo construyó el panadero | gris pizarra de forja `#2e3440`, latón, coronita en vez de reloj |

## Los regalos de Antirex (✅ 2026-12-09)

Los seis no son malos: **aceptaron un regalo** de Antirex porque les cumplía su deseo. Cada uno recibió **un cacharro** (el que lleva en la
batalla, `rendering/boss-rides.ts`) y un **engranaje-núcleo** en el pecho, hecho con una herramienta del panadero (por eso la llevan como
«pista»): los hace potentes pero fríos, y de ahí su cara de jefe. Al vencerlos, **el engranaje se rompe**, se sientan mareados (`defeated`),
recuperan su color y devuelven la herramienta (`CHESS_RUNNER.bossFight.tool.*`). Es un rescate, no un castigo.

| Jefe | Su deseo | El cacharro | La herramienta que devuelve |
|---|---|---|---|
| **Zip** (ardilla) | ser aún más rápida | la bellotamóvil | la manopla de horno |
| **Boing** (conejo) | saltar más alto que nadie | el pogo | el delantal |
| **Barbanana** (mono) | ser pirata | la platanoneta | el rodillo |
| **Cataclop** (caballo) | galopar sin cansarse nunca | el carruaje con motor | el pañuelo |
| **Splash** (elefante) | tener agua en la sabana seca | la bañera con ruedas | la masa madre |
| **Nitro** (tortuga) | no volver a ser la más lenta | la patineta con cohetes | el molde de galletas |

Los nombres (✅ 2026-12-10) son **los mismos en todos los idiomas** y **pegajosos**: casi todos, el sonido de su máquina o de su deseo
(**Zip**, **Boing**, **Cataclop**, **Splash**, **Nitro**), y **Barbanana**, un juego de palabras que se entiende igual en español,
inglés o portugués; el jefe final, **Antirex** («anti» + *rex*, rey en latín). Cortos, sin artículo ni título que traducir, fáciles de
decir para un niño de cualquier país. Salen en la batalla y en las tarjetas (`CHESS_RUNNER.bossFight.name.*`, el mismo valor en
`es.json` y `en.json`). Sustituyen a los de un nombre por idioma (Bala/Bullet, Resorte/Springs, Don Galope/Sir Gallop, el Almirante
Trompa/Admiral Trunk, el Antirrey/the Anti-King).

## Rediseño de hojalata: la armadura que se cae (✅ 2026-12-10)

> «Modifica los jefes para que utilicen maquinaria de hojalata y con cada golpe le tira un pedazo de armadura, modifica también el diseño de
> los jefes como tal, la tortuga no me gusta […] pero debe seguir siendo los mismos animales, por aquello de los planes de chesscolate.»

- Los seis se **rediseñaron por completo** (mismo animal, misma zona, plan y celda): cada ficha cuenta su aspecto nuevo.
- Todos llevan **armadura de hojalata de Antirex**: **4 piezas** (`ARMOR` en `boss_<animal>.py`, en el orden en que se pierden). La última
  es siempre `core`, el peto con el **engranaje-núcleo** que brilla naranja (`boss_kit.core`). La batalla pide 4 golpes (`EXAM_PASS_MARK`):
  **cada golpe le arranca una pieza** y el último le rompe el engranaje; vencido (`defeated`), sin armadura y con el engranaje roto en el suelo.
- El kit común (`boss_kit.py`, sección «armadura de hojalata»): la paleta `TIN`, `plate`, `rivet`, `gear`, `core`, `puff`, `worn` y
  `armored_animations`. El exportador saca `idle`/`throw`/`hurt` con 4 piezas (los archivos de siempre) y con 3, 2 y 1
  (`boss-<id>-<anim>-a<n>.png`), y las piezas sueltas en una tira de celdas de 28×28 (`boss-<id>-armor.png`). En `bosses.json` van en
  `armor` (`order`, `file`, `levels`).
- En el juego: en la carrera el jefe sale con las piezas que le quedan (`RunnerCanvasComponent [bossArmor]`); en la tarjeta del golpe
  (`bossHit`) encaja el golpe ya sin la pieza, y la pieza sale volando, da vueltas y cae, con un «clang» de lata (`clang`).
- **Los cacharros también son de hojalata** (`rendering/boss-rides.ts`): placas remachadas, latón, engranajes que giran, chimeneas con vapor.
  Antirex ya no va en alfombra: flota en una plataforma de hojalata sobre dos chorros de vapor.
- Su cara del mapa de papel la dibuja cada jefe en su módulo (`paper_face()`; `map_paper.FACES` la usa si existe).

## Cara de jefe y su equipo (✅ 2026-12-06, sustituido por el rediseño de hojalata)

> «Rehaz también los jefes como tal, que sigan siendo los mismos animales pero que se vean diferente, más acordes a lo que se ha hecho y que
> se vean como jefes realmente.»

Siguen siendo los mismos animales (cuerpo, exageración, giro de monstruo y pista del panadero), pero ya **no son tiernos**:
- **Ojos de jefe** (`boss_kit.mean_eye`, por `eye_pair` en el estado `open`): claros, con la pupila pequeña mirando hacia dentro, el párpado
  caído en diagonal hacia la nariz y una ceja gruesa que baja al centro. El choque, el mareo y el contento siguen como los de la manada.
- **Sin colorete** (el `blush` de cada uno va del color de su moflete).
- **Su equipo de piloto**, a juego con el cacharro en el que corre en la batalla (`rendering/boss-rides.ts` en la app): la Ardilla, gafas
  de aviadora en la frente (la bellotamóvil); el Conejo, antifaz de bandido (el pogo); el Mono, pañuelo pirata rojo con lunares y un diente de
  oro (la platanoneta); el Caballo, chistera de cochero con el cuernito atravesándola y bigote de manubrio (el carruaje con motor); el
  Elefante, gorra de capitán con ancla (la bañera con ruedas); la Tortuga, casco de carreras rojo con las gafas subidas, en vez de sus
  gafas redondas (la patineta con cohetes). Antirex es una máquina: su «cara» es el visor de vitral.
- **Lo que tiran**, como en la batalla: el Elefante, una bola de agua (antes, de masa); la Tortuga, un caparazón verde (antes, una concha de
  pan dulce).

## Assets

Todo por código, determinista (`tools/stream-assets/`, como el resto): `boss_kit.py` (poses comunes, pies, ojos mareados, el escudo) +
`boss_<animal>.py` (uno por jefe) · `export_bosses.py` (escribe; `--check` compara píxel a píxel) · `preview_bosses.py` (→ `docs/local/preview/bosses.png`,
`bosses-1x.png`, `bosses-silueta.png`) · `test_boss_assets.py`.

Salida: `apps/chessColate/src/assets/images/bosses/` con `bosses.json` (por jefe: animal, zona, plan, minutos, celda, animaciones con cuadros y fps,
retrato, proyectil y escudos). **Los iconos de los planes (`plan-icons/`) no se tocan**: integrar los escudos en el Home es otro paso (de Jheison).

- **Sprite**: una celda por jefe, entre 1,3 y 1,6 veces la de Nannukk (70×56): ardilla 100×84 · conejo 92×88 · mono 104×80 · caballo 96×88 ·
  elefante 112×84 · tortuga 112×76; Antirex, el más grande, 120×104 (y además `fly`, `shush` y `happy`, ver su ficha). Miran a la derecha, pies en la última fila, contorno de 1 px (`#2a1c18`, nada de negro puro).
- **Animaciones** (las mismas poses para todos, `boss_kit.animations`): `idle` 2 cuadros a 3 fps (respira) · `throw` 3 a 8 fps (prepara con el
  proyectil en la mano, lo suelta delante de la mano y por debajo de la cara —nunca delante de la boca—, sale volando
  hacia delante a la altura de la mano con las rayitas de velocidad por detrás del jefe) · `hurt` 2 a 8 fps (ojos «> <», estrellitas, gotita) · `defeated` 2 a 4 fps
  (**sentado y mareado**, ojos en espiral de 7×7 —la misma en los dos ojos— y estrellas que dan vueltas: nunca muerto). Nada toca la fila 0 de la
  celda (orejas, colas y estrellitas caben enteras).
- **Retrato** 48×48 (busto) y **proyectil** suelto (2 cuadros que giran, 11 a 15 px con el contorno) para el juego.
- **Escudo de armas** `crest-<animal>.png` **64×72** y `crest-<animal>-sm.png` **32×36**: escudo de punta con contorno, bordura de metal
  (con remaches y, en el grande, **tres almenas de torre** encima), campo del color de la zona con un **damero sutil** (el ajedrez) y el **emblema**: en el
  grande, la cabeza del jefe tal como es en el sprite; en el pequeño, **la misma cara del mapa de papel** (`map_paper.face_<animal>`), que ya
  se lee a 20 px, salvo el **caballo** (cabeza de perfil: de frente parecía una cerradura) y la **tortuga** (de perfil, con la cúpula de
  damero: de frente parecía una rana). Un halo claro de 1 px despega el emblema del campo y el emblema se recorta al campo (nunca pisa la
  bordura). **Carga:** un **reloj de arena** en la punta, más grande cuanto más
  lento el plan (6 a 13 px de alto en el grande; 4 a 7 en el pequeño). El campo va **de claro y cálido (1) a oscuro y frío (6)**, en escalones de
  luminosidad claros (`#a8d860` · `#e88a68` · `#3f9256` · `#9a5040` · `#5c4e2e` · `#1c3e50`), y el metal
  se enfría con él: oro → oro viejo → bronce → peltre → plata. Sin texto, sin marcas, sin logos.

## Estado

- **3 rondas de corrección** (r1, r2 con auditor, r3). Lo flojo: la cola del caballo en cuña lisa y sin oreja; celdas de mono, elefante y
  tortuga con 12–15 filas vacías arriba; la ardilla pequeña a 1× aún puede leerse como zorro y el reloj de 4 px como barril; en el
  `defeated` del conejo las estrellitas caen sobre las orejas rosas; los cuernitos del mono pueden leerse como orejitas de gato.

## Abierto

- ✅ **Nombres propios** y **por qué trabajan para Antirex**: ver [Los regalos de Antirex](#los-regalos-del-antirrey). 💡 Un cuadro
  `happy` para cuando se les rompe el engranaje y recuperan el color.
- ❓ **Cómo entran en el Home** los escudos (¿sustituyen al icono del plan, van al lado, solo en los planes con el jefe vencido?). En la hoja de
  comparación (`bosses.png`, última columna) se ven junto al icono actual a 64 px.
- 💡 Las bolas de masa, las conchas y demás proyectiles **no hacen daño especial**: son los «proyectiles de las piezas» de `NIVELES.md` con otra
  forma (no cambian mecánicas).
