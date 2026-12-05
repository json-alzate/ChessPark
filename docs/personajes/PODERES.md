# Poderes de los monstruos (poderes de estrella)

> Reglas que dio Jheison y propuestas de cada monstruo. Leyenda: ✅ lo dijo Jheison · 💡 propuesta mía, por confirmar · ❓ pendiente.
> Sustituye a las habilidades de «segundo toque» que se habían propuesto antes (planeo, tercer salto, pisotón en el aire, siesta que cura…), que **no valen**.

## Las reglas

1. ✅ **Los poderes viven solo en el juego** (la carrera y los niveles). **No modifican las mecánicas**: ni el entrenamiento táctico, ni el ELO, ni los corazones, ni la física del salto, ni el control de **un solo toque**.
2. ✅ **Un poder se puede usar solo cuando el monstruo coge la estrella** (como la estrella de Mario): es **temporal**.
3. ✅ **El efecto es sobre el mundo del nivel y da extras**, sobre todo **galletas**. Ejemplo de Jheison: Nannukk **rompe una torre y gana 5 galletas adicionales**. «Y cosas así».
4. ✅ **Es una capa divertida, no una complicación:** el juego existe para **reducir la fricción del entrenamiento táctico y ayudar a crear el hábito** de entrenar, para que vuelvan. Si un poder añade reglas que hay que aprender, sobra.
5. 💡 **Cada monstruo interactúa con una cosa distinta del nivel**, para que no se parezcan entre sí y cada uno tenga su momento de lucirse.
6. 💡 Las diferencias de talla y de salto (pesada, ligera, impredecible…) son **de animación y de personalidad** (cómo se ve y se siente), no de física. ❓ Si la talla cambia el tamaño de choque (`HISTORIA.md` lo planteaba) queda por decidir, porque sí modificaría una mecánica.
7. 💡 **Los miedos** (los truenos de Maryluna, los fuegos artificiales de Tony) son de **personalidad y de escenas** (una pose `scared`), no quitan poderes ni cambian reglas.

## Un poder por monstruo (todo 💡)

| Monstruo | Poder de estrella | Con qué interactúa | Extra |
|---|---|---|---|
| **Nannukk** | **Rompe-torres:** atraviesa y rompe las torres y los bloques frágiles grandes | torres y bloques grandes | ✅ **+5 galletas por torre rota** |
| **Zack** | **Escarcha serena** (le gusta el frío): congela los proyectiles que tiran las piezas y los vuelve copos | proyectiles de las piezas | +2 galletas por copo recogido |
| **Kiana** | **Desentierra galletas** (curiosa: husmea): olfatea el camino y desentierra las galletas ocultas bajo el suelo | galletas enterradas | +1 por cada una; las del camino se juntan solas |
| **Tony** | **Cacería:** caza a las piezas que se mueven (caballos y alfiles) cercanas | piezas móviles | +3 galletas por pieza cazada |
| **Romeo** | **Valiente ante todo:** planta cara a las piezas grandes (dama y rey), que huyen | piezas grandes | +4 galletas que sueltan al huir |
| **Maryluna** | **Oído fino:** oye lo oculto; los bloques secretos suenan, se abren y sueltan galletas | bloques secretos | +3 galletas por bloque |
| **Tormenta** | **Remolino:** se vuelve un torbellino que arrasa a los peones y aspira las galletas cercanas | peones y galletas | +2 galletas por peón arrasado |
| **Chocolate** | **Persecución de gatos:** aparece un gato bonus que cruza el nivel y lo persigue como un loquito | el gato bonus | +10 galletas si lo alcanza |
| **Luna** | **Mordisco de piraña:** muerde y rompe las cajas de madera | cajas y obstáculos frágiles pequeños | +3 galletas por caja |
| **NG** | **Acrobacia:** encadena volteretas por los arcos de galletas del aire | galletas altas | +1 por cada una; +5 por completar el arco |

Chocolate conserva además los **poderes de campaña** que ya existen y se ganan al dominar cada tema táctico (`nose`, `spring`, `shield`…, en `config/runner-powers.ts`): son otra cosa (pasivos del perrito).

## Verlos en el Laboratorio

En el Laboratorio de la manada (`/chess-runner/laboratorio`, sección **«Poderes de estrella»**) se pueden **reproducir** las demos de los poderes de **los diez**, ya todos en el estilo nuevo:
**Nannukk** (rompe tres torres, +5 por cada una), **Zack** (congela las bellotas de una pieza violeta y las recoge como copos, +2), **Kiana** (desentierra galletas con `dig`, +1, y atrae las del camino),
**Chocolate** (persigue a un gato bonus con `dash`, +10), **Maryluna** (oye con `listen` los bloques secretos del aire, que aparecen y sueltan +3 al pasar debajo), **Tormenta** (se vuelve remolino con `spin`, arrasa a los
peones, +2 cada uno, aspira las galletas cercanas y acaba `dizzy`), **Luna** (muerde con `bite` las cajas de madera, que saltan en astillas, +3), **NG** (encadena dos arcos de galletas del aire con `flip`, +1 cada una y +5 por
arco completo), **Romeo** (ladra con `bark` y se planta con `brave` ante la dama y el rey, que huyen soltando +4) y **Tony** (se agazapa y salta con `pounce` sobre los caballos y alfiles que se mueven, +3).
Es solo una muestra para ver cómo quedan (2026-11-21): el juego aún no los usa.

## Qué piden al arte y al código

- Cada monstruo trae una pose de **«poder»** (la acción con la que usa su poder: `smash`, `freeze`, `dig`, `pounce`, `bark`, `listen`, `spin`, `dash`, `bite`, `flip`) y la **estrella** como objeto del nivel (una sola, común a todos).
- ❓ Cuánto dura la estrella, cuántas aparecen por nivel y dónde, y si coger la estrella la gana el monstruo que corre o todos los de la manada. Se define en `NIVELES.md`.
