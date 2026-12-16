# Guía de Estilos UI/UX - ChessColate

Esta guía define los estándares de diseño y estructura para la aplicación ChessColate, asegurando consistencia visual y una experiencia de usuario coherente en toda la aplicación.

## 📋 Tabla de Contenidos

1. [Tema y Configuración](#tema-y-configuración)
2. [Estructura de Páginas](#estructura-de-páginas)
3. [Tipografía](#tipografía)
4. [Colores](#colores)
5. [Componentes DaisyUI](#componentes-daisyui)
6. [Componentes Ionic](#componentes-ionic)
7. [Espaciado y Layout](#espaciado-y-layout)
8. [Estados y Feedback](#estados-y-feedback)
9. [Responsive Design](#responsive-design)
10. [Navegación / Menú lateral](#navegación--menú-lateral)
11. [Estilo con alma de juego](#-estilo-con-alma-de-juego)

---

## 🎨 Tema y Configuración

### Tema: Halloween por defecto, elegible por el usuario

La aplicación utiliza **DaisyUI** y arranca con el tema **Halloween**. El usuario puede
cambiarlo en Ajustes → Apariencia por cualquiera de los temas de `APP_THEMES`
(`libs/models/src/lib/ui.model.ts`).

El tema vive en `<html data-theme="...">` (lo pone `AppearanceService`), así que **las páginas
y los modales ya no llevan `data-theme`**: un `data-theme="halloween"` fijo en un contenedor
lo dejaría sin cambiar de tema.

```html
<div class="main-container">
  <!-- Contenido de la página -->
</div>
```

**Regla importante:** usa siempre colores semánticos de DaisyUI (`bg-base-100`, `text-primary`,
`border-base-content/10`…). Un color fijo (`bg-white`, `#bf811c`) se vería mal en el resto de temas. Compruébalo con el tema `light`
(localStorage `chessColate_theme`).

---

## 📄 Estructura de Páginas

### Estructura Base de una Página

Todas las páginas deben seguir esta estructura base:

```html
<ion-content [fullscreen]="true">
  <div class="main-container">
    
    <!-- Navbar (si aplica) -->
    <app-navbar></app-navbar>
    
    <!-- Contenido principal -->
    <div class="container mx-auto px-4 py-6">
      <!-- Título principal de la página -->
      <h2 class="text-2xl font-bold mb-4">
        Título de la Página
      </h2>
      
      <!-- Contenido de la página -->
    </div>
    
  </div>
</ion-content>
```

### Componentes de Página

1. **Navbar**: Debe estar presente en todas las páginas principales (excepto modales)
2. **Contenedor principal**: Usar `main-container` (el tema lo pone `<html>`)
3. **Contenedor de contenido**: Usar `container mx-auto px-4 py-6` para el contenido principal

### Superficies: fondo de página y tarjetas

El fondo de **toda** página es `main-container` (`bg-base-200`) y las tarjetas, listas y paneles van
encima con `bg-base-100` (+ `border border-base-content/10` si hace falta separarlas). No envuelvas una
página en `min-h-screen bg-base-100`: el fondo salta de tono al navegar entre pantallas y los paneles
`bg-base-200/40` quedan casi invisibles. Un panel dentro de otra tarjeta sí puede ser `bg-base-200/40`
(queda "hundido"). El aire entre el navbar y el breadcrumb es el mismo en todas las pantallas
(`pt-2`, sin `py-8`): en móvil cada píxel de alto cuenta.

En pruebas E2E no se localizan elementos por clases de color (`bg-base-100`…): son decoración y
cambian con el diseño; usa la estructura (`section.grid-cols-2 > div`) o el texto.

---

## ✍️ Tipografía

### Jerarquía de Títulos

#### Título Principal de Página (H2)
- **Clase**: `text-2xl font-bold mb-4`
- **Uso**: Título principal de cada página
- **Ejemplo**:
```html
<h2 class="text-2xl font-bold mb-4">
  Rutinas de entrenamiento
</h2>
```

#### Título de Sección (H3)
- **Clase**: `text-xl font-semibold mb-2`
- **Uso**: Títulos de secciones dentro de una página
- **Ejemplo**:
```html
<h3 class="text-xl font-semibold mb-2">
  Estadísticas
</h3>
```

#### Subtítulo (H4)
- **Clase**: `text-lg font-bold mb-1` o `text-lg mb-1 font-bold`
- **Uso**: Subtítulos y etiquetas de secciones menores
- **Ejemplo**:
```html
<h4 class="text-lg mb-1 font-bold">
  Rutinas de entrenamiento
</h4>
```

#### Título de Card/Item (H6)
- **Clase**: `text-sm text-base-content/70`
- **Uso**: Etiquetas descriptivas en cards o elementos informativos
- **Ejemplo**:
```html
<h6 class="text-sm text-base-content/70">Elo total:</h6>
```

#### Números Destacados (H1)
- **Clase**: `text-4xl font-bold`
- **Uso**: Valores numéricos importantes (como ELO total)
- **Ejemplo**:
```html
<h1 class="text-4xl font-bold">{{ eloTotal }}</h1>
```

### Texto de Contenido

- **Texto normal**: Sin clases específicas, usa el estilo por defecto del tema
- **Texto secundario**: `text-base-content/70` para texto con menor énfasis
- **Texto pequeño**: `text-sm` para información adicional

---

## 🎨 Colores

### Color Principal: ELO Rating

Toda cifra de ELO (texto, insignias y gráficas) va en **un solo token: `--cc-elo`** (`global.scss`). Es el dorado
`#e8a857` en los temas oscuros y uno más oscuro (`#a0660f`) en los claros, para que se lea sobre blanco; el texto que
va encima de un fondo de ELO usa `--cc-elo-content`. No uses `#bf811c`, `text-primary` ni `text-warning` para un ELO.

1. **En texto**:
```html
<span class="font-bold text-[var(--cc-elo)]">1500</span>
```

2. **En insignias**:
```html
<span class="badge border-0 bg-[var(--cc-elo)] font-bold text-[var(--cc-elo-content)]">1500</span>
```
En una librería (`libs/*`), con estilo en línea: `style="background-color: var(--cc-elo); color: var(--cc-elo-content)"`.

3. **En gráficas (Chart.js)**: un `<canvas>` no entiende clases. Los colores salen del tema activo con
`themeColor('--cc-elo', alfa)` de `core/app/theme-colors.ts` (lo mismo para ejes y rejilla:
`themeColor('--color-base-content', 0.7)`), nunca un hex fijo ni `white`.

4. **ELO provisional** («1500?», sesión aún sin jugar): se enseña **una sola vez** (junto al título «Sesiones» del inicio),
no repetido en cada tarjeta.

### Colores del Tema Halloween

La aplicación utiliza los colores del tema Halloween de DaisyUI:
- **Primary**: Color primario del tema (naranja/dorado)
- **Base-100**: Fondo de cards y elementos elevados
- **Base-200**: Fondo secundario
- **Base-content**: Color del texto principal

### Clases de Color DaisyUI

- `btn-primary`: Botones principales
- `btn-info`: Botones informativos
- `bg-base-100`: Fondo de cards
- `bg-base-200`: Fondo secundario
- `text-base-content`: Texto principal
- `text-base-content/70`: Texto secundario (70% opacidad)
- `text-base-content/60`: Texto de apoyo (pistas, notas, rótulos pequeños). Es lo más tenue que se admite en **texto**: en el
  tema por defecto da un contraste de 4,8:1 y `/50` se quedaba en 3,7:1, por debajo del mínimo AA (4,5:1).
- `text-base-content/40` y `/30`: solo para iconos decorativos y estados deshabilitados, nunca para texto que haya que leer.

---

## 🧩 Componentes DaisyUI

### Botones

#### Botón Principal
```html
<button class="btn btn-primary btn-lg w-full">
  Texto del botón
</button>
```

#### Botón Secundario
```html
<button class="btn btn-ghost btn-block">
  Texto del botón
</button>
```

#### Botón Pequeño
```html
<button class="btn btn-sm btn-soft btn-info">
  Texto del botón
</button>
```

#### Variantes de Botones
- `btn-primary`: Botón principal
- `btn-info`: Botón informativo
- `btn-ghost`: Botón sin fondo
- `btn-soft`: Botón con estilo suave
- `btn-sm`: Tamaño pequeño
- `btn-lg`: Tamaño grande
- `btn-block`: Ancho completo
- `w-full`: Ancho completo (clase Tailwind)

#### Excepción: Botones OAuth (Google)
Los botones de inicio de sesión con proveedores externos (ej. Google) pueden usar estilos personalizados para cumplir con las guías de marca del proveedor. Ejemplo:
```html
<button class="btn btn-lg bg-white text-black border-[#e5e5e5]">
  <!-- Logo del proveedor -->
  Ingresar con Google
</button>
```

### Cards

#### Card Básica
```html
<div class="card bg-base-100 shadow-sm">
  <div class="card-body">
    <!-- Contenido -->
  </div>
</div>
```

#### Card con Título
```html
<div class="card bg-base-100 shadow-sm">
  <div class="card-body">
    <h2 class="card-title">Título de la Card</h2>
    <p>Contenido de la card</p>
  </div>
</div>
```

### Badges

#### Badge Estándar
```html
<div class="badge badge-primary">Texto</div>
```

#### Badge Grande
```html
<div class="badge badge-lg badge-primary">1500</div>
```

#### Badge Neutral
```html
<div class="badge badge-neutral">5</div>
```

### Collapse (Acordeones)

```html
<div class="collapse collapse-arrow bg-base-200">
  <input type="checkbox" [checked]="true" />
  <div class="collapse-title text-xl font-medium">
    Título del acordeón
  </div>
  <div class="collapse-content">
    Contenido del acordeón
  </div>
</div>
```

### Tabs

Las pestañas de sección (Análisis, reproductor de partidas, Apariencia, Planes públicos) usan **`cc-tabs`**, un
control segmentado definido en `global.scss`: una pista con borde (`bg-base-100`) con las opciones dentro; la activa va
en `btn-primary` con sombra y las demás en `btn-ghost`. Los botones llevan `btn btn-sm` (el CSS les da alto táctil de
2,5 rem y reparte el ancho) y el contenedor `role="tablist"`, cada botón `role="tab"` y `aria-selected`.

```html
<div class="cc-tabs mb-3" role="tablist">
  <button type="button" role="tab" class="btn btn-sm"
    [class.btn-primary]="active === 'a'" [class.btn-ghost]="active !== 'a'"
    [attr.aria-selected]="active === 'a'" (click)="active = 'a'">Tab A</button>
  <button type="button" role="tab" class="btn btn-sm"
    [class.btn-primary]="active === 'b'" [class.btn-ghost]="active !== 'b'"
    [attr.aria-selected]="active === 'b'" (click)="active = 'b'">Tab B</button>
</div>
```

No uses `join` para pestañas: es para grupos de opciones (plataforma, tamaño, color), donde no se cambia de vista.
Las sub-pestañas con subrayado (filtros dentro de una pestaña) siguen siendo `border-b` + botón con borde inferior, también
con `role="tablist"`/`role="tab"`/`aria-selected` y 44 px de alto en móvil. `tabs-boxed` es de DaisyUI 4 y ya no existe: no lo uses.
Los botones que filtran o activan algo sin cambiar de vista (Mejores/Peores, ritmos, «Automático») llevan `aria-pressed`.

### Loading/Skeleton

```html
<!-- Spinner de carga -->
<span class="loading loading-spinner loading-sm"></span>

<!-- Skeleton -->
<div class="skeleton h-8 w-3/4"></div>
```

### Navbar

La navbar debe seguir esta estructura:

```html
<div class="navbar">
  <div class="navbar-start">
    <!-- Contenido izquierdo -->
  </div>
  <div class="navbar-end">
    <!-- Contenido derecho -->
  </div>
</div>
```

---

## 📱 Componentes Ionic

### Ion-Content

Todas las páginas deben usar `ion-content` con `[fullscreen]="true"`:

```html
<ion-content [fullscreen]="true">
  <!-- Contenido -->
</ion-content>
```

### Ion-Footer

Para botones fijos en mobile:

```html
<ion-footer class="md:hidden">
  <ion-toolbar>
    <button class="btn btn-primary btn-lg w-full">
      Acción
    </button>
  </ion-toolbar>
</ion-footer>
```

---

## 📐 Espaciado y Layout

### Padding y Márgenes

- **Padding de página**: `p-2` o `px-4 py-6` según el caso
- **Espaciado entre secciones**: `space-y-6` o `mb-4`, `mb-6`
- **Gap en flex**: `gap-1`, `gap-2`, `gap-4` según necesidad

### Contenedores

#### Contenedor Principal
```html
<div class="container mx-auto px-4 py-6">
  <!-- Contenido -->
</div>
```

#### Contenedor con Padding Simple
```html
<div class="p-2">
  <!-- Contenido -->
</div>
```

### Grids

#### Grid Responsive
```html
<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
  <!-- Items -->
</div>
```

### Flexbox

#### Flex Row
```html
<div class="flex flex-row gap-1">
  <!-- Items -->
</div>
```

#### Flex Column
```html
<div class="flex flex-col space-y-4">
  <!-- Items -->
</div>
```

#### Flex con Justificación
```html
<div class="flex items-center justify-between">
  <!-- Items -->
</div>
```

---

## 🔄 Estados y Feedback

### Estados de Carga

#### Loading Spinner
```html
<div class="flex items-center gap-2">
  <span class="loading loading-spinner loading-sm"></span>
  <span class="text-sm text-gray-500">Cargando...</span>
</div>
```

#### Skeleton Loading
```html
<div class="space-y-6">
  <div class="skeleton h-8 w-3/4"></div>
  <div class="skeleton h-12 w-full"></div>
</div>
```

### Estados de Botones

#### Botón Deshabilitado
```html
<button class="btn btn-primary" [disabled]="!isValid">
  Acción
</button>
```

### Indicadores Visuales

#### Badge con Indicador
```html
<div class="indicator">
  <svg><!-- Icono --></svg>
  <span class="badge badge-xs badge-primary indicator-item"></span>
</div>
```

---

## 📱 Responsive Design

### Breakpoints de Tailwind

- **sm**: 640px
- **md**: 768px
- **lg**: 1024px
- **xl**: 1280px

### Ejemplos de Uso

#### Ocultar en Mobile
```html
<div class="hidden md:block">
  <!-- Contenido solo visible en desktop -->
</div>
```

#### Ocultar en Desktop
```html
<div class="md:hidden">
  <!-- Contenido solo visible en mobile -->
</div>
```

#### Grid Responsive
```html
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  <!-- Items -->
</div>
```

---

## 📝 Ejemplos Completos

### Ejemplo: Página con Título y Cards

```html
<ion-content [fullscreen]="true">
  <div class="main-container">
    
    <app-navbar></app-navbar>
    
    <div class="container mx-auto px-4 py-6">
      
      <!-- Título principal -->
      <h2 class="text-2xl font-bold mb-4">
        Título de la Página
      </h2>
      
      <!-- Sección -->
      <div class="space-y-4">
        <h3 class="text-xl font-semibold mb-2">
          Sección
        </h3>
        
        <!-- Card -->
        <div class="card bg-base-100 shadow-sm">
          <div class="card-body">
            <h6 class="text-sm text-base-content/70">Elo total:</h6>
            <h1 class="text-4xl font-bold text-[var(--cc-elo)]">1500</h1>
          </div>
        </div>
      </div>
      
    </div>
  </div>
</ion-content>
```

### Ejemplo: Card con ELO

```html
<div class="card bg-base-100 shadow-sm">
  <div class="card-body">
    <div class="flex items-center justify-between">
      <div>
        <h6 class="text-sm text-base-content/70">Elo total:</h6>
        <h1 class="text-4xl font-bold text-[var(--cc-elo)]">{{ eloTotal }}</h1>
      </div>
      <div class="avatar">
        <div class="w-16 rounded">
          <img src="..." alt="..." />
        </div>
      </div>
    </div>
  </div>
</div>
```

### Ejemplo: Botones de Acción

```html
<div class="p-2">
  <div class="flex flex-row gap-1 mt-2 mb-2">
    <button class="btn btn-sm btn-soft btn-info">
      Acción 1
    </button>
    <button class="btn btn-sm btn-soft btn-info flex-1 min-w-0">
      Acción 2
    </button>
  </div>
</div>
```

---

## 🖥️ Escritorio: ancho estándar de las páginas

En móvil cada página llena el ancho con su contenedor de siempre. En escritorio (≥1024 px) el contenido se
centra con **uno de tres anchos**, según el tipo de pantalla (clases en `global.scss`):

| Tipo de pantalla | Clase | Ancho | Ejemplos |
|---|---|---|---|
| Listas, ajustes, historiales, resúmenes | `cc-page` | 64rem (1024 px) | Ajustes, Almacenamiento, Partidas, Historial, Sesiones públicas, Pájaro carpintero |
| Lectura y formularios de un paso | `cc-page cc-page--narrow` | 48rem (768 px) | Privacidad, Créditos, Donar, Recordatorios, Análisis, Crear sesión |
| Tablero + panel | `cc-board-layout` + `cc-board-panel` | tablero + 360 px | Reproductor de partidas (y el mismo patrón en Entrenamiento, Racha…) |

- `cc-page` va en el contenedor de la página (junto a `container mx-auto px-4 …`) o en su envoltorio
  interior. No pongas `lg:max-w-3xl`, `lg:max-w-4xl` ni anchos a mano: si una pantalla nueva no encaja en
  ninguno de los tres, primero se discute el estándar.
- Lo que es una lista de tarjetas o de secciones pasa a **dos columnas** en escritorio: `cc-page-grid`
  (si la lista ya tenía su propio espaciado en móvil, `lg:grid lg:grid-cols-2 lg:items-start lg:gap-3`).
  Ajustes reparte sus secciones en dos columnas fijas (apariencia a la izquierda, el resto a la derecha).
- El fin es que en una ventana de 1440×900 la pantalla quepa sin desplazarse siempre que se pueda, y que
  no quede media pantalla vacía a los lados.
- El `pb-16` del móvil (barra de gestos) se reduce solo a 2rem en escritorio cuando el contenedor lleva `cc-page`.
- Con ratón no se pinta la barra de scroll de 1 px que Ionic deja en modo iOS (`global.scss`).

---

## ♟️ Pantallas con tablero

En escritorio la columna del tablero lleva la clase `cc-board-column` (y `cc-board-column--compact`
si hay título y ajustes encima), es `relative` y contiene `<app-board-resize-handle>`: así el usuario
puede cambiar su tamaño y la preferencia es la misma en todas. No fijes el ancho del tablero a mano con
`lg:w-[…]`. Detalle y pasos para una pantalla nueva en
[`implementado/TABLERO_REDIMENSIONABLE_FLOW.md`](implementado/TABLERO_REDIMENSIONABLE_FLOW.md).

Si lo que va encima o debajo del tablero (nombres de los jugadores, por ejemplo) está dentro de la columna,
el asa va en un envoltorio `relative` que contiene solo el tablero, para que quede en su esquina.

Botones bajo un tablero (avanzar, retroceder, girar): **44 px** como mínimo en móvil (`size-11`), con
iconos `text-2xl`; en escritorio pueden bajar a `lg:size-9`.

**Opciones del tablero** (`<app-board-options-button>`, icono `options-outline`, «Opciones del tablero»): abre
un modal con las piezas y el color del tablero (`app-appearance-picker`, con tablero de muestra) y el
interruptor global **Sonido**. Hoja inferior en el móvil, diálogo centrado en escritorio; los cambios se ven
al momento en el tablero de atrás. Regla de colocación:

- **Va en la fila bajo el tablero, junto a girar**, con su mismo tamaño y forma (`square` si girar es
  `btn-square`). Nunca en la barra superior.
- Con `lib-board-puzzle` (sesión, Reto 333, Racha, Pájaro carpintero) se proyecta en su fila de controles:
  `<app-board-options-button boardControls square />` dentro de `<lib-board-puzzle>`.
- Sin botón de girar (inicio, Topo, Coordenadas, Recorrido del caballo): en esa misma zona bajo el tablero,
  alineado a la derecha (en Coordenadas, a la derecha del reloj).
- El engranaje de un modo (Coordenadas, Caballo, Topo) es solo para las reglas del modo; piezas, tablero y
  sonido van siempre en este botón. El Chess Runner no lo lleva (tiene su pausa con volumen).

### Tamaño táctil y accesibilidad

- **44 px en móvil** para todo lo que se toca. Botón de solo icono: `btn btn-circle size-11 lg:size-9` (o `btn-square`),
  con `aria-label` y el icono con `aria-hidden="true"`. Botón pequeño con texto (`btn-xs`/`btn-sm`: filtros, «Editar»,
  «Sí/No»): añade `cc-tap` (`global.scss`), que le da 44 px de alto por debajo de 1024 px y lo deja como estaba con ratón.
- **Texto**: nada por debajo de `text-xs` (12 px) ni de `text-base-content/60`. `text-[10px]`/`text-[11px]` y
  `opacity-40`/`/50` en texto no se usan (`.cc-stat-label` ya es de 12 px).
- **Navegar es un enlace**: migas y menú con `routerLink` (no `<a (click)>`). Lo que hace algo es un
  `<button type="button">`; una tarjeta entera que se toca también (o `role="button"` + `tabindex="0"` + Enter/Espacio).
- Una tarjeta que lleva una acción la hace al tocarla entera, no solo su botón pequeño (Partidas: toda la tarjeta descarga).

Si la pantalla lleva **título encima del tablero** (Coordenadas, Recorrido del caballo, Chess960), el
contenedor lleva `cc-board-page` y el bloque del título `cc-board-page-header`: en escritorio el contenedor
mide lo que tablero + panel y el título queda alineado con el borde del tablero aunque se agrande con el asa.

### Barra superior de las pantallas de juego

Las pantallas a pantalla completa (Entrenamiento, Racha, Topo, Pájaro carpintero, Chess Runner, reproductor de
partidas) llevan su propia barra en vez de `app-navbar`. Reglas:

- A la izquierda, qué es la pantalla (el título del bloque, «Entrenamiento continuo», los jugadores…): la barra
  nunca queda vacía.
- Salir: botón con la ✕ y la clase `cc-exit-btn`; en escritorio lleva la palabra al lado
  (`<span class="hidden lg:inline">{{ 'APP.components.exit' | transloco }}</span>`). Una ✕ suelta en la esquina
  de una barra ancha no se entiende.
- Volver (el reproductor): flecha y, en escritorio, «Volver» (`COMMON.actions.back`).

### Diálogos de confirmación

Los `ion-alert` (AlertController) salen con la apariencia de DaisyUI sin hacer nada: `global.scss` los pinta como
una `modal-box` (tarjeta del tema, título en negrita, cancelar en ghost, la acción en primario y
`role: 'destructive'` en rojo). No les pases `cssClass` para cambiar colores ni uses `mode`.

### Lista de jugadas de una partida

En el móvil es una tira que se desplaza de lado. En escritorio es una tabla como la de chess.com: número,
jugada de blancas y de negras con la figura de la pieza (♘f3, sin letras que dependan del idioma) y, a la
derecha, el tiempo de cada jugada con su barra (`moveRows`/`figurineMove` en `games.util.ts`).

---

## 🧭 Navegación / Menú lateral

El menú lateral izquierdo (`side-menu`) se define en
`apps/chessColate/src/app/app.component.ts` mediante el array `menuOptions`.

### Menú fijo en escritorio, contraíble y sin desplazarse

- Por debajo de 1280 px el menú es un cajón tras la hamburguesa. **Desde 1280 px se queda fijo a la izquierda**
  (`ion-split-pane`, `core/app/split-pane.util.ts`), salvo en las pantallas de juego a pantalla completa (sesión, Racha,
  Topo, Pájaro carpintero, Chess Runner y reproductor de una partida), que no lo muestran: ahí manda el tablero y se sale
  con la ✕ de la barra del juego. Con el menú fijo, la barra superior oculta la hamburguesa, «Iniciar sesión» y el avatar
  (`cc-menu-toggle`, `cc-hide-with-pane`): ya están en el menú, cuya cabecera abre el perfil.
- **Contraíble a solo iconos** (como la web de Gemini): el botón del pie lo deja en una franja de 68 px; el nombre de
  cada opción queda para lectores de pantalla y sale como `title` al pasar el ratón. Se recuerda en el dispositivo
  (`SideMenuService`, localStorage `chessColate_menu_collapsed`). En el móvil siempre sale expandido.
- **Cabe entero sin desplazarse** en escritorio (1440×900, 1366×768 y 1280×720): ítems `.cc-menu-item` de 34 px (30 px en
  ventanas de menos de 820 px de alto), rótulos de grupo `.cc-menu-section` en `text-xs` sin divisores y un pie de una línea.
  Ningún nombre parte en dos líneas (`whitespace-nowrap`): si uno no cabe, se acorta el texto (p. ej. «Análisis de
  partidas», clave `MENU.navigation.analytics`). En el móvil los ítems miden 36 px y, en pantallas muy bajas, el menú se
  desplaza.

### Orden canónico de grupos

Las opciones se organizan en **grupos lógicos**, separados visualmente con un
`divider`. Toda opción nueva debe ubicarse en el grupo que le corresponda,
respetando este orden:

Cada grupo lleva una etiqueta pequeña (`section`, clave `MENU.sections.*`):

1. **Inicio** — Home (sin etiqueta).
2. **Entrenar** (núcleo de la app) — flujo descubrir → crear → revisar:
   Sesiones públicas · Mis sesiones · Historial.
3. **Estudio** — Análisis de mis partidas · Partidas históricas.
4. **Retos** — Racha · Pájaro carpintero · Chess Runner · Reto 333 · Topo · Coordenadas · Recorrido del caballo · Chess960.
   Son los mismos modos que la sección «Retos» del inicio: un modo nuevo va en los dos sitios.
5. **App y cuenta** — Ajustes · Donar (solo nativo). Con sesión, debajo y separado, «Cerrar sesión» (neutro, con confirmación).

Los nombres de las opciones siguen la [Guía de tono](GUIA_DE_TONO.md).

> El razonamiento detrás de este orden está documentado en
> [docs/decisions/0001-orden-menu-lateral.md](decisions/0001-orden-menu-lateral.md).
> Si vas a cambiar la navegación, léelo primero y actualiza el ADR.

### Cómo agregar una opción

```ts
{
  title: 'MI_FEATURE.title',     // clave de transloco
  icon: 'icono-outline',          // registrar también en addIcons()
  route: '/mi-ruta',
  enabled: true,
  hideOnWeb: true,                // opcional: ocultar en web (solo nativo)
  divider: true,                  // opcional: marca el inicio de un grupo
}
```

- Las opciones con `route` se pintan como enlace (`routerLink`, la actual marcada con `menu-active`), así se llega con el
  teclado. Los grupos se separan con su rótulo (`section`), sin línea divisoria. Una opción sin pantalla propia lleva `action` en vez de `route` (hoy solo el Reto 333) y se pinta como `<button>`.
- `divider: true` se pone en la **primera** opción de cada grupo (no en todas).
- Si la opción solo aplica a móvil/escritorio nativo, usa `hideOnWeb: true`.
- Recuerda registrar el icono en `addIcons({ ... })` del constructor.

---

## 🎮 Estilo con alma de juego

ChessColate se siente como un juego por su **estilo**, no por mascotas ni pasos extra: marcadores, sellos y
celebraciones que vienen del Chess Runner y que usa toda la app. Quien nunca juegue al Runner ve una app más viva;
nada le pide jugarlo. Las mascotas de la manada se quedan en el Runner, su banner del inicio y los créditos.

### Piezas

| Pieza | Dónde vive | Para qué |
|---|---|---|
| `.cc-stat` + `.cc-stat-label` + `.cc-stat-value` | `global.scss` | Ficha de marcador: rótulo pequeño en mayúsculas y número grande. Todo número que importe en un final o un resumen. El ELO va en `--cc-elo` |
| `.cc-win-title` | `global.scss` | Sombra de píxel en el título, **solo** cuando se logra algo («¡Recorrido completado!», «¡Nuevo récord!») |
| `.cc-seal` | `global.scss` | Insignia que cae con un rebote: «¡Nuevo récord!», «¡Mejoraste!», «64/64» |
| `.cc-rise` | `global.scss` | Panel o tarjeta de resultado que sube al aparecer |
| `.cc-pop` / `.cc-shake` | `global.scss` | El tablero o la pieza al acertar / al fallar (feedback breve, sin texto de castigo) |
| `.cc-press` | `global.scss` | Botón de acción que se hunde un poco al pulsarlo |
| `<app-celebration-burst icon tone>` | `shared/celebration` | El icono del logro con destellos que giran, como la bandera de «Nivel superado» |
| `<app-how-to-play mode steps>` + `<app-how-to-play-button mode>` | `shared/components/how-to-play` | «Cómo se juega» de un modo: 2–4 pasos («Toca…») y «Entendido»; sale sola la primera vez y vuelve con el botón ? del título o de la barra. En móvil va fija abajo; en escritorio, en el panel. Nunca en el Chess Runner |
| `CelebrationService` | `shared/celebration` | `celebrate('record' \| 'goal' \| 'improve', { sound })`: confeti dorado y un jingle corto sintetizado (con el Sonido global apagado, solo confeti) |

### Cuánto se celebra

| Resultado | Qué se ve y se oye |
|---|---|
| **Récord** | `celebrate('record')`: confeti dorado + fanfarria. Sello «¡Nuevo récord!» y título con `.cc-win-title` |
| **Meta cumplida** (64/64, set terminado, reto superado, nivel) | `celebrate('goal')`: confeti dorado + arpegio. `app-celebration-burst` y título de logro |
| **Mejora sin récord** (vuelta mejor que la anterior, igualar el récord, sesión casi perfecta) | `celebrate('improve')`: un golpe corto de confeti + dos notas. Sello pequeño |
| **Fin normal o derrota** | Sin confeti y **sin rojo**: título neutro («Racha terminada», «Fin del reto»), las cifras y «Tu mejor marca» |
| **Salir a propósito** | Nunca se muestra una pantalla de derrota |

### Reglas

1. **Lo de juego está en el estilo, no en el contenido.** Sesión, ejercicio y bloque siguen llamándose así; «nivel», «jefe» y «zona» son del Runner.
2. **Más fuerte cuanto más cerca del logro.** Navegación y ajustes: sin animación. En el juego: feedback breve. En el final: sello, sonido y confeti según la tabla.
3. **Nunca bloquea ni hace esperar.** Todo respeta `prefers-reduced-motion` (sin confeti ni rebotes) y el ajuste global **Sonido** (`SoundSettingsService`; un modo aún puede callar una celebración con `{ sound: false }`).
4. **Todo sale de los colores del tema.** Nada de colores fijos: funciona en los 35 temas.
5. **Un final de juego se ve sin desplazar**, en móvil y en escritorio, y el fondo de su modal no hace nada.
6. **El rojo es para lo que cuesta**: confirmar una pérdida, «Me rindo», borrar. Perder una partida no es un error del usuario.

---

## ✅ Checklist de Implementación

Al crear una nueva página, verifica:

- [ ] No lleva `data-theme` fijo: el tema lo pone `<html>` (usa solo colores semánticos de DaisyUI)
- [ ] Usa la estructura base con `ion-content` y `main-container`
- [ ] Incluye el navbar si corresponde
- [ ] Usa los tamaños de título correctos (`text-2xl` para título principal)
- [ ] Pinta los valores de ELO con `--cc-elo` (`text-[var(--cc-elo)]`)
- [ ] Botones de 44 px en móvil (`size-11 lg:size-9` los de icono, `cc-tap` los pequeños con texto) y `aria-label` en los de solo icono
- [ ] Usa componentes DaisyUI apropiados
- [ ] Implementa estados de carga (skeleton o spinner)
- [ ] Es responsive (oculta/muestra elementos según breakpoint)
- [ ] Usa espaciado consistente (`space-y-6`, `gap-4`, etc.)
- [ ] Sigue la jerarquía de tipografía definida

---

## 🔗 Referencias

- [DaisyUI Documentation](https://daisyui.com/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Ionic Framework Documentation](https://ionicframework.com/docs)

---


**Versión**: 1.0.0
