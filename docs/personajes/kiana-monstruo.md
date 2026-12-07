# Kiana (versión monstruo)

> **Estado:** ficha del concepto «monstruos del panadero». Reglas comunes de la manada en
> [nannukk-monstruo.md](./nannukk-monstruo.md#reglas-de-diseño-de-los-monstruos-para-toda-la-manada). Leyenda: ✅ lo dijo Jheison ·
> 💡 propuesta mía, por confirmar · ❓ pendiente.

## En una línea

✅ Serenísima y tranquila: le gusta dormir, correr y jugar.

## Cómo se ve

- **Pelaje y colores:** ✅ como la husky original: cobriza (rojiza) y blanca; manto cobrizo en el lomo y la nuca, gorro redondo que deja la cara blanca y
  abierta, ojos ámbar, nariz color hígado, cola clara por debajo (ver `docs/local/referencias/kiana-*.jpg`). El resto, ❓ lo irá dando Jheison.
- **Su distintivo:** ❓ por decidir. 💡 **La cara blanca y abierta con el gorro cobrizo**, y los ojos ámbar, tranquilos y entrecerrados.
- **Rasgos que la distinguen:**
  - 💡 **Silueta redondeada y alargada, como un cojín o una almohada** (para que se lea distinta del bolón de Nannukk y del monolito de Zack).
  - 💡 **Cuernitos romos y curvos hacia delante, como orejitas dobladas**, y la cola enroscada como una almohadilla.
  - 💡 **Gesto dormilón:** ojos entrecerrados, sonrisa suave, a veces un «zzz».
- **Adorno (collar):** ✅ **rosado, pero distinto del de Nannukk**. En sus fotos el collar es **fino y de un rosa apagado** (como rosa antiguo, con
  tachuelas). Tono estándar: **rosa antiguo** `#c98a9c` (estimado de las fotos, que tienen poca luz). Los cuatro rosas de la manada están
  repartidos en la [tabla de collares del README](./README.md#collares-de-la-manada).
- **Referencia:** `assetPerros/Kiana.zip` (copias en `docs/local/referencias/kiana-1..4.jpg`).

## Personalidad

✅ Muy muy serena y tranquila. Le gusta **dormir, correr y jugar**. ✅ **No la asusta nada.** ✅ Es muy **curiosa**. ✅ Aúlla (como todos).
💡 Es dormilona pero se despierta para jugar y correr: tranquila hasta que hay un juego, y siempre husmeando lo que no conoce.
❓ Cómo reacciona al ganar o perder.

## Talla y jugabilidad

- **Talla:** L (tabla de tallas), un poco menor que Zack. ❓ Confirmar.
- **Cómo corre y salta:** 💡 **corre ligera y juguetona** y **rebota** al saltar, como quien juega; al quedarse quieta, **se echa a dormir**.
- **Fortaleza y debilidad:** 💡 **Solo de animación y de personalidad:** corre **ligera y juguetona** y rebota al saltar; quieta, se echa a dormir.

## Poder y habilidades

- **Poder (de estrella):** 💡 **Desentierra galletas** (es curiosa y husmea): con la estrella, **olfatea el camino y desentierra las galletas ocultas bajo el suelo** (brillos en el nivel): **+1 por cada una**, y las del camino se le juntan solas.
- ✅ **Regla:** el poder solo existe en el juego y solo se usa **mientras tiene la estrella** (como en Mario); no cambia el entrenamiento, la física ni el control de **un solo toque** ([PODERES.md](./PODERES.md)).
- **Sprites extra que pide:** 💡 `dig` (hocico al suelo y tierra volando, 2 cuadros), `sleep` (dormida y enroscada, como `idle` alternativo), `howl`.
- ❓ Cuándo aúlla en el juego (✅ aúlla, como todos).

## En la historia

❓ En qué zona se rescata. 💡 Podría estar dormida en su zona y despertar al llegar la manada.

## Estado de los sprites

- **Versión simple (2026-12-06, la que se exporta ahora):** reforma de toda la manada para que se lea limpia en pixel art y deje sitio a los accesorios y trajes de la tienda. Código en `tools/stream-assets/monster_kiana_simple.py` (plantilla común en `monster_simple.py`; vista previa: `preview_monster_simple.py`). **Qué es:** almohada cobriza con la cara y la barriga blancas, **más delgada desde el 2026-12-07** (cuerpo de 31 px de ancho en vez de 39, con la barriga, las orejas y los ojos más juntos; la celda 58×47 no cambia); **su rasgo, los ojos ámbar entrecerrados** (su mirada de siempre); collar rosa antiguo. Sin cuernos, pelitos, chapas ni sombras de más: una sola masa con un tono de sombra, ojos de punto y boca pequeña. Mismas animaciones, cuadros y celda que la minimalista (el juego no cambia nada). La minimalista de abajo ya no se exporta (sigue en `monster_kiana_min.py` y en git).
- **Husky original:** 🧪 hecho y sin conectar (`tools/stream-assets/pack_char_kiana.py`, familia `husky`), con collar azul de prueba.
- **Versión minimalista (2026-11-03, la que sigue adelante):** 🧪 hecha con la receta de Nannukk y Zack y **ya exportada al pack**. Código en `tools/stream-assets/monster_kiana_min.py`
  (vista previa: `preview_monster_kiana_min.py`, con la comparación con la anterior en silueta y a 1× y 2×); `pack_char_kiana_monstruo.py` ahora la usa. **Qué es:** una **almohada viva**
  de una sola masa, **compacta (36×26, casi cuadrada: la primera salió demasiado ancha)**, con el **lomo hundido** (su única exageración: se lee distinta del bolón de Nannukk y del huevo de Zack); manto cobrizo en el lomo y los lados, gorro con un piquito
  entre los ojos y la **cara blanca y abierta**, cejas blancas, **ojos ámbar entrecerrados** (el párpado es pelaje cobrizo que se funde con el gorro y **son los mismos en todos los cuadros de la carrera**: en la primera alternaban y parpadeaban raro) y sonrisa suave; **dos orejitas dobladas crema** (los cuernitos romos, caídos hacia fuera desde las esquinas de arriba; con la forma anterior parecían tallos de calabaza), brazos cobrizos con manopla blanca y piecitos blancos; **collar fino rosa antiguo `#c98a9c`** con tres tachuelas. Sin cola ni hocico. **Celda 58×47** (`pack.json` no cambia).
  **Animaciones:** `run` 4 (rebota en cada paso: se aplasta al apoyar y se estira en el aire), `jump` 3 (rebota: se aplasta, sale estirada y cae redondita), `hurt` 2, `idle` 2 (con su galleta), `happy` 2,
  `howl` 3, **`dig` 2** (su poder: la cara al suelo, tierra volando y una galleta que asoma de un montoncito con su brillo) y **`sleep` 2** (aplastada como una almohada, ojos cerrados y la «z»).
  Retrato 32×32; la carita del mapa de 12×12 se queda como estaba. ❓ La cola enroscada de la ficha no está (ninguno del estilo nuevo lleva); ✅ **Tiene su demo de poder en el Laboratorio** («Poderes de estrella»): con la estrella, los brillos del suelo delatan galletas enterradas, las desentierra con `dig` (+1 cada una) y las del camino se le juntan solas.
- **Versión monstruo anterior (la criatura-cojín de capas):** ya no se exporta (sigue en `monster_kiana.py` y en git). Estaba así: 🧪 prototipo hecho (noche 2, M3), solo en el Laboratorio de la manada (`kiana_monstruo` en `pack.json`; el juego no
  la usa). Dibujo en `tools/stream-assets/monster_kiana.py`, adaptador `pack_char_kiana_monstruo.py`, pruebas `test_monster_kiana.py`.
  - **Qué es:** una criatura-cojín cobriza, ancha y baja (su única exageración: el cuerpo de almohada, con las dos esquinas de arriba
    pellizcadas y un botón de capitoné en el costado), sobre dos piecitos blancos. Cara blanca y abierta con el gorro cobrizo redondo, una
    gotita cobriza entre los ojos y las cejas blancas; ojos ámbar entrecerrados (párpado curvo, tranquila); cuernitos crema doblados hacia
    delante; la cola clara asoma enroscada por detrás. Collar fino rosa antiguo `#c98a9c` con tres tachuelas, en todas las poses y el retrato.
  - **Celda:** 56×46 (58×47 en el pack, como la Kiana perra; alto 46, talla L). Más baja y más ancha que Zack, que es de su talla.
  - **Animaciones:** `run` 4 (rebota en cada paso), `jump` 3 (se aplasta, sale estirada con los pies recogidos y cae redondita; sube 8 px),
    `hurt` 2, `idle` 2 (ojos entrecerrados, con su galleta), `happy` 2, `howl` 3 (el frente del cojín se levanta, la cara mira al cielo,
    ondas), `dig` 2 (su poder: la cara al suelo, tierra volando por encima del lomo y una galleta que asoma con brillo) y `sleep` 2
    (echada y aplastada, ojos cerrados, la «z»). Retrato 32×32.
  - **Cómo verla:** `cd tools/stream-assets && ./.venv/bin/python preview_monster_kiana.py` → `docs/local/kiana-monstruo-poses.png`,
    `-silueta.png`, `-tallas.png`; o en el Laboratorio de la manada.
  - **Auditoría (2 rondas, noche 2):** r1 7/6/6 en legibilidad, animación y collar → arreglado: la pierna y el brazo bajo van detrás de la
    cara (sin «segunda boca»), el collar sube al cuello, la galleta ya no tapa el ojo, `dig` con la cara al suelo y la galleta que asoma
    del montoncito, sin la esquina de delante (parecía otra oreja), lomo hundido (cojín, no pan de molde), cuernos con anillo oscuro,
    botón liso y ojos dormilones al pisar en `run`; r2: 8/8/9/7/9/8/7/8/8 y sus arreglos aplicados (brazo cercano fuera en `jump` 2 y
    `happy` 1, una sola estrella en `dig`, `sleep` **enroscada** con la cola delante sobre la nariz). Informes en `docs/local/noche2/informes/M3-r*.md`.
  - **Lo flojo (honesto):** aún puede leerse como **hámster** (naranja y blanco, ojos redondos al correr); en `howl` el ojo lejano roza el
    borde de la cara; las piernas blancas sobre la barriga blanca se leen poco. La Kiana perra sigue con el collar azul de prueba
    (`#4fa3ff`): no se tocó (el monstruo ya lleva el rosa antiguo de la tabla).
