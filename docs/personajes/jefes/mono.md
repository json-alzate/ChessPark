# Barbanana, el mono — jefe de la zona 3

> Ficha corta. Assets: `tools/stream-assets/boss_mono.py` → `apps/chessColate/src/assets/images/bosses/` (ver [README](./README.md)).
> **Leyenda:** ✅ decidido · 💡 propuesta · ❓ abierto.

- **Nombre:** ✅ (2026-12-10) **Barbanana**, igual en todos los idiomas: barba + banana, el pirata de los plátanos (suena a Barbarroja en cualquier idioma). Antes era un nombre por idioma; se cambió para que sirva en cualquiera y siga siendo pegajoso.
- **Su deseo y el regalo de Antirex:** ✅ quería ser pirata; Antirex se lo cumplió con la **platanoneta** y con una **armadura pirata de
  hojalata** con el **engranaje-núcleo** en el pecho, que lo vuelve potente pero frío ([README](./README.md#los-regalos-del-antirrey)). Al
  vencerlo, el engranaje se rompe, recupera su color y devuelve el **rodillo**, que hace de pistón de la platanoneta.
- **Aspecto (rediseño, 2026-12-10):** 💡 mono marrón de **orejas redondas**, **antifaz** claro en forma de corazón y barriga clara, con cara de
  jefe pícaro (ceño, sonrisa de lado y **diente de oro**). Lleva un **pañuelo pirata rojo** con lunares (de tela: no se pierde) y un **aro de
  oro** en la oreja. Encima, la armadura de hojalata de Antirex en clave pirata. Se quitaron los cuernitos romos: con el tricornio
  sobraban y se leían como orejitas de gato.
- **Animal + giro:** ✅ mono · 💡 su giro de monstruo es la **cola larga con una manita** en la punta, que sube en espiral por detrás.
- **Exageración:** los **brazos larguísimos**. En reposo, el de delante va adelantado a la altura del pecho con el garfio en alto, para
  que se vea por encima de la platanoneta.
- **Territorio:** 💡 selva y ruinas (zona 3). 💡 Su nivel: obstáculos que se mueven en el aire (trepa y se balancea).
- **Plan:** ✅ **Blitz+, 5 minutos**.
- **Qué tira / hace:** 💡 **plátanos** (media luna rellena con rabito marrón). Con el garfio puesto, el plátano va colgado del garfio al
  coger impulso. Al soltar, el puño va por debajo de la boca.
- **Pista del panadero:** 💡 el **rodillo de amasar**: vencido, la manita de la cola lo levanta para devolverlo.

## Armadura de hojalata (4 golpes)

Pierde una pieza por golpe, en este orden (`ARMOR = ('sombrero', 'parche', 'garfio', 'core')`):

1. **`sombrero`: tricornio de hojalata.** Macizo, con los picos de los lados doblados hacia arriba, el ribete de latón en el doblez,
   remaches y un engranaje de latón por escarapela. Es lo que más cambia la silueta: al perderlo aparece el pañuelo rojo.
2. **`parche`: parche-catalejo de latón** en el ojo de atrás. Es un disco remachado con una **lente azul hielo** que brilla (el ojo frío
   de Antirex) y una correa que cruza la frente. Al perderlo se ven los dos ojos de jefe.
3. **`garfio`: brazo mecánico.** Brazal de hojalata con dos aros de latón, una cazoleta de latón en la muñeca y un **garfio** de acero en
   «J». Al perderlo aparece el brazo peludo con su mano.
4. **`core`: el peto.** Una placa redonda de hojalata con filo de latón y remaches, con el **engranaje-núcleo** naranja en medio y una
   **chimenea de vapor** a la espalda que echa bocanadas al respirar. Con el golpe final se rompe.

Debajo siempre está el mono entero, sin huecos. `defeated` va sin armadura: sentado y mareado (ojos en espiral, estrellas que dan vueltas),
con el **engranaje roto en el suelo** echando un hilito de vapor y el rodillo en la manita de la cola.

## Paleta

- Pelo marrón `#8a5a34` (luz `#a8734a`, sombra `#5e3a20`); antifaz y barriga `#f0c896` (sombra `#d4a472`).
- Pañuelo `#d8383a` (sombra `#a02428`); oro del diente y del aro `#ffd24a` / `#c8902a`.
- Hojalata y latón de Antirex (`boss_kit.TIN`): lata `#b8c4d0` · `#e4ecf4` · `#94a2b2` · `#66748a` · `#3e4858`; latón `#e0b04a` · `#ffe08a`
  · `#a8762a`; engranaje-núcleo `#ff9a2a` (brillo `#fff0a0`); vapor `#eef4fa`.
- Lente del parche `#7ad8ff` (apagada `#2a6a9a`); correa `#4a2c18`. Rodillo `#d8a060`, plátano `#ffd84a`.
- Escudo: campo verde hondo `#3f9256`, borde de bronce, reloj de 8 px.

## Sprite

- Celda **104×80** · `idle` 2 (la cola se mece y la chimenea echa vapor) · `throw` 3 · `hurt` 2 · `defeated` 2, más `idle`/`throw`/`hurt`
  con 3, 2 y 1 piezas (`-a3`, `-a2`, `-a1`) y la tira de piezas sueltas (`boss-mono-armor.png`, 4 × 28×28). Retrato 48×48.
- En la celda: centro del cuerpo ≈ (49, 58), cabeza ≈ (63, 33) y engranaje-núcleo ≈ (48, 53); la punta del tricornio llega a la fila 2.
  En el juego se ve a ×0,72 y volteado, con la platanoneta tapando las ~15 filas de abajo: el núcleo, el garfio y la cabeza quedan
  por encima.
- **Cara del mapa de papel** (`paper_face`, 20×20): el tricornio con ribete de latón, las orejas redondas, el antifaz, un ojo y el
  parche de latón con la lente azul. Es también el emblema del escudo pequeño.
