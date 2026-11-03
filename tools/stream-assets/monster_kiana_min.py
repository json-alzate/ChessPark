"""
Kiana, versión minimalista (la receta de `monster_nannukk_min.py` y `monster_zack_min.py`). La primera, de capas, sigue en `monster_kiana.py`.

Una **almohada viva** de bloque único: un cuerpo compacto (36×26) con el lomo hundido (una sola masa), dos ojos, una sonrisa suave, brazos y pies
cortitos, dos cuernitos romos y muy pocos colores. Sin cola ni hocico.
- Sigue siendo Kiana, la serenísima: manto cobrizo en el lomo y los lados, gorro redondo con un piquito entre los ojos y la **cara blanca y abierta**,
  ojos ámbar **entrecerrados de dormilona** (el párpado es pelaje: se funde con el gorro y los ojos no cambian entre cuadros), barriga y piecitos blancos y un **collar fino rosa antiguo** con tres tachuelas.
- **Su única exageración, el cuerpo de almohada** (ancho, bajo y mullido): se lee distinta del bolón de Nannukk y del huevo alto de Zack.
- **Cuernitos romos como orejitas dobladas**, en las dos esquinas de arriba y caídos hacia fuera.
- **Corre ligera y juguetona** (rebota en cada paso) y **rebota al saltar**: se aplasta, sale estirada y cae redondita.
- **Poder (`dig`):** con la cara al suelo desentierra una galleta (tierra volando y un brillo). Quieta, **se echa a dormir** (`sleep`).
- Misma celda que el resto de la talla L (58×47). Pies en el suelo.

    ./.venv/bin/python preview_monster_kiana_min.py
"""
import math

from PIL import Image, ImageChops, ImageDraw

from pixel import C, layer, outlined

W, H = 54, 44
GROUND = H - 1
COLLAR = '#c98a9c'
CX, CY = 26, 26  # centro de la almohada
HW, HH = 18, 13  # medio ancho y medio alto: una almohada más cuadrada, no un pan de molde

META = {'id': 'kiana_monstruo', 'name': 'Kiana (monstruo)', 'size': 'L', 'cell': (58, 47), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'almohada viva cobriza y blanca, cara blanca y abierta, ojos ámbar dormilones, cuernitos romos hacia delante, collar fino rosa antiguo; desentierra galletas y se echa a dormir'}

P = dict(
    copper=C('#c8663a'), copper_dark=C('#9a4a28'), copper_light=C('#e0894f'),
    white=C('#f8f2e6'), white_shade=C('#ddd3bf'), lid=C('#c8663a'),
    horn=C('#ecdfc0'), horn_dark=C('#b9a47e'),
    amber=C('#f0a830'), amber_dark=C('#c07a18'), pupil=C('#2a1a14'), shine=C('#ffffff'),
    mouth=C('#6a2a2e'), tongue=C('#ff8a9b'),
    collar=C(COLLAR), collar_edge=C('#8c5363'), stud=C('#eef0f4'),
    cookie_a=C('#6b3d1e'), cookie_b=C('#e8cfa0'),
    dirt=C('#7a5230'), dirt_light=C('#a47a4c'), glint=C('#fff3b0'), wave=C('#dfe6f2'), zzz=C('#5d7bd6'),
    outline=C('#1f191c'), star=C('#ffd24a'),
)
CLEAR = (0, 0, 0, 0)


def _ell(d, cx, cy, rx, ry, c):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c)


def _paint(im, clip, color, fn):
    """Pinta `color` donde `fn` dibuja, recortado por la máscara `clip` (así las manchas no se salen del cuerpo)."""
    mask = Image.new('L', im.size, 0)
    fn(ImageDraw.Draw(mask))
    im.paste(color, (0, 0), ImageChops.multiply(mask, clip))


def _bezier(p0, p1, p2, n=10):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / (n - 1) for i in range(n))]


def _horn(d, p0, p1, p2):
    """Un cuernito romo (una orejita doblada): sube desde la esquina de la almohada y cae hacia fuera, con un anillo oscuro."""
    pts = _bezier(p0, p1, p2)
    for i, (x, y) in enumerate(pts):
        r = 3.0 - 1.3 * (i / (len(pts) - 1))
        d.ellipse([x - r, y - r, x + r, y + r], fill=P['horn'])
    x, y = pts[4]
    d.rectangle([round(x) - 1, round(y) - 1, round(x) + 1, round(y) + 1], outline=P['horn_dark'])


def _foot(d, x, lift):
    b = GROUND - lift
    d.rectangle([x - 4, b - 4, x + 4, b], fill=P['white'])
    d.point([(x - 4, b - 4), (x + 4, b - 4), (x - 4, b), (x + 4, b)], fill=CLEAR)
    d.line([(x, b - 2), (x, b - 1)], fill=P['white_shade'])


def _eye(d, x, y, state):
    """Ojo ámbar de dormilona: aro oscuro, iris ámbar, pupila y brillo, con el párpado a medias (o cerrado, contento o de choque)."""
    if state == 'sleepy':
        # ojo redondo y tranquilo: el párpado de arriba es pelaje cobrizo (tapa un tercio) y se funde con el gorro
        _ell(d, x, y, 4, 4, P['outline'])
        _ell(d, x, y + 1, 3, 3, P['amber'])
        d.rectangle([x - 2, y + 2, x + 2, y + 3], fill=P['amber_dark'])
        d.rectangle([x, y, x + 1, y + 2], fill=P['pupil'])
        d.point([(x - 2, y)], fill=P['shine'])
        d.rectangle([x - 4, y - 4, x + 4, y - 2], fill=P['lid'])
        d.line([(x - 3, y - 2), (x + 3, y - 2)], fill=P['outline'])
    elif state == 'open':
        _ell(d, x, y, 4, 4, P['outline'])
        _ell(d, x, y, 3, 3, P['amber'])
        d.rectangle([x - 2, y + 1, x + 2, y + 2], fill=P['amber_dark'])
        d.rectangle([x, y - 1, x + 1, y + 1], fill=P['pupil'])
        d.point([(x - 2, y - 2)], fill=P['shine'])
    elif state == 'closed':
        d.line([(x - 4, y - 1), (x - 2, y + 1), (x + 2, y + 1), (x + 4, y - 1)], fill=P['outline'], width=1)
    elif state == 'happy':
        d.line([(x - 4, y + 1), (x, y - 3), (x + 4, y + 1)], fill=P['outline'], width=2)
    else:
        d.line([(x - 3, y - 3), (x + 3, y + 3)], fill=P['outline'], width=2)
        d.line([(x - 3, y + 3), (x + 3, y - 3)], fill=P['outline'], width=2)


def _small_cookie(d, cx, cy):
    """La galleta del tablero, pequeña (8×8, damero): el guiño al panadero."""
    for y in range(cy - 4, cy + 4):
        for x in range(cx - 4, cx + 4):
            r2 = (x - cx + 0.5) ** 2 + (y - cy + 0.5) ** 2
            if r2 <= 16:
                color = P['outline'] if r2 > 9 else (P['cookie_a'] if ((x - cx + 4) // 2 + (y - cy + 4) // 2) % 2 == 0 else P['cookie_b'])
                d.point([(x, y)], fill=color)


def _zzz(d, x, y, size):
    """Una «z» del sueño (5 o 7 px) con su borde claro para que se lea sobre el fondo."""
    n = 5 if size == 1 else 7
    for color, off in ((P['outline'], 1), (P['zzz'], 0)):
        d.line([(x, y), (x + n, y), (x, y + n), (x + n, y + n)], fill=color, width=1 + off)


def monster(dy=0, squash=0, wide=0, feet=(0, 0), eyes='sleepy', mouth='smile', arms='down', stars=False, look_up=False, lines=False,
            waves=0, cookie=False, dig=False, sleep=0, face_dy=0):
    """Un cuadro. `squash` aplasta la almohada (con `dy` igual, los pies no se despegan). `feet` = cuánto se levanta cada pie.
    `arms`: `down`, `out` o `up`. `look_up` echa la cara al cielo (aullido). `dig` pone la cara al suelo con la galleta que asoma.
    `sleep` 1 o 2 echa a Kiana a dormir (con una «z» de cada tamaño)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    cy = CY + dy
    hw, hh = HW + wide, HH - squash
    fy = (-3 if look_up else 0) + face_dy
    fx = CX + 2

    if not sleep:
        _foot(d, CX - 8, feet[0])
        _foot(d, CX + 8, feet[1])

    # los cuernitos romos, uno en cada esquina de arriba, curvados hacia delante
    top = cy - hh
    _horn(d, (CX - 10, top + 4), (CX - 15, top - 7), (CX - 20, top - 1))
    _horn(d, (CX + 10, top + 4), (CX + 15, top - 7), (CX + 20, top - 1))

    # brazos cobrizos con manopla blanca (por detrás del cuerpo: solo se ve lo que sale)
    if not sleep:
        for sx, sign in ((CX - hw + 2, -1), (CX + hw - 2, 1)):
            ex, ey = {'down': (sx + sign * 3, cy + 9), 'up': (sx + sign * 4, cy - 7), 'out': (sx + sign * 8, cy + 3)}[arms]
            d.line([(sx, cy + 3), (ex, ey)], fill=P['copper_dark'], width=6)
            d.line([(sx, cy + 3), (ex, ey)], fill=P['copper'], width=4)
            _ell(d, ex, ey, 3, 3, P['outline'])
            _ell(d, ex, ey, 2, 2, P['white'])

    # la almohada: un rectángulo muy redondeado, con el lomo hundido en medio
    clip = Image.new('L', im.size, 0)
    cd = ImageDraw.Draw(clip)
    box = [CX - hw, cy - hh, CX + hw, cy + hh]
    radius = min(9, hh)
    cd.rounded_rectangle(box, radius=radius, fill=255)
    cd.ellipse([CX - 7, top - 4, CX + 7, top + 1], fill=0)
    d.rounded_rectangle([CX - hw, cy - hh + 1, CX + hw, cy + hh + 1], radius=radius, fill=P['copper_dark'])
    d.rounded_rectangle(box, radius=radius, fill=P['copper'])
    d.ellipse([CX - 7, top - 4, CX + 7, top + 1], fill=CLEAR)
    _paint(im, clip, P['copper_light'], lambda m: m.rounded_rectangle([CX - hw + 3, top + 1, CX + hw - 3, top + 4], radius=2, fill=255))
    # cara y pecho blancos, con el piquito del gorro entre los ojos y la barriga
    _paint(im, clip, P['white'], lambda m: m.ellipse([fx - 13, cy - 7 + fy, fx + 13, cy + hh + 6], fill=255))
    _paint(im, clip, P['copper'], lambda m: m.polygon([(fx - 4, cy - 8 + fy), (fx + 4, cy - 8 + fy), (fx, cy - 2 + fy)], fill=255))
    # cejas blancas del husky
    for x in (fx - 9, fx + 6):
        d.rectangle([x, cy - 10 + fy, x + 2, cy - 9 + fy], fill=P['white'])

    # ojos ámbar y sonrisa suave (o el aullido, el hocico al suelo...)
    ey = cy - 3 + fy
    _eye(d, fx - 6, ey, eyes)
    _eye(d, fx + 6, ey, eyes)
    my = cy + 5 + fy
    if mouth == 'smile':
        d.arc([fx - 6, my - 4, fx + 6, my + 3], 20, 160, fill=P['mouth'], width=2)
    elif mouth == 'howl':
        _ell(d, fx, my + 1, 3, 5, P['mouth'])
        d.rectangle([fx - 1, my + 3, fx + 1, my + 5], fill=P['tongue'])
    elif mouth == 'flat':
        d.line([(fx - 3, my), (fx + 3, my)], fill=P['mouth'], width=2)
    elif mouth == 'snore':
        _ell(d, fx, my, 2, 1, P['mouth'])

    # collar fino rosa antiguo con tres tachuelas
    d.arc([CX - hw + 3, cy - 2, CX + hw - 3, cy + 12], 15, 165, fill=P['collar_edge'], width=3)
    d.arc([CX - hw + 3, cy - 3, CX + hw - 3, cy + 11], 15, 165, fill=P['collar'], width=2)
    # las tres tachuelas, sobre el collar, en las posiciones 60°, 90° y 120° de su arco
    for deg in (62, 90, 118):
        a = math.radians(deg)
        d.rectangle([round(CX + (hw - 3) * math.cos(a)), round(cy + 4 + 7 * math.sin(a)) - 1, round(CX + (hw - 3) * math.cos(a)) + 1, round(cy + 4 + 7 * math.sin(a))], fill=P['stud'])

    if cookie:
        _small_cookie(d, CX + hw + 1, cy + 10)
    if dig:
        # tierra volando por encima del lomo y la galleta que asoma de un montoncito, con su brillo
        for x, y, c in ((CX - 9, top - 6, 'dirt'), (CX - 2, top - 10, 'dirt_light'), (CX + 6, top - 7, 'dirt'), (CX + 14, top - 11, 'dirt_light'), (CX + 21, top - 4, 'dirt')):
            d.rectangle([x, y, x + 2, y + 2], fill=P[c])
        mx = CX + hw - 1
        d.ellipse([mx - 5, GROUND - 5, mx + 7, GROUND + 3], fill=P['dirt'])
        _small_cookie(d, mx + 1, GROUND - 7)
        for sx, sy in ((mx + 7, GROUND - 14), (mx - 5, GROUND - 12)):
            d.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['glint'])
    if sleep:
        _zzz(d, CX + hw - 8, top - 4 if sleep == 1 else top - 12, sleep)
    if lines:
        for x in (3, 50):
            d.line([(x, cy - 12), (x, cy - 6)], fill=P['wave'])
    for i in range(waves):
        r = 5 + i * 4
        d.arc([fx + 8 - r, top - 6 - r, fx + 8 + r, top - 6 + r], -70, 30, fill=P['wave'], width=1)
    if stars:
        for sx, sy in ((CX - 8, 3), (CX + 12, 5)):
            d.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['star'])
    return outlined(im, P['outline'])


def animations():
    """nombre -> (cuadros, fps): las cinco del contrato más `howl`, `dig` (su poder) y `sleep` (se echa a dormir)."""
    # Juguetona: rebota en cada paso (la almohada se aplasta al apoyar y se estira en el aire)
    run = [
        monster(dy=2, squash=2, wide=1, feet=(0, 3)),
        monster(dy=-1, squash=-1, feet=(2, 2)),
        monster(dy=2, squash=2, wide=1, feet=(3, 0)),
        monster(dy=-1, squash=-1, feet=(2, 2)),
    ]
    # Rebota al saltar: se aplasta, sale estirada con los pies recogidos y cae redondita
    jump = [
        monster(dy=3, squash=3, wide=2, mouth='flat', eyes='closed'),
        monster(dy=-4, squash=-2, feet=(5, 5), arms='out', lines=True),
        monster(dy=-2, squash=-1, feet=(3, 2), arms='out'),
    ]
    hurt = [
        monster(dy=2, squash=2, eyes='x', mouth='flat', stars=True),
        monster(dy=2, squash=1, eyes='x', mouth='flat', stars=True, feet=(1, 0)),
    ]
    idle = [monster(cookie=True), monster(dy=1, squash=1, cookie=True, eyes='closed')]
    happy = [
        monster(dy=-3, eyes='happy', feet=(3, 3), arms='out'),
        monster(eyes='happy', arms='out'),
    ]
    howl = [
        monster(look_up=True, eyes='closed', mouth='howl', arms='out'),
        monster(dy=-1, look_up=True, eyes='closed', mouth='howl', arms='out', waves=1),
        monster(dy=-1, look_up=True, eyes='closed', mouth='howl', arms='out', waves=2),
    ]
    # Su poder: la cara al suelo, desentierra una galleta y la tierra vuela
    dig = [
        monster(dy=3, squash=3, wide=2, face_dy=3, eyes='closed', mouth='flat', dig=True),
        monster(dy=4, squash=4, wide=2, face_dy=3, eyes='happy', mouth='flat', dig=True, feet=(0, 1)),
    ]
    # Quieta, se echa a dormir: aplastada como una almohada, ojos cerrados y la «z»
    sleep = [
        monster(dy=7, squash=7, wide=3, face_dy=2, eyes='closed', mouth='snore', sleep=1),
        monster(dy=8, squash=8, wide=3, face_dy=2, eyes='closed', mouth='snore', sleep=2),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'dig': (dig, 6), 'sleep': (sleep, 2)}


def portrait():
    """Retrato de 32×32: la cara blanca y abierta con el gorro cobrizo, los ojos dormilones, los cuernitos y el collar."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    _horn(d, (7, 9), (2, 1), (0, 8))
    _horn(d, (22, 9), (27, 1), (29, 8))
    clip = Image.new('L', im.size, 0)
    ImageDraw.Draw(clip).rounded_rectangle([1, 6, 28, 28], radius=9, fill=255)
    d.rounded_rectangle([1, 7, 28, 29], radius=9, fill=P['copper_dark'])
    d.rounded_rectangle([1, 6, 28, 28], radius=9, fill=P['copper'])
    _paint(im, clip, P['white'], lambda m: m.ellipse([4, 11, 27, 31], fill=255))
    _paint(im, clip, P['copper'], lambda m: m.polygon([(12, 11), (18, 11), (15, 16)], fill=255))
    d.rectangle([6, 11, 8, 12], fill=P['white'])
    d.rectangle([21, 11, 23, 12], fill=P['white'])
    _eye(d, 10, 17, 'sleepy')
    _eye(d, 20, 17, 'sleepy')
    d.arc([10, 19, 20, 26], 20, 160, fill=P['mouth'], width=2)
    d.arc([3, 21, 27, 33], 15, 165, fill=P['collar_edge'], width=3)
    d.arc([3, 20, 27, 32], 15, 165, fill=P['collar'], width=2)
    return outlined(im, P['outline'])
