# Chocolate (versión monstruo)

> **Estado:** ficha del concepto «monstruos del panadero». Reglas comunes de la manada en
> [nannukk-monstruo.md](./nannukk-monstruo.md#reglas-de-diseño-de-los-monstruos-para-toda-la-manada). Leyenda: ✅ lo dijo Jheison ·
> 💡 propuesta mía, por confirmar · ❓ pendiente.

## En una línea

✅ **El más divertido de todos**: persigue gatos como un loquito, pero es muy tierno y tiene mucho humor.

## Cómo se ve

- **Pelaje y colores:** ✅ como el labrador del juego: marrón oscuro (de ahí «chocolate»), orejas caídas, hocico gris. Hoy es **el único personaje del juego**
  y la medida de las tallas (celda de 54×43).
- **Su distintivo:** 💡 **la mirada de loquito**: ojos saltones que se le escapan hacia un lado (¿ha visto un gato?) con pupilas muy chiquitas, y las
  orejas largas ondeando. Su humor se ve en la cara.
- **Rasgos que lo distinguen:** 💡 el más expresivo de la manada: lengua de lado, cejas que suben y bajan, siempre a punto de salir corriendo.
- **Adorno (collar):** ❓ hoy es **verde con franja naranja** (`#7fd35a`, `#f0903c`), el del juego. Jheison no ha dicho si cambia; se queda ese.
- **Referencia:** `assetPerros/chocolate.zip` y `assetPerros/chocolate/` (copias en `docs/local/referencias/choco-1..5.jpg`).

## Personalidad

✅ Persigue gatos como un loquito; el más divertido; muy tierno; mucho humor. ✅ Aúlla (como todos).
💡 Es el bufón de la manada y, a la vez, el más cariñoso. Un gato a la vista y se le olvida todo.
❓ Qué lo asusta, cómo reacciona al ganar o perder.

## Talla y jugabilidad

- **Talla:** M, la **referencia** de todas las tallas (40 de alto). ✅ de la tabla.
- **Cómo corre y salta:** 💡 entusiasta y un poco torpe: galopa con las orejas al viento y a veces frena tarde.
- **Fortaleza y debilidad:** 💡 **Solo de animación y de personalidad:** entusiasta y un poco torpe; frena tarde. Es el bufón de la manada.

## Poder y habilidades

- **Poder (de estrella):** 💡 **Persecución de gatos:** con la estrella, **aparece un gato bonus** que cruza el nivel y Chocolate **lo persigue como un loquito**: **+10 galletas si lo alcanza**. Conserva además los **poderes de campaña** que ya existen (`config/runner-powers.ts`, pasivos del perrito).
- ✅ **Regla:** el poder solo existe en el juego y solo se usa **mientras tiene la estrella** (como en Mario); no cambia el entrenamiento, la física ni el control de **un solo toque** ([PODERES.md](./PODERES.md)).
- **Sprites extra que pide:** 💡 `dash` (la carrerita), `stare` (mira embobado a un gato), `howl`.
- ❓ Cuándo aúlla en el juego (✅ aúlla, como todos).

## En la historia

✅ Persigue gatos. 💡 Es el protagonista con el que se empieza. Su pique con **NG, la gatita** (la perseguía y ella se le escapaba) era una fuente de humor; NG ya no está
(ver [Luna y NG](./HISTORIA.md#luna-y-ng-se-rescatan-y-en-un-punto-de-la-historia-se-van)). ❓ Si ese pique se queda como un recuerdo cariñoso y si Chocolate sigue siendo el personaje inicial.

## Estado de los sprites

- **Versión simple (2026-12-06, la que se exporta ahora):** reforma de toda la manada para que se lea limpia en pixel art y deje sitio a los accesorios y trajes de la tienda. Código en `tools/stream-assets/monster_choco_simple.py` (plantilla común en `monster_simple.py`; vista previa: `preview_monster_simple.py`). **Qué es:** bolita marrón de hocico crema con orejas caídas que se balancean; **su rasgo, la mirada de loquito** (dos ojazos blancos saltones de pupila chiquita); collar verde con la franja naranja. Sin cuernos, pelitos, chapas ni sombras de más: una sola masa con un tono de sombra, ojos de punto y boca pequeña. Mismas animaciones, cuadros y celda que la minimalista (el juego no cambia nada). La minimalista de abajo ya no se exporta (sigue en `monster_choco_min.py` y en git).
- **Perrito original:** ✅ **en el juego** (`runner.dog_animations()`, `dog.py`); su versión de manada es `pack_char_choco.py`.
- **Versión minimalista (2026-11-03, la que sigue adelante):** 🧪 hecha con la receta de Nannukk, Zack y Kiana y **ya exportada al pack** (se ve en el Laboratorio; el juego sigue usando el perrito de siempre para Choco,
  ver el aviso de abajo). Código en `tools/stream-assets/monster_choco_min.py` (vista previa: `preview_monster_choco_min.py`); `pack_char_choco_monstruo.py` ahora la usa. **Qué es:** un **bufón de pera**: una cabezota
  redonda sobre un cuerpecito más ancho, marrón chocolate, **echado un poco hacia delante** (siempre a punto de salir corriendo), sin hocico ni cola. **Su única exageración, la cara de loquito:** ojos blancos
  **saltones** y desiguales (asoman por encima de la cabeza) con pupilas de 2×2 que se le escapan a un lado, **cejas canosas gordas** que suben, bajan y se tuercen, y una sonrisa con un **dientecito de pala**; la lengua
  (de lado) solo sale donde la pide la pose. **Orejas largas** como dos cintas marrones con la punta canosa (ondeando al correr, caídas en reposo), manoplas crema, zapatillas crema, manchita blanca del pecho y el
  **collar verde con franja naranja** del juego con su chapita dorada. **Celda 54×43** (`pack.json` no cambia). **Animaciones:** `run` 4 (echado adelante, brazos de molinillo), `jump` 3 (decidido, cara de susto en el
  aire, lengua fuera al caer), `hurt` 2, `idle` 2 (mira a un lado y al otro, las cejas bailan), `happy` 2, `howl` 3, **`dash` 2** (su poder: casi tumbado hacia delante con rayas de velocidad) y **`stare` 2** (embobado ante un
  gato: pupilas al gato, boquita abierta con la lengua, babita y «!»). Retrato 32×32. ✅ **Tiene su demo de poder en el Laboratorio** («Poderes de estrella»): con la estrella se queda embobado ante un gato bonus, sale tras él con
  `dash` (el suelo pasa el doble de rápido) y, al alcanzarlo, +10 galletas. ❓ Los cuernitos romos de la ficha no están (las cejas y las orejas ya le dan el giro); ❓ las orejas se parecen a un par de brazos en `happy` y `howl`.
- **Versión monstruo anterior (de capas):** ya no se exporta (sigue en `monster_choco.py` y en git). Estaba así: 💡 **prototipo hecho**, solo en el Laboratorio de la manada (`choco_monstruo`, «Chocolate (monstruo)»); el juego
  no lo usa. ⚠️ Es el que más cambia si llega al juego: el «perrito» está en todo el código, los textos y los E2E.
  - **Qué es:** un monstruito-bufón chocolate de pie sobre dos zapatillas crema, con manoplas, una **cabezota redonda** sobre un
    cuerpecito de pera y **sin hocico ni cola**. Su exageración es **la cara**: ojos saltones blancos y desiguales (el de delante asoma
    por fuera de la cabeza) con **pupilas de 2×2** que se escapan a un lado, **cejas canosas gordas** (separadas) que suben, bajan y se
    tuercen, y una **sonrisa con un dientecito de pala al centro**; la lengua sale solo al caer del salto, en `happy` y embobado con el gato. Las
    orejas largas son **dos cintas cortas y rizadas** (un tirabuzón hacia arriba y otro en «J» hacia atrás) con un pompón canoso
    chiquito; dos **cuernitos romos con anillo oscuro** de 7 px entre dos claros (punta crema arriba, pie crema abajo); la manchita
    blanca del pecho bajo la chapita; filo claro arriba. **Collar verde con franja naranja** (`#7fd35a` / `#f0903c`) al cuello, encima
    de los brazos, en todas las poses, con la chapita como **moneda dorada** (sin cruz).
  - **Celda:** 52×42 (`META['cell']`) → **54×43 en el pack**, la del Choco perro (talla M, alto 42 en el rango 40–42).
  - **Animaciones:** `run` 4 (echado adelante, brazos de molinillo, ojos de loquito, boca abierta con el dientecito), `jump` 3 (se agacha
    decidido, sube con cara de susto encogiendo el cuerpo bajo la cabeza con los pies recogidos a la vista, cae con la lengua fuera),
    `hurt` 2 («> <», cejas de pena, estrellitas), `idle` 2 (mira a un lado y al otro, las cejas bailan), `happy` 2 (ojos en «^», boca
    abierta, brazos abiertos), `howl` 3 (la cabeza atrás con los cuernos hacia la nuca, «O» sin labio al cielo, ondas), `dash` 2 (su
    poder, la Persecución de gatos: casi tumbado, rayas de velocidad) y `stare` 2 (embobado: pupilas al gato, boquita abierta con la
    lengua asomando, gotita y «!») + retrato 32×32.
  - **Cómo verlo:** Laboratorio de la manada (`/chess-runner/laboratorio`) o, desde `tools/stream-assets`,
    `./.venv/bin/python preview_monster_choco.py` → `docs/local/choco-monstruo-{poses,silueta,tallas,noche}.png`.
    Código: `monster_choco.py`, `pack_char_choco_monstruo.py`; pruebas: `test_monster_choco.py` (34).
  - **Auditoría r1** (`docs/local/noche2/informes/M8-r1.md`): parecido **7**, que no parezca un perro **6**, amable 9, legibilidad
    **7**, silueta 8, proporción 8, animación **7**, estilo 8, collar 9. Las cintas eran orejas de sabueso de 18 px y, con la lengua
    fuera, se leía «perrito de dibujos»; cejas en barra; pompón = tercera mano; manchita del pecho tapada; `jump` subía 3 px;
    `howl` sin cabeza atrás y con una «O» de labio claro que parecía un ojo rojo; `happy` 0 con tercer brazo; chapita con «+».
    Aplicados del informe: cejas separadas, cintas que se afinan con pompón chico, manchita del pecho bajo la chapita.
  - **Ronda 2:** cintas **cortas y rizadas** (≤ 11 px desde la cabeza; en `idle` una de pie con el rizo arriba y otra en «J» atrás:
    IoU de silueta 0,51–0,73 con los demás); **lengua solo donde la pide la pose** (en `idle`, `run` y `dash` sonrisa o boca abierta
    con un dientecito, también en el retrato); **cuernos con el anillo entre dos claros** y 1 px más ancho que el cuerno;
    `howl` con la **cabeza 5 px más atrás** y los cuernos a la nuca, «O» sin labio claro y más alta que ancha; `jump` **sube 7 px**
    (la cabeza baja 1 px en todos los cuadros de suelo para dejar techo; en el aire el cuerpo se encoge bajo la cabeza y las dos
    zapatillas asoman debajo); `happy` 0 sin tercer brazo; chapita sin cruz; los hombros nunca suben a la altura de la boca.
    Pruebas nuevas (10, una sustituye a la de la lengua): lengua y dientecito, manos que no tapan la boca, anillo entre claros,
    cintas cortas, `happy` sin tercer brazo, salto ≥ 6 px, pies a la vista en el aire, cabeza atrás en `howl`, «O» sin labio,
    chapita 3×3 llena y manchita del pecho visible.
  - **Lo flojo (honesto):** a 1× las cintas rizadas se leen como un **mechón** detrás de la cabeza más que como cintas (la coronilla
    sigue cargada: cuernos + cejas + rizos); en `jump` 1 la «O» de susto queda pegada al collar y el cuerpo encogido es casi una bola;
    la cabeza del `howl` va atrás pero no rota (los ojos cerrados y la «O» la inclinan); su silueta en reposo es la más compacta
    hasta ahora (la más cercana, Zack y Romeo con 0,73); en `jump` 1 la «O» de susto va pegada al collar.
  - **Auditoría r2** (`docs/local/noche2/informes/M8-r2.md`): 8/8/9/8/8/8/8/8/9 con sus arreglos aplicados: el «colmillito» de lado (1×2 px, se leía como canino) pasa a ser un **dientecito de pala al centro**, como Nannukk; la cinta en «J» va atrás en `idle` y `hurt` (delante parecía un brazo sacando bíceps). Cerrado tras 2 rondas.
