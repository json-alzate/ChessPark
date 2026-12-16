# Guía de tono y voz - ChessColate

> **Estado: borrador.** El glosario (§3.1) y la convención de acciones (§3.2) están cerrados y aplicados en `es.json` y `en.json` (diciembre 2026); el resto de la guía sigue en revisión.

Esta guía define cómo habla ChessColate: en los textos de la interfaz, los mensajes de error, las notificaciones y las descripciones. Complementa a la [Guía de Estilos UI/UX](STYLE_GUIDE.md), que cubre la parte visual.

---

## 1. Personalidad

ChessColate es un compañero de entrenamiento: cercano, claro y con un toque de humor ligero. No es un profesor que corrige ni un juego que presiona.

| Sí | No |
|----|----|
| Directo y concreto | Rodeos o frases vacías |
| Cercano, como un amigo que juega ajedrez | Infantil o efusivo |
| Motivador sin presionar | Culpógeno ("Llevas 3 días sin entrenar") |
| Serio con la técnica, relajado con el juego | Solemne con cosas que son un juego |

**Principio general:** el usuario viene a jugar y a disfrutar. Cada texto debe sentirse como un paso hacia el siguiente movimiento, no como una tarea pendiente.

---

## 2. Tratamiento

- **Usamos "tú"** en todo: "Empieza tu racha", "Elige un modo".
- No usamos "usted" ni voseo.
- Los textos de la interfaz van en **infinitivo o imperativo** para acciones: "Iniciar sesión", "Guardar", "Elige un modo".

---

## 3. Vocabulario

Estos términos deben usarse siempre igual, en la interfaz y en la documentación. En el código las claves pueden seguir llamándose `plan`, `routine`, `infinity` o `puzzle`: lo que cuenta es el texto que ve el usuario.

### 3.1 Glosario

| Término | Uso | Evitar |
|---------|-----|--------|
| **Partida** | Una partida de ajedrez jugada o importada | Juego, match |
| **Ejercicio** | Una posición táctica a resolver, en toda la app. En el Chess Runner se llama **reto**, porque allí el lenguaje es de videojuego (jefe, nivel, reto, zona; nunca «examen») | Puzzle, problema |
| **Sesión** | Un entrenamiento con tiempo y bloques: las del inicio (Bullet, Blitz…), las tuyas y las públicas. Se empieza con «Jugar» (ver §3.2); «Empezar sesión» solo si hace falta distinguirlo del login | Entrenamiento, plan, rutina, tarea |
| **Mis sesiones** | Las sesiones que crea el usuario, con el mismo nombre en el menú, en el acceso del inicio y en el historial («Sesión personalizada» cuando no tiene título) | Personalizado, Tus creaciones |
| **Sesiones públicas** | Las sesiones que comparten otros, también en el acceso del inicio. Sus filtros concuerdan en femenino: «Públicas», «Más jugadas», «Guardadas» | Público, Públicos |
| **Entrenamiento continuo** | El modo del inicio que no se acaba: un ejercicio tras otro. Es el único uso de «entrenamiento» como nombre; el verbo «entrenar» sí vale en general («Recordatorio de entrenamiento») | Infinito, Ilimitado (como nombre o insignia) |
| **Racha** | Solo el modo de juego: ejercicios seguidos sin fallar, un error la termina | Streak; «racha» para los días |
| **Días seguidos** | Los días seguidos con al menos una sesión o un reto («3 días seguidos») | Racha (para los días) |
| **Retos** | El grupo de modos cortos del menú y del inicio: Reto 333, Racha, Pájaro carpintero, Topo, Coordenadas, Recorrido del caballo y Chess960 | Práctica, Juegos, Minijuegos |
| **ELO** | La puntuación; siempre en mayúsculas, también la de chess.com y Lichess | Elo, rating |
| **Etiqueta** | Lo que se anota en la reflexión de una partida | Tag |
| **Coordenadas, Recorrido del caballo, Chess960, Reto 333, Topo, Pájaro carpintero, Chess Runner** | Nombres de los modos (se quedan como nombre propio) | Variantes genéricas |

En inglés: *Exercise* (en el Runner, *challenge*), *Session*, *My sessions*, *Public sessions*, *Continuous training*, *Streak* (el modo) y *days in a row*, *Challenges*, *ELO*.

### 3.2 Convención de acciones

Cada acción tiene un solo verbo en toda la app. El botón dice lo que pasa al tocarlo.

| Acción | Texto | Cuándo | Evitar |
|--------|-------|--------|--------|
| **Empezar** | «Jugar», en el botón principal y con ▶ | Empezar un modo, una sesión, una ronda o una vuelta («Jugar la vuelta 2»). Para partidas que se reproducen solas: «Reproducir todas». Las tarjetas de sesión del inicio arrancan al tocarlas, sin botón | Empezar, Entrenar ahora, Practicar, Aceptar reto, ¡A jugar!, Empezar racha |
| **Jugar otra vez** | «Jugar otra vez» | Volver a jugar desde la pantalla final. «Repetir sesión» se queda: es otra sesión del mismo tiempo | Otra racha, Intentar de nuevo, Volver a intentar, ¡Otra partida! |
| **Reintentar** | «Reintentar» | Solo tras un error de red o de carga | Volver a intentar, Intentar de nuevo |
| **Seguir** | «Seguir jugando» / «Seguir» | Quedarse en el juego desde una confirmación o una pausa, o retomar algo a medias («Seguir con la vuelta 2») | Cancelar, Continuar |
| **Siguiente** | «Siguiente» | El próximo ejercicio o partida **en la misma vista**. Si el botón cambia de pantalla, se nombra el destino o lo que pasa («Ver resultado», «Seguir jugando», «Volver al mapa») | Continuar (cuando navega) |
| **Salir** | «Salir» (✕ neutra en pantallas de juego) | Dejar un juego. Si se pierde algo, la confirmación pregunta «¿Salir de…?», dice qué se pierde y ofrece «Seguir jugando» y «Salir» (rojo) | Detener juego, Cancelar, Abandonar |
| **Volver** | «Volver» (←) | Pantallas de segundo nivel. Si nombra el destino: «Volver al inicio», «Volver al mapa», «Volver al set» | Volver al Home, Regresar, Atrás (salvo entre pasos del onboarding) |
| **Borrar** | «Borrar» (🗑) | Quitar algo guardado. La confirmación pregunta «¿Borrar…?» y dice qué se pierde y si se recupera («No afecta a tu ELO») | Eliminar, Quitar. «Quitar» solo para sacar algo de una selección sin borrarlo: «Quitar de guardadas», «Quitar me gusta» |
| **Ver solución** | «Ver solución» | Tras fallar un ejercicio, en contorno neutro y nunca en rojo | Ver la solución, Mostrar solución |
| **Guardar** | «Guardar» / «Guardar y jugar» | Formularios (crear o editar una sesión) | Solo editar, Editar y jugar, Guardar y volver |
| **Iniciar sesión** | «Iniciar sesión» | El login, en todas partes; «Cerrar sesión» para salir de la cuenta y «Crear cuenta» para el registro. Nunca «Iniciar sesión» para empezar una sesión de ejercicios | Ingresar, Registrarse, Login, Entrar |

En inglés: *Play*, *Play again*, *Retry*, *Keep playing*, *Next*, *Leave*, *Back*, *Delete*, *See solution*, *Save* / *Save and play*, *Log in* (nunca *Sign in*), *Create account*.

---

## 4. Formato y puntuación

- **Signos de apertura obligatorios:** ¡Ups! · ¿Seguro que quieres salir?
- **Puntos suspensivos:** usar el carácter `…`, nunca tres puntos (`...`).
- **Guiones largos (—):** evitarlos; usar punto o dos puntos.
- **Mayúsculas:** tipo oración ("Recorrido del caballo", no "Recorrido del Caballo"). Los títulos de pantalla también en tipo oración.
- **Exclamaciones:** máximo una por pantalla. Reservarlas para celebrar un logro, no para avisos.
- **Números:** cifras para tiempos, ELO y puntajes ("3 min", "1748"). Textos cortos sin unidades cuando el contexto ya las da.
- **Nada de inglés suelto** en `es.json`: «al azar» (no «random»), «etiqueta» (no «tag»), «Fin de la partida» (no «Game Over»). Se quedan los nombres propios de modos y ritmos (Chess960, Chess Runner, Bullet, Blitz) y de marcas (Lichess, Stockfish).

---

## 5. Patrones por tipo de mensaje

### Títulos y botones
- Cortos: 1 a 3 palabras. "Iniciar sesión", "Ver partidas", "Donar".
- Un solo verbo por botón. Evitar "Sí, quiero salir de la app".

### Estados vacíos
- Explicar qué falta y, si es posible, qué hacer.
- ✅ "Aún no hay partidas suficientes para dibujar la evolución."
- ❌ "No hay datos."

### Errores
- Decir qué pasó y qué puede hacer el usuario. Sin culpar al usuario ni usar lenguaje técnico.
- ✅ "Las contraseñas no coinciden."
- ✅ "Las notificaciones están desactivadas en el sistema. Actívalas en los ajustes de tu dispositivo."
- ❌ "Error 500" · "Operación fallida"

### Feedback en la partida
- Breve y sin juicio fuerte. Un error se nombra como un hecho, no como un castigo.
- ✅ "Ese no es el mejor movimiento."
- ❌ "¡Fallaste!" (tono de castigo)

### Racha y progreso
- Celebrar sin presionar. Nunca frases que generen culpa por perder la racha.
- ✅ "Llevas 12 ejercicios seguidos."
- ❌ "¡No pierdas tu racha!" (presión)

### Confirmaciones de acciones destructivas
- Decir qué se pierde y qué no. Mismo tono que el resto.
- ✅ "Borrarlos no afecta a tu progreso ni a tu ELO."

### Notificaciones y recordatorios
- Breves, sin urgencia, y solo cuando aportan. Explicar por qué llega el aviso.
- ✅ "Sueles entrenar a eso de las 18:00. Te avisamos a esa hora."

---

## 6. Qué evitar

- **Emojis** en textos de la interfaz (los íconos visuales van en la guía de estilos).
- **Jerga de desarrollo** o de la base de datos.
- **Superlativos y promesas** ("el mejor", "increíble").
- **Presión de tiempo o de racha** ("¡Última oportunidad!", "No te quedes atrás").
- **Humor forzado.** El tono ligero aparece en frases simples, no en chistes.

---

## 7. Checklist para textos nuevos

- [ ] ¿Usa "tú" y tiene signos de apertura (¿ ¡)?
- [ ] ¿Usa los términos y los verbos de la sección 3 (glosario y convención de acciones)?
- [ ] ¿Está en tipo oración y con `…` en vez de `...`?
- [ ] ¿Dice qué pasó o qué hacer, sin culpar ni presionar?
- [ ] ¿Cabe en el espacio del componente sin cortarse?

---

## Referencias

- [Guía de Estilos UI/UX](STYLE_GUIDE.md) — parte visual
- [docs/decisions/0001-orden-menu-lateral.md](decisions/0001-orden-menu-lateral.md) — orden del menú lateral
