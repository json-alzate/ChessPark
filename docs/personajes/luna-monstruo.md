# Luna (versión monstruo)

> **Estado:** ficha del concepto «monstruos del panadero». Reglas comunes de la manada en
> [nannukk-monstruo.md](./nannukk-monstruo.md#reglas-de-diseño-de-los-monstruos-para-toda-la-manada). Leyenda: ✅ lo dijo Jheison ·
> 💡 propuesta mía, por confirmar · ❓ pendiente.

## En una línea

✅ **Una piraña feroz**, pero chiquita: una chihuahua.

## Cómo se ve

- **Pelaje y colores:** ✅ como la chihuahua original: beige (leonado claro) de pelo liso, cara canosa alrededor de los ojos y el hocico, ojos grandes, redondos y saltones
  (ver `docs/local/referencias/luna-*.jpg`). Es la más pequeña de los perros.
- **Su distintivo:** 💡 **el contraste**: es diminuta, de ojos enormes y orejas gigantes, pero con una **cara de furia** (el ceño fruncido, una boca ancha con un solo dientito).
  Humor sin miedo: feroz de mentira.
- **Rasgos que la distinguen:** 💡 cuerpo redondito como una **piraña con patas**, orejas enormes y paradas.
- **Adorno (collar):** ✅ **rosado suave**, al cuello (el más claro de los rosas). Tono estándar `#ea9ec4` (de su cama rosa de las fotos; el collar no se ve en ellas).
- **Referencia:** `assetPerros/luna.zip` (copias en `docs/local/referencias/luna-1..4.jpg`).

## Personalidad

✅ **Era una piranita feroz**, como un chihuahua. ✅ **No la asustaba nada.** ✅ Aullaba (como todos), sobre todo con la manada junta.
✅ **Ya no está: murió de vejez.** Su historia debe aparecer en el juego (ver [Luna y NG](./HISTORIA.md#luna-y-ng-se-rescatan-y-en-un-punto-de-la-historia-se-van)).
💡 Pequeña pero se creía la más temible: gruñía a los enemigos más grandes. Tras la fachada era cariñosa.
❓ Qué le gustaba, cómo reaccionaba al ganar o perder.

## Talla y jugabilidad

- **Talla:** S, la más pequeña de los perros (29–32 de alto de celda). ❓ Confirmar.
- **Cómo corre y salta:** 💡 ligera y rápida, con pasos muy cortos y muy seguidos.
- **Fortaleza y debilidad:** 💡 **Solo de animación y de personalidad:** pasitos muy cortos y muy seguidos; pequeña, pero se cree la más temible.

## Poder y habilidades

- **Poder (de estrella):** 💡 **Mordisco de piraña:** con la estrella, **muerde y rompe las cajas de madera** (obstáculos frágiles pequeños): **+3 galletas por caja**.
- ✅ **Regla:** el poder solo existe en el juego y solo se usa **mientras tiene la estrella** (como en Mario); no cambia el entrenamiento, la física ni el control de **un solo toque** ([PODERES.md](./PODERES.md)).
- **Sprites extra que pide:** 💡 `bite` (el mordisco, 2 cuadros), `howl`.
- ❓ Cuándo aúlla en el juego (✅ aúlla, como todos).

## En la historia

✅ **Se rescata y se juega como los demás**, y **en un punto de la historia se va** (murió de vejez), con **su escena y su dramatismo**: un momento que despierte emociones
(ver [HISTORIA.md](./HISTORIA.md#luna-y-ng-se-rescatan-y-en-un-punto-de-la-historia-se-van)). 💡 Se cuenta con ternura y sin imágenes duras: una despedida tranquila. ❓ En qué punto.

## Estado de los sprites

- **Versión simple (2026-12-06, la que se exporta ahora):** reforma de toda la manada para que se lea limpia en pixel art y deje sitio a los accesorios y trajes de la tienda. Código en `tools/stream-assets/monster_luna_simple.py` (plantilla común en `monster_simple.py`; vista previa: `preview_monster_simple.py`). **Qué es:** la bolita beige más chiquita, con dos orejas enormes y paradas; **su rasgo, la cara de feroz de mentira** (el ceño fruncido y un solo dientito); collar rosado suave. Sin cuernos, pelitos, chapas ni sombras de más: una sola masa con un tono de sombra, ojos de punto y boca pequeña. Mismas animaciones, cuadros y celda que la minimalista (el juego no cambia nada). La minimalista de abajo ya no se exporta (sigue en `monster_luna_min.py` y en git).
- **Chihuahua original:** 🧪 hecha y sin conectar (`tools/stream-assets/pack_char_luna.py`, familia pequeña), con collar turquesa de prueba.
- **Versión minimalista (2026-11-21, la que sigue adelante):** 🧪 hecha con la receta de Nannukk, Zack, Kiana y Chocolate y **conectada al pack**
  (`pack_char_luna_monstruo.py` ya la usa; sale en el Laboratorio al volver a exportar el pack). Código en `tools/stream-assets/monster_luna_min.py`
  (vista previa: `preview_monster_luna_min.py` → `docs/local/luna-min-poses.png` y `luna-min-vs-anterior.png`). **Qué es:** una **piranita** de bloque
  único: una bolita leonada con **dos orejas gigantes y paradas** (rosadas por dentro), la **cara canosa** alrededor de los ojos y la boca y **dos
  ojazos negros brillantes**; sin cola, sin aleta y sin hocico. **Su única exageración, la cara de feroz de mentira:** el ceño fruncido de dos cejas
  oscuras y una **boca ancha de piraña** (una rendija oscura con las comisuras abajo y la mandíbula de abajo asomando) con **un solo dientito** que
  sube desde ella; contenta se le olvida ser feroz. Bracitos leonados con manopla canosa, zapatillas crema y el **collar rosado suave** con su argolla
  bajo la boca. **Celda 38×32** (la misma de antes, `pack.json` no cambia). **Animaciones:** `run` 4 (botecitos muy cortos y seguidos, a 14 fps, las
  orejas al viento), `jump` 3 (se agacha con el ceño, sube con los ojazos abiertos y cae decidida), `hurt` 2 (orejas caídas), `idle` 2 (vigila con
  el ceño y parpadea), `happy` 2, `howl` 3 y **`bite` 2** (su poder: la bocaza abierta ante una cajita de madera y, ¡ñam!, astillas). Retrato 32×32.
  ❓ Para Jheison: si la cara se lee más chihuahua o más zorrito (las orejas gigantes y la cara canosa son lo que la acerca a Luna); si quiere
  conservar algo de la piraña anterior (la aleta se quitó para seguir la receta); y la versión luminosa de su despedida, que sigue sin hacer.
- **Versión monstruo anterior (de capas):** ya no se exporta (sigue en `monster_luna.py` y en git). Estaba así:
  🧪 prototipo hecho (noche 2, M9), solo en el Laboratorio de la manada (`luna_monstruo`, familia `monstruo`);
  el juego no lo usa. Dibujo: `tools/stream-assets/monster_luna.py` (+ `pack_char_luna_monstruo.py`, `test_monster_luna.py`,
  `preview_monster_luna.py`).
  - **Qué es:** una **monstruita-piraña con patas**, la más pequeña de la manada: un solo cuerpo beige, redondo por delante (la
    cabeza) y **afinado hacia la cola como un pez** (sin cuello ni hocico; la cara plana en el frente, canosa), ojos enormes y
    saltones, la **boca ancha de piraña con la mandíbula de abajo adelantada** (prognata simpática) y **un solo dientito cuadrado en
    la punta** (sin colmillos), el ceño fruncido de «feroz de mentira», orejas paradas estrechas de punta roma, dos cuernitos con anillo, una
    **aletita de pez** con radios detrás, piernecitas con zapatillas y manoplas. Collar rosado suave `#ea9ec4` con su argolla, pegado
    bajo la mandíbula, en todas las poses. Con ternura y sin ninguna imagen dura.
  - **Celda:** 36×31 en el lienzo (38×32 en el pack, alto 31: la de la Luna perra, talla S).
  - **Animaciones:** `run` 4 (pasitos muy cortos y seguidos, la aletita bate), `jump` 3 (agachada con los bracitos abiertos, en el
    aire con los pies recogidos, aterrizando), `hurt` 2, `idle` 2, `happy` 2, `howl` 3 (cabeza atrás, «O» al cielo, ondas, las
    orejas echadas atrás) y `bite` 2 (su poder: abre la boca ante una galletita y ¡ñam!, con migas), + retrato 32×32 (con dos
    aletitas a los lados y la mandíbula adelantada).
  - **Cómo verla:** `./.venv/bin/python preview_monster_luna.py` (desde `tools/stream-assets`) → `docs/local/luna-monstruo-poses.png`,
    `-silueta.png`, `-tallas.png`; o en el Laboratorio (`/chess-runner/laboratorio`).
  - **Auditoría r1** (`docs/local/noche2/informes/M9-r1.md`): parecido 7, no-perro/no-hámster 6, amable 9, legibilidad 7, silueta 7,
    talla 9, animación 7, coherencia con Nannukk 8, collar 7 (iba de cinturón). Se aplicaron sus cambios probados: ceño oscuro que
    se ve, collar más ancho, aleta más larga con dos radios y `jump` con los pies recogidos.
  - **Ronda 2 (lo que quedaba sin probar):**
    - **Piraña, no hámster:** mandíbula de abajo canosa que asoma 2–3 px por delante del contorno, con la puntita subida; el
      dientito de pala pasa del centro de la boca a esa punta, por delante del labio (adiós incisivo de roedor). El cuerpo se afina
      hacia la cola (talle fino delante de la aleta) y la aleta tiene la horquilla más honda. En el retrato: dos aletitas con radios
      a los lados de la cara, la mandíbula más ancha que la boca y el dientito asomando por encima del labio.
    - **Collar al cuello:** la cara sube 1 px y el collar es un arco más plano pegado bajo la mandíbula (empieza a ≤ 2 filas de
      la boca; en `idle 0` va en y 21–23 de la celda, antes 23–25).
    - **Silueta:** máximo IoU de forma (24×24, como en los tests) frente a los 8 hechos: `run 0` 0,70 (antes 0,72), `idle` 0,70 y
      0,70 (antes 0,71–0,72; 0,73 en r1), `jump` 0,71 / 0,715 / 0,70 (antes 0,76 / 0,77 / 0,73; `jump 1` vs Romeo 0,78 en r1). Para
      eso: `jump 0` agachada con los bracitos abiertos, `jump 1` con los brazos abajo y la aleta abierta, `run 0` con las manitas
      recogidas.
    - **Orejas:** +1 px se probó y no bajaba la silueta (y tocaba la fila 0 en el salto): se quedan en 7. En el retrato, la oreja
      de delante va 1 px más adentro: tocaba la columna del borde (ya pasaba en r1).
    - **Pruebas nuevas** (32 en total): silueta < 0,72 en `run 0`, `idle` y los tres de `jump`; mandíbula por delante de la boca y
      dientito en la punta; aletitas en el retrato; ceño ≥ 8 px; collar a ≤ 2 filas de la boca; `jump 1` con los pies a ≥ 4 px del
      suelo; el retrato tampoco toca los bordes.
  - **Lo flojo (honesto):** `run 1–3` siguen a 0,73–0,75 de Kiana (solo `run 0` baja de 0,72); la mandíbula es canosa sobre la cara
    canosa y a 1× se lee más por el dientito en la punta que por el bulto; el collar sigue en la mitad de abajo del cuerpo (sin
    cuello no hay otro sitio sin tapar la boca), aunque ya no va pegado a las piernas; en `bite` la galleta tapa la punta de la
    mandíbula; en el retrato las aletitas laterales pueden leerse también como mejillas/orejitas de gato a 1×.
  - **Auditoría r2** (`docs/local/noche2/informes/M9-r2.md`): 8/8/9/8/8/9/8/8/8 con sus arreglos aplicados (orejas estrechas de punta roma y algo más largas: con las de bola se leía «osito»; el dientito del retrato sube de la mandíbula a un lado, ya no es un incisivo de roedor). Cerrado tras 2 rondas; flojo: a 1× la mandíbula canosa casi no se ve, `run` 1–3 y `happy` a 0,74–0,77 de Kiana (sin prueba).
  - **Pulido de la carrera** (`docs/local/noche2/informes/pulir-luna.md`): en `run` es un **pececito con patas**: el cuerpo va 2–3 px más alto sobre las piernecitas (se ve el hueco bajo la panza; el bote lo dan las piernas), el talle se estrecha en un pedúnculo de pez con tres escamitas, la mandíbula asoma 2 px más (el dientito con ella) y la cola, 1 px más larga y de horquilla más honda, coletea en cada cuadro (arriba, abierta, abajo, al medio). Silueta de `run` a ≤ 0,69 de cualquier cuadro de carrera de los otros 9 monstruos (antes 0,73–0,74 de Kiana); 36 pruebas. Las demás poses no cambian.
  - **Pulido 2, todas las poses** (`docs/local/noche2/informes/pulir-luna-2.md`): `idle`, `jump`, `hurt`, `happy` y `howl` llevan también el talle de pez con escamitas y la cola que ondea; `hurt` es un respingo en alto sobre las patitas, `happy` brinca y aterriza en alto, `howl` se echa hacia atrás mientras aúlla. Silueta de cada pose común a ≤ 0,71 de cualquier cuadro de la misma pose de los otros 9 monstruos (≤ 0,694 salvo `jump 1`, 0,707; antes `happy 0` 0,78 de Kiana, `hurt 0` 0,75 de Zack, `howl` 0,75 de Tormenta), con prueba; 37 pruebas. `run`, `bite` y el retrato no cambian.
  - **Pulido 3** (`docs/local/noche2/informes/pulir-luna-3.md`): costura crema de 1 px entre la mandíbula y el collar (el rosa ya no se lee como lengua), borde del collar más fino; cola pequeña en `idle`/`happy`/`hurt` (la grande solo en `run`/`jump`); orejas de 9 px salvo en `run`, `jump` y `happy` (allí 8: tocarían la fila 0); en `hurt` los ojos son una X de 3×3. `idle 0` ocupa 581 px (antes 584): sigue sin bajar del área de Maryluna.
  - ❓ La versión luminosa (su despedida) no se hizo: queda pendiente, como dice el protocolo.
