# Zip, la ardilla — jefa de la zona 1

> Ficha corta. Assets: `tools/stream-assets/boss_ardilla.py` → `apps/chessColate/src/assets/images/bosses/` (ver [README](./README.md)).
> **Leyenda:** ✅ decidido · 💡 propuesta · ❓ abierto.

- **Nombre:** ✅ (2026-12-10) **Zip**, igual en todos los idiomas: el «zip» de algo que pasa volando: su deseo de ser la más rápida. Antes era un nombre por idioma; se cambió para que sirva en cualquiera y siga siendo pegajoso.
- **Su deseo y el regalo de Antirex:** ✅ quería ser aún más rápida (ya era la del Bullet, pero quería más); Antirex se lo cumplió con la **bellotamóvil** y la vistió con su **armadura de hojalata**, con un **engranaje-núcleo** en el pecho que la vuelve potente pero fría ([README](./README.md#los-regalos-del-antirrey)). Al vencerla, el engranaje se rompe, recupera su color y devuelve la **manopla de horno** (el escudo térmico de la bellotamóvil).
- **Aspecto (💡 rediseño 2026-12-10):** una **ardilla roja piloto de carreras**, pícara y con prisa, con armadura de hojalata de Antirex
  (latón, remaches, vapor). Lo que la hace ardilla se ve siempre, con o sin armadura: la **cola en penacho** que sube pegada a la espalda
  y en lo alto **se riza hacia atrás** (ya no la «?» que se enroscaba sobre la cabeza), los **mechones largos de las orejas**, las
  **paletas** blancas y los mofletes crema. Mira a la derecha con ojos de jefa (ceja baja) y una sonrisa torcida de lista. Lleva siempre
  las **gafas de aviadora** (sobre el casco o, sin él, en la frente) y la **manopla de horno** de cuadros en la mano de lanzar.
- **Armadura (✅ 4 piezas, una por golpe; `ARMOR`, en el orden en que se pierden):**
  1. `casco` — casco de hojalata **en punta de bala** (de ahí su nombre), con la punta y el aro de latón y una costura de remaches; las
     orejas asoman por dos ranuras. Al perderlo aparecen la cabeza naranja y las orejas enteras.
  2. `cola` — **tres aros de lata** que blindan la cola por la parte que sube (la punta rizada queda fuera). Sin ellos, la cola es todo pelo.
  3. `hombrera` — la del brazo de lanzar: cúpula de lata con ribete y punta de latón, una lámina debajo y un engranaje que gira.
  4. `core` — el **peto** en escudo con gola de latón y el **engranaje-núcleo** naranja en medio; suelta vapor por la espalda al respirar.
     Es lo último que se rompe: vencida (`defeated`) se sienta mareada, sin armadura, y el engranaje roto queda a sus pies.
  Debajo de cada pieza está la ardilla entera (sin huecos). Las piezas sueltas (`armor_piece`) son las que salen volando en la tarjeta del golpe.
- **Territorio:** 💡 el bosque de árboles altos y nogales (zona 1, la más clara).
- **Plan:** ✅ **Bullet, 1 minuto** — la más rápida. 💡 Su nivel: poco tiempo y obstáculos que llegan seguidos.
- **Qué tira / hace:** 💡 **bellotas con sombrerito de latón** (tecnología de Antirex), muchas y deprisa. Al soltar (`throw[1]`) el puño va
  más bajo que la boca abierta. ✅ 2026-12-10: en la batalla la bellota cae con su sombra y **rueda sin botar**.
- **Pista del panadero:** 💡 la **manopla de horno** de vichy (cuadros 2×2 rojo y crema), con el puño blanco abajo y el pulgar al lado.
- **Paleta:** pelo rojizo `#c8582a` (luz `#e47c42`, sombra `#8e3a1c`, mechones `#5e2412`), cola `#d0662e` con luz `#f4a05c` y sombra
  `#963e1c`, crema `#fbe6c0`, manopla `#e5483f`, bellota `#b8783a`. Hojalata y latón, los del kit (`boss_kit.TIN`): lata `#b8c4d0`
  (luz `#e4ecf4`, sombra `#94a2b2`/`#66748a`, hondo `#3e4858`), latón `#e0b04a` (luz `#ffe08a`, sombra `#a8762a`), núcleo `#ff9a2a`.
  Escudo: campo verde hoja `#a8d860`, borde de oro, reloj de 6 px (el más pequeño).
- **Sprite:** celda 100×84 · `idle` 2 · `throw` 3 · `hurt` 2 (con 4, 3, 2 y 1 piezas) · `defeated` 2 (sentada, ojos en espiral, sin
  armadura) · tira de piezas 4×(28×28) · retrato 48×48 · escudos con la cabeza con casco (grande) y su **cara del mapa de papel**
  (`paper_face`, 20×20: casco en punta, mechones, gafas, paletas y la cola en penacho a la derecha) en el pequeño.
- **En la bellotamóvil:** el cuerpo queda centrado hacia (55, 61) de la celda y la cabeza hacia (65, 34); el carrito tapa las ~15 filas de
  abajo (pies y barriga), así que las cuatro piezas van de cintura para arriba y se ven en el juego (×0,72, volteada). El banderín del
  carrito queda detrás de la cola, y el engranaje roto del `defeated`, en la esquina de abajo, detrás de la caja.
