# Jefes de zona (M11)

> Los seis jefes medios del Chess Runner, uno por plan de ChessColate y por zona del mapa ([`../HISTORIA.md`](../HISTORIA.md), «Mapa»).
> Eran **monstruos-animales amables y graciosos** (desde 2026-12-06 tienen **cara de jefe**: ver abajo) (las reglas de la manada: [`../nannukk-monstruo.md`](../nannukk-monstruo.md#reglas-de-diseño-de-los-monstruos-para-toda-la-manada)),
> más grandes que la manada, reconocibles como su animal, con **un giro de monstruo**, **una exageración** y **una pista del panadero sin explicarla**.
> Las piezas y los jefes **tiran cosas**, como en Mario. El jefe final, el **Rey de las Sombras**, es un búho con forma de rey de ajedrez
> ([ficha](./rey.md)): usa el mismo kit, con su zona 7 y tres animaciones más para la historia.
>
> **Leyenda:** ✅ decidido por Jheison · 💡 propuesta, por confirmar · ❓ abierto.

| Zona | Jefe | Plan (✅) | Exageración | Giro de monstruo (💡) | Tira (💡) | Pista del panadero (💡) | Campo del escudo |
|---|---|---|---|---|---|---|---|
| 1 Bosque | [Ardilla](./ardilla.md) | Bullet · 1 min | cola gigante en «?» | cuernitos romos | bellotas | manopla de horno de cuadros | verde hoja `#a8d860`, borde de oro |
| 2 Praderas | [Conejo](./conejo.md) | Blitz · 3 min | orejas larguísimas | astas de jackalope | zanahorias | delantal con batidor en el bolsillo | coral de amapola `#e88a68` |
| 3 Selva | [Mono](./mono.md) | Blitz+ · 5 min | brazos larguísimos | cola con manita, cuernitos romos | plátanos | rodillo de amasar en la cola | verde hondo `#3f9256` |
| 4 Cañón | [Caballo](./caballo.md) | Rápida · 10 min | cara larguísima | cuernito romo de unicornio, crin esponjosa | herraduras | pañuelo de panadero | tierra roja `#9a5040`, oro viejo |
| 5 Sabana | [Elefante](./elefante.md) | Rápida+ · 20 min | orejazas | mechones de lana de mamut | bolas de masa enharinadas | la masa | ocre apagado `#5c4e2e`, peltre |
| 6 Costa y pantano | [Tortuga](./tortuga.md) | Clásica · 30 min | caparazón enorme | caparazón de galleta de damero, gafas | conchas (pan dulce) | la galleta y las conchas | azul de noche `#1c3e50`, plata |
| 7 Guarida (final) | [Rey de las Sombras](./rey.md) (búho) | — (sin plan) | cejas enormes | forma de rey de ajedrez: corona con cruz, armiño, base | peones de sombra | miga de galleta en el pico | violeta casi negro `#2a1f40`, peltre violeta, coronita en vez de reloj |

## Cara de jefe y su equipo (✅ 2026-12-06)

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
  gafas redondas (la patineta con cohetes). El Rey ya tenía cara de jefe y no cambia.
- **Lo que tiran**, como en la batalla: el Elefante, una bola de agua (antes, de masa); la Tortuga, un caparazón verde (antes, una concha de
  pan dulce).

## Assets

Todo por código, determinista (`tools/stream-assets/`, como el resto): `boss_kit.py` (poses comunes, pies, ojos mareados, el escudo) +
`boss_<animal>.py` (uno por jefe) · `export_bosses.py` (escribe; `--check` compara píxel a píxel) · `preview_bosses.py` (→ `docs/local/preview/bosses.png`,
`bosses-1x.png`, `bosses-silueta.png`) · `test_boss_assets.py`.

Salida: `apps/chessColate/src/assets/images/bosses/` con `bosses.json` (por jefe: animal, zona, plan, minutos, celda, animaciones con cuadros y fps,
retrato, proyectil y escudos). **Los iconos de los planes (`plan-icons/`) no se tocan**: integrar los escudos en el Home es otro paso (de Jheison).

- **Sprite**: una celda por jefe, entre 1,3 y 1,6 veces la de Nannukk (70×56): ardilla 100×84 · conejo 92×88 · mono 104×80 · caballo 96×88 ·
  elefante 112×84 · tortuga 112×76; el Rey, el más grande, 120×104 (y además `fly`, `shush` y `happy`, ver su ficha). Miran a la derecha, pies en la última fila, contorno de 1 px (`#2a1c18`, nada de negro puro).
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

- ❓ **Nombres propios** de los jefes (hoy se llaman por su animal).
- ❓ Si son **lugartenientes** del Rey de las Sombras o animales a los que dejó **sin alegría** (`HISTORIA.md`, «El villano»): el `defeated`
  amable (sentado, mareado y sonriendo) sirve para las dos ideas; 💡 un cuadro `happy` al «devolverles el ánimo» si se elige la segunda.
- ❓ **Cómo entran en el Home** los escudos (¿sustituyen al icono del plan, van al lado, solo en los planes con el jefe vencido?). En la hoja de
  comparación (`bosses.png`, última columna) se ven junto al icono actual a 64 px.
- 💡 Las bolas de masa, las conchas y demás proyectiles **no hacen daño especial**: son los «proyectiles de las piezas» de `NIVELES.md` con otra
  forma (no cambian mecánicas).
