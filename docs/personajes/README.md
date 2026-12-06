# Personajes del Chess Runner

La manada del Chess Runner: mascotas reales convertidas en personajes jugables, cada una con su collar, su personalidad,
su poder y sus habilidades. Este espacio es la **fuente de verdad** de quiénes son: de aquí salen los sprites
(`tools/stream-assets/`), los textos del juego y la historia.

> **Cómo se usa.** Cada personaje tiene su ficha (`<nombre>.md`, copiando [PLANTILLA.md](./PLANTILLA.md)). Lo que está en la
> ficha manda; lo que falte se marca `❓` y se pregunta antes de dibujarlo o programarlo. La historia, el mapa y la
> jugabilidad van en [HISTORIA.md](./HISTORIA.md).

## La manada

| Personaje | Qué es | Collar | Tamaño | Ficha | Sprites |
|---|---|---|---|---|---|
| **Chocolate** («Choco» en el juego) | Perro marrón oscuro, el más divertido; persigue gatos (hoy el único del juego) | verde con franja naranja (el del juego) | M (referencia) | [chocolate-monstruo.md](./chocolate-monstruo.md) | ✅ versión minimalista (2026-11-03); ✅ en el juego como perrito |
| **Nannukk** | Alaskan malamute | rosa cálido (Jheison) | XL | [nannukk.md](./nannukk.md) | 🧪 prueba |
| Kiana | Husky cobriza y blanca; serenísima y dormilona | rosado (distinto del de Nannukk, Jheison) | L | [kiana-monstruo.md](./kiana-monstruo.md) | ✅ versión minimalista (2026-11-03) |
| Romeo | Perrito canela de pelo áspero, orejitas torcidas; muy valiente, adora a Nannukk | rojo (Jheison) | S–M | [romeo-monstruo.md](./romeo-monstruo.md) | ✅ versión minimalista (2026-11-21) |
| Luna | Chihuahua beige, una «piraña» feroz; se rescata y **en un punto de la historia se va** (murió de vejez) | rosado suave (Jheison) | S | [luna-monstruo.md](./luna-monstruo.md) | ✅ versión minimalista (2026-11-21) |
| Maryluna | Perrita crema de pelo hirsuto; destaca por sus orejas y la asustan los truenos | rosado fucsia (Jheison) | S | [maryluna-monstruo.md](./maryluna-monstruo.md) | ✅ versión minimalista (2026-11-21) |
| Tony | Perro negro de pecho blanco; valiente, cazador y escapista; lo asustan los fuegos artificiales | azul (Jheison) | M | [tony-monstruo.md](./tony-monstruo.md) | ✅ versión minimalista (2026-11-21) |
| Tormenta | Perrita canela, «una locura», como el diablo de Tasmania | negro (Jheison) | M | [tormenta-monstruo.md](./tormenta-monstruo.md) | ✅ versión minimalista (2026-11-21) |
| Zack | Husky negro y blanco con un ojo azul; el señor sereno de la manada | amarillo (Jheison) | L | [zack-monstruo.md](./zack-monstruo.md) | ✅ versión minimalista (2026-11-03) |
| La gatita (**NG**) | Gatita calicó, muy curiosa, saltarina y ágil; se rescata y **en un punto de la historia se va** (la atropelló un carro) | morado (Jheison) | S | [gatita-monstruo.md](./gatita-monstruo.md) | ✅ versión minimalista (2026-11-21) |

Los nombres de Kiana a Zack son los de los zips de fotos; se corrigen aquí si alguno no corresponde. **Chocolate pasa a ser
un personaje más de la manada**: su ficha se escribe como las demás.

## Lo que comparten todos los monstruos

- ✅ **Todos aúllan**: cuando están juntos y cuando uno se separa; **Nannukk y Zack** suelen iniciar los aullidos y **Romeo** reacciona a Nannukk
  (ver [El aullido de la manada](./HISTORIA.md#el-aullido-de-la-manada)). Cada uno necesita un sprite `howl` (cabeza arriba, boca en «O»); ❓ cuándo se oye en el juego (ideas: al empezar una partida, al rescatar a otro, al ganar).
- **Adorno del color de su collar**, al cuello y visible en todas las poses (ver la tabla de abajo). Solo el color, sin marcas.
- ✅ **El salto de cada uno se ve según su personalidad y todos son diferentes** (solo animación): ver [SALTOS.md](./SALTOS.md).
- **Una sola exageración** por personaje y **silueta distinta** de los demás (los de la misma talla se distinguen por ella).
- **Un poder de estrella** (solo cuando coge la estrella, sin tocar las mecánicas y dando extras como galletas): ver [PODERES.md](./PODERES.md).
- **Miedos por ruido** (Maryluna con los truenos, Tony con los cohetes) solo de personalidad y de escenas, sin cambiar reglas.

## Estilo simple (reforma del 2026-12-06)

✅ Jheison pidió **monstruos más simples**: en pixel art, con tantas cosas (pelitos, cuernos, manchas, chapas, cejas, sombras), se veían saturados y
poco definidos, y además **en la tienda se les compran accesorios deportivos** (✅ es un runner: muchas zapatillas, bandas de sudor para la
frente y cosas así), que necesitan un cuerpo limpio. Desde entonces los diez salen de
una **plantilla común** (`tools/stream-assets/monster_simple.py`, un archivo `monster_<nombre>_simple.py` por monstruo):

- **Una sola masa** (bolita, huevo o almohada) con **un solo tono de sombra** abajo y, como mucho, una mancha clara (hocico, cara o pecho).
- **Ojos de punto** con un brillo, **boca pequeña**, bracitos y patitas cortos.
- **El collar**, una banda plana de su color, sin chapa: siempre visible (y fácil de tapar con un pañuelo o un traje).
- **Un solo rasgo** por personaje, el que lo distingue de un vistazo (ver *Estado de los sprites* en cada ficha).
- **Nada en lo alto de la cabeza** (adiós cuernos).
- **Pensados para los accesorios deportivos** (2026-12-06): **pies con forma de zapatilla** (talón y puntera hacia delante, 3–4 filas a la
  vista), una **franja limpia en la frente** para la banda de sudor (`band` de cada monstruo: filas bajo lo alto de la cabeza, sin tapar ojos
  ni cejas) y **manos que dejan ver la muñeca**. Cada animación trae una **tira de partes** que marca esos píxeles, y la app pinta encima
  zapatillas, bandas y muñequeras (ver [ASSETS_SPEC.md](./ASSETS_SPEC.md) y la tienda en `docs/ARQUITECTURA.md`). Vista previa con los
  conjuntos puestos: `tools/stream-assets/preview_outfits.py`.

Las animaciones y sus cuadros son los mismos de antes; las celdas crecieron 1–2 px de alto en algunos (las patitas más altas para las zapatillas; Kiana y Zack conservan los 47 de alto para correr sin reducirse). Las versiones minimalistas (`monster_*_min.py`) siguen en el repo y en git, pero ya no se exportan.
❓ Las caritas del mapa (`pack_markers.py`, 12×12) no cambiaron: Zack y Nannukk aún llevan sus cuernitos ahí.

## Collares de la manada

Cada monstruo lleva un **adorno al cuello del color del collar de su perro** (solo el color, sin logos). Jheison no tiene los tonos exactos: da el color y yo pongo un **tono estándar**; los rosas salen de las
fotos (con poca luz y collares finos o tapados por el pelo). Se corrigen cuando dé los exactos. Hay **cuatro rosas**, así que se
distinguen por saturación y luminosidad, no por el matiz:

| Personaje | Color (Jheison) | Tono estándar | De dónde sale |
|---|---|---|---|
| Nannukk | rosa cálido | `#ee6f86` | provisional: su collar no se ve en las fotos |
| Maryluna | rosado **fucsia** (con una pieza negra) | `#e8338a` | su collar de las fotos, el más saturado |
| Luna | rosado **suave** | `#ea9ec4` | su collar no se ve; se tomó el rosa de su cama de las fotos |
| Kiana | rosa **antiguo** (apagado) | `#c98a9c` | su collar fino de las fotos |
| Tony | azul | `#3d7be0` | estándar (Jheison no dio el tono) |
| Zack | amarillo | `#ffd23f` | estándar |
| Tormenta | negro | `#2a2a31` | estándar (no negro puro) |
| Romeo | rojo | `#e5483f` | estándar |
| La gatita | morado (moradito) | `#b79be6` | estándar: no hay collar en su foto |
| Chocolate | verde con franja naranja (el del juego) | `#7fd35a` y `#f0903c` | el que ya tiene en el juego |

⚠️ Azules cercanos: Tony (azul) y, según el color final, Luna o la gatita si se acercaran al azul. Se revisa al ver todos juntos.

## Reglas de tamaño

Todos comparten escala y se respetan las proporciones entre ellos, pero **tienen que verse bien en la carrera**: saltar las
piezas, esquivar y leerse de lejos en un móvil.

- **Escala común:** 1 px del sprite = 1 px lógico; la app lo amplía por un número entero (nada de fracciones).
- **Chocolate es la medida:** su cuadro es de **52×40**. Los demás se miden contra él.
- **Cuatro tallas** (propuesta, a confirmar), para que los hitboxes y los saltos sean pocos y predecibles:

  | Talla | Alto aprox. del cuadro | Ejemplos |
  |---|---|---|
  | S | ~30 px | gatita, chihuahua |
  | M | ~40 px (Chocolate) | la mayoría |
  | L | ~46 px | husky |
  | XL | ~55 px | Nannukk |

- **Mismo cuadro por personaje:** todas sus poses (correr, saltar, golpe, contento y quieto) miden lo mismo, con los **pies
  abajo** y mirando a la **derecha**. Así cambiar de personaje no mueve nada en la pantalla.
- **Lo que cambia con la talla es el juego, no solo el dibujo:** un personaje grande salta menos alto o choca antes; uno
  pequeño es ágil pero frágil. Eso se decide en cada ficha (sección *Talla y jugabilidad*) y se programa aparte.
- **Siempre se ve su collar:** cada uno tiene el suyo de un color propio, y es lo que los distingue a primera vista. El color
  tiene que contrastar con su pelaje y entre ellos no se parecen.

## Cómo se convierte una mascota en sprites

1. Las **fotos** de referencia viven fuera del repo (`assetPerros/`, sin versionar: pesan 333 MB). Se miran para sacar la
   paleta y los rasgos que la distinguen.
2. La ficha fija **rasgos, paleta, collar y talla**. Si algo no se ve bien en la foto, la ficha lo corrige.
3. Se dibuja **por código** en `tools/stream-assets/` (un módulo `pack_char_<id>.py` por personaje, sobre el cuerpo de su familia `pack_body_<familia>.py`), con las mismas poses y
   ritmos que Chocolate (`run`, `jump`, `hurt`, `happy`, `idle`) más las de sus habilidades.
4. Se revisa en la hoja de contacto (`preview_pack.py`) y se exporta con `export_pack.py` a `assets/images/pack/` con su `pack.json`.
   Se ve en movimiento en el **Laboratorio de la manada** (`/chess-runner/laboratorio`). Ver [ASSETS_SPEC.md](./ASSETS_SPEC.md).

## Qué falta por decidir

- ~~Cómo se desbloquea cada mascota~~ ✅: se **rescatan en las zonas** del mapa (ver [HISTORIA.md](./HISTORIA.md#la-manada-en-la-historia)). Falta decidir quién va en qué zona.
- Qué pasa con los pelajes del armario (hoy son del perrito): ¿son de Chocolate, o cada mascota tiene los suyos?
- Cuántos sprites extra pide cada habilidad.
