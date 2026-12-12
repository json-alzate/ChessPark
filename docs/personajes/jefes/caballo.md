# Cataclop, el caballo — jefe de la zona 4

> Ficha corta. Assets: `tools/stream-assets/boss_caballo.py` → `apps/chessColate/src/assets/images/bosses/` (ver [README](./README.md)).
> **Leyenda:** ✅ decidido · 💡 propuesta · ❓ abierto.

- **Nombre:** ✅ (2026-12-10) **Cataclop**, igual en todos los idiomas: el galope de los cascos en los cómics (*cataclop*), con el traqueteo de su motor. Antes era un nombre por idioma; se cambió para que sirva en cualquiera y siga siendo pegajoso.
- **Su deseo y el regalo de Antirex:** ✅ quería galopar sin cansarse nunca; Antirex se lo cumplió con el **carruaje con motor** (se
  dibuja aparte, en `rendering/boss-rides.ts`), una **armadura de hojalata** y un **engranaje-núcleo** en el pecho que lo vuelve potente pero
  frío ([README](./README.md#los-regalos-del-antirrey)). Al vencerlo, el engranaje se rompe, recupera su color y devuelve el **pañuelo** de panadero.
- **Aspecto (rediseño, 2026-12-10):** 💡 un semental **castaño oscuro, casi negro**, de pie sobre dos patas, **de perfil y mirando a la
  derecha** con la cabeza y el cuello arqueado del **caballo del ajedrez**. Crin y cola de **marfil**, lucero blanco, hocico más claro,
  orejas de punta y calzas de marfil sobre los cascos herrados (como un caballo de tiro). Un solo ojo de jefe, con el párpado caído y la
  ceja que baja hacia delante. Resopla vapor por los ollares. Adiós a la chistera, al bigote y al cuernito de unicornio.
- **Armadura de hojalata** (latón, remaches, vapor): pierde **una pieza por golpe** y aguanta 4. `ARMOR`, en el orden en que se pierden:
  1. `hombrera`: la cúpula grande del brazo de lanzar, con dos láminas, un engranaje y una chimenea de latón que echa vapor (se ve en la
     silueta: al perderla, el hombro queda desnudo).
  2. `crinera`: cuatro placas solapadas que le tapan la crin a lo largo del cuello. Bajo ellas la crin no asoma; al perderlas, la crin de
     marfil se suelta de golpe (el cambio más grande de color y de silueta).
  3. `testera`: el chanfrón, de la nuca a la caña de la nariz, con un filo de latón y un **pincho corto de latón** hacia delante. Al
     perderla se le ve la cara: el lucero y el pelo oscuro.
  4. `core`: el peto redondo con el **engranaje-núcleo** que brilla naranja. En `defeated` ya no lo lleva: se sienta mareado (ojo en espiral,
     estrellitas y la lengua fuera), con las plantas herradas a la vista, y el engranaje cae **roto** al suelo, echando una bocanada de vapor.
- **Pista del panadero:** ✅ el **pañuelo** blanco con raya azul, anudado bajo la quijada (el pico cuelga por delante y el nudo asoma por la
  nuca). Con la hombrera puesta queda medio tapado; sin ella se ve entero.
- **Territorio:** 💡 llanura y cañón (zona 4). 💡 Su nivel: patrones de obstáculos en forma de **L**, como el salto de la pieza.
- **Plan:** ✅ **Rápida, 10 minutos**.
- **Qué tira / hace:** 💡 **herraduras de acero** (con clavos y un brillo; giran de lado); ❓ si las tira en L.
- **Paleta:** pelo `#5c3626` (luz `#7a4a32` y `#966044`, sombra `#3e2419`), hocico `#8a5c44` (belfo `#6a4232`), lucero `#fff4e4`, crin y
  cola de marfil `#f2e4c6` (luz `#fffaf0`, sombra `#c8ae86`), cascos `#3a302e`, pañuelo `#fbf6ee` con raya `#4a7ed0`. La armadura usa la
  hojalata común del kit (`boss_kit.TIN`): lata `#b8c4d0` (luz `#e4ecf4`, sombras `#94a2b2`, `#66748a` y `#3e4858`), latón `#e0b04a`
  (luz `#ffe08a`, sombra `#a8762a`), núcleo `#ff9a2a` y vapor `#eef4fa`. Escudo: campo tierra roja `#9a5040`, borde de oro viejo y reloj de 10 px.
- **Sprite:** celda 96×88 (sin cambios) · `idle` 2 · `throw` 3 · `hurt` 2 · `defeated` 2 · con 4 piezas (los archivos de siempre) y
  `idle`/`throw`/`hurt` con 3, 2 y 1 (`-a3`, `-a2`, `-a1`) · piezas sueltas en `boss-caballo-armor.png` (celdas de 28×28) · retrato 48×48
  (la cabeza con la testera, la crinera, el pañuelo y el borde del peto).
  - Dentro de la celda (con el contorno): el centro del cuerpo queda hacia **(45, 61)** y el de la cabeza (la mejilla) hacia **(56, 25)**;
    el hocico llega a x ≈ 84. El engranaje-núcleo, hacia **(49, 59)**, queda por encima de la fila 64: se ve sobre la caja del carruaje.
  - En el juego (×0,72 y volteado), la cola de marfil asoma por detrás, entre la caja y la chimenea del motor.
- **Escudo y mapa:** el emblema grande es la cabeza con la testera y la crinera sobre un **aro de latón**, como la base de la pieza. El
  pequeño y la cara del mapa de papel (`paper_face()`, 20×20) son la misma cabeza de **caballo del ajedrez** de perfil, con la testera, el
  pincho, la crin de marfil y el pañuelo. Cerrada, en tinta, se reconoce la silueta de la pieza.
