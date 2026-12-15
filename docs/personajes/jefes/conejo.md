# Boing, el conejo — jefe de la zona 2

> Ficha corta. Assets: `tools/stream-assets/boss_conejo.py` → `apps/chessColate/src/assets/images/bosses/` (ver [README](./README.md)).
> **Leyenda:** ✅ decidido · 💡 propuesta · ❓ abierto.

- **Nombre:** ✅ (2026-12-10) **Boing**, igual en todos los idiomas: el sonido del muelle de su pogo: su deseo de saltar más alto. Antes era un nombre por idioma; se cambió para que sirva en cualquiera y siga siendo pegajoso.
- **Su deseo y el regalo de Antirex:** ✅ quería saltar más alto que nadie; Antirex se lo cumplió con el **pogo** (se dibuja aparte, en la app) y una
  **armadura de hojalata** con el **engranaje-núcleo** en el pecho, que lo vuelve potente pero frío ([README](./README.md#los-regalos-del-antirrey)). Al
  vencerlo, el engranaje se rompe, recupera su color y devuelve el **delantal**.
- **Aspecto (💡 rediseño 2026-12-10):** una **liebre de pradera color caramelo**, atlética y pícara: copete rebelde, mechones en las mejillas, ojos de jefe
  (párpado caído y ceja gruesa), hocico crema con la nariz rosa y una **sonrisa torcida** con las dos paletas. Mira a la derecha, de pie sobre unos **pies
  larguísimos**, con la cola de algodón detrás. Debajo de la armadura lleva el **delantal azul del panadero** (con su bolsillo en el peto), que se ve entero
  al quitarle el peto.
- **Exageración:** las **orejas larguísimas** (más de un tercio de su alto) y los pies enormes. Sin las orejeras, la de delante dobla la punta al marearse.
- **Armadura de hojalata** (`ARMOR`, una pieza menos por golpe; aguanta 4), en el orden en que se pierden:
  1. `orejeras`: fundas de hojalata articuladas en las dos orejas (anillas con remaches, el anillo de latón abajo y un pitorro de latón en la punta que
     echa vapor al respirar). Lo de abajo de la oreja, con el rosa, sigue asomando. Es el cambio más visible: las orejas pasan de plateadas a pelo y rosa.
  2. `guantelete`: la manopla de hojalata de la mano de lanzar, con los nudillos de latón, el puño que cubre el antebrazo y un muelle en la muñeca. Se
     mueve con el brazo, así que se ve al lanzar y en el choque.
  3. `botas`: botas de hojalata sobre los pies enormes (caña con anillo de latón, puntera de latón y un muelle en el talón para saltar más).
  4. `core`: el peto con el engranaje-núcleo, que brilla naranja (correas de latón y un tubito de escape a la espalda). `defeated` va sin nada: sentado y
     mareado, con el delantal a la vista y el **engranaje roto en la hierba**, echando vapor.
- **Territorio:** 💡 praderas y madrigueras (zona 2).
- **Plan:** ✅ **Blitz, 3 minutos**. 💡 Su nivel: huecos y cuevas con saltos encadenados.
- **Qué tira / hace:** 💡 **zanahorias**, de una en una y con prisa. Coge impulso por detrás de la cabeza y, al lanzar, levanta un poco las orejas.
  ✅ 2026-12-10: desde la ronda 2 deja además **su resorte de hojalata** en el suelo, seguido de un **montón de zanahorias** más alto que un
  salto: pisar el resorte lanza por encima (lo único de un jefe que ayuda: «¡boing!»).
- **Pista del panadero:** 💡 el **delantal azul** con bolsillo, debajo de la armadura.
- **Paleta:** pelo caramelo `#d6965a` (luz `#eab47a`, sombra `#a8683a`, borde `#7c4626`), crema `#fff0dc`, rosa de orejas `#ff9cb4` (`#e07494`), nariz
  `#ff6f96`, cejas `#5c3018`; hojalata y latón del kit (`boss_kit.TIN`: lata `#b8c4d0`, latón `#e0b04a`, núcleo `#ff9a2a`); delantal `#5f9ee0`
  (`#3e72b4`); zanahoria `#ff8a2b`. El caramelo se despega de la lata fría y del verde de la pradera. Escudo: campo coral de amapola `#e88a68`, borde de
  oro y reloj de 7 px.
- **Sprite:** celda 92×88 (la de siempre: el pogo de la app está alineado a ella) · `idle` 2 · `throw` 3 · `hurt` 2 · `defeated` 2 (con 4, 3, 2 y 1 piezas:
  `boss-conejo-<anim>-a<n>.png`; las piezas sueltas en `boss-conejo-armor.png`) · retrato 48×48. Centro del cuerpo en (46, 65) y de la cabeza en (55, 42),
  px de la celda, de pie. Cara del mapa de papel (20×20, `paper_face`): la cabeza con las orejeras, que también va en el escudo pequeño.
- 💡 El campo del escudo es coral (las amapolas de la pradera) y no amarillo trigo porque el amarillo se confundía con el borde de oro.
