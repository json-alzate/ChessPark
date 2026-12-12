"""
Tormenta, versión minimalista (la receta de `monster_nannukk_min.py`, `monster_zack_min.py`, `monster_kiana_min.py` y `monster_choco_min.py`). La primera,
de capas, sigue en `monster_tormenta.py`.

La **locura** de la manada (el diablo de Tasmania), de bloque único: una **gota inclinada hacia delante** (ancha abajo, la cabeza adelantada arriba), canela
claro con la cara y la barriga crema, muy pocos colores y sin hocico ni cola.
- Sigue siendo Tormenta: canela claro de pelo corto, una **oreja medio caída** y el **collar negro torcido** con su chapita plateada colgando de lado.
- **Su única exageración, el pelo de punta:** una cresta de mechones romos, cada uno hacia un lado, como recién salida de un torbellino. Con ella la
  silueta entera parece un remolino.
- **Cara de loca (amable):** ojos desorbitados **de distinto tamaño** con las pupilas **cada una por su lado** y una sonrisa enorme con la lengua al viento.
- **Impredecible:** corre en zigzag (cada paso se inclina distinto) con dos rayas de viento alrededor; salta disparada y aterriza torcida.
- **Poder (`spin`):** se vuelve un torbellino (un embudo de bandas que gira, del que asoman la cresta y los ojos). Al acabar, **`dizzy`**: ojos en espiral.
- Misma celda que antes (54×43, talla M). Pies en el suelo.

    ./.venv/bin/python preview_monster_tormenta_min.py
"""
import math

from PIL import Image, ImageChops, ImageDraw

from pixel import C, layer, outlined

W, H = 50, 40
GROUND = H - 1
COLLAR = '#2a2a31'
BX, BY = 23, 29  # centro del cuerpo (la base ancha de la gota)
HX, HY = 27, 17  # centro de la cabeza (adelantada)

META = {'id': 'tormenta_monstruo', 'name': 'Tormenta (monstruo)', 'size': 'M', 'cell': (54, 43), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'gota canela claro inclinada hacia delante con una cresta de pelo de punta, ojos desorbitados de distinto tamaño que miran cada uno por su lado, '
                 'sonrisa enorme con la lengua al viento, oreja medio caída, collar negro torcido con chapita; se vuelve un torbellino'}

P = dict(
    coat=C('#d6a468'), coat_dark=C('#a8773f'), coat_light=C('#ecc68e'),
    cream=C('#f8ead0'), cream_shade=C('#dcc7a0'),
    white=C('#fffaf0'), pupil=C('#2a1a14'), mouth=C('#5a1f2b'), tongue=C('#ff8a9b'), tongue_line=C('#d0566c'),
    collar=C(COLLAR), collar_hi=C('#5a5a66'), tag=C('#dfe6f0'),
    wind=C('#eef5ff'), wind_dark=C('#7f98c2'), dust=C('#e8dccb'), star=C('#ffd24a'), spiral=C('#7a4fb0'), wave=C('#dfe6f2'),
    outline=C('#1f191c'),
)
CLEAR = (0, 0, 0, 0)

# La cresta: (ángulo desde la vertical, largo) de cada mechón, de atrás hacia delante. Cada uno hacia un lado.
CREST = ((-66, 7), (-34, 10), (-6, 11), (22, 10), (54, 7))


def _ell(d, cx, cy, rx, ry, c):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c)


def _paint(im, clip, color, fn):
    """Pinta `color` donde `fn` dibuja, recortado por la máscara `clip`."""
    mask = Image.new('L', im.size, 0)
    fn(ImageDraw.Draw(mask))
    im.paste(color, (0, 0), ImageChops.multiply(mask, clip))


def _spike(d, x, y, ang, length, c, r0=2.6):
    """Un mechón de punta romo: se afina desde la cabeza hasta una punta de 1 px."""
    a = math.radians(ang)
    ux, uy = math.sin(a), -math.cos(a)
    for i in range(9):
        t = i / 8
        r = r0 * (1 - t) + 0.7 * t
        px, py = x + ux * length * t, y + uy * length * t
        d.ellipse([px - r, py - r, px + r, py + r], fill=c)


def _crest(d, hx, hy, wild, swept=False):
    """La cresta de pelo de punta sobre la cabeza: contorno y luego relleno. `wild` tuerce cada mechón; `swept` los barre hacia atrás."""
    spikes = []
    for i, (ang, length) in enumerate(CREST):
        a = ang + wild * (1 if i % 2 else -1) - (40 if swept else 0)
        bx = hx - 6 + i * 3
        by = hy - 7 + abs(i - 2)
        spikes.append((bx, by, a, length))
    for bx, by, a, length in spikes:
        _spike(d, bx, by, a, length + 1, P['outline'], 3.6)
    for bx, by, a, length in spikes:
        _spike(d, bx, by, a, length, P['coat'])
    for bx, by, a, length in spikes[1:4]:
        _spike(d, bx, by, a, length * 0.55, P['coat_light'], 1.2)


def _ear(d, hx, hy, flap):
    """La oreja medio caída, detrás de la cabeza: sube un poco y dobla la punta hacia atrás."""
    x, y = hx - 8, hy - 5
    pts = [(x, y), (x - 4, y - 4 - flap), (x - 8, y - 2 - flap), (x - 4, y + 2)]
    d.polygon([(px - 1, py - 1) for px, py in pts], fill=P['outline'])
    d.polygon(pts, fill=P['coat_dark'])


def _foot(d, x, lift, tilt=0):
    b = GROUND - lift
    d.rectangle([x - 4, b - 3 + tilt, x + 4, b], fill=P['cream'])
    d.point([(x - 4, b - 3 + tilt), (x + 4, b - 3 + tilt), (x - 4, b), (x + 4, b)], fill=CLEAR)
    d.line([(x, b - 2), (x, b - 1)], fill=P['cream_shade'])


def _eye(d, x, y, r, look, state):
    """Ojo desorbitado: blanco enorme con aro y una pupila de 2×2 que mira a `look`; o espiral (mareo), contento o de choque."""
    if state == 'open':
        _ell(d, x, y, r + 1, r + 1, P['outline'])
        _ell(d, x, y, r, r, P['white'])
        px = x + max(-r + 1, min(r - 2, look[0]))
        py = y + max(-r + 1, min(r - 2, look[1]))
        d.rectangle([px, py, px + 1, py + 1], fill=P['pupil'])
    elif state == 'spiral':
        _ell(d, x, y, r + 1, r + 1, P['outline'])
        _ell(d, x, y, r, r, P['white'])
        pts = [(x + 0.5 + math.cos(t) * t / 4.2, y + 0.5 + math.sin(t) * t / 4.2) for t in (i * 0.35 for i in range(int(r * 4.2 * 6.28 / 6.28 / 0.35 * 1.5)))]
        pts = [(px, py) for px, py in pts if (px - x) ** 2 + (py - y) ** 2 <= r * r]
        d.line(pts, fill=P['spiral'], width=1)
    elif state == 'happy':
        d.line([(x - r, y + 1), (x, y - r + 1), (x + r, y + 1)], fill=P['outline'], width=2)
    elif state == 'closed':
        d.line([(x - r, y), (x + r, y)], fill=P['outline'], width=2)
    else:
        d.line([(x - 3, y - 3), (x + 3, y + 3)], fill=P['outline'], width=2)
        d.line([(x - 3, y + 3), (x + 3, y - 3)], fill=P['outline'], width=2)


def _swoosh(d, cx, cy, rx, ry, a0, a1):
    """Una raya de viento (arco frío de dos tonos) alrededor de ella."""
    d.arc([cx - rx, cy - ry + 1, cx + rx, cy + ry + 1], a0, a1, fill=P['wind_dark'], width=1)
    d.arc([cx - rx, cy - ry, cx + rx, cy + ry], a0, a1, fill=P['wind'], width=1)


def monster(dx=0, dy=0, lean=0, squash=0, feet=(0, 0), tilt=(0, 0), eyes='open', look=((-2, -1), (2, 1)), mouth='grin', tongue=True,
            arms='down', wild=0, ear=0, swirl=0, stars=False, look_up=False, lines=0, waves=0, dust=False, orbit=None, swept=False):
    """Un cuadro. `dx` mueve todo de lado (zigzag); `lean` adelanta la cabeza. `look` = adónde mira cada pupila (la de atrás y la de delante).
    `mouth`: `grin`, `o`, `howl`, `wobbly` o `flat`. `arms`: `down`, `out`, `up`, `flail`. `wild` tuerce la cresta; `swirl` dibuja 0, 1 o 2 rayas de
    viento alrededor; `orbit` = fase de las estrellitas del mareo."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    bx, by = BX + dx, BY + dy
    hx, hy = HX + dx + lean, HY + dy + squash
    fy = -2 if look_up else 0

    if swirl >= 2:
        _swoosh(d, bx + 1, by + 2, 20, 5, 180, 360)
    _ear(d, hx, hy, ear)
    _crest(d, hx, hy, wild, swept)

    _foot(d, bx - 6, feet[0], tilt[0])
    _foot(d, bx + 7, feet[1], tilt[1])

    # brazos canela con manopla crema (por detrás del cuerpo)
    sy = by + 1
    for sx, sign, k in ((bx - 10, -1, 0), (bx + 11, 1, 1)):
        a = arms
        if arms == 'flail':
            a = 'up' if k == 0 else 'out'
        ex, ey = {'down': (sx + sign * 3, sy + 6), 'up': (sx + sign * 4, sy - 9), 'out': (sx + sign * 8, sy - 1)}[a]
        d.line([(sx, sy), (ex, ey)], fill=P['coat_dark'], width=6)
        d.line([(sx, sy), (ex, ey)], fill=P['coat'], width=4)
        _ell(d, ex, ey, 3, 3, P['outline'])
        _ell(d, ex, ey, 2, 2, P['cream'])

    # la gota: el cuerpo ancho abajo y la cabeza adelantada arriba, una sola masa
    clip = Image.new('L', im.size, 0)
    cd = ImageDraw.Draw(clip)
    cd.ellipse([bx - 12, by - 9 + squash, bx + 12, by + 8], fill=255)
    cd.ellipse([hx - 11, hy - 10, hx + 11, hy + 10], fill=255)
    cd.polygon([(bx - 12, by), (hx - 10, hy), (hx + 10, hy), (bx + 12, by)], fill=255)
    shade = clip.copy()
    im.paste(P['coat_dark'], (0, 1), shade)
    im.paste(P['coat'], (0, 0), clip)
    _paint(im, clip, P['coat_light'], lambda m: m.ellipse([hx - 8, hy - 9, hx + 3, hy - 4], fill=255))
    _paint(im, clip, P['cream'], lambda m: m.ellipse([hx - 7, hy - 3 + fy, hx + 12, by + 10], fill=255))

    # ojos desorbitados de distinto tamaño, cada pupila por su lado
    ey = hy - 4 + fy
    _eye(d, hx - 4, ey, 4, look[0], eyes)
    _eye(d, hx + 6, ey - 1, 3, look[1], eyes)

    # la sonrisa enorme, con la lengua al viento
    my = hy + 4 + fy
    mx = hx + 2
    if mouth == 'grin':
        d.chord([mx - 6, my - 3, mx + 6, my + 4], 0, 180, fill=P['mouth'])
        d.rectangle([mx - 5, my, mx + 5, my], fill=P['white'])
        if tongue:
            d.rectangle([mx + 3, my + 2, mx + 9, my + 4], fill=P['tongue'])
            d.rectangle([mx + 7, my + 4, mx + 9, my + 5], fill=P['tongue'])
            d.point([(mx + 5, my + 3)], fill=P['tongue_line'])
    elif mouth == 'o':
        _ell(d, mx, my + 1, 3, 3, P['mouth'])
    elif mouth == 'howl':
        _ell(d, mx, my - 1, 3, 4, P['mouth'])
        d.rectangle([mx - 1, my + 1, mx + 1, my + 2], fill=P['tongue'])
    elif mouth == 'wobbly':
        d.line([(mx - 5, my + 1), (mx - 3, my - 1), (mx - 1, my + 1), (mx + 1, my - 1), (mx + 3, my + 1), (mx + 5, my - 1)], fill=P['mouth'], width=1)
        if tongue:
            d.rectangle([mx + 2, my + 1, mx + 4, my + 4], fill=P['tongue'])
    else:
        d.line([(mx - 4, my + 1), (mx + 4, my + 1)], fill=P['mouth'], width=2)

    # collar negro torcido (sube por delante) con su brillo y la chapita colgando de lado
    ny = by - 1
    d.line([(bx - 11, ny - 1), (bx - 5, ny + 2), (bx + 2, ny + 2), (bx + 11, ny - 3)], fill=P['collar'], width=3)
    d.line([(bx - 9, ny), (bx - 5, ny + 2)], fill=P['collar_hi'], width=1)
    d.rectangle([bx + 3, ny + 3, bx + 5, ny + 5], fill=P['tag'])

    if swirl >= 1:
        _swoosh(d, bx, by + 4, 19, 4, 0, 160)
    if dust:
        for x, y in ((3, GROUND - 2), (8, GROUND - 4), (12, GROUND - 1)):
            _ell(d, x, y, 2, 2, P['dust'])
    for i in range(lines):
        y0 = hy - 6 + i * 8
        d.line([(1, y0), (6 + (i % 2) * 3, y0)], fill=P['wind'], width=1)
    for i in range(waves):
        r = 5 + i * 4
        d.arc([hx + 9 - r, hy - 14 - r, hx + 9 + r, hy - 14 + r], -70, 30, fill=P['wave'], width=1)
    if stars:
        for sx, sy in ((hx - 10, 3), (hx + 10, 4)):
            d.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['star'])
    if orbit is not None:
        for k in range(3):
            a = orbit + k * 2 * math.pi / 3
            sx, sy = round(hx + 13 * math.cos(a)), round(hy - 12 + 3 * math.sin(a))
            d.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['star'])
    return outlined(im, P['outline'])


def _tornado(phase):
    """El torbellino (su poder): un embudo que gira (rayas que pasan de un lado a otro con la fase), del que asoman la cresta, los ojos y la
    sonrisa; rayas de viento lo rodean y de abajo sale polvo."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    wob = (0, 1, 0, -1)[phase]
    cx = 25
    top, bottom = 12, GROUND - 1

    def half(y):  # medio ancho del embudo a la altura y (con un vaivén que serpentea)
        t = (y - top) / (bottom - top)
        return 16 * (1 - t) ** 1.2 + 1.5

    def center(y):
        t = (y - top) / (bottom - top)
        return cx + wob * 3 * math.sin(t * math.pi)

    _swoosh(d, cx, top + 9, 23, 4, 180, 360)
    _crest(d, cx + 1, top + 2, 14 * (1 if phase % 2 else -1))
    clip = Image.new('L', im.size, 0)
    cd = ImageDraw.Draw(clip)
    for y in range(top - 3, bottom + 1):
        hw = half(max(y, top)) if y >= top else 16 * math.sqrt(max(0.0, 1 - ((top - y) / 4) ** 2)) + 1.5
        cd.line([(center(max(y, top)) - hw, y), (center(max(y, top)) + hw, y)], fill=255)
    im.paste(P['coat_dark'], (0, 1), clip)
    im.paste(P['coat'], (0, 0), clip)
    # rayas que giran: cada una es un meridiano del embudo; solo se ve la cara de delante
    px = im.load()
    for k in range(5):
        theta = k * 2 * math.pi / 5 + phase * math.pi / 10
        if math.cos(theta) < -0.1:
            continue
        color = P['wind'] if k % 2 else P['coat_dark']
        for y in range(top + 11, bottom):
            x = round(center(y) + half(y) * math.sin(theta) * 0.85)
            for xx in (x - 1, x, x + 1) if half(y) > 7 else (x,):
                if 0 <= xx < W and px[xx, y][3]:
                    px[xx, y] = color
    # la cara, arriba del embudo: ojos cada uno por su lado y la sonrisa
    _eye(d, cx - 5, top + 2, 3, (-1, 0), 'open')
    _eye(d, cx + 4, top + 1, 2, (1, 1), 'open')
    d.chord([cx - 3, top + 4, cx + 5, top + 10], 0, 180, fill=P['mouth'])
    d.rectangle([cx + 3, top + 7, cx + 6, top + 8], fill=P['tongue'])
    d.line([(cx - 13, top + 12), (cx + 13, top + 9)], fill=P['collar'], width=2)
    for x, y in ((cx - 9 - phase, GROUND - 1), (cx + 8 + phase, GROUND - 2), (cx - 15 + phase * 2, GROUND - 3), (cx + 14 - phase, GROUND - 1)):
        _ell(d, x, y, 2, 2, P['dust'])
    _swoosh(d, cx, top + 9, 23, 4, 0, 180)
    _swoosh(d, cx + wob, top + 20, 15, 3, (20 + phase * 40) % 360, (150 + phase * 40) % 360)
    return outlined(im, P['outline'])


def animations():
    """nombre -> (cuadros, fps): las cinco del contrato más `howl`, `spin` (su poder: el torbellino) y `dizzy` (mareada al acabar)."""
    # Corre en zigzag: cada paso se mueve de lado y se inclina distinto, la cresta se tuerce y el viento la rodea
    run = [
        monster(dx=-1, dy=1, lean=2, feet=(0, 3), arms='flail', wild=8, ear=1, swirl=1),
        monster(dx=1, dy=-1, lean=4, feet=(2, 2), arms='out', wild=-6, ear=-1, swirl=2, look=((1, -2), (-1, 2))),
        monster(dx=-1, dy=1, lean=3, feet=(3, 0), arms='flail', wild=10, ear=2, swirl=1, look=((-2, 1), (2, -1))),
        monster(dx=1, dy=-1, lean=5, feet=(2, 2), arms='out', wild=-8, ear=0, swirl=2),
    ]
    # Se agacha, sale disparada (la cresta barrida atrás) y aterriza torcida, un pie antes
    jump = [
        monster(dy=3, squash=3, lean=1, mouth='flat', eyes='closed', wild=-4),
        monster(dy=-4, lean=4, feet=(5, 5), arms='up', mouth='o', swept=True, lines=2, look=((2, -2), (2, -2))),
        monster(dx=1, dy=-1, lean=3, feet=(0, 4), tilt=(0, 1), arms='flail', wild=12, look=((-2, 2), (2, -2))),
    ]
    hurt = [
        monster(dy=2, squash=2, eyes='x', mouth='flat', stars=True, wild=-14, tongue=False),
        monster(dx=-1, dy=2, squash=1, eyes='x', mouth='flat', stars=True, wild=14, tongue=False, feet=(1, 0)),
    ]
    # Vibra en el sitio: no se está quieta ni un segundo
    idle = [
        monster(dx=-1, lean=1, wild=6, look=((-2, -1), (2, 1))),
        monster(dx=1, lean=2, wild=-6, ear=1, look=((1, 1), (-1, -1))),
    ]
    happy = [
        monster(dy=-3, lean=2, eyes='happy', feet=(3, 3), arms='up', wild=10, swirl=1),
        monster(lean=3, eyes='happy', arms='flail', wild=-10, swirl=2),
    ]
    howl = [
        monster(lean=-1, look_up=True, eyes='closed', mouth='howl', arms='out', swept=True),
        monster(dy=-1, lean=-1, look_up=True, eyes='closed', mouth='howl', arms='out', swept=True, waves=1),
        monster(dy=-1, lean=-1, look_up=True, eyes='closed', mouth='howl', arms='out', swept=True, waves=2),
    ]
    spin = [_tornado(phase) for phase in range(4)]
    # Mareada al acabar: ojos en espiral, lengua fuera, se tambalea y las estrellitas le giran
    dizzy = [
        monster(dx=-2, lean=-1, eyes='spiral', mouth='wobbly', arms='out', wild=12, orbit=0.0, feet=(0, 1)),
        monster(dx=2, lean=3, eyes='spiral', mouth='wobbly', arms='out', wild=-12, orbit=1.0, feet=(1, 0)),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 4), 'happy': (happy, 6),
            'howl': (howl, 3), 'spin': (spin, 14), 'dizzy': (dizzy, 4)}


def portrait():
    """Retrato de 32×32: la cara con la cresta de punta, los ojos desorbitados, la sonrisa con la lengua y el collar torcido."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    for i, (ang, length) in enumerate(CREST):
        _spike(d, 8 + i * 3, 9 + abs(i - 2), ang, length, P['outline'], 3.6)
    for i, (ang, length) in enumerate(CREST):
        _spike(d, 8 + i * 3, 9 + abs(i - 2), ang, length - 1, P['coat'])
    clip = Image.new('L', im.size, 0)
    ImageDraw.Draw(clip).ellipse([3, 7, 27, 30], fill=255)
    d.ellipse([3, 8, 27, 31], fill=P['coat_dark'])
    d.ellipse([3, 7, 27, 30], fill=P['coat'])
    _paint(im, clip, P['cream'], lambda m: m.ellipse([6, 14, 28, 36], fill=255))
    _eye(d, 10, 15, 4, (-2, -1), 'open')
    _eye(d, 20, 14, 3, (1, 1), 'open')
    d.chord([9, 18, 23, 27], 0, 180, fill=P['mouth'])
    d.rectangle([11, 22, 21, 22], fill=P['white'])
    d.rectangle([18, 24, 22, 26], fill=P['tongue'])
    d.line([(4, 28), (15, 27), (26, 25)], fill=P['collar'], width=2)
    return outlined(im, P['outline'])
