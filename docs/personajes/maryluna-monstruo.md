# Maryluna (versión monstruo)

> **Estado:** ficha del concepto «monstruos del panadero». Reglas comunes de la manada en
> [nannukk-monstruo.md](./nannukk-monstruo.md#reglas-de-diseño-de-los-monstruos-para-toda-la-manada). Leyenda: ✅ lo dijo Jheison ·
> 💡 propuesta mía, por confirmar · ❓ pendiente.

## En una línea

✅ Pequeña, y **destaca por sus orejas: oye muchísimo**.

## Cómo se ve

- **Pelaje y colores:** ✅ como la perrita original: crema de pelo hirsuto, con la cabeza, las orejas y unas manchas del lomo en canela, cejas, barba y
  mechones sueltos (ver `docs/local/referencias/maryluna-*.jpg`).
- **Su distintivo:** ✅ **las orejas**. 💡 Es su **única exageración**: orejas enormes y expresivas, casi tan grandes como ella, que giran como antenas
  hacia lo que oye (como Dumbo o un fenec). En vez de cuernos, las orejas son lo más alto de su silueta.
- **Rasgos que la distinguen:** 💡 cuerpo diminuto y redondo, pelo desordenado, ojos atentos. ❓ La perrita real tiene la cola alta y
  peluda, pero el sprite del monstruo la quitó (sin cola se lee bichito de pie y no perrito sentado): ¿la recuperamos? Lo decide Jheison.
- **Adorno (collar):** ✅ **rosado fucsia**, el más saturado de los cuatro rosas, al cuello. En la foto lleva una pieza **negra** junto al rosa.
  Tono estándar `#e8338a` (estimado de la foto; ❓ confirmar).
- **Referencia:** `assetPerros/maryluna.zip` (copias en `docs/local/referencias/maryluna-1..4.jpg`).

## Personalidad

✅ Oye mucho. ✅ **La asustan los truenos.** ✅ Aúlla (como todos).
💡 Siempre con las orejas girando, atenta a todo; un susto de trueno le pega las orejas al cuerpo.
❓ Qué le gusta, cómo reacciona al ganar o perder, cómo trata a los demás.

## Talla y jugabilidad

- **Talla:** S (31–34 de alto de celda). ❓ Confirmar.
- **Cómo corre y salta:** 💡 ligera y atenta: corre con las orejas hacia atrás y las gira al saltar.
- **Fortaleza y debilidad:** 💡 **Solo de animación y de personalidad:** ligera y atenta, con las orejas girando hacia todo lo que oye; los truenos la asustan (pose `scared`, sin cambiar reglas).

## Poder y habilidades

- **Poder (de estrella):** 💡 **Oído fino:** con la estrella, **oye lo oculto**: los bloques secretos **suenan, se abren y sueltan galletas (+3 cada uno)**.
- ✅ **Regla:** el poder solo existe en el juego y solo se usa **mientras tiene la estrella** (como en Mario); no cambia el entrenamiento, la física ni el control de **un solo toque** ([PODERES.md](./PODERES.md)).
- **Sprites extra que pide:** 💡 `listen` (orejas erguidas y giradas), `scared` (truenos: orejas pegadas, temblor; solo personalidad), `howl`.
- ❓ Cuándo aúlla en el juego (✅ aúlla, como todos).

## En la historia

❓ En qué zona se rescata. 💡 Sus orejas podrían servir para encontrarla: se oye su aullido antes de verla.

## Estado de los sprites

- **Versión simple (2026-12-06, la que se exporta ahora):** reforma de toda la manada para que se lea limpia en pixel art y deje sitio a los accesorios y trajes de la tienda. Código en `tools/stream-assets/monster_maryluna_simple.py` (plantilla común en `monster_simple.py`; vista previa: `preview_monster_simple.py`). **Qué es:** bolita crema; **su rasgo, las orejas gigantes** abiertas como antenas, que se paran al escuchar y se pegan cuando truena; collar fucsia. Sin cuernos, pelitos, chapas ni sombras de más: una sola masa con un tono de sombra, ojos de punto y boca pequeña. Mismas animaciones, cuadros y celda que la minimalista (el juego no cambia nada). La minimalista de abajo ya no se exporta (sigue en `monster_maryluna_min.py` y en git).
- **Perrita original:** 🧪 hecha y sin conectar (`tools/stream-assets/pack_char_maryluna.py`, familia pequeña), con collar negro y franja rosa.
- **Versión minimalista (2026-11-21, la que sigue adelante):** 🧪 hecha con la receta de Nannukk, Zack, Kiana y Chocolate y conectada al pack (`pack_char_maryluna_monstruo.py` ahora la usa; se ve en
  el Laboratorio cuando se vuelva a exportar `export_pack.py`). Código en `tools/stream-assets/monster_maryluna_min.py` (vista previa: `preview_monster_maryluna_min.py` →
  `docs/local/maryluna-min-poses.png` y `maryluna-min-vs-anterior.png`). **Qué es:** un **frijolito** canela (cabeza y cuerpo, una sola masa redonda) con la cara y la barriga
  crema, ojos grandes y atentos con su brillo, boquita, cejas crema, mechones hirsutos que se salen por las mejillas y una barbita; sin cola, sin hocico y **sin cuernos**.
  **Su única exageración, las orejas:** dos palas altas que nacen estrechas, se ensanchan y acaban en punta roma, canela con el dentro rosa claro, casi tan altas como ella.
  **Collar fucsia** `#e8338a` con su pieza negra y la argolla. **Celda 41×34** (la de antes). **Animaciones:** `run` 4 (echada adelante, orejas atrás que aletean), `jump` 3
  (se agacha, sube girando las orejas), `hurt` 2 (orejas caídas a los lados), `idle` 2 (manitas al pecho, una oreja se mueve), `happy` 2, `howl` 3, **`listen` 2** (su poder:
  orejas erguidas, la de delante girada, la manita a la oreja y las ondas que le llegan) y **`scared` 2** (nubecita con rayo, orejas en avión, ojos apretados, tiembla). Retrato 32×32.
  ❓ Para Jheison: sin cuernos (como Chocolate: las orejas ya hacen de giro), ¿vale? · A 1× puede leerse algo «zorrito/corgi» por las orejas en punta. · La pose `scared` es solo
  de personalidad; aún no hay demo de poder en el Laboratorio.
- **Versión monstruo anterior (de capas):** ya no se exporta (sigue en `monster_maryluna.py` y en git). Estaba así: 🧪 prototipo hecho, solo en el Laboratorio de la manada (el juego no lo usa): `tools/stream-assets/monster_maryluna.py`
  (+ `pack_char_maryluna_monstruo.py`, `test_monster_maryluna.py`, `preview_monster_maryluna.py`). Es una **monstruita orejuda diminuta**:
  un frijolito crema de pelo hirsuto con la cabeza redonda canela, cara plana (sin hocico, boquita pequeña), ojos grandes y atentos,
  cejas y mechoncitos crema, **orejas gigantes en «V»** (altas y en punta, como en sus fotos, pero de punta roma y
  nacidas estrechas, no triángulos de zorro: canela con el dentro rosa claro y un pliegue; lo más alto de su silueta) y **dos cuernitos** romos con su anillo
  oscuro entre ellas. **Collar fucsia** fino `#e8338a` (el de la tabla) con la pieza negra de la foto y
  la argolla plateada, al cuello en todas las poses. Se tiene de pie: el cuerpo va debajo de la cabeza (sin lomo ni cola detrás),
  quieta lleva las manitas al pecho, y tiene dos piecitos con zapatillas y manoplas crema.
  - **Celda:** `META['cell']` 39×33 → **41×34 en el pack** (alto 33, rango 31–34), la misma celda que la Maryluna perra; la más pequeña
    de los monstruos hechos.
  - **Animaciones:** `run` 4 (ligera, las orejas echadas atrás), `jump` 3 (gira las orejas en el aire), `hurt` 2 (orejas caídas a los
    lados), `idle` 2 (las orejas se mueven un poquito), `happy` 2, `howl` 3 (la cabeza atrás, boca en «O» al cielo y ondas),
    `listen` 2 (su poder «oído fino»: orejas erguidas, la de delante girada, le llegan las ondas y brilla) y `scared` 2 (el trueno:
    nubecita con rayo, orejas pegadas a la cabeza, temblor) + retrato 32×32.
  - **Cómo verla:** `cd tools/stream-assets && ./.venv/bin/python preview_monster_maryluna.py` → `docs/local/maryluna-monstruo-poses.png`,
    `-silueta.png` y `-tallas.png`; en vivo, en el Laboratorio (`/chess-runner/laboratorio`) como «Maryluna (monstruo)».
  - **Auditoría r1** (`docs/local/noche2/informes/M6-r1.md`): parecido 7, que no parezca un perro 6 («chihuahua/Eevee cachorro»;
    los cuernitos se leían como orejitas de conejo), amable 9, legibilidad a 1×/2× 6 (la mitad de abajo, una masa crema; puntitos
    blancos sueltos; el `howl` a 1× una mancha), silueta 8, talla 8, animación 6 (`run` de frente, `howl` sin echar la cabeza atrás,
    ondas de `listen` sobre la oreja, `scared` en casco), coherencia con Nannukk 7, collar 9 (en el retrato, una barra pegada abajo).
    Del informe se aplicaron primero los cuernitos-nudo con anillo, las orejas de `scared` a los dos lados, el `howl` sin «morro»,
    las ondas de `listen` apartadas de la oreja y el pompón redondo.
  - **Qué cambió en r2:** la mitad de abajo en tres bloques (cuerpo crema · piernas de 2 px canela oscura, la lejana más oscura
    `leg_far` · zapatillas de 6 px con su borde), sin la mancha `coat_light` ni los puntos `body_shade` sueltos del cuerpo; un solo
    mechón claro por oreja y sin el brillo blanco de la manopla; manoplas como cuadradito crema de 3×3 con aro `coat_dark` (la lejana
    ya no lleva aro casi negro, ni se lee como estrellita «+»); `howl` con la cabeza atrás de verdad (`head=(-3, -3)` en 1–2,
    `ear_len=9`, orejas `(-68, -44)` para no tocar la fila 0), el collar se queda al cuello aunque la cabeza se eche atrás y las ondas
    salen de la boca «O»; `run` con la cabeza delante (`lean=2`, `head=(1, 0)`) y las orejas en una «V» echada atrás (`(-76, -12)`;
    en el bote se van más atrás, `(-80, -30)`, `ear_len=10`: aletean); retrato con el collar en arco bajo la barbilla. Pruebas nuevas
    (29 en total): cuernitos separados ≥ 3 px, orejas de `scared` a los dos lados de la cara, `run` conserva la «V», las ondas de
    `listen` no tocan la oreja, el `howl` echa la cabeza atrás, sin puntitos blancos sueltos, piernas y zapatillas abajo, collar del
    retrato en arco; la de «orejas atrás al correr» ahora se mide desde el centro de la cabeza (la cabeza va delante).
  - **Auditoría r2** (`docs/local/noche2/informes/M6-r2.md`): todo en 8 o más salvo «que no parezca un perro» (7,5: aire de
    fenec/chihuahua que venía de las propias orejas); su prototipo (ondas de `listen` curvas, motita de polvo, orejas largas del
    retrato) está aplicado.
  - **Pulido de la noche 2** (`docs/local/noche2/informes/pulir-maryluna.md`, hoja `pulir-maryluna-antes-despues.png`): lo que la
    acercaba al chihuahua/fenec era la oreja en triángulo ancho de base con el dentro marrón oscuro, más el lomo crema y el pompón
    detrás (un perrito sentado). Ahora las orejas son palas redondas de murciélago orejudo (base estrecha, lo más ancho arriba,
    dentro rosa tostado `ear_in` con dos pliegues `ear_rib`), el cuerpo es 1 px más estrecho y va centrado bajo la cabeza, sin cola,
    y quieta, aullando y escuchando lleva las manitas al pecho (en `listen` la de delante sube hacia la oreja); con el susto, las
    manitas suben. Las estrellas de `listen` 1 se apartan para no encerrar un hueco oscuro junto a la oreja. Pruebas nuevas
    (33 en total, las 4 fallan con el original): orejas en pala y no en triángulo, dentro rosa con pliegues, sin lomo ni cola
    detrás, manitas al pecho.
  - **Lo flojo (honesto):** ahora puede leerse algo «ratoncito/murciélago» (no perro, pero tampoco del todo monstruo: el giro sigue
    siendo solo los cuernitos); en `run` la oreja cercana va casi vertical y parece de conejo, y tapa a medias el cuernito derecho
    (echarla más atrás la tumba sobre la frente como un casco); a 2× los pliegues de la oreja se ven como un cuadriculado; a 1× la
    boca «O» del `howl` es una manchita; lo «hirsuto» y la barbita de la foto siguen apenas insinuados; el collar del monstruo
    (`#e8338a`) no es el rosa del sprite de la perra (`#ff6fb0`), decisión de Jheison.
  - **Pulido 2 de la noche 2** (`docs/local/noche2/informes/pulir-maryluna-2.md`, hoja `pulir-maryluna-2-antes-despues.png`): las
    orejas vuelven a ser **altas y en punta** como en sus fotos (hoja larga que nace estrecha y se afila hasta una punta roma de 3 px,
    `ear_len` 13 y «V» más erguida, `(-34, 32)`), con el dentro **rosa claro** `ear_in #e8908e` que contrasta con el canela a 1× y un
    solo pliegue (adiós al cuadriculado). En el `howl` la oreja de delante pasa detrás de la cabeza (la «O» queda limpia); en `run` el
    cuernito derecho lleva su propio contorno sobre la oreja; las manoplas cercanas llevan dos deditos canela oscuro; el collar es
    una cinta de 1 px fucsia sobre 1 px de borde. Pruebas: 38 (5 nuevas fallan con el original: oreja alta de punta roma, sobresale
    ≥ 6 px sobre los cuernitos, dentro que contrasta, cuernito aparte en `run`, collar fino; más la «O» limpia del `howl`).
    Lo flojo: con las orejas altas vuelve algo del aire de fenec (lo compensan la base estrecha, la punta roma, el rosa claro, los
    cuernitos y que no hay hocico ni lomo); en `run` 1/3 el cuernito derecho queda pegado al canto de la oreja.
  - **Pulido 3 de la noche 2** (`docs/local/noche2/informes/pulir-maryluna-3.md`): anillo de los cuernitos berenjena `#6e2f52`
    (se separa del contorno y del canela), punta de oreja curvada 1 px hacia fuera y abajo, ondas de `listen` en el azul `wave` del
    `howl`, collar más ancho en `howl`, paso de `run` más abierto y retrato con margen en las columnas 0 y 31. Pruebas: 40.
