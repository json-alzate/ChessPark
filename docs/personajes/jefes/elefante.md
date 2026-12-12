# Splash, el elefante — jefe de la zona 5

> Ficha corta. Assets: `tools/stream-assets/boss_elefante.py` → `apps/chessColate/src/assets/images/bosses/` (ver [README](./README.md)).
> **Leyenda:** ✅ decidido · 💡 propuesta · ❓ abierto.

- **Nombre:** ✅ (2026-12-10) **Splash**, igual en todos los idiomas: el chapuzón de su bañera: su deseo de agua en la sabana seca. Antes era un nombre por idioma; se cambió para que sirva en cualquiera y siga siendo pegajoso.
- **Su deseo y el regalo de Antirex:** ✅ quería tener agua en la sabana seca; Antirex se lo cumplió con la **bañera con ruedas**, que nunca se vacía, con gorra de capitán y un **engranaje-núcleo** en el pecho que lo vuelve potente pero frío ([README](./README.md#los-regalos-del-antirrey)). Al vencerlo, el engranaje se rompe, recupera su color y devuelve la **masa madre**, que sella la bañera.
- **Animal + giro:** ✅ (2026-12-10, rediseño) elefante-monstruo grande, de pie y de tres cuartos (mira a la derecha), con el pecho
  hinchado de almirante y **armadura de hojalata** de Antirex (latón, remaches, vapor y el engranaje-núcleo). Debajo está el elefante
  entero: orejaza de abanico, trompa larga en «J» con arrugas (baja y sube como una manguera que apunta), colmillos cortos y romos, patas
  de columna con uñas claras y colita con borla. Se quitó la lana de mamut y la gorra de capitán del diseño anterior.
- **Exageración:** la **orejaza** de delante (casi tan grande como la cabeza; se abanica al respirar), a la izquierda de la cara: entre la
  oreja y el ojo quedan 4–5 px de gris (la «> <» y las espirales se ven enteras).
- **Armadura (✅ 2026-12-10):** pierde una pieza por golpe, en este orden (`ARMOR`):
  1. **`bicornio`**: sombrero de almirante puesto de lado a lado, de hojalata pavonada azul marino con galón de latón, escarapela-engranaje
     con el centro azul de vitral y una chimenea de latón que echa vapor como un penacho. Es lo que más cambia la silueta.
  2. **`boquilla`**: un anillo de latón en la bajada de la trompa, otro en la subida y, en la punta, una boquilla de manguera con su boca
     oscura y la palanca de la llave de paso: por ahí sale el agua en la batalla.
  3. **`charretera`**: la hombrera de almirante en el hombro de delante, de latón abombado con botón de hojalata y una cortina de flecos.
  4. **`core`**: el peto, una tapa de caldera de hojalata con borde de latón, remaches y el **engranaje-núcleo** que brilla naranja.
  Mientras lleva el engranaje es **gris frío** y las orejas, malva apagado; vencido (`defeated`, sin armadura) recupera el **gris cálido** y
  las orejas rosadas, y el engranaje roto queda en el suelo, delante de él.
- **Territorio:** 💡 sabana seca (zona 5). 💡 Su nivel: obstáculos enormes y pesados que piden saltar con tiempo.
- **Plan:** ✅ **Rápida+, 20 minutos**.
- **Qué tira / hace:** ✅ en su tira de lanzar, **bolas de masa** enharinadas (la pista del panadero); en la batalla, desde su **bañera con
  ruedas** (se dibuja en código, `rendering/boss-rides.ts`), **chorros de agua por la trompa**: su `projectile` es la bola de agua.
  ✅ 2026-12-10: el chorro alto es ahora un **torrente** a la altura de la cabeza (quieto o doble salto; un salto normal choca) y su bañera
  suelta **géiseres** que hierven y brotan (doble salto) o se desploman justo antes de llegar (quieto).
- **Pista del panadero:** 💡 la **masa** misma (y la harina que suelta).
- **Paleta:** piel fría `#8c95a4` (luz `#a8b0bd`/`#c2c9d4`, sombra `#646c7c`/`#4c5262`, barriga `#9ea6b4`), oreja por dentro `#b49cae`
  (`#8e7690`); piel cálida (vencido) `#a69c98` (luz `#bdb3ad`, sombra `#7c7270`) y oreja `#eaa8b0`; colmillos `#f6ecd6`, uñas `#efe6d2`;
  bicornio azul marino `#34405e` (reflejo `#4e5e84`); hojalata y latón, los de `boss_kit.TIN` (engranaje-núcleo naranja `#ff9a2a`);
  masa `#f6ead2`, agua `#5aaef0`. Escudo: campo ocre apagado `#5c4e2e` (la sabana al anochecer), borde de peltre (sombra `#7e7860`),
  reloj de 11 px.
- **Sprite:** celda 112×84 · `idle` 2 (la oreja se abre y la chimenea echa vapor) · `throw` 3 · `hurt` 2 · `defeated` 2, más `idle`,
  `throw` y `hurt` con 3, 2 y 1 piezas (`-a3`/`-a2`/`-a1`) y la tira de piezas sueltas · retrato 48×48 · cara del mapa de papel 20×20
  (`paper_face`: bicornio, orejazas, trompa con su anillo y su boquilla). Centro del cuerpo ≈ (47, 56) y de la cabeza ≈ (75, 30) en la
  celda; la boca de la boquilla, ≈ (103, 34) (sin boquilla, la punta de la trompa ≈ (103, 37)).
- Flojo: a escala de juego la boquilla es pequeña (se ve como un vasito dorado en la punta); la mano de delante, en reposo, queda
  algo escondida sobre el peto.
