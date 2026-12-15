# El cómic de la manada: una historia por personaje

> 💤 **Idea aparcada (2026-12-11).** A Jheison las tiras le parecieron raras y difíciles de entender, y desarrollarlas cuesta. Se queda
> como idea: el código sigue apagado en el juego (`COMIC_IN_GAME = false`) y solo se ve en el Laboratorio. Si se retoma, empezar por
> resolver que las viñetas se entiendan solas antes de dibujar más.

> Cuarta versión, 2026-12-11. **Una introducción para todos** y, después, **una historia propia de cada personaje** en **tiras cortas**
> (dos o tres viñetas) que salen **al terminar algunos puntos normales** del mapa con ese personaje. **Nunca en jefes ni campamentos**:
> esos ya tienen sus escenas ([GUION.md](./GUION.md)). Código: `comics/pack-comic.ts` (la introducción), `comics/strips/` (las tiras),
> `comics/runner-comics.ts` (qué ve cada uno), lector `components/runner-comic` (modo tira, con «¡Seguir!»).
>
> **Leyenda:** ✅ decidido · 💡 propuesta · ❓ abierto · 🎨 dibujada · ✎ por dibujar (solo guion).

## Lo que pidió Jheison

- ✅ Cada personaje tiene **su propia historia**, que avanza a medida que él recorre el mapa.
- ✅ **Tiras cortas**, poco texto, muy visuales, con humor para todo público y algo de ajedrez y de valores.
- ✅ **No en cada punto**, para que no sean tantas: unas cinco o seis por personaje (NG, cuatro).
- ✅ **Jefes y campamentos no llevan tira.**
- ✅ Se ve **cómo el panadero construyó a Antirex** y cómo lo dejó esperando («2191 días… SIGUE SIENDO SU TURNO»).
- ✅ **De momento, solo en el Laboratorio** («Cómic de la manada»): se elige personaje, se lleva su carita a un punto y «Terminar el
  punto» enseña la tira como saldrá en el juego. En el juego está apagado (`COMIC_IN_GAME = false`); al encenderlo, la tira sale sola al
  volver del nivel que la abre, y el botón del librito deja releer la historia de quien juega.
- ✅ No se menciona la edad de Luna.

## La introducción (para todos) 🎨

| Página | Qué pasa |
|---|---|
| El invento | En sepia: el panadero, solo, martilla engranajes (¡TAC! ¡TAC!) junto a un Antirex apagado. «Un tornillito más…». ¡BZZT!: se enciende. «¿Una partida?» «¡Cada noche!» |
| La última partida | Cada noche juegan; entra la manada ladrando; «¡Ahora vuelvo!». «2191 días después… SIGUE SIENDO SU TURNO.» |

## Luna

Pequeñita y sin miedo a nada; aprende que hasta un peón necesita a los demás para coronar. **Valor y ajedrez:** Valor con cabeza, pedir ayuda · el peón que avanza y corona.

| Punto | Tira | Qué pasa |
|---|---|---|
| 1:2 | 🎨 Sombra gigante | Luna gruñe a una sombra enorme de caballo… y es una galletita. ¡ÑAM! |
| 2:5 | 🎨 Yo no me agacho | Nannukk: «Primero te agachas…» y salta altísimo. Luna: «Yo no me agacho.» ¡BONK! |
| 3:5 | 🎨 Bah | NG, recién libre, se le pega. «Bah.» …y la cola no para (mueve, mueve). |
| 4:2 | 🎨 ¿Miedo, yo? | Un trueno asusta a Tony y a Maryluna; Luna le ladra al cielo y el cielo se calla. «¿Lo… lo callaste?» |
| 5:2 | 🎨 La palabra difícil | Una roca demasiado alta, ¡BONK!; Nannukk le hace de rampa. «…G-gracias.» |
| 7:3 | 🎨 Corona | «Un peón que llega al final…» «…corona.» Le cae una corona. Nannukk: «¡Majestad!» |

## Choco

Él le dio cuerda a Antirex aquella noche y lo esconde fatal. **Valor y ajedrez:** Decir la verdad · «pieza tocada, pieza movida».

| Punto | Tira | Qué pasa |
|---|---|---|
| 1:3 | 🎨 No escondo nada | «¿Qué escondes?» «¿Yo? Nada.» (fiu, fiu). ¡CLINC!, se le cae una llave. «…Eso no es mío.» |
| 2:2 | 🎨 Pesadilla | Duerme junto al fuego y sueña con la llave y la corona de Antirex. ¡AY! |
| 3:5 | 🎨 NG lo sabe | NG: «Sé lo que hiciste.» «¿Q-qué hice?» «Lo de la llave.» ¡PLOF!, se desmaya. |
| 4:3 | 🎨 Pieza tocada | Choco toca una galleta-pieza y la devuelve a su sitio. Zack: «Pieza tocada, pieza movida.» Choco piensa en la llave. |
| 6:2 | 🎨 Casi | «Tengo que contaros algo…» ¡ÑAM!: Nannukk se come la confesión. «…Nada, nada.» |
| 7:6 | 🎨 Fui yo | «Fui yo. Yo le di cuerda.» Kiana: «¿Me perdí algo?» Zack: «Importa la siguiente jugada.» Abrazo. |

## NG

Solo de su jaula (3:4) a su despedida (6:6): la gata que lo ve todo y guarda los secretos de los demás. **Valor y ajedrez:** Lealtad, saber irse.

| Punto | Tira | Qué pasa |
|---|---|---|
| 3:5 | 🎨 Llegas tarde | «Llegas tarde.» Y cuando Luna se va, una voltereta de alegría. |
| 4:2 | 🎨 Lo veo todo | Ve a Tony escondido y a Choco con su llave. «Lo veo todo.» |
| 5:4 | 🎨 La luz | De noche mira una lucecita lejana que nadie más ve. Sin palabras. |
| 6:5 | 🎨 La llave | Deja la llave junto a Choco, dormido, y se va hacia la luz. Sin palabras (después, la escena de su despedida). |

## Nannukk

El grandote que se lo come todo y lo comparte todo. **Valor y ajedrez:** Generosidad · la dama: la fuerza es para proteger.

| Punto | Tira | Qué pasa |
|---|---|---|
| 1:2 | ✎ Tengo hambre | Nannukk se come todas las galletas del rastro. Luna lo mira. Él le ofrece una miga: «Te dejé una». |
| 2:3 | ✎ Tu aullido | Nannukk aúlla enorme; Romeo le sale un «auu…» chiquito y se avergüenza. Nannukk: «Tu aullido es tuyo. Me encanta». |
| 3:6 | ✎ Rampa peluda | Un tronco caído: Nannukk se tumba para que los pequeños crucen por encima… y todos le pisan la cara. |
| 4:5 | ✎ La dama | Zack: «La dama es la pieza más fuerte». «¿Y para qué tanta fuerza?» «Para proteger al rey». Truena y Nannukk tapa a Tony con una pata. |
| 6:4 | ✎ Nueve trocitos | La última galleta: Nannukk la parte en nueve. A él le toca la miga más pequeña. Sonríe igual. |

## Kiana

Duerme, cava y resuelve lo que nadie resuelve. **Valor y ajedrez:** La calma · la jugada tranquila.

| Punto | Tira | Qué pasa |
|---|---|---|
| 1:5 | ✎ La primera pista | El panadero dejó una galleta con forma de peón como pista. Kiana se la come. Todos la miran. «¿Qué? Tenía hambre». |
| 2:6 | ✎ Siesta en marcha | Kiana corre dormida (zzz)… y llega la primera. |
| 4:6 | ✎ Cava, cava | Kiana cava sin motivo. Nadie entiende. Saca una galleta-torre enterrada que nadie había visto. |
| 5:5 | ✎ Lo resuelve dormida | Nadie sabe resolver un problema de ajedrez. Kiana, dormida: «…caballo a f7… zzz». Zack: «Tiene razón». |
| 7:3 | ✎ La jugada tranquila | Todos corren nerviosos. Kiana bosteza, mueve una pieza un pasito y gana. A veces la mejor jugada es la tranquila. |

## Romeo

El del aullido chiquito. **Valor y ajedrez:** Ser uno mismo · lo pequeño también sirve.

| Punto | Tira | Qué pasa |
|---|---|---|
| 1:6 | ✎ Auu… | Romeo intenta aullar como Nannukk: le sale «auu…» y un hipo. |
| 2:3 | ✎ Más alto | Se sube a una piedra para parecer grande y aullar más fuerte. Se cae de cabeza (¡PLOF!). |
| 4:3 | ✎ El eco | En el Cañón, su ladridito rebota y vuelve ENORME. Todos se asustan. Él también. |
| 5:5 | ✎ Por el agujerito | Una rendija donde solo cabe él: pasa y abre la puerta desde dentro. Ser pequeño también sirve. |
| 6:4 | ✎ La señal | La manada se pierde en la niebla del Pantano. Su «auu…» chiquito es el único que todos reconocen. Vuelven todos. |

## Maryluna

Oye lo que nadie oye: que Antirex no es malo, está solo. **Valor y ajedrez:** Escuchar, la empatía.

| Punto | Tira | Qué pasa |
|---|---|---|
| 1:6 | ✎ Orejas de radar | Maryluna oye caer una galleta a tres árboles de distancia. Nadie la cree. Ahí está. |
| 2:6 | ✎ Tic… tac… | Muy lejos oye un tic-tac. Los demás no oyen nada; ella no deja de mirar hacia allí. |
| 4:2 | ✎ Suena triste | De noche, el tic-tac de Antirex: «Suena… triste». Tony se esconde detrás de Nannukk: «No tengo miedo. Exploro». |
| 5:5 | ✎ Escuchar | Alguien llora en la Sabana. Todos se tapan las orejas; Maryluna se acerca y escucha. |
| 7:3 | ✎ Está solo | Ante el castillo pega la oreja a la pared: «No es malo. Está esperando». |

## Tony

«No tengo miedo. Exploro.» **Valor y ajedrez:** Admitir el miedo es el primer paso del valor.

| Punto | Tira | Qué pasa |
|---|---|---|
| 1:5 | ✎ Exploro | Un ruido: Tony se esconde detrás de Nannukk. «No tengo miedo. Exploro». «¿Explorando a Nannukk?» |
| 2:2 | ✎ Salto de tigre | Se abalanza sobre una hoja como un tigre. La hoja gana. |
| 4:5 | ✎ Tengo miedo | Tormenta de noche. Tony por fin lo dice: «Tengo miedo». Maryluna: «Yo también». Se sientan juntos. |
| 6:2 | ✎ Primero yo | Un túnel oscuro. Temblando, Tony entra el primero. Del otro lado: galletas. |
| 7:6 | ✎ Un paso | Ante la puerta de Antirex, Tony da un paso adelante. Sigue temblando. Sigue adelante. |

## Tormenta

Un torbellino que aprende a pararse. **Valor y ajedrez:** Pensar antes de mover: jaques, capturas, amenazas.

| Punto | Tira | Qué pasa |
|---|---|---|
| 1:3 | ✎ Torbellino | Tormenta gira tan rápido que tumba todas las galletas-pieza del rastro. |
| 2:5 | ✎ Mareo | Gira, gira… para. El mundo sigue girando. Ella también. |
| 3:3 | ✎ Más despacio | Zack: «Antes de mover, mira tres cosas: jaques, capturas y amenazas». Tormenta mira… girando. |
| 5:2 | ✎ Secarse | Cae a un charco y se seca girando: empapa a todos. «Tormenta…» |
| 6:5 | ✎ Quieta | Por fin espera, mira y piensa… y caza la galleta que todos perdían. |

## Zack

Se congela pensando; calcula tres jugadas por delante. **Valor y ajedrez:** El cálculo · lo que importa es la siguiente jugada.

| Punto | Tira | Qué pasa |
|---|---|---|
| 1:3 | ✎ ¿Se rompió? | Zack se queda congelado pensando. Los demás creen que se rompió y lo sacuden. |
| 2:5 | ✎ Tres jugadas | Calcula en voz baja: «Si yo… si él… entonces…» y adelanta a todos por el atajo. |
| 4:3 | ✎ Pieza tocada | Le explica a Choco la regla: pieza tocada, pieza movida. Choco se pone pálido. |
| 5:5 | ✎ Tiene razón | Lleva una hora calculando un problema. Kiana lo resuelve dormida. Zack: «…Tiene razón». |
| 7:6 | ✎ La siguiente jugada | Choco confiesa lo de la llave. Zack: «Lo que importa es la siguiente jugada». |

## Lo que queda por montar

❓ Dibujar las tiras de Nannukk, Kiana, Romeo, Maryluna, Tony, Tormenta y Zack (hoy son guion: el Laboratorio enseña su texto).
❓ Si la tira nueva, además de enseñarse, debe dar algo (galletas).
💡 Las historias se cruzan a propósito (la llave de Choco sale en la de NG y en la de Zack; el «No tengo miedo. Exploro» de Tony, en la
de Maryluna): cada uno ve la misma aventura desde sus ojos.
