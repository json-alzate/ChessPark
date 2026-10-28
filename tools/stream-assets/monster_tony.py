"""
Tony como monstruo (PROTOTIPO, solo en el Laboratorio de la manada; el juego no lo usa). Ficha: `docs/personajes/tony-monstruo.md`.

«Valiente, cazador y escapista»: una **criatura-hurón de peluche**, larga y ágil, que corre sobre **dos patas** echada hacia
delante (un dardo inclinado: la cabeza arriba y delante, la cola recta y baja detrás de contrapeso). Nada de terrorífico: todo
redondo, sin hocico (cara redonda y plana), ojos color miel atentos y una sonrisa ladeada de «no me atrapas».

- **Su única exageración: el cuerpo largo** (una salchicha de la cadera al hombro, inclinada), que se estira y se encoge al correr.
  Así se lee distinto del bolón de Nannukk, del huevo alto de Zack y del cojín bajo de Kiana.
- **Ya no es ni perro ni gato** (ronda 2): dos patitas cortas con **zapatillas blancas** y **manoplas blancas** por delante del
  pecho (como el resto de la manada), la cola de plumero **baja y recta** (nunca en alto), los cuernitos **en la frente** y las
  orejas convertidas en **antenas** con su tallo visible. Pulido de la noche 2: las antenas suben de la coronilla en «V» con
  una bolita chica encima (ya no una oreja caída detrás de la nuca), los cuernitos apenas asoman (dos bultitos arriba eran
  orejitas de gato) y el pecho queda oscuro para que la corbatita sea el único blanco.
- Pelaje del perro: negro de pelo largo («un matorral con patas»): **mechones** en la nuca, **flecos** que rompen la silueta de la
  barriga, una veta canosa en la barriga (la franja del pecho, sin blanco), la cara canosa (una mancha chica en la boca y las **cejas canosas**) y las
  patas blancas (las zapatillas).
- **Se lee de noche:** un filo claro de 1 px en todo el borde de arriba (cabeza, lomo, cola, antenas) separa el pelaje negro del
  fondo oscuro.
- **Collar azul al cuello** (`#3d7be0`) con la **corbatita de papel con lunares** de su foto colgando como chapita; en todas las poses.
- **Veloz y nervioso:** corre inclinado con los pies bajo la cadera y las manos delante; salta como una flecha (sale con la nariz
  arriba y cae con la nariz abajo). Aúlla sentado con la cabeza al cielo (`howl`).
- Extra de su ficha: `pounce` (su poder de estrella, la Cacería: se agazapa largo y plano con la cola tiesa, una estrella en los
  ojos y las antenas apuntando a la presa con las puntas encendidas, y se lanza con las dos manos por delante), `scared` (lo único
  que le da miedo: los cohetes; se encoge con las antenas mustias y la cola metida).
- Talla M, la celda del Tony perro (54×43 en el pack): lienzo de 50×40 sin contorno.

    ./.venv/bin/python preview_monster_tony.py     # hoja de poses, tallas y silueta en docs/local/

Piezas comunes en `monster_kit.py` (ojos de choque, estrellas, ondas, polvo). Determinista, como el resto.
"""
from PIL import ImageDraw

import monster_kit as kit
from monster_kit import ell as _ell
from pixel import C, layer, outlined

# Azul estándar de la tabla de collares (README de personajes).
COLLAR = '#3d7be0'

META = {'id': 'tony-monstruo', 'name': 'Tony', 'size': 'M', 'cell': (52, 42), 'collar': COLLAR,
        'notes': 'criatura-hurón de peluche negra, larga y ágil, sobre dos patas con zapatillas y manoplas blancas: veta '
                 'canosa en la barriga, cara y cejas canosas, ojos miel, orejas-antena en «V», cuernitos en la frente, cola de plumero '
                 'baja; collar azul con corbatita de papel'}

W, H = 50, 40
GROUND = H - 1

P = dict(
    coat=C('#423e54'), coat_mid=C('#5f5a76'), coat_light=C('#8b86a3'), coat_dark=C('#2d2b38'),
    grizzle=C('#aaa6b6'), grizzle_light=C('#cfccd8'),
    white=C('#f4f1ec'), white_shade=C('#cfcbd0'),
    cream=C('#efe5cf'), cream_shade=C('#c4b597'), tooth=C('#fffdf6'),
    iris=C('#e0a040'), iris_dark=C('#a56a22'), pupil=C('#1c1820'), shine=C('#fffdf6'),
    mouth=C('#5a1f2b'), tongue=C('#ff8aa1'), blush=C('#e98aa0'),
    crumb=C('#8a5a2b'), crumb_light=C('#b9803f'),
    collar=C(COLLAR), collar_edge=C('#24509c'), tag=C('#f7f8fb'), tag_edge=C('#8f9bb3'), dot=C('#4fb3e8'),
    dust=C('#a9a5b8'), debris=C('#8d8f98'), wave=C('#9fb2cf'),
    spark=C('#ff9ec4'), spark2=C('#ffd86b'), spark3=C('#8fd3ff'), sweat=C('#bfe3ff'),
    outline=C('#15131b'), star=C('#ffe08a'),
)

# Las orejas-antena: un tallo fino de pelo que sale **de la coronilla hacia arriba** (puntos desde la base; la cabeza tapa la
# base) y una bolita chica **encima**, en la punta: (cercana, lejana), cada una (tallo, punta). Pulido de la noche 2: se abren en
# «V» como las antenas de un bicho y la bolita queda por encima de la cabeza, nunca tendida detrás de la nuca (así se leía como
# una oreja larga y caída de perro), y es chica (de 5 px con su borde: una bola grande sobre la cabeza era un moño).
EARS = {
    'up': (([(0, 0), (1, -3), (2, -5)], (2, -7)), ([(0, 0), (-1, -3), (-2, -5)], (-3, -6))),
    'twitch': (([(0, 0), (2, -3), (3, -5)], (4, -6)), ([(0, 0), (-1, -3), (-2, -5)], (-3, -6))),
    # el viento de la carrera las echa atrás, pero suben primero y la bolita sigue arriba
    'back': (([(0, 0), (-1, -3), (-2, -4)], (-3, -5)), ([(0, 0), (-1, -2), (-3, -3)], (-4, -4))),
    # la Cacería: las dos apuntan hacia la presa, por delante, con las puntas encendidas
    'aim': (([(0, 0), (1, -2), (3, -4), (5, -5)], (7, -5)), ([(0, 0), (1, -2), (3, -4)], (5, -5))),
    # golpe o susto: suben y se doblan hacia fuera, como una flor mustia
    'wilt': (([(0, 0), (0, -4), (1, -5)], (3, -4)), ([(0, 0), (0, -4), (-1, -5)], (-3, -4))),
}

# La cola de plumero, fina en la base y tupida en la punta: (dx, dy, radio) desde la base, detrás de la cadera. Siempre baja
# y recta (la de un hurón); en alto se leería como la de un gato.
TAILS = {
    'level': [(0, 0, 1), (-2, 0, 1), (-4, -1, 1), (-6, -1, 2), (-8, -2, 2), (-9, -3, 2)],
    'stream': [(0, 0, 1), (-2, 0, 1), (-4, 0, 1), (-6, 0, 2), (-8, -1, 2), (-9, -1, 2)],
    'low': [(0, 0, 1), (-2, 1, 1), (-4, 2, 1), (-6, 3, 2), (-8, 4, 2), (-9, 5, 2)],
    'tuck': [(0, 1, 1), (-1, 3, 1), (0, 6, 2), (3, 7, 2)],
    'tense': [(0, 0, 1), (-2, 0, 1), (-4, 0, 1), (-6, 0, 1), (-8, -1, 2)],   # la Cacería: tiesa, fina y vibrando
}


def _chain(d, blobs, x, y, body, tip, n_tip):
    """Una cadena de bolitas con su propio borde oscuro (para que se lea sobre el cuerpo negro); las `n_tip` últimas van
    del color `tip` (los flecos de la punta)."""
    for bx, by, r in blobs:
        _ell(d, x + bx, y + by, r + 1, r + 1, P['outline'])
    for i, (bx, by, r) in enumerate(blobs):
        _ell(d, x + bx, y + by, r, r, tip if i >= len(blobs) - n_tip else body)


def _tail(d, x, y, style):
    """La cola de plumero, negra, fina en la base y con la punta tupida de flecos canosos (rima con los mechones de las
    orejas-antena)."""
    blobs = TAILS[style]
    _chain(d, blobs, x, y, P['coat'], P['coat_mid'], 1)
    bx, by, r = blobs[-2]
    for ex, ey in ((-r + 1, 0), (0, -r + 1), (-1, r - 1)):                  # flecos en la punta tupida
        d.point([(x + bx + ex, y + by + ey)], fill=P['coat_mid'])
    bx, by, r = blobs[-1]
    d.point([(x + bx, y + by), (x + bx - 1, y + by - 1)], fill=P['coat_light'])
    if style == 'tense':                                                        # en tensión: la punta erizada
        d.point([(x + bx - 3, y + by), (x + bx, y + by - 3), (x + bx, y + by + 3)], fill=P['coat_mid'])


def _ear(d, x, y, style, far):
    """Oreja-antena: un tallo fino y claro que sube de la coronilla (se ve como un hilo, no como una oreja) y acaba en una
    bolita canosa de 3×3 (los flecos de las orejas de Tony)."""
    stalk, (tx, ty) = EARS[style][1 if far else 0]
    pts = [(x + px, y + py) for px, py in stalk] + [(x + tx, y + ty)]
    d.line(pts, fill=P['coat_mid'] if far else P['coat_light'], width=1)        # el tallo: un hilo (el contorno lo rodea)
    d.rectangle([x + tx - 1, y + ty - 1, x + tx + 1, y + ty + 1], fill=P['coat_light'] if far else P['grizzle'])  # la bolita
    d.point([(x + tx + 1, y + ty + 1)], fill=P['coat_mid'] if far else P['coat_light'])                      # su sombra
    if not far:
        d.point([(x + tx - 1, y + ty - 1)], fill=P['grizzle_light'])
    if style == 'aim':                                                          # su poder: las puntas se encienden
        d.point([(x + tx, y + ty)], fill=P['star'])


def _horn(d, x, y, far):
    """Cuernito mínimo (el más chico de la manada), en la frente: un granito crema romo de 2×2 px casi metido en la cabeza
    (asoma 1 px). Si sobresale más, la cabeza redonda con dos bultitos arriba se lee como la de un gato con orejitas."""
    c = P['cream_shade'] if far else P['cream']
    d.rectangle([x, y - 1, x + 1, y], fill=c)
    if not far:
        d.point([(x, y - 1)], fill=P['tooth'])


def _body(d, hip, sh, r):
    """El cuerpo largo (su exageración): una salchicha de peluche de la cadera al hombro, inclinada, con mechones en el
    costado y los flecos de pelo largo que cuelgan de la barriga y rompen la silueta (el «matorral»)."""
    (hx, hy), (sx, sy) = hip, sh
    rh = r - 1
    # los flecos de la barriga, debajo del cuerpo: asoman 2 px en zigzag y el contorno los rodea
    n = max(2, (sx - hx) // 4)
    for i in range(n):
        t = (i + 0.6) / (n + 0.4)
        fx, fy = round(hx + (sx - hx) * t), round(hy + (sy - hy) * t) + round(rh + (r - rh) * t)
        d.polygon([(fx - 2, fy - 1), (fx + 1, fy - 1), (fx - 1, fy + 2)], fill=P['coat'])
    d.polygon([(hx, hy - rh), (sx, sy - r), (sx, sy + r), (hx, hy + rh)], fill=P['coat_dark'])
    _ell(d, hx, hy, rh, rh, P['coat_dark'])
    _ell(d, sx, sy, r, r, P['coat_dark'])
    d.polygon([(hx, hy - rh), (sx, sy - r), (sx, sy + r - 2), (hx, hy + rh - 2)], fill=P['coat'])
    _ell(d, hx, hy - 1, rh, rh - 1, P['coat'])
    _ell(d, sx, sy - 1, r, r - 1, P['coat'])
    # mechones de pelo largo en el costado
    for t in (0.3, 0.65):
        mx, my = round(hx + (sx - hx) * t), round(hy + (sy - hy) * t)
        d.line([(mx - 2, my), (mx, my + 2)], fill=P['coat_mid'])
        d.point([(mx + 2, my + 1)], fill=P['coat_mid'])


def _leg(d, top_x, top, x, bottom, far):
    """Patita corta y gruesa del cuerpo a la zapatilla (la de atrás más oscura)."""
    if bottom - 3 <= top:
        return
    d.line([(top_x, top), (x, bottom - 3)], fill=P['outline'], width=7)
    d.line([(top_x, top), (x, bottom - 3)], fill=P['coat_dark'] if far else P['coat_mid'], width=5)


def _foot(d, x, bottom, far):
    """Zapatilla blanca y redonda con la punta hacia delante (las patas blancas de Tony; rima con las de la manada)."""
    c, shade = (P['white_shade'], P['debris']) if far else (P['white'], P['white_shade'])
    if far:                                                                     # su borde: la separa de la de delante
        d.rounded_rectangle([x - 5, bottom - 4, x + 5, bottom], radius=2, fill=P['outline'])
    d.rounded_rectangle([x - 4, bottom - 3, x + 4, bottom], radius=1, fill=c)
    d.line([(x - 3, bottom), (x + 3, bottom)], fill=shade)                     # la suela
    d.point([(x - 1, bottom - 2)], fill=shade)                                  # el pliegue de los dedos
    d.point([(x - 5, bottom), (x + 5, bottom)], fill=P['outline'])


def _arm(d, shoulder, paw, far):
    """Bracito corto con la manopla blanca y redonda (sin garras), con el pulgar arriba: a 1× se lee como una mano."""
    d.line([shoulder, paw], fill=P['outline'], width=5)
    d.line([shoulder, paw], fill=P['coat_dark'] if far else P['coat_mid'], width=3)
    px, py = paw
    c = P['white_shade'] if far else P['white']
    _ell(d, px, py, 3, 3, P['outline'])
    _ell(d, px, py, 2, 2, c)
    d.point([(px + 1, py - 3)], fill=P['outline'])
    d.point([(px + 2, py - 2)], fill=c)                                         # el pulgar
    d.point([(px - 1, py + 1)], fill=P['white_shade'] if not far else P['debris'])


def _eye(d, x, y, w, state):
    """Ojo grande color miel en la caja (x, y, w, 7): `open` (atento y tierno: pupila grande y redonda con brillo), `focus`
    (cazando: el párpado plano encima), `star` (su poder: el párpado de caza y una estrella en la pupila), `wide` (asustado: el iris entero y la pupila chiquita), `closed` (contento, un arco)
    o `gt` / `lt` (choque)."""
    h = 7
    if state in ('open', 'focus', 'wide', 'star'):
        d.ellipse([x, y, x + w - 1, y + h - 1], fill=P['pupil'])
        d.ellipse([x + 1, y + 1, x + w - 2, y + h - 2], fill=P['iris'])
        d.line([(x + 2, y + h - 2), (x + w - 3, y + h - 2)], fill=P['iris_dark'])
        if state == 'wide':
            d.point([(x + w - 3, y + 3)], fill=P['pupil'])
            d.point([(x + 1, y + 2)], fill=P['shine'])
        else:
            px = x + (w - 3) // 2
            d.rectangle([px, y + 2, px + 2, y + 4], fill=P['pupil'])           # pupila redonda y grande (no una rendija)
            d.point([(px + 2, y + 2)], fill=P['shine'])
            d.point([(x + 1, y + 4)], fill=P['white'])
        if state in ('focus', 'star'):
            d.rectangle([x, y - 1, x + w - 1, y + 1], fill=P['coat'])
            d.line([(x, y + 2), (x + w - 1, y + 1)], fill=P['outline'])
        if state == 'star':                                                     # su poder: un brillo de estrella fijo
            px = x + (w - 3) // 2
            d.point([(px + 1, y + 2), (px, y + 3), (px + 1, y + 3), (px + 2, y + 3), (px + 1, y + 4)], fill=P['star'])
    elif state == 'closed':
        # contento: un arco oscuro con el filo canoso encima (sobre el pelaje negro, solo el oscuro no se vería)
        d.line([(x, y + 4), (x + w // 2, y + 2), (x + w - 1, y + 4)], fill=P['outline'], width=2)
        d.line([(x, y + 3), (x + w // 2, y + 1), (x + w - 1, y + 3)], fill=P['grizzle_light'])
    else:
        # choque, «> <» en canoso claro: se lee sobre el pelaje negro
        tip, back = (x + w - 1, x) if state == 'gt' else (x, x + w - 1)
        step = 1 if state == 'lt' else -1
        d.line([(back, y + 1), (tip, y + 3), (back, y + 5)], fill=P['outline'], width=2)
        d.line([(back, y + 1), (tip, y + 3), (back, y + 5)], fill=P['white'])


def _mouth(d, x, y, kind):
    """Boca sobre la mancha canosa: `grin` (su sonrisa ladeada, «no me atrapas»), `open` (feliz, con la lengua), `hurt`,
    `wobble` (temblorosa, con miedo) y `hunt` (la boquita cerrada y decidida)."""
    if kind == 'grin':
        d.line([(x - 2, y), (x - 1, y + 1), (x + 1, y + 1), (x + 2, y)], fill=P['mouth'])
        d.point([(x + 3, y - 1)], fill=P['mouth'])                              # el lado que sube: ladeada
    elif kind == 'open':
        d.rectangle([x - 2, y, x + 2, y + 2], fill=P['mouth'])
        d.rectangle([x - 1, y + 2, x + 1, y + 2], fill=P['tongue'])
    elif kind == 'hurt':
        d.line([(x - 3, y + 1), (x - 1, y), (x + 1, y + 1), (x + 3, y)], fill=P['mouth'])
    elif kind == 'wobble':
        d.rectangle([x - 1, y, x + 1, y + 2], fill=P['mouth'])
        d.point([(x, y + 2)], fill=P['tongue'])
    else:
        d.line([(x - 1, y), (x + 2, y)], fill=P['mouth'])
        d.point([(x + 3, y - 1)], fill=P['mouth'])


def _mane(d, fx, fy):
    """Los mechones de la nuca y la mejilla de atrás: el pelo largo y desordenado que hace de la cabeza un matorral (una cabeza
    lisa y redonda sería la de un gato)."""
    for mx, my, r in ((fx - 9, fy - 1, 2), (fx - 8, fy + 4, 2)):
        _ell(d, mx, my, r, r, P['coat'])
    d.point([(fx - 10, fy), (fx - 9, fy + 5)], fill=P['coat_mid'])


def _face(d, fx, fy, eyes, mouth):
    """La cabeza redonda y peluda (sin hocico): los mechones de la nuca, la cara canosa (una mancha chica en la boca y las
    cejas canosas, como las del perro), los ojos miel, la mejilla y la boca."""
    _mane(d, fx, fy)
    _ell(d, fx, fy, 9, 7, P['coat'])
    _ell(d, fx - 4, fy - 5, 3, 2, P['coat_mid'])                              # luz en la coronilla
    _ell(d, fx + 3, fy + 4, 4, 2, P['grizzle'])                                # la boca canosa (chica)
    d.rectangle([fx + 1, fy + 3, fx + 5, fy + 3], fill=P['grizzle_light'])
    near = {'x': 'lt'}.get(eyes, eyes)
    far = {'x': 'gt'}.get(eyes, eyes)
    _eye(d, fx + 1, fy - 4, 7, near)
    _eye(d, fx - 6, fy - 4, 6, far)
    if eyes == 'wide':                                                          # cejas de preocupación
        d.line([(fx + 3, fy - 5), (fx + 6, fy - 7)], fill=P['grizzle_light'])
        d.line([(fx - 4, fy - 7), (fx - 2, fy - 6)], fill=P['grizzle'])
    elif eyes not in ('focus', 'star', 'x'):                                                       # las cejas canosas
        d.line([(fx + 3, fy - 6), (fx + 6, fy - 6)], fill=P['grizzle_light'])
        d.line([(fx - 4, fy - 6), (fx - 2, fy - 6)], fill=P['grizzle'])
    d.rectangle([fx + 7, fy + 2, fx + 8, fy + 2], fill=P['blush'])
    _mouth(d, fx + 3, fy + 4, mouth)


def _howl_face(d, fx, fy):
    """Cara del aullido con la receta de la manada: la cabeza echada atrás, la cara canosa mirando al cielo, los ojos cerrados
    en diagonal y la boca en una «O» vertical arriba a la derecha."""
    _mane(d, fx, fy)
    _ell(d, fx, fy, 9, 7, P['coat'])
    _ell(d, fx - 4, fy - 2, 3, 2, P['coat_mid'])
    _ell(d, fx + 4, fy - 2, 4, 4, P['grizzle'])
    _ell(d, fx + 6, fy - 6, 3, 3, P['grizzle'])
    d.line([(fx - 3, fy + 1), (fx - 1, fy - 1), (fx + 1, fy - 1)], fill=P['outline'], width=2)
    d.line([(fx - 3, fy), (fx - 1, fy - 2), (fx + 1, fy - 2)], fill=P['grizzle_light'])
    d.line([(fx + 1, fy + 5), (fx + 3, fy + 3), (fx + 5, fy + 3)], fill=P['outline'], width=2)
    d.rounded_rectangle([fx + 5, fy - 10, fx + 8, fy - 5], radius=1, fill=P['mouth'])
    d.rectangle([fx + 6, fy - 7, fx + 7, fy - 6], fill=P['tongue'])
    d.point([(fx + 7, fy + 2)], fill=P['blush'])


def _chest(d, sh, r, hip):
    """La franja del pecho, ya sin blanco (pulido de la noche 2): una veta canosa de 1 px por la barriga, lejos del collar.
    Así el único blanco del pecho es la corbatita, que manda, y no se mezcla con las manoplas."""
    (sx, sy), (hx, hy) = sh, hip
    mx, my = round((sx + hx) / 2), round((sy + hy) / 2)
    d.line([(sx, sy + r - 2), (mx, my + r - 2)], fill=P['grizzle'])


def _collar(d, fx, fy):
    """El collar azul al cuello, bajo la cabeza, con la corbatita de papel blanca de lunares azules colgando."""
    box = [fx - 7, fy + 1, fx + 7, fy + 9]
    d.arc([box[0], box[1] + 1, box[2], box[3] + 1], 20, 160, fill=P['collar_edge'], width=3)
    d.arc(box, 20, 160, fill=P['collar'], width=2)
    tx, ty = fx + 1, fy + 10
    d.polygon([(tx - 2, ty), (tx + 2, ty), (tx + 3, ty + 4), (tx, ty + 6), (tx - 3, ty + 4)], fill=P['tag_edge'])
    d.polygon([(tx - 1, ty + 1), (tx + 1, ty + 1), (tx + 2, ty + 4), (tx, ty + 5), (tx - 2, ty + 4)], fill=P['tag'])
    d.rectangle([tx - 1, ty, tx + 1, ty], fill=P['collar_edge'])                 # el nudo
    d.point([(tx, ty + 2), (tx - 1, ty + 4), (tx + 1, ty + 4)], fill=P['dot'])   # los lunares


def _spine_y(hip, sh, r, x):
    """Lo de abajo del cuerpo en la columna `x` (de donde cuelga la pata)."""
    (hx, hy), (sx, sy) = hip, sh
    if sx == hx:
        return hy + r - 1
    t = min(1, max(0, (x - hx) / (sx - hx)))
    return round(hy + (sy - hy) * t) + r - 2


def _rim(im):
    """El filo claro de arriba: el primer píxel de pelaje bajo el aire (o bajo un borde interior que da al aire) se aclara un
    tono. Sin él, sobre un fondo azul noche el pelaje negro se funde con el contorno y solo quedan la cara y el collar."""
    w, h = im.size
    px = im.load()
    lift = {P['coat'][:3]: P['coat_light'], P['coat_dark'][:3]: P['coat_mid'], P['coat_mid'][:3]: P['coat_light']}
    o = P['outline'][:3]
    hits = []
    for y in range(h):
        for x in range(w):
            c = px[x, y]
            if not c[3] or c[:3] not in lift:
                continue
            up = px[x, y - 1] if y else (0, 0, 0, 0)
            up2 = px[x, y - 2] if y > 1 else (0, 0, 0, 0)
            if not up[3] or (up[:3] == o and not up2[3]):
                hits.append((x, y, lift[c[:3]]))
    for x, y, c in hits:
        px[x, y] = c


def tony(dy=0, hip=(17, 29), sh=(25, 23), r=6, head=(8, -7), feet=((15, 0, 0), (21, 0, 0)), arms=((39, 29), (42, 28)),
         eyes='open', mouth='grin', ears='up', tail='level', stars=False, waves=0, dust=(), sparks=0,
         shake=False):
    """Un cuadro. `hip` y `sh` son la cadera y el hombro del cuerpo largo (se suman a `dy`); la cabeza va en `sh + head`.
    `feet` = (x de la pata, cuánto se adelanta, cuánto se levanta) de la de atrás y la de delante; `arms` = (mano lejana,
    mano cercana) en el lienzo (se suman a `dy`), o None. `ears` y `tail` eligen la forma de las orejas-antena y la cola."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    hip = (hip[0], hip[1] + dy)
    sh = (sh[0], sh[1] + dy)
    fx, fy = sh[0] + head[0], sh[1] + head[1]
    howl = mouth == 'howl'

    _tail(d, hip[0] - 3, hip[1] - 1, tail)
    if feet:
        x, dx, lift = feet[0]
        _leg(d, x, _spine_y(hip, sh, r, x), x + dx, GROUND - lift, True)
        _foot(d, x + dx, GROUND - lift, True)
    # las orejas-antena nacen en la coronilla (la cabeza les tapa la base) y suben
    style = 'back' if howl else ears
    _ear(d, fx - 5, fy - 5, style, True)
    _ear(d, fx - 1, fy - 6, style, False)
    if arms:
        _arm(d, (sh[0] + 3, sh[1] + 1), (arms[0][0], arms[0][1] + dy), True)

    _body(d, hip, sh, r)
    _chest(d, sh, r, hip)
    if feet:
        x, dx, lift = feet[1]
        _leg(d, x, _spine_y(hip, sh, r, x), x + dx, GROUND - lift, False)
        _foot(d, x + dx, GROUND - lift, False)
    if howl:
        _howl_face(d, fx, fy)
        _horn(d, fx - 1, fy - 7, True)
        _horn(d, fx + 2, fy - 7, False)
    else:
        _face(d, fx, fy, eyes, mouth)
        _horn(d, fx + 2, fy - 7, True)                                          # juntos en el centro de la frente (no orejas)
        _horn(d, fx + 5, fy - 7, False)
    if arms:
        _arm(d, (sh[0] + 5, sh[1] + 2), (arms[1][0], arms[1][1] + dy), False)
    _collar(d, fx - (2 if howl else 0), fy + (1 if howl else 0))      # siempre encima: se ve en todas las poses
    if stars:
        kit.stars(d, P, ((fx - 12, fy - 6), (fx + 10, fy - 9)))
    _rim(im)
    out = _seal(outlined(im, P['outline']))
    if dust:
        out = kit.dust(out, P, dust)
    if waves:
        kit.howl_waves(out, (1 + fx + 6, 1 + fy - 9), waves, P['wave'], r0=4, step=3, start=-115, end=-50)
    if sparks:
        _sparks(out, sparks)
    if shake:
        _shake(out, hip, sh, r)
        out = _seal(out)                                    # las rayitas del temblor pueden cerrar un huequito junto a los cuernos
    return out


def _sparks(out, n):
    """Los cohetes que lo asustan, lejos y pequeñitos (sin contorno, encima): estallidos de puntos de colores."""
    dw = ImageDraw.Draw(out)
    bursts = [((7, 6), P['spark']), ((17, 5), P['spark2']), ((12, 12), P['spark3'])][:n]
    for (x, y), c in bursts:
        for ex, ey in ((0, -3), (2, -2), (3, 0), (2, 2), (0, 3), (-2, 2), (-3, 0), (-2, -2)):
            dw.point([(x + ex, y + ey)], fill=c)
        dw.point([(x, y)], fill=c)


def _shake(out, hip, sh, r):
    """Rayitas de temblor a los lados (sin contorno)."""
    dw = ImageDraw.Draw(out)
    x0, y0 = hip[0] - r - 3, hip[1] - 2
    dw.line([(x0, y0), (x0 - 1, y0 + 2)], fill=P['wave'])
    dw.line([(x0 - 1, y0 + 4), (x0, y0 + 6)], fill=P['wave'])
    x1, y1 = sh[0] + 15, sh[1] - 13
    dw.point([(x1, y1), (x1, y1 + 1), (x1 + 1, y1 + 2)], fill=P['sweat'])        # la gotita de sudor


def _seal(out):
    """Rellena con el contorno los huequitos transparentes encerrados (entre las orejas-antena, la cola y el cuerpo): a 1× se
    leerían como un agujero en el cuerpo."""
    w, h = out.size
    px = out.load()
    seen, todo = set(), [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]
    while todo:
        x, y = todo.pop()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h) or px[x, y][3]:
            continue
        seen.add((x, y))
        todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    for y in range(h):
        for x in range(w):
            if not px[x, y][3] and (x, y) not in seen:
                px[x, y] = P['outline']
    return out


def animations():
    """nombre -> (cuadros RGBA, fps): las cinco del contrato, `howl` y las extra de su ficha: `pounce` (su poder) y `scared`."""
    # Veloz y nervioso: corre sobre dos patas, inclinado como un dardo (la cabeza arriba y delante, la cola recta detrás),
    # los pies bajo la cadera y las manos por delante del pecho; se estira y se encoge, las antenas atrás
    run = [
        tony(dy=1, hip=(16, 29), sh=(27, 21), head=(9, -5), feet=((15, -4, 0), (19, 6, 0)), arms=((41, 26), (44, 24)),
             ears='back', tail='stream', dust=((5, 37, 2), (9, 38, 1))),
        tony(dy=-1, hip=(17, 29), sh=(28, 21), head=(9, -5), feet=((16, 2, 4), (20, -2, 0)), arms=((44, 24), (42, 27)),
             ears='back', tail='stream', mouth='open'),
        tony(dy=1, hip=(16, 29), sh=(27, 21), head=(9, -5), feet=((15, 5, 0), (19, -4, 0)), arms=((44, 24), (41, 26)),
             ears='back', tail='stream'),
        tony(dy=-1, hip=(17, 29), sh=(28, 21), head=(9, -5), feet=((16, -2, 0), (20, 2, 4)), arms=((42, 27), (44, 24)),
             ears='back', tail='stream', mouth='open', dust=((9, 38, 1),)),
    ]
    # Como una flecha: se encoge como un muelle (compacto y erguido, alegre: no es la Cacería), sale con la nariz arriba y las
    # patas atrás, y cae con la nariz abajo y las patas ya corriendo
    jump = [
        tony(dy=3, hip=(18, 29), sh=(25, 24), head=(8, -7), feet=((16, -1, 0), (21, 1, 0)), arms=((34, 31), (37, 30)),
             ears='up', tail='low', mouth='open'),
        tony(dy=-6, hip=(16, 32), sh=(27, 26), head=(9, -6), feet=((15, -5, 8), (19, -3, 9)), arms=((41, 28), (44, 27)),
             ears='back', tail='low', mouth='open'),
        tony(dy=-3, hip=(16, 26), sh=(29, 28), head=(9, -6), feet=((16, 5, 5), (21, 7, 6)), arms=((42, 33), (45, 31)),
             ears='back', tail='level'),
    ]
    # El golpe: las manos bajas (encogidas delante de la barriga), la cara en «> <» libre y las antenas caídas
    hurt = [
        tony(dy=1, hip=(17, 29), sh=(25, 24), head=(7, -7), eyes='x', mouth='hurt', ears='wilt', tail='low',
             arms=((34, 33), (37, 33)), stars=True),
        tony(dy=1, hip=(18, 29), sh=(26, 24), head=(7, -7), eyes='x', mouth='hurt', ears='wilt', tail='stream',
             feet=((16, -1, 0), (22, 1, 0)), arms=((34, 33), (37, 34)), stars=True),
    ]
    # Quieto pero atento (siempre al acecho): erguido sobre sus dos zapatillas, la cola baja y una antena que se mueve
    idle = [
        tony(),
        tony(dy=1, ears='twitch', tail='level', arms=((39, 30), (42, 29))),
    ]
    happy = [
        tony(dy=-1, eyes='closed', mouth='open', feet=((15, -1, 3), (21, 1, 3)), arms=((43, 19), (45, 15)), ears='back',
             tail='stream'),
        tony(eyes='closed', mouth='open', arms=((40, 26), (43, 24)), tail='level', ears='twitch'),
    ]
    # Aúlla sentado: la cadera abajo, el pecho arriba y la cabeza al cielo
    howl = [
        tony(hip=(17, 31), sh=(24, 25), head=(8, -7), mouth='howl', tail='stream', feet=((15, 1, 0), (21, 2, 0)),
             arms=((32, 32), (35, 33))),
        tony(hip=(17, 31), sh=(24, 24), head=(9, -7), mouth='howl', tail='stream', feet=((15, 1, 0), (21, 2, 0)),
             arms=((32, 31), (35, 32)), waves=1),
        tony(hip=(17, 31), sh=(24, 24), head=(9, -7), mouth='howl', tail='stream', feet=((15, 1, 0), (21, 2, 0)),
             arms=((32, 31), (35, 32)), waves=2),
    ]
    # Su poder, la Cacería: se agazapa largo y plano (la cola tiesa y vibrando, la mirada fija con la estrella en los ojos, las
    # antenas apuntando a la presa con las puntas encendidas, las manos listas en el suelo) y se lanza estirado con las manos
    # por delante
    pounce = [
        tony(dy=2, hip=(16, 31), sh=(28, 25), head=(9, -5), feet=((14, -2, 0), (20, 2, 0)), arms=((39, 33), (42, 33)),
             eyes='star', mouth='hunt', ears='aim', tail='tense'),
        tony(dy=-2, hip=(16, 30), sh=(29, 24), head=(9, -6), feet=((14, -5, 0), (19, 3, 6)), arms=((43, 25), (45, 27)),
             mouth='open', ears='back', tail='low', dust=((5, 37, 2),)),
    ]
    # Los cohetes: el más valiente se encoge, las antenas pegadas, la cola metida y tiembla
    scared = [
        tony(dy=3, hip=(20, 29), sh=(26, 24), head=(7, -6), feet=((18, -1, 0), (24, 1, 0)), arms=((33, 28), (36, 28)),
             eyes='wide', mouth='wobble', ears='wilt', tail='tuck', sparks=2, shake=True),
        tony(dy=3, hip=(21, 29), sh=(27, 24), head=(7, -6), feet=((18, -1, 0), (24, 1, 0)), arms=((34, 28), (37, 28)),
             eyes='wide', mouth='wobble', ears='wilt', tail='tuck', sparks=3, shake=True),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'pounce': (pounce, 6), 'scared': (scared, 8)}


def portrait():
    """Retrato de 32×32: la cabeza redonda y peluda con la cara y las cejas canosas, los ojos miel, la sonrisa ladeada, las
    dos orejas-antena en «V» con su bolita canosa (enteras, sin cortar), los cuernitos en la frente y el collar azul con la
    corbatita de papel."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    for base, mid, tip, far in (((11, 10), (8, 7), (6, 4), True), ((19, 10), (21, 7), (23, 4), False)):
        d.line([base, mid, tip], fill=P['coat_mid'] if far else P['coat_light'], width=1)
        _ell(d, tip[0], tip[1], 2, 2, P['coat_light'] if far else P['grizzle'])
        d.point([(tip[0] - 1, tip[1] - 1)], fill=P['grizzle_light'])
        d.point([(tip[0] + 1, tip[1] + 1)], fill=P['coat_light'] if not far else P['coat_mid'])
    _ell(d, 15, 29, 12, 5, P['coat_dark'])
    for mx, my in ((4, 14), (3, 19), (26, 14), (27, 19)):                       # los mechones de las mejillas
        _ell(d, mx, my, 2, 3, P['coat'])
    _ell(d, 15, 17, 11, 9, P['coat'])
    _ell(d, 10, 11, 4, 2, P['coat_mid'])
    _ell(d, 15, 22, 4, 2, P['grizzle'])
    d.rectangle([12, 21, 18, 21], fill=P['grizzle_light'])
    _ell(d, 15, 28, 3, 3, P['grizzle'])
    for x in (16, 7):
        _eye(d, x, 12, 7, 'open')
    d.line([(18, 10), (21, 10)], fill=P['grizzle_light'])                      # las cejas canosas
    d.line([(8, 10), (11, 10)], fill=P['grizzle'])
    d.line([(13, 22), (14, 23), (16, 23), (17, 22)], fill=P['mouth'])
    d.point([(18, 21)], fill=P['mouth'])
    d.rectangle([5, 19, 6, 19], fill=P['blush'])
    d.rectangle([23, 19, 24, 19], fill=P['blush'])
    _horn(d, 13, 9, True)
    _horn(d, 17, 9, False)
    d.arc([5, 18, 25, 30], 30, 150, fill=P['collar_edge'], width=3)
    d.arc([5, 17, 25, 29], 30, 150, fill=P['collar'], width=2)
    d.polygon([(14, 27), (16, 27), (17, 29), (13, 29)], fill=P['tag'])
    d.point([(15, 28)], fill=P['dot'])
    _rim(im)
    return outlined(im, P['outline'])
