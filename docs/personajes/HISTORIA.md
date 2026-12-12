# Historia, mapa y jugabilidad del Chess Runner con la manada

> La esencia del juego no cambia: se corre sobre las piezas del ejercicio, se salta, se resuelve y se avanza por la campaña de
> 20 capítulos ([CHESS_RUNNER_FLOW.md](../implementado/CHESS_RUNNER_FLOW.md)). Lo que se añade es la manada, una historia que la una,
> un mapa por zonas y más profundidad de juego.
>
> **Leyenda:** ✅ decidido por Jheison · 💡 propuesta, por confirmar · ❓ abierto.

## Lo que ya existe en el juego

El Chess Runner **ya cuenta una historia** (sin letreros, solo imágenes y globos con dibujitos; `features/chess-runner/story/`):
un perrito duerme junto al **frasco de galletas doradas** del reino, un rey ladrón (la pieza negra del set del usuario, teñida y con
ojos rojos) se lo lleva, y el perrito lo persigue por seis mundos; en cada uno le corta el paso un guardián, aprende el patrón y gana un
poder. Al final recupera el frasco y amanece. Ese ladrón es hoy el [Antirex](#el-villano).
Ver [CHESS_RUNNER_FLOW.md](../implementado/CHESS_RUNNER_FLOW.md).

**Lo nuevo no parte de cero, evoluciona eso:** el robo del *frasco* pasa a ser el secuestro del *panadero* (el frasco puede seguir
siendo lo que el panadero tenía al ser llevado), y el perrito solo pasa a ser una manada.

> 💡 **La historia completa, acto por acto y escena por escena, está en [GUION.md](./GUION.md)** (propuesta del 2026-11-30).

## Premisa

- ✅ Un **panadero** vive con los perros y les hace las galletas. Le encanta el ajedrez: **cada vez que resuelve un problema se
  pone feliz y les hornea galletas**.
- ✅ Al panadero lo **secuestran**. Mientras se lo llevaban fue **tirando galletas** y quedaron regadas por todos los mundos:
  por eso hay galletas por todas partes (y por eso son la moneda del juego).
- ✅ Los perros salen a **buscarlo** siguiendo el rastro de galletas.
- ✅ **Quién lo secuestró:** el **Antirex**, el caballero de hojalata. Ver [El villano](#el-villano). Los seis jefes de zona (animales) son *jefes medios*: él es el final.
- ❓ Nombre del panadero.

## El villano

✅ Un villano a quien le molesta que el ajedrez sea divertido y lo quiere **serio y sin risas**.

✅ (Jheison, 2026-12-09) **El villano es Antirex**, un **caballero de hojalata con cuernos**: un autómata ajedrecista de «tecnología
medieval», como si la Edad Media hubiera inventado la computadora. Ficha: [`jefes/rey.md`](./jefes/rey.md). Sustituye al búho del
2026-11-30 (el «Rey de las Sombras»), que ya no encaja.

- **Su origen (✅):** **lo construyó el panadero** hace años, como rival para practicar. Cuando descubrió que jugar con su manada y entre
  galletas era mejor, lo guardó en el sótano. El autómata despertó convencido de que el ajedrez es solo cálculo y de que **la alegría es un
  error de cómputo**: «si me dejaron por la alegría, la alegría es el problema». Por eso se lleva al panadero, para que juegue solo contra
  él, sin risas. Une al villano con el protagonista, y el final es un **perdón**, no un castigo.
- **Es una máquina de verdad (✅):** no hay nadie dentro de la armadura (sin el giro del Turco mecánico, que es su referencia real).
- **Nombre (✅ 2026-12-10):** **Antirex**, igual en todos los idiomas («anti» + *rex*, rey en latín; antes «Antirrey» / *the Anti-King*); 💡 «el Rey de Hojalata» queda como apodo.
- **Lo «de computadora»:** la rendija del yelmo brilla como un vitral (ámbar cuando calcula, roja cuando manda callar), en el pecho lleva un
  **tablero-cerebro** con cuentas que se mueven solas, como un ábaco, y a la espalda, una **llave de cuerda**. Suelta vapor y hace tic-tac.
- **Los jefes medios (✅):** los seis animales **aceptaron un regalo** suyo porque les cumplía un deseo: un **cacharro** (la bellotamóvil, el
  pogo, la platanoneta, el carruaje con motor, la bañera con ruedas y la patineta con cohetes) y un **engranaje-núcleo** en el pecho, hecho con
  una herramienta del panadero, que los vuelve potentes pero fríos. Vencerlos rompe el engranaje: recuperan su color y devuelven la herramienta.
  Nombres y deseos en [`jefes/README.md`](./jefes/README.md#los-regalos-del-antirrey).
- **Las jaulas (✅):** son **latas de galletas** de la panadería convertidas en cárceles, con una **ranura**: se abren echándoles galletas,
  como una máquina expendedora. Por eso a la manada se la libera con galletas.
- **Lo que enseña sin decirlo:** los atajos de la máquina te hacen fuerte pero te quitan la alegría; pensar por ti mismo es lo que te hace ganar.

✅ **El mundo se va volviendo más tenebroso** a medida que se acerca al villano final (ver [Mapa](#mapa)): ya no son sombras, sino **humo de
forja** (chimeneas, engranajes oxidados y cielo gris cuanto más cerca del castillo-taller).

## La manada en la historia

| Personaje | Papel | Relación con los demás |
|---|---|---|
| Chocolate | ❓ | ❓ |
| Nannukk | ❓ | ❓ |

✅ **Los perros se rescatan en las zonas:** se empieza con ✅ (2026-12-11) **Luna** y los demás se van sumando a lo largo del recorrido (NG en
su jaula del camino; los otros ocho, Choco incluido, con galletas). Cada uno suma un personaje (y su poder) a la manada.

✅ **En la zona final de Antirex, todos los niveles se juegan con la manada completa.** Las seis zonas anteriores sirven
para rescatarlos.

💡 Hay **9 por rescatar** (Nannukk, Kiana, Romeo, Luna, Maryluna, Tony, Tormenta, Zack y la gatita) y **6 zonas donde rescatarlos**:
1 o 2 por zona (por ejemplo 2, 2, 2, 1, 1, 1), de modo que llegan los nueve al empezar la zona 7. Qué personaje va en qué zona se decide
con sus fichas. ❓ Si las zonas 5 y 6 ya se juegan con casi toda la manada, o si cada una solo con los rescatados hasta ahí.

✅ Chocolate entra como **Choco**. Ver [Chocolate](#chocolate).

### Luna empieza; NG se rescata y, en un punto de la historia, se va

- ✅ (2026-12-11) **Luna empieza siempre el juego y llega hasta el final**: es la protagonista (no le teme a nada; en el prólogo salta fuera
  de la última lata). **Solo NG se va.** Esto sustituye lo anterior (Choco empezaba, y Luna y NG se rescataban y se iban las dos).
- ✅ **NG se rescata** (`3:4`) **y se juega como los demás**, hasta que se despide en el campamento de la Costa (`6:6`).
- ✅ **La puerta del castillo** sigue con **8 casillas**, pero pueden llegar **9** (Luna y los ocho de la tienda): se abre con ocho
  cualesquiera, así que nadie se queda fuera a la fuerza ni hay que elegir. (Se descartó obligar a elegir a quién dejar fuera.)
- ✅ **En un punto de la historia se van**: ✅ **Luna murió de vejez** y ✅ **NG, la gatita, murió atropellada por un carro.** Ninguna de las dos se asustaba de nada.
  En el juego solo se cuenta la de NG; Luna la acompaña hasta el final (💡 su historia de verdad puede ir en un cómic).
- ✅ **Con la escena y el dramatismo correspondientes:** es un momento que **despierte emociones**.
- 💡 **Cómo contarlo, pensando en un público de adultos y niños:** con ternura y sin imágenes duras. Nada de mostrar la muerte ni el accidente: a Luna, una despedida
  tranquila (se duerme de vieja, la manada la acompaña y aúlla por ella); a NG, un vacío en la manada (un día no vuelve; la manada la busca, la espera, aúlla por ella). El
  juego les da **un cierre** antes de seguir (una escena, el aullido de la manada, algo que se queda: una estrella, un objeto suyo).
- 💡 **Cuándo:** no al principio (para que dé tiempo a encariñarse y a jugar con ellas). Una por zona avanzada, o ambas antes de la zona 7, para que el final tenga peso.
  ❓ En qué zona o punto se van cada una y qué pasa con su poder y su lugar en la manada (💡 se quedan en un recuerdo: la manada las lleva en la historia, aunque ya no corran).
- ❓ El **pique entre Chocolate y NG** (él la perseguía) era una fuente de humor: ¿se queda como un recuerdo cariñoso, y se usa justo antes de que ella se vaya para que duela más?

### El aullido de la manada

- ✅ **Todos aúllan.** Aúllan **cuando están juntos** y **cuando uno se separa**.
- ✅ **Quienes inician los aullidos** suelen ser **Nannukk y Zack** (la líder y el señor). ✅ **Romeo reacciona a Nannukk**: se suma a su aullido. ❓ Confirmar que es eso lo que quería decir.
- 💡 **Como mecánica:** cuando un personaje **se queda atrás** (el golpeado que vuelve al resolver el ejercicio), **Nannukk y Zack aúllan para llamarlo** y vuelve al grupo.
- 💡 Cuando la **manada está completa** (zona 7), aúllan **todos juntos**. 💡 Y el aullido sirve también para **recordar a Luna y a NG**.
- ❓ En qué otros momentos aúllan.



### Chocolate

El chocolate es dañino para los perros, y hay dudas de si un personaje con ese nombre manda un mensaje malo.

✅ **Entra, y en el juego se llama «Choco»** (nombre corto, sin cambiar su sprite ni su paleta).

💡 Lo que sí hay que cuidar es lo que se **ve**, no el nombre: nada de perros comiendo chocolate.

### Las galletas y el chocolate

Hoy la **galleta del juego** (`COOKIE_ART` en `rendering/pixel-art.ts`) ya lleva «chispas de chocolate», y el **icono de la app**
(`assets/icons/icon-512x512.png`) ya es una galleta con forma de **tablero de ajedrez** en tonos chocolate y vainilla.

💡 Si las galletas siguen siendo el icono y la moneda, conviene que no contradigan la historia (galletas **para perros**):

- Las chispas oscuras son de **algarroba**, que sí es segura para los perros y parece chocolate. Se puede decir en una línea de la
  historia o del tutorial («galletas de algarroba»); y de paso enseña algo real.
- El **icono de la marca** puede quedar con chocolate: es para las personas, no para los perros.

✅ **El icono no cambia.** Las galletas que recogen los perros pasan a ser **la galleta del icono**: el tablero de ajedrez hecho
galleta, en chocolate (de algarroba) y vainilla.

💡 Cómo se vería en pixel art (probado en `docs/local/galleta-opciones.png`, no versionado):

| Opción | Tamaño | Cómo se lee |
|---|---|---|
| A. Plana | 10×10, 4×4 casillas | clara y limpia, incluso pequeña; parece algo más un tablero que una galleta |
| **B. Con grosor** (recomendada) | 10×10, 4×3 casillas + canto | el canto le da cuerpo de galleta y se parece al icono 3D |
| C. Grande | 12×12, 5×5 casillas | muy fiel, pero grande para la barra y para correr con la manada |

- 💡 La **galleta dorada** (la del frasco) sería la misma galleta en dorado y crema: la rara, de premio.
- 💡 Hoy la galleta es `COOKIE_ART` (9×9, redonda con chispas) en `rendering/pixel-art.ts`; cambiarla es pequeño y está probado
  (`pixel-art.spec.ts`), pero se usa en varios sitios (globo de la historia, barra, galleta suelta del camino), hay que revisarlos.

## Mapa

✅ **Un recorrido que conecta varias zonas muy distintas entre sí.** El mapa de Change
(`~/Documents/Change/Trabajo_Mapa/Map_color.png`) es **solo una referencia de la idea del camino**: ni su arte ni sus zonas se
usan. El mapa de Chess Runner se arma desde cero, en pixel art como los perros.

✅ **No se ve todo el mapa de una vez: se ve por zonas**, como en Change. Se muestra la zona en la que estás; las siguientes quedan
ocultas (niebla o nubes) hasta que se abren.

✅ **Cada zona es más tenebrosa que la anterior**, hasta llegar a la zona final, la del villano.

✅ **Siete zonas.** Las **seis primeras** las gobierna cada una el jefe medio de un animal de los planes por defecto de ChessColate. La
**séptima** es la del **Antirex**, y en ella **todos los niveles son con la manada completa**. Los iconos de los planes son
estos seis, de más rápido a más lento:

| Plan de ChessColate | Animal | Zona |
|---|---|---|
| Bullet (1 min) | Ardilla | 1 |
| Blitz (3) | Conejo | 2 |
| Blitz+ (5) | Mono | 3 |
| Rápida (10) | Caballo | 4 |
| Rápida+ (20) | Elefante | 5 |
| Clásica (30) | Tortuga | 6 |

✅ Jheison nombró cinco y olvidó el **mono** (el sexto icono de los planes): entra.

💡 **El orden coincide con la dificultad:** va del plan más veloz al más pausado. La ardilla gobierna el territorio de los ejercicios
más fáciles y rápidos, y la tortuga el de los más profundos.

✅ **En cada territorio se trabajan varios temas tácticos**, empezando por los más fáciles y subiendo el nivel zona a zona.
❓ **Qué temas va en cada zona, y cuántos capítulos**: se decide más adelante. Hoy son 20 capítulos de un tema cada uno
(`CHAPTERS` en `runner-curriculum.ts`); con zonas y jefes habrá que reagruparlos.

### Los jefes medios

| Zona | Jefe | 💡 Territorio posible | 💡 Rasgo que podría dar su carácter al nivel |
|---|---|---|---|
| 1 | Ardilla | bosque de árboles altos y nogales | muy rápida: poco tiempo, obstáculos que llegan seguidos |
| 2 | Conejo | praderas y madrigueras | saltarina: huecos y cuevas con saltos encadenados |
| 3 | Mono | selva y ruinas | trepa y balancea: obstáculos que se mueven en el aire |
| 4 | Caballo | llanura y cañón | salta en **L**, como la pieza: patrones de obstáculos en forma de L |
| 5 | Elefante | sabana seca | obstáculos enormes y pesados que piden saltar con tiempo |
| 6 | Tortuga | costa, pantano y laguna | lenta y firme: tramos pausados pero muy trampeados |

Son ideas para empezar a hablar: el territorio y el carácter de cada jefe se afinan en su propia ficha.

✅ **Zona 7: el castillo-taller de Antirex** (el villano final). Es la más oscura, llena de humo de forja, y no tiene jefe medio: cada
nivel es un tramo hacia Antirex, y **siempre corre la manada completa** (ver [Jugabilidad](#jugabilidad)).

### Puntos del mapa

✅ Cada punto de parada (**checkpoint**) es **una tanda de ejercicios**, no uno solo: por ejemplo, el de mate en 1 es una rutina de varios
ejercicios que hay que pasar para llegar al siguiente. Hoy es el **bloque** de un capítulo (`BLOCK_SIZE` = 5 ejercicios del mismo patrón).
✅ Algunos checkpoints piden un **ELO mínimo** para pasar. Ver [ELO mínimo](#elo-mínimo-en-los-checkpoints).

Cuántos puntos habría que dibujar (con el reparto de temas de abajo, un checkpoint por patrón):

| Zona | Checkpoints de patrón | + rescate | + campamento | Puntos en el cuadro |
|---|---|---|---|---|
| 1 Ardilla | 6 (el último, el jefe) | 1 | 1 | 8 |
| 2 Conejo | 6 | 1 | 1 | 8 |
| 3 Mono | 6 | 1 | 1 | 8 |
| 4 Caballo | 6 | 1 | 1 | 8 |
| 5 Elefante | 5 | 1 | 1 | 7 |
| 6 Tortuga | 5 | 1 | 1 | 7 |
| 7 Antirex | 6 «puertas» de repaso + `mateIn4` + `mateIn5` + Antirex = 9 | — | — | 9 |
| **Total** | **43 checkpoints** | 6 | 6 | **≈ 55 puntos** |

💡 43 checkpoints × 5 ejercicios = **215 ejercicios** en una vuelta (hoy son 20 × 5 = 100). Un **nodo de rescate** puede liberar a más de un
perro, y el **campamento** es el descanso con repaso mixto (opcional).

### ELO mínimo en los checkpoints

💡 **Me parece buena idea, con cuidado.** El ELO del perrito no se «cultiva»: converge hacia el nivel real de quien juega (K = 32 los
30 primeros ejercicios y 24 después; resolver uno igual a tu ELO da +12). Un ELO mínimo es, en el fondo, **un filtro de nivel**, y puede
dejar atascado a alguien que no mejora. Para que ayude y no frustre:

- **Pocos y bien elegidos:** solo en los **jefes** (y la entrada a la zona 7), no en cada checkpoint. Por ejemplo 3 o 4 en todo el mapa.
- **Visibles:** un candado con el número en el mapa y una barra con lo que falta.
- **Con salida:** que haya algo que hacer para subir (el campamento, la repetición de checkpoints) y no una pared.
- **Mejor como examen que como número** (opción que recomiendo). Dos formas de poner el mismo candado, con el jefe de la zona 3 a **ELO 1000**:
  - *Como número:* «para entrar necesitas ELO 1000 o más». Hay que mirar el ELO del perrito, que sube y baja con cada ejercicio: quien
    lo tiene en 980 ve un candado sin saber por qué, y un mal rato lo puede hacer bajar justo antes de pasar.
  - *Como examen (mi propuesta):* el jefe **es una tanda de ejercicios de ELO 1000** (por ejemplo 5, y se pasa con 4). Si los resuelves,
    pasas; si no, vuelves al campamento a practicar y lo reintentas. **No se mira el ELO del perrito**: se comprueba directamente que sabes
    resolver ejercicios de ese nivel. Quien ya sabe pasa de golpe, y no hay un número «resbaladizo» que bloquee.
- **Alcanzable para todos:** el perrito parte de «ELO del usuario − 300» (entre 600 y 1500). Los mínimos tienen que dejar el final
  al alcance de quien empieza en 600, aunque tarde.

❓ ¿Qué checkpoints tienen candado y de qué ELO? Se decide cuando se cierre el reparto de temas.

### El mapa de papel (minimapa)

✅ La app muestra **la zona en la que estás** (varios cuadros, no un mapa enorme), pero además hay un **mapa de papel**, como el que
llevarían los perros siguiendo el rastro, para que se vea **en qué punto del viaje van**.

💡 Cómo lo plantearía:

- **El mapa es un papel viejo doblado** (pixel art) con **el camino de las siete zonas** como una ruta que serpentea de una a otra.
- **El rastro son las galletas del panadero:** el camino se marca con galletas-tablero (las mismas del icono); las ya recogidas se ven
  llenas y las que faltan, apagadas. Así el mapa cuenta la historia y a la vez es la barra de progreso.
- **Cada zona es una parada con la cara de su jefe** (ardilla, conejo, mono, caballo, elefante, tortuga) y la última, el yelmo con cuernos del
  Antirex. Las zonas que **aún no se han abierto salen en silueta o con un «?»**, de modo que sigue sin verse todo el mapa de una vez.
  ✅ (Jheison, 2026-10-27) **La parada del jefe va al final de su zona**, como en las zonas: el viaje empieza en la panadería con las
  galletas de la zona 1 y el jefe llega después de ellas, no en los primeros puntos.
- **Un marcador con la huella de la manada** (o la cara del líder) indica dónde están. Dentro de la zona actual se ven sus 7 o 8 puntos como
  puntitos de la ruta.
- **Se va oscureciendo:** el papel se ve cada vez más gris y tiznado de humo de forja hacia el final, igual que las zonas.
- **Dónde se ve:** un botón en la pantalla de la zona lo abre (como sacar el mapa del bolsillo), y una **tira pequeña siempre visible**
  (siete tramos y un punto) da el progreso de un vistazo sin abrir nada.
- Son un **asset por zona** (el cuadro grande de cada una) **más el mapa de papel**; no hay una imagen gigante.

### Cómo se dibuja

- 💡 **La oscuridad es un nivel aparte del ambiente** (de 0 a 5): baja la saturación, añade viñeta y cambia el decorado (árboles
  muertos, grietas, piezas grises) en cualquier territorio. Así no hay que reordenar los 6 mundos de ambiente de hoy (`day`, `sunset`,
  `night`, `mist`, `dawn`, `storm`).
- 💡 **Cada zona es un cuadro propio**, con su camino y sus nodos (capítulos). Entre zonas hay un punto de paso que se abre al
  vencer al jefe (un puente, una compuerta, una barca…).
- 💡 **Un nodo especial por zona es el rescate** del perro (o los perros) de esa zona.
- 💡 El arte sale de scripts en `tools/stream-assets/` (un módulo por zona, determinista y con `--check`), y las posiciones de los
  nodos van en un archivo de datos aparte.
- ❓ Tamaño del cuadro de cada zona: los lienzos del runner usan una escala entera (`round(ancho / 220)`), así que cada zona
  se dibujaría de unos **220 px lógicos de ancho** y el alto que haga falta, con scroll vertical si es larga.

## La manada recorre el mapa (idea de Jheison, 2026-10-29)

✅ **Cada personaje tiene su propio recorrido por el mapa**, y eso es también el repaso:

- Se empieza con **un personaje** que recorre el mapa y, **en un punto de rescate**, libera a otro. **El nuevo recorre el mapa otra vez desde el principio**, con
  los mismos niveles pero con ejercicios **del ELO de ahora** (ver [Temas, ELO y repaso](#temas-elo-y-repaso)). Así cada rescate obliga a repasar lo anterior.
- ✅ **No importa que sean muchos ejercicios**: no se acorta el recorrido ni se omiten zonas. (Es la respuesta a «¿recorrido corto o el mapa entero?»: el mapa entero.)
- ✅ **Cada personaje está en un punto del mapa**, y el mapa lo enseña con **su carita puesta en ese punto**: se ve de un vistazo dónde va cada uno.
- ✅ **Las caritas son minimalistas** (el mismo camino de los monstruos minimalistas, `monster_nannukk_min.py`): tienen que leerse en un mapa pequeño
  (los nodos miden 20×20 y el marcador del mapa de papel, 12×12), no son los retratos de 32×32 de `pack-<id>-portrait.png`.
- ✅ **El castillo solo se abre cuando llegan los 8.** La puerta del castillo tiene **ocho casillas, como la fila de ocho peones del tablero**: cada personaje
  tiene que estar parado en una casilla para que la puerta se abra, y solo entonces se puede rescatar al panadero. Son 8 porque de los 10 (Choco y los 9 rescatados) **Luna y NG
  se quedan en el camino** (ver [Luna y NG](#luna-y-ng-se-rescatan-y-en-un-punto-de-la-historia-se-van)).

💡 Cómo lo plantearía (por confirmar):

- **Estado por personaje:** `liberado` (en una jaula, aún no rescatado) · `en el camino` (con su punto `zona:orden`, el más lejano al que ha llegado) · `en el castillo` (parado en su casilla) ·
  `se fue` (Luna y NG, tras su despedida). El mapa dibuja la carita de cada uno en su punto; si dos coinciden, se escalonan unos píxeles para que no se tapen (hasta 8 caritas).
- **En la zona 7 la puerta del castillo** se dibuja con sus 8 casillas (una fila del tablero): cada personaje que llega **sube a su casilla**; con 8 de 8, la puerta se abre.
- **Cada personaje conserva su propia medalla por nivel** (el mismo punto lo recorre ocho veces, a ELOs distintos), y el avance del mapa que enseña el juego pasa a ser **el del personaje activo**.

❓ Por decidir, porque cambia la jugabilidad:

1. **Cuando el nuevo alcanza al que lo liberó, ¿siguen juntos como una sola manada** (💡 mi propuesta: el que llega a un punto donde ya hay otros **se les une** y desde ahí avanzan los dos; el siguiente rescate lo libera quien
   lidera), **o cada uno sigue su camino por separado hasta el castillo**? Con la primera el coste crece suave (unos 140 puntos en total entre todos los recorridos); con la segunda, cada personaje recorre los 55.
2. **Quién corre cada nivel** cuando hay varios en el mismo punto: ¿el jugador elige o corre siempre el líder? (Cada uno tiene su poder de estrella y su salto.)
3. **Un rescate libera a uno o a dos** (hay 9 por rescatar y 6 puntos de rescate): si son dos, ¿empiezan los dos a la vez desde el principio?
4. **Dónde se liberan Luna y NG** y en qué punto se van: tienen que poder llegar a recorrer algo antes de irse, o no habría repaso con ellas.

### Decisiones del 2026-10-30

Responden las ❓ de arriba:

1. ✅ **Cada uno va por su ruta, separados**: no se unen al alcanzarse. Si se unieran no habría repaso. Cada personaje recorre los ~55 puntos.
2. ✅ **Los rescates están bien como se planteaban.** ✅ **Al empezar se pueden elegir varios personajes** (no solo uno), **menos Luna y NG**, que solo se rescatan.
3. ✅ **En la historia**: a todos los dejaron **atrapados** y **solo uno quedó libre**; ese va liberando a los demás. Por eso a todos les toca recorrer el camino.
   💡 Para encajarlo con «elegir varios al empezar»: el líder se escapó y libera de entrada a los que el jugador elija; los demás siguen en jaulas hasta sus puntos de rescate (por confirmar).
4. ✅ **ELO**: el K es el mismo que usan las rutinas, y el ELO se distribuye a lo largo del recorrido de forma parecida a las sesiones.

### Cómo quedó en el juego (noche del 2026-10-30, supuestos por confirmar)

- **«Varios al empezar» y «solo uno quedó libre»:** el texto de la pantalla de elegir dice que se llevaron al panadero, dejaron a la manada en jaulas y solo uno se escapó, y alcanza a abrir de un golpe las de quienes elijas.
- **Reparto de jaulas:** Luna en `2:4`, NG en `3:4`; los demás, en orden (Nannukk, Kiana, Romeo, Maryluna, Tony, Tormenta, Zack, Choco, sin los elegidos), uno por rescate libre y los que sobran dobles al final.
- **Despedidas:** al llegar cada una a su campamento (`5:6` y `6:6`), por su propia ruta, así que siempre corre algo antes. Si el jugador no la juega, no se despide. Es una **tarjeta con texto**, no una escena animada con el aullido.
- El **prólogo animado sigue siendo el del frasco** y el Rey, sin durar más: al irse él, caen tres jaulas con ojos dentro y solo el perrito queda fuera. El panadero se cuenta en el texto de la pantalla de elegir. Los rescates y despedidas siguen siendo **tarjetas**, no escenas: se decide así para no alargar la espera hasta el ejercicio (por confirmar).

### Decisiones del 2026-11-21: uno al empezar y los demás con galletas

- ✅ **Al empezar se elige un solo personaje** de los ocho (ya no varios).
- ✅ **Los otros siete se desbloquean con galletas** y, como hasta ahora, cada uno recorre el mapa entero desde `1:1`.
- ✅ **Luna y NG solo se desbloquean en la historia**: siguen en sus jaulas (`2:4` y `3:4`) y se liberan al llegar a ellas; no se compran.
- ✅ **El castillo sigue igual**: se abre con los ocho en sus casillas.
- 💡 Supuestos míos, por confirmar: el precio sube con cada uno que ya corre (**150, 250, 350, 450, 600, 750 y 900**, 3450 en total, el mismo bolsillo que los pelajes); quien se libera pasa a ser el que se juega; los puntos de rescate de las demás zonas quedan vacíos (se pasan de largo y el mapa no les dibuja jaula). El texto de elegir dice que el que se escapó irá abriendo las jaulas de los demás con las galletas del camino.

### Decisiones del 2026-11-22: la economía de galletas

- ✅ **Cada monstruo tiene su propio precio** en la tienda (ya no sube con cada compra): Romeo 120, Maryluna 160, Tony 200, Tormenta 240,
  Kiana 280, Choco 320, Zack 360 y Nannukk 420 (💡 supuestos míos: los pequeños primero, la líder la más cara; el que se elige al empezar no se paga).
- ✅ **Cada nivel da una cantidad limitada de galletas**, para que comprar un monstruo cueste y enganche. En la carrera se cogen todas las que se
  quiera (siguen curando corazones), pero a la cartera pasan **como mucho 25** de las carreras de un punto de tema (40 en el jefe, 15 en el
  campamento) y, en la bandera, un premio por medalla (5/10/15; en el jefe, 10/20/30). Repasar un punto ya superado guarda como mucho 8 y, en la
  bandera, solo lo que suba la medalla. La tarjeta de la bandera dice «Guardaste X de las Y galletas que da este nivel» (`campaign/runner-economy.ts`).
  Con eso, el primer monstruo llega más o menos al acabar el Bosque.
- 💡 **Para después (se planeará mejor):** que los **planes de ChessColate también den galletas**, y llevar este concepto a toda la app.

### Decisiones del 2026-11-22 (2): se empieza con Luna o con NG

- ✅ **Siempre se empieza con un único personaje, Luna o NG** (se elige una de las dos; ⚠️ cambiado el 2026-12-09: ahora siempre con Choco, ver abajo): son las que no se compran. La otra espera en su
  jaula del camino (Luna en `2:4`, NG en `3:4`). **Los ocho del castillo, Choco incluido, se compran con galletas**: esa es la motivación.
- ✅ **El prólogo cuenta la historia entera** (17 s, se salta tocando): el panadero resuelve un problema y le saltan galletas hacia el frasco
  mientras Luna y NG juegan; se oscurece, relámpagos y llega el villano; se lleva al panadero y el frasco; al irse caen jaulas sobre la
  manada y solo Luna y NG, las pequeñas, saltan a tiempo; se miran y siguen el rastro de galletas. (Desde el 2026-12-09 el villano es el
  Antirex, que baja con chorros de vapor y deja caer **latas de galletas**; la última cae sobre Luna, NG y Choco y solo Choco escapa: ver
  [GUION.md](./GUION.md#acto-1-la-panadería-prólogo-15-s).)
- ✅ **Caer a un hueco es morir:** el personaje se hunde, se cobran 5 galletas de la cartera (en el campamento, ninguna) y se repite el tramo
  de esa puerta desde el principio. No quita corazones (la caída se paga en galletas, como las vidas de Mario).
- ✅ **Las galletas son el logo de ChessColate** en pixel art (`tools/stream-assets/export_cookie.py`): el mismo tablero de 4×4 de `home_icon.png`, girado y visto desde arriba, con la casilla clara delante y atrás, las de chocolate a los lados y las columnas del canto; 28×21, dibujado a media escala en la carrera (14 px de ancho) y en la interfaz. Se probaron proporciones más planas (como el logo) pero a ese tamaño las casillas se vuelven rayas: se eligió la que conserva el tablero.
- ❓ **Luna y NG se despiden** (en `5:6` y `6:6`, por su ruta): si la que empezó se va y no se ha liberado a nadie, «Jugar» lleva a la tienda
  («Libera a otro»). Hay que decidir si se mantiene ese momento ahora que una de ellas es la protagonista del principio.


### Decisiones del 2026-12-09: siempre se empieza con Choco

- ✅ **Ya no se elige entre Luna y NG: siempre se empieza con Choco.** En el prólogo, Choco (que perseguía a NG) se junta con Luna y NG, la
  última lata baja sobre los tres y **Choco salta a tiempo**; dos peones de hojalata se llevan la lata con Luna y NG camino adelante. Choco
  aúlla llamándolas, ve el rastro de galletas y echa a correr. Del prólogo se pasa directo al mapa de papel y al primer punto.
- ✅ **Luna y NG esperan las dos en sus jaulas** (Luna en `2:4`, NG en `3:4`) y se liberan al llegar, como antes.
- ✅ **Los otros siete del castillo se compran con galletas.** Choco sigue en la tienda (12 500) solo para quien empezó con Luna o NG antes
  de este cambio; quien había elegido a una pero aún no había jugado ningún ejercicio vuelve a empezar con Choco.
  ⚠️ Cambiado el 2026-12-11: ver abajo.

### Decisiones del 2026-12-11: siempre se empieza con Luna y solo se va NG

- ✅ **Siempre se empieza con Luna**, que llega hasta el final. En el prólogo, a Choco lo pilla su lata persiguiendo a NG; NG corre a
  juntarse con Luna, la última lata baja sobre las dos y **Luna salta a tiempo** (no le teme a nada). Dos peones de hojalata se llevan a NG;
  Luna les ladra, la llama aullando y sigue el rastro.
- ✅ **Solo NG espera en una jaula** (`3:4`) y **solo ella se despide** (`6:6`), ahora con su escena en el campamento (la fogata, se va y no
  vuelve, aúllan y queda una estrellita).
- ✅ **Los ocho del castillo, Choco incluido, se compran con galletas** (Choco, 12 500).
- ✅ **La puerta del castillo tiene 8 casillas para 9**: se abre con ocho cualesquiera; nadie tiene que quedarse fuera.
- ✅ Las partidas guardadas reciben a Luna en `1:1` si no la tenían, y si se había despedido vuelve al camino donde se quedó; quien no había
  jugado ningún ejercicio vuelve a empezar con ella.
- ✅ **Nuevas escenas en el juego** (`story/zone-scenes.ts`, ver [GUION.md](./GUION.md#qué-escenas-hay-que-hacer-de-más-a-menos-importante)): la
  llegada a cada zona (el jefe gris con el engranaje), el jefe que recupera el color al vencerlo, la despedida de NG y el final con Antirex.

### Decisiones del 2026-12-01: la batalla con el jefe y la apuesta de galletas

- ✅ **El mundo del jefe es una batalla, no otro nivel:** el jefe está en la carrera todo el tiempo y tira lo suyo sin parar; **lo que tira
  mata** (como caer a un vacío). Entre ronda y ronda sale un ejercicio de los temas de la zona; cada uno resuelto es un golpe (su barra de
  vida). El tiempo de cada ejercicio sale del plan del jefe.
- ✅ **Las galletas se acumulan del todo** (con formato corto: 1.2k) y **los monstruos cuestan mucho más** (💡 de 3000 a 20 000 tras la segunda subida del 2026-12-02, a ajustar).
- ✅ **Perder galletas se siente como una apuesta:** 💡 lo que se coge en una carrera queda «en juego» y se guarda al resolver el ejercicio
  de esa puerta; fallarlo lo pierde; chocar tira una cuarta parte; morir pierde lo que estaba en juego y un 5 % de la bolsa.

## Temas, ELO y repaso

Lo que el juego ya hace (`features/chess-runner/campaign/`): el perrito tiene **su propio ELO** (parte del del usuario y sube o baja con cada
ejercicio), cada capítulo pide ejercicios de **un solo patrón** con la dificultad subiendo dentro del bloque (de −200 a +140 sobre su
ELO), se guarda cuánto acierta en **cada patrón** (`mastery`), tras cada capítulo hay **2 ejercicios de repaso del patrón más flojo**, y al
vencer al último guardián empieza otra **ronda** con los mismos patrones, más difíciles.

✅ **Decisiones de Jheison (2026-10-27):**
- **Repetir un punto ya superado** (el usuario lo vuelve a tocar) pide ejercicios **del ELO de ahora**: superar el ataque doble a 800 y repetirlo a 1600 da ejercicios de 1600.
- **Además, el propio juego, en su recorrido, ofrece los repasos**: de los **temas flojos** y también **de los que ya se dominan** (para consolidarlos al nivel de ahora). No depende de que el usuario los busque.
- Se habla siempre de **temas tácticos** (en el código y en este documento, «patrón» es lo mismo).
- ✅ **El juego es independiente** del perfil de ChessColate (no toca su ELO ni crea Plan), pero **lleva su propio ELO por tema, calculado como en las rutinas normales**. (Antes era «fase 2, opcional»: ya es decisión.)
- ✅ **El catálogo de ejercicios alcanza**, y **los temas más comunes van al principio** (zona 1 y siguientes).
- ✅ **Primera sesión:** una **historia muy corta y diciente** (como hoy la del frasco); los cortos **no son largos**; **no se muestra la tarjeta del mapa** («El camino hasta el frasco»): con las zonas que se ven al inicio basta.
- ✅ **El contador de metros y el récord de distancia se eliminan** («ya no aplica»).

Con eso, el problema «un tema no es igual a un ELO bajo que a uno alto» ya está medio resuelto: **la zona dice el *qué*, el ELO dice el
*cuánto***, y no van atados. 💡 Propuesta para completarlo:

1. **Zona = qué patrones se aprenden; el ELO no se fija por zona.** Los ejercicios siempre salen del ELO *actual* del perrito, así que un
   mismo patrón se vuelve a encontrar más difícil si el perrito ha subido.
2. **Cada patrón se ve dos veces: debut y reencuentro.** El debut es en su zona, con su lección. El reencuentro llega una o dos zonas
   después, dentro del **jefe** (que mezcla los patrones de su zona con uno antiguo, «lo que el jefe te recuerda»). Es un currículo en
   espiral: el repaso queda dentro del mapa.
3. **Repaso en tres niveles:**
   - *Tras cada capítulo* (ya existe): 2 ejercicios del patrón más flojo.
   - *Campamento al final de cada zona* (nuevo): un nodo de descanso de la manada con ~5 ejercicios **mezclados de todos los patrones ya
     vistos**, elegidos por lo flojos que están y por **cuánto hace que no se ven** (`lastSeen` ya lo guarda), siempre al ELO de ahora.
   - *Rondas* (ya existe): al derrotar a Antirex, el mapa vuelve a empezar en modo difícil: él mismo, ya amigo, prepara los retos.
4. **Un ELO por patrón (✅ decidido: va).** Hoy un solo ELO sirve para todos, pero uno puede ser fuerte en horquillas y flojo en
   clavadas. Se guardaría un **ELO por patrón** (parte del general y se mueve solo con ese patrón); los ejercicios de un patrón se piden
   a *su* ELO. Es lo que de verdad contesta a «¿es lo mismo este tema con otro ELO?». Pide cambiar el formato de lo guardado
   (`RunnerCampaign` pasaría a la versión 3, con migración).
5. **Quien ya sabe, no empieza de cero.** Un jugador de ELO alto aburriría la zona 1. 💡 Un **desafío del jefe** permite saltarse la
   zona: si vence a su jefe en el primer intento (mezcla de sus patrones al ELO de ahora), pasa a la siguiente.

### Reparto de temas por zona (borrador)

> **Superado (2026-12-10):** el reparto que juega el mapa hoy, con sus razones, está en
> [NIVELES.md › Los temas tácticos a lo largo del mapa](./NIVELES.md#los-temas-tácticos-a-lo-largo-del-mapa). Esta tabla queda como historia.

Hay **37 patrones** en el catálogo (14 «Temas» + 9 «Avanzado» + 14 «Mates»); el comodín `mate` no se usa como capítulo. Los 20 de hoy se
conservan **en su mismo orden** y se les suman 16 más, repartidos por dificultad (propuesta mía, a ajustar):

| Zona | Jefe | Patrones (en orden) |
|---|---|---|
| 1 | Ardilla | hangingPiece, mateIn1, fork, pin, *advancedPawn*, *exposedKing* |
| 2 | Conejo | skewer, backRankMate, discoveredAttack, capturingDefender, *attackingF2F7*, *kingsideAttack* |
| 3 | Mono | deflection, attraction, doubleCheck, trappedPiece, *sacrifice*, *queensideAttack* |
| 4 | Caballo | xRayAttack, arabianMate, anastasiaMate, *clearance*, *interference*, *doubleBishopMate* |
| 5 | Elefante | intermezzo, bodenMate, hookMate, *dovetailMate*, *defensiveMove* |
| 6 | Tortuga | smotheredMate, mateIn2, *mateIn3*, *quietMove*, *zugzwang* |
| 7 | Antirex | **el gran repaso** (patrones de las zonas 1 a 6) y, de patrones nuevos, *mateIn4* y *mateIn5* |

(En cursiva, los nuevos: cada uno pide su **lección** y su traducción, como los 20 actuales.) Son 5 o 6 por zona en las seis primeras; el jefe de cada una usaría
el último patrón o una mezcla. **La zona 7 no enseña casi nada nuevo: es el examen.** 💡 Se podría plantear como un tramo por cada
zona anterior (una «puerta» por animal, con una mezcla de sus patrones al ELO de ahora), y al final Antirex con los mates largos.

❓ Cuántos capítulos y patrones por zona al final, y si se hace solo la fase 1 (zonas, jefes y campamento) o también el ELO por patrón.

## Jugabilidad

Lo que ya existe y se mantiene: salto sobre las piezas del ejercicio, 3 corazones, 3 ejercicios fallidos, galletas, poderes por
patrón, récord de distancia y ELO propio de la campaña.

✅ **Salto en manada, al estilo Zombie Tsunami:** a veces corren **todos los perros juntos** y un toque los hace saltar a todos.

💡 Cómo podría funcionar (a decidir):
- **En la zona 7 (Antirex), todos los niveles son en manada completa** (✅ decidido). Antes, **el grupo crece** con cada
  rescate: solo con Choco al empezar, y en modo manada cuando ya hay varios (y en los jefes).
- **El líder marca el salto**; los demás lo siguen en fila con un pequeño retraso, de menor a mayor talla para que se vean todos.
- **Chocar cuesta un perro, no solo un corazón:** el perro golpeado se queda atrás y **vuelve al resolver el ejercicio**. La
  manada completa es la «vida».
- **Cada perro aporta su poder** mientras corre con el grupo (los poderes de hoy son del perrito: se repartirían por personaje).
- **Hitbox por talla:** un perro XL como Nannukk es más fácil de golpear; uno pequeño es ágil pero frágil.
- ❓ **Cuántos sprites caben a la vez:** son hasta **10 personajes** (9 rescatados más Choco) en un lienzo de ~220 px lógicos de ancho. No
  caben todos en fila: se puede mostrar al líder y a unos 4 o 5 más, y el resto como un contador («×10») o agrupado en «racimos».
- ❓ Cómo convive la manada con el **ejercicio de ajedrez** que se resuelve al final de la carrera (hoy: correr primero, resolver
  después).

### Niveles al estilo Mario (ideas de Jheison, por desarrollar)

✅ **Principio:** el juego es **una capa divertida sobre el entrenamiento táctico** para **reducir su fricción y ayudar a crear el hábito** de entrenar, para que los usuarios **vuelvan**.
**No hay que complejizarlo.** Todo lo de abajo se mide con esa vara: si añade reglas que hay que aprender o alarga la espera para llegar al ejercicio, sobra.

- ✅ Los mundos se parecerán a los de **Mario**: obstáculos, mecánicas propias y **niveles únicos** (no todos iguales).
- ✅ **Las piezas pueden ser enemigos:** en algunos niveles **tirarán cosas** a los personajes, como las bolitas de Mario.
- ✅ **Vacíos donde se puede caer** el monstruo.
- ✅ **Se muestran todas las piezas del ejercicio antes de llegar a la puerta**, que es el ejercicio como tal (hoy salen del FEN en oleadas, y eso se mantiene).
- ✅ **Poderes de estrella:** cada monstruo tiene un poder que **solo usa cuando coge la estrella**, que actúa sobre el mundo del nivel y da **extras** (Nannukk rompe una torre y gana **5 galletas**), y
  **no modifica las mecánicas**. Ver [PODERES.md](./PODERES.md). Las habilidades de «segundo toque» (planeo, tercer salto, pisotón en el aire, siesta que cura) **se descartaron**.
- ✅ **Los miedos** (Maryluna con los **truenos**, Tony con los **juegos pirotécnicos**) son de **personalidad y de escenas** (una pose `scared`), no cambian reglas.
- 💡 **Cada punto de tema táctico es un nivel (un «mundo» al estilo Mario) y, dentro, se cargan varios ejercicios del tema como las llaves de las puertas:** resolver un ejercicio
  abre una puerta del nivel. Cada punto es como **jugar un plan** (un bloque de ejercicios del mismo tema con el ELO subiendo), y cada zona/animal coincide con un plan de ChessColate.
  Solo los puntos `pattern`, `boss` y `door` llevan tema táctico; `rescue` y `camp` no. ❓ Cuántos ejercicios por punto (💡 3 y 5 en los jefes). Se desarrolla en `NIVELES.md`.
- 💡 **Los niveles se generan por procedimiento** (decisión delegada a quien lo diseña: ✅ «lo decides tú»), para que no se sientan repetitivos: un esqueleto por **tema táctico y bioma de la zona**
  (plataformas, vacíos, cajas, torres, piezas que tiran cosas, estrella), con **semilla** del punto (`zona:orden`) y del ejercicio, y las **piezas del ejercicio** colocadas antes de la puerta.
- ✅ **Cada zona tiene su propio fondo** (en la pradera no hay montañas): el fondo del runner debe corresponder a la zona que se juega.
- ❓ Cómo se enlaza con el identificador de cada punto del mapa (`zona:orden`).

Primero se llenan las fichas de los personajes y luego se crean.

### Conseguir monstruos con galletas (idea de Jheison, por definir)

- ✅ **Hacen falta galletas para liberar a un monstruo**: los siete del castillo que no son Choco, con quien se empieza (Luna y NG no: se liberan en la historia). Ver [Decisiones del 2026-11-21](#decisiones-del-2026-11-21-uno-al-empezar-y-los-demás-con-galletas).
- ✅ El objetivo es **incentivar que se jueguen los niveles** (las galletas se ganan jugando).
- ❓ Cuántas galletas cuesta cada uno, si el precio sube con la talla o el orden, y cómo convive con las galletas que ya compran pelajes
  (hoy se gastan en el armario). Se define después, con la economía completa.

## Cambios que esto pide en el código

Se completa al decidirlo. Tocará `features/chess-runner/` (mapa, campaña por zonas, selección y manada, poderes por personaje,
armario) y `tools/stream-assets/` (un módulo por personaje y las zonas del mapa).
