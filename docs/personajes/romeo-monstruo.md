# Romeo (versión monstruo)

> **Estado:** ficha del concepto «monstruos del panadero». Reglas comunes de la manada en
> [nannukk-monstruo.md](./nannukk-monstruo.md#reglas-de-diseño-de-los-monstruos-para-toda-la-manada). Leyenda: ✅ lo dijo Jheison ·
> 💡 propuesta mía, por confirmar · ❓ pendiente.

## En una línea

✅ **Muy valiente para su tamaño**, y **adora a Nannukk**.

## Cómo se ve

- **Pelaje y colores:** ✅ como el perrito original: canela rojizo de pelo áspero (aire de terrier), cejas y barba de pelo áspero, hocico canoso, cola baja
  y recta (ver `docs/local/referencias/romeo-*.jpg`).
- **Su distintivo:** ✅ **las orejitas torcidas**. 💡 Es su **única exageración**: una oreja apunta hacia arriba y la otra cae, cada una por su lado.
- **Rasgos que lo distinguen:** 💡 pequeño con el pecho inflado, cejas pobladas y gesto decidido («aquí estoy yo»); un cuernito torcido a juego con las orejas.
- **Adorno (collar):** ✅ **rojo**, al cuello. Tono estándar `#e5483f`.
- **Referencia:** `assetPerros/Romeo.zip` (copias en `docs/local/referencias/romeo-1..4.jpg`).

## Personalidad

✅ Muy valiente para su tamaño. ✅ **Adora a Nannukk.** ✅ Aúlla (como todos).
💡 Se hace el grande: se planta delante de los enemigos más enormes. Imita a Nannukk (pisa fuerte, aúlla igual que ella, pero en pequeño).
❓ Qué lo asusta, cómo reacciona al ganar o perder.

## Talla y jugabilidad

- **Talla:** S–M (34–36 de alto de celda), el mayor de los pequeños. ❓ Confirmar.
- **Cómo corre y salta:** 💡 corre con el pecho adelante y salta con ímpetu, pero sin altura.
- **Fortaleza y debilidad:** 💡 **Solo de animación y de personalidad:** corre con el pecho adelante y mucho ímpetu; imita a Nannukk (pisa fuerte, aúlla como ella, pero en pequeño).

## Poder y habilidades

- **Poder (de estrella):** 💡 **Valiente ante todo:** con la estrella, **planta cara a las piezas grandes** (dama y rey), que **huyen y sueltan galletas (+4)**.
- ✅ **Regla:** el poder solo existe en el juego y solo se usa **mientras tiene la estrella** (como en Mario); no cambia el entrenamiento, la física ni el control de **un solo toque** ([PODERES.md](./PODERES.md)).
- **Sprites extra que pide:** 💡 `bark` (el ladrido, 2 cuadros), `howl`.
- ❓ Cuándo aúlla en el juego (✅ aúlla, como todos).

## En la historia

✅ Adora a Nannukk. ❓ En qué zona se rescata. 💡 Podría ser el primero en seguirla al rescatarlo, o quien más se alegra al encontrarla.

## Estado de los sprites

- **Versión simple (2026-12-06, la que se exporta ahora):** reforma de toda la manada para que se lea limpia en pixel art y deje sitio a los accesorios y trajes de la tienda. Código en `tools/stream-assets/monster_romeo_simple.py` (plantilla común en `monster_simple.py`; vista previa: `preview_monster_simple.py`). **Qué es:** bolita canela de hocico claro; **su rasgo, las orejitas torcidas** (una parada con la punta doblada y la otra caída como una solapa); collar rojo. Sin cuernos, pelitos, chapas ni sombras de más: una sola masa con un tono de sombra, ojos de punto y boca pequeña. Mismas animaciones, cuadros y celda que la minimalista (el juego no cambia nada). La minimalista de abajo ya no se exporta (sigue en `monster_romeo_min.py` y en git).
- **Perrito original:** 🧪 hecho y sin conectar (`tools/stream-assets/pack_char_romeo.py`, familia pequeña), con collar rojo.
- **Versión minimalista (2026-11-21, la que sigue adelante):** 🧪 hecha con la receta de Nannukk, Zack, Kiana y Chocolate; `pack_char_romeo_monstruo.py` ya la usa (falta
  volver a correr `export_pack.py` para que llegue al pack). Código en `tools/stream-assets/monster_romeo_min.py` (vista previa: `preview_monster_romeo_min.py` →
  `docs/local/romeo-min-poses.png` y `romeo-min-vs-anterior.png`). **Qué es:** un **ladrillito** canela rojizo (más alto que ancho, de esquinas redondas) con el
  **pecho inflado** que le sale por delante, sin hocico ni cola. **Su única exageración, las orejitas torcidas:** la de atrás de punta con la puntita doblada hacia
  delante y la de delante caída de lado como un trapito (con el revés claro). Ojos blancos decididos, **cejas canosas pobladas** bajadas hacia el centro, **barba
  canosa de abuelito** de mejilla a mejilla con una sonrisa de lado, manoplas y piecitos crema y el **collar rojo** con su chapita dorada. **Celda 43×36** (45×37 en
  el pack, como el anterior). **Animaciones:** `run` 4 (echado adelante, el pecho primero, la oreja caída bota), `jump` 3 (se agacha, sube recogido y decidido, sin
  mucha altura, cae con la boca abierta), `hurt` 2, `idle` 2 (puños en la cadera, la oreja de punta se mueve), `happy` 2, `howl` 3 (como Nannukk en pequeño),
  **`bark` 2** (el ladrido, con ondas) y **`brave` 2** (su poder: piernas abiertas, el pecho más inflado y un halo dorado). Retrato 32×32.
  Iterado en 4 rondas: la oreja caída parecía un brazo levantado (ahora cuelga y es más oscura), las cejas juntas sobre los ojos parecían **gafas** (ahora van
  separadas y más arriba), y el cuerpo inclinado salía torcido (ahora el ladrillito queda derecho y solo bota). ❓ **Sin cuernito**, como Chocolate (las orejas ya le
  dan el giro); ❓ el pecho inflado, tan abajo, puede leerse como barriga; ❓ a 1× la puntita doblada de la oreja es de 2–3 px.
- **Versión monstruo anterior (de capas):** ya no se exporta (sigue en `monster_romeo.py` y en git). Estaba así: 🧪 prototipo hecho (noche 2, M5), solo en el Laboratorio de la manada (`romeo_monstruo` en `pack.json`; el juego no
  lo usa). Dibujo en `tools/stream-assets/monster_romeo.py`, adaptador `pack_char_romeo_monstruo.py`, pruebas `test_monster_romeo.py`.
  - **Qué es:** un monstruito-terrier canela rojizo, pequeño y derecho: un cuerpo de judía con el **pecho inflado** delante, la cabeza
    redonda encima y dos piernecitas cortas con piecitos crema. Su única exageración, **las orejitas torcidas**: la de atrás de punta (con
    la puntita doblada) y la de delante caída hacia fuera. Cejas pobladas y barbita canosas (sin hocico), mechones ásperos en el lomo y
    la coronilla, un **cuernito torcido** crema y la cola baja y recta. Collar rojo `#e5483f` con chapita dorada, en todas las poses.
  - **Celda:** 43×36 (45×37 en el pack: 1 px más alta que el Romeo perro para que quepan las orejas al saltar; alto 36, talla S–M).
  - **Animaciones:** `run` 4 (pecho y cabeza por delante, la oreja caída bota), `jump` 3 (se agacha, bota recogido, sube poco), `hurt` 2,
    `idle` 2 (plantado, sonrisita valiente), `happy` 2, `howl` 3 (la cabeza atrás y la boca al cielo, como Nannukk en pequeño), `bark` 2
    (💡 el ladrido con rayitas) y `brave` 2 (💡 su poder de estrella: se planta, infla el pecho y brilla). Retrato 32×32.
  - **Cómo verlo:** `cd tools/stream-assets && ./.venv/bin/python preview_monster_romeo.py` → `docs/local/romeo-monstruo-poses.png`,
    `-silueta.png`, `-tallas.png`; o en el Laboratorio de la manada.
  - **Auditoría r1** (`docs/local/noche2/informes/M5-r1.md`): 8/**4**/9/6/6/7/6/7/9: con el cuerpo de judía horizontal, la cola detrás y
    una pata en cada punta se leía como un cachorrito sentado. **r2 aplicada** (con lo que el auditor probó en una copia): cuerpo
    **derecho** (más alto que ancho), cola más corta, cuernito con anillo oscuro, más alto y con la punta hacia delante, orejas más
    exageradas (la de punta echada atrás con la puntita doblada de 4 px; la caída, 2 px más larga), manos lejos de la cara (puño en la
    cadera al estar quieto, brazo alzado detrás de la cabeza), `jump` 1 con piernas, `brave` con un halo dorado de 1 px y el retrato con
    el cuernito nuevo y el collar en arco. Prueba nueva: el cuernito asoma por arriba en todas las poses.
  - **Auditoría r2** (`informes/M5-r2.md`): 8/6/9/7/8/7/7/8/10; aplicados sus arreglos: la oreja caída va detrás de la cara en `howl`
    (ya se ve la «O»), menos mancha canosa y boca con comisuras (no parece nariz sobre un hocico), el brazo alzado es el de atrás en
    `jump` 1 y `happy` 0 (la mano ya no parece la punta de la oreja). Prueba nueva: la boca del aullido se ve (≥ 10 px). Cerrado tras 2 rondas.
  - **Lo flojo (honesto):** **todavía puede leerse como un perrito** (lo que más pesa: nota 6–7): la cabeza grande con las orejas de
    terrier manda; ❓ para Jheison si se quiere un giro más monstruoso (cuernito mayor, cola distinta). Sin margen arriba (la oreja llega
    a la fila 1), así que no puede subir más al saltar; alto en reposo 33 (rango 34–36 de la celda: la celda cumple).
  - **Pulido de la noche 2** (`docs/local/noche2/informes/pulir-romeo.md`, antes/después en `pulir-romeo-antes-despues.png`): para que no
    se lea como perrito, el **cuernito torcido es grande y en espiral** (anillado crema/sombra, punta hacia delante), la cabeza **más ancha**
    (1 px más baja), la **barba canosa de abuelito de mejilla a mejilla** con sonrisa ancha y un dientecito de pala al centro (sin colmillos) (el collar baja 2 px para que se
    vea), la **oreja caída sale de lado como una hoja de trapo** (revés claro) en vez de colgar, y la cola acaba en una **borla canosa de
    piquitos**; la mano alzada de `jump` 1/`happy` 0 saluda por encima de la oreja. Prueba nueva: espiral del cuerno, barba ancha y borla.
