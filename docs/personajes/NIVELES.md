# Niveles del Chess Runner

> Cómo es un nivel, qué es cada punto del mapa, cómo se arman los niveles, qué cambia cuando otro personaje de la manada juega el mismo
> nivel y cómo funcionan los repasos. **Describe lo que hace hoy el juego** (lo que aún es idea va marcado). La historia está en
> [HISTORIA.md](./HISTORIA.md) y el guion en [GUION.md](./GUION.md); el detalle técnico, en [`../ARQUITECTURA.md`](../ARQUITECTURA.md) §5.2c.
>
> **Leyenda:** ✅ decidido por Jheison · 💡 propuesta, por confirmar · ❓ abierto.
>
> En este documento se dice **«tema táctico»** (en el código, `theme` o `pattern`: es lo mismo), **«monstruo»** o **«personaje»** para
> cada uno de la manada, y **«puerta»** para cada ejercicio dentro de un nivel.

> **Estado (2026-12-06):** el Bosque (zona 1) está escrito a mano; de la zona 2 a la 7 **cada nivel estrena un obstáculo o algo nuevo de las
> piezas, y los niveles se generan distintos en cada intento** con todo lo ya desbloqueado (ver [Lo que estrena cada nivel](#lo-que-estrena-cada-nivel-zonas-2-a-7)).
> Los jefes son una batalla en la que el jefe tira en el compás de las piezas (ver [Los jefes](#los-jefes-tiran-en-el-compás)).
>
> **Temporal, para probar:** `UNLOCK_ALL_LEVELS` (`config/runner.config.ts`) está en `true`: todos los niveles del mapa abiertos. Hay que
> volver a ponerlo en `false` antes de publicar.

## La vara de medir

✅ **El juego es una capa divertida sobre el entrenamiento táctico**: reduce su **fricción** y ayuda a crear el **hábito** de
entrenar, para que los usuarios **vuelvan**. Todo se mide así:

- Si obliga a **aprender una regla nueva** con texto, sobra: todo se entiende al verlo, y el único control es **saltar** (un toque; dos, el doble salto).
- Si **alarga la espera hasta el ejercicio**, sobra.
- Si hace sentir **castigo** por fallar un ejercicio de ajedrez, sobra.
- ✅ **Siempre salen todas las piezas del ejercicio**, también en los jefes, y **el ejercicio no se toca** (ni pistas ni lupas).
- ✅ Para chicos de unos **10 años**: sin fricción en la táctica, pero sin ser infantil; tono de aventura y de videojuego (jefe, nivel, reto).

## Resumen en una página

| Pregunta | Respuesta corta |
|---|---|
| ¿Con quién se juega? | ✅ Se empieza siempre con **Choco**; Luna y NG esperan cada una en su jaula del camino. Los **otros siete del castillo se liberan con galletas** en la tienda |
| ¿Qué es un punto del mapa? | Un nivel. Seis tipos: `pattern`, `boss`, `rescue`, `camp`, `door`, `king` (ver [Los puntos del mapa](#los-puntos-del-mapa)) |
| ¿Qué es un nivel de tema táctico? | Un «mundo» al estilo Mario donde **cada ejercicio es la llave de una puerta**: 3 ejercicios del mismo tema con el ELO subiendo |
| ¿Qué se ve antes de la puerta? | ✅ **Todas las piezas del ejercicio** (la antesala) |
| ¿Cómo se arman los niveles? | El Bosque, a mano. De la zona 2 a la 7, **generados en cada intento** con lo ya desbloqueado; cada nivel estrena algo |
| ¿Cada personaje juega el mapa entero? | ✅ Sí: **cada uno recorre los 55 puntos** con sus propias medallas. Es el repaso (ver [El mismo nivel con otro monstruo](#el-mismo-nivel-con-otro-monstruo)) |
| ¿Qué pasa al repetir un punto con el mismo personaje? | Es un **repaso**: ejercicios del ELO de ahora, sin quitar corazones y con pocas galletas |
| ¿ELO? | ✅ **Propio del juego y por tema**, calculado como en las rutinas; no toca el perfil ni crea un Plan |

## Los puntos del mapa

El mapa (`assets/images/map/map.json`) tiene **siete zonas** y **55 puntos**. Cada punto tiene un tipo (`kind`) y un orden dentro de
su zona (`order`); se identifica como `zona:orden` (por ejemplo `2:3`), y de ahí cuelgan su tema, su medalla y su semilla.

### Los seis tipos

| Tipo | Qué es para quien juega | Ejercicios (puertas) |
|---|---|---|
| `pattern` | Un **nivel de un tema táctico** | 3, del mismo tema: ELO del tema −100 · 0 · +100 (más el desvío del mapa, ver [Los temas tácticos a lo largo del mapa](#los-temas-tácticos-a-lo-largo-del-mapa)). Estrella en la segunda puerta |
| `boss` | La **batalla con el jefe de la zona** (el animal): cada puerta es una ronda; cada ejercicio resuelto es un golpe | 5, **todos los temas de la zona** en el orden en que se aprendieron (en la Sabana y el Pantano, que tienen 4, el último de la zona anterior en el medio) (−200 · −120 · −40 · +40 · +140); se gana con 4 |
| `rescue` | La **jaula** de Luna (`2:4`) o de NG (`3:4`), la que no se eligió al empezar. «Abrir la jaula» es jugar un nivel de 3 puertas que repasa los temas de la zona; al pasarlo, sale libre. Los demás puntos de rescate están vacíos y se pasan de largo | 3 |
| `camp` | El **campamento**, justo antes del jefe: un repaso mixto y tranquilo de los temas ya vistos (los que cuestan, los de la zona que pedirá el jefe y los más olvidados) | 5, a −100; no se «pasa» ni se «falla» |
| `door` | Zona 7: un **portal por cada animal** (zonas 1 a 6), con **los tres últimos temas** de esa zona: el gran repaso | 3 |
| `king` | El **Antirex**, el final. Solo se abre con **los ocho del castillo** en sus casillas | 5; se gana con 4 |

### Cómo se reparten

| Zona | Jefe | Puntos (orden: tipo) |
|---|---|---|
| 1 Bosque | Ardilla | 1–3 `pattern` · 4 `rescue` (vacío) · 5–6 `pattern` · 7 `camp` · 8 `boss` |
| 2 Pradera | Conejo | igual; en el 4, la jaula de **Luna** |
| 3 Selva | Mono | igual; en el 4, la jaula de **NG** |
| 4 Cañón | Caballo | igual que la zona 1 |
| 5 Sabana | Elefante | 1–2 `pattern` · 3 `rescue` (vacío) · 4–5 `pattern` · 6 `camp` · 7 `boss` |
| 6 Pantano | Tortuga | igual que la zona 5 |
| 7 Castillo-taller | Antirex | 1–2 `door` · 3 `pattern` · 4–5 `door` · 6 `pattern` · 7–8 `door` · 9 `king` |

## La manada en el mapa

- ✅ **Se empieza siempre con Choco** (2026-12-09; antes se elegía entre Luna y NG): en el prólogo salta a tiempo de la última lata. A Luna
  y a NG se las llevan: esperan en `2:4` (Luna) y `3:4` (NG) y se liberan jugando ese nivel.
- ✅ **Los otros siete del castillo** (Romeo, Maryluna, Tony, Tormenta, Kiana, Zack y Nannukk) **se liberan con galletas** en la tienda,
  cada uno con su precio (de 3000 a 20 000; Choco sigue a la venta, 12 500, solo para quien empezó antes con Luna o NG). Es el enganche: liberar a alguien pide jugar varios niveles.
- ✅ **Cada personaje recorre el mapa entero, desde `1:1`**, con su ruta y sus medallas; el mapa enseña su carita en su punto.
- ✅ **Luna y NG se despiden** al llegar a `5:6` y `6:6` (una tarjeta). Si quien empezó con una de ellas (antes del cambio) se queda sin nadie, «Jugar» lleva a la tienda.
- ✅ **El castillo** se abre cuando los ocho están parados en sus casillas de la puerta (como la fila de peones); entonces se juega el Rey.
- Las físicas son **las mismas para todos** (misma caja de choque y mismo salto). ❓ El **poder de estrella** propio de cada uno
  ([PODERES.md](./PODERES.md)) aún no está en la carrera: solo en el laboratorio.

## Un nivel por dentro

### Cómo se juega una puerta

1. **El tramo**: el camino del nivel, con lo que tenga ese mundo (vacíos, setas, plataformas, vallas, pájaros…). Ver [Cómo se arman](#lo-que-estrena-cada-nivel-zonas-2-a-7).
2. **La antesala**: ✅ **todas las piezas del ejercicio**, una vez cada una y con su color; se saltan. Es mirar la posición «de lado».
   Desde la zona 2 algunas tienen **poderes**, con su aviso (el peón avanza, la torre crece, el caballo salta alto…).
3. **La puerta**: se abre el tablero con el ejercicio y su reloj. Resolver la abre y sigue la carrera sola.
4. Tras la última puerta, **la bandera**: medalla del punto (3 estrellas sin fallos, 2 con uno, 1 con más) y galletas.

«Saltar carrera» sigue disponible siempre: quien solo quiere el ejercicio va directo a la puerta.

### Corazones, caídas y galletas

- **Chocar** con una pieza o con algo del mundo **quita un corazón** (hay 3) y tira una cuarta parte de las galletas que están en juego.
- **Caer a un vacío** (o que te tumbe lo que tira el jefe) **es morir**: se repite la carrera de esa puerta, con otro ejercicio para que no se sienta igual, y se pierde lo que estaba en
  juego y un 5 % de la bolsa (al menos 5). En el campamento no cuesta.
- Las galletas que se cogen en una carrera quedan **«en juego»** y pasan a la bolsa **al resolver el ejercicio** de esa puerta; fallarlo
  las pierde. La bandera da un premio por medalla (tema: 10/20/30; jefe y Rey: 40/70/100; campamento: 10).
- **Fallar un ejercicio** no cierra el nivel: se ve la solución y la puerta llega otra vez con otro ejercicio del mismo tema, más fácil; el
  tramo de ese reintento es corto y tranquilo. La partida acaba con 3 corazones perdidos o 3 ejercicios fallados.

### La estrella (la botella de leche)

Se dibuja como una **botella de leche** (en el código sigue llamándose `star`). Una por nivel de tema (en la segunda puerta): **6 s** de
imparable, y **acelera la carrera** (el suelo y la música). **En las batallas con un jefe o con el Rey no sale**: se ganan esquivando. ❓ El poder de estrella de cada monstruo, cuando entre en la carrera.

### Cada zona, un plan de ChessColate

✅ Las seis primeras zonas las gobierna el animal de un plan por defecto de ChessColate (Bullet → Clásica): ardilla, conejo, mono,
caballo, elefante y tortuga; la séptima, Antirex (el caballero de hojalata). El juego **no crea un Plan** ni toca el ELO del perfil.

## Zona 1: el Bosque, escrita a mano

> **Estado (2026-11-21):** hecho en código (`levels/runner-levels-zone1.ts`) y medido con el banco de pruebas
> (`tools/runner-playtest/`) y jugándolo en vivo con los diez personajes. Lo que sigue es lo que hay, no una propuesta.

Las zonas 2 a 7 se generan (ver más abajo), pero el Bosque es la primera impresión y se escribió a mano, **como los mundos de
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
| `1:8` | La Ardilla (jefe) | la batalla del Bosque | 5 rondas: la ardilla, plantada en la carrera, tira bellotas en el compás de las piezas del ejercicio (ver [Los jefes](#los-jefes-tiran-en-el-compás)) | | |

(`1:4` es un punto de rescate vacío: solo Luna y NG esperan en jaulas, en `2:4` y `3:4`; se pasa de largo.)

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

(Medido el 2026-11-22, con los huecos más anchos y en ritmo. La fila del jefe es de cuando era un nivel de tramos; la batalla de hoy se mide en [Los jefes](#los-jefes-tiran-en-el-compás).)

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
  menos, **el personaje se hunde en el hueco** al caer (se ve que se cayó, y es morir) y en los niveles avanzados vienen **en ritmo**:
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


## Lo que estrena cada nivel (zonas 2 a 7)

> **Estado (2026-12-06):** hecho en código y medido con el motor real. Sustituye al «descubrimiento por nivel» escrito a mano, al repertorio
> fijo y a la lupa (quitada: ✅ decidido por Jheison, **los ejercicios no se tocan**). Responde a lo que notó al jugar: «se siente
> repetitivo; se muestra una cosa en un nivel pero no es acumulativo; la dificultad no es incremental; el mundo se siente plano».

**La idea (✅ decidida por Jheison).** Cada nivel de las zonas 2 a 7 **estrena una cosa**: un obstáculo del mundo o algo nuevo que hacen las
piezas del ejercicio (que salen **siempre todas**: solo cambia cómo llegan). Desde ese punto del mapa la novedad entra en el repertorio y
**puede volver, al azar, en cualquier nivel posterior**. Los niveles se **generan por procedimiento y salen distintos cada vez**
(`levels/runner-level-world.ts`, semilla `ronda|uid`). El Bosque (zona 1) sigue escrito a mano.

### La tabla (`levels/runner-unlocks.ts`)

> **Reforma (2026-12-06, ✅ Jheison):** «los obstáculos deberían darle **poderes a las piezas** y no tanto a los objetos»; «el lago que no
> deja saltar no me gustó»; «hay movimientos de las piezas que no influyen» (el caballo que saltaba en L al aparecer); «me gusta que el
> caballo, antes de saltar, muestre lo que hará»; «los obstáculos, enfocados a las zonas (una reja en lo de los caballos, agujeros…)»; «no
> quites del todo los cocos». Fuera el charco, el barro y el viento; fuera los saltos de adorno; cada poder **cambia lo que hay que hacer**
> y **avisa en cuanto asoma** (en el móvil una pieza se ve menos de un segundo).

| Nivel | Estrena | El aviso | Qué hay que hacer |
|---|---|---|---|
| `2:1` | Peones que **avanzan dos casillas** | Se echa hacia delante, «»» celeste | Llega antes: **saltar antes** |
| `2:2` | **Madrigueras** | Tierra removida a los lados | Huecos en fila, cada vez más seguidos |
| `2:3` | Reyes que **se apartan** | Se tambalea, «?» | Llega más tarde: **esperar** |
| `2:5` | **Golondrinas** a media altura | — | **No** saltar: pasan por arriba |
| `2:6` | Caballos que **saltan alto** | Se agacha, «!» | **No** saltar: pasar por debajo |
| `3:1` | Alfiles que **caen del cielo** | Marca roja y sombra donde aterriza | Saltarlo **al aterrizar** |
| `3:2` | **Cocos** que caen | Su sombra | Se saltan al rodar |
| `3:3` | **Lianas bajas** | — | Pasar por debajo sin saltar |
| `3:5` | Torres que **crecen** | Tiembla, «↑», le salen ladrillos | **Doble salto** |
| `3:6` | Ramas que **se mecen** | — | Plataformas que suben y bajan sobre el vacío |
| `4:1` | El **caballo herradurero** | Se echa atrás antes de tirar | La herradura que rueda se salta; la **dorada salta en L: no** |
| `4:2` | **Vallas** | — | La baja se salta; la alta, **doble salto** |
| `4:3` | **Rejas que caen** | Cadena y sombra | Cae y se queda: se salta |
| `4:5` | **Rocas** que rebotan | — | Una, luego dos o tres seguidas |
| `4:6` | La **cueva oscura** | — | Solo se ve lo que alumbra el personaje |
| `5:1` | La **dama** | El de la torre o el del alfil | Crece o cae del cielo |
| `5:2` | La **estampida** de ñus | — | Animales que corren hacia el personaje |
| `5:4` | **Termiteros** | — | Más altos que un salto: **doble salto** |
| `5:5` | La **hierba alta** | — | Lo que viene se ve tarde |
| `6:1` | Troncos que **se hunden** | — | Saltar antes de mojarse |
| `6:2` | **Nenúfares** | — | Rebotar de hoja en hoja sobre el agua |
| `6:4` | La **niebla** | — | Lo de delante no se ve, las galletas sí |
| `6:5` | La **torre cañonera** | Se echa atrás antes de tirar | La bala baja se salta; la **alta no** |

Ocho de los 23 son poderes de pieza y, además, en la antesala las piezas usan lo ya conocido **del 35 al 70 %** de las veces (antes, del 20
al 50 %). Lo de siempre (vacíos, setas, huecos seguidos, piezas que tiran, ráfagas, burbujas, tocones, bajadas) sigue en el repertorio; de
lo de antes quedan de fondo, en su zona, las balas de heno, las rocas que se desmoronan, las estalactitas y lo que vuela bajo. Las piezas que
tiran lo suyo ya no son caballos ni torres: esos tienen su propio poder (el herradurero y la cañonera).

### Cada zona lo viste a su manera (`rendering/world-hazards.ts`)

| Cosa | Pradera | Selva | Cañón | Sabana | Pantano | Guarida |
|---|---|---|---|---|---|---|
| Vacío | madriguera | — | — | — | — | — |
| Valla | — | — | valla de rancho | — | — | verja de sombra |
| Termitero | — | — | — | termitero | — | túmulo de sombra |
| Burbuja | — | — | — | — | nenúfar | — |
| Vuela | golondrina | guacamayo | murciélago | buitre | libélula | cuervo de sombra |
| Rama baja | — | liana | arco de roca | rama de acacia | rama con musgo | cadena |
| Rueda | bala de heno | tronco | tronco | tronco | tronco con musgo | barril |
| Estampida | — | — | — | ñus | jabalíes | bestias de sombra |
| Hierba alta | — | — | — | hierba dorada | juncos | zarzas |

### Cómo se arma un nivel

- **El tramo** (hasta la antesala) se arma con trozos del catálogo de cada cosa, 2 (3 desde la tercera puerta), hasta 12 s: lo que manda
  son las piezas. **Lo que estrena el nivel va siempre primero**, y en la primera puerta en su versión más amable. Lo demás se sortea: pesa
  ×4 lo de la propia zona, ×1,2 lo de la anterior y ×0,6 lo de antes; las piezas que tiran (herradurero y cañonera), ×2 en cualquier sitio
  (en la Guarida, cada portal tira ×5 de la zona que repasa).
- **Tres escalones** por cosa (`tier`): suben con el mapa y con la puerta (más ancho, más seguido, mezclado con un vacío…).
- **Las piezas de la antesala** (todas las del ejercicio) reciben poderes: el del nivel siempre en la primera puerta (80 % después), los
  ya conocidos con un 35–70 % según lo avanzado del mapa. Antes del caballo que salta, la pieza anterior deja más hueco; antes del peón que
  avanza y de la torre que crece, también (lo pone el motor), y tras la torre, el de aterrizar del doble salto.
- **Al fallar** una puerta, el reintento llega por un tramo corto y tranquilo.

### Cómo se midió

Jugador que reacciona con error de 0,08 s («normal») y de 0,12 s («torpe»), varias semillas por nivel, «limpio» = sin un solo choque en el
tramo. Todas las puertas se pueden pasar. Los tramos generados quedan **80–100 % limpios** en todas las zonas para el jugador torpe; lo que
aprieta de zona en zona es la antesala (más piezas con movimientos y más velocidad): toda la carrera limpia pasa de ~60–90 % en la Pradera
y la Selva a ~20–30 % en el Pantano y la Guarida para el jugador torpe.

⚠️ Esa medición es de **antes de la reforma del 2026-12-06** (poderes con aviso, vallas, rejas, termiteros, nenúfares; sin charco, barro ni
viento): no se ha vuelto a medir. ❓ Para Jheison: jugarlo en vivo y decir si los avisos se leen a tiempo en el móvil.

## Los jefes: tiran en el compás

> **Estado (2026-12-06):** hecho en código y medido. Responde a «los jefes siempre tiran una cosa» y, después, a «la ardilla antes tiraba
> constantemente y ya casi no: la quiero como antes».

**Con huecos** (✅ 2026-12-06, «en los jefes no me he topado con huecos»): los vacíos del tramo que se saltan con un salto normal se quedan
(de 2 a 3 por ronda; si faltan, se añaden: `battleHole`, `BOSS_MIN_HOLES`, `BOSS_MAX_HOLES`) y se reparten entre las piezas, **cada uno en el
lugar de un turno del jefe**: el jefe tira antes o después, nunca mientras se cruza. La tabla de medida de abajo es de antes de los huecos.

**Más corta, sin ratos muertos** (✅ 2026-12-06, «se queda un periodo de tiempo sin mostrar piezas y eso lo hace más largo, acórtalo»): del
tramo generado ya no quedan las cintas de galletas (eran unos 12 s del jefe tirando sin ninguna pieza al empezar), el jefe se planta en
1,6 s (`BOSS_ENTRY`), tira **cada dos piezas como poco** y la batalla no lleva los respiros de la antesala (cada seis piezas). Visto en vivo en
el `2:8` con 16 piezas: la primera pieza a los 2,9 s, nunca más de 3,4 s sin una pieza y la puerta a los 36 s.

En la batalla salen **todas las piezas del ejercicio** (✅ decidido por Jheison) y el jefe **tira entre ellas, en el compás**
(`bossBattle` en `levels/runner-level.util.ts`): cada dos piezas (cada tres en las rondas de tres tiros). Lo que tira llega justo donde llegaría la siguiente pieza (`volleyPlan` en
`utils/runner-engine.util.ts`), con un respiro de 0,25 s antes (`VOLLEY_BREATH`) y el hueco medio del nivel después, así que nunca coincide
con una pieza. **Cada jefe se juega distinto** (✅ 2026-12-06, «los jefes siempre son lo mismo… ponlos que sean únicos»; «la tortuga debería
tirar caparazones, el elefante chorros de agua por la trompa»): cada uno tiene **su verbo** y dos cosas que se leen al revés, como el Conejo
(`BOSS_ATTACKS` en `config/runner.config.ts`; cada cosa se dibuja distinta en `rendering/hazards.ts` y el anuncio de la batalla dice el truco,
`CHESS_RUNNER.bossFight.tip`):

| Jefe | Su cacharro | Su verbo | Lo que tira | Lo que hay que leer |
|---|---|---|---|---|
| Ardilla (Bosque) | Bellotamóvil: carrito de madera con catapulta | **Salta alto** | Bellotas y troncos | La bellota cae con su sombra y rueda **sin botar** (saltar); el **tronco** cae de pie con una sombra grande y se queda clavado, alto (`trunkDrop`, 44 px: un salto en su punto o el doble) |
| Conejo (Pradera) | Pogo saltarín con muelle (bota sin parar) | **El bote** | Zanahorias que botan y **su resorte** | Las bajas llegan tocando el suelo (saltar); las altas, en lo alto del bote (quieto). Desde la ronda 2, **el resorte** de hojalata (`carrotSpring`): pisarlo lanza muy alto por encima del **montón de zanahorias** (`carrotStack`, 80 px) que llega 0,45 s después; quien salta antes de pisarlo se lo pierde y solo le queda el doble salto |
| Mono (Selva) | Platanoneta: patinete con forma de plátano y cesta | **El amague** | Plátano bumerán, cáscaras y cocos | El **plátano** viene a ras de suelo, se da la vuelta ya delante, se aleja y vuelve más rápido (`boomerang`, `feint`): hay que saltarlo **a la vuelta**. Las cáscaras se quedan en el suelo, **en hilera** desde la ronda 2 (dos pegadas: un salto largo y justo, o el doble). El **coco** rueda más deprisa que el suelo (`coconutRoll`): llega antes de lo que parece |
| Caballo (Cañón) | Carruaje… con motor, chimenea y humo | **La L** | Herraduras | La gris rueda (saltar); la **dorada** sube en L justo antes (quieto); la **roja** llega alta y baja en L al suelo a 66 px (`shoeDrop`, `dropAt`: saltar **tarde**). Flechita arriba o abajo encima |
| Elefante (Sabana) | Bañera con ruedas, espuma y patito | **El agua** | Chorros **que salen de la trompa** y el **géiser** | El **bajo** es largo y corre por el suelo (un salto justo cuando llega); el **torrente** alto pasa a la altura de la cabeza, de 27 a 61 px (quieto, o el doble salto: **un salto normal choca**; antes era un chorro fino que se pasaba igual saltando que quieto); el **géiser** (`pulse`) hierve y brota a 70 px (doble salto) o llega alto y parpadeando y se desploma justo antes (quieto) |
| Tortuga (Pantano) | Patineta con cohetes | **Pisar** | Caparazones de tortuga (verdes) | Los lisos se pueden **pisar** (saltito y galletas), lentos y rápidos; los de **pinchos** no (`shellSpiky`: saltar limpio) |
| Rey (`7:9`) | Alfombra voladora | Todo | Peones de hojalata y lo más difícil de cada jefe | Todo lo anterior, mezclado (también el géiser) |

**Menos repetidos** (✅ 2026-12-10, «los jefes se sienten repetitivos, tiran algo que rebota; el chorro medio del elefante siempre se puede
esquivar saltando o quedándose quieto»): las bellotas ya no botan, el Elefante pide el **doble salto** (torrente y géiser) en vez de «quieto o
salta» como el Conejo, y el Conejo estrena **su resorte**, lo único de un jefe que ayuda. Así cada uno pide algo distinto: la sombra (Zip), el
bote y el resorte (Boing), el amague (Barbanana), la L tardía (Cataclop), el doble salto (Splash) y pisar (Nitro). En otra vuelta (otro
monstruo que ya lo venció), la batalla empieza **una ronda por delante**.

**Montados en un cacharro** (✅ 2026-12-06, «que los jefes se mostraran como corriendo pero con aparatos ingeniosos (con diseño simple)…
creativos y humorísticos»; «el agua que lanza el elefante debe salir de la trompa»): cada jefe huye por delante del perrito en su invento
(`rendering/boss-rides.ts`, dibujado con código, sin archivos) y tira hacia atrás, de espaldas. Las ruedas giran con el suelo, traquetea, deja
polvo o humo, y lo que tira **sale del cacharro** (la catapulta, la cesta, la chimenea, los cohetes; el agua, de la punta de la trompa, con un
hilo que la une al chorro). El Elefante y la Tortuga ya no usan su tira de lanzar (sostenía la bola de masa y la concha de antes): se echan
atrás y lanzan con el cacharro. ❓ Para Jheison: si algún cacharro no se entiende de lejos en el móvil.

**Más difícil ronda a ronda, combinando** (✅ 2026-12-06, «el Mono, lo que va poniendo, es muy simple de sortear, y que se vaya incrementando
de dificultad en cada nivel del jefe, puede ser combinándose»): la ronda 1 enseña las dos cosas del jefe por separado; la 2 y la 3 las
juntan de dos en dos, cada vez más pegadas; la 4 y la 5, de tres en tres, mezcladas. De jefe en jefe, los huecos dentro de una andanada se
acortan (la Ardilla deja 1,25–1,4 s; el Elefante y la Tortuga bajan a 0,55–1 s en sus combinaciones). El tronco de la Ardilla bajó de 66 a
44 px: con el doble salto exacto casi nadie lo pasaba, y es el primer jefe.

**Medida** (2026-12-06, banco temporal con el motor real y el jugador que reacciona de `tools/runner-playtest/player.ts`; posición de
ejemplo 3 de `FENS`, 12 intentos por ronda; «vivo» = sin que lo tumbe lo del jefe, que es morir; «limpio» = sin ningún choque). El jugador
lee perfecto: no mide lo que engaña a la vista (el amague, la herradura que cambia de altura), solo lo justo del tiempo. Todas las rondas se
pueden pasar sin un choque (jugador perfecto).

| Jefe | Vivo, normal (σ 0,08 s), ronda 1 → 5 | Vivo, torpe (σ 0,12 s), ronda 1 → 5 | Antes (normal) |
|---|---|---|---|
| Ardilla (`1:8`) | 100 · 100 · 100 · 100 · 100 | 100 · 100 · 92 · 92 · 92 | el tronco tumbaba casi siempre (0–25 %) |
| Conejo (`2:8`) | 100 · 100 · 100 · 83 · 92 | 100 · 92 · 100 · 50 · 67 | 100 en todas: no tumbaba nunca |
| Mono (`3:8`) | 100 · 83 · 67 · 67 · 67 | 100 · 83 · 58 · 42 · 58 | 75–100, casi sin golpes suyos |
| Caballo (`4:8`) | 100 · 100 · 92 · 75 · 58 | 100 · 100 · 58 · 50 · 58 | 75–100 |
| Elefante (`5:7`) | 100 · 100 · 83 · 100 · 100 | 100 · 100 · 58 · 100 · 100 | 50–100 |
| Tortuga (`6:7`) | 83 · 58 · 92 · 42 · 58 | 67 · 58 · 42 · 58 · 42 | 25–50 limpio |

El Elefante sale más fácil de lo que es: el jugador del banco no lee el chorro alto (a veces lo salta por encima, y por eso sus huecos van algo
más anchos), y en el móvil el chorro bajo, largo, es lo más exigente. La medida anterior, de antes de los cacharros, queda abajo.

**Medida** (2026-12-06, posición de prueba con 32 piezas, 4 intentos por ronda; jugador que reacciona con error de 0,08 s, «normal», y de
0,12 s, «torpe»; limpio = toda la ronda sin un choque). Cada ronda dura 2–2,5 min con 32 piezas; con posiciones normales, bastante menos:

| Jefe | Tiros por ronda | Uno cada | Limpio normal, ronda 1 → 5 | Limpio torpe, ronda 1 → 5 |
|---|---|---|---|---|
| Ardilla (`1:8`) | 25–45 | 3,1–4,4 s | 100 · 100 · 100 · 100 · 100 | 100 · 100 · 75 · 100 · 100 |
| Conejo (`2:8`) | 35–48 | 3,1–3,8 s | 100 · 100 · 100 · 100 · 100 | 100 · 75 · 25 · 100 · 50 |
| Mono (`3:8`) | 36–48 | 3,0–3,8 s | 100 · 100 · 75 · 100 · 50 | 100 · 100 · 100 · 25 · 75 |
| Caballo (`4:8`) | 35–48 | 2,8–3,7 s | 100 · 100 · 100 · 100 · 25 | 100 · 75 · 50 · 75 · 50 |
| Elefante (`5:7`) | 37–54 | 2,6–3,3 s | 100 · 50 · 75 · 0 · 100 | 100 · 25 · 25 · 25 · 0 |
| Tortuga (`6:7`) | 36–51 | 2,5–3,3 s | 75 · 100 · 100 · 50 · 0 | 75 · 50 · 0 · 25 · 0 |

La ardilla tira **todo el rato** (una cosa cada 3–4 s) y casi nunca castiga; de jefe en jefe tiran más seguido (la tortuga, cada 2,5 s) y las
últimas rondas del elefante y la tortuga son lo más duro del juego. Antes de dar respiro al turno del jefe (0,25 s antes y el hueco medio
después), la misma medición daba 0–25 % para el torpe en casi todas las rondas.

❓ Para Jheison: jugar la ardilla y decir si ya «tira como antes»; y si las batallas con tableros muy llenos (más de 25 piezas) se hacen largas.

## La velocidad

✅ 2026-12-10 («en qué porcentaje vamos la velocidad»): el suelo arranca en 120 px/s en `1:1` y sube **~10 % por zona** (`ZONE_LEVEL_STEP` = 2
niveles por zona; antes 1,5, ~7 %): Bosque 100–104 %, Pradera ~110 %, Selva ~120 %, Cañón ~130 %, Sabana ~140 %, Pantano ~148 %, la
guarida ~153–155 %. Dentro de cada carrera sube hasta un ~20 % más con la última pieza. El Bosque no cambia (está medido a mano).

## El mismo nivel con otro monstruo

✅ Cada personaje recorre los 55 puntos, así que **el mismo nivel se juega una vez por cada monstruo** (hasta diez). Qué cambia y qué no:

| | Igual para todos | Cambia con cada monstruo |
|---|---|---|
| **Lo que estrena** | La novedad del nivel (las madrigueras en `2:2`, la torre que crece en `3:5`…) sale siempre, de primera | En otra vuelta sale **un escalón más exigente** (ya la vio con otro) |
| **La dificultad de la carrera** | Va con el punto del mapa y la puerta | **Cada vuelta** (`lapAt`: cuántos de la manada ya lo pasaron, hasta 2): un escalón más, **una cosa más** en el tramo, más piezas con poder (+10 %) y el suelo un poco más rápido (`LAP_LEVEL_STEP`, ~+2 %). En los jefes, una ronda por delante |
| **El tramo** | Del mismo repertorio (lo desbloqueado hasta ese punto) | **Su versión**: la semilla lleva su nombre y **lo que le gusta** (`MEMBER_TASTE`) sale el triple: a Luna, lo del agua; a NG, las acrobacias; a Tony, lo que corre; a Zack, lo que cae… En el Bosque (escrito a mano), otra vuelta añade **una cosa más** al final del tramo (`forestRemix`) |
| **La antesala** | Todas las piezas del ejercicio | **Otro ejercicio, otras piezas**: otra posición, otra fila de piezas |
| **Los ejercicios** | El mismo tema | **Más difíciles**: se piden al ELO de ahora del tema, que habrá subido desde que pasó el anterior |
| **Las galletas y los corazones** | — | Para él es la primera vez: corazones de verdad y el premio entero (repetir con el mismo personaje es un repaso, con pocas galletas) |
| **El personaje** | El salto y la caja de choque son los mismos | Su dibujo (❓ su poder de estrella, cuando entre) |

Es decir: **la segunda (o la décima) vez el nivel es la versión de ese monstruo**: lo suyo sale más, el tramo es más largo y más exigente, y
la primera puerta lo anuncia («Versión de Luna: este nivel cambió», `levelHint.lap`). ✅ 2026-12-10 («que el jugador vaya descubriendo cosas
nuevas siempre, incluso en el mismo nivel pero con diferente monstruo»; sin jefes secundarios).

## Los temas tácticos a lo largo del mapa

✅ 2026-12-10 («al principio los más comunes y luego se van complejizando a medida que se avanza en el mapa; revisarlo a fondo y
ajustarlo»). La tabla está en `levels/runner-level-points.ts` (`ZONE_PLANS`, `KING_THEMES`) y las mezclas en `levels/runner-levels.ts`.

**Las reglas:**

- Los **30 temas con lección** (`lessons/runner-lessons.data.ts`) se estrenan **una sola vez cada uno**, en su punto de tema (`pattern`),
  **solo** (3 ejercicios de ese tema; la lección sale antes de la primera puerta). Después **solo vuelven mezclados**: en la jaula, el
  campamento, el jefe, los portales de la zona 7 y el Rey. Ninguna mezcla trae un tema que aún no se haya estrenado.
- Van de **lo que se ve de un vistazo** (una pieza sin defender, un mate de una jugada) a **lo que hay que preparar** (despejar una línea,
  la jugada tranquila, los mates largos), y **por familias**, para que cada tema se apoye en el anterior: la clavada justo antes del pincho,
  la descubierta antes del jaque doble, la desviación justo antes de la atracción.
- Los **mates suben de uno en uno**, repartidos por todo el mapa: mate en 1 → del pasillo → mate en 2 → de la coz → árabe → mate en 3 →
  Anastasia → Boden → gancho → Cozio → mate en 4 → mate en 5.
- En cada zona el **último tema es el más difícil**, y el jefe lo pide en su última ronda (la más dura).

| Zona | Puntos de tema, en orden | Jaula | Jefe (5 rondas, de la más fácil a la más difícil) |
|---|---|---|---|
| 1 Bosque | `1:1` pieza colgada · `1:2` mate en 1 · `1:3` ataque doble · `1:5` mate del pasillo · `1:6` clavada | (vacía) | los cinco del Bosque |
| 2 Pradera | `2:1` pincho · `2:2` pieza atrapada · `2:3` ataque a la descubierta · `2:5` peón avanzado · `2:6` mate en 2 | `2:4` Luna: pincho, atrapada, descubierta | los cinco de la Pradera |
| 3 Selva | `3:1` jaque doble · `3:2` capturar al defensor · `3:3` mate de la coz · `3:5` atacando f2 o f7 · `3:6` desviación | `3:4` NG: jaque doble, capturar al defensor, coz | los cinco de la Selva |
| 4 Cañón | `4:1` atracción · `4:2` mate árabe · `4:3` sacrificio · `4:5` rayos X · `4:6` mate en 3 | (vacía) | los cinco del Cañón |
| 5 Sabana | `5:1` mate de Anastasia · `5:2` jugada intermedia · `5:4` mate de Boden · `5:5` despeje | (vacía) | Anastasia, intermedia, **mate en 3** (recuerdo), Boden, despeje |
| 6 Pantano | `6:1` mate del gancho · `6:2` interferencia · `6:4` mate de Cozio · `6:5` jugada tranquila | (vacía) | gancho, interferencia, **despeje** (recuerdo), Cozio, jugada tranquila |
| 7 Guarida | `7:3` mate en 4 · `7:6` mate en 5 o más | — | **Rey**: ataque doble, descubierta, desviación, jugada intermedia, mate en 4 |

Los **portales** de la zona 7 repasan los tres últimos temas de su zona: `7:1` ataque doble, pasillo, clavada · `7:2` descubierta, peón
avanzado, mate en 2 · `7:4` coz, f2/f7, desviación · `7:5` sacrificio, rayos X, mate en 3 · `7:7` intermedia, Boden, despeje · `7:8`
interferencia, Cozio, jugada tranquila.

**La dificultad de los ejercicios.** Cada ejercicio se pide al **ELO de ahora** del perrito en ese tema (`themeRating`) más el desvío de la
puerta y, desde 2026-12-10, **el desvío del mapa** (`MAP_ELO_START`…`MAP_ELO_END` en `levels/runner-levels.ts`): sube seguido, ~2 por punto,
de **−150 en `1:1` a −50 en el Rey**. No toca el ELO (que sigue acercándose al nivel real de quien juega): decide **cuánto se acierta**. Con
el ELO ya asentado, la puerta del medio de un punto de tema se acierta ~7 de cada 10 veces en el Bosque y ~6 de cada 10 al final, y el jefe
(4 de 5) se aprueba algo más de la mitad de las veces en el Bosque y ~1 de cada 3 ante el Rey. Así, lo que sube con el mapa es el concepto (el tema) y,
suave, la exigencia; el ELO absoluto sube solo, porque sube el del perrito al resolver.

**Lo que se cambió** (antes, la tabla venía del orden de los 20 capítulos de la campaña antigua más 10 temas añadidos al final de cada zona):

| Zona | Antes | Ahora |
|---|---|---|
| 1 | colgada, mate en 1, ataque doble, clavada, peón avanzado | colgada, mate en 1, ataque doble, **pasillo**, clavada |
| 2 | pincho, pasillo, descubierta, capturar al defensor, f2/f7 | pincho, **atrapada**, descubierta, **peón avanzado**, **mate en 2** |
| 3 | desviación, atracción, jaque doble, atrapada, sacrificio | **jaque doble**, **capturar al defensor**, **coz**, **f2/f7**, desviación |
| 4 | rayos X, árabe, Anastasia, despeje, interferencia | **atracción**, árabe, **sacrificio**, rayos X, **mate en 3** |
| 5 | intermedia, Boden, gancho, Cozio | **Anastasia**, intermedia, Boden, **despeje** |
| 6 | coz, mate en 2, mate en 3, jugada tranquila | **gancho**, **interferencia**, **Cozio**, jugada tranquila |
| 7 | mate en 4, mate en 5 | igual |

- **El mate en 2 y el mate en 3 llegaban al final** (`6:2`, `6:4`), después de cinco mates con nombre que son mates en 1 a 3; y el mate de
  la coz, uno de los más conocidos, en `6:1`. Ahora la escalera de mates sube de uno en uno.
- **Temas fáciles tarde y difíciles pronto:** la desviación y la atracción abrían la Selva, antes que el jaque doble y la pieza atrapada.
- **Tres temas no volvían nunca** (atacando f2/f7, sacrificio e interferencia): el jefe tomaba los cuatro primeros de su zona y los portales
  el 1.º, 3.º y 4.º. Ahora el jefe los toma todos y los portales, los tres últimos.
- **El jefe recordaba siempre el primer tema de la zona anterior** (la pieza colgada en el jefe de la Pradera, el pincho en el de la Selva):
  ahora solo recuerdan los dos jefes con una ronda libre, y con el último (el más difícil) de la zona anterior.
- **Los portales repasaban lo más fácil** (la pieza colgada en la zona 7).
- **El Rey** terminaba en mate en 4 tras rayos X y mate en 3; ahora es un tema por tramo del mapa y el mate en 4 al final.
- **El campamento** repasaba solo lo que costaba y lo más antiguo: desde la Pradera era un repaso del Bosque y no preparaba al jefe.
- **Todo el mapa iba al mismo ELO relativo** (se acertaba la mitad y el jefe se aprobaba ~1 de cada 4 veces desde el Bosque).

**El banco de ejercicios** (`libs/puzzles-provider/src/lib/puzzles-manifest.json`): los 30 temas tienen ejercicios de 400 a 2800 salvo
huecos en lo más bajo: Cozio desde 660, jugada intermedia desde 640, mate en 5 desde 620 (y salteado hasta 880), interferencia desde 580 y
capturar al defensor desde 560; pedidos por debajo, el catálogo da los del primer tramo que hay (un poco más difíciles). Por eso esos temas
van en la segunda mitad del mapa, cuando el ELO ya subió. ❓ Temas del catálogo sin lección que podrían entrar (cada uno pide su lección y
su traducción): rey expuesto, ataque en el flanco de rey, jugada defensiva, zugzwang, mate de los dos alfiles. La **sobrecarga**
(`overloading`) no está en el banco.

## Repasos y ELO

- ✅ **El ELO es del juego y por tema**, con la fórmula y el K de las rutinas (`campaign/runner-theme-elo.util.ts`): cada ejercicio mueve el
  general (el de la barra de arriba) y el de su tema. El ELO del juego arranca 300 por debajo del del usuario.
- ✅ **Repetir un punto pide ejercicios del ELO de ahora** (superar el ataque doble a 800 y repetirlo a 1600 da ejercicios de 1600). Un tema
  que **te cuesta** (jugado 2+ veces y fallado el 30 % o más) se pide a su propio ELO, para que repasarlo no frustre.
- **Repetir con el mismo personaje** un punto ya pasado es un **repaso**: no mueve su ruta, los choques no quitan corazones y los fallos no
  cuentan; guarda como mucho 8 galletas de las carreras y, en la bandera, solo lo que suba la medalla. El ELO sí se mueve.
- **El campamento** (antes de cada jefe): 5 ejercicios mezclados de los temas ya vistos, a −100: primero los que cuestan (como mucho
  dos) y luego, alternados, los de la zona (los que pedirá el jefe) y los de antes que hace más tiempo que no se ven
  (`withCampThemes`); se sugiere tras 2 fallos en el jefe.
- **La zona 7** es el gran repaso: un portal por cada animal, con los tres últimos temas de su zona. ✅ 2026-12-10: cada puerta la abre **el eco de un jefe**
  (`echo` en `levels/runner-level-world.ts`): una dama de sombra tira dos andanadas del jefe de esa zona (en 7:3 y 7:6, de uno al azar),
  cada puerta una ronda más dura. Es un choque normal (un corazón), no tumba. Se anuncia como lo nuevo («Nuevo: El eco de Boing»).
- La pantalla inicial enseña hasta dos temas para repasar: «te cuesta» y «no lo olvides».

💡 No está hecho: una puerta de repaso dentro del recorrido, el mini-nivel «Repasar» desde la pantalla inicial y la invitación a probar el
plan real del animal al vencer a su jefe.

## Preguntas abiertas para Jheison

1. ❓ ¿Que cada monstruo que pasa un nivel lo deje más duro para el siguiente (ver [El mismo nivel con otro monstruo](#el-mismo-nivel-con-otro-monstruo))?
2. ❓ El **poder de estrella** de cada monstruo en la carrera (hoy solo en el laboratorio).
3. ❓ Luna y NG se despiden en `5:6` y `6:6`: ¿se mantiene ahora que una de ellas es la protagonista del principio?
4. ❓ Las batallas con tableros muy llenos (más de 25 piezas) duran ~2 minutos por ronda: ¿se hacen largas?
5. ❓ Jugar en vivo lo nuevo de las zonas 2 a 7 y decir si se **entiende** sin explicarlo (lo de media altura no se salta, el caballo que se agacha pasa por encima, la torre que crece pide el doble salto).
