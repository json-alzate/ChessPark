# Auditoría de UI y UX — diciembre 2026

> Objetivo que guía todo: **que ChessColate sea muy fácil de entender** y tenga **toques de juego que conecten con el
> Chess Runner sin invadir**, porque muchos usuarios nunca lo van a jugar.

- **Fecha:** 2026-12-15 · **Rama:** `main` @ `f0176c1` (versión 2.6.0)
- **Cómo se hizo:**
  - Recorrido en vivo como invitado nuevo (sin datos), en móvil (iPhone 15, 393×659) y en escritorio (1440×900).
  - Revisión del código de todas las pantallas contra [STYLE_GUIDE.md](STYLE_GUIDE.md) y [GUIA_DE_TONO.md](GUIA_DE_TONO.md).
- **Evidencia:** `docs/local/auditoria-ux-2026-12-15/` (ignorada por git).
  - `capturas/mobile/` y `capturas/web/`: una captura por pantalla y estado. Si la pantalla no cabe, hay además una `--completa`.
  - `capturas/manifest.json`: título y nota de cada captura.
  - `capturas-chesscolate.pdf`: todas las pantallas, móvil y escritorio lado a lado.
  - `run/capturar.mjs`: el recorrido completo, para repetirlo después de los cambios y comparar antes y después.
  - `tools/pdf.py`: rearma el PDF.
- **Fuera de alcance:**
  - Las pantallas con sesión iniciada: ELO real, crear y editar sesiones, perfil.
  - Las funciones nativas: recordatorios, compras, calificar la app.
  - Ver la sección [Pendiente de recorrer](#pendiente-de-recorrer).

Marcas: ✅ comprobado en vivo · 🔎 visto en el código · prioridad **P0** (romper o confianza), **P1** (comprensión), **P2** (pulido).

---

## 1. Resumen: lo que más pesa

1. **Fallar o acertar en una sesión no se ve.** ✅
   - El siguiente ejercicio entra al instante y la única señal es un sonido. Con el móvil en silencio, el usuario no sabe si acertó.
   - En el entrenamiento continuo del inicio sí hay mensaje («¡Incorrecto!»), así que la app no es coherente consigo misma.
2. **El invitado no recibe ningún resultado.** ✅
   - El resumen de la sesión no dice cuántos ejercicios acertó, ni el porcentaje, ni el tiempo.
   - El ELO y las estadísticas están tapados con «Inicia sesión».
   - En el historial lo único que aparece es «0% correctos» en rojo.
   - El modal de estadísticas del inicio se queda cargando para siempre.
3. **El inicio tiene dos puertas que compiten y el onboarding no lleva a ninguna.** ✅
   - Arriba está un carrusel de 6 sesiones con nombres de ritmos (Bullet, Blitz+…) y un «10» sin «min».
   - Debajo, «Entrenamiento continuo» trae el único botón principal.
   - «Empezar a entrenar» del onboarding solo cierra el modal.
4. **El mismo concepto tiene varios nombres.** ✅
   - Personalizado / Mis sesiones, y Público / Sesiones públicas / «Públicos».
   - Entrenamiento / Sesión, e Infinito / Entrenamiento continuo.
   - «Racha» es un modo de juego, pero también los días seguidos (🔥 1 día en el historial) y lo que promete el onboarding.
   - «Retos» en el inicio y «Práctica» en el menú, con contenidos distintos: Topo y 333 no están en el menú, y Coordenadas, Caballo y Chess960 no están en el inicio.
5. **Varios modos no explican cómo se juegan la primera vez.** ✅
   - Coordenadas, Topo, Chess960 (que además es un callejón sin salida) y la presentación del bloque, que no dice cuántos ejercicios ni cuánto tiempo y arranca sola a los 5 s.
6. **Chess Runner: lo que rodea al juego.** ✅ (Cómo se salta lo descubre el jugador: no se propone ningún aviso de controles.)
   - La intro se salta escena por escena con un botón diminuto.
   - Salir con la ✕ muestra «¡Fin de la partida!», como si hubiera perdido.
   - La pantalla de inicio y la de fin cambian a la barra normal de la app en mitad del juego.
7. **Bugs y confianza (P0):**
   - Los botones del login sin `type="button"` envían el formulario: «Cancelar» manda el correo de restablecer.
   - El chat de desarrollo de Topo se ve en producción.
   - Hay datos de prueba en Sesiones públicas («Nueva app 2»).
   - La política de privacidad está entera en inglés, es de 2024 y no menciona Analytics, Crashlytics ni RevenueCat.
   - En Donar, que es una suscripción mensual, ese aviso va en texto casi ilegible (`/40`).
8. **Consistencia visual:**
   - El ELO tiene tres colores distintos: `#bf811c`, `--cc-elo` (#e8a857) y `text-primary`. La guía dice `#bf811c` y el código ya usa `--cc-elo`.
   - Siguen usándose variables de DaisyUI 4 (`hsl(var(--b1))`) que en DaisyUI 5 no existen.
   - Hay pestañas `tabs-boxed` en vez de `cc-tabs`, y decenas de botones de 24–32 px.
9. **Accesibilidad:**
   - Los ítems del menú lateral son `<a (click)>` sin `href`, así que no se llega a ellos con el teclado.
   - Hay muchos `div` clicables sin rol, formularios con solo placeholder y texto en `/40`–`/50` o a 10 px.
10. **Cada juego termina a su manera.** ✅ Ver [§5](#5-finales-de-cada-juego-hoy-y-el-estándar-propuesto).
    - En el **recorrido del caballo**, completar las 64 casillas solo enseña una tarjeta debajo del tablero, que en móvil no se ve sin desplazar: sin sello, sin sonido y con las instrucciones aún visibles.
    - Quedarse sin jugadas sale como un «Game Over» en inglés.
    - **«Reiniciar»** es rojo, no confirma y con salida aleatoria empieza en otra casilla.
    - El resto: «¡Buen Intento!» en rojo en el 333, «NEW» en inglés en Coordenadas, récords que se calculan y no se muestran, y salir del Runner como si se hubiera perdido.
    - La pantalla de «Nivel superado» del Runner (`99`) y el final de Racha ya hacen bien casi todo: son el modelo: **cada logro se celebra** con las mismas piezas (sello, destellos, confeti dorado y jingle), aunque cada modo conserve su propio final.
11. **Los controles dicen cosas distintas con la misma forma.** Ver [§6](#6-controles-pantalla-por-pantalla).
    - El rojo se usa para cancelar, ver la solución y salir.
    - ⟳, 👁 y ⚙ significan cosas distintas según la pantalla.
    - Un toque en una tarjeta del inicio arranca una sesión de 30 min sin ningún verbo visible.
    - No hay forma de borrar la cuenta, algo que Apple exige (**decidido: para después**).
    - «Califícanos» en iPhone abre Google Play.
    - Salir del Runner pierde las galletas sin preguntar.
12. **El aire de juego debe ser parte del estilo, no momentos aparte.** Ver [§4](#4-estilo-con-alma-de-juego-lenguaje-del-sistema-de-diseño).
    - Fichas de marcador, sellos, barras de progreso por segmentos, el botón con hundido y los sonidos del Runner se convierten en piezas del sistema de diseño que usa toda la app.
    - Las mascotas se quedan en el Runner, su banner y los créditos.

---

## 2. Hallazgos transversales

### 2.1 Comprensión y arquitectura de la información (P1)

| # | Hallazgo | Dónde | Propuesta |
|---|---|---|---|
| C1 ✅ | Dos entradas compiten en el inicio y nada dice cuál conviene; la recomendada (10 min) arranca centrada pero sin marca | `features/home/pages/home.page.html:89-108, 259-345` | Una tarjeta «Empieza aquí» o una marca «Recomendada»; un solo botón principal por pantalla |
| C2 ✅ | El onboarding termina en «Empezar a entrenar», pero solo cierra el modal | `shared/components/onboarding-modal/onboarding-modal.component.ts:200-207` | Que abra la sesión recomendada (o la deje resaltada) |
| C3 ✅ | Jerga de ritmos: Bullet/Blitz/Blitz+/Rápida+, «10» sin unidad, «1500?» sin explicar | `home/containers/training-menu/training-menu.component.html:35-57` | «10 min» visible; la frase («Sesión completa») como título y el ritmo como subtítulo; tocar «1500?» explica «ELO provisional: se ajusta con tus primeras sesiones» |
| C4 ✅ | Menú e inicio con taxonomías distintas | `app.component.ts:146-251` y `home.page.html` | Un solo mapa: **Entrenar** (sesiones), **Juegos y retos** (Racha, 333, Pájaro carpintero, Topo, Chess Runner, Coordenadas, Caballo, Chess960) y **Estudio** (partidas, análisis). Actualizar el ADR 0001 |
| C5 ✅ | Nombres de retos que no dicen qué son: «333 · Mate en 1», «Racha · Muerte súbita», «Pájaro carpintero · Armar mi set», «Topo · A ciegas…» | `home.page.html:133-207` | El subtítulo dice qué haces: «333 mates en 1 seguidos», «Sin reloj; un error y se acaba», «Repite un set hasta dominarlo» |
| C6 ✅ | La presentación del bloque no da datos y arranca sola a los 5 s; el aviso es un «(5)» dentro del botón | `training/components/block-presentation/*` | «Bloque 1 de 3 · 10 ejercicios · 3 min», un aro de cuenta atrás visible, y la cuenta se pausa si el usuario toca la pantalla |
| C7 🔎 | No se ve en qué bloque vas: el único indicador es un chevron sin rótulo que despliega una lista; en una sesión de un bloque no aporta nada | `training/pages/training/training.page.html:7-19` | Barra de progreso de bloques bajo la barra superior |
| C8 ✅ | Dos relojes sin rótulo: el de la sesión arriba y el del ejercicio abajo | `training.page.html:81-94` y `libs/board/.../board-puzzle.component.html:6` | Rótulos cortos («Sesión», «Ejercicio») y aviso de color en los últimos 10 s del de la sesión |
| C9 ✅ | Coordenadas, Topo y Chess960 no explican el modo; Chess960 genera una posición y no deja hacer nada con ella | `coordinates.page.html:23-73`, `topo.page.html`, `chess960.page.html:49-93` | Una línea de «cómo se juega» bajo el título (o una tarjeta de primera vez); en Chess960, «Copiar FEN» y «Jugar en Lichess» |
| C10 ✅ | Callejones sin salida en web: Recordatorios («solo funcionan en la app móvil») y una campana que abre un panel siempre vacío | `reminders.page.html`, `app.component.html:157-165` | En web, ocultar la campana o enlazar a las tiendas; Recordatorios con enlace a descargar la app |
| C12 ✅ | Un invitado que abre «Crear sesión» (o un enlace a una ruta con `AuthGuard`) vuelve al inicio sin ningún aviso | `core/guards/auth.guard.ts:33,38` | Abrir el login con un motivo («Inicia sesión para crear tus sesiones») en vez de redirigir en silencio |
| C13 ✅ | La presentación del Reto 333 repite «Mate en 1 / Mate en 1», usa una calavera y no explica las reglas | `training.page.html` (modal Reto 333) | Título «Reto 333», subtítulo «333 mates en 1. ¿Cuántos seguidos?» y una línea con las reglas |
| C11 🔎 | Los estados vacíos no proponen ninguna acción (historial, interacciones de sesiones públicas) | `plans-history.page.html:43-51`, `public-plans.page.html:221` | Un botón «Empezar sesión» o «Ver sesiones públicas» |

### 2.2 Feedback y progreso (P1)

| # | Hallazgo | Dónde | Propuesta |
|---|---|---|---|
| F1 ✅ | Acierto y fallo en la sesión sin señal visual | `training.page.ts:762-794` | Un destello de unos 600 ms en el panel («Bien» / «Ese no era»), sin bloquear el ritmo |
| F2 🔎 | El ELO solo se mueve en vivo en el entrenamiento continuo | `training.page.html:189` | Las mismas píldoras +/- en todas las sesiones |
| F3 ✅ | El resumen no dice «x de y», ni el %, ni el tiempo; los acordeones abiertos empujan todo hacia abajo | `plan-played.page.html:24-119` | Marcador de 3 cifras arriba; bloques cerrados con «7/10» |
| F4 ✅ | El invitado no ve nada de su resultado | `plan-played.page.html:63-75` | Lo local se enseña siempre (aciertos, %, tiempo). El candado queda solo para lo que de verdad necesita cuenta (ELO sincronizado, gráficas) y dice qué gana al registrarse |
| F5 ✅ | El modal de estadísticas del inicio se queda en un spinner para el invitado | `home.page.html:~400-412` | Estado para invitado, sin spinner |
| F6 ✅ | El historial pone «0% correctos» en rojo | `plans-history.page.html` | Color neutro por debajo de un umbral; el rojo no ayuda a volver |
| F7 🔎 | Completar el recorrido del caballo no se celebra, mientras otras prácticas sí | `knight-tour.page.html:118-135` | La misma celebración común (ver §4) |
| F8 🔎 | La reflexión de una partida no confirma al guardar | `game-reflection.component.html:42-44` | Un toast breve |

### 2.3 Texto y tono (P1/P2) — contra [GUIA_DE_TONO.md](GUIA_DE_TONO.md)

- **Glosario sin unificar** (ver C4 y el punto 4 del resumen). Además:
  - «problemas» en vez de «ejercicios» (`PUZZLES.general.resolveUnlimited`, Reto 333);
  - «tag» y «rating» en Análisis;
  - «Stream» en el formulario de bloques.
- **Mayúsculas de título:**
  - «Coordenadas de Ajedrez», «Mejores Puntajes», «ELO Total», «Cerrar Sesión», «Instalar App», «Continuar Entrenamiento», «Reglas Básicas», «Posición ID»;
  - todo el Reto 333 («El Desafío Definitivo», «Intentar de Nuevo», «¡Reto Coronado!», «Volver al Home»).
- **Exclamaciones y castigo:**
  - «¡Incorrecto!» en rojo y con pulso (inicio);
  - «¡Buen Intento!» en `text-error`;
  - «Ver la solución» con `btn-error` (Racha);
  - «Salir» en primario dentro del diálogo, que no dice qué se pierde;
  - «¡NUEVO RÉCORD!» en mayúsculas;
  - «⭐ Más popular» en Donar.
- **Inglés que se filtra:**
  - la política de privacidad entera;
  - `KNIGHT_TOUR.gameOver` «Game Over»;
  - «NEW» en el modal de Coordenadas;
  - los aria-label `slide n` del onboarding.
- **Formato:**
  - `...` en `DONATION.messages.*` y en 14 claves de lecciones del Runner;
  - erratas «a la ciegas» y «El Email no es valido»;
  - un emoji ⭐ en «Califícanos».

### 2.4 Consistencia visual (P2) — contra [STYLE_GUIDE.md](STYLE_GUIDE.md)

- **Color del ELO:** hay que decidir un token y actualizar la guía. Hoy conviven:
  - `#bf811c` (guía, `training.page.html:263`, `board-puzzle-solution`, Runner);
  - `--cc-elo` #e8a857 (`global.scss:56`, Racha, Pájaro carpintero, Topo);
  - `text-primary` (inicio del Runner, modal del inicio).
- **Variables de DaisyUI 4 que ya no existen:** `hsl(var(--b1))` y `hsl(var(--er))` en `app.component.html:6,105` y `navbar.component.html:68`. Por eso el corazón de Donar no sale en rojo.
- **Pestañas:** `tabs tabs-boxed` en el login y en `plan-chart`, en vez de `cc-tabs`.
- **Disposición del tablero a mano:** `lg:w-[360px]` en vez de `cc-board-layout`/`cc-board-panel` en Entrenamiento, Racha y Pájaro carpintero.
- **Colores fijos que no siguen el tema:**
  - `#ffffff` en Coordenadas, `#9ca3af` en las gráficas de Análisis, `text-orange-500` en el historial;
  - lo pendiente de [AUDITORIA_TEMA_DAISYUI.md](AUDITORIA_TEMA_DAISYUI.md).
  - Las capturas `7x-claro-*` muestran cómo se ve con el tema claro.
- **Barras de las pantallas de juego:**
  - `cc-exit-btn` con `btn-error` en unas y sin él en otras (Pájaro carpintero).
  - «Salir» en rojo en Topo.
  - La pantalla de fin del Runner vuelve a la barra normal de la app («Ingresar / Registrarse») en mitad del juego.
- **Puntos del onboarding:** los inactivos son negros sobre fondo casi negro; se ven apenas.

### 2.5 Accesibilidad y tamaño táctil (P2)

- **Menú lateral y migas:** `<a (click)>` sin `href` → `routerLink` o `<button>` (`app.component.html:57-91`, `settings.page.html:74-179`).
- **Elementos clicables sin rol ni teclado:**
  - tarjetas del historial, de Donar, de bloques del resumen y de la insignia de récord;
  - fondos de modal (Análisis, Reto 333).
  - El avatar de la barra es un `div.btn` que no hace nada.
- **Por debajo de 44 px en móvil:**
  - botones de la barra (`btn-sm btn-circle`, 32 px);
  - estadísticas del inicio (`btn-xs`);
  - girar el tablero;
  - controles del visor de partidas;
  - filtros y conmutadores de Partidas y Análisis;
  - Editar/Jugar en Mis sesiones;
  - jugadas y Sí/No de Topo;
  - volumen, cómic y flechas del mapa del Runner;
  - «Saltar la escena».
- **Contraste:**
  - rótulos de grupo del menú (`text-[10px] opacity-50`);
  - versión y privacidad (`/40`–`/50`);
  - letra pequeña de Donar (`/40`);
  - marcas de los `range` (`/30`);
  - muchos `text-[10px]`/`[11px]` en Racha y en el Runner.
- **Formularios con solo placeholder:** login, nombre de la sesión, búsqueda de partidas, PGN. Los `range` y los interruptores tampoco tienen etiqueta.

### 2.6 Escritorio (1440×900) ✅

En general, el inicio y Ajustes aprovechan bien el ancho. Lo que falla:

- **Menú siempre oculto:** en 1440 px sigue tras la hamburguesa como cajón superpuesto. Con ≥1280 px podría quedarse fijo a la izquierda (`ion-split-pane`), así los modos dejan de estar escondidos.
- **Páginas que no usan el ancho estándar (`cc-page`):**
  - El resumen de la sesión ocupa media pantalla, pegado a la izquierda (`16-resumen`).
  - El historial usa una cuarta parte, con la lista en una sola columna (`18-historial`).
- **Sesión:**
  - La presentación del bloque sale descentrada, montada a medias sobre el tablero (`10-sesion-presentacion`).
  - La barra superior queda casi vacía, con el reloj diminuto en la esquina.
  - El panel lateral solo dice «Tu turno», así que sobra espacio para el progreso de bloques y el marcador (C7, F1).
- **Chess Runner:**
  - La pantalla de inicio y la de fin vuelven a la barra normal de la app («Ingresar / Registrarse», tiendas) en mitad del juego.
  - El mapa queda en una columna estrecha con mucho vacío alrededor.
- **Textos cortados:** en el inicio, el subtítulo de Topo («A ciegas: te …») y el de Pájaro carpintero (dos líneas en una tarjeta baja).
- **Seis veces el mismo número:** «1500?» se repite en las 6 tarjetas de sesión. Con mostrarlo una vez, junto al título «Entrenamiento», basta.

### 2.7 Otros hallazgos del recorrido ✅

- **Partidas:** tocar una colección sin descargar no hace nada. Solo responde el botón redondo de 32 px. Toda la tarjeta debería descargar o abrir (`games.page.html:78-97`).
- **Coordenadas:** con 0 puntos, 65 errores y 0% de precisión, el resultado dice «Buen juego» (`49-coordenadas-resultado`). El mensaje tiene que depender del resultado.
- **Topo:** «Ayuda» no explica cómo se juega (la IA vuelve a hablar), y al principio no hay nada que lo explique.
- **Las capturas se hicieron con la app en modo desarrollo:** los botones «Laboratorio de la manada», «Jugar el nivel 1:1 (desarrollo)» y «Borrar todo el progreso (desarrollo)» del inicio del Runner no salen en producción. No es un hallazgo.

### 2.8 Bugs y confianza (P0)

| # | Hallazgo | Dónde |
|---|---|---|
| B1 🔎 | «Cancelar» del restablecimiento y «Restablecer contraseña» envían el formulario, porque les falta `type="button"`; además «Cancelar» va en `btn-error` | `shared/components/login/login.component.html:66, 126` |
| B2 ✅ | El botón de chat de Topo («ayuda de desarrollo») se ve en producción | `features/topo/pages/topo/topo.page.html:20-25` |
| B3 ✅ | Sesiones públicas muestra datos de prueba («Nueva app 2») | Firestore (colección pública), no el código |
| B4 ✅ | Privacidad: inglés fijo, fecha de 2024 y sin mencionar Analytics, Crashlytics ni RevenueCat | `features/privacy/pages/privacy.page.html` |
| B5 🔎 | Donar: «mensual, cancela cuando quieras» y «Restaurar compras» en `/40`; hay un `<button>` dentro de una tarjeta clicable | `donation.page.html:55-148` |
| B6 🔎 | Reto 333: tocar el fondo del modal te manda a inicio | `training.page.html:271` |
| B7 🔎 | Recorrido del caballo: el alerta de fin usa `\n` (en `ion-alert` sale todo seguido) y dice «Game Over» | `knight-tour.page.ts:307-310` |
| B8 🔎 | Chess960: si `chess960.json` falla, el spinner se va sin mensaje ni botón para reintentar | `chess960.page.ts:67-70` |
| B9 🔎 | El contador «a ciegas» es un `<button>` sin acción | `libs/board/.../board-puzzle.component.html:15-24` |
| B10 🔎 | `donation-modal` es código muerto con textos fijos | `shared/components/donation-modal/` |
| B11 🔎 | `'text-' + timeColor` se arma en tiempo de ejecución: Tailwind puede purgarlo | `board-puzzle.component.html:7` |

---

## 3. Por pantalla

Lo que no repite lo de arriba. Los números son los de las capturas (`NN-…png`).

- **01 Onboarding:**
  - Bien escrito y corto.
  - El paso 2 («Pruébalo: resuelve el mate») se puede saltar sin resolverlo y sin flechas visibles.
  - Al cerrarlo no pasa nada (C2), y los puntos casi no se ven (§2.4).
- **02–06 Inicio:**
  - Ver C1, C3, C5 y F5.
  - El banner del Runner está bien resuelto, pero muestra una zona al azar («Zona 5 · Sabana») a quien nunca jugó, como si tuviera un progreso que no tiene.
- **07–09 Login:**
  - B1. Mezcla «Ingresar», «Iniciar con email» e «Ingresar con Google».
  - No dice qué gana el usuario al registrarse.
  - El cierre (`ion-fab-button`) no tiene aria-label.
- **10–16 Sesión y resumen:** C6, C7, C8, F1–F4.
  - El diálogo de salida no dice si lo resuelto cuenta.
  - En el resumen, «Seleccionar otra sesión» usa animales y minutos, pero no los nombres del inicio.
- **17 Reto 333:** el texto es el más desordenado de la app (§2.3), y tiene B6.
- **18–19 Historial:**
  - «Bullet · Bullet» duplicado.
  - La píldora 🔥 de días se llama «racha».
  - Tarjeta sin rol.
- **20–24 Mis sesiones y públicas:**
  - Pestaña «Públicos» en vez de «Públicas».
  - «Jugar» en vez de «Empezar».
  - «3x» y «puz» sin traducir.
  - Datos de prueba (B3).
- **25–28 Racha:**
  - Las reglas siempre visibles y la barra hacia el récord están bien.
  - Rótulos de 10–11 px; «Ver la solución» en rojo.
- **29–34 Pájaro carpintero:** es **el modelo a copiar**, con un modal de «listo» sin cuenta automática, un panel de fallo con «Ver solución / Siguiente» y una barra de avance. Solo hay detalles de contraste.
- **35–45 Chess Runner:**
  - `skipRun()` existe pero no tiene botón: CHESS_RUNNER_FLOW.md lo describe como «siempre disponible». Hay que corregir el documento o decidir si el botón va.
  - La intro va escena por escena.
  - Los nodos del mapa se pueden tocar sin que nada lo indique.
  - La fila de repaso (`reviews`) llega al componente pero no se pinta.
  - Salir con la ✕ = «¡Fin de la partida!».
  - Botones de 24 px.
- **46–49 Coordenadas:**
  - C9, Title Case, «NEW».
  - Los botones de orientación son de 32 px y no tienen `aria-pressed`.
- **50–52 Caballo:** «Haz clic» en una app táctil, «Reiniciar» en rojo, B7 y F7.
- **53–54 Chess960:** C9 y B8.
- **55–58 Topo:**
  - B2.
  - No hay ayuda la primera vez: el tablero vacío solo se explica en un aria-label.
  - Botones de 24 px y «Salir» en rojo.
- **59–63 Partidas:**
  - Una colección que no abre deja solo texto, sin «Reintentar».
  - Los filtros «Ganadas» no dicen de quién.
  - Los controles bajo el tablero no llegan a 44 px.
- **64–66 Análisis:**
  - Explica bien qué hace y qué no sube a ningún servidor.
  - Sobran «rating» y el gris fijo de las gráficas.
- **67–74 Ajustes, almacenamiento, créditos, recordatorios, donar y privacidad:**
  - Ajustes no tiene «Iniciar/Cerrar sesión», que solo está en el menú.
  - Créditos no menciona el arte ni la música del Runner.
  - Las migas de Recordatorios no pasan por Ajustes.
  - Sobre Donar y Privacidad, ver B4 y B5.
- **75–79 Tema claro:** inicio, Racha, Coordenadas, Ajustes y Runner con el tema `light`.
- **80–99 Finales de cada juego** (ver §5):
  - 80–82: Caballo completado, sin jugadas y reiniciado;
  - 83: récord de Coordenadas;
  - 84–85: fin de Racha con récord;
  - 86–87b: fallo en el 333 y su resultado;
  - 88: vuelta del Pájaro carpintero;
  - 89: resumen de una sesión acertada entera;
  - 90–99: una partida del Runner paso a paso, hasta «Nivel superado».

---

## 4. Estilo con alma de juego (lenguaje del sistema de diseño)

La propuesta no es poner mascotas en las pantallas. Es que **el estilo de toda la app** hable el mismo idioma visual que el
Chess Runner, de modo que pasar de una sesión al Runner se sienta como cambiar de nivel dentro del mismo juego, y no como abrir otra app.
Quien nunca juegue al Runner verá una app más viva y más clara. No verá nada que le pida jugarlo.

### De dónde sale

El Runner ya tiene un lenguaje propio, coherente y hecho con piezas reutilizables:
- **Fichas de marcador:** un rótulo pequeño en mayúsculas con icono y un número grande (`NIVEL 1/55`, `ELO 908 +8`, `GALLETAS 0`), en `runner-game-over` y en el panel de resultado.
- **Píldora HUD:** una cápsula oscura con el número en dorado (`ELO 900`) en la barra.
- **Botón de acción con icono** (`▶ ¡A correr!`, `▶ Jugar`, `↻ ¡Otra partida!`): grande, en negrita y con un solo verbo.
- **Sello y entrada de resultado:** `.result-seal` cae con un rebote y `.result-panel` sube. Ambos respetan reduced-motion.
- **Título con sombra de píxel** (`.pause-title`, `text-shadow: 3px 3px 0`) y la **cabecera de consola** (`.pause-header`: rayas de pantalla y brillo del primario).
- **Progreso por tramos:** la barra de la carrera con marcas por oleada, más los puntos de nivel (`●●○`).
- **Banner que entra y se va** (`.level-banner`) para anunciar el comienzo.
- **Sonido sintetizado** (`RunnerAudio`): jingles cortos para acierto, récord y fin.

Todo eso vive hoy dentro de `features/chess-runner`. La propuesta es convertirlo en piezas del sistema (STYLE_GUIDE + `global.scss` +
`shared/components`) y usarlas en todas partes.

### Las piezas del estilo (lo que se añadiría a STYLE_GUIDE)

| Pieza | Regla | Dónde se usa | Origen |
|---|---|---|---|
| **`cc-stat`** · ficha de marcador | Rótulo de 11–12 px en mayúsculas (`/60`) con icono, y número grande `font-black`. El ELO va en `--cc-elo` y el delta en éxito o error | Todo número que importe: resumen de sesión, fin de Racha, de 333, de Coordenadas, del Caballo, de Topo y de cada vuelta del Pájaro carpintero; estadísticas del inicio y del historial | `runner-game-over`, `chess-runner.page.html:432-466` |
| **`cc-hud`** · píldora de barra | Cápsula `rounded-full bg-base-300` con un número en negrita: ELO, racha, aciertos o galletas. Va siempre a la derecha de la barra de juego | Barra superior de Sesión, Racha, 333, Topo, Pájaro carpintero y Runner. Hoy cada una pinta el ELO o el contador a su manera | barra del Runner |
| **`cc-game-bar`** · barra de juego | Izquierda: qué juegas (título y subtítulo). Derecha: `cc-hud`, ajustes o pausa, y salir (`cc-exit-btn`). Nunca vuelve al navbar de la app mientras dura el juego | Todas las pantallas de juego, incluidos el inicio y el fin del Runner | STYLE_GUIDE «Barra superior» (ampliada) |
| **Botón de acción** | El primario lleva un icono delante (▶ empezar, ↻ otra vez, → siguiente) y un verbo. Al pulsarlo se hunde un poco (`active:translate-y-px` y una sombra inferior de 3 px): se siente como un botón de juego sin cambiar de color | Todos los «Empezar», «Jugar», «Otra vez» y «Siguiente» | botones del Runner |
| **`cc-seal`** · sello | Insignia que cae con un rebote: «Récord», «Completado», «Vuelta 3 terminada», «64/64» | Pantalla de fin estándar (§5) | `.result-seal` |
| **Título de logro** | Sombra de píxel de 2–3 px, solo en logros (récord, completado, nivel). En tipo oración, nunca en mayúsculas gritadas | Títulos de fin cuando hay logro | `.pause-title` |
| **Cabecera de consola** | Rayas finas y brillo del primario en la cabecera del panel de fin y de pausa | Panel de fin estándar y pausa (si se añade a otros modos) | `.pause-header` |
| **`cc-progress`** · barra por tramos | Barra gruesa (6–8 px) con marcas en los tramos: bloques de una sesión, vueltas del set, 64 casillas, tiempo de Coordenadas. El tramo actual brilla | Sesión, Pájaro carpintero, Caballo, Coordenadas y Racha (hacia el récord) | HUD de la carrera |
| **Microanimaciones** | Tres, iguales en toda la app y todas con reduced-motion: *pop* (acierto, 150 ms), *sacudida* corta (fallo, 200 ms) y *entrada* de panel (`result-in`) | Feedback de jugada en todos los tableros de ejercicio (resuelve F1), y paneles de fin | `result-in`, a crear pop/shake |
| **Paleta de sonido** | Cinco sonidos de `RunnerAudio` para toda la app: acierto, fallo, récord, fin bueno y fin neutro. Siempre sujetos al ajuste de sonido de la app | Sustituye los sonidos sueltos de cada modo | `audio/runner-sfx.ts` |
| **Iconografía** | Los animales de las sesiones (ardilla, conejo, mono, caballo, elefante, tortuga) y los de los retos ya forman un bestiario. Se usa siempre el mismo set y el mismo trazo; nada de calaveras (la del 333) | Tarjetas de sesión, retos y fines | `assets` actuales |

Las mascotas de la manada quedan solo donde ya están: Runner, banner del inicio y créditos. Si algún día salen fuera,
sería como mucho en estados vacíos, y no forma parte de esta propuesta.

### Reglas

1. **Lo de juego está en el estilo, no en el contenido.** Las sesiones siguen hablando de sesión, ejercicio y bloque. «Nivel», «jefe» y «zona» son del Runner.
2. **Más fuerte cuanto más cerca del logro.** En navegación, ajustes y formularios: botones y fichas, sin animación. En el juego: HUD y feedback. En el fin: sello, sonido y confeti, según el resultado (§5).
3. **Nunca bloquea ni añade pasos.** Ninguna animación hace esperar, todas respetan `prefers-reduced-motion`, y el sonido respeta el ajuste de la app.
4. **Todo sale de los tokens del tema.** No hay colores fijos: la cabecera de consola y las sombras se construyen con `color-mix` sobre `--color-primary` y `--color-base-*`. Así funciona en los 35 temas (ver `7x-claro-*`).
5. **Una pieza, un sitio.** `cc-stat`, `cc-hud`, `cc-seal` y `cc-progress` viven en `global.scss` o `shared/components`. El Runner también pasa a usarlas: no se duplican.

---

## 5. Finales de cada juego: hoy y el estándar propuesto

Cada modo se jugó hasta el final para sacar las capturas (`80`–`9x`). Los casos marcados con 🔎 se dedujeron del código y no se jugaron.

### 5.1 Cómo termina hoy cada modo

| Modo | Al lograrlo | Al perder o fallar | Récord | Al salir | Volver a jugar | Celebración |
|---|---|---|---|---|---|---|
| **Recorrido del caballo** ✅ | Una tarjeta «¡Felicidades!» **debajo del tablero y del botón rojo**: en móvil no se ve sin desplazar. El tablero solo se pone verde y las instrucciones siguen visibles (`80`). En escritorio la tarjeta sí se ve, a la derecha, pero en letra de 12 px y repitiendo las mismas dos cifras que el marcador de arriba | Un `ion-alert` con «**Game Over**» en inglés, todo en una línea, y «Reiniciar / Cerrar». Tras «Cerrar» el tablero queda congelado (`81`) | No guarda el mejor tiempo | Las migas («Inicio»), sin confirmar | «Reiniciar» rojo, sin confirmar, y con salida aleatoria empieza en **otra** casilla (`82`) | Ninguna |
| **Coordenadas** ✅ | No hay victoria: se acaba el tiempo y sale un modal a pantalla completa con «Puntaje final», tres fichas y un mensaje (`83`) | Con 0 puntos dice «Buen juego» (`49`) | Insignia «**NEW**» en inglés; «=» si iguala. Confeti dorado, o **blanco o negro** si el récord es por color | No hay forma de abandonar en el modo de 60 s | Solo «Continuar», que cierra; luego hay que pulsar «Jugar» | Confeti, sin sonido (el sonido viene apagado) |
| **Racha** ✅ | — | Modal inferior «Racha terminada»: número grande, «Récord» y «Dificultad máxima». Botones «Ver la solución» (**rojo**), «Volver al inicio» y «Otra racha» (`27`) | «¡Nuevo récord!» en verde con trofeo y confeti dorado (`85`) | **Confirma y dice qué se pierde**: el mejor ejemplo de la app | «Otra racha» | Confeti y sonido de error al fallar |
| **Reto 333** ✅ | 🔎 Al completar los 333 cae en el resumen genérico de sesión: la rama «¡Reto completado!» no se ve nunca y el intento no se guarda | **Dos pasos**: primero un modal de solución que invita a seguir jugando («Tu turno», «Pedir una pista», «Ver la solución», «**Reproducir y cerrar**»); después «**¡Buen Intento!**» en **rojo** con una ✕, con «Volver al **Home**» y «Volver a intentar» (`87`, `87b`) | Se calcula (`bestScore`) pero **no se muestra** | Confirmación genérica que no dice que el intento se descarta. Tocar el fondo del resultado manda al inicio | «Volver a intentar» | Ninguna |
| **Pájaro carpintero** ✅ | Modal «Vuelta N terminada»: aciertos, tiempo y la diferencia con la vuelta anterior. «Set terminado», con trofeo y confeti, al final (`88`) | No hay derrota | Mejorar la vuelta anterior **no se celebra** | Sale sin preguntar (el progreso está guardado) | «Empezar vuelta N» | Confeti solo al final del set. «Volver al set» lleva el icono de casa |
| **Topo** ✅ | Panel en línea: «¡Resuelto a ciegas!», ELO ± y «Siguiente» | Panel en línea: «No era esa jugada» o «Te rendiste» (`58`). 🔎 La solución solo sale por el chat o por la voz | Las rachas existen y no se muestran | La ✕ roja sale sin confirmar | «Siguiente» | Ninguna. «Me rindo» cobra ELO **sin confirmar** |
| **Chess Runner** ✅ | Panel con un sello «¡Resuelto!» y fichas, que sigue solo (`97`). «Nivel 1:1 superado»: bandera con rayos, estrellas, «+33» galletas, una frase y «▶ Seguir», que se rellena y avanza solo (`99-fin-runner-nivel-superado`). **Es el mejor final de la app** | «¡Fin de la partida!» con el héroe en KO y fichas de Nivel, ELO, Resueltos y Galletas (`46`, `44`) | No tiene mejor marca | La ✕ termina la partida **y pierde las galletas en juego sin preguntar**, y la pantalla dice «Tu progreso está guardado» | «¡Otra partida!» | Confeti, *jingle* y estrellas: el más completo |
| **Sesión** ✅ | Resumen de la sesión (`16`, `89`): para el invitado no hay ninguna cifra de resultado | — | Insignia «Récord» que hay que tocar para ver el confeti | Confirmación que no dice qué se pierde | «Repetir sesión» (otra sesión del mismo tiempo: correcto) | Ninguna |
| **Entrenamiento continuo** (inicio) ✅ | «¡Excelente!» con rebote | «¡Incorrecto!» con pulso, en rojo | — | — | «Continuar» **sale** a otra pantalla, mientras la tarjeta ya avanza sola | — |
| **Chess960** | No es un juego: no tiene final. Acepta jugadas de los dos colores y no tiene «reiniciar posición» ni «girar» | | | | | |

**Resumen del problema:**
- La victoria se presenta de cinco maneras distintas: tarjeta en línea, `ion-alert`, modal de DaisyUI, pantalla completa y tarjeta del Runner.
- Perder se pinta en rojo, como un error del usuario («¡Buen Intento!», «¡Incorrecto!»).
- El récord se celebra en dos modos, se calcula sin mostrarse en otros dos y no existe en los demás.
- Volver a jugar no siempre está en la pantalla final.
- Salir confirma bien en un modo, mal en dos y en el resto no confirma nada.

### 5.2 El estándar: cada logro se celebra

> **Decidido (2026-12-15):** no hace falta un final único para todos los modos. Lo que se estandariza es que **cada logro se celebre** con las mismas piezas del kit compartido (`shared/celebration`: `CelebrationService` y `app-celebration-burst`, más `cc-stat`, `cc-seal` y `cc-win-title`). La maqueta de abajo es la referencia de qué debe tener un buen final, no un componente obligatorio.

Base: el modal inferior que ya comparten Racha, Pájaro carpintero y 333 (`modal-bottom sm:modal-middle`), con las piezas del estilo de §4.

```
┌─────────────────────────────────────┐
│  [cc-seal: «¡Nuevo récord!»]         │  ← solo si hay logro (cae con rebote)
│  Recorrido completado                │  ← título según el resultado (sombra de píxel solo si hay logro)
│  Sin movimientos posibles            │  ← motivo, en una línea (si no se logró)
│                                     │
│            64 / 64                  │  ← número principal, grande
│         casillas visitadas          │
│                                     │
│  [cc-stat Tiempo] [cc-stat Mejor]   │  ← 2 a 4 fichas, con la diferencia frente a la vez anterior
│                                     │
│  ( Ver solución )                   │  ← solo si se falló un ejercicio; contorno neutro
│  ( Volver a <modo> )  [▶ Jugar otra vez] │  ← un secundario + un primario con icono
└─────────────────────────────────────┘
```

**Reglas:**
1. **El título depende del resultado y nunca es rojo.** Si hay logro: «¡Recorrido completado!», «¡Nuevo récord!», «Vuelta 3 terminada». Si es un fin normal, va en neutro: «Racha terminada», «Fin del reto», «Se acabó el tiempo». Perder no es un error.
2. **Siempre un número principal y una mejor marca.** Si no hay récord: «Tu mejor marca: X». Todos los modos guardan su mejor marca: el tiempo del Caballo, los 333, el nivel del Runner y la racha de Topo.
3. **Celebración proporcional al resultado:**
   - **Récord o meta cumplida** (64/64, set completo, 333, nivel): sello, confeti dorado (`launchTheme('gold')`) y *jingle* de logro.
   - **Mejora sin récord** (vuelta mejor que la anterior, igualar el récord): sello pequeño y sonido de acierto, sin confeti.
   - **Fin normal o derrota:** sin confeti, sin rojo y con el sonido neutro de fin.
   - **Salir:** nunca se muestra la pantalla final.
4. **Acciones:**
   - Un solo primario con ▶ «Jugar otra vez» (o el verbo del modo: «Otra racha», «Empezar vuelta 2») y un secundario que nombra su destino («Volver al set», «Volver al mapa»; «Volver al inicio» solo si lleva al inicio de la app).
   - Si hubo un ejercicio fallado, «Ver solución» en contorno neutro.
   - Tocar el fondo no cierra ni navega.
5. **Visible sin desplazar**, en móvil y en escritorio. Nada de tarjetas debajo del tablero.
6. **Un solo paso.** En el 333, la solución va como botón dentro del resultado, no como un modal previo que parece pedir otra jugada.

**Salir y reiniciar, igual en todos los modos:**
- **Salir** es la misma ✕ neutra (`cc-exit-btn`) en todas las pantallas de juego, también en Caballo, Coordenadas y Chess960, que hoy solo tienen migas.
- **Si salir no cuesta nada** (Pájaro carpintero, Topo, Coordenadas antes de empezar), se sale directamente.
- **Si cuesta algo**, hay confirmación con lo que se pierde y el botón de confirmar en rojo (`role: 'destructive'`). Siguiendo el modelo de Racha:
  - «Llevas 12 en la racha. Si sales, termina aquí.»
  - «Si sales, este intento del 333 no cuenta.»
  - «Pierdes las 6 galletas en juego.»
  - «Perderás las 40 casillas recorridas.»
- **Reiniciar a mitad de partida** se convierte en «Nuevo recorrido»: contorno neutro y confirmación si ya hay progreso. Ya no se pinta en rojo.
- **El rojo queda solo para lo que de verdad cuesta:** confirmar al salir con pérdida, «Me rindo» (con confirmación) y borrar.

**Qué cambia en cada modo:**

| Modo | Cambio |
|---|---|
| Caballo | El alerta y la tarjeta se sustituyen por un final visible que celebra. Se guarda el mejor tiempo. «Reiniciar» pasa a «Nuevo recorrido». Las instrucciones solo se ven antes del primer movimiento. Cambiar la casilla de salida reinicia el estado |
| Coordenadas | Su modal se sustituye por el estándar: «Jugar otra vez», el récord en español, confeti siempre dorado, el mensaje según el resultado y el sonido encendido por defecto. Se puede terminar en cualquier momento |
| Racha | Ya casi cumple: «Ver la solución» deja de ser rojo y se le aplican las piezas de §4 |
| Reto 333 | Un solo paso, sin «¡Buen Intento!» rojo. Se muestran el récord y la pantalla de logro al completar los 333 (y se guarda el intento). La salida dice que el intento no cuenta |
| Pájaro carpintero | Ya casi cumple: se celebra la vuelta que mejora a la anterior y «Volver al set» lleva una flecha en vez de la casa |
| Topo | El panel por ejercicio se queda, pero muestra la solución, las rachas y su sello. «Me rindo» pide confirmación |
| Runner | El fin de partida ya sigue la estructura. Falta confirmar la salida con las galletas en juego, cambiar la frase «progreso guardado», usar «Volver al mapa», mostrar la mejor marca y cambiar el icono de trofeo de «Ver resultado» tras una derrota |
| Sesión | El resumen lleva el marcador arriba y el sello de récord sale solo |
| Continuo (inicio) | «Siguiente» dentro de la tarjeta. «Continuar» desaparece o pasa a «Pantalla completa» |

---

## 6. Controles pantalla por pantalla

Solo se listan los controles con un problema real. 🔎 = visto en el código, ✅ = comprobado en vivo.

### 6.1 Lo que se repite en toda la app (convención propuesta)

| Acción | Hoy | Propuesta |
|---|---|---|
| **Empezar** | «Jugar», «Entrenar ahora», «Empezar», «Empezar a entrenar», «Practicar», «Ver en modo TV», y tarjetas sin verbo | «Jugar» siempre, en primario con ▶. Variantes: «Jugar otra vez», «Reproducir todas» |
| **Salir** | ✕ roja, ✕ neutra, «Salir» rojo en la pausa, migas, «Volver al Home», «Cancelar» arriba, y el resumen sin salida | ✕ neutra (`cc-exit-btn`) en pantallas de juego. Si hay pérdida, la confirmación lo dice y el botón de confirmar va en rojo |
| **Volver** | ← solo en el visor; el resto, migas o hamburguesa | ← «Volver» en todas las pantallas de segundo nivel |
| **Borrar** | «Eliminar», «Borrar», «Quitar» o «Desconectar» con 🗑 y botón «Borrar»; rojo, gris o `text-error` según la pantalla | Verbo «Borrar» y 🗑 siempre `text-error`. La confirmación dice qué se pierde y si se recupera (el modelo es el de borrar una colección de partidas). Lo fácil de rehacer (un bloque, un chip) va sin confirmar, con un toast «Deshacer» |
| **Ver solución** | Rojo en el inicio y en Racha, modal automático en la sesión, tablero invisible tocable en el resumen, y otro «Ver la solución» dentro del propio modal de solución | «Ver solución» en contorno neutro con icono de bombilla o tablero, nunca rojo. 👁 queda solo para «a ciegas» |
| **Siguiente / continuar** | «Continuar» que navega fuera, tarjetas que avanzan solas, «Empezar (5)» | «Siguiente» es siempre el próximo ejercicio o partida **en la misma vista**. Para cambiar de pantalla, se nombra el destino |
| **Reintentar** | «Reintentar», «Volver a intentar», «Intentar de Nuevo» | «Reintentar» tras un error de red; «Jugar otra vez» para volver a jugar |
| **Iniciar sesión** | «Ingresar / Registrarse», «Iniciar sesión», «Ingresar», «Inicia sesión para…» | «Iniciar sesión» en todas partes |
| **Ajustes** | ⚙ es Ajustes en el menú y «Cuentas y descarga» en Análisis | ⚙ solo para Ajustes; dentro de un modo, «Opciones» |
| **Colores** | Rojo en «Cancelar» del login, «Ver la solución», la ✕ de salir, «Cerrar Sesión», «Reiniciar», «Detener juego» | Primario: una acción principal por pantalla. Contorno o ghost: las secundarias. Rojo: solo confirmar una pérdida, «Me rindo» y 🗑 |
| **Botones desactivados** | Se apagan sin decir por qué («Añadir», «Guardar y jugar», el máximo de 15 recordatorios) | Una pista junto al botón |

### 6.2 Por pantalla

**Shell e inicio**
- 🔎 El avatar de la barra parece un botón (`div.btn`) pero no hace nada → que abra el perfil (`navbar.component.html:30`).
- ✅ La campana abre «Notificaciones», que siempre está vacío. Su etiqueta dice «Recordatorios» → en web, ocultarla (`app.component.ts:254`).
- 🔎 «Marcar como leída» solo aparece al pasar el ratón: en táctil no existe (`app.component.html:149`).
- 🔎 «Cerrar Sesión» va en rojo, sin confirmar y solo en el menú → neutro, con confirmación, y también en Ajustes.
- 🔎 **No hay «Eliminar cuenta» en ninguna parte.** Apple lo exige a las apps que permiten registrarse. **Decidido: queda para después.**
- ✅ Un toque en una tarjeta del carrusel arranca la sesión. **Decidido: se queda así, sin botón «Jugar».** Solo falta un toast si falla (hoy solo hay `console.error`).
- ✅ La fila «333» arranca el reto directamente, mientras que Racha, Pájaro carpintero y Topo abren su pantalla → darle una portada como a las demás.
- ✅ «Continuar» en la tarjeta del entrenamiento continuo sale de la pantalla, mientras la tarjeta ya avanza sola → ver §5.

**Sesión y resumen**
- ✅ El chevron ⌄ sin rótulo despliega una lista de bloques con aspecto de enlace que no navega → chip «Bloque 2/4 ⌄».
- 🔎 Mientras está abierto el diálogo de salir, el reloj sigue corriendo → pausarlo.
- ✅ En el modal de solución, «Ver la solución» dentro de un modal que ya es de solución, y «Reproducir y cerrar» como botón primario → «Mostrar jugada», «Reproducir solución» y «Cerrar» por separado.
- 🔎 El interruptor «Stockfish» sale desactivado sin decir por qué (`board-puzzle-solution.component.html:19`).
- 🔎 El ojo con el tiempo, en el modo a ciegas, parece un botón y no hace nada.
- 🔎 La presentación del bloque usa `ion-button` y no deja salir de la sesión.
- «Repetir sesión» significa otra sesión del mismo tiempo, con ejercicios nuevos. **Decidido: el nombre se queda.**
- 🔎 Los minitableros del resumen se pueden tocar (abren la solución con reloj), pero nada lo indica.
- 🔎 La insignia «Récord» lanza el confeti solo si la tocas.
- 🔎 El «me gusta» del resumen: el color da el estado y el texto la acción («Quitar me gusta»), así que se contradicen.
- ✅ El resumen no tiene salida si no llegaste desde el Historial.

**Historial, mis sesiones, formulario y públicas**
- 🔎 La tarjeta del historial no parece tocable, y el 👁 «Ver detalles» hace lo mismo que la tarjeta.
- 🔎 La papelera no avisa de que borrar puede cortar la racha de días.
- 🔎 Las sesiones propias **no se pueden borrar** desde ningún sitio.
- 🔎 Formulario:
  - Botones «Editar y jugar» / «Solo editar» → «Guardar y jugar» / «Guardar».
  - Al crear no se puede guardar sin jugar; la clave `saveOnly` existe y no se usa.
  - El título dice «Crea tu sesión» también al editar.
  - «Cancelar» descarta los cambios sin preguntar.
  - Un bloque no se puede editar: hay que borrarlo y crearlo de nuevo.
- 🔎 Bloque:
  - «Mostrar solución» y «Stream» se excluyen entre sí sin que se note → un solo selector «Tras fallar: ver solución / reproducir solución / nada».
  - El color activo se marca en primario o en neutro según la opción.
- 🔎 Públicas:
  - El ▶ con número es un contador de partidas, pero lleva el mismo icono que «Jugar».
  - ♥ y 🔖 sin sesión no hacen nada: deberían abrir el login.
  - ♥ en una sesión propia se desactiva con la explicación solo en `title`.

**Partidas, análisis y reflexión**
- ✅ Una colección no descargada solo responde al botón ⬇ de 32 px, y al terminar la descarga no hay aviso.
- 🔎 El ⟳ del catálogo significa «recargar la lista», y en Análisis «descargar partidas».
- 🔎 «Ver en modo TV» → «Reproducir todas».
- 🔎 Los filtros mezclan resultado y color en una sola fila y no existe «Perdidas».
- 🔎 Visor:
  - ⏮/⏭ significan «partida anterior/siguiente», pero en el modal de solución significan «inicio/fin».
  - «Automático» se confunde con ▶.
  - «Valoración» → «Nota de las piezas».
  - El 🔊 no anuncia su estado.
- 🔎 Análisis:
  - «Desconectar» usa 🗑 y un botón «Borrar».
  - Cambiar el rango vuelve a descargar sin avisar.
  - Las cuentas están escondidas en un `<details>` ⚙.
- 🔎 Reflexión: las etiquetas se guardan solas sin confirmar nada, y quitar una no se puede deshacer.

**Ajustes, almacenamiento, recordatorios y donar**
- 🔎 «Califícanos» en iPhone y en web abre **Google Play** (`app-review.service.ts:101-105`).
- 🔎 Almacenamiento:
  - Las papeleras van en gris o en rojo según la fila.
  - Borrar una cuenta de análisis la **desconecta**.
  - «Borrar todo» también borra las partidas y el análisis, pero el mensaje solo habla de ejercicios.
  - El título «Ejercicios descargados» se queda corto.
- 🔎 «Donar» es una suscripción mensual: mejor «Apoyar». En las tarjetas hay un botón dentro de un botón y un `div.btn` decorativo.

**Modos de juego**
- **Caballo:** ver §5. Además, cambiar la casilla de salida después de terminar deja el tablero congelado 🔎.
- **Coordenadas:**
  - «Detener juego» va en rojo y solo existe en el modo infinito.
  - Los botones de orientación son solo iconos (rey blanco, azar, rey negro).
  - «Modo infinito» se puede cambiar a mitad de partida.
  - 🔎 Al salir a mitad de partida, el reloj sigue corriendo.
- **Chess960:** acepta jugadas de los dos colores, no tiene «reiniciar posición» ni «girar», y «Aleatorio» es la única forma de limpiar el tablero.
- **Topo:**
  - «Me rindo» cobra ELO sin confirmar y está pegado a «Ayuda».
  - «Ayuda» no explica cómo se juega.
  - El chat de desarrollo se ve en producción.
  - Altavoz, micrófono y lápiz no tienen etiqueta en móvil.
- **Racha:** «Ver la solución» va en rojo. La confirmación de salida es el modelo, aunque su botón no va en rojo.
- **Runner:**
  - Salir pierde las galletas sin confirmar 🔎 (`endGame` → `loseStake`, `chess-runner.page.ts:2328`).
  - «Ver resultado» lleva un trofeo tras una derrota.
  - «Volver al inicio» lleva al inicio del Runner.

---

## 7. Plan de trabajo, punto por punto

Cada fase se puede entregar sola. El esfuerzo va en días aproximados de una persona: **S** (≤½ d), **M** (1–2 d), **L** (3+ d).
Al cerrar cada fase:
- se vuelve a correr `run/capturar.mjs` para dejar el «después»;
- se actualizan STYLE_GUIDE, GUIA_DE_TONO y ARQUITECTURA si cambia algo de lo que documentan.

### Fase 0 — Bugs y confianza (P0) · ~3 días

1. [ ] **S** · Login: `type="button"` en «Cancelar» y «Restablecer contraseña». «Cancelar» pasa a `btn-ghost` y el cierre lleva aria-label. *Hecho cuando:* cancelar no manda correo.
2. [ ] **S** · Topo: ocultar el botón de chat fuera de `isDevMode()`.
3. [ ] **S** · Sesiones públicas: borrar los datos de prueba de Firestore y decidir si hace falta moderación o un filtro mínimo (nombre, nº de bloques). Esto se hace en la consola y no es un cambio de código.
4. [ ] **M** · Privacidad: textos a transloco (es/en), fecha nueva, y añadir Analytics, Crashlytics, RevenueCat y el almacenamiento local. El contenido lo valida el responsable legal.
5. [ ] **S** · Donar: «mensual, cancela cuando quieras» y «Restaurar compras» en `/70`, con la palabra «mensual» arriba. Un solo `<button>` por opción.
6. [ ] **S** · Reto 333: quitar el `(click)` del fondo del modal.
7. [ ] **S** · Chess960: estado de error con «Reintentar».
8. [ ] **S** · Cambiar `hsl(var(--b1))`/`hsl(var(--er))` por las variables de DaisyUI 5. El contador «a ciegas» pasa a ser una insignia.
9. [ ] **S** · Clase del reloj completa en una lista (sin `'text-' + x`). Borrar `donation-modal`.
10. [ ] **M** · *(Para después, decidido el 2026-12-15)* **Eliminar cuenta** en Ajustes: confirmación que diga qué se borra, y borrado en Auth y Firestore. Apple lo exige a las apps con registro.
11. [ ] **S** · «Califícanos» abre la tienda de cada plataforma: App Store en iOS y nada (o la web) en navegador (`app-review.service.ts:101-105`).
12. [ ] **S** · Runner: salir con galletas en juego pide confirmación («Pierdes las 6 galletas en juego») y no dice «Tu progreso está guardado».
13. [ ] **S** · 🔎 Reto 333: comprobar si completar los 333 guarda el intento y muestra «¡Reto completado!». Si no, arreglarlo.
14. [ ] **S** · Topo: «Me rindo» pide confirmación (cuesta ELO). Caballo: cambiar la casilla de salida tras terminar reinicia el estado (hoy deja el tablero congelado).
15. [ ] **S** · Cerrar sesión con confirmación, y también en Ajustes, no solo en el menú.

### Fase 1 — Un solo vocabulario y una convención de acciones · ~3–4 días

1. [ ] **S** · Cerrar un **glosario** en GUIA_DE_TONO. Propuesta:
   - *Sesión* (no «entrenamiento» ni «plan»);
   - *Mis sesiones* y *Sesiones públicas* también en los accesos del inicio;
   - *Entrenamiento continuo* (no «Infinito»);
   - *Racha* solo para el modo; los días son *días seguidos*;
   - *Retos* como nombre del grupo de modos;
   - *Ejercicio* siempre.
2. [ ] **M** · Barrido de `es.json`/`en.json`:
   - Title Case;
   - `...` → `…`;
   - emojis;
   - exclamaciones de más («¡Incorrecto!» → «Ese no es el mejor movimiento.»);
   - inglés («NEW», «Game Over», «tag», «rating», «Stream», `slide n`);
   - erratas;
   - todo el bloque del Reto 333.
3. [ ] **M** · **Convención de acciones** (§6.1), escrita en STYLE_GUIDE y aplicada en un barrido:
   - verbos únicos: Jugar, Salir, Volver, Borrar, Ver solución, Siguiente, Reintentar, Iniciar sesión;
   - roles de color: un primario por pantalla, contorno o ghost para lo secundario, y rojo solo para confirmar una pérdida, «Me rindo» y 🗑;
   - iconos con un solo significado: ⟳ recargar, 👁 a ciegas, ⚙ Ajustes;
   - una pista junto a los botones desactivados;
   - confirmaciones de salida que dicen qué se pierde, con el modelo de Racha.
4. [ ] **M** · Controles sueltos de §6.2:
   - el avatar de la barra abre el perfil;
   - «Marcar como leída» visible en táctil;
   - chip de bloque en vez del chevron;
   - modal de solución con «Mostrar jugada», «Reproducir solución» y «Cerrar»;
   - formulario de sesión con «Guardar» y «Guardar y jugar», borrar sesiones propias y editar bloques;
   - «Ver en modo TV» → «Reproducir todas»;
   - «Desconectar» sin papelera.

### Fase 2 — Inicio, navegación y onboarding · ~3 días

1. [ ] **M** · Inicio con un camino claro:
   - tarjeta «Empieza aquí» (la sesión recomendada) con el único botón principal;
   - debajo, «Otras sesiones», con duración visible («10 min») y la frase como título;
   - «Entrenamiento continuo» como opción secundaria.
2. [ ] **M** · Un solo mapa de modos:
   - Inicio y menú con los mismos grupos (**Entrenar**, **Retos**, **Estudio**, **App**), con Topo y 333 también en el menú;
   - en el inicio, «Retos» lleva todos los modos con tarjetas iguales y el subtítulo de «qué haces».
   - Actualizar el ADR 0001 y la sección del menú de STYLE_GUIDE.
3. [ ] **S** · «1500?» explicado al tocarlo (ELO provisional).
4. [ ] **S** · Onboarding:
   - «Empezar a entrenar» abre la sesión recomendada;
   - puntos visibles y traducidos;
   - el paso del mate con las flechas visibles.
5. [ ] **S** · En web, ocultar la campana; Recordatorios con enlace a las tiendas. Para el invitado, modal de estadísticas sin spinner.
6. [ ] **M** · Escritorio:
   - menú fijo a la izquierda desde 1280 px (`ion-split-pane`);
   - `cc-page` en el resumen y en el historial, con el historial en dos columnas;
   - «1500?» una sola vez;
   - subtítulos de los retos que no se corten.
7. [ ] **S** · Partidas: toda la tarjeta de la colección descarga o abre, no solo el botón.
8. [ ] **S** · Banner del Runner: zona real del jugador, o «Zona 1» si es nuevo .

### Fase 3 — Feedback en el entrenamiento · ~4 días

1. [ ] **M** · Destello de acierto o fallo en la sesión (F1), igual en sesiones y en continuo.
2. [ ] **M** · Barra de progreso de bloques (C7, con `cc-progress`) y relojes con rótulo (C8).
3. [ ] **M** · Presentación del bloque con datos, aro de cuenta atrás y pausa al tocar (C6).
4. [ ] **S** · Píldoras +/- de ELO en todas las sesiones (F2).
5. [ ] **M** · Resumen:
   - marcador (aciertos/total, %, tiempo, ΔELO) arriba (F3, con `cc-stat`);
   - bloques cerrados con «7/10»;
   - el invitado ve todo lo local y el candado solo en lo que necesita cuenta, explicando qué gana (F4).
6. [ ] **S** · Historial:
   - sin «0% correctos» en rojo y sin el nombre duplicado;
   - «días seguidos»;
   - un estado vacío que proponga una acción.

### Fase 4 — Primera vez en cada modo · ~3 días

1. [ ] **M** · Un componente compartido de «cómo se juega»: una línea o una tarjeta que se cierra y se recuerda en localStorage. Aplicarlo a Coordenadas, Topo, Caballo («Toca», no «Haz clic»), Chess960 y Racha.
2. [ ] **S** · Chess960: «Copiar FEN» y «Jugar en Lichess». Coordenadas: el mensaje final depende del resultado (no «Buen juego» con 0). Topo: «Ayuda» separada de «cómo se juega».
3. [ ] **M** · Chess Runner:
   - «Saltar intro» que salte toda la cinemática;
   - controles de 44 px;
   - salir con la ✕ ≠ «¡Fin de la partida!», y el inicio y el fin con la barra del juego en vez de la de la app;
   - indicar que los nodos del mapa se pueden tocar;
   - pintar la fila de repaso o quitar `reviews`.
   - Actualizar CHESS_RUNNER_FLOW.md: el aviso del doble salto y el «saltar carrera» ya no están; quitar también `wallHintVisible` y la clave `CHESS_RUNNER.legend.touch`, que no se usan.

### Fase 5 — Consistencia visual y accesibilidad · ~3–4 días

1. [ ] **S** · Un único token de ELO (`--cc-elo`) en toda la app y en la STYLE_GUIDE.
2. [ ] **M** · `cc-tabs` en el login, en `plan-chart` y en las sub-pestañas con `role="tab"`. Usar `cc-board-layout` en Entrenamiento, Racha y Pájaro carpintero. Unificar la barra de juego (`cc-exit-btn`, sin volver al navbar en el fin del Runner).
3. [ ] **M** · Tamaño táctil de 44 px en móvil en todos los botones listados en §2.5.
4. [ ] **M** · Contraste: nada de texto por debajo de `/60` ni de 12 px en móvil. Los rótulos del menú pasan a `text-xs text-base-content/60`.
5. [ ] **M** · Teclado y lectores de pantalla:
   - menú y migas con `routerLink`;
   - tarjetas clicables como `<button>` o con `role` y Espacio;
   - `aria-pressed` en los conmutadores;
   - etiquetas en los formularios y en los `range`;
   - aria-label en los botones que solo tienen icono.
6. [ ] **M** · Colores fijos que rompen los temas claros: lo pendiente de AUDITORIA_TEMA_DAISYUI más lo nuevo (Coordenadas, gráficas de Análisis, historial).

### Fase 6 — Estilo con alma de juego (sistema de diseño) · ~4–5 días

Va antes que los finales porque los finales se construyen con estas piezas.

1. [ ] **S** · Escribir en STYLE_GUIDE la sección «Estilo con alma de juego»: piezas y reglas de §4.
2. [ ] **M** · Crear las piezas en `global.scss` y `shared/components`:
   - `cc-stat`, `cc-hud`, `cc-seal` y `cc-progress`;
   - el botón de acción con icono y hundido;
   - el título de logro y la cabecera de consola;
   - todo con tokens del tema y reduced-motion.
3. [ ] **M** · Pasar `RunnerAudio` a un servicio de sonido de la app con la paleta de cinco sonidos, sujeto al ajuste de sonido. Quitar los sonidos sueltos de cada modo.
4. [ ] **M** · Microanimaciones *pop* y *sacudida* en el tablero de ejercicio compartido (resuelve también F1 de la fase 3).
5. [ ] **M** · `cc-game-bar` + `cc-hud` en todas las pantallas de juego (Sesión, Racha, 333, Topo, Pájaro carpintero, Coordenadas, Caballo, Chess960 y el inicio y fin del Runner).
6. [ ] **M** · El Runner deja de tener copias propias: usa las piezas compartidas.
7. [ ] **S** · Revisar los 35 temas con las capturas `7x-claro-*` y un tema oscuro.

### Fase 7 — Celebrar cada logro · ~4–5 días

1. [ ] **M** · Kit de celebración compartido (§5.2), que cada modo usa en su propio final:
   - título según el resultado;
   - número principal y «Tu mejor marca»;
   - de 2 a 4 `cc-stat` con la diferencia;
   - sello, confeti dorado y sonido según la regla de celebración;
   - un primario y un secundario;
   - «Ver solución» opcional;
   - visible sin desplazar y el fondo sin acción.
2. [ ] **S** · Guardar la mejor marca donde no existe: tiempo del Caballo, 333 (ya calculado), racha de Topo y nivel del Runner.
3. [ ] **M** · **Caballo:**
   - un final visible con celebración al completar, y uno neutro en español al quedarse sin jugadas;
   - «Reiniciar» → «Nuevo recorrido» neutro con confirmación si hay progreso;
   - las instrucciones solo antes del primer movimiento;
   - la salida aleatoria se mantiene al repetir.
4. [ ] **M** · **Coordenadas** con el estándar («Jugar otra vez», confeti dorado, sin «NEW») y **333** en un paso (la solución dentro del resultado, sin rojo, récord visible).
5. [ ] **S** · **Racha** y **Pájaro carpintero** al componente (ya casi cumplen): «Ver solución» neutro, celebrar la vuelta que mejora y «Volver al set» con flecha.
6. [ ] **S** · **Topo:** panel por ejercicio con la solución en el tablero, `cc-seal` y la racha. **Sesión:** marcador arriba en el resumen y sello de récord automático. **Continuo:** «Siguiente» dentro de la tarjeta.
7. [ ] **S** · **Runner:**
   - el fin de partida y el «Nivel superado» usan las piezas compartidas, sin cambiar su contenido;
   - «Volver al mapa»;
   - mejor marca;
   - sin trofeo en «Ver resultado» tras una derrota.
8. [ ] **S** · Documentar el kit de celebración en STYLE_GUIDE y en ARQUITECTURA, y volver a correr las escenas `fin-*` de `capturar.mjs`.

### Fase 8 — Medir y comparar · continuo

1. [ ] **S** · Eventos de Analytics para saber si mejoró:
   - onboarding completado;
   - tiempo hasta la primera sesión;
   - sesiones empezadas desde «Empieza aquí»;
   - abandono en la presentación del bloque;
   - fin de partida del Runner en el nivel 1 en la primera carrera;
   - uso de «cómo se juega».
2. [ ] **S** · Volver a correr `run/capturar.mjs` y generar el PDF del «después».
3. [ ] **M** · Recorrido con sesión iniciada, que esta vez quedó fuera (ver abajo).

> Aviso: varias fases cambian pantallas que la suite E2E fija con capturas de referencia (p. ej. `chess-runner-carrera.png`,
> `mate-del-pastor-final.png`) o con textos. Habrá que actualizarlas al cerrar cada fase.

---

## Estado tras aplicar el plan (2026-12-16)

Aplicado en el código, sin commitear. Evidencia del «después» en `docs/local/despues-2026-12-15/` (una carpeta por frente, móvil y escritorio).

- **Hecho:**
  - **Fase 0:** login, chat de Topo, fondo del 333, «Califícanos» por plataforma, salir del Runner con galletas, «Me rindo» con confirmación, cerrar sesión con confirmación (también en Ajustes), variables de DaisyUI 4 y Donar.
  - **Fase 1:** glosario y convención de acciones en GUIA_DE_TONO, y barrido de es/en.
  - **Fase 2:** menú y grupos con `routerLink`, onboarding que lleva a jugar, campana solo en la app nativa y menú fijo desde 1280 px. El menú no se desplaza y se puede contraer a iconos. Partidas: toda la tarjeta responde.
  - **Fase 3:** feedback de acierto y fallo (`app-move-feedback`), resumen con marcador para el invitado, historial y chip de bloques con barra de progreso.
  - **Fase 4:** «Cómo se juega» (`app-how-to-play`) en Coordenadas, Topo, Caballo, Chess960 y Racha. Chess960 con turnos, enroque 960, copiar FEN y abrir en Lichess.
  - **Fase 5:** un solo color de ELO, `cc-tabs`, 44 px, contraste a `/60` y 12 px, y colores del tema en las gráficas.
  - **Fases 6–7:** kit `shared/celebration` y clases `cc-*` en STYLE_GUIDE. Cada final celebra sus logros: Caballo, Coordenadas, Racha, 333 (también completado, que ahora se guarda), Pájaro carpintero, Topo y resumen de sesión.
  - **Nuevo, pedido al ver los cambios:** botón de opciones del tablero (piezas, estilo y sonido) junto a girar, y un ajuste global de sonido.
- **Decidido no hacer:** botón «Jugar» en las tarjetas del inicio, renombrar «Repetir sesión», tocar el banner del Runner y añadir Coordenadas, Caballo y Chess960 a «Retos» del inicio (siguen en el menú).
- **Para después:** borrar la cuenta, la política de privacidad (la valida el responsable legal) y los datos de prueba de Sesiones públicas (se borran en la consola de Firebase).
- **Pendiente:** el inicio y el fin del Runner con su propia barra de juego, y pausar el reloj del ejercicio mientras un diálogo está abierto. También actualizar las pruebas unitarias y E2E que fijan el comportamiento anterior: no se corrieron.

---

## Pendiente de recorrer

- **Con sesión iniciada:** ELO real en el resumen, crear y editar sesiones, publicar, perfil, sincronización. Hace falta una cuenta de prueba.
- **Nativo (Android/iOS):** recordatorios, donación con la tienda, calificar la app y la barra de gestos.
- **Partidas largas del Runner:** jefes, tienda, cómic y campamentos. La captura llega hasta el primer ejercicio y la salida.
