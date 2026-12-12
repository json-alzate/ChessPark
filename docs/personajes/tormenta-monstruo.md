# Tormenta (versión monstruo)

> **Estado:** ficha del concepto «monstruos del panadero». Reglas comunes de la manada en
> [nannukk-monstruo.md](./nannukk-monstruo.md#reglas-de-diseño-de-los-monstruos-para-toda-la-manada). Leyenda: ✅ lo dijo Jheison ·
> 💡 propuesta mía, por confirmar · ❓ pendiente.

## En una línea

✅ **Una locura** (de ahí su nombre): es como el **diablo de Tasmania**.

## Cómo se ve

- **Pelaje y colores:** ✅ como la perrita original: canela claro de pelo corto, esbelta, orejas medio caídas, hocico largo, cola fina en hoz
  (ver `docs/local/referencias/tormenta-*.jpg`).
- **Su distintivo:** 💡 **el remolino**: va rodeada de un torbellino de polvo y pelo, y su pelaje siempre está de punta, como recién salida de uno.
- **Rasgos que la distinguen:** 💡 silueta **irregular e inclinada hacia delante**, pelo de punta, ojos desorbitados de distinto tamaño, sonrisa loca (amable, no
  amenazadora), cola como un resorte. Cuando se marea, los ojos se le vuelven espirales.
- **Adorno (collar):** ✅ **negro**, al cuello. Tono estándar `#2a2a31` (no negro puro). 💡 Va muy desarreglado, torcido o a medio caer.
- **Referencia:** `assetPerros/tormenta.zip` (copias en `docs/local/referencias/tormenta-1..`).

## Personalidad

✅ Una locura, como el diablo de Tasmania. ✅ Aúlla (como todos).
💡 Impredecible y ruidosa; todo lo hace a toda velocidad y sin pensar.
❓ Qué le gusta, qué la asusta, cómo reacciona al ganar o perder.

## Talla y jugabilidad

- **Talla:** M, un poco más esbelta que Chocolate (38–42 de alto de celda). ❓ Confirmar.
- **Cómo corre y salta:** 💡 **impredecible**: zigzaguea, rebota y aterriza torcida.
- **Fortaleza y debilidad:** 💡 **Solo de animación y de personalidad:** **impredecible**, zigzaguea y aterriza torcida.

## Poder y habilidades

- **Poder (de estrella):** ✅ (idea de Jheison) **un remolino**. 💡 Con la estrella, **se vuelve un torbellino**: arrasa a los **peones** del camino y aspira las galletas cercanas (**+2 por peón arrasado**); al acabar, un instante de mareo (solo animación).
- ✅ **Regla:** el poder solo existe en el juego y solo se usa **mientras tiene la estrella** (como en Mario); no cambia el entrenamiento, la física ni el control de **un solo toque** ([PODERES.md](./PODERES.md)).
- **Sprites extra que pide:** 💡 `spin` (el torbellino, 4 cuadros), `dizzy` (mareada, ojos en espiral), `howl`; polvo por código.
- ❓ Cuándo aúlla en el juego (✅ aúlla, como todos).

## En la historia

❓ En qué zona se rescata. 💡 Podría rescatarse sola, a su manera (sale de un torbellino).

## Estado de los sprites

- **Versión simple (2026-12-06, la que se exporta ahora):** reforma de toda la manada para que se lea limpia en pixel art y deje sitio a los accesorios y trajes de la tienda. Código en `tools/stream-assets/monster_tormenta_simple.py` (plantilla común en `monster_simple.py`; vista previa: `preview_monster_simple.py`). **Qué es:** bolita de **caramelo claro `#e3c38f`** (cuerpo y cresta) con las **manos y los pies amarillo crema `#f2dcb6`**, la sombra de abajo en `#cfab74` y sin parche de barriga (2026-12-11: se invirtieron los dos tonos; del 2026-12-07 al 11 el cuerpo era crema y las patas caramelo) y sonrisa loca con la lengua afuera; **su rasgo, el pelo de punta** (una cresta de cuatro picos); collar negro. Sin cuernos, pelitos, chapas ni sombras de más: una sola masa con un tono de sombra, ojos de punto y boca pequeña. Mismas animaciones, cuadros y celda que la minimalista (el juego no cambia nada). La minimalista de abajo ya no se exporta (sigue en `monster_tormenta_min.py` y en git).
- **Perrita original:** 🧪 hecha y sin conectar (`tools/stream-assets/pack_char_tormenta.py`, familia lab), con collar amarillo (ahora es negro).
- **Versión minimalista (2026-11-21, la que sigue adelante):** 🧪 hecha con la receta de Nannukk, Zack, Kiana y Chocolate y conectada al pack (`pack_char_tormenta_monstruo.py` ahora la usa; se ve en
  el Laboratorio cuando se vuelva a exportar `export_pack.py`). Código en `tools/stream-assets/monster_tormenta_min.py` (vista previa: `preview_monster_tormenta_min.py` →
  `docs/local/tormenta-min-poses.png` y `tormenta-min-vs-anterior.png`). **Qué es:** una **gota canela claro inclinada hacia delante** (ancha abajo, la cabeza adelantada arriba, una
  sola masa) con la cara y la barriga crema, sin hocico ni cola y sin cuernos. **Su única exageración, el pelo de punta:** una cresta de cinco mechones romos, cada uno hacia un
  lado (con ella la silueta parece un remolino). **Cara de loca amable:** ojos desorbitados de distinto tamaño con las pupilas cada una por su lado y una sonrisa enorme con la
  lengua al viento. La **oreja medio caída** detrás y el **collar negro torcido** `#2a2a31` con su brillo gris y la chapita plateada de lado. **Celda 54×43** (la de antes).
  **Animaciones:** `run` 4 (zigzag: cada paso se mueve de lado e inclina distinto, la cresta se tuerce y una raya de viento la rodea), `jump` 3 (se agacha, sale disparada con la
  cresta barrida atrás y aterriza torcida, un pie antes), `hurt` 2, `idle` 2 (vibra en el sitio), `happy` 2, `howl` 3, **`spin` 4** (su poder: un embudo que gira, con rayas que
  pasan de un lado a otro, anillos de viento y polvo; arriba asoman la cresta, los ojos y la sonrisa) y **`dizzy` 2** (ojos en espiral, se tambalea, estrellitas que giran). Retrato 32×32.
  ❓ Para Jheison: los ojos blancos saltones se parecen a los de Chocolate (los distinguen el tamaño distinto, las pupilas bizcas y que no tiene cejas); ¿le damos otro ojo? ·
  el collar va a media altura (cruza la barriga como un cinturón torcido) · el `spin` a ratos parece un cucurucho con anillos. Aún no hay demo de poder en el Laboratorio.
- **Versión monstruo anterior (de capas):** ya no se exporta (sigue en `monster_tormenta.py` y en git). Estaba así: 🧪 prototipo hecho (noche 2, M7), solo en el Laboratorio (`tormenta_monstruo`, familia monstruo, talla M; el juego no la usa).
  - **Qué es:** un monstruito-torbellino canela claro (el pelo de la perrita): cuerpo-huevo **inclinado hacia delante**, cabeza grande sin
    cuello, pelo de punta en mechones romos, dos cuernitos crema con anillo oscuro, la oreja de atrás doblada y un mechón de punta delante (r2), **ojos desorbitados de distinto
    tamaño**, sonrisa loca abierta (sin dientes, cara plana sin hocico), cola de resorte baja, manoplas y zapatillas crema. Su exageración,
    **el remolino**: dos anillos de viento que le giran alrededor de la cintura con pelusas sueltas. **Collar negro `#2a2a31` torcido** con
    un brillo gris arriba (para que se lea de noche) y la chapita plateada colgando de lado; distinto del amarillo de Zack.
  - **Celda:** lienzo 52×42 → 54×43 en el pack (la de la Tormenta perra; alto 42, fila `tormenta_monstruo: (38, 42)` en `test_pack_assets.py`).
  - **Animaciones:** `run` 4 (zigzaguea: el cuerpo va de lado a lado y cada cuadro se inclina distinto), `jump` 3 (se agacha, sale
    disparada y **aterriza torcida**, un pie antes), `hurt` 2, `idle` 2 (vibra en el sitio), `happy` 2, `howl` 3 (cabeza atrás, boca en «O»
    al cielo, ondas), `spin` 4 (su poder: un embudo de bandas que gira y del que asoman la cabeza, el collar y las manoplas) y `dizzy` 2
    (ojos en espiral, lengua fuera, estrellitas girando) + retrato 32×32 (collar en arco).
  - **Cómo verla:** `tools/stream-assets/monster_tormenta.py` (dibujo), `pack_char_tormenta_monstruo.py` (adaptador),
    `test_monster_tormenta.py`; `./.venv/bin/python preview_monster_tormenta.py` deja en `docs/local/` `tormenta-monstruo-poses.png`,
    `-silueta.png` y `-tallas.png`. En la app: Laboratorio de la manada.
  - **Auditoría r1** (`docs/local/noche2/informes/M7-r1.md`): parecido 7, no parecer perro 6, amable 9, legibilidad 6, silueta distinta 6
    (forma contra Romeo hasta 0,77), talla 8, animación 7 (`spin` 5, `howl` 6), coherencia con Nannukk 7, collar 8. Faltas: el remolino del
    mismo crema que la barriga (invisible a 1×), orejas de cachorro, la oreja de delante que desaparecía al aullar, `spin` como cucurucho a
    rayas, collar fundido con el contorno en los extremos, chapita gigante (5×5) y pelusas sueltas lejos del cuerpo.
  - **Ronda 1 de correcciones** (aplicada de la auditoría): remolino frío (`#eef5ff` / `#7f98c2`), en embudo y con el anillo estrecho detrás
    del cuerpo; orejas más cortas; mechones de punta que asoman; bandas en diagonal en `spin`.
  - **Ronda 2 de correcciones:**
    - **Silueta lejos de Romeo:** cuerpo-huevo más esbelto e inclinado (`EGG` 6×9, `lean + 8`), cabeza adelantada (`HEAD` x 33) y el
      remolino como parte de la silueta: anillo ancho de `WHIRL_RX` 20, **inclinado** (`WHIRL_TILT` −12°: sube por delante) y que sobresale
      por los dos lados; en `idle` el anillo va a 1,05 y los brazos sueltos. Forma contra Romeo: `run` 0,70/0,67/0,68/0,71, `idle`
      0,70/0,70 (antes 0,73/0,67/0,71/0,72 y 0,72/0,77).
    - **Mechón de punta en vez de la oreja de delante** (`_forelock`, colores `tuft` / `tuft_hi`): sale del borde de delante de la cabeza
      hacia arriba; al aullar no desaparece, se tumba barrido hacia atrás sobre la cabeza (lejos de la «O»). El retrato, igual.
    - **`spin`:** tres arcos de viento cruzan el embudo por delante en diagonal (bajan con la fase) y sobresalen por los lados; el anillo
      va inclinado y la punta de abajo es de 1 px.
    - **Collar** 1–2 px dentro del borde, sobre un pecho bajo la barbilla (`CHEST`): los extremos ya no tocan el contorno; un punto de
      brillo abajo en cada extremo; **chapita de 3×3**.
    - **Pelusas pegadas al anillo** (`fuzz` = ángulos sobre la elipse del remolino, no coordenadas sueltas).
    - Pruebas nuevas (30 en total): contraste del remolino (≥ 40 RGB contra barriga, zapatillas y pelaje), forma contra Romeo < 0,72 en
      todos los cuadros de `run` e `idle`, el remolino sobresale a los dos lados, mechón en vez de oreja delante (y visible en `howl`),
      extremos del collar sin tocar el contorno y chapita ≤ 3×3, pelusas pegadas, arcos que cruzan `spin`.
  - **Lo flojo (honesto):** la cabeza sigue siendo muy grande frente al cuerpo esbelto (en `happy` 0 y `jump` 1 el cuerpo casi se pierde
    bajo la cabeza y el brazo); el mechón de delante se lee como cresta clara entre los cuernos más que como pelo de punta a 1×; la cola de
    resorte sigue dando un toque perruno; `spin` ahora se lee torbellino pero es ruidoso (bandas + anillo + arcos); la forma contra Kiana
    en `run` 0 subió a 0,74 (antes 0,63; la prueba general pide < 0,8); el collar baja a 16 px en `jump` 2 y `dizzy` 1 (mínimo 15).
  - **Auditoría r2** (`docs/local/noche2/informes/M7-r2.md`): 8/8/9/8/8/9/8/8/9 con sus arreglos aplicados (la manopla de atrás ya no sube junto a la cabeza como oreja de osito en `jump` 1 y `happy`; forma contra todos ≤ 0,72). Cerrado tras 2 rondas; flojo: `spin` cargado, la cabeza domina el cuerpo.
