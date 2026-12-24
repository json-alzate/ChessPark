# Changelog — chessColate

Registro de versiones publicadas de **chessColate** (`com.jheison.chesscolate`).

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/)
y el versionado sigue [SemVer](https://semver.org/lang/es/) para `versionName`.

> **Convención de release (Play Store)**
> - `versionName` → versión visible (SemVer: `MAJOR.MINOR.PATCH`).
> - `versionCode` → entero incremental; **debe subir en cada subida** a Play Store.
> - Ambos se editan en
>   [`apps/chessColate/android/app/build.gradle`](../apps/chessColate/android/app/build.gradle).
> - Antes de compilar: `npm run android:sync` (build web + `cap sync android`),
>   luego abrir Android Studio y generar el AAB/APK firmado.

---

## [Sin publicar]

### Añadido
- **Topo: ajedrez a ciegas** (nueva tarjeta en Retos, pantalla `/topo`): el tablero está vacío y la IA te dicta la posición, responde
  «¿qué hay en c5?», «¿dónde estaba el rey blanco?», «piezas negras», «última jugada»… y contesta con la jugada del rival cuando dices la
  tuya («caballo f3», «Cf3», «torre toma g4», «enroque corto»; en español o inglés). Tocar una casilla pregunta qué hay. Sin límite: un
  ejercicio tras otro, preguntar no penaliza. Tiene **su propio ELO**, que empieza en 800 y decide **cuántas piezas** hay que retener
  (6 al principio, más a medida que subes). Voz opcional (leer en voz alta y **mantener pulsado para hablar**; requiere `npx cap sync` y
  permisos de micrófono nuevos en iOS/Android) e **IA local opcional** que se descarga una vez (~0,5–0,8 GB) para entender frases libres y
  responder con más naturalidad; todo lo que dice se comprueba contra el tablero.
- **Chess Runner: la primera zona (el Bosque) con niveles hechos a mano, al estilo de los mundos de Mario.** Cada nivel enseña una cosa,
  la pone a prueba y le da una vuelta, sin controles nuevos (sigue siendo un solo toque para saltar): `1:2` estrena los **tocones** (plataformas
  que se pisan; primero de regalo, luego sobre un vacío), `1:3` los **dos caminos** (arriba con galletas, abajo con saltos) y el primer
  **puente de tocones** sobre un barranco, `1:5` las **setas saltarinas** (doradas: al pasar por encima lanzan solas por encima de un
  barranco o hasta un tronco alto lleno de galletas), `1:6` lo combina en un **gran barranco**, el **campamento** (`1:7`) es de verdad un
  descanso y el jefe, **la Ardilla** (`1:8`), repasa el Bosque entero y acaba con piezas que tiran bellotas. Las galletas en el aire dibujan
  el camino. Cada tramo se midió con un banco de pruebas que juega con el motor real (todos se pueden pasar y la dificultad sube poco a poco).
- **Chess Runner: base de los niveles y primer nivel (`1:1`, Bosque, pieza colgada)**: cada punto del mapa pasa a ser un nivel de tres puertas (tramo con
  galletas y vacíos → piezas del ejercicio → ejercicio como llave). Nuevos vacíos en el suelo que se saltan con un salto normal (caer cuesta un corazón),
  la estrella en el segundo tramo y una bandera final con medalla de 1 a 3 estrellas y galletas. Se abre con `?nivel=1:1` o con el atajo de desarrollo
  de la barra y, sobre todo, **tocando el punto en el mapa de la pantalla inicial**, que ahora se desplaza y tiene flechas para ver las demás zonas y volver a jugar un nivel ya superado; la campaña de capítulos sigue igual. Al final de cada tramo el perrito llega a una **puerta** y se para ante ella; la primera vez, una cinemática explica que las puertas se abren resolviendo
  ejercicios. Los ejercicios de las puertas se piden **antes** (al ver el mapa y mientras se corre la puerta anterior), sin pantalla de «Buscando ejercicio». Los niveles son datos (`features/chess-runner/levels/`): un nivel nuevo es una definición nueva.
- **Catálogo de Partidas completo**: ya están los 22 campeones del mundo (de Steinitz a Gukesh, con los de FIDE 1999–2006), en orden
  cronológico de reinado. Antes solo había tres (Alekhine, Anand y Petrosian). No requiere versión nueva: el catálogo se descarga.
- **Ejercicios propios con PGN en el Pájaro Carpintero**: en la configuración del set, la pestaña «Mi PGN» deja elegir un archivo `.pgn`
  (o pegar el texto) con tus propios ejercicios y armar el set con ellos. La app lee el archivo al momento y enseña cuántos ejercicios entraron y,
  de los que no, cuál es y por qué; un ejercicio malo no impide el resto. Una ayuda explica la estructura del archivo y trae un ejemplo para copiar
  o descargar. Hasta 500 ejercicios por set; el ELO del perfil no se toca.
- **Método del Pájaro Carpintero** (menú Práctica y tarjeta en el inicio): armas un set fijo de
  ejercicios con tu rango de ELO, tus temas y el número de vueltas, y lo repites con menos tiempo
  en cada una. Cada vuelta te dice cuánto mejoraste en acierto y en velocidad, y el panel enseña
  los ejercicios que se te resisten. El progreso se guarda tras cada ejercicio: puedes salir y
  seguir cuando quieras. Solo hay un set a la vez y vive en el dispositivo.
- **Tablero redimensionable en escritorio**: arrastra el asa de la esquina inferior derecha del tablero
  para hacerlo más grande o más pequeño (también con las flechas del teclado; doble clic lo restablece).
  Vale para todos los tableros de práctica y se recuerda en el dispositivo. En móvil no cambia nada.
- **Chess Runner** (menú Práctica): antes de cada ejercicio, el perrito corre y salta las piezas del
  ejercicio con **un solo control, como el dinosaurio de Chrome: tocar la pantalla (o Espacio) para saltar**.
  Las piezas son las de tu set del tablero y cada una se mueve a su manera (la torre se desliza, el caballo salta
  en L, el alfil flota); dos toques seguidos hacen el **doble salto**. Es una **campaña de patrones tácticos**:
  veinte capítulos (pieza colgada, mate en 1, ataque doble, clavada, pincho, mate del pasillo, ataque a la descubierta,
  capturar al defensor, desviación, atracción, jaque doble, pieza atrapada, ataque por rayos X, mate árabe, mate de Anastasia,
  jugada intermedia, mate de Boden, mate del gancho, mate de la coz y mate en 2), cada uno con **cinco ejercicios del
  mismo patrón** y la dificultad subiendo, y un guardián al final. El perrito tiene **su propio ELO**, que sube y baja
  como el de ajedrez y con el que se elige cada ejercicio; al vencer al rey empieza otra ronda más difícil. La primera
  vez que entrenas un patrón sale una **lección** con un tablero pequeño y frases que explican la idea, qué mirar, qué
  se juega y cómo reconocerlo (y puedes repetir la jugada tú: «Pruébalo tú»); repasos del patrón que peor llevas; y una **historia sin letreros** (escenas con globos
  de dibujitos): el perrito persigue al Rey de las Sombras, que le ha robado el frasco de galletas doradas. Cada dos
  capítulos gana un **poder** (olfato, resorte, escudo…) que se explica al ganarlo y se ve en su aspecto. Las galletas
  se guardan y compran **pelajes** del perrito; cada carrera trae una **misión** corta que, cumplida, da tiempo extra
  para el ejercicio; hay **saltos perfectos**, una **estrella** que te hace imparable unos segundos, galletas con
  figuras distintas y un ritmo que se aprieta con el nivel. Tres corazones y tres ejercicios fallidos como máximo por
  partida, **récord de distancia**, días seguidos jugando y progreso guardados en el dispositivo. Al superar las piezas
  aparece el tablero con su reloj; **al resolver el ejercicio, confeti y la siguiente carrera arranca sola** (si fallas,
  se queda para que veas la solución o el patrón).
- **Reproductor de partidas en escritorio:** las flechas del teclado recorren la partida y Inicio y Fin saltan a
  los extremos.
- **Analítica para medir quién vuelve y qué usa** (ver [PLAN_MEDICION.md](./PLAN_MEDICION.md)): eventos `login` y
  `sign_up` (con `method`), embudo de donación (`donation_viewed` → `donation_started` → `donation_completed`) y
  *user properties* `signed_in`, `app_lang` y `elo_bucket` para segmentar los informes.

### Corregido
- **Chips sin aire:** desde el menú lateral fijo, las insignias, botones y campos de DaisyUI perdían el relleno y el
  borde (el `--border` del `ion-split-pane` pisaba el del tema). Vuelven a tener su aire en toda la app.
- **Descargas de ejercicios sin jsDelivr:** el reintento de una descarga que falla por red, tiempo o error del
  servidor va a un espejo (`raw.githubusercontent.com`) con el mismo archivo; con jsDelivr caído o colgado los
  ejercicios cargan igual (un 404 no consulta el espejo).
- **Descargas de ejercicios:** una descarga que no responde se abandona a los 8 s y se reintenta una vez; si
  todo un grupo de archivos falla por error del servidor, la búsqueda se corta en vez de encadenar esperas
  (antes la pantalla podía quedarse en «Creando sesión…» o «Buscando un ejercicio…» sin fin). Con el catálogo
  sin responder, el Chess Runner da el aviso a los ~17 s y la Racha a los ~32 s (antes 64 s y más de 2 min).
- **Temas sin traducción:** un tema de Lichess que no está en la lista de nombres ya no sale como etiqueta vacía.
- **Racha:** si falla la descarga del siguiente ejercicio, «Reintentar» lo vuelve a pedir y conserva la racha; antes la
  única salida era «Otra racha», que la daba por terminada.
- **Pájaro carpintero:** en la evolución, «100 %» y los tiempos de más de una hora se partían en dos líneas.
- **Sesiones con bloques:** si un bloque se quedaba sin ejercicios (un tema sin archivos a ese nivel o la red lenta), la pantalla
  dejaba el tablero del bloque anterior con el reloj corriendo y nunca se recuperaba. Ahora, al crear la sesión, un tema
  sorteado que no da ejercicios se cambia por otros; en la pantalla se espera la descarga con un aviso de carga y el reloj
  del bloque parado, y un bloque que sigue vacío se salta. Los ejercicios repetidos en una misma lista se descartan.
- **Almacenamiento:** los botones de papelera de cada tema y de cada archivo se anunciaban a los lectores de pantalla como
  «Borrar todo»; ahora dicen qué borran.
- **Teléfono apaisado:** el tablero de las pantallas de ejercicios ya no pasa del alto de la pantalla (antes era un cuadrado
  del ancho completo, mayor que la ventana, y había que desplazarse para verlo entero).
- **Accesibilidad:** los botones de solo icono (cerrar, salir, ajustes, estadísticas, girar el tablero, navegar la solución, guardar una
  sesión pública, color aleatorio, marcar leída, editar y borrar un recordatorio) ya tienen nombre para los lectores de pantalla; el campo de Chess960 está asociado a su
  etiqueta; y el idioma del documento (`lang`) sigue al de la app en vez de quedarse en inglés.
- **Legibilidad:** el texto de apoyo (pistas, notas, rótulos pequeños) pasa de 50 % a 60 % de opacidad: en el tema por defecto
  el contraste subía solo a 3,7:1 y ahora es de 4,8:1 (el mínimo recomendado es 4,5:1).
- **Donación en la web:** la pantalla ya no pide las ofertas a la tienda (fallaba con un aviso de error) y, al tocar un
  importe o «Restaurar compras», explica que las donaciones son de la app móvil, como ya hacía la ventana de donación.
- **Texto grande del sistema:** con el tamaño de letra al máximo, «Ingresar / Registrarse» pisaba la campana de recordatorios;
  ahora el rótulo pasa a dos líneas.
- **Arranque con sesión y mala conexión:** si al abrir la app con la sesión iniciada fallaba la lectura del perfil (sin red,
  Firestore caído), la pantalla se quedaba en «Cargando…» para siempre y los cambios de sesión posteriores dejaban de
  procesarse. Ahora el inicio se pinta en cuanto falla o pasados 6 s, lo que falte sigue cargando por detrás y se
  reintenta al volver la conexión.
- **Sesiones públicas sin conexión:** decía «No hay sesiones públicas disponibles» (Firestore responde vacío desde su caché);
  ahora avisa de que no pudo cargarlas y ofrece «Reintentar».
- **Sesión sin ejercicios:** si el catálogo no responde y no llega ni un ejercicio, la sesión avisa («No pudimos traer los
  ejercicios») y vuelve al inicio en vez de abrir un resumen vacío.
- **Ortografía:** «05:00 o 3 ejercicios» ya no lleva tilde en la «o».
- **Textos sin traducir:** los avisos de la donación (cargas, errores y agradecimiento), el aviso «Iniciando entrenamiento» y el
  diálogo de borrar una sesión del historial salían siempre en español; ahora siguen el idioma de la app.
- **Registro:** si te equivocabas en la confirmación de la contraseña y corregías la contraseña principal, el botón
  seguía bloqueado con «Las contraseñas no coinciden» hasta reescribir la confirmación; ahora coinciden en cuanto
  son iguales. El campo de confirmación también se pinta en rojo (antes seguía verde).

---

## [2.2.0] — 2026-10-13 · `versionCode 24`

### Añadido
- **Créditos y licencias** (Ajustes → Acerca de): autores y licencias de los sets de piezas, de los
  puzzles de Lichess y de la música del directo de YouTube. Es una pantalla pública
  (`/settings/credits`): su URL va en la descripción del canal.

### Corregido
- **Entrenamiento:** el bloque vence aunque se abra la solución con el reloj en 00:00; en las
  rutinas propias y públicas se arregló el ELO de arranque, el nombre en blanco y la hoja de bloque.
- **Tablero:** el diálogo de coronación y el arrastre ya no sobreviven al puzzle siguiente; el
  botón «Pedir una pista» muestra su ícono; ya no se vuelve atrás deslizando desde el borde en las
  pantallas con tablero.
- **Partidas:** el catálogo olvida un paquete borrado y el modo TV ya no se repite sin fin.
- **Chess960** con decimales, **hora vacía** en los recordatorios y **reintento de la Racha** tras un error.
- **Inicio de sesión:** el aviso de error ya no tapa el botón y el de contraseñas distintas se ve.
- Una ruta desconocida lleva a inicio; el modal de estadísticas usa breakpoints válidos; el
  confeti se dibuja por encima de los modales; textos que faltaban por traducir en inicio de
  bloque, historial, caballo y menú.

### Cambiado
- **Chess Runner: se empieza con Luna o con NG, un prólogo con historia, todas las piezas en la carrera y caer cuesta caro.** Al empezar se elige Luna o NG (la otra espera en su jaula del camino) y los ocho de la manada, Choco incluido, se compran con galletas. El prólogo cuenta la historia completa: el panadero y sus galletas, la tormenta, el Rey de las Sombras que se lo lleva junto al frasco, las jaulas y la huida de Luna y NG tras el rastro de galletas. Antes de cada puerta salen **todas** las piezas del ejercicio (antes solo algunas). Caer a un hueco es morir: se repite el tramo y cuesta 5 galletas. Las galletas son ahora el logo de ChessColate en pixel art.
- **Chess Runner: cuesta más liberar monstruos, los huecos asustan y las piezas tiran cosas.** Cada monstruo tiene su precio en la tienda (de 120 a 420 galletas) y cada nivel da un máximo de galletas (la bandera dice cuántas se guardaron de las que da); repasar da pocas. Los huecos del suelo son más anchos, vienen seguidos en los niveles avanzados y al caer el personaje se hunde en ellos. Ya no hay un personaje violeta tirando bellotas: tiran cosas las piezas de ajedrez, cada una lo suyo (piedritas, bala de cañón, herradura, rayo, joya, corona). En desarrollo hay un botón para borrar el progreso y probar como alguien nuevo.
- **Chess Runner: Choco corre como monstruo y el final de partida es más sencillo.** Choco ya no es el perrito de siempre: corre con su monstruo, como el resto de la manada. Al acabar una partida se ve el monstruo, cómo quedó (punto, ELO, resueltos y galletas), «Jugar otra vez» y «Volver al inicio», sin poderes, armario ni mapa repetido.
- **Chess Runner: pantalla inicial más limpia y tienda de monstruos.** El inicio lleva la barra de la app con el menú (como las demás pantallas) y ya no enseña los poderes, el armario de Choco ni la meta del día; el mapa ocupa el espacio libre de la pantalla (sus niveles se tocan sin rótulo que lo explique), los temas para repasar van en una fila y, junto a «Jugar», un botón abre la **tienda**, donde se ven los diez monstruos y se liberan con galletas (tocar a uno con candado en la barra de la manada también lleva a su ficha en la tienda).
- **Chess Runner: toda la manada en el estilo nuevo.** Romeo, Maryluna, Tony, Tormenta, Luna y NG se rehicieron como Nannukk, Zack, Kiana y Choco (monstruos minimalistas, cada uno con su exageración), y así corren en el juego; sus caritas del mapa se ajustaron a los diseños nuevos (también la de Choco).
- **Chess Runner: se empieza con un solo personaje y los demás se liberan con galletas.** Al empezar se elige uno de los ocho; los otros siete se liberan desde la pantalla inicial (barra con candados y sección «La manada que falta», con una hoja que enseña al personaje, su precio y cuántas galletas faltan). El precio sube con cada uno (150 a 900) y quien se libera recorre el mapa entero desde el principio. Luna y NG siguen liberándose en la historia, en sus jaulas, y el castillo sigue pidiendo a los ocho. Quien ya tenía partida conserva a los suyos; los que seguían en jaulas pasan a liberarse con galletas.
- **Inicio rediseñado, menos cargado**: las tarjetas de rutina ponen al animal como protagonista (duración y ELO arriba, nombre y una línea de apoyo abajo) y se tocan enteras;
  «Personalizado» y «Público» cuelgan justo bajo ellas. Racha, Pájaro carpintero y el reto de los 333 ejercicios (que ahora se llama «333», ya no «Survival») pasan a una sección
  «Retos» de filas compactas, lista para sumar más retos. El naranja queda para la acción principal.
- **Tiendas en la web**: los logos de Google Play y App Store van en el toolbar y abren la ficha de la app; mientras no esté publicada avisan «Próximamente». Se quita la tarjeta «Próximamente en móvil» del inicio en móvil (queda la de escritorio).
- **Tarjetas de rutina del menú**: sin botones de ojo ni de play ni panel «Qué entrenas»; toda la tarjeta se toca para empezar la sesión.
- Reorganización interna del código por funcionalidad y suite de pruebas ampliada (unitarias y
  E2E con Playwright). No cambia nada visible.

### Eliminado
- **Set de piezas Staunty**: su licencia (CC BY-NC-SA) no permite uso comercial y la app acepta
  donaciones. Quien lo tenía elegido vuelve a las piezas clásicas.

---

## [2.1.0] — 2026-10-08 · `versionCode 23`

### Añadido
- **Personalizar la apariencia** (Ajustes y onboarding): estilo de piezas (11 sets), color
  del tablero (12) y **tema de toda la app** (los 35 de DaisyUI). Se guarda en el dispositivo
  y en la cuenta. Piezas y tableros adicionales tomados de Lichess — ver
  [CREDITOS_PIEZAS.md](CREDITOS_PIEZAS.md).
- **Jaque resaltado**: la casilla del rey en jaque se pinta de rojo, como en chess.com.
- **El ELO sube con animación** al terminar una rutina y en el historial, con un ícono de
  gráfico en lugar del «+».
- **Análisis de partidas** de chess.com y lichess, calculado en el dispositivo: estadísticas,
  mapa de actividad, aperturas (con práctica de puzzles por apertura), lista de tus partidas
  y reproductor con info de jugadores, ritmo y tiempo por jugada.
- **Reproductor de partidas y modo TV** con catálogo de campeones del mundo; mapa de calor de
  por dónde se movió una pieza y valoración del 1 al 10 de cada pieza con Stockfish.
- **Modo Racha** con dificultad creciente y récord personal. Los récords del Reto 333 y de
  la Racha se **sincronizan con la cuenta**.
- **Recordatorios de entrenamiento**: diario y manuales por día (solo apps nativas).
- **Invitación a calificar la app** tras una buena rutina, y fila para calificar en Ajustes.
- **Almacenamiento**: pantalla para ver y borrar los puzzles descargados.

### Cambiado
- **Ajustes reordenado**: Notificaciones, Apariencia, Idioma, Apoya la app y Almacenamiento.
- Menú con etiquetas de grupo y vocabulario de «sesiones» y «ejercicios»; tarjetas de rutina
  con panel «Qué entrenas».
- El onboarding incluye un paso para elegir piezas, tablero y tema.
- El tema ya no está fijo en cada página: vive en `<html>` y cubre también modales y menús.

---

## [2.0.5] — 2026-07-14 · `versionCode 22`

### Añadido
- **Observabilidad (Firebase Analytics + Crashlytics)**: la app registra ahora los
  errores/crashes de producción y las métricas de uso, todo detrás de una fachada
  única (`AnalyticsService`) y un `ErrorHandler` global. Disponible en **Android y Web**
  (iOS pendiente).
- **Seguimiento de pantallas** (`screen_view`) con nombres legibles, y asociación de
  eventos y errores al usuario (UID de Firebase) tras iniciar sesión.
- **Eventos de negocio**: inicio de rutinas (por defecto, infinity, Reto 333,
  personalizadas y públicas), puzzles iniciados y resueltos/fallados, fin del Reto 333,
  coordenadas, recorrido del caballo, visor de Ajedrez 960, creación/edición de rutinas,
  guardado de rutinas públicas, cambio de idioma y donaciones completadas.

### Notas
- Analytics y Crashlytics se activan **solo en producción** (flags por entorno).
- Pendiente tras este release: activar **iOS** y registrar las **dimensiones
  personalizadas** en GA4 — ver [PENDIENTES.md](PENDIENTES.md).

---

## [2.0.4] — 2026-07-06 · `versionCode 21`

### Añadido
- **Onboarding narrativo y jugable**: primer contacto guiado con un mate en 1 jugable
  y un mate en 2 guiado, para que la persona logre un primer éxito real desde el inicio.
- **Récord de racha** en la tarjeta del Reto 333.
- Detalle de bloques **clickeable** y **slider de rutina recomendada** en el menú de entrenamiento.

### Cambiado
- **Rediseño del menú de entrenamiento** con tarjetas de bloques; se recomienda la rutina de 10'.
- **Rediseño de las tarjetas del home**: entrenamiento continuo (hero vertical),
  Reto 333 y donación (card compacta horizontal).
- Menú de rutinas **minimalista** en la vista de plan terminado, con animalitos como identificador.
- **Reto 333 internacionalizado** (todos los textos).
- Mejoras de UX en selección de idioma, menú de entrenamiento y onboarding.
- Skeletons del menú ajustados a las tarjetas reales.

> _En preparación (aún no incluido en esta versión):_ notificaciones locales para recordar
> entrenar a la hora habitual — ver [NOTIFICACIONES_ENTRENAMIENTO.md](features/NOTIFICACIONES_ENTRENAMIENTO.md).

---

## [2.0.3] — 2026-06-16 · `versionCode 20`

### Añadido
- **Plataforma iOS** con Firebase Auth + Google Sign-In.
- **Página de ajustes** y terminología de entrenamiento unificada.
- Menú lateral reorganizado por grupos lógicos.
- Persistencia del **idioma del invitado** (localStorage).
- SplashScreen API de Android 12 con icono animado.
- Extensión de Chrome (**chess-extension**): entrenamiento por bloques de tiempo,
  ELO por puzzle, modo popup y mejoras de UI.

### Cambiado
- Donación simplificada.
- Home fluido en 1024px con escalado lg/xl.
- RevenueCat se inicializa en segundo plano para no bloquear el splash.
- Fechas relativas del historial de rutinas traducidas; Reto 333 excluido del historial.
- Mejor UX en la creación de bloques de rutinas personalizadas.

### Corregido
- Sincronización de puzzles: se evitan callbacks async obsoletos que desincronizaban el estado.
- Filtro de peticiones contra un manifiesto de combinaciones válidas.
- Estado de récord empatado en los resultados de coordenadas.
- Claves i18n faltantes y ruta de traducción rota.
- Skeletons del home mobile ajustados al tamaño del contenido.
- Safe areas en modales y navbar/menús laterales de iOS.

---

## [2.0.0 – 2.0.2] — 2026-05 (históricos)

- Base 2.0 de chessColate tras la migración del proyecto.
- Correcciones de safe area en iOS (navbar, menús laterales y modales).

> Nota: los `versionCode` de estas versiones no quedaron registrados de forma
> consistente en `build.gradle` (saltó de `2.0.0`/`code 18` a `2.0.3`/`code 20`).
> A partir de la 2.0.3 el `versionCode` se lleva de forma incremental y trazable.
