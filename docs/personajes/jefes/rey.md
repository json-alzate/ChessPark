# Rey de las Sombras — jefe final (zona 7, la Guarida)

> Ficha corta. Assets: `tools/stream-assets/boss_rey.py` → `apps/chessColate/src/assets/images/bosses/` (`boss-rey-*`, `crest-rey*`;
> ver [README](./README.md)). **Leyenda:** ✅ decidido · 💡 propuesta · ❓ abierto.

- **Animal + giro:** ✅ (Jheison, 2026-11-30) **búho** · 💡 búho-monstruo violeta, gruñón y solemne, **con forma de rey de ajedrez**: los
  penachos de las orejas y la **corona con la cruz** arriba, un **cuello de armiño** (el collarín de la pieza) y el plumaje que se abre
  abajo como la **base**. En sombra se lee como el rey negro; de cerca, un búho. Lleva **monóculo** con cadenita en el ojo de delante.
- **Por qué un búho:** el villano quiere un ajedrez **serio y aburrido** ([HISTORIA](../HISTORIA.md#el-villano)) y el búho es el «sabio
  solemne»; es de noche (las sombras) y **vuela**, así que en el prólogo puede bajar en picado y llevarse al panadero y el frasco con las patas.
- **Exageración:** las **cejas enormes** y fruncidas, de lado a lado del disco facial.
- **Carácter:** odia las risas y las galletas; manda callar con el ala («¡shhh!»). Nunca da miedo: es gruñón y gracioso.
- **Qué tira / hace:** 💡 **peones de sombra** (violetas, con dos ojitos lilas): su ejército.
- **Pista del panadero:** 💡 una **miga de galleta** en la comisura del pico: en el fondo le gustan. Vencido, acaba riéndose con una galleta.
- **Paleta:** plumas `#5a3e8a` (luz `#7a5cae`, sombra `#3a2660`), disco facial `#cfc2e6` (borde `#a090c4`), pecho `#8a74bc` con chevrones
  `#5e4690`, cejas `#2a1a40`, ojos ámbar `#ffb43a` (aro `#d07a1a`), pico y patas `#f2a846` (sombra `#c07a28`), corona `#ffd23a` con gema
  `#ff6fe0` (la del rey del mapa), armiño `#f6f2fc` con colitas `#2a1c18`, monóculo `#e8c04a`. Escudo: campo violeta casi negro `#2a1f40`,
  borde de peltre violeta y, en vez del reloj de arena (no tiene plan), una **coronita**.
- **Sprite:** celda **120×104** (el más grande) · las cuatro de todos los jefes: `idle` 2 · `throw` 3 · `hurt` 2 (el monóculo sale
  disparado) · `defeated` 2 (sentado y mareado, con la corona torcida) · y tres suyas para la historia: **`fly` 4** a 8 fps (de frente, alas
  arriba, en medio, abajo y en medio, con las patas abiertas para agarrar) · **`shush` 2** a 3 fps (una pluma levantada delante del pico y las
  ondas del «¡shhh!») · **`happy` 2** a 4 fps (ojos contentos, riéndose con una galleta y migas). Retrato 48×48.
- ❓ Nombre propio (hoy, «Rey de las Sombras»).
- ✅ La parada del mapa de papel (`paper-stop-rey-*`, `map_paper.face_rey`) ya es el búho con corona. ❓ El nodo del mapa por zonas
  (`map_nodes.king`, el punto `7:9` y la casilla del trono) aún es la corona oscura con ojos rojos: pasarlo al búho.
- ❓ Si la carrera del Rey (`7:9`) lo enseña en pantalla (hoy ningún jefe aparece en la carrera, solo en el anuncio y la tarjeta).
