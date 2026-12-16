# 0001 - Orden del menú lateral

- Fecha: 2026-06-16
- Estado: Aceptada
- Área: Navegación / Information Architecture

## Contexto

El menú lateral izquierdo (`side-menu`) de ChessColate listaba sus opciones sin
un orden lógico: los mini-juegos de entrenamiento (Coordenadas, Recorrido del
caballo, Chess960) estaban intercalados con los planes de puzzles (Públicos,
Personalizados, Historial), y opciones administrativas como Ajustes y Donar
quedaban dispersas. El usuario no podía formar un modelo mental claro de la app
a partir del menú.

## Decisión

Reorganizar `menuOptions` en **cuatro grupos lógicos**, separados visualmente
con un `divider`:

1. **Inicio**
   - Home
2. **Planes de puzzles** (núcleo de la app — flujo descubrir → crear → revisar)
   - Planes públicos
   - Planes personalizados
   - Historial de planes
3. **Ejercicios de entrenamiento**
   - Coordenadas
   - Recorrido del caballo
   - Chess960
4. **App y cuenta**
   - Ajustes
   - Donar (solo en plataformas nativas)

Implementación: se añadió la propiedad opcional `divider?: boolean` a la
interfaz `MenuOption`. Marca el inicio de un grupo y el template renderiza un
separador encima de esa opción.

## Razón

- **Los planes de puzzles son el núcleo de la app**, por eso van inmediatamente
  después de Home, en la posición de mayor visibilidad.
- Dentro de los planes, el orden sigue el **flujo natural de uso**:
  descubrir (públicos) → crear (personalizados) → revisar (historial).
- Los **ejercicios sueltos** se agrupan entre sí para no competir con el
  contenido principal.
- **Ajustes y Donar** son administrativos/secundarios → al final, que es donde
  el usuario espera encontrarlos.
- Los separadores dan jerarquía visual sin necesidad de etiquetas de sección,
  manteniendo el menú limpio.

## Referencias

- `apps/chessColate/src/app/app.component.ts` — array `menuOptions` e interfaz `MenuOption`
- `apps/chessColate/src/app/app.component.html` — render del `@for` con `divider`
- `docs/STYLE_GUIDE.md` — sección "Navegación / Menú lateral"

## Revisión 2026-10-06

El orden de grupos se mantiene, con estos cambios:

- **Etiquetas de grupo**: cada grupo muestra un título pequeño (`section`).
  Entrenar · Estudio · Práctica · App y cuenta.
- **Nombres**: "Rutinas" pasa a "Sesiones" (ver [GUIA_DE_TONO.md](../GUIA_DE_TONO.md)).
  "Análisis de mis partidas" va primero en Estudio para darle más peso, y
  "Partidas históricas" queda debajo.
- **Práctica** agrupa Racha con los modos de ejercicios. Antes Racha iba suelta
  dentro del grupo de ejercicios, y "Estudio" no estaba documentado.

Las decisiones de grupo anteriores siguen vigentes; esta revisión solo añade
etiquetas y renombra.

## Revisión 2026-10-14

**Pájaro carpintero** se añade al grupo **Práctica**, justo después de Racha: son los dos
modos de ejercicios con marca propia y comparten tarjeta en el inicio. **Chess Runner** va a continuación:
también es un modo de ejercicios suelto, con su propio contador de sesión.

## Revisión 2026-12-15

El orden de los grupos no cambia (Inicio · Entrenar · Estudio · Retos · App y cuenta). Cambia el nombre de un grupo y lo que
contiene, para que **el menú y el inicio usen los mismos grupos** (auditoría UX de diciembre, `docs/AUDITORIA_UX_2026-12.md` §7, Fase 2):

- **«Práctica» pasa a «Retos»** (`MENU.sections.challenges`), el mismo nombre que la sección del inicio. Antes el inicio decía
  «Retos» y el menú «Práctica», con contenidos distintos.
- **Retos** lleva todos los modos sueltos, en este orden: Racha · Pájaro carpintero · Chess Runner · **Reto 333** · **Topo** ·
  Coordenadas · Recorrido del caballo · Chess960. Topo y el Reto 333 no estaban en el menú; Coordenadas, Caballo y Chess960
  no estaban en el inicio (ahora sí, como filas de «Retos»).
- Estudio se queda antes que Retos: así «Análisis de mis partidas» conserva el peso que le dio la revisión de octubre, y
  Retos, que es el grupo más largo, queda abajo, junto a lo administrativo.
- **Las opciones son enlaces de verdad** (`routerLink`, con `routerLinkActive` marcando la pantalla actual): antes eran
  `<a (click)>` sin `href` y no se llegaba a ellas con el teclado. El Reto 333 no tiene pantalla propia: su opción lleva
  `action: 'reto333'` en vez de `route` y se pinta como botón (arranca el reto, como la fila del inicio).
- **«Cerrar sesión»** deja de ir en rojo y pide confirmación; también está en Ajustes (`LogoutConfirmService`).
