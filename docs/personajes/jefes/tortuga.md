# Nitro, la tortuga — jefa de la zona 6

> Ficha corta. Assets: `tools/stream-assets/boss_tortuga.py` → `apps/chessColate/src/assets/images/bosses/` (ver [README](./README.md)).
> **Leyenda:** ✅ decidido · 💡 propuesta · ❓ abierto.

- **Nombre:** ✅ (2026-12-10) **Nitro**, igual en todos los idiomas: el turbo de su patineta con cohetes: su deseo de no ser la más lenta. Antes era un nombre por idioma; se cambió para que sirva en cualquiera y siga siendo pegajoso.
- **Su deseo y el regalo de Antirex:** ✅ quería no volver a ser la más lenta; Antirex se lo cumplió con la **patineta con cohetes** y la vistió con su **armadura de hojalata** de piloto, con un **engranaje-núcleo** en el pecho que la vuelve potente pero fría ([README](./README.md#los-regalos-del-antirrey)). Al vencerla, el engranaje se rompe, recupera su color y devuelve el **molde de galletas** del panadero.
- **Aspecto (💡 rediseño 2026-12-10; la tortuga verde de pie con caparazón de galleta de damero no gustaba: se leía mal y parecía rana):**
  una **tortuga de tierra de perfil y a cuatro patas**, la silueta que se lee «tortuga» a cualquier tamaño: un **caparazón alto y
  abovedado** de placas ámbar con el centro claro y anillos de crecimiento, la banda de placas del borde abajo y el plastrón crema
  asomando entre las patas; la **cabeza que asoma con un cuello arrugado** hacia delante (hocico romo con pico, garganta clara, un ojo de
  jefa con el párpado caído y la ceja baja, y la boca larga con la comisura hacia arriba: sonrisa de piloto) y **cuatro patitas cortas
  y robustas** de columna con uñas claras, más una colita. Veloz y con actitud de piloto de carreras, ni tierna ni terrorífica.
- **Armadura (✅ 4 piezas, una por golpe; `ARMOR`, en el orden en que se pierden):**
  1. `propulsores` — **dos tubos de escape de hojalata** con abrazadera y tobera de latón, clavados arriba y atrás del caparazón e
     inclinados hacia atrás, que escupen llamas (más grandes al lanzar). Al perderlos cambia la silueta: se le van los «cuernos» de la espalda.
  2. `placas` — el **anillo de cinco placas de hojalata remachadas** que cubre lo alto de la cúpula (las placas grandes del centro y las
     del borde siguen a la vista). Al perderlas, el caparazón se ve entero de color ámbar: el cambio más grande de color.
  3. `casco` — el **casco de piloto de hojalata**, ceñido a la cabeza, con el **rayo naranja** de «Nitro» en el costado, ribete y
     barboquejo de latón y las **gafas de piloto** de latón subidas en la frente. Sin él aparece la cabeza verde con sus escamas.
  4. `core` — el **peto redondo** de hojalata del pecho, con ribete de latón, remaches y el **engranaje-núcleo** naranja en medio. Es lo
     último que se rompe: vencida (`defeated`) se sienta mareada sobre la cola, sin armadura, con la tripa a la vista y el engranaje roto
     en el suelo, delante.
  Debajo de cada pieza está la tortuga entera (sin huecos). Las piezas sueltas (`armor_piece`) son las que salen volando en la tarjeta del golpe.
- **Exageración:** el **caparazón alto** (más de la mitad de su ancho y de su alto).
- **Territorio:** 💡 costa, pantano y laguna, de noche (zona 6, la más oscura antes de la guarida). 💡 Su nivel: tramos pausados pero muy trampeados.
- **Plan:** ✅ **Clásica, 30 minutos** — la más lenta y profunda.
- **Qué tira / hace:** ✅ **caparazones verdes** (los lisos se pisan; los de pinchos, no), desde su **patineta con cohetes**. En `throw`
  levanta la pata de delante con el caparazón encima y lo suelta por delante, por debajo de la cara. En el choque (`hurt`) **mete la
  cabeza hacia el caparazón** y patalea hacia delante.
- **Pista del panadero:** 💡 el **molde de galletas** que devuelve al vencerla.
- **Paleta:** piel verde oliva claro `#a6c868` (luz `#d0e496`, sombra `#6e9a42`, escamas `#4a6e2e`), garganta `#e4e8a8`, uñas `#f4ecd0`;
  caparazón ámbar `#cc7e32` (luz `#eaa64a`, centro `#f8cc72`, borde de placa `#9a5424`, juntas `#4a2814`), placas del borde `#a8602a`,
  plastrón `#f0d890`; rayo del casco `#ff6a2a`, cristal de las gafas `#6ad4ee`, llamas `#ff7a1a`/`#ffd04a`; el caparazón que tira, verde
  `#3e9a4a` con borde crema. Hojalata y latón, los del kit (`boss_kit.TIN`): lata `#b8c4d0` (luz `#e4ecf4`, sombra `#94a2b2`/`#66748a`,
  hondo `#3e4858`), latón `#e0b04a` (luz `#ffe08a`, sombra `#a8762a`), núcleo `#ff9a2a`. Escudo: campo azul de noche `#1c3e50`, borde de
  plata, reloj de 13 px (el más grande).
- **Sprite:** celda 112×76 (la más ancha y baja), mirando a la derecha, uñas en la última fila · `idle` 2 · `throw` 3 · `hurt` 2 (con 4,
  3, 2 y 1 piezas) · `defeated` 2 (sentada, ojo en espiral, sin armadura) · tira de piezas 4×(28×28) · retrato 48×48 (la cabeza con
  casco, el peto y la joroba del caparazón) · escudos con la cabeza con casco y el caparazón (grande) y su **cara del mapa de papel**
  (`paper_face`, 20×20: de perfil, la cúpula con sus placas, la cabeza con casco y gafas y dos patitas) en el pequeño.
- **En la patineta:** el caparazón ocupa en la celda x 14–75 · y 27–60 (centro hacia (45, 44), centro de la base (45, 59)) y la cabeza
  con el casco x 73–102 · y 24–47 (centro hacia (87, 37)); las patas van de la fila ~55 a la 74. La tabla tapa las filas de abajo (las uñas
  y los pies): las patas y la tripa siguen a la vista y las cuatro piezas van de las patas para arriba, así que se ven en el juego (×0,72,
  volteada). Los propulsores suben hasta la fila 11 y, volteada, quedan arriba a la derecha (la cola, detrás); el engranaje roto del
  `defeated` cae en la esquina de abajo, delante de ella (x ~93–106).
