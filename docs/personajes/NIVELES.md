# Niveles del Chess Runner

> Cómo es un nivel, qué es cada punto del mapa, cómo se generan los niveles y cómo funcionan los repasos. Parte de lo decidido en
> [HISTORIA.md](./HISTORIA.md) («Niveles al estilo Mario», «Temas, ELO y repaso», «Luna y NG», «Puntos del mapa») y de
> [PODERES.md](./PODERES.md). Cómo funciona hoy el juego: [`../ARQUITECTURA.md`](../ARQUITECTURA.md) §5.2c y
> [`../implementado/CHESS_RUNNER_FLOW.md`](../implementado/CHESS_RUNNER_FLOW.md). **Es un documento de diseño: no hay código.**
>
> **Leyenda:** ✅ decidido por Jheison · 💡 propuesta, por confirmar · ❓ abierto.
>
> En este documento se dice **«tema táctico»** (en el código, `theme` o `pattern`: es lo mismo).

> **Estado (2026-12-05):** las **zonas 2 a 7 también están escritas a mano**, con algo nuevo en cada punto (ver [Un descubrimiento por nivel](#un-descubrimiento-por-nivel-zonas-2-a-7)).
>
> **Estado (2026-11-21):** la **zona 1 (el Bosque) está hecha a mano** con setas, tocones, barrancos y dos caminos (ver [Zona 1](#zona-1-el-bosque-escrita-a-mano)).
>
> **Estado (2026-10-28):** ya hay una **base en código** y el primer nivel, `1:1` (Bosque · pieza colgada): vacíos, cintas de galletas, estrella, tres puertas,
> bandera con medalla y ELO de la partida (ver [`ARQUITECTURA.md`](../ARQUITECTURA.md) §5.2c «Niveles»). Lo demás de este documento sigue siendo diseño: ELO por tema, repasos,
> campamentos, jefes, piezas que tiran cosas, poderes de estrella, generación por procedimiento y que el mapa lea las medallas.

## La vara de medir

✅ **El juego es una capa divertida sobre el entrenamiento táctico**: reduce su **fricción** y ayuda a crear el **hábito** de
entrenar, para que los usuarios **vuelvan**. **No hay que complejizarlo.** Todo lo de este documento se mide así:

- Si obliga a **aprender una regla nueva**, sobra.
- Si **alarga la espera hasta el ejercicio**, sobra.
- Si hace sentir **castigo** por fallar un ejercicio de ajedrez, sobra.
- Los monstruos son **amables**; las piezas-enemigo, traviesas, no terroríficas.

## Resumen en una página

| Pregunta | Respuesta corta |
|---|---|
| ¿Qué es un punto del mapa? | Un nivel. Seis tipos: `pattern`, `boss`, `rescue`, `camp`, `door`, `king` (ver [Los puntos del mapa](#los-puntos-del-mapa)) |
| ¿Qué es un nivel de tema táctico? | 💡 Un «mundo» al estilo Mario donde **cada ejercicio es la llave de una puerta**. Es como jugar un plan de ChessColate: varios ejercicios del mismo tema con el ELO subiendo |
| ¿Cuántos ejercicios? | 💡 **3** por punto, **5** en los jefes y en el Rey |
| ¿Qué se ve antes de la puerta? | ✅ **Todas las piezas del ejercicio**, en oleadas como hoy |
| ¿Cómo se identifica un nivel? | Con **`zona:orden`** (por ejemplo `1:3`): tema, progreso, medalla y semilla cuelgan de él |
| ¿Cómo se crean los niveles? | ✅ Por procedimiento («lo decides tú»). 💡 Tramos de un catálogo pequeño, elegidos por el **bioma** de la zona, con semilla `zona:orden` + ejercicio |
| ¿Qué pasa al repetir un punto? | ✅ Pide ejercicios **del ELO de ahora** |
| ¿Quién propone los repasos? | ✅ **El propio juego**, de los temas flojos **y** de los dominados |
| ¿ELO? | ✅ **Propio del juego y por tema**, calculado como en las rutinas; no toca el perfil ni crea un Plan |

## Los puntos del mapa

El mapa (`assets/images/map/map.json`) tiene **siete zonas** y **55 puntos**. Cada punto tiene un tipo (`kind`) y un orden dentro de
su zona (`order`). Solo llevan tema táctico `pattern`, `boss` y `door` (y el `king`, que es el examen final).

### Los seis tipos

| Tipo | Qué es para quien juega | ¿Tema táctico? | Estados en el mapa |
|---|---|---|---|
| `pattern` | Un **nivel de un tema táctico** (un «mundo»): 💡 3 ejercicios del mismo tema, del más fácil al más difícil | Sí, uno | `locked`, `open`, `current`, `done1/2/3` |
| `boss` | El **jefe de la zona** (el animal). 💡 Un **examen** de 5 ejercicios que mezcla los temas de su zona; se pasa con 4 | Sí, la mezcla de la zona | igual que `pattern` |
| `rescue` | El punto donde se **libera a uno o dos monstruos** de la manada. 💡 Sin ejercicio: un tramo corto hasta la jaula y una escena | No | `locked`, `open`, `current`, `done` |
| `camp` | 💡 El **campamento**: un descanso **opcional** con un **repaso mixto** de temas ya vistos, sin presión. Es también **el sitio al que se vuelve a practicar si se falla el examen del jefe** | No (mezcla de los vistos) | `locked`, `open`, `current`, `done` |
| `door` | Zona 7: 💡 un **portal por cada animal** (zonas 1 a 6), con una mezcla de los temas de esa zona al ELO de ahora: el gran repaso | Sí, los de una zona | `locked`, `open`, `current`, `done` |
| `king` | El **Rey de las Sombras**, el final. 💡 5 ejercicios que mezclan todo y terminan en un mate | Sí, mezcla final | `locked`, `open`, `current`, `done` |

💡 Para no confundir palabras: en este documento la **puerta** es la del ejercicio dentro de un nivel, y los puntos `door` de la zona
7 se llaman **portales**.

### Cómo se reparten

| Zona | Jefe | Puntos (orden: tipo) | Con tema |
|---|---|---|---|
| 1 Bosque | Ardilla | 1–3 `pattern` · 4 `rescue` · 5–6 `pattern` · 7 `camp` · 8 `boss` | 6 |
| 2 Praderas | Conejo | igual que la zona 1 | 6 |
| 3 Selva | Mono | igual que la zona 1 | 6 |
| 4 Cañón | Caballo | igual que la zona 1 | 6 |
| 5 Sabana | Elefante | 1–2 `pattern` · 3 `rescue` · 4–5 `pattern` · 6 `camp` · 7 `boss` | 5 |
| 6 Pantano | Tortuga | igual que la zona 5 | 5 |
| 7 Guarida | Rey de las Sombras | 1–2 `door` · 3 `pattern` · 4–5 `door` · 6 `pattern` · 7–8 `door` · 9 `king` | 9 |
| **Total** | | **55** | **43** |

Fíjate en algo que el mapa ya trae bien: **el campamento está justo antes del jefe** en todas las zonas. Es el sitio natural para
prepararse y, si el examen sale mal, para volver.

### El rescate

- ✅ Los monstruos **se rescatan en las zonas**: se empieza con Choco y los demás se encuentran a lo largo del recorrido.
- 💡 Hay **9 por rescatar** y **6 puntos de rescate**: 1 o 2 por punto (por ejemplo 2, 2, 2, 1, 1, 1), de modo que llegan todos
  antes de la zona 7. ❓ Quién va en qué zona (se decide con las fichas).
- 💡 **Cómo se juega:** un tramo corto (10–15 s) sin ejercicio que acaba en una jaula; la manada aúlla, la jaula se abre y el
  monstruo se une. La escena **avanza sola** (con un toque para saltarla) y muestra su **poder de estrella** en una tarjeta que se cierra
  sola. Es un premio, no una prueba.
- ❓ Si el rescate cuesta galletas (idea de [Conseguir monstruos con galletas](./HISTORIA.md#conseguir-monstruos-con-galletas-idea-de-jheison-por-definir)).
  💡 Si se hace, que las galletas se junten **jugando los niveles anteriores de la zona**, para que el rescate nunca sea una pared.

### Luna y NG

- ✅ **Luna y NG se rescatan y se juegan como los demás.**
- ✅ **En un punto de la historia se van** (Luna, de vieja; NG, atropellada), **con la escena y el dramatismo correspondientes**.
- 💡 Con ternura y sin imágenes duras (ver [HISTORIA.md](./HISTORIA.md#luna-y-ng-se-rescatan-y-en-un-punto-de-la-historia-se-van)).
  Para los niveles, lo único que importa es que **su despedida no se juega**: es una escena entre dos puntos (por ejemplo, al llegar a un
  campamento), que no bloquea nada ni cambia las reglas.
- ❓ En qué punto se va cada una y qué pasa con su poder de estrella (💡 deja de salir en la carrera; se queda en un recuerdo).

## Un nivel por dentro

### La idea

💡 **Cada punto de tema táctico es un nivel, un «mundo» al estilo Mario**, y dentro, **cada ejercicio del tema es la llave de una
puerta**. Correr lleva hasta la puerta; resolver el ejercicio la abre; tras la última puerta está la bandera del punto.

💡 **Cada punto es como jugar un plan de ChessColate**: un bloque de ejercicios **del mismo tema** con el **ELO subiendo**. Es lo que ya hace
hoy cada capítulo (bloques de 5 con el ELO subiendo, `BLOCK_ELO_OFFSETS`), solo que repartido en puertas.

### Cómo se juega un punto (`pattern`)

1. **Entrada** (≤ 2 s): el nombre del tema y el monstruo líder. La primera vez que aparece un tema, antes va su **lección** (ya existe).
2. **Tramo** (💡 ~15–20 s): plataformas, galletas, algún vacío, alguna pieza que tira cosas, según la zona.
3. **Antesala**: ✅ **se muestran todas las piezas del ejercicio antes de llegar a la puerta**, en oleadas como hoy (salen del FEN). Se
   saltan como ahora. Es el momento de mirar la posición «de lado».
4. **La puerta**: el monstruo se para, se abre el tablero con el ejercicio (60 s de reloj, +10 s si se cumplió la misión, como hoy).
5. **Resolver abre la puerta** y empieza el siguiente tramo solo, sin tocar nada (como hoy, que la siguiente carrera arranca sola).
6. Tras la **tercera puerta**, la **bandera**: medalla del punto (`done1/2/3`), galletas, y el mapa avanza.

«Saltar carrera» sigue disponible siempre: quien solo quiere el ejercicio va directo a la puerta.

### Cuántos ejercicios

| Punto | 💡 Ejercicios | 💡 ELO de cada uno (respecto al ELO de ahora del tema) | Se pasa con |
|---|---|---|---|
| `pattern` | **3** | −100 · 0 · +100 | las 3 puertas abiertas |
| `boss` | **5** | −200 · −120 · −40 · +40 · +140 (los de hoy) | 4 de 5 |
| `door` (portal) | **3** | −100 · 0 · +100, cada uno de un tema distinto de su zona | las 3 puertas |
| `king` | **5** | como el jefe; el último, un mate | 4 de 5 |
| `camp` | **5**, opcional | −100 (sin presión, como el repaso de hoy) | no se «pasa»: se juega o no |

Por qué 3 y no 5 como hoy: con tres tramos y tres ejercicios un punto dura **unos 3 minutos** (ver [Riesgos](#riesgos)), y eso cabe en
una pausa del día; con cinco, se va a los 5–6 minutos. ❓ Confirmar 3 y 5.

Una vuelta completa serían **143 ejercicios** (28 `pattern` × 3 + 6 jefes × 5 + 6 portales × 3 + 2 `pattern` de la zona 7 × 3 + el
Rey × 5); hoy son 100 (20 × 5).

### Qué pasa al fallar

Fallar un ejercicio de ajedrez **no se castiga con el nivel**: se aprende.

- 💡 **La puerta no se abre** y el tablero ofrece, como hoy, ver la solución y repasar la lección del tema. Al cerrarlo, el monstruo sigue: en
  el siguiente tramo aparece **una llave de repuesto**, otro ejercicio del mismo tema **100 puntos más fácil** (lo que hoy hace
  `FAIL_ELO_EASING`, hasta 2 veces).
- Las **puertas ya abiertas se quedan abiertas**: si la partida se acaba a mitad de un punto, al volver se sigue en la puerta donde iba
  (hoy ya se guarda `solvedInBlock`).
- La **medalla** sale de los fallos, como las estrellas de hoy (`starsForFails`): sin fallos `done3`, con uno `done2`, con más `done1`.
- La **partida** sigue con sus límites de hoy (3 corazones y 3 ejercicios fallidos). ❓ Si en los niveles nuevos se mantiene el límite de
  3 fallos o basta con los corazones.
- **En el jefe:** si no llega a 4 de 5, 💡 la manada **vuelve al campamento** (la huella del mapa retrocede un punto), donde le espera un repaso
  ya preparado **con los temas que falló**. Puede reintentar al jefe cuando quiera, sin esperar ni pagar nada: el campamento se
  **ofrece**, no se impone.

### Cómo se ve la puerta

💡 Una puerta de madera con **el emblema del tema táctico** (el mismo icono que el tema tiene en el juego) y una cerradura con forma de
pieza. Al acercarse, la puerta «late» (el mismo pulso que los puntos `open` del mapa). Al resolver, la cerradura gira, la puerta se
abre hacia dentro y salen unas galletas. Cada zona la viste a su manera (tronco en el bosque, madriguera en la pradera, piedra en las
ruinas, empalizada en el cañón, barro y paja en la sabana, juncos en el pantano, hierro oscuro en la guarida), sin cambiar su forma:
**se reconoce siempre igual**.

### Vacíos

✅ **Hay vacíos donde se puede caer el monstruo.**

- 💡 Un vacío **siempre se puede saltar con un salto normal** (no hace falta el doble salto), salvo los «golosos», que tienen camino
  por abajo.
- 💡 **Caer cuenta como un choque**: cuesta un corazón y el monstruo reaparece en el último suelo firme, un poco antes del borde. No se
  repite el tramo ni se pierde nada más. Con la manada, el que cae se queda atrás y vuelve al resolver el ejercicio (la idea del aullido).
- 💡 **Nunca hay vacíos en la antesala** del ejercicio: ahí la atención es para las piezas de la posición.
- 💡 Un vacío se ve antes de llegar (borde marcado, fondo oscuro); nunca hay uno detrás de un salto obligado sin ver dónde se cae.

### Piezas-enemigo que tiran cosas

✅ **Las piezas pueden ser enemigos**: en algunos niveles **tiran cosas** a los personajes, como las bolitas de Mario.

- 💡 Son piezas del set del usuario **teñidas de violeta**, como el Rey de las Sombras (sus súbditas), para que se distingan de las
  **piezas del ejercicio**, que salen con sus colores normales y nunca tiran nada.
- 💡 **Avisan antes** (se balancean medio segundo), tiran **una cosa cada vez**, lenta y en arco, que se salta o se deja pasar.
  Tocarla es un choque.
- 💡 Lo que tiran es **amable y del bioma**: bellotas (bosque), terrones de tierra (pradera), cocos pequeños (selva), piedritas (cañón),
  bolitas de barro (sabana), burbujas (pantano), bolitas de sombra (guarida).
- 💡 **Desde la zona 2** y en pocos tramos al principio; nunca en la antesala ni dos a la vez en la pantalla.

### La estrella y los poderes de estrella

✅ Cada monstruo tiene un **poder de estrella** que **solo usa cuando coge la estrella**, que actúa **sobre el mundo del nivel**, da
**extras** (sobre todo galletas) y **no modifica las mecánicas** (ni el ejercicio, ni el ELO, ni los corazones, ni el salto, ni el control
de un toque). Ejemplo de Jheison: Nannukk rompe una torre y gana **5 galletas**. Los poderes de cada uno: [PODERES.md](./PODERES.md).

PODERES.md deja para este documento cuánto dura, cuántas hay y quién la gana. 💡 Propuesta:

| Pregunta | 💡 Propuesta |
|---|---|
| ¿Cuántas estrellas por nivel? | **Una por punto**, en el tramo antes de la segunda puerta (en el jefe, antes de la tercera) |
| ¿Dónde? | Al principio de un respiro, a una altura que **un salto normal alcanza** (como hoy) |
| ¿Cuánto dura? | **6 s** (hoy son 4 s de «imparable»; con el poder hace falta un poco más para lucirlo) |
| ¿Qué pasa al cogerla? | Lo de hoy (imparable unos segundos) **y** el poder del monstruo sobre lo que tenga delante |
| ¿Quién la gana? | **El monstruo que corre delante** (el líder). En manada, 💡 el líder; ❓ si se reparte |
| ¿Hay algo con lo que usar el poder? | Sí: el generador pone **justo después de la estrella** 2–4 cosas con las que interactúa el poder del líder (torres para Nannukk, cajas para Luna, proyectiles para Zack…). Así **el poder siempre luce** |

Los **poderes de campaña** de hoy (`nose`, `spring`, `shield`…, pasivos que se ganan al dominar un tema) son otra cosa y siguen como están.

### Cada zona, un plan de ChessColate

✅ Las seis primeras zonas las gobierna el animal de un plan por defecto de ChessColate (del más rápido al más pausado). 💡 Que cada
zona **se sienta** como su plan, sin cambiar reglas:

| Zona | Plan | Animal | 💡 Carácter del nivel (solo decorado y ritmo) |
|---|---|---|---|
| 1 Bosque | Bullet | Ardilla | tramos cortos y alegres, pocos obstáculos |
| 2 Praderas | Blitz | Conejo | vacíos cortos seguidos, como saltitos |
| 3 Selva | Blitz+ | Mono | plataformas a distinta altura, lianas de fondo |
| 4 Cañón | Rápida | Caballo | obstáculos en forma de **L**, como el caballo |
| 5 Sabana | Rápida+ | Elefante | obstáculos grandes con espacio para preparar el salto |
| 6 Pantano | Clásica | Tortuga | tramos pausados pero con más cosas que mirar |
| 7 Guarida | — | Rey de las Sombras | todo lo anterior, más oscuro; siempre con la manada completa (✅) |

- 💡 «Como jugar un plan» quiere decir el **formato** (un bloque del mismo tema con el ELO subiendo) y la **identidad** (el animal, su
  escudo de armas, su color). El reloj del ejercicio sigue siendo el mismo en todas las zonas.
- ✅ El juego **no crea un Plan** ni toca el ELO del perfil. ❓ Si al vencer a un jefe se le **sugiere** al usuario probar el plan real
  de ese animal en ChessColate (solo una invitación, sin enlazar datos).

### El identificador `zona:orden`

El mapa ya llama a cada punto `zona:orden` (`runner-world-map`: «el mismo que usarán los niveles cuando se conecten»). 💡 Que sea **la
llave de todo** lo del punto:

- **Qué se juega:** una tabla de datos `zona:orden → tema(s)` (por ejemplo `1:3 → fork`, `1:8 → mezcla de la zona 1`).
- **El progreso:** la medalla (`done1/2/3`) y las puertas abiertas se guardan por `zona:orden`.
- **La semilla** del nivel (ver abajo).
- **La analítica**, para saber dónde se atasca la gente.
- 💡 **Estable:** si se redibuja el mapa, los `order` no se renumeran; un punto nuevo lleva un número nuevo. La **ronda** va aparte
  (`1:3` en la ronda 2 es el mismo punto, más difícil).

## Generación por procedimiento

✅ **«Lo decides tú».** Esta es la propuesta concreta (💡 en sus detalles).

### Qué se genera y qué no

- **Se genera:** el recorrido de cada tramo (suelo, plataformas, vacíos, cajas, torres, piezas que tiran, galletas, la estrella).
- **No se genera:** la antesala (son **las piezas del ejercicio**, del FEN, como hoy), la puerta, la física del salto, el control.
- **Se reutiliza lo que ya existe:** las oleadas de piezas y su ritmo (`runner-sequence.util.ts`), las figuras de galletas
  (`runner-cookies.util.ts`), el comportamiento de cada pieza (`PIECE_BEHAVIOR`) y la estrella.

### El método: tramos de un catálogo pequeño

💡 Un nivel no se inventa casilla a casilla: se **encadenan tramos cortos** (3–5 s cada uno) de un **catálogo de unas 15–20 piezas de
nivel**, cada una diseñada a mano y comprobada. Así cada pieza es justa por sí misma, y la variedad sale de **combinarlas**.

| Tramo (ejemplos) | Qué tiene | Desde |
|---|---|---|
| Llano con galletas | suelo y una figura de galletas | zona 1 |
| Escalón | dos alturas de suelo | zona 1 |
| Vacío corto | un hueco que se salta con un salto normal | zona 1 |
| Plataformas | dos o tres plataformas a distinta altura, con suelo debajo | zona 1 |
| Cajas | cajas de madera (las rompe Luna) | zona 1 |
| Torre | una torre frágil (la rompe Nannukk) | zona 2 |
| Pieza que tira | una pieza violeta que tira una cosa | zona 2 |
| Vacío doble | dos huecos con un islote | zona 3 |
| Forma de L | obstáculos en L | zona 4 |
| Bloque secreto | un bloque que suena (lo abre Maryluna) | zona 2 |
| Respiro con estrella | sin obstáculos, la estrella en alto | todas |
| Antesala | las piezas del ejercicio en oleadas | todas (fija) |

### El esqueleto: por bioma y por tema

- 💡 **El bioma de la zona** decide **qué tramos se usan y con qué frecuencia** (una tabla de pesos por zona: el bosque pide más llanos y
  cajas; la pradera, más vacíos cortos; el cañón, más formas de L…) y **cómo se dibujan** (el fondo de la zona, B3).
- 💡 **El tema táctico** solo cambia **detalles que se ven**, nunca reglas: el emblema de la puerta, el color de las banderitas y un adorno
  del tramo que lo recuerde (por ejemplo, dos caminos que se abren en el ataque doble, una piedra «clavada» en la clavada). ❓ Si vale
  la pena: es bonito pero no necesario.
- 💡 **El esqueleto de un punto** es siempre el mismo y se aprende sin explicarlo: `entrada → tramo → antesala → puerta`, tres veces, y la
  bandera. El tramo antes de la segunda puerta lleva el **respiro con la estrella** y, justo detrás, lo que el poder del líder usa.

### La semilla

- 💡 **Semilla = `zona:orden` + ronda + el identificador del ejercicio.** El mismo ejercicio en el mismo punto da **el mismo
  tramo** (sirve para reproducir un fallo y para pruebas); un ejercicio distinto da un tramo distinto. Como los ejercicios casi
  nunca se repiten, **repetir un punto es jugar un nivel nuevo** que se siente de la misma zona.
- Hoy ya pasa algo parecido: «la misma carrera da las mismas galletas» (la figura sale del ritmo y del número de la pieza).

### Variedad sin repetirse

💡 Reglas del generador:

1. **No repetir el mismo tramo dos veces seguidas**, ni la misma secuencia de tres tramos dentro de un punto.
2. **Cada tramo aparece al menos una vez cada pocos puntos** de su zona (se lleva la cuenta por la semilla, no hace falta guardar nada).
3. **Lo nuevo de la zona sale pronto**: el primer punto de una zona estrena su tramo característico (el vacío corto en la pradera, la L
   en el cañón), sin explicarlo.

### Dificultad

- 💡 **La dificultad del tramo sube con la zona y con la puerta** (la tercera puerta tiene un tramo algo más denso que la primera), con un
  tope. Es lo mismo que hoy hace el «nivel» de la carrera.
- 💡 **El ELO del ejercicio solo la toca un poco:** por franjas de 200 puntos se añade como mucho un obstáculo más por tramo. **La
  dificultad de verdad está en el ejercicio**; la carrera no debe frenar a quien sabe poco de saltos ni frustrar a un ajedrecista
  fuerte con poca habilidad en el móvil.
- 💡 **Tras fallar una puerta, el tramo de la llave de repuesto es más tranquilo**, nunca más difícil.

### Cómo se prueba que siempre se puede pasar y que no se repite

Igual que hoy las pruebas de equilibrio (`runner-balance.spec.ts`) simulan jugadores con ruido, 💡 se prueba **sin pantalla**, con
miles de semillas:

| Qué se comprueba | Cómo | Umbral 💡 |
|---|---|---|
| **Siempre se puede pasar** | un «jugador perfecto» simulado con la física real juega 10 000 niveles por zona | 100 % sin caer ni chocar |
| **Es justo** | jugadores con ruido (σ 0,05 / 0,09 / 0,12 s, como hoy) | el normal pierde de media menos de 1 corazón por tramo; nadie pierde los 3 antes de la primera puerta |
| **Cada tramo, por separado** | cada pieza del catálogo se prueba sola: hueco ≤ alcance de un salto normal con margen, suelo firme tras cada vacío, nada que aparezca sin verse | todos |
| **No se repite demasiado** | se cuentan las secuencias de 3 tramos en 1 000 puntos seguidos de una zona | ninguna secuencia > 5 % |
| **Se parece a su zona** | la frecuencia real de cada tramo frente a la tabla de pesos del bioma | ±5 puntos |
| **Es reproducible** | misma semilla → mismo nivel | idéntico |
| **Dura lo que debe** | duración de cada tramo y del punto entero | tramo 15–20 s; punto sin ejercicios < 75 s |
| **A simple vista** | una vista previa con unas cuantas semillas fijas (como las hojas de contacto de los assets), mirada por una persona | — |

## Zona 1: el Bosque, escrita a mano

> **Estado (2026-11-21):** hecho en código (`levels/runner-levels-zone1.ts`) y medido con el banco de pruebas
> (`tools/runner-playtest/`) y jugándolo en vivo con los diez personajes. Lo que sigue es lo que hay, no una propuesta.

El generador sigue sirviendo para las zonas 2 a 7, pero el Bosque es la primera impresión y se escribió a mano, **como los mundos de
Mario**: cada nivel **enseña una cosa sin explicarla** (primero donde no puede salir mal), **la pone a prueba** y **le da una vuelta**; el
siguiente la mezcla con lo anterior. Sin salirse del runner: **el suelo pasa solo y el único control es saltar** (un toque; dos, el doble
salto). Nada de lo nuevo pide una regla: las plataformas se pisan cayendo encima, las setas lanzan solas y **las galletas en el aire dibujan
el camino**, como las monedas.

### Las piezas nuevas (motor)

| Pieza | Qué es | Cómo se juega |
|---|---|---|
| **Tocón** (plataforma) | ya existía; ahora se coloca a mano, también **sobre un vacío** | se cae encima; al acabarse, queda un salto en el aire |
| **Barranco** | un vacío más ancho que un salto, **siempre con tocones encima o una seta antes** | se cruza saltando de tocón en tocón |
| **Dos caminos** | un tronco alto con galletas encima de un suelo con vacíos | arriba, más galletas y menos saltos; abajo, más saltos |
| **Seta saltarina** (`spring`) | dorada con lunares, más grande que las setitas del decorado, y «respira» | **al pasar por encima corriendo lanza sola** (~95 px de alto, ~120 de largo); saltarla la evita. En su vuelo no hay doble salto (se saldría del lienzo) |
| **Tramo armado** (`set`) | vacíos, tocones, setas y galletas sueltas colocados a mano | lo que una sola pieza del catálogo no puede |
| **Secreto** | un arco de galletas a 88–100 px | solo con el **doble salto**: el premio de quien repite |
| **Piezas que tiran cosas** | ya no es un personaje violeta: es **una pieza de ajedrez del set** (negra) que se echa hacia atrás, avisa y lanza algo **propio de ella** (`SHOTS` en `runner.config.ts`): el peón una piedrita lenta, la torre una bala de cañón rasante y rápida, el caballo una herradura en arco alto que rebota a saltos, el alfil un rayo que baja en diagonal, la dama una joya rápida y el rey su corona, grande y lenta. Todo acaba rodando hacia el personaje y se salta: una sola regla | en el Bosque, solo en la última puerta del jefe (un peón y un rey); en las demás zonas el generador elige entre las de su zona (las rápidas y raras, más adelante) |
| **Huecos en ritmo** | varios vacíos seguidos con poco suelo entre ellos (`pits`) | aterrizar y volver a saltar enseguida, como los pozos seguidos de Mario |

### Los niveles

| Punto | Nombre | Enseña | Puerta 1 | Puerta 2 (estrella) | Puerta 3 |
|---|---|---|---|---|---|
| `1:1` | Primeros saltos | correr y saltar | llano | el primer vacío | dos vacíos |
| `1:2` | Los tocones | las plataformas | dos tocones de regalo (debajo hay suelo) y un secreto | un tocón que cubre un vacío ancho (encima, tranquilo; abajo, salto justo) | escalera de dos tocones que acaba sobre un vacío |
| `1:3` | Dos caminos | elegir ruta | tronco largo arriba, dos saltitos abajo | **el primer puente**: dos tocones sobre un barranco | dos caminos sobre un barranco, con secreto antes |
| `1:5` | Setas saltarinas | la seta | una seta en llano con el arco de su vuelo (sin peligro) | la seta antes de un barranco que no se salta normal | la seta sube a un tronco alto lleno de galletas; quien la salta va por abajo, con un vacío |
| `1:6` | El barranco | todo junto | saltitos seguidos, un secreto y un tocón sobre el último vacío | dos setas seguidas sobre dos barrancos | **el gran barranco**: tres tocones a saltos iguales |
| `1:7` | Campamento | descansar | cinco tramos cortos de galletas, un tocón y una seta de regalo; antesala tranquila | | |
| `1:8` | La Ardilla (jefe) | el examen del Bosque | (5 puertas) saltos corto, normal y largo · dos caminos con secreto · seta y barranco · puente de tres tocones · **bellotas** y seta final | | |

(`1:4` es un punto de rescate vacío desde que la manada se libera con galletas: se pasa de largo.)

### Cómo se midió (autoevaluación)

`node tools/runner-playtest/run.mjs 1` juega cada puerta de la zona con **tres posiciones de ejemplo** (la antesala cambia con el ejercicio),
sin pantalla y con el motor real (`stepRun`), y deja `docs/local/niveles-zona1/playtest.{md,json}`:

- **¿Se puede?** Un jugador perfecto busca (con poda) los toques que pasan sin caer ni chocar.
- **Tolerancia:** el mayor error de tiempo (± s) con el que se sigue pudiendo pasar **sabiendo reaccionar** (lo que importa en un runner).
- **Jugadores que reaccionan:** miran lo que viene, ven la ventana entera en la que tocar les sirve y apuntan a su centro, con un error
  gaussiano de 0,05 s (fino), 0,08 s (normal) y 0,12 s (despistado); se repite 40 veces y se cuenta cuántas veces pasan **limpios**.
- Galletas que coge el perfecto, duración del tramo y de toda la carrera hasta la puerta.

Las físicas son las mismas para todos los personajes (la caja que choca es la misma), así que el banco no distingue personajes; **en vivo**
sí se jugaron todos (ver abajo).

**Resultado (puertas medidas con las tres posiciones):**

| Punto | ¿Se puede? | Tolerancia (± s, la puerta más justa) | Limpio: fino | normal | despistado |
|---|---|---|---|---|---|
| `1:1` | siempre | 0,27 | 100 % | 100 % | 98 % |
| `1:2` | siempre | 0,27 | 100 % | 100 % | 99 % |
| `1:3` | siempre | 0,27 | 100 % | 100 % | 96 % |
| `1:5` | siempre | 0,17 | 99 % | 97 % | 93 % |
| `1:6` | siempre | 0,10 | 98 % | 92 % | 84 % |
| `1:7` | siempre | 0,23 | 100 % | 100 % | 99 % |
| `1:8` | siempre | 0,17 | 96 % | 94 % | 88 % |

(Medido el 2026-11-22, con los huecos más anchos y en ritmo. Antes de ese cambio, `1:6` daba 92 % y el jefe 92 % para el despistado.)

La curva es la de un mundo de Mario: los dos primeros casi no castigan, cada nivel nuevo exige un poco más, el campamento descansa y el
jefe vuelve a subir. Ningún tramo es imposible y ningún vacío queda sin camino.

**En vivo** (Playwright, `/chesscolate:probar`): un bot que usa el mismo jugador que reacciona (`tools/runner-playtest/browser-bot.ts` +
`live-driver.js`) juega la carrera de verdad en el navegador, en un móvil de 393×852, y da por resuelto el ejercicio de cada puerta (lo que se
evalúa es el nivel). Se jugaron los siete niveles en tres rondas, rotando a los **diez personajes** (cada uno al menos dos niveles), con el
jugador normal y con el despistado; capturas de cada momento (tocón, seta, barranco, bellota) y de cada bandera en
`docs/local/niveles-zona1/vivo/`.

### Lo que se cambió al medir

- (2026-11-22) **En la antesala salen todas las piezas del ejercicio**, una vez cada una y con su color (antes, dos de cada tipo y nueve como mucho):
  primero un ejemplar de cada tipo, de la más baja a la más alta, y luego el resto mezclado, con un respiro de galletas cada seis. Una posición
  con 28 piezas da una carrera más larga, y es lo que se quiere: no aparece en el tablero ninguna pieza que no se haya saltado.
- (2026-11-22) **Caer a un hueco es morir**: se repite el tramo y cuesta 5 galletas (ver `HISTORIA.md`).

- (2026-11-22) **Los huecos se pasaban fácil:** ahora son más anchos (corto 36, normal 48, largo 60 px; antes 30, 38 y 46), el borde perdona
  menos, **el personaje se hunde en el hueco** al caer (se ve que se cayó, y cuesta un corazón) y en los niveles avanzados vienen **en ritmo**:
  tres seguidos cada vez más anchos en `1:6` y en el jefe, dos tras la seta en `1:5`, el largo tras la escalera de `1:2`.
- (2026-11-22) **El personaje violeta que tiraba bellotas desentonaba:** ahora tiran cosas las mismas piezas de ajedrez, cada una lo suyo (ver la tabla).

- Los **puentes** de `1:6` y del jefe salían con ±0,10 s de tolerancia y un despistado limpio solo 60–70 % de las veces (tocones en
  escalera bajando: cada salto con una ventana de 0,2 s). Se rehicieron **a saltos iguales** (tocones de 50–56 px separados ~44 px, el del medio
  un poco más alto): ventana de ~0,4 s por salto.
- La **seta** se confundía con las setitas rojas del decorado: ahora es dorada, más grande y «respira».
- La seta lanzaba tan alto que a los personajes altos (Zack, Kiana) se les cortaba la cabeza: baja a ~95 px y en su vuelo no hay doble salto;
  los barrancos que cruza pasan a 84–86 px. El tronco alto de `1:5` baja a 56 px por lo mismo.
- El **campamento** castigaba en la antesala (piezas encadenadas): ahora va siempre tranquilo.
- Los fallos que quedan en `1:5` y `1:8` vienen sobre todo de la **antesala** (un caballo con su salto en L justo tras otra pieza, según la
  posición), no del tramo: es la variación de siempre de las piezas del ejercicio.

❓ Para Jheison: si `1:2` debería ser algo más exigente (hoy es tan amable como `1:1`), si las bellotas pueden salir ya en algún nivel del
Bosque antes del jefe y si quiere que las setas tengan sonido propio.

## Un descubrimiento por nivel (zonas 2 a 7)

> **Estado (2026-12-05):** hecho en código (`levels/runner-levels-discoveries.ts`) y medido con el motor real. Lo que sigue es lo que hay.

**La evaluación de antes.** Las zonas 2 a 7 salían del generador (`runner-level-gen.ts`): diez piezas de catálogo (llano, vacíos, huecos
seguidos, escalones, la cornisa, el barranco grande, el pantano y la pieza que tira) con pesos por zona. Tres problemas de enganche:

- **Nada nuevo que descubrir:** tras el Bosque, en 33 puntos solo se estrenaban cuatro cosas (la torre, el caballo, el alfil y la dama que
  tiran). El generador no usaba setas, tramos armados ni secretos, así que las zonas 2 a 7 tenían **menos** variedad que el Bosque, y la
  pieza propia de cada zona solo se garantizaba en su primer punto.
- **El tramo no exigía nada:** con jugadores que reaccionan con error (σ 0,08 s y 0,12 s), los tramos generados se pasaban limpios el
  **100 %** de las veces en todas las zonas (la dificultad venía solo de la antesala). Los vacíos tenían píxeles fijos, pero el suelo corre
  de ~130 a ~180 px/s: en el Pantano un vacío largo se pasaba sin mirar.
- **Todo se parecía:** dos puntos de la misma zona eran la misma mezcla con otra semilla.

**Lo que se hizo.** Como en el Bosque, cada punto **estrena algo**: la primera puerta lo enseña donde no puede salir mal, la segunda lo pone
a prueba (con la estrella) y la tercera lo mezcla con lo anterior. La primera puerta lo anuncia en la cabecera de la carrera («Nuevo: …»).
Las medidas van **en tiempo** (los tramos son funciones de la velocidad de cada puerta). Nada pide un control nuevo; las piezas nuevas del
motor son las ramas que se mecen, las rocas que se desmoronan, los troncos que se hunden, la seta del tocón, las burbujas, la bajada, la
cueva oscura, la niebla y la ráfaga (ver [`ARQUITECTURA.md`](../ARQUITECTURA.md) §5.2c). Los jefes siguen siendo su batalla. Además, **la estrella
acelera la carrera** (el suelo, al mismo factor que la música).

**Cómo se midió.** Por puerta, con la primera posición de ejemplo: el jugador perfecto (¿se puede?) y jugadores que reaccionan (`aimFor` de
`tools/runner-playtest/player.ts`), 30 intentos, contando solo los choques **del tramo** (hasta que sale de la pantalla), porque la antesala es
la misma antes y después. «Limpio» es el jugador normal (σ 0,08 s); «la puerta más dura», el peor de sus tramos. Todas las puertas se pueden
pasar, `levelProblems` no encuentra nada y el tramo dura de media 8,3 s (antes, ~10 s; las puertas de clímax llegan a 13–18 s).

| Punto | Lo que estrena | Limpio antes | Limpio ahora | La puerta más dura |
|---|---|---|---|---|
| `2:1` | Madrigueras: huecos en ritmo que cambian de compás | 100% | 86% | 70% |
| `2:2` | Setas en cadena: de seta en seta sin tocar el suelo | 100% | 100% | 100% |
| `2:3` | La torre cañonera: una bala rasante y rápida | 100% | 97% | 90% |
| `2:5` | El doble salto: barrancos que solo cruza el segundo toque | 100% | 86% | 73% |
| `2:6` | La ráfaga: una pieza que se queda y tira varias veces | 100% | 82% | 70% |
| `2:7` | Campamento: la estrella embala la carrera | 100% | 100% | 100% |
| `3:1` | Ramas que se mecen: plataformas que suben y bajan | 100% | 93% | 83% |
| `3:2` | La herradura del caballo: bota alto y a saltos | 100% | 88% | 77% |
| `3:3` | La seta del tocón: lanza hasta las copas | 100% | 100% | 100% |
| `3:5` | Burbujas: se rebota en el aire y revientan | 100% | 98% | 97% |
| `3:6` | La copa de los árboles: ramas y burbujas sobre el vacío | 100% | 89% | 80% |
| `3:7` | Campamento: un juego de burbujas y setas | 100% | 100% | 100% |
| `4:1` | Rocas que se desmoronan: no te quedes encima | 100% | 99% | 97% |
| `4:2` | El rayo del alfil: cae en diagonal | 100% | 93% | 80% |
| `4:3` | La bajada: el suelo se embala | 100% | 93% | 80% |
| `4:5` | El puente que se derrumba: rocas y ramas encadenadas | 100% | 97% | 97% |
| `4:6` | La cueva oscura: solo se ve lo que alumbras | 100% | 97% | 93% |
| `4:7` | Campamento: bajadas de galletas | 100% | 100% | 100% |
| `5:1` | La joya de la dama: rápida y rasante | 100% | 98% | 93% |
| `5:2` | La estampida: una estrella en cada puerta y todo para arrollar | 100% | 91% | 73% |
| `5:4` | El gran vuelo: seta, burbujas y al otro lado | 100% | 96% | 90% |
| `5:5` | El galope: bajadas, doble salto y la dama | 100% | 98% | 93% |
| `5:6` | Campamento: vuelos tranquilos | 100% | 100% | 100% |
| `6:1` | Troncos que se hunden: saltar antes de mojarse | 100% | 91% | 77% |
| `6:2` | La niebla: lo de delante no se ve, las galletas sí | 100% | 98% | 93% |
| `6:4` | Lluvia de rayos: una ráfaga de alfiles sobre el agua | 100% | 96% | 90% |
| `6:5` | El pantano entero: niebla, troncos y burbujas | 100% | 87% | 77% |
| `6:6` | Campamento: troncos de regalo | 100% | 100% | 100% |
| `7:1` | Portal del Bosque: lo del Bosque, a oscuras | 100% | 92% | 83% |
| `7:2` | Portal de la Pradera: setas, cañones y doble salto | 100% | 83% | 70% |
| `7:3` | Sombras: ráfagas y rocas en la oscuridad | 100% | 91% | 73% |
| `7:4` | Portal de la Selva: ramas, herraduras y burbujas | 100% | 84% | 80% |
| `7:5` | Portal del Cañón: rocas, rayos y bajadas | 100% | 89% | 70% |
| `7:6` | La escalera del castillo: subir hasta el cielo | 100% | 93% | 80% |
| `7:7` | Portal de la Sabana: estampida y gran vuelo | 100% | 84% | 70% |
| `7:8` | Portal del Pantano: troncos, niebla y rayos | 100% | 91% | 83% |
| `7:9` | El Rey de las Sombras: todo lo aprendido | 100% | 79% | 70% |

La curva queda como un mundo de Mario: la primera puerta de cada punto casi nunca castiga (90–100 %), los campamentos son un recreo
(100 %) y lo más exigente son las terceras puertas y los portales de la Guarida (70–80 %). Se suavizó al medir: barrancos de doble salto
más estrechos (0,84 s de suelo), burbujas que perdonan más al caerles encima (`BUBBLE_REACH`), el tocón de la seta más largo, las ráfagas
antes de los huecos y no a la vez, y menos mezclas en las terceras puertas más cargadas.

❓ Para Jheison: jugarlo en vivo (la medición no ve si se **entiende** cada cosa nueva sin explicarla), si la estampida (`5:2`, tres estrellas)
debe dar algo más, y si el anuncio «Nuevo: …» también debería verse en el mapa, como adelanto del siguiente punto.

## Repasos y maestría

### Lo que ya hace hoy el juego

El perrito tiene **un ELO propio** (`campaign.rating`, parte del del usuario − 300, entre 600 y 1500), cada capítulo pide ejercicios de un
solo tema con el ELO subiendo, se guarda **cuánto acierta en cada tema** (`mastery`: resueltos, fallados y cuándo se vio por última
vez), tras cada capítulo hay **2 ejercicios de repaso** del tema más flojo, y la **pantalla inicial** ya muestra hasta **dos temas para
repasar** (`runner-start.util.ts`): «te cuesta» (el que más se falla: jugado 2 veces o más y fallado el 30 % o más) y «no lo olvides» (un
dominado, con 3 estrellas o un 80 % de acierto, el que hace más tiempo que no se ve). Hoy tocarlos abre su lección.

### Lo decidido

- ✅ **Repetir un punto superado pide ejercicios del ELO de ahora**: superar el ataque doble a 800 y repetirlo a 1600 da ejercicios de 1600.
- ✅ **El propio juego ofrece los repasos** en su recorrido: de los **temas flojos** y también de los **dominados** (para consolidarlos al
  nivel de ahora). No depende de que el usuario los busque.
- ✅ **El juego es independiente del perfil** de ChessColate: no toca su ELO ni crea un Plan.
- ✅ **Lleva su propio ELO por tema, calculado como en las rutinas normales**: la misma fórmula de ELO que usa
  `ProfileService.calculateEloPuzzlePlan` (que llama a `EloCalculatorService.calculateElo` de `common-utils`: resultado esperado según la
  diferencia de ELO / 400, por un factor K). Se guarda en `RunnerCampaign`, que pasa a la **versión 3 con migración**.

### El ELO por tema

💡 Cómo funcionaría, en sencillo:

- **Dos números:** el **ELO del monstruo** (el general, el de la barra de arriba; se mueve con cada ejercicio, como hoy) y **un ELO por
  tema** (solo se mueve con los ejercicios de ese tema).
- **El ELO de un tema empieza** en el ELO general del momento en que se ve por primera vez (en las rutinas empieza en 1500, pero aquí
  empezar en el general respeta el «empieza por debajo, gana confianza» de hoy).
- **Los ejercicios de un tema se piden a su ELO**, con la subida del punto (−100, 0, +100).
- **El «ELO de ahora» de un tema** (para que el ✅ del 800 → 1600 se cumpla sin perder lo que da el ELO por tema): 💡 si el tema **no es
  flojo** y su ELO **se quedó por debajo del general** (porque se jugó hace mucho, cuando se sabía menos), **se pone al día**: sube hasta el
  general antes de jugar. Si el tema **es flojo** (`isWeak`), se pide **a su propio ELO**, para que repasarlo no frustre. Si está **por
  encima** del general, a su ELO.
- ❓ El factor K: las rutinas usan K = 32 siempre; el juego hoy usa 32 los 30 primeros ejercicios y 24 después. 💡 Usar el de las
  rutinas en el ELO por tema y dejar el general como está.
- El catálogo tiene ejercicios de 400 a 2800 en casi todos los temas, pero algunos empiezan más arriba (por ejemplo `intermezzo` desde 640,
  `dovetailMate` desde 660) o acaban antes (`smotheredMate` hasta 2300, `mateIn1` hasta 2480). 💡 El ELO pedido se ajusta al rango del tema
  (el proveedor ya busca ELOs vecinos).

### La medalla del punto

- 💡 La **medalla** de un punto es su estado `done1/2/3` del mapa: la **mejor** vez que se jugó (sin fallos, 3; con uno, 2; con más, 1).
- 💡 **Repasar un punto puede mejorar su medalla** y da **galletas**: +3 por puerta abierta y +10 si la medalla sube (así en el código, `ChessRunnerPage.flagCookies`; supuesto por confirmar).
- 💡 **Fallar un repaso no quita nada**: ni medalla, ni galletas, ni avance en el mapa, ni corazones de la partida. El ELO sí se mueve,
  como en cualquier ejercicio (❓ confirmar). Así en el código (`ChessRunnerPage.underPressure`): en un repaso y en el campamento, ni los choques quitan corazones ni los fallos cuentan para el límite de 3.

### Ejemplo con números

Una usuaria con ELO **1100** en ChessColate empieza el juego: el monstruo arranca en **800** (1100 − 300). Llega al punto **`1:3`**, el
ataque doble (`fork`), por primera vez. El ELO del tema empieza en **800**. Cálculo con la fórmula de las rutinas (K = 32):

| Puerta | ELO del ejercicio | Resultado | Cambio | ELO del tema |
|---|---|---|---|---|
| 1 | 800 − 100 = **700** | resuelto | +12 | 812 |
| 2 | 812 + 0 = **812** | resuelto | +16 | 828 |
| 3 | 828 + 100 = **928** | fallado | −12 | 816 |
| 3 (llave de repuesto) | 816 + 100 − 100 = **816** | resuelto | +16 | 832 |

Un fallo → **medalla `done2`** (dos estrellas). Fallos 1 de 4: el 25 %, así que **no** es un tema flojo.

**Meses después**, el ELO general del monstruo es **1600** (ha subido jugando otros temas). Desde el mapa vuelve a tocar el `1:3`. El
ELO del ataque doble sigue en 832, pero no es flojo y se quedó atrás, así que **se pone al día a 1600** (✅ «ejercicios de 1600»):

| Puerta | ELO del ejercicio | Resultado | Cambio | ELO del tema |
|---|---|---|---|---|
| 1 | **1500** | resuelto | +12 | 1612 |
| 2 | **1612** | resuelto | +16 | 1628 |
| 3 | **1728** | resuelto | +20 | 1648 |

Sin fallos → la medalla **sube de `done2` a `done3`** y gana galletas (💡 3 × 3 + 10 = 19). Si hubiera fallado la tercera, el tema bajaría
a 1616, la llave de repuesto sería de 1616, y la medalla **seguiría en `done2`**: no pierde nada.

**En cambio, la clavada** (`pin`) le cuesta: la ha jugado 10 veces y ha fallado 4 (40 %, es floja), y su ELO es **1380**. Si la repasa, se
pide a **su** ELO: 1280, 1380 y 1480, no a 1600.

**En el campamento de la zona 2** (`2:7`), con el general en 1000, el repaso mixto podría ser:

| # | Tema | Por qué sale | ELO del tema | ELO pedido (−100) |
|---|---|---|---|---|
| 1 | clavada | te cuesta (40 % de fallos) | 820 | 720 |
| 2 | clavada | te cuesta | 832 (resolvió el anterior: +12) | 732 |
| 3 | pieza colgada | dominada, hace 40 ejercicios que no se ve | 950 → al día 1000 | 900 |
| 4 | mate en 1 | dominado | 1040 | 940 |
| 5 | un tema de la zona 2 que falló en el jefe | lo que el jefe le pidió | 960 | 860 |

### Cuándo y cómo se ofrece cada repaso

| Dónde | Cuándo | Qué es | ¿Obligatorio? | Premio |
|---|---|---|---|---|
| **En el recorrido** | 💡 al empezar el punto siguiente, solo si hay algo que repasar | 💡 **una puerta de repaso** al inicio del nivel, con su emblema (un tema flojo o un dominado olvidado, alternando), al ELO de ahora del tema. Sustituye a los 2 ejercicios de repaso de hoy entre capítulos | sí, pero es solo una puerta | galletas; mejora la estadística del tema |
| **En el jefe** | siempre | 💡 de los 5 ejercicios, **uno es de un tema de una zona anterior** («lo que el jefe te recuerda», el reencuentro de HISTORIA) | es parte del examen | — |
| **En el campamento** | al llegar (justo antes del jefe) y al volver tras fallar el examen | 💡 **5 ejercicios mezclados** de los temas ya vistos: los flojos, los dominados que más tiempo llevan sin verse y, si viene de fallar, los del jefe | **no**: «Descansar» o «Seguir» | galletas; nunca quita nada |
| **En el mapa** | cuando el usuario toca un punto ya superado | ✅ el mismo nivel, con ejercicios **del ELO de ahora** | no | 💡 sube la medalla y galletas |
| **En la pantalla inicial** | al entrar (ya existe) | hasta **dos chips**: «te cuesta» y «no lo olvides» (`startReviews`). 💡 Tocarlo abre la lección (como hoy) y, al final, **«Repasar»**: un mini-nivel de 3 puertas de ese tema al ELO de ahora. El botón grande sigue siendo **uno solo: «Jugar»** | no | 💡 galletas |
| **En la zona 7** | los portales | 💡 la zona 7 es el gran repaso (el borrador de HISTORIA): un portal por animal, con sus temas mezclados | sí | — |
| **Al acabar una ronda** | tras vencer al Rey | otra ronda con los mismos temas, más difíciles (ya existe); con el ELO por tema, sale sola «del ELO de ahora» | — | — |

💡 Regla para no agobiar: **como mucho una puerta de repaso por punto**, y ninguna en el primer punto de una sesión (lo primero del día
es lo que toca, sin rodeos).

## Cuántos temas hacen falta

Hoy `CHAPTERS` tiene **20 temas** y el mapa tiene **43 puntos con tema** (34 en las zonas 1 a 6 entre `pattern` y `boss`, y 9 en la zona 7).
✅ **El catálogo alcanza** (los 36 temas candidatos tienen ejercicios en casi todo el rango de ELO) y ✅ **los temas más comunes van al
principio**.

| Opción | Cuántos temas | A favor | En contra |
|---|---|---|---|
| **A. Un tema por punto, jefe incluido** | 34 + `mateIn4` y `mateIn5` = **36** (los 20 de hoy + 16, el borrador de HISTORIA) | encaja punto por punto con el mapa | el jefe enseña un tema nuevo en vez de examinar; 16 lecciones nuevas |
| **B. Un tema por `pattern`, el jefe examina** (💡 la que recomiendo) | 28 + 2 = **30** (los 20 de hoy + 10) | el jefe es un examen de la zona (lo que HISTORIA ya proponía); 10 lecciones nuevas, no 16 | hay que elegir qué 6 del borrador quedan fuera (o van a la ronda 2) |
| **C. Los mismos 20, a más ELO** | **20** | no hace falta ninguna lección nueva | un tema repetido en otra zona se siente repetido; el mapa no enseña nada nuevo a partir de la mitad |
| **D. Mezcla: B en la ronda 1, temas nuevos en la ronda 2** | 30 y luego más | la ronda 2 tiene novedad además de dificultad | dos repartos que mantener |

- 💡 Con B, el reparto sería el borrador de HISTORIA quitando el último tema de cada zona o pasándolo a la ronda 2. El orden dentro de cada
  zona, ✅ **los más comunes primero**: 💡 se mide por cuántos ejercicios tiene cada tema en el catálogo a ELO bajo, y en la zona 1 van los
  más visuales y frecuentes (pieza colgada, mate en 1, ataque doble, clavada).
- 💡 La zona 7 no enseña casi nada nuevo: sus dos `pattern` son `mateIn4` y `mateIn5` y el resto es repaso (borrador de HISTORIA).
- ❓ Qué opción.

## La primera sesión

✅ **Una historia muy corta y diciente** (como hoy la del frasco), con **cortos que no son largos** (se saltan con un toque, caben en
pocos segundos), y **sin la tarjeta del mapa** («El camino hasta el frasco»): con las zonas que se ven al inicio basta.

💡 En niveles, la primera sesión sería: prólogo corto → lección del primer tema (pieza colgada) → el punto `1:1` con sus tres puertas, con
el **primer tramo casi llano** (sin vacíos ni piezas que tiran) para que lo único nuevo sea correr y resolver. La primera estrella sale
en el segundo tramo y el poder de Choco se ve solo, sin explicarlo. Al terminar, la pantalla inicial ya muestra el mapa y «Jugar».

## Qué hace falta en el código (visión general)

Todo dentro de `features/chess-runner/` y `tools/stream-assets/`, en piezas pequeñas y por orden:

1. **Datos de los puntos:** una tabla `zona:orden → tipo, tema(s), número de ejercicios` (un archivo de datos o una constante, junto a
   `CHAPTERS`, que pasa a ser la lista de temas con su orden).
2. **Campaña versión 3** (`RunnerCampaign`, `runner-campaign.util.ts`): avance por **punto** en vez de por capítulo, **medalla por
   `zona:orden`**, puertas abiertas del punto en curso, **ELO por tema**, y una **migración** desde la versión 2 que no pierda nada (el
   capítulo de hoy se lleva a su punto; las estrellas, a medallas; `mastery` se queda tal cual; el ELO de cada tema visto empieza en el
   general). Probada con datos guardados reales.
3. **El ELO por tema:** la fórmula de siempre (como en `ProfileService.calculateEloPuzzlePlan` / `common-utils`), en la lógica pura de la
   campaña, con la regla de «ponerse al día».
4. **El generador de niveles:** una función pura (semilla → lista de tramos) con su catálogo de tramos y sus pesos por zona. Sin Angular,
   probado con miles de semillas (ver la tabla de pruebas).
5. **El motor de la carrera** (`runner-engine.util.ts`): suelo a varias alturas, vacíos, cajas y torres, piezas que tiran, la puerta, y el
   efecto del poder de estrella del líder. **Sin tocar la física del salto ni el control.**
6. **El flujo de la página** (`ChessRunnerPage`, `RunnerGame`): entrar a un punto, encadenar puertas, la bandera, el campamento (opcional), el
   rescate (escena), el examen del jefe y la vuelta al campamento, y repetir un punto desde el mapa.
7. **El mapa** (`runner-world-map`, `runner-world.util.ts`): estados reales por punto (hoy reparte el avance en proporción) y tocar un punto
   superado para repetirlo.
8. **Los repasos:** la puerta de repaso, el campamento mixto y el mini-nivel desde los chips de la pantalla inicial (`runner-start.util.ts`).
9. **Arte** (`tools/stream-assets/`, deterministas con `--check`): tramos por bioma, la puerta por zona, los proyectiles, la jaula del
   rescate, el campamento y las piezas violeta. Más las **lecciones** y textos de los temas nuevos (es/en).
10. **`docs/ARQUITECTURA.md`** y `CHESS_RUNNER_FLOW.md` al día con cada paso.

💡 Orden sugerido: 1 → 2 → 3 (sin cambiar lo que se ve) → 4 y 5 con un solo bioma → 6 y 7 → 8 → el resto de biomas y el arte.

## Riesgos

| Riesgo | Por qué importa | 💡 Cómo se evita |
|---|---|---|
| **Un nivel demasiado largo** | 3 tramos (~1 min) + 3 ejercicios (~1–2 min) ≈ **3 minutos**; el jefe, ~5. Si se alarga, cuesta empezar | tramos de 15–20 s (no los 25–30 de hoy), 3 ejercicios y no 5, la prueba de duración en el generador |
| **Fricción hasta el ejercicio** | el juego existe para llegar al ejercicio con ganas, no para retrasarlo | la primera puerta llega en **menos de 20 s** desde «Jugar»; «Saltar carrera» siempre; nada de tarjetas que haya que cerrar |
| **Caer y frustrarse** | un vacío mal puesto hace odiar el nivel | cada tramo probado solo; caer = un choque; reaparece al borde |
| **Reglas nuevas** | piezas que tiran, vacíos, poderes… pueden sentirse como cosas que aprender | todo se entiende al verlo; nada que explicar con texto; se estrena de uno en uno, zona a zona |
| **El ELO por tema con pocos datos** | un tema jugado 3 veces tiene un ELO poco fiable | empieza en el general; la regla de «ponerse al día»; los chips solo con 2+ jugados |
| **Romper lo guardado** | la versión 3 cambia el formato | migración probada con datos reales; nunca borrar `chessColate_runner_campaign` |
| **Que se sienta repetido** | 143 ejercicios y muchos tramos por ronda | catálogo de tramos por bioma, la regla de no repetir, la semilla con el ejercicio |
| **El mapa y la campaña no coinciden** | hoy el mapa reparte el avance en proporción | conectar por `zona:orden` es lo primero |
| **Rendimiento en móvil** | más cosas en pantalla | tramos con pocos objetos a la vez; las pruebas de rendimiento de hoy |

## Preguntas abiertas para Jheison

> **Estado (noche del 2026-10-30):** el juego ya aplica como **supuestos**, sin que estén confirmados, los puntos 1 a 7 y 10 de esta lista: 3 y 5 ejercicios; examen de 4 de 5; campamento sugerido; límite de 3 fallos (salvo en el campamento); «ELO de ahora»; fallar un repaso mueve el ELO; estrella de 6 s para quien corre; Luna y NG se liberan en `2:4` y `3:4` y se despiden en `5:6` y `6:6`. El rescate es gratis (punto 9). **No está hecho:** la puerta de repaso dentro del recorrido (punto 8), el mini-nivel «Repasar» de la pantalla inicial, las galletas de repaso (+3 y +10: hoy cada bandera da 10) ni la invitación al plan real (punto 11). El poder de estrella propio de cada personaje tampoco.

1. ❓ ¿**3 ejercicios por punto y 5 en los jefes**? (💡 sí)
2. ❓ ¿El jefe es un **examen** (mezcla de la zona, se pasa con 4 de 5) o un tema más? Y por tanto, ¿**30 o 36 temas** (opciones B o A)?
3. ❓ Tras fallar al jefe, ¿el campamento se **sugiere** (💡) o hay que pasar por él?
4. ❓ ¿Se mantiene el **límite de 3 ejercicios fallidos** por partida en los niveles, o bastan los corazones?
5. ❓ ¿Vale la regla del **«ELO de ahora»** (un tema que no es flojo se pone al día con el ELO general; uno flojo se pide a su ELO)?
6. ❓ ¿Fallar un repaso **mueve el ELO** del tema (como en las rutinas) aunque no quite medalla ni galletas?
7. ❓ La **estrella**: ¿una por punto, 6 s, la gana el líder?
8. ❓ ¿La **puerta de repaso** dentro del recorrido (una como mucho por punto) sustituye a los 2 ejercicios de repaso de hoy?
9. ❓ ¿El rescate cuesta **galletas**, o es gratis al llegar?
10. ❓ ¿En qué punto se van **Luna y NG**, y qué pasa con su poder?
11. ❓ ¿Al vencer a un jefe se **invita** a probar el plan real de su animal en ChessColate?
12. ✅ **Repaso con la manada (Jheison, 2026-10-29):** cada personaje recorre el mapa y el nuevo que se libera lo **recorre otra vez entero** (sin acortar; no importa la cantidad de ejercicios). Cada uno tiene su punto en el mapa,
    con su **carita minimalista**, y **la puerta del castillo tiene 8 casillas** (como los ocho peones): solo se abre cuando los 8 (Luna y NG se quedan en el camino) están parados en ellas. Detalle y preguntas abiertas en
    [HISTORIA.md](./HISTORIA.md#la-manada-recorre-el-mapa-idea-de-jheison-2026-10-29). Para los niveles significa: ✅ el progreso (`done1/2/3`, medallas, puertas abiertas) pasa a ser **por personaje y por `zona:orden`**, y 💡 lo que lleva
    el mapa es el punto de cada personaje, no un único avance de campaña.
