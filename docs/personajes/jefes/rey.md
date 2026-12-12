# Antirex — jefe final (zona 7, el castillo-taller)

> Ficha corta. Assets: `tools/stream-assets/boss_rey.py` → `apps/chessColate/src/assets/images/bosses/` (`boss-rey-*`, `crest-rey*`;
> ver [README](./README.md)). El id sigue siendo `rey` (la app lo usa así). **Leyenda:** ✅ decidido · 💡 propuesta · ❓ abierto.

- **Quién es:** ✅ (Jheison, 2026-12-09) un **caballero de hojalata con cuernos**: un autómata ajedrecista de «tecnología medieval»,
  como si la Edad Media hubiera inventado la computadora. ✅ **Lo construyó el panadero** hace años, como rival para practicar, y cuando
  descubrió que jugar con su manada y entre galletas era mejor, **lo guardó en el sótano**. ✅ **Es una máquina de verdad: no hay nadie
  dentro.** Nombre: ✅ (2026-12-10) **Antirex**, igual en todos los idiomas: «anti» + *rex* (rey en latín, el del T. rex), el que va contra el rey del ajedrez (antes, «Antirrey» / *the Anti-King*); 💡 «el Rey de Hojalata» queda como apodo opcional.
- **Su motivo:** se despertó convencido de que el ajedrez es solo cálculo y de que la alegría es un error de cómputo. Su lógica, equivocada
  pero clara: «si me dejaron por la alegría, la alegría es el problema». Por eso se lleva al panadero: para que juegue solo contra él, sin risas.
  Su referencia real es el **Turco mecánico** (1770), el autómata que jugaba al ajedrez en las cortes de Europa.
- **Cómo se ve:** armadura de remaches y **cuernos curvos de latón** en el yelmo. La silueta es la del rey de ajedrez (yelmo alto con un aro de
  corona, gola como el collarín de la pieza y una falda de placas que se abre como la base), con cuernos en vez de cruz. Lo «de computadora»:
  - la **rendija del yelmo brilla como un vitral**: ámbar cuando calcula, **roja** cuando manda callar y cálida cuando por fin se ríe;
  - en el pecho, su **tablero-cerebro**: un tablerito de 4×4 con cuentas que se mueven solas, como un ábaco;
  - un **engranaje** en la hombrera, la **llave de cuerda** a la espalda y bocanadas de **vapor**.
- **Carácter:** frío y exacto; no habla (tic-tac, globos con engranajes y números). En vez de decir «¡shhh!», levanta la mano de hierro y el visor
  se pone rojo. Impone, pero nunca da miedo.
- **Qué tira / hace:** ✅ **peones de hojalata a cuerda** (con dos ojitos ámbar y su llavecita): su ejército. Dos de ellos se llevan la lata con
  Luna y NG en el prólogo (Choco salta a tiempo).
- **Lo que les dio a los jefes:** a cada uno de los seis animales le cumplió un deseo con un **cacharro** y le instaló en el pecho un
  **engranaje-núcleo** hecho con una herramienta del panadero: lo hace potente pero frío (por eso tienen cara de jefe). Ver el
  [README](./README.md#los-regalos-del-antirrey).
- **Las latas-jaula:** encierra a la manada en **latas de galletas** de la panadería convertidas en cárceles, con una **ranura**: se abren
  echándoles galletas, como una máquina expendedora (`rendering/stage.ts`, `drawShadowCage`).
- **Paleta:** hojalata `#b8c4d0` (luz `#e4ecf4`, medio `#94a2b2`, sombra `#66748a`, hondo `#3e4858`), latón `#e0b04a` (luz `#ffe08a`, sombra
  `#a8762a`), rendija `#262434`, vitral ámbar `#ffb43a`, rojo `#ff4a3a` y cálido `#ffc878`, gema `#4ad0ff`, tablero-cerebro `#f2e6c8` y
  `#7a5232`, vapor `#eef4fa`. Escudo: campo **gris pizarra de forja** `#2e3440`, borde de **latón** y, en vez del reloj de arena (no tiene
  plan), una **coronita**.
- **Sprite:** celda **120×104** (el más grande) · las cuatro de todos los jefes: `idle` 2 a 3 fps · `throw` 3 a 8 fps · `hurt` 2 a 8 fps ·
  `defeated` 2 a 4 fps (sentado y trabado, soltando vapor) · y tres suyas para la historia: **`fly` 4** a 8 fps (de frente, con **chorros de
  vapor en las botas** y los brazos abiertos para agarrar) · **`shush` 2** a 3 fps (la mano de hierro en alto y el **visor en rojo**) ·
  **`happy` 2** a 4 fps (visor cálido, riéndose con una galleta). Retrato 48×48. Revisión: `docs/local/antirrey/hoja-final.png`.
- ✅ La parada del mapa de papel (`paper-stop-rey-*`, `map_paper.face_rey`) y el nodo del mapa por zonas (`map_nodes.king`, `map-node-king-*`)
  ya son el yelmo con cuernos.
- **En el prólogo** (`story/prologue.ts`): baja entre relámpagos con chorros de vapor, manda callar, se lleva al panadero y el frasco y deja caer
  las latas sobre la manada (sonido `gears`: engranajes y un resoplido de vapor).
- ❓ El fondo del mapa de la zona 7 sigue siendo violeta (de cuando era la guarida de las sombras): 💡 pasarlo a humo de forja.
- ❓ Si la carrera de Antirex (`7:9`) lo enseña en pantalla más allá de la batalla.
