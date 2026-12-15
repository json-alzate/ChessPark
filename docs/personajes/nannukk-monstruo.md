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

- **Versión simple (2026-12-06, la que se exporta ahora):** reforma de toda la manada para que se lea limpia en pixel art y deje sitio a los accesorios y trajes de la tienda. Código en `tools/stream-assets/monster_nannukk_simple.py` (plantilla común en `monster_simple.py`; vista previa: `preview_monster_simple.py`). **Qué es:** bolón gris con hocico crema y orejas cortas; **su rasgo, la boca enorme con la lengua siempre afuera**; collar rosa. Sin cuernos, pelitos, chapas ni sombras de más: una sola masa con un tono de sombra, ojos de punto y boca pequeña. Mismas animaciones, cuadros y celda que la minimalista (el juego no cambia nada). La minimalista de abajo ya no se exporta (sigue en `monster_nannukk_min.py` y en git).
✅ **Versión minimalista, en el Laboratorio** como «Nannukk (monstruo)» (`tools/stream-assets/monster_nannukk_min.py`, adaptador `pack_char_nannukk_monstruo.py`). Aprobada por Jheison
la dirección (el 28 de octubre); **sustituye a la primera versión, de capas** (`monster_nannukk.py`, que sigue en git pero ya no se exporta).

- **Forma:** un bolón de una sola masa con cuernitos curvos, dos ojos grandes, boca enorme con un diente, brazos y pies cortitos, **sin cola** (ninguna de las probadas le gustó) y **sin galleta en la mano**.
- **Peluda:** pelitos pequeños en el borde, trazos claros en el lomo y mechones crema en el hocico.
- **Lengua siempre afuera:** ancha, con surco y brillo, borde oscuro (para no confundirse con el collar) y se curva y se mueve distinta en cada pose.
- **Collar rosa** con su chapita dorada.
- **Come galletas del juego** (la galleta del tablero, de 10×10): `eat` la lleva a la boca, la muerde y deja migas. Corre con la boca abierta.
- **Su salto es el de la líder fuerte y pesada** (ver [SALTOS.md](./SALTOS.md)): se agacha mucho, sube poco, cae con los brazos arriba y aplasta el suelo con polvo (`land`).
- **Animaciones:** `run` 4, `jump` 3, `hurt` 2, `idle` 2, `happy` 2, `howl` 3, `land` 2, `eat` 4 y el retrato de 32×32. Celda de 70×56.
- **Para verlo:** `./.venv/bin/python preview_monster_nannukk_min.py` (en `docs/local/`: `nannukk-min-poses.png` y `nannukk-min-vs-anterior.png`) o el Laboratorio.
- **Por pulir:** `howl` (la cara se sube pero el cuerpo casi no cambia) y el retrato, que es sencillo.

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
