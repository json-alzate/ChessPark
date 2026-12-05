"""
NG, la gatita, versión minimalista (la receta de `monster_nannukk_min.py`, `monster_zack_min.py`, `monster_kiana_min.py` y
`monster_choco_min.py`). La primera, de capas, sigue en `monster_gatita.py`.

La **curiosa** de la manada, de bloque único: un frijolito blanco (una sola masa) sobre dos patitas largas, dos ojazos color miel, dos orejitas
romas, brazos cortitos y muy pocos colores. Sin hocico ni bigotes.
- Sigue siendo NG, la única gata: **calicó pálida** (casi toda blanca, con una mancha melocotón sobre un ojo y otra gris atigrada en el lomo), una
  orejita melocotón y la otra gris, mejillas sonrosadas y el **collar morado** con su cascabel plateado.
- **Su única exageración, la cola en «?»:** larga, anillada y alzada por detrás como un signo de interrogación (la curiosidad hecha forma),
  con su puntito. Se lee a 1×.
- **La que mejor salta:** patitas largas, corre de puntillas, sube más que nadie (`jump`) y gira en el aire hecha bolita (`flip`, su poder).
- **Curiosa:** ladea la cabeza mirando algo, con la cola más alta (`curious`). Su aullido es un **maullido largo** (`howl`).
- Misma celda que la NG anterior, talla S (35×29). Pies en el suelo.

    ./.venv/bin/python preview_monster_gatita_min.py
"""
import math

from PIL import Image, ImageChops, ImageDraw

from pixel import C, layer, outlined

W, H = 31, 26
GROUND = H - 1
COLLAR = '#b79be6'
CX, CY = 19, 12  # centro del frijolito (deja sitio detrás para la cola)

META = {'id': 'gatita_monstruo', 'name': 'NG (monstruo)', 'size': 'S', 'cell': (35, 29), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'frijolito blanco calicó sobre patitas largas, ojazos miel, orejitas romas melocotón y gris, cola anillada en «?», collar morado con cascabel; voltereta en el aire'}

P = dict(
    white=C('#fbf7f0'), white_shade=C('#dcd3c6'), peach=C('#f2b27a'), peach_dark=C('#d58a52'), gray=C('#9a9aa6'), gray_dark=C('#6e6e7c'),
    honey=C('#e8a23a'), honey_dark=C('#b87414'), pupil=C('#2a1a14'), shine=C('#ffffff'), cheek=C('#f6b4bc'),
    mouth=C('#6a2a3a'), tongue=C('#ff8a9b'),
    collar=C(COLLAR), collar_edge=C('#7d62b0'), bell=C('#e4e8f0'), bell_dark=C('#9aa2b4'),
    wave=C('#d9c8ff'), star=C('#ffd24a'), arc=C('#ffffff'), cookie_a=C('#6b3d1e'), cookie_b=C('#e8cfa0'),
    outline=C('#1f191c'),
)
CLEAR = (0, 0, 0, 0)


def _ell(d, cx, cy, rx, ry, c):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c)


def _paint(im, clip, color, fn):
    """Pinta `color` donde `fn` dibuja, recortado por la máscara `clip` (así las manchas no se salen del cuerpo)."""
    mask = Image.new('L', im.size, 0)
    fn(ImageDraw.Draw(mask))
    im.paste(color, (0, 0), ImageChops.multiply(mask, clip))


def _tail(d, bx, by, lift=0, sway=0):
    """La cola en «?», por detrás (a la izquierda): sube desde la espalda, se dobla hacia delante, hace el gancho por arriba y cae la
    puntita melocotón hacia atrás; debajo del gancho, el puntito (un pompón gris). Anillada: blanco y gris a tramos. `lift` la estira hacia
    arriba; `sway` mece el gancho de lado."""
    x = bx - 8
    path = [(bx, by), (x + 3, by), (x + 1, by - 2), (x, by - 5), (x + 2, by - 8 - lift), (x + 3 + sway, by - 11 - lift), (x + 2 + sway, by - 13 - lift),
            (x + sway, by - 14 - lift), (x - 2 + sway, by - 13 - lift), (x - 3 + sway, by - 11 - lift)]
    shift = max(0, 1 - min(y for _, y in path))
    path = [(px, py + shift) for px, py in path]
    pts = []
    for (x0, y0), (x1, y1) in zip(path, path[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        pts += [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n)]
    pts.append(path[-1])
    for px, py in pts:
        d.rectangle([round(px) - 1, round(py) - 1, round(px) + 1, round(py) + 1], fill=P['outline'])
    for i, (px, py) in enumerate(pts):
        d.rectangle([round(px), round(py), round(px) + 1, round(py) + 1], fill=P['gray'] if (i // 3) % 2 else P['white'])
    px, py = pts[-1]
    d.rectangle([round(px), round(py), round(px) + 1, round(py) + 1], fill=P['peach'])


def _ears(d, cx, top, kind):
    """Dos orejitas romas: la de atrás melocotón y la de delante gris (calicó). `kind`: `up`, `tilt` (una caída) o `back`."""
    spec = {'up': ((-7, -6), (5, -6)), 'tilt': ((-7, -6), (8, -3)), 'back': ((-9, -4), (2, -6))}[kind]
    for (dx, dy), color in zip(spec, ('peach', 'gray')):
        bx = cx + (dx // 2) - (1 if dx < 0 else -1)
        d.polygon([(bx - 3, top + 4), (cx + dx, top + dy), (bx + 3, top + 3)], fill=P[color])
        d.rectangle([cx + dx - 1, top + dy, cx + dx + 1, top + dy + 1], fill=P[color])


def _eye(d, x, y, state, look=(0, 0)):
    """Ojazo color miel con pupila y brillo; o cerrado y contento, o de choque."""
    if state == 'open':
        _ell(d, x, y, 3, 3, P['outline'])
        _ell(d, x, y, 2, 2, P['honey'])
        d.rectangle([x - 2, y + 1, x + 2, y + 2], fill=P['honey_dark'])
        d.rectangle([x + look[0], y - 1 + look[1], x + 1 + look[0], y + 1 + look[1]], fill=P['pupil'])
        d.point([(x - 1, y - 1)], fill=P['shine'])
    elif state == 'happy':
        d.line([(x - 2, y + 1), (x, y - 1), (x + 2, y + 1)], fill=P['outline'], width=1)
    elif state == 'closed':
        d.line([(x - 2, y), (x + 2, y)], fill=P['outline'], width=1)
    else:
        d.line([(x - 2, y - 2), (x + 2, y + 2)], fill=P['outline'])
        d.line([(x - 2, y + 2), (x + 2, y - 2)], fill=P['outline'])


def _mouth(d, x, y, kind):
    if kind == 'smile':
        d.point([(x - 2, y), (x - 1, y + 1), (x, y), (x + 1, y + 1), (x + 2, y)], fill=P['mouth'])
    elif kind == 'open':
        _ell(d, x, y + 1, 2, 2, P['mouth'])
        d.rectangle([x - 1, y + 2, x + 1, y + 2], fill=P['tongue'])
    elif kind == 'meow':
        _ell(d, x, y + 1, 2, 3, P['mouth'])
        d.rectangle([x - 1, y + 3, x + 1, y + 3], fill=P['tongue'])
    elif kind == 'o':
        d.rectangle([x, y, x + 1, y + 1], fill=P['mouth'])
    else:
        d.line([(x - 2, y + 1), (x + 2, y + 1)], fill=P['mouth'])


def _legs(d, feet, lift_body):
    """Patitas largas grises con zapatillas blancas (de puntillas). `feet` = cuánto se levanta cada pie."""
    for x, lift in ((CX - 4, feet[0]), (CX + 4, feet[1])):
        b = GROUND - lift
        top = CY + 7 - lift_body
        if b - 2 > top:
            d.rectangle([x - 1, top, x + 1, b - 2], fill=P['white_shade'])
        d.rectangle([x - 2, b - 2, x + 2, b], fill=P['white'])
        d.point([(x - 2, b), (x + 2, b - 2)], fill=CLEAR)


def _body(d, im, cx, cy, rx, ry, fx, fy, face=True, eyes='open', mouth='smile', look=(0, 0), ears='up'):
    """El frijolito con sus manchas, las orejitas, la cara y el collar con el cascabel."""
    _ears(d, cx, cy - ry, ears)
    clip = Image.new('L', im.size, 0)
    ImageDraw.Draw(clip).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255)
    _ell(d, cx, cy + 1, rx, ry, P['white_shade'])
    _ell(d, cx, cy, rx, ry, P['white'])
    # la mancha gris atigrada en el lomo (detrás) y la melocotón sobre el ojo de atrás
    _paint(im, clip, P['gray'], lambda m: m.ellipse([cx - rx - 2, cy - 2, cx - rx + 5, cy + 4], fill=255))
    _paint(im, clip, P['gray_dark'], lambda m: (m.line([(cx - rx, cy), (cx - rx + 3, cy + 1)], fill=255),
                                               m.line([(cx - rx, cy + 3), (cx - rx + 3, cy + 3)], fill=255)))
    _paint(im, clip, P['peach'], lambda m: m.ellipse([fx - 8, cy - ry - 2, fx - 1, cy - 3 + fy], fill=255))
    if face:
        ey = cy - 2 + fy
        _eye(d, fx - 4, ey, eyes, look)
        _eye(d, fx + 4, ey, eyes, look)
        d.rectangle([fx - 8, ey + 3, fx - 7, ey + 3], fill=P['cheek'])
        d.rectangle([fx + 7, ey + 3, fx + 8, ey + 3], fill=P['cheek'])
        _mouth(d, fx, ey + 4, mouth)
    # collar morado con su cascabel
    ny = cy + ry - 3
    d.arc([cx - rx + 2, ny - 4, cx + rx - 2, ny + 2], 25, 155, fill=P['collar_edge'], width=2)
    d.arc([cx - rx + 2, ny - 5, cx + rx - 2, ny + 1], 25, 155, fill=P['collar'], width=2)
    d.rectangle([cx, ny + 1, cx + 2, ny + 3], fill=P['bell'])
    d.point([(cx + 1, ny + 3)], fill=P['bell_dark'])


def monster(dy=0, squash=0, feet=(0, 0), eyes='open', mouth='smile', arms='down', ears='up', look=(0, 0), tail_lift=0, sway=0, look_up=False,
            waves=0, stars=False, lines=0, mark=False):
    """Un cuadro. `dy` mueve el frijolito (las patitas se estiran o encogen para seguir en el suelo). `arms`: `down`, `out` o `up`.
    `ears`: `up`, `tilt` o `back`. `mark` pone un «?» flotando (curiosa)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    cy = CY + dy
    rx, ry = 8 + max(0, squash // 2), 8 - squash
    fx = CX + 2
    fy = -2 if look_up else 0

    _tail(d, CX - rx + 2, cy + 4, lift=tail_lift, sway=sway)
    _legs(d, feet, -dy - squash)

    # bracitos blancos (por detrás del frijolito)
    for sx, sign in ((CX - rx + 2, -1), (CX + rx - 2, 1)):
        ex, ey = {'down': (sx + sign * 2, cy + 5), 'up': (sx + sign * 3, cy - 6), 'out': (sx + sign * 5, cy)}[arms]
        d.line([(sx, cy + 1), (ex, ey)], fill=P['white_shade'], width=4)
        d.line([(sx, cy + 1), (ex, ey)], fill=P['white'], width=2)
        d.rectangle([ex - 1, ey - 1, ex + 1, ey + 1], fill=P['white'])

    _body(d, im, CX, cy, rx, ry, fx, fy, eyes=eyes, mouth=mouth, look=look, ears=ears)

    if mark:
        # un «?» de 3 px de ancho junto a la cara
        mx, my = W - 3, cy - 6
        for x, y in ((mx, my + 1), (mx + 1, my), (mx + 2, my + 1), (mx + 2, my + 2), (mx + 1, my + 3), (mx + 1, my + 4), (mx + 1, my + 6)):
            d.point([(x, y)], fill=P['star'])
    for i in range(waves):
        r = 3 + i * 3
        d.arc([fx + 5 - r, cy - ry - 2 - r, fx + 5 + r, cy - ry - 2 + r], -70, 30, fill=P['wave'], width=1)
    for i in range(lines):
        x0 = CX - 6 + i * 12
        d.line([(x0, GROUND - 1), (x0, GROUND - 3)], fill=P['arc'])
    if stars:
        for sx, sy in ((CX - 5, 1), (CX + 7, 2)):
            d.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['star'])
    return outlined(im, P['outline'])


def _ball(spin):
    """La voltereta: NG hecha bolita (el frijolito con la cara y el collar, la cola enroscada alrededor), con arcos de giro.
    `spin` 0 al derecho, 1 girada 180°."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    cx, cy = CX - 2, 12
    # la cola enroscada por fuera, de la espalda a la barriga
    for a in range(110, 320, 10):
        x = cx + 11 * math.cos(math.radians(a))
        y = cy + 11 * math.sin(math.radians(a))
        d.rectangle([round(x) - 1, round(y) - 1, round(x) + 1, round(y) + 1], fill=P['outline'])
    for i, a in enumerate(range(110, 320, 10)):
        x = cx + 11 * math.cos(math.radians(a))
        y = cy + 11 * math.sin(math.radians(a))
        d.rectangle([round(x), round(y), round(x) + 1, round(y) + 1], fill=P['gray'] if (i // 2) % 2 else P['white'])
    _body(d, im, cx, cy, 8, 8, cx + 1, 0, eyes='happy', mouth='open', ears='back')
    # manitas y pies recogidos sobre la barriga
    for x in (cx - 3, cx + 3):
        d.rectangle([x - 1, cy + 6, x + 1, cy + 8], fill=P['white'])
    if spin:
        im = im.transpose(Image.ROTATE_180)
    d = ImageDraw.Draw(im)
    # arcos de giro
    for x0 in (1, W - 2):
        d.line([(x0, 9), (x0, 13)], fill=P['arc'])
    return outlined(im, P['outline'])


def animations():
    """nombre -> (cuadros, fps): las cinco del contrato más `howl` (el maullido largo), `flip` (su poder: la voltereta) y `curious`."""
    # De puntillas con las patitas largas; la cola se mece
    run = [
        monster(dy=0, feet=(0, 3), arms='out', ears='back', sway=0),
        monster(dy=-1, feet=(2, 1), arms='down', ears='back', sway=1),
        monster(dy=0, feet=(3, 0), arms='out', ears='back', sway=0),
        monster(dy=-1, feet=(1, 2), arms='down', ears='back', sway=-1),
    ]
    # La que mejor salta: se encoge mucho, sube alto con la cola recta y cae ligera
    jump = [
        monster(dy=3, squash=2, eyes='happy', mouth='flat', ears='back'),
        monster(dy=-5, feet=(7, 7), arms='up', ears='up', tail_lift=2, mouth='open', look=(0, -1)),
        monster(dy=-2, feet=(3, 2), arms='out', ears='up', mouth='smile'),
    ]
    hurt = [
        monster(dy=1, squash=1, eyes='x', mouth='flat', ears='back', stars=True),
        monster(dy=1, squash=1, eyes='x', mouth='flat', ears='back', stars=True, feet=(1, 0)),
    ]
    # Mira a un lado y a otro; la cola cambia de lado
    idle = [
        monster(look=(-1, 0), sway=0),
        monster(look=(1, 0), sway=1, eyes='open', ears='tilt'),
    ]
    happy = [
        monster(dy=-3, feet=(3, 3), eyes='happy', mouth='open', arms='up', tail_lift=1),
        monster(eyes='happy', mouth='open', arms='out'),
    ]
    # El maullido largo: la cabeza al cielo y la boca en «O», con ondas lilas
    howl = [
        monster(look_up=True, eyes='closed', mouth='meow', arms='out', tail_lift=1),
        monster(dy=-1, look_up=True, eyes='closed', mouth='meow', arms='out', tail_lift=1, waves=1),
        monster(dy=-1, look_up=True, eyes='closed', mouth='meow', arms='out', tail_lift=1, waves=2),
    ]
    # Su poder: la voltereta hecha bolita, al derecho y girada
    flip = [_ball(0), _ball(1)]
    # Curiosa: los ojos arriba, una orejita caída y la cola en «?» más alta
    curious = [
        monster(look=(1, -1), ears='tilt', mouth='o', tail_lift=2),
        monster(dy=-1, look=(1, -1), ears='tilt', mouth='o', tail_lift=3, sway=1),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'flip': (flip, 8), 'curious': (curious, 3)}


def portrait():
    """Retrato de 32×32: el frijolito con sus manchas, las orejitas, los ojazos miel, el collar y la «?» asomando detrás."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    _tail(d, 9, 24, lift=2)
    _body(d, im, 18, 18, 10, 10, 19, 0, eyes='open', ears='up')
    return outlined(im, P['outline'])
