# Nannukk (versión monstruo)

> **Estado:** ficha del concepto «monstruos del panadero». El Nannukk perro (`nannukk.md`) sigue siendo el que usa el Laboratorio;
> esta ficha pasa a ser la de Nannukk si el concepto se confirma. Leyenda: ✅ lo dijo Jheison · 💡 propuesta mía, por confirmar · ❓ pendiente.

## En una línea

✅ La **líder de la manada**: un bolón esponjoso, el más grande, **muy fuerte pero muy muy tierna**.

## Cómo se ve

- **Pelaje y colores:** ✅ gris acero con la cara y los pies crema, antifaz oscuro y cejas canela (como la malamute original). El resto de
  colores, ❓ los irá dando Jheison.
- **Rasgos que la distinguen:**
  - ✅ **La lengua siempre afuera**, en todas las poses (también con la boca cerrada, colgando de lado).
  - 💡 **Cola en rollo de canela** (guiño al panadero, sin explicarlo): es su exageración.
  - 💡 **Cuernitos romos** en vez de orejas, ojos saltones de distinto tamaño, sonrisa grande.
  - 💡 **La fuerza se ve en el cuerpo** (brazos gruesos, puños grandes, pecho ancho) y **la ternura en la cara** (ojos grandes y blandos,
    mejillas rosadas). Ese contraste cuenta «fuerte pero tierna» solo con el dibujo.
- **Adorno (collar):** ✅ **rosado**, al cuello (ya no es el lazo de la cabeza). Es solo el **color**: sin logo ni carita de ninguna marca.
  ❓ El tono exacto: en las fotos **no se ve el collar** (el pelaje lo tapa), así que se queda el provisional **rosa cálido `#ee6f86`**, el más
  «chicle» de los cuatro rosas ([tabla de collares](./README.md#collares-de-la-manada)). ❓ Si lleva alguna chapita o detalle.
- **Referencia:** el prototipo en `docs/local/nannukk-monstruo-poses.png` (ya con el collar al cuello, los brazos gruesos y la lengua afuera).

## Personalidad

✅ Líder, muy fuerte y muy tierna. Le gusta **aullar** (como a todos). Siempre con la lengua afuera.
❓ Qué la asusta, cómo reacciona al ganar o perder, cómo trata a los demás de la manada (¿cuida a los pequeños?).

## Talla y jugabilidad

- **Talla:** ✅ **XL**. Celda de **70×56**, la mayor (Chocolate 54×43, unas 1,3 veces). La relación de tamaño con el resto se mantiene.
- **Cómo corre y salta:** ✅ **el salto se siente pesado**. 💡 Sube poco y cae rápido, con un golpe seco al aterrizar (el cuerpo se aplasta
  un instante y tiembla la pantalla). Corre potente pero sin prisa.
- **Fortaleza y debilidad:** 💡 **Solo de animación y de personalidad:** se siente **fuerte y pesada** (brazos gruesos, el salto se ve pesado: se aplasta al aterrizar), **sin cambiar la física del salto**. ❓ Si la talla XL cambia el tamaño de choque, se decide aparte (modificaría una mecánica).

## Poder y habilidades

- **Poder (de estrella):** ✅ **Romper cosas con su fuerza**, como las torres. 💡 **Rompe-torres:** con la estrella, atraviesa y rompe las **torres** y los bloques frágiles grandes; ✅ **cada torre rota le da 5 galletas extra**.
- ✅ **Regla:** el poder solo existe en el juego y solo se usa **mientras tiene la estrella** (como en Mario); no cambia el entrenamiento, la física ni el control de **un solo toque** ([PODERES.md](./PODERES.md)).
- **Sprites extra que pide:** 💡 `smash` (el golpe, 3 cuadros; ya hecho), `howl` y `land`; escombros y polvo por código.
- ❓ Cuándo aúlla en el juego (✅ aúlla, como todos).

## En la historia

✅ Es la líder de la manada. ❓ En qué zona se rescata (o si es de las primeras) y cómo se relaciona con el panadero y con el resto.

## Mundo y mecánicas que pide (ideas de Jheison, ver también `HISTORIA.md`)

Los mundos se parecerán a los de **Mario**: obstáculos, **vacíos donde se puede caer**, y las **piezas como enemigos** (en algunos niveles
tirarán cosas a los personajes, como los proyectiles de Mario). Los niveles serán únicos. Cada personaje trae una habilidad de movimiento o de
fuerza que cambia cómo se pasa un nivel; la de Nannukk es romper.
❓ Si romper una torre del nivel cambia algo del ejercicio de ajedrez (hoy las piezas que salen son solo obstáculos).

## Estado de los sprites

🧪 **Prototipo hecho y repasado (noche del 2026-10-27), en el pack del Laboratorio pero no en el juego.** Código en `tools/stream-assets/monster_nannukk.py`
(dibujado por código, determinista), con `preview_monster_nannukk.py` y `test_monster_nannukk.py` (15 pruebas: celda 70×56 como el perro, pies en el suelo,
lengua, collar y **chapita** en todas las poses, **sin agujeros** dentro del cuerpo, salto pesado, determinismo; retrato sin cortes abajo, cuernitos
romos y lengua separada del collar; brazo corto sin hombro en «rosquilla»; lengua del aullido sobre el crema).

- **Animaciones:** las 5 del contrato (`run` 4, `jump` 3, `hurt` 2, `idle` 2, `happy` 2) + `howl` (3), `smash` (3) y `land` (2), y el retrato de 32×32.
- **Aplicado de la ficha:** lengua siempre afuera, collar rosa fino al cuello con chapita dorada, brazos gruesos con **puños crema** (como guantes),
  ojos grandes y brillantes con cejitas caídas y mejillas rosadas, salto pesado (sube poco y aplasta al aterrizar), cola en rollo de canela, cuernitos romos.
- **Para verlo:** `./.venv/bin/python preview_monster_nannukk.py` escribe en `docs/local/`: `nannukk-monstruo-poses.png`, `-tallas.png` (con Chocolate y el
  perro) y `-silueta.png` (en negro y a 1× y 2×).
- **Repasada (2026-10-27, 3 rondas de auditoría):** lengua **coral** (`#ff8f78`) para que no se confunda con el collar rosa; puño lejano con borde,
  luz y dedos (ya no es una mancha); brazo cercano en gris claro con borde, hombro redondo y **puño-manopla con pulgar**; **`howl` con la cabeza echada
  atrás** (hocico arriba con la «O», antifaz en diagonal, cuernitos hacia la nuca, ondas azuladas); **`run` más pesado** (aplasta en los apoyos, pie que
  pasa más alto, polvo detrás); collar por encima de la lengua y que sube si el zapato taparía la chapita; ojos de choque `> <` (no X); cola más arriba
  (lóbulo propio); barriga tostada; retrato nuevo (pelo gris alrededor, cuernitos en la frente, sonrisa, lengua y collar). Informes en
  `docs/local/noche2/informes/M0b-r1..r3.md`; notas finales: parecido 7, no es perro 8, amable 9, legibilidad 8, silueta 7, talla 8, animación 8,
  coherencia 8, collar 8, retrato 7.
- **Pulida (2026-10-28):** en el **retrato**, los cuernitos son ahora bultos bajos y rectos con un anillo tostado y la punta plana de 2 px (los
  triángulos con un píxel claro arriba se leían como orejas de gato o de husky); la cabeza sube y el collar con la chapita cabe entero en el lienzo
  (la última fila queda libre); la lengua sale de la comisura abierta y queda rodeada de crema, sin tocar el collar. Con el **brazo cercano corto**
  (menos de 10 px del hombro al puño: `run` 0/1/3, `jump` 2, `hurt`, `idle`, `happy` 1, `howl`, `land`) la manga sale de detrás de la mejilla y el
  disco del hombro ya no se ve (era la «rosquilla»); con el brazo largo sigue el hombro redondo. En el **aullido** la lengua cuelga del labio de la «O»,
  sobre el crema (antes caía encima del antifaz). Antes/después en `docs/local/noche2/informes/pulir-nannukk-antes-despues.png`.
- **Por pulir (honesto):** la silueta cambia poco entre `run`, `idle`, `hurt` y `land`; con el brazo corto la manopla queda pegada a la mejilla sin
  manga a la vista (se lee como «la mano junto a la cara», no como brazo); la parte de arriba de la cabeza del retrato queda algo plana entre los
  cuernitos; el antifaz es más oscuro y continuo que el del malamute real (se eligió así para que se lean los ojos); el diente grande de `smash`
  parece de conejo.
- **En el Laboratorio de la manada:** ✅ ya está como un personaje más, **«Nannukk (monstruo)»** (`tools/stream-assets/pack_char_nannukk_monstruo.py`, id
  `nannukk_monstruo`), junto al Nannukk perro, con todas sus animaciones (también `howl`, `land` y `smash`). Se llega con el matraz de la barra del Chess Runner
  (solo en desarrollo) o en `/chess-runner/laboratorio`; el pack pasa de 10 a 11 personajes. **Para quitarlo:** borrar ese archivo, volver a correr
  `export_pack.py` y borrar a mano los `pack-nannukk_monstruo-*.png` que queden.
- **Ajustes al pack para que cupiera:** (1) la prueba de collares únicos compara ahora entre personajes **distintos** (un personaje y su versión `_monstruo`
  comparten collar a propósito); (2) la prueba de las cinco animaciones exige las cinco **y admite las extra** (el README ya las permitía).

## Reglas de diseño de los monstruos (para toda la manada)

1. **Amables, nunca terroríficos.** El público son adultos y niños: formas redondas, cuernitos romos, sonrisas, sin colmillos ni garras.
2. **Ya no son perros.** Nada de hocico, orejas de lobo ni cuatro patas. Cada uno es un animal o criatura reconocible **más un giro**.
3. **Un adorno del color de su perro original** (el del collar), que se ve en todas las poses. Solo el color: sin marcas ni logos.
4. **Una sola exageración** por personaje, para que se lea de un vistazo.
5. **Se leen en silueta** y a 1× y 2× (como se ven en el móvil).
6. **Guiño al panadero sin explicarlo** (la canela, las migas, la galleta). Nada dice que viven dentro de él.

### Referencias en las que me apoyé

- Lenguaje de formas: círculos = amabilidad, triángulos = amenaza; los bordes redondeados la mantienen
  ([guía](https://blog.unvale.io/choosing-the-shapes-and-silhouette-of-your-ocs), [teoría de personajes](https://www.vaia.com/en-us/explanations/art-and-design/digital-art/character-design/)).
- Mascotas memorables: una sola característica exagerada, con color de acento y que se reconozca en silueta
  ([consejos](https://www.zilliondesigns.com/blog/tips-how-to-make-memorable-brand-mascot/)).
- Criaturas tipo Pokémon: un animal real más un giro y diseños «de peluche»
  ([30 años de diseños](https://www.creativebloq.com/art/digital-art/what-artists-can-learn-from-30-years-of-pokemon-character-design)).

Son guías generales, no reglas fijas.
