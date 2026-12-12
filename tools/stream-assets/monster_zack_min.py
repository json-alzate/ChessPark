"""
Zack, versión minimalista (la receta de `monster_nannukk_min.py`). La primera, de capas (un yeti), sigue en `monster_zack.py`.

Un **monstruo sereno** de bloque único: un huevo alto y esponjoso (una sola masa), dos ojos, una sonrisa tranquila, brazos y pies cortitos,
dos cuernos largos y muy pocos colores. Sin cola ni hocico.
- Sigue siendo Zack, el señor de la manada: gorro casi negro que baja en pico al entrecejo con las cejas blancas del husky, cara y pecho
  blancos, lomo gris plomo, **collar amarillo** con su chapita de hielo.
- **Su única exageración, el ojo azul** (el derecho: el más cercano a quien mira, a la izquierda del dibujo): grande, delineado y con dos brillos. El otro, castaño, es pequeño y está medio cerrado (sereno).
- **Silueta alta y vertical** (Nannukk es un bolón ancho) y **cuernos largos en media luna hacia atrás**, como un sabio anciano.
- **Ligero y elegante:** corre de puntillas, salta recto y estirado y cae despacio con los brazos abiertos, sin polvo (`jump`).
- **Poder (`freeze`):** exhala un vaho helado con copitos. Aúlla con calma, con la cabeza en alto (`howl`).
- Misma celda que el resto de la talla L (58×47). Pies en el suelo.

    ./.venv/bin/python preview_monster_zack_min.py
"""
import math

from PIL import Image, ImageChops, ImageDraw

from pixel import C, layer, outlined

W, H = 54, 44
GROUND = H - 1
COLLAR = '#ffd447'
CX, CY = 24, 24  # centro del huevo
RX, RY = 13, 17

META = {'id': 'zack_monstruo', 'name': 'Zack (monstruo)', 'size': 'L', 'cell': (58, 47), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'huevo alto y sereno, gorro oscuro con cejas blancas, un ojo azul enorme y otro castaño medio cerrado, cuernos largos en media luna, collar amarillo; exhala vaho helado'}

P = dict(
    gray=C('#8a8f9e'), gray_dark=C('#646879'), gray_light=C('#b9bdc9'), cap=C('#34333f'), cap_dark=C('#26252f'),
    white=C('#f7f5ee'), white_shade=C('#dcd9cf'), lid=C('#c9c5ba'),
    horn=C('#eadfc2'), horn_dark=C('#bba982'), horn_back=C('#cdbf9a'),
    iris=C('#7fd6ff'), iris_dark=C('#3f9fd8'), brown=C('#8a5a2b'), pupil=C('#241a18'), shine=C('#ffffff'),
    mouth=C('#5a1f2b'), tongue=C('#ff8a9b'),
    collar=C(COLLAR), collar_edge=C('#b88f1a'), tag=C('#cfeeff'), tag_edge=C('#6fb4e0'),
    cookie_a=C('#6b3d1e'), cookie_b=C('#e8cfa0'),
    vapor=C('#e6f6ff'), vapor_edge=C('#8fd0f5'), snow=C('#ffffff'), wave=C('#dfe6f2'),
    outline=C('#1f191c'), star=C('#ffd24a'),
)


def _ell(d, cx, cy, rx, ry, c):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c)


def _paint(im, clip, color, fn):
    """Pinta `color` donde `fn` dibuja, recortado por la máscara `clip` (así las manchas no se salen del cuerpo)."""
    mask = Image.new('L', im.size, 0)
    fn(ImageDraw.Draw(mask))
    im.paste(color, (0, 0), ImageChops.multiply(mask, clip))


def _bezier(p0, p1, p2, n=14):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / (n - 1) for i in range(n))]


def _horn(d, p0, p1, p2, color, ring):
    """Un cuerno en media luna: se afina hacia la punta y lleva dos anillos."""
    pts = _bezier(p0, p1, p2)
    for i, (x, y) in enumerate(pts):
        r = 3.3 - 2.3 * (i / (len(pts) - 1))
        d.ellipse([x - r, y - r, x + r, y + r], fill=color)
    for i in (3, 6):
        x, y = pts[i]
        d.rectangle([round(x) - 1, round(y) - 1, round(x) + 1, round(y) + 1], outline=ring)


def _foot(d, x, lift):
    b = GROUND - lift
    d.rectangle([x - 4, b - 4, x + 4, b], fill=P['white'])
    d.point([(x - 4, b - 4), (x + 4, b - 4), (x - 4, b), (x + 4, b)], fill=(0, 0, 0, 0))
    d.line([(x, b - 2), (x, b - 1)], fill=P['white_shade'])


def _blue_eye(d, x, y, state):
    """El ojo azul, su rasgo: grande, con aro oscuro, iris hielo con sombra, pupila y dos brillos."""
    if state == 'open':
        _ell(d, x, y, 5, 6, P['outline'])
        _ell(d, x, y, 4, 5, P['iris'])
        d.rectangle([x - 3, y + 1, x + 3, y + 4], fill=P['iris_dark'])
        _ell(d, x, y + 1, 2, 2, P['pupil'])
        d.point([(x - 2, y - 3), (x - 1, y - 3), (x + 2, y + 2)], fill=P['shine'])
    elif state == 'happy':
        d.line([(x - 4, y + 1), (x, y - 3), (x + 4, y + 1)], fill=P['outline'], width=2)
    else:
        d.line([(x - 3, y - 3), (x + 3, y + 3)], fill=P['outline'], width=2)
        d.line([(x - 3, y + 3), (x + 3, y - 3)], fill=P['outline'], width=2)


def _brown_eye(d, x, y, state):
    """El castaño: pequeño y con el párpado a medias (sereno, no aburrido)."""
    if state == 'half':
        _ell(d, x, y, 3, 3, P['outline'])
        _ell(d, x, y, 2, 2, P['brown'])
        d.point([(x + 1, y + 1)], fill=P['pupil'])
        d.rectangle([x - 3, y - 3, x + 3, y - 1], fill=P['lid'])
        d.line([(x - 3, y - 1), (x + 3, y - 1)], fill=P['outline'])
    elif state == 'closed':
        d.line([(x - 3, y), (x - 1, y + 1), (x + 1, y + 1), (x + 3, y)], fill=P['outline'], width=1)
    else:
        d.line([(x - 2, y - 2), (x + 2, y + 2)], fill=P['outline'], width=1)
        d.line([(x - 2, y + 2), (x + 2, y - 2)], fill=P['outline'], width=1)


def _small_cookie(d, cx, cy):
    """La galleta del tablero, pequeña (8×8, damero): el guiño al panadero."""
    for y in range(cy - 4, cy + 4):
        for x in range(cx - 4, cx + 4):
            if (x - cx + 0.5) ** 2 + (y - cy + 0.5) ** 2 <= 16:
                edge = (x - cx + 0.5) ** 2 + (y - cy + 0.5) ** 2 > 9
                d.point([(x, y)], fill=P['outline'] if edge else (P['cookie_a'] if ((x - cx + 4) // 2 + (y - cy + 4) // 2) % 2 == 0 else P['cookie_b']))


def _vapor(d, x, y, big):
    """El vaho helado del poder: nubecitas pálidas con borde azul (para que se vean sobre cielo claro) y copitos."""
    puffs = ((0, 0, 3), (5, -1, 4), (11, -3, 4), (17, -2, 3)) if big else ((0, 0, 3), (5, 0, 3))
    for dx, dy, r in puffs:
        _ell(d, x + dx, y + dy, r + 1, r + 1, P['vapor_edge'])
    for dx, dy, r in puffs:
        _ell(d, x + dx, y + dy, r, r, P['vapor'])
    if big:
        for fx, fy in ((x + 6, y - 7), (x + 13, y + 4), (x + 18, y - 8), (x + 9, y + 6)):
            d.point([(fx, fy), (fx - 1, fy), (fx + 1, fy), (fx, fy - 1), (fx, fy + 1)], fill=P['snow'])


def monster(dy=0, squash=0, wide=0, feet=(0, 0), blue='open', brown='half', mouth='smile', arms='down', stars=False, look_up=False,
            lines=False, waves=0, cookie=False, vapor=0):
    """Un cuadro. `feet` = cuánto se levanta cada pie. `arms`: `down`, `out` o `up`. `look_up` echa la cabeza atrás (aullido).
    `cookie` pone una galleta en la mano de delante. `vapor` 0, 1 (poco) o 2 (mucho): el aliento helado del poder."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    cy = CY + dy
    rx, ry = RX + wide, RY - squash
    fy = -3 if look_up else 0
    fx = CX + 2

    # cuernos (por detrás): el de atrás, un tono más oscuro
    _horn(d, (CX - 7, cy - 13), (CX - 15, cy - 28), (CX - 20, cy - 15), P['horn_back'], P['horn_dark'])
    _horn(d, (CX + 7, cy - 13), (CX + 15, cy - 28), (CX + 18, cy - 15), P['horn'], P['horn_dark'])

    _foot(d, CX - 6, feet[0])
    _foot(d, CX + 7, feet[1])

    # brazos grises con manopla blanca (por detrás del cuerpo: solo se ve lo que sale)
    for sx, sign in ((CX - rx + 1, -1), (CX + rx - 1, 1)):
        ex, ey = {'down': (sx + sign * 3, cy + 12), 'up': (sx + sign * 4, cy - 6), 'out': (sx + sign * 8, cy + 4)}[arms]
        d.line([(sx, cy + 5), (ex, ey)], fill=P['gray_dark'], width=6)
        d.line([(sx, cy + 5), (ex, ey)], fill=P['gray'], width=4)
        _ell(d, ex, ey, 3, 3, P['outline'])
        _ell(d, ex, ey, 2, 2, P['white'])

    # el huevo: una sola masa gris, con la cara y el pecho blancos, el gorro oscuro y la barriga clara
    clip = Image.new('L', im.size, 0)
    ImageDraw.Draw(clip).ellipse([CX - rx, cy - ry, CX + rx, cy + ry], fill=255)
    _ell(d, CX, cy + 1, rx, ry, P['gray_dark'])
    _ell(d, CX, cy, rx, ry, P['gray'])
    _paint(im, clip, P['gray_light'], lambda m: m.ellipse([CX - 9, cy + 12, CX + 11, cy + ry + 6], fill=255))
    _paint(im, clip, P['white'], lambda m: m.ellipse([fx - 10, cy - 8 + fy, fx + 10, cy + 15], fill=255))
    _paint(im, clip, P['white'], lambda m: m.polygon([(fx - 6, cy + 11), (fx + 6, cy + 11), (fx + 1, cy + 19)], fill=255))
    _paint(im, clip, P['cap'], lambda m: m.polygon(
        [(0, 0), (W, 0), (W, cy - 9 + fy), (fx + 14, cy - 9 + fy), (fx + 6, cy - 6 + fy), (fx, cy - 3 + fy), (fx - 6, cy - 6 + fy), (fx - 14, cy - 9 + fy), (0, cy - 9 + fy)],
        fill=255))
    _paint(im, clip, P['cap_dark'], lambda m: m.ellipse([CX - rx - 2, cy - ry - 4, CX - 3, cy - 6], fill=255))
    # cejas blancas del husky sobre los ojos, el castaño (pequeño) y el azul (grande)
    for x in (fx - 7, fx + 5):
        d.rectangle([x, cy - 8 + fy, x + 2, cy - 7 + fy], fill=P['white'])
    # el ojo azul es el derecho de Zack: el más cercano a quien mira (el sprite mira a la derecha), a la izquierda del dibujo
    _blue_eye(d, fx - 6, cy - 1 + fy, blue)
    _brown_eye(d, fx + 5, cy - 1 + fy, brown)

    # la boca: una sonrisa tranquila (o el aullido en «O», o el soplo del poder)
    my = cy + 7 + fy
    if mouth == 'smile':
        d.arc([fx - 6, my - 5, fx + 8, my + 4], 20, 160, fill=P['mouth'], width=2)
    elif mouth == 'howl':
        _ell(d, fx + 1, my + 1, 3, 5, P['mouth'])
        d.rectangle([fx, my + 3, fx + 2, my + 5], fill=P['tongue'])
    elif mouth == 'blow':
        _ell(d, fx + 1, my, 2, 2, P['mouth'])
    else:
        d.line([(fx - 3, my), (fx + 4, my)], fill=P['mouth'], width=2)

    # collar amarillo con su chapita de hielo
    d.arc([CX - rx + 1, cy - 1, CX + rx - 1, cy + 14], 15, 165, fill=P['collar_edge'], width=3)
    d.arc([CX - rx + 1, cy - 2, CX + rx - 1, cy + 13], 15, 165, fill=P['collar'], width=2)
    _ell(d, CX + 1, cy + 13, 2, 2, P['tag_edge'])
    d.point([(CX + 1, cy + 13)], fill=P['tag'])

    if cookie:
        _small_cookie(d, CX + rx + 2, cy + 14)
    if vapor:
        _vapor(d, fx + 12, my + 1, vapor == 2)
    if lines:
        for x in (4, 49):
            d.line([(x, cy - 12), (x, cy - 6)], fill=P['wave'])
    for i in range(waves):
        r = 5 + i * 4
        d.arc([fx + 9 - r, cy - 16 - r, fx + 9 + r, cy - 16 + r], -70, 30, fill=P['wave'], width=1)
    if stars:
        for sx, sy in ((CX - 2, 2), (CX + 12, 5)):
            d.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['star'])
    return outlined(im, P['outline'])


def animations():
    """nombre -> (cuadros, fps): las cinco del contrato más `howl` y `freeze` (su pose de poder)."""
    run = [
        monster(feet=(0, 4)),
        monster(dy=-1, feet=(1, 1)),
        monster(feet=(4, 0)),
        monster(dy=-1, feet=(1, 1)),
    ]
    # Ligero y elegante: casi no se agacha, sube recto y estirado, y cae despacio con los brazos abiertos
    jump = [
        monster(dy=1, squash=1, brown='closed', feet=(0, 0)),
        monster(dy=-2, squash=-1, feet=(6, 6), arms='out', lines=True),
        monster(dy=-1, feet=(3, 2), arms='out'),
    ]
    hurt = [
        monster(dy=1, squash=1, blue='x', brown='x', mouth='flat', stars=True),
        monster(dy=1, blue='x', brown='x', mouth='flat', stars=True, feet=(1, 0)),
    ]
    idle = [monster(cookie=True), monster(dy=1, squash=1, cookie=True)]
    # Su guiño: el ojo azul abierto y el castaño cerrado, con un saltito
    happy = [
        monster(dy=-2, brown='closed', feet=(3, 3), arms='out'),
        monster(brown='closed', arms='out'),
    ]
    howl = [
        monster(look_up=True, blue='happy', brown='closed', mouth='howl', arms='out'),
        monster(dy=-1, look_up=True, blue='happy', brown='closed', mouth='howl', arms='out', waves=1),
        monster(dy=-1, look_up=True, blue='happy', brown='closed', mouth='howl', arms='out', waves=2),
    ]
    freeze = [
        monster(mouth='blow', arms='out', vapor=1),
        monster(dy=-1, mouth='blow', arms='out', vapor=2),
    ]
    return {'run': (run, 10), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'freeze': (freeze, 4)}


def portrait():
    """Retrato de 32×32: la cara con el gorro, las cejas, el ojo azul grande, el castaño, los cuernos y el collar."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    _horn(d, (7, 8), (2, 0), (0, 11), P['horn_back'], P['horn_dark'])
    _horn(d, (21, 8), (28, 0), (29, 11), P['horn'], P['horn_dark'])
    clip = Image.new('L', im.size, 0)
    ImageDraw.Draw(clip).ellipse([3, 3, 27, 28], fill=255)
    _ell(d, 15, 16, 12, 13, P['gray_dark'])
    _ell(d, 15, 15, 12, 12, P['gray'])
    _paint(im, clip, P['white'], lambda m: m.ellipse([6, 9, 26, 28], fill=255))
    _paint(im, clip, P['cap'], lambda m: m.polygon([(0, 0), (30, 0), (30, 11), (24, 11), (18, 14), (15, 16), (12, 14), (6, 11), (0, 11)], fill=255))
    d.rectangle([8, 10, 10, 11], fill=P['white'])
    d.rectangle([19, 10, 21, 11], fill=P['white'])
    _blue_eye(d, 10, 17, 'open')
    _brown_eye(d, 20, 17, 'half')
    d.arc([12, 19, 22, 26], 25, 155, fill=P['mouth'], width=2)
    d.arc([4, 20, 26, 31], 15, 165, fill=P['collar_edge'], width=3)
    d.arc([4, 19, 26, 30], 15, 165, fill=P['collar'], width=2)
    return outlined(im, P['outline'])
