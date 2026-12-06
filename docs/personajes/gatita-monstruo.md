# NG, la gatita (versión monstruo)

> **Estado:** ficha del concepto «monstruos del panadero». Reglas comunes de la manada en
> [nannukk-monstruo.md](./nannukk-monstruo.md#reglas-de-diseño-de-los-monstruos-para-toda-la-manada). Leyenda: ✅ lo dijo Jheison ·
> 💡 propuesta mía, por confirmar · ❓ pendiente.

## En una línea

✅ **Muy curiosa, saltarina y ágil.**

## Cómo se ve

- **Pelaje y colores:** ✅ como la gatita original: calicó pálida, casi toda blanca con manchas melocotón y gris atigrado, cola anillada, orejas puntiagudas,
  ojos grandes color miel y nariz rosa (ver `docs/local/referencias/gatita-1.jpg`).
- **Su distintivo:** 💡 **la cola larga que se curva como un signo de interrogación**, su curiosidad hecha forma, y los ojos grandes siempre mirando algo.
- **Rasgos que la distinguen:** 💡 la más pequeña y ligera de la manada, patas largas para su tamaño y orejas de gato (aquí puntiagudas y redondeadas, sin ser un perro).
- **Adorno (collar):** ✅ **morado (moradito)**, al cuello. Tono estándar `#b79be6` (lila; no hay collar en su foto).
- **Referencia:** `assetPerros/ng.jpg` (copia en `docs/local/referencias/gatita-1.jpg`).

## Personalidad

✅ Muy curiosa, saltarina y ágil. ✅ **No la asustaba nada.** ✅ Aullaba (como todos): 💡 su aullido era un **maullido largo y gracioso**.
✅ Su **nombre es NG** (no es una sigla). ✅ **Ya no está: la atropelló un carro.** Su historia debe aparecer en el juego (ver
[Luna y NG](./HISTORIA.md#luna-y-ng-se-rescatan-y-en-un-punto-de-la-historia-se-van)), con ternura y sin imágenes duras.
❓ Qué le gustaba, cómo trataba a Chocolate (que la perseguía).

## Talla y jugabilidad

- **Talla:** S, la más pequeña de los diez (27–30 de alto de celda). ❓ Confirmar.
- **Cómo corre y salta:** 💡 **la que mejor salta**: sube más que nadie y gira en el aire.
- **Fortaleza y debilidad:** 💡 **Solo de animación y de personalidad:** **ágil**, gira en el aire; la que mejor se ve saltando.

## Poder y habilidades

- **Poder (de estrella):** 💡 **Acrobacia:** con la estrella, **encadena volteretas por los arcos de galletas del aire**: **+1 por cada galleta y +5 por completar el arco**.
- ✅ **Regla:** el poder solo existe en el juego y solo se usa **mientras tiene la estrella** (como en Mario); no cambia el entrenamiento, la física ni el control de **un solo toque** ([PODERES.md](./PODERES.md)).
- **Sprites extra que pide:** 💡 `flip` (voltereta, 2 cuadros), `curious` (inclina la cabeza, la cola en signo de pregunta), `howl` (un maullido largo).
- ❓ Cuándo aúlla en el juego (✅ aúlla, como todos).

## En la historia

✅ Es la única gata de la manada. ✅ **Se rescata y se juega como los demás**, y **en un punto de la historia se va** (murió atropellada por un carro), con **su escena y su dramatismo** que despierte emociones (ver [Luna y NG](./HISTORIA.md#luna-y-ng-se-rescatan-y-en-un-punto-de-la-historia-se-van)). 💡 Sin mostrar el accidente. ❓ En qué punto. ❓ Su pique con **Chocolate** (él la perseguía y ella
se le escapaba) era humor: ¿se queda como un recuerdo cariñoso?

## Estado de los sprites

- **Versión simple (2026-12-06, la que se exporta ahora):** reforma de toda la manada para que se lea limpia en pixel art y deje sitio a los accesorios y trajes de la tienda. Código en `tools/stream-assets/monster_gatita_simple.py` (plantilla común en `monster_simple.py`; vista previa: `preview_monster_simple.py`). **Qué es:** la más pequeña: bolita blanca calicó (una mancha naranja en la cabeza y una gris en el lomo) con orejas de gata; **su rasgo, la cola en signo de interrogación**; collar morado. Sin cuernos, pelitos, chapas ni sombras de más: una sola masa con un tono de sombra, ojos de punto y boca pequeña. Mismas animaciones, cuadros y celda que la minimalista (el juego no cambia nada). La minimalista de abajo ya no se exporta (sigue en `monster_gatita_min.py` y en git).
- **Gatita original:** 🧪 hecha y sin conectar (`tools/stream-assets/pack_char_gatita.py`, familia gato), con collar celeste y cascabel.
- **Versión minimalista (2026-11-21, la que sigue adelante):** 🧪 hecha con la receta de Nannukk, Zack, Kiana y Chocolate y **conectada al pack**
  (`pack_char_gatita_monstruo.py` ya la usa; sale en el Laboratorio al volver a exportar el pack). Código en `tools/stream-assets/monster_gatita_min.py`
  (vista previa: `preview_monster_gatita_min.py` → `docs/local/gatita-min-poses.png` y `gatita-min-vs-anterior.png`). **Qué es:** un **frijolito
  blanco** de bloque único sobre **dos patitas largas** (de puntillas), calicó pálida: una mancha melocotón sobre el ojo de atrás y otra gris atigrada
  en el lomo, una orejita roma melocotón y la otra gris, **ojazos color miel**, mejillas sonrosadas y una boquita en «w»; sin hocico ni bigotes.
  **Su única exageración, la cola en «?»:** larga, anillada en blanco y gris, alzada por detrás con el gancho arriba y la puntita melocotón; se lee
  a 1×. **Collar morado** con su cascabel plateado. **Celda 35×29** (la misma de antes, `pack.json` no cambia). **Animaciones:** `run` 4 (de puntillas,
  la cola se mece), `jump` 3 (se encoge mucho, sube 7 px con la cola estirada y cae ligera), `hurt` 2, `idle` 2 (mira a un lado y a otro, una orejita
  se dobla), `happy` 2, `howl` 3 (el maullido largo: cara al cielo y ondas lilas), **`flip` 2** (su poder, la acrobacia: hecha bolita con la cola
  enroscada, al derecho y girada 180°) y `curious` 2 (mira arriba con la orejita caída y la cola más alta). Retrato 32×32 con la «?» detrás.
  ❓ Para Jheison: se ve **gata de verdad** (orejitas y ojos miel); la receta dice «ya no son perros», pero la versión anterior escondía las orejas
  para que no pareciera gata: confirmar que así está bien. El puntito de la «?» no cabe (la base de la cola es el lomo). La versión luminosa de su
  despedida sigue sin hacer.
- **Versión monstruo anterior (de capas):** ya no se exporta (sigue en `monster_gatita.py` y en git). Estaba así:
  🧪 **prototipo hecho** (solo en el Laboratorio de la manada; el juego no lo usa): `tools/stream-assets/monster_gatita.py`
  (+ `pack_char_gatita_monstruo.py`, id `gatita_monstruo`, «NG (monstruo)», familia monstruo, talla S).
  - **Qué es:** una monstruita calicó, la más pequeña de la manada: cabecita redonda blanca con manchas melocotón y gris atigrado,
    ojos enormes color miel, mejillas sonrosadas, sin hocico, sin orejas ni bigotes de gato; frijolito blanco de cuerpo, dos piecitos
    grises con zapatillas crema y manoplas; dos cuernitos romos con su anillo oscuro. **Su exageración: la cola anillada en «?»**
    (gancho arriba con la puntita melocotón, el palito, un anillo oscuro y el **puntito**, un pompón melocotón en la base); se lee a 1×.
    **Collar morado** `#b79be6` al cuello con su argolla plateada, en todas las poses.
  - **Celda:** 33×28 en el lienzo (35×29 en el pack, alto 28, dentro de 27–30), la misma de la gatita original.
  - **Animaciones:** `run` 4, `jump` 3, `hurt` 2, `idle` 2, `happy` 2, `howl` 3 (un maullido largo: cabeza atrás, «O» al cielo, ondas
    lilas), `flip` 2 (su poder, «acrobacia»: la voltereta hecha bolita dibujada, al derecho y girada 180°), `curious` 2 (inclina
    la cabeza a un lado y al otro, la cola «?» más alta) + retrato 32×32 (con la «?» asomando detrás y el collar en arco).
  - **Cómo verla:** `./.venv/bin/python preview_monster_gatita.py` (desde `tools/stream-assets`) escribe
    `docs/local/gatita-monstruo-poses.png`, `-tallas.png` y `-silueta.png`; en vivo, en el Laboratorio (`/chess-runner/laboratorio`).
    Pruebas: `test_monster_gatita.py` (32: celda, pies, collar, la «?» con su hueco y su puntito, silueta < 0,75 frente a los otros
    nueve en `run`, `idle` y en cada cuadro de `happy`, `jump` y `hurt`, la bolita girada sin ensuciar, boca ≥ 3 px, sin cuñas de
    contorno, salto ≥ 4 px, bordes, agujeros, negro puro, determinismo).
  - **Auditoría r1** (`docs/local/noche2/informes/M10-r1.md`): parecido 8, no parecer gata **5**, ternura 9, legibilidad **7**, silueta
    **7**, talla 9, animación **7**, coherencia 8, collar 9. Aplicado tras r1: cuernitos de pomo (antenitas, no orejas), el hombro ya
    no tapa la sonrisa, `_seal` solo rellena con contorno los huequitos ≤ 4 px (sin cuña negra en `howl`/`hurt`), cola más clara,
    manopla de `happy` separada de la cola.
  - **Ronda 2 (qué cambió):**
    - **`flip` rehecho:** `_ball()` dibuja la bolita (bola blanca con sus manchas, cara de frente con los ojos miel y la sonrisa, los
      cuernitos de pomo, las manoplas abrazando las zapatillas recogidas, el collar encima y la cola «?» enroscada por fuera, con el
      gancho arriba y el puntito abajo); el segundo cuadro es la misma bolita girada 180° con `transpose` (sin remuestreo): la «?»
      pasa a «¿» al otro lado. A 1× se lee como una pelotita con cara que da la vuelta. IoU entre cuadros 0,51.
    - **Siluetas** (24×24 normalizada, la peor): `happy 0` 0,77 → **0,70** (Nannukk; brazo de delante en diagonal, piernas
      abiertas, la «?» más alta); `happy 1` 0,74 → 0,73 (Zack); `jump 0` 0,76 → 0,72 (Zack); `jump 1` 0,74 → **0,68** (Kiana);
      `jump 2` 0,69; `hurt 1` 0,75 → **0,68** (Zack); `run` ≤ 0,73, `idle` 0,74 (Zack, sin cambio).
    - **`jump` sube más:** en lo alto los pies quedan 5 px sobre el suelo (antes 3); el techo lo pone el pomo de los cuernitos.
    - **Boca entera también en `run 1`** (la manopla tapaba un píxel: quedaba en 2 px); ahora ≥ 3 px en todas las poses con cara.
    - **Nariz rosa: no.** Un punto rosa sobre la sonrisita en «v» arma la carita «:3» de gato; sin ella la cara queda de monstruo.
    - **Cabeza:** revisada a 2× y 1×: sin orejas en punta, sin bigotes ni morro; se dejó la forma (los cuernitos de pomo ya la
      separan del gato).
  - **Lo flojo (honesto):** al revés, la bolita de `flip` muestra el collar arriba como una cinta (se entiende en movimiento, quieta
    parece otra cosa); `idle` sigue justa frente a Zack (0,74) y `happy 1` (0,73); en `jump 1` las manoplas quedan tapadas por el
    collar (se ve el cuerpo, no los brazos); la cara calicó con ojos miel sigue recordando a una gata si se mira sola.
  - **Auditoría r2** (`docs/local/noche2/informes/M10-r2.md`): 8/7/9/8/8/9/7/8/9 → con sus arreglos aplicados ≈ 8 en «no parecer gata» y animación: la bolita de `flip` con boca «v» fina y el collar más abajo (al revés ya no hay «gema» ni cinta en la frente), arcos de giro en `flip` 1, manoplas fuera del collar en `jump` 1 y sonrisa en «u» ancha (la de la manada). Cerrado tras 2 rondas; flojo: `idle` a 0,74 de Zack (límite 0,75); la cara calicó con ojos miel aún recuerda a una gata.
  - ❓ **Versión luminosa** (para cuando «se va» en la historia): sin empezar; esta noche no tocaba.
