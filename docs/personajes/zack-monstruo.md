# Zack (versión monstruo)

> **Estado:** ficha del concepto «monstruos del panadero». Las reglas de diseño comunes a toda la manada están en
> [nannukk-monstruo.md](./nannukk-monstruo.md#reglas-de-diseño-de-los-monstruos-para-toda-la-manada). Leyenda: ✅ lo dijo Jheison ·
> 💡 propuesta mía, por confirmar · ❓ pendiente.

## En una línea

✅ **El señor de la manada**: el más sereno de todos, un líder tranquilo al que todos respetan.

## Cómo se ve

- **Pelaje y colores:** ✅ como el husky original: negro y gris plomo en el lomo y la nuca, cara y patas blancas, antifaz negro que baja en pico
  hacia el entrecejo (ver `docs/local/referencias/zack-*.jpg`). El resto de colores, ❓ los irá dando Jheison.
- **Su distintivo:** ✅ **un ojo azul**; ✅ el otro es **castaño**.
  💡 Es su **única exageración**: el ojo azul es más grande, con brillo y delineado, y destaca contra el resto de la cara.
- **Rasgos que lo distinguen:**
  - 💡 **Silueta alta y vertical** (un huevo o monolito esponjoso, erguido), distinta del bolón ancho de Nannukk: así se leen
    distintos en silueta.
  - 💡 **Cuernos largos, suaves y curvados hacia atrás**, como los de un sabio anciano (los de Nannukk son cortos y romos).
  - 💡 **Gesto sereno:** el ojo castaño medio cerrado, la boca en una sonrisa tranquila, hombros relajados.
- **Adorno (collar):** ✅ **amarillo**, al cuello. Solo el color. ❓ El tono exacto (provisional `#ffd23f`) y si lleva algún detalle.
  ✅ Ya no choca con Tormenta: **el collar de Tormenta es negro**.
- **Referencia:** fotos en `assetPerros/zack.zip` (copias en `docs/local/referencias/zack-1..4.jpg`: el ojo azul de cerca, aullando,
  sentado de lado y durmiendo en su cama).

## Personalidad

✅ Sereno, tranquilo, respetado por todos; lidera sin levantar la voz. **Le gusta el frío y estar tranquilo.** **Aúlla** (como todos).
💡 Aúlla con calma, con la cabeza en alto (como en la foto).
❓ Qué lo asusta, cómo reacciona al ganar o perder, cómo trata a los pequeños.

## Talla y jugabilidad

- **Talla:** L (✅ de la tabla de tallas), celda de alto 44–48. ❓ Confirmar.
- **Cómo corre y salta:** 💡 **ligero y elegante**: salta alto y sin prisa, y cae despacio. Contrasta con el salto pesado de Nannukk.
- **Fortaleza y debilidad:** 💡 **Solo de animación y de personalidad:** se mueve **ligero y elegante**, con la calma de quien manda sin levantar la voz.

## Poder y habilidades

- **Poder (de estrella):** 💡 **Escarcha serena** (le gusta el frío): con la estrella, un aire helado **congela los proyectiles** que tiran las piezas y los vuelve **copos que se recogen como galletas (+2 cada uno)**.
- ✅ **Regla:** el poder solo existe en el juego y solo se usa **mientras tiene la estrella** (como en Mario); no cambia el entrenamiento, la física ni el control de **un solo toque** ([PODERES.md](./PODERES.md)).
- **Sprites extra que pide:** 💡 `freeze` (exhala vaho helado, 2 cuadros), `howl`; escarcha por código.
- ❓ Cuándo aúlla en el juego (✅ aúlla, como todos).

## En la historia

✅ Todos lo respetan: es «el señor de la manada».
✅ Nannukk es **la líder** y Zack **el señor**: Nannukk lidera con fuerza (la matriarca que va delante) y Zack con respeto (el patriarca
al que se acude). ❓ **Quién marca el salto cuando corre la manada** (`HISTORIA.md` dice «el líder») y en qué zona se rescata cada uno.
💡 Como todos lo respetan, podría rescatarse tarde, o ser quien calma al grupo ante el Rey de las Sombras.

## Estado de los sprites

- **Versión simple (2026-12-06, la que se exporta ahora):** reforma de toda la manada para que se lea limpia en pixel art y deje sitio a los accesorios y trajes de la tienda. Código en `tools/stream-assets/monster_zack_simple.py` (plantilla común en `monster_simple.py`; vista previa: `preview_monster_simple.py`). **Qué es:** huevo alto gris con el gorro negro en pico y la cara blanca; **su rasgo, el ojo azul** (el derecho de Zack, a la izquierda del dibujo) junto al castaño sereno; collar amarillo. Sin cuernos, pelitos, chapas ni sombras de más: una sola masa con un tono de sombra, ojos de punto y boca pequeña. Mismas animaciones, cuadros y celda que la minimalista (el juego no cambia nada). La minimalista de abajo ya no se exporta (sigue en `monster_zack_min.py` y en git).
- **Husky original:** 🧪 hecho y sin conectar al juego (`tools/stream-assets/pack_char_zack.py`, familia `husky`), con collar violeta de prueba.
- **Versión minimalista (2026-11-03, la que sigue adelante):** 🧪 hecha con la receta de Nannukk y **ya exportada al pack** (se ve en el Laboratorio y corre en el juego cuando es el
  personaje activo). Código en `tools/stream-assets/monster_zack_min.py` (vista previa: `preview_monster_zack_min.py`, que también compara con la anterior en silueta y a 1× y 2×);
  `pack_char_zack_monstruo.py` ahora la usa. **Qué es:** un **huevo alto y esponjoso de una sola masa** (silueta vertical, distinta del bolón ancho de Nannukk) con el gorro casi negro que baja en
  pico al entrecejo y las cejas blancas, cara y pecho blancos, lomo gris plomo y barriga clara; **dos cuernos largos en media luna** (el de atrás un tono más oscuro) a cada lado de la cabeza;
  **su única exageración, el ojo azul** (✅ el **derecho** de Zack: el más cercano a quien mira, a la izquierda del dibujo; grande, delineado, iris hielo, dos brillos) frente al castaño pequeño y medio cerrado (sereno); sonrisa tranquila; brazos grises con manopla
  blanca y pies blancos cortitos; **collar amarillo `#ffd447`** con chapita de hielo; sin cola ni hocico. **Celda 58×47** (la misma de antes: `pack.json` no cambia).
  **Animaciones:** `run` 4 (de puntillas), `jump` 3 (ligero: casi no se agacha, sube recto y cae despacio con los brazos abiertos, sin polvo), `hurt` 2, `idle` 2 (con una galleta en la mano:
  el guiño al panadero), `happy` 2 (el **guiño**: azul abierto, castaño cerrado), `howl` 3 (aullido sereno con ondas) y `freeze` 2 (su poder: exhala vaho helado con copitos). Retrato 32×32
  y carita de 12×12 para el mapa con los cuernos (`pack_markers.py`). ❓ Los cuernos se abren hacia fuera (de frente no se puede enseñar «hacia atrás»); ❓ el vaho es un bloque simple: se afina
  si gusta el resto.
- **Versión monstruo anterior (el yeti):** ya no se exporta (sigue en `monster_zack.py` y en git). Estaba así: 🧪 **prototipo hecho (noche 2, 2026-10-27), en el Laboratorio de la manada pero no en el juego.** Código en
  `tools/stream-assets/monster_zack.py` (por código, determinista, con `monster_kit.py`), adaptador `pack_char_zack_monstruo.py` (id `zack_monstruo`,
  «Zack (monstruo)», talla L), vista previa `preview_monster_zack.py` y pruebas `test_monster_zack.py` (19: celda, pies en el suelo, salto ligero,
  alto y vertical, ojo azul mayor que el castaño, collar y chapita en todas las poses, aullido con la cabeza echada atrás (la «O» arriba a
  la derecha, en vertical, y el gris de husky en la cabeza), los dos cuernos visibles, la carrera que mueve la silueta (solape < 0,78),
  margen de 1 px arriba y a los lados, vaho del poder, sin negro puro, sin agujeros, determinismo).
  - **Qué es:** un **yeti de las nieves alto y vertical** (un huevo esponjoso erguido sobre dos pies pequeños blancos), sin hocico ni orejas
    de lobo. Gorro casi negro que baja en pico al entrecejo con las «cejas» blancas del husky, cara y pecho blancos, lomo gris plomo.
    **Exageración: el ojo azul** (8×9, delineado, iris hielo con sombra y dos brillos); el castaño, pequeño y medio cerrado (sereno).
    **Dos cuernos largos en media luna**, separados y el de atrás un tono más oscuro, que suben de la frente y se curvan hacia la nuca
    (con dos anillos), sin cola. Sonrisa tranquila; el ojo castaño con párpado curvo y brillo (sereno, no aburrido). Babero blanco del husky
    que acaba en tres picos de pelo sobre la barriga gris claro, y los brazos grises con manopla blanca (para que no se lea como pingüino).
  - **Celda:** la del Zack perro, **58×47** en el pack (lienzo 56×46; alto 46, dentro de 44–48).
  - **Animaciones:** `run` 4 (zancada larga de puntillas, sube entre apoyos sin aplastarse), `jump` 3 (impulso leve, en el pico recoge pies
    y barriga y sube 7 px, el último cuadro aún flota con los brazos abiertos: cae despacio), `hurt` 2 (ojos `> <` y estrellitas), `idle` 2
    (respira con una galleta en la mano: el guiño al panadero), `happy` 2 (un **guiño**: el ojo azul abierto y el castaño cerrado, saltito),
    **`howl` 3** (aullido sereno, con la receta de Nannukk: la cabeza se echa atrás y se sale del huevo arriba a la derecha, la nuca y la
    coronilla siguen grises con el gorro oscuro atrás, los ojos cerrados en diagonal, la boca en un lóbulo blanco con la «O» en vertical y la
    lengüita, y las ondas) y **`freeze` 2**, su pose
    de poder (toma aire y exhala el vaho helado con copitos hacia delante, con un aro azul para que se vea sobre cielo claro o nieve; la
    escarcha del nivel va por código). Retrato 32×32. La carrera (ronda 2) baja 1 px en los apoyos y sube 3 en el vuelo, con los brazos
    saliendo del huevo.
  - **Collar:** amarillo al cuello con una chapita de hielo, visible en todas las poses (se dibuja por encima del brazo de delante).
    ⚠️ Tono **`#ffd447`**, un pelo más claro que el estándar `#ffd23f`, porque el sprite del **Tormenta perro aún lleva `#ffd23f`** (y la prueba
    de collares únicos lo rechazaría). El **Zack perro sigue con su collar violeta de prueba** (`#b46cff`): no se tocó. Cuando se pongan los
    collares nuevos a los perros (Tormenta negro, Zack amarillo), volver a `#ffd23f` aquí.
  - **Para verlo:** `cd tools/stream-assets && ./.venv/bin/python preview_monster_zack.py` escribe en `docs/local/`: `zack-monstruo-poses.png`,
    `-tallas.png` (Zack perro, Nannukk monstruo y Zack monstruo en el mismo suelo) y `-silueta.png` (siluetas en negro, 1× y 2×, y todos los
    monstruos hechos lado a lado). En la app: el Laboratorio de la manada (`/chess-runner/laboratorio`), el pack pasa a 12 personajes.
    **Para quitarlo:** borrar `pack_char_zack_monstruo.py`, volver a correr `export_pack.py` y borrar a mano los `pack-zack_monstruo-*.png`.
  - **Ronda 2 (noche 2, tras la auditoría `docs/local/noche2/informes/M2-r1.md`):** `howl` rehecho (ya no es una cara de frente con un
    «tercer ojo» granate), cuernos separados y de dos tonos, brazo de delante gris con el hombro bajo el collar, babero en picos, ojo
    castaño de párpado curvo, pico del gorro entre los ojos, ojo azul 1 px más abajo, carrera con más vida (solape entre cuadros
    0,71–0,75; antes 0,78–0,84), aro azul en el vaho, copito dentro de la celda, ondas sin cortar y 1 px de margen arriba.
  - ❓ **Cola:** el auditor propuso un mechón-cola enroscado (el husky de las fotos la tiene y el lomo liso recuerda a un pingüino). **No se
    puso**: la ficha dice «sin cola». Que lo decida Jheison.
  - **Por pulir (honesto):** sigue habiendo algo de **pingüino** de frente (lomo oscuro, frente blanca), aunque el babero en picos, los
    brazos grises y los cuernos lo alejan; en `howl` la garganta blanca se une al pecho blanco (el collar marca el cuello) y el gorro de
    la coronilla es una mancha oscura simple; el cuerno de atrás asoma poco (10–30 px) y en `howl` casi se pierde detrás de la cabeza;
    para no tocar el borde de arriba, el cuerpo en reposo quedó en 41–42 px de alto (antes 43); en el retrato los cuernos siguen
    planos (32×32 no da para más sin parecer orejas).
