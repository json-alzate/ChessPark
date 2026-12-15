# Tony (versión monstruo)

> **Estado:** ficha del concepto «monstruos del panadero». Reglas comunes de la manada en
> [nannukk-monstruo.md](./nannukk-monstruo.md#reglas-de-diseño-de-los-monstruos-para-toda-la-manada). Leyenda: ✅ lo dijo Jheison ·
> 💡 propuesta mía, por confirmar · ❓ pendiente.

## En una línea

✅ Valiente, cazador y escapista: el que no hay manera de acorralar.

## Cómo se ve

- **Pelaje y colores:** ✅ como el perro original: negro de pelo largo, pecho blanco (una franja que baja por el pecho), hocico canoso, ojos color miel,
  flecos en orejas, pecho, patas y cola (ver `docs/local/referencias/tony-*.jpg`). El resto de colores, ❓ los irá dando Jheison.
- **Su distintivo:** ❓ por decidir. 💡 **El pecho blanco y el pelo largo y desordenado** (lo que lo hace «un matorral con patas»).
- **Rasgos que lo distinguen:**
  - 💡 **Silueta ágil y alargada**, de talla media (M), con las **orejas grandes y dobladas** como antenas que se mueven al cazar:
    distinta del bolón de Nannukk y del monolito de Zack.
  - 💡 **Cuernitos pequeños** (los más chicos de la manada para su talla) y ojos de mirada atenta, color miel.
  - 💡 **Sonrisa ladeada y traviesa**, con gesto de «no me atrapas».
- **Adorno (collar):** ✅ **azul**, al cuello. Solo el color. Tono estándar `#3d7be0` (en su foto lleva un collar oscuro con piezas rojas y azules). 💡 Guiño: en una de sus fotos lleva una **corbatita de papel azul
  con lunares**; podría ser una chapita colgando del collar.
  ⚠️ Cerca del azul: Luna (turquesa) y la gatita (celeste) tienen collares provisionales azulados; ❓ hay que distinguirlos.
- **Referencia:** `assetPerros/tony.zip` (copias en `docs/local/referencias/tony-1..4.jpg`).

## Personalidad

✅ **Muy valiente, cazador, escapista.** ✅ **Lo asustan los juegos pirotécnicos** (lo único que le da miedo).
💡 Contraste gracioso: el más valiente de la manada se esconde con las orejas pegadas cuando truena un cohete.
❓ Qué le gusta, cómo reacciona al ganar o perder, cómo trata a los demás.

## Talla y jugabilidad

- **Talla:** M, un poco más grande que Chocolate (tabla de tallas). ❓ Confirmar.
- **Cómo corre y salta:** 💡 **veloz y nervioso**: arranca rápido, cambia de dirección en el aire y aterriza ya corriendo.
- **Fortaleza y debilidad:** 💡 **Solo de animación y de personalidad:** **veloz y nervioso**; el más valiente, salvo con los cohetes (pose `scared`, sin cambiar reglas).

## Poder y habilidades

- **Poder (de estrella):** 💡 **Cacería:** con la estrella, **caza a las piezas que se mueven** (caballos y alfiles) que tenga cerca: **+3 galletas por pieza cazada**.
- ✅ **Regla:** el poder solo existe en el juego y solo se usa **mientras tiene la estrella** (como en Mario); no cambia el entrenamiento, la física ni el control de **un solo toque** ([PODERES.md](./PODERES.md)).
- **Sprites extra que pide:** 💡 `pounce` (el zarpazo, 2 cuadros), `scared` (cuando hay fuegos artificiales), `howl`.
- ❓ Cuándo aúlla en el juego (✅ aúlla, como todos).

## En la historia

❓ En qué zona se rescata. 💡 Siendo escapista, podría estar «perdido» o atrapado en una zona y escapar solo, pidiendo que lo alcancen.

## Estado de los sprites

- **Versión simple (2026-12-06, la que se exporta ahora):** reforma de toda la manada para que se lea limpia en pixel art y deje sitio a los accesorios y trajes de la tienda. Código en `tools/stream-assets/monster_tony_simple.py` (plantilla común en `monster_simple.py`; vista previa: `preview_monster_simple.py`). **Qué es:** bolita negra de orejitas caídas y ojos blancos; **su rasgo, el pecho blanco**, un babero que se ve de lejos; collar azul. Sin cuernos, pelitos, chapas ni sombras de más: una sola masa con un tono de sombra, ojos de punto y boca pequeña. Mismas animaciones, cuadros y celda que la minimalista (el juego no cambia nada). La minimalista de abajo ya no se exporta (sigue en `monster_tony_min.py` y en git).
- **Perro original:** 🧪 hecho y sin conectar (`tools/stream-assets/pack_char_tony.py`, familia `lab`), con collar naranja de prueba.
- **Versión minimalista (2026-11-21, la que sigue adelante):** 🧪 hecha con la receta de Nannukk, Zack, Kiana y Chocolate; `pack_char_tony_monstruo.py` ya la usa (falta
  volver a correr `export_pack.py` para que llegue al pack). Código en `tools/stream-assets/monster_tony_min.py` (vista previa: `preview_monster_tony_min.py` →
  `docs/local/tony-min-poses.png` y `tony-min-vs-anterior.png`). **Qué es:** **un matorral con patas**: una cúpula negra (con un filo claro arriba para que se lea
  sobre fondos oscuros) que se abre en campana, sin hocico ni cola. **Su única exageración, el pelo largo y desordenado:** todo el borde va **a picos** (los flecos que
  cuelgan, el penacho de atrás, los mechones de la coronilla y las orejas largas de flecos); ningún otro de la manada tiene el borde así. Ojos blancos con el **iris
  color miel** (no ojos de gato), el de atrás entrecerrado de travieso, **cejas canosas** (una arriba y otra abajo), la **sonrisa ladeada** canosa, la **franja blanca**
  del pecho y el **collar azul** con la **corbatita de papel de lunares**. **Celda 52×42** (54×43 en el pack, como el anterior). **Animaciones:** `run` 4 (inclinado
  hacia delante, los flecos y las orejas al viento), `jump` 3 (se encoge, sale con los ojos enormes y cae ya corriendo con las orejas de punta), `hurt` 2, `idle` 2
  (la mirada traviesa de un lado al otro, una oreja que se levanta), `happy` 2, `howl` 3, **`pounce` 2** (su poder, la cacería: agazapado ancho con las orejas de punta
  y la mirada fija con una chispa, y lanzado con rayas de velocidad) y **`scared` 2** (los cohetes: chispas de colores, ojos enormes, las manos a la cara y tiembla).
  Retrato 32×32. Iterado en 4 rondas: la primera, un dardo largo y tumbado, se leía como **un gato negro echado** (ojos todo naranja); pasó a la cúpula de flecos de
  pie, con iris miel sobre blanco, y las orejas, negro sobre negro, llevan su propio contorno. ❓ Las orejas colgando apenas se ven a 1× (solo su contorno);
  ❓ las orejas de punta de `pounce`/`jump` pueden leerse como cuernos; ❓ sin cuernitos (ningún minimalista pequeño los lleva).
- **Versión monstruo anterior (de capas):** ya no se exporta (sigue en `monster_tony.py` y en git). Estaba así: 🧪 prototipo hecho (noche 2, M4, 2 rondas), solo en el Laboratorio de la manada (`tony_monstruo` en `pack.json`; el
  juego no lo usa). Dibujo en `tools/stream-assets/monster_tony.py`, adaptador `pack_char_tony_monstruo.py`, pruebas `test_monster_tony.py`.
  - **Qué es:** una criatura-hurón de peluche negra, larga y ágil (su única exageración: el cuerpo largo, una salchicha inclinada de la
    cadera al hombro), que va **sobre dos patas** con **zapatillas blancas** y **manoplas blancas**, como el resto de la manada. Cabeza
    redonda y peluda (mechones en la nuca), sin hocico, con ojos grandes color miel de pupila redonda, la boca y las **cejas canosas** y la
    sonrisa ladeada. Las **orejas son antenas** (un hilo claro con un mechón canoso en la punta). Los cuernitos más chicos de la manada,
    **en la frente**. Cola de plumero **baja y recta**. Una veta canosa en la barriga (la franja del pecho, sin blanco desde el pulido de la noche 2). Un **filo claro**
    en todo el borde de arriba para que se lea sobre fondos oscuros. Collar azul `#3d7be0` con la **corbatita de papel de lunares**,
    encima de todo en todas las poses y en el retrato.
  - **Celda:** 52×42 (54×43 en el pack, como el Tony perro; alto 42, talla M). Alto del dibujo: `run` 37–39, `idle` 40–41, `jump` 29–32.
    Solape de la silueta de carrera (a la misma talla): Kiana 0,58, Nannukk 0,59, Zack 0,58, Romeo 0,68 (en la ronda 1, Kiana daba 0,75).
  - **Animaciones:** `run` 4 (inclinado como un dardo, los pies bajo la cadera, las manos delante del pecho, las antenas atrás, 12 fps),
    `jump` 3 (se encoge, sale en flecha con la nariz arriba y cae con la nariz abajo), `hurt` 2 (`> <` canoso, las manos bajas), `idle` 2
    (erguido, una antena que se mueve), `happy` 2 (salta con las manos arriba), `howl` 3, `pounce` 2 (agazapado con la mirada fija y
    lanzado con las manos por delante) y `scared` 2 (los cohetes). Retrato 32×32.
  - **Ronda 2 (tras la auditoría `docs/local/noche2/informes/M4-r1.md`, nota 5 en «no parece un gato»):** la cola ya no sube nunca
    (se quitaron las colas `up`, `wag` y `flick`); la carrera pasó de cuatro apoyos a dos patas inclinadas; patas finas de animal → patitas
    cortas con zapatillas, manitas → manoplas con pulgar; los cuernitos pasaron a la frente; el tallo de la antena se ve (un hilo claro);
    pupila redonda y grande en vez de un puntito (ojos de gato); mancha canosa chica más cejas canosas (antes era el morro de un gato
    esmoquin); filo claro de 1 px arriba (cabeza, lomo, cola, antenas); `hurt` con las manos bajas, y los ojos `> <` y los cerrados
    pintados en canoso (en negro no se veían sobre el pelaje); retrato con las antenas enteras (ya no orejas de ratón); `pounce` 0 con la
    corbatita entera (14 px); la franja blanca y los flecos de la barriga ahora se ven. Pruebas nuevas: la cola no pasa de los ojos en
    `run`/`idle`, zapatillas y manoplas blancas, legible sobre fondo oscuro (filo claro) y la corbatita ≥ 12 px en todo; la proporción
    de la carrera bajó de ≥ 1,4 a ≥ 1,3 (corre más erguido; da 1,32).
  - **Cómo verlo:** `cd tools/stream-assets && ./.venv/bin/python preview_monster_tony.py` → `docs/local/tony-monstruo-poses.png`,
    `-silueta.png`, `-tallas.png`; o en el Laboratorio de la manada.
  - **Auditoría (2 rondas):** r1 7/5/9/6/7/7/7/7/9 (se leía como gato negro) → r2 8/7/9/8/8/8/7/8/10 (`docs/local/noche2/informes/M4-r*.md`),
    con sus arreglos aplicados: `> <` de `hurt` en blanco con borde y sin cejas, boca de `scared` en «o», polvo gris lila, cuernitos
    juntos en el centro de la frente. Cerrado.
  - **Lo flojo (honesto):** a 1× la antena echada atrás de `run` todavía puede leerse como una oreja larga y caída (el tallo es de 1 px y
    el mechón queda cerca de la nuca); con tantos blancos juntos bajo la cara (franja, corbatita, manopla) el pecho se ve algo
    recargado; el cuerpo «matorral» sigue siendo bastante liso (los flecos son de 2 px); `pounce` 0 y `jump` 0 se parecen (los dos
    agazapados). El Tony perro sigue con el collar naranja de prueba (`#ff8a2b`): no se tocó. ❓ Falta que lo revise Jheison.
  - **Pulido de la noche 2 (§2.8, `docs/local/noche2/informes/pulir-tony.md`):** antenas en «V» que suben de la coronilla con una bolita chica encima (ya no una oreja caída tras la nuca; en el golpe y el susto se doblan como flor mustia), cuernitos que apenas asoman (ya no orejitas de gato), pecho sin blanco (una veta canosa: manda la corbatita), y `pounce` 0 distinto de `jump` 0 (largo y plano, cola tiesa, estrella en los ojos y antenas hacia la presa con las puntas encendidas; `jump` 0 es un muelle alegre). 25 pruebas (2 nuevas). Lo que queda flojo: el cuerpo «matorral» sigue liso, y a 2× las antenas de `pounce` 0 se juntan con los cuernitos.
