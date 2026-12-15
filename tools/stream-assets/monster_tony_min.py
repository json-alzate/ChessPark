"""
Tony, versión minimalista (la receta de `monster_nannukk_min.py`, `monster_zack_min.py`, `monster_kiana_min.py` y `monster_choco_min.py`). La primera, de
capas, sigue en `monster_tony.py`.

El **cazador escapista** de la manada, de bloque único: un dardo negro (una judía larga, inclinada hacia delante, con la cara arriba en la punta), dos
ojos color miel, piecitos y manoplas blancos y muy pocos colores. Sin hocico; la cola es solo el penacho del final del dardo.
- Sigue siendo Tony: negro (con un filo claro arriba para que se lea sobre fondos oscuros), la **franja blanca** que baja por el pecho, **cejas canosas**,
  la **sonrisa ladeada** de «no me atrapas» y el **collar azul** con la **corbatita de papel de lunares**.
- **Su única exageración, el pelo largo y desordenado** («un matorral con patas»): los **flecos** en picos que cuelgan de la barriga, el penacho de atrás,
  los mechones de la coronilla y las orejas largas de flecos. Ningún otro de la manada tiene el borde a picos.
- **Veloz y nervioso:** corre como un dardo, con los flecos al viento; salta en flecha y cae ya corriendo.
- **Poder (`pounce`):** la cacería: se agazapa largo y plano con la mirada fija (chispa en el ojo) y se lanza con las manos por delante. Los cohetes lo
  asustan (`scared`): las orejas pegadas, los ojos enormes y tiembla.
- Misma celda que el Tony anterior (54×43 en el pack, talla M). Pies en el suelo.

    ./.venv/bin/python preview_monster_tony_min.py
"""
import math

from PIL import Image, ImageChops, ImageDraw

from pixel import C, layer, outlined

W, H = 50, 40
GROUND = H - 1
COLLAR = '#3d7be0'

META = {'id': 'tony_monstruo', 'name': 'Tony (monstruo)', 'size': 'M', 'cell': (52, 42), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'dardo negro de pelo largo con flecos en picos (un matorral con patas), franja blanca en el pecho, ojos color miel, cejas canosas, sonrisa ladeada, collar azul con corbatita de papel de lunares; caza piezas y le asustan los cohetes'}

P = dict(
    fur=C('#2c2936'), shade=C('#1d1b25'), edge=C('#55506a'), ear=C('#24212d'),
    stripe=C('#f4f1ea'), grey=C('#cdc6d2'),
    white=C('#fffaf0'), honey=C('#eaa23a'), honey_dark=C('#b8741c'), pupil=C('#1a1410'), shine=C('#ffffff'),
    mouth=C('#7a2b36'), tongue=C('#ff8a9b'),
    sneaker=C('#f4f1ea'), sneaker_dark=C('#c9c3cf'),
    collar=C(COLLAR), collar_edge=C('#22509c'), dot=C('#ffffff'),
    wave=C('#dfe6f2'), speed=C('#ffffff'), star=C('#ffd24a'), spark_a=C('#ff7ab6'), spark_b=C('#ffd24a'), spark_c=C('#7fd3ff'),
    outline=C('#14121a'),
)
CLEAR = (0, 0, 0, 0)


def _ell(d, cx, cy, rx, ry, c):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c)


def _foot(d, x, lift):
    b = GROUND - lift
    d.rectangle([x - 3, b - 2, x + 4, b], fill=P['sneaker'])
    d.point([(x - 3, b - 2), (x + 4, b - 2)], fill=CLEAR)
    d.line([(x - 2, b), (x + 3, b)], fill=P['sneaker_dark'])


def _mop(cx, cy, rx, ry, bottom, lean, phase, blow, crown=True):
    """La máscara del matorral: una cúpula (la cabeza y el lomo) que se abre en campana hasta `bottom`, con el borde a picos (los flecos).
    `lean` adelanta la parte de arriba (px); `blow` echa los flecos hacia atrás (el viento al correr)."""
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    tx = cx + lean
    d.ellipse([tx - rx, cy - ry, tx + rx, cy + ry], fill=255)
    d.polygon([(tx - rx, cy), (tx + rx, cy), (cx + rx + 2, bottom), (cx - rx - 3, bottom)], fill=255)
    # flecos de abajo: picos que cuelgan, alternando largos
    x0, x1 = cx - rx - 3, cx + rx + 2
    for i, x in enumerate(range(x0, x1 - 1, 3)):
        ln = 3 if (i + phase) % 2 == 0 else 2
        d.polygon([(x, bottom - 1), (x + 3, bottom - 1), (x + 1 - blow, bottom + ln)], fill=255)
    # flecos de los lados: picos hacia fuera (los de atrás, más largos: el penacho)
    for i, y in enumerate(range(cy + 2, bottom - 1, 3)):
        t = (y - cy) / max(1, bottom - cy)
        lx = int(tx - rx + (cx - rx - 3 - (tx - rx)) * t)
        rxx = int(tx + rx + (cx + rx + 2 - (tx + rx)) * t)
        back = 3 + blow + ((i + phase) % 2)
        d.polygon([(lx + 1, y - 1), (lx + 1, y + 2), (lx - back, y + 1 + (1 if blow else 0))], fill=255)
        d.polygon([(rxx - 1, y - 1), (rxx - 1, y + 2), (rxx + 2, y + 1)], fill=255)
    if crown:
        for i, dx in enumerate((-4, 0, 4)):
            ln = 3 if (i + phase) % 2 else 4
            d.polygon([(tx + dx - 2, cy - ry + 2), (tx + dx + 2, cy - ry + 2), (tx + dx - 1 - blow, max(0, cy - ry - ln))], fill=255)
    return m


def _ear(d, x, y, kind, side, phase=0, front=False):
    """Oreja larga de flecos, a un lado de la cabeza (`side` -1 la de atrás, 1 la de delante): `hang` cuelga, `fly` vuela hacia atrás,
    `back` pegada a la cabeza (miedo) y `up` levantada (cazando)."""
    s = side
    if kind == 'hang':
        o = 3 * s
        pts = [(x - 2, y), (x + 2, y), (x + o + 2, y + 9), (x + o + 1, y + 13 + phase), (x + o - 1, y + 11),
               (x + o - 3, y + 13 - phase), (x + o - 3, y + 8)]
    elif kind == 'fly':
        pts = [(x + 1, y - 1), (x + 2, y + 3), (x - 8, y + 5 + phase), (x - 11, y + 3), (x - 9, y + 2 - phase), (x - 12, y), (x - 6, y - 2)]
    elif kind == 'back':
        pts = [(x + 1, y), (x + 1, y + 3), (x - 7, y + 4), (x - 9, y + 2), (x - 6, y)]
    else:
        pts = [(x - 2, y + 1), (x + 2, y + 1), (x + 2 * s + 2, y - 5), (x + 2 * s + 3, y - 9), (x + 2 * s, y - 7), (x + 2 * s - 1, y - 10), (x + 2 * s - 2, y - 5)]
    # por delante del matorral lleva su propio contorno, para que se lea negro sobre negro
    d.polygon(pts, fill=P['ear'], outline=P['outline'] if front else P['ear'])
    if front:
        d.line(pts[:2], fill=P['ear'])


def _eye(d, x, y, state, look, sly=False, big=False):
    """Ojo color miel de pupila redonda (`sly` lo entrecierra un poco por arriba: la mirada traviesa). Contento, de choque o de susto."""
    if state == 'open':
        rx, ry = (4, 5) if big else (3, 4)
        _ell(d, x, y, rx + 1, ry + 1, P['outline'])
        _ell(d, x, y, rx, ry, P['white'])
        px, py = x + look[0], y + look[1] + (1 if not big else 0)
        _ell(d, px, py, 2, 2, P['honey'])
        d.rectangle([px - 1 + (1 if look[0] > 0 else 0), py - 1, px + (1 if look[0] > 0 else 0), py], fill=P['pupil'])
        if sly:
            d.line([(x - rx - 1, y - ry), (x + rx + 1, y - ry + 2)], fill=P['fur'], width=2)
    elif state == 'happy':
        d.line([(x - 3, y + 1), (x, y - 2), (x + 3, y + 1)], fill=P['white'], width=2)
    elif state == 'focus':
        _ell(d, x, y, 4, 3, P['outline'])
        _ell(d, x, y, 3, 2, P['white'])
        _ell(d, x + look[0], y, 2, 2, P['honey'])
        d.rectangle([x + look[0], y - 1, x + look[0] + 1, y], fill=P['pupil'])
        d.point([(x + look[0] + 2, y - 3)], fill=P['star'])
    else:
        d.line([(x - 2, y - 2), (x + 2, y + 2)], fill=P['white'], width=1)
        d.line([(x - 2, y + 2), (x + 2, y - 2)], fill=P['white'], width=1)


def _brow(d, x, y, kind, side):
    """Ceja canosa: `sly` una arriba y otra abajo (la traviesa), `up`, `focus` (bajadas hacia el centro) o `sad`."""
    if kind == 'sly':
        lift = -2 if side > 0 else 0
        d.line([(x - 2, y + lift + 1), (x + 2, y + lift)], fill=P['grey'], width=1)
        return
    inner, outer = {'up': (-1, -2), 'focus': (1, -1), 'sad': (-1, 1), 'flat': (0, 0)}[kind]
    a, b = (x - 2, y + outer), (x + 2, y + inner)
    if side > 0:
        a, b = (x - 2, y + inner), (x + 2, y + outer)
    d.line([a, b], fill=P['grey'], width=1)


def monster(dy=0, lean=2, squash=0, wide=0, feet=(0, 0), eyes='open', look=(1, 0), brows='sly', mouth='smirk', arms='down', ears='hang', phase=0,
            blow=0, look_up=False, waves=0, stars=False, lines=0, sparks=False, shake=0, tongue=False):
    """Un cuadro. `lean` adelanta la cabeza (px); `squash` lo aplasta y `wide` lo ensancha (agazapado). `arms`: `down`, `pump`, `up`, `out`,
    `fwd` (por delante, cazando) o `hide` (tapándose). `mouth`: `smirk`, `open`, `o`, `howl` o `flat`. `ears`: `hang`, `fly`, `back` o `up`."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    cx = 23 + shake
    cy = 17 + dy + squash
    rx, ry = 12 + wide, 11 - squash // 2
    bottom = GROUND - 5 - max(feet) + (squash // 2)
    bottom = min(bottom, GROUND - 4)
    hx = cx + lean + 2  # la cara, en la parte de delante de la cúpula
    hy = cy + 1
    fy = -2 if look_up else 0

    feet_x = (cx - 6, cx + 6 + wide // 2)
    for fx, lift in zip(feet_x, feet):
        d.rectangle([fx - 1, bottom - 2, fx + 2, GROUND - lift - 2], fill=P['shade'])
        _foot(d, fx, lift)

    # la oreja de atrás, por detrás del matorral
    if ears in ('fly', 'back'):
        _ear(d, cx + lean - rx + 3, cy - 6, ears, -1, phase)

    # brazos negros con manopla blanca (por detrás del matorral: solo asoma lo que sale)
    ay = cy + 8
    for k, (ax, sign) in enumerate(((cx - rx + 4, -1), (cx + rx - 3, 1))):
        kind = arms
        if arms == 'pump':
            kind = 'fwd' if k == 1 else 'back'
        ex, ey = {'down': (ax + sign * 3, ay + 6), 'up': (ax + sign * 3, ay - 13), 'fwd': (ax + 9, ay), 'back': (ax - 7, ay + 4),
                  'hide': (hx - 2 + k * 6, hy + 1), 'out': (ax + sign * 8, ay - 3)}[kind]
        d.line([(ax, ay), (ex, ey)], fill=P['shade'], width=4)
        d.line([(ax, ay), (ex, ey)], fill=P['fur'], width=2)
        if kind != 'hide':
            _ell(d, ex, ey, 2, 2, P['outline'])
            _ell(d, ex, ey, 1, 1, P['white'])

    # el matorral con sus flecos, y el filo claro de arriba
    mask = _mop(cx, cy, rx, ry, bottom, lean, phase, blow)
    sh = Image.new('L', mask.size, 0)
    sh.paste(mask, (0, 1))
    im.paste(P['shade'], (0, 0), sh)
    im.paste(P['fur'], (0, 0), mask)
    mp = mask.load()
    for x in range(W):
        for y in range(H):
            if mp[x, y]:
                im.putpixel((x, y), P['edge'])
                break

    # la franja blanca del pecho, que baja desde el collar hasta los flecos
    sx, sy = hx + 1, hy + 10
    d.polygon([(sx - 2, sy), (sx + 3, sy), (sx + 1, min(bottom - 1, sy + 7)), (sx, min(bottom - 1, sy + 7))], fill=P['stripe'])
    d.point([(sx - 2, sy + 2), (sx + 3, sy + 2)], fill=P['stripe'])

    # la cara: ojos con el iris color miel, las cejas canosas y la sonrisa ladeada
    ey = hy - 3 + fy
    _eye(d, hx - 4, ey, eyes, look, sly=(brows == 'sly'), big=(brows == 'up'))
    _eye(d, hx + 4, ey, eyes, look, sly=False, big=(brows == 'up'))
    _brow(d, hx - 4, ey - 6, brows, -1)
    _brow(d, hx + 4, ey - 6, brows, 1)
    mx, my = hx + 1, hy + 4 + fy
    if mouth == 'smirk':
        d.line([(mx - 3, my), (mx, my + 1), (mx + 2, my + 1), (mx + 4, my - 1)], fill=P['grey'], width=1)
    elif mouth == 'open':
        _ell(d, mx, my + 1, 2, 2, P['mouth'])
        if tongue:
            d.rectangle([mx, my + 2, mx + 2, my + 3], fill=P['tongue'])
    elif mouth == 'o':
        _ell(d, mx, my + 1, 1, 2, P['mouth'])
    elif mouth == 'howl':
        _ell(d, mx, my, 2, 3, P['mouth'])
    else:
        d.line([(mx - 2, my + 1), (mx + 2, my + 1)], fill=P['grey'], width=1)

    if arms == 'hide':
        for k in range(2):
            ex, ey2 = hx - 4 + k * 8, hy + 3
            _ell(d, ex, ey2, 2, 2, P['outline'])
            _ell(d, ex, ey2, 1, 1, P['white'])

    # la oreja de delante, colgando junto a la cara
    if ears in ('hang', 'up'):
        _ear(d, cx + lean - rx + 3, cy - 6, ears, -1, phase, front=True)
        _ear(d, cx + lean + rx - 2, cy - 6, ears, 1, 1 - phase, front=True)

    # collar azul y la corbatita de papel de lunares
    ny = hy + 8
    d.arc([hx - 9, ny - 5, hx + 7, ny + 2], 20, 160, fill=P['collar_edge'], width=3)
    d.arc([hx - 9, ny - 6, hx + 7, ny + 1], 20, 160, fill=P['collar'], width=2)
    tx, ty = hx, ny + 2
    d.polygon([(tx - 3, ty - 2), (tx, ty), (tx - 3, ty + 2)], fill=P['collar'])
    d.polygon([(tx + 3, ty - 2), (tx, ty), (tx + 3, ty + 2)], fill=P['collar'])
    d.point([(tx - 2, ty), (tx + 2, ty)], fill=P['dot'])
    d.point([(tx, ty)], fill=P['collar_edge'])

    for i in range(lines):
        y0 = cy - 4 + i * 6
        d.line([(0, y0), (4 + (i % 2) * 3, y0)], fill=P['speed'], width=1)
    for i in range(waves):
        r = 4 + i * 3
        d.arc([hx + 6 - r, cy - ry - 3 - r, hx + 6 + r, cy - ry - 3 + r], -80, 20, fill=P['wave'], width=1)
    if stars:
        for sx2, sy2 in ((hx - 7, max(1, cy - ry - 4)), (hx + 6, max(1, cy - ry - 3))):
            d.point([(sx2, sy2), (sx2 - 1, sy2), (sx2 + 1, sy2), (sx2, sy2 - 1), (sx2, sy2 + 1)], fill=P['star'])
    if sparks:
        for (sx2, sy2), c in (((5, 4), P['spark_a']), ((13, 2), P['spark_b']), ((44, 3), P['spark_c'])):
            d.point([(sx2 - 2, sy2), (sx2 + 2, sy2), (sx2, sy2 - 2), (sx2, sy2 + 2), (sx2 - 1, sy2 - 1), (sx2 + 1, sy2 + 1), (sx2 - 1, sy2 + 1), (sx2 + 1, sy2 - 1)], fill=c)
    if shake:
        for y0 in (cy - 2, cy + 4):
            d.line([(cx + rx + 5, y0), (cx + rx + 6, y0 + 1)], fill=P['wave'])
            d.line([(cx - rx - 6, y0), (cx - rx - 5, y0 + 1)], fill=P['wave'])
    return outlined(im, P['outline'])


def animations():
    """nombre -> (cuadros, fps): las cinco del contrato más `howl`, `pounce` (su poder: la cacería) y `scared` (los cohetes)."""
    # Un dardo: inclinado hacia delante, los flecos al viento y las orejas atrás
    run = [
        monster(dy=1, lean=4, feet=(0, 3), arms='pump', ears='fly', phase=0, blow=2),
        monster(dy=-1, lean=4, feet=(2, 1), arms='pump', ears='fly', phase=1, blow=2),
        monster(dy=1, lean=4, feet=(3, 0), arms='pump', ears='fly', phase=0, blow=2),
        monster(dy=-1, lean=4, feet=(1, 2), arms='pump', ears='fly', phase=1, blow=2),
    ]
    # Se encoge, sale en flecha con la nariz arriba y cae ya corriendo
    jump = [
        monster(dy=3, squash=3, lean=1, brows='focus', mouth='flat', ears='hang'),
        monster(dy=-4, lean=2, feet=(5, 5), arms='up', ears='fly', mouth='open', brows='up', phase=1, blow=1),
        monster(dy=-1, lean=3, feet=(2, 1), arms='fwd', ears='up', mouth='smirk', look=(1, 1), phase=0),
    ]
    hurt = [
        monster(dy=2, squash=2, lean=1, eyes='x', brows='sad', mouth='flat', stars=True, ears='hang', phase=1),
        monster(dy=2, squash=1, lean=1, eyes='x', brows='sad', mouth='flat', stars=True, ears='hang', feet=(1, 0)),
    ]
    # Quieto pero atento: la mirada traviesa de un lado al otro y una oreja que se mueve
    idle = [
        monster(look=(1, 0), ears='hang'),
        monster(dy=1, look=(-1, 0), ears='up', phase=1),
    ]
    happy = [
        monster(dy=-3, eyes='happy', mouth='open', tongue=True, feet=(3, 3), arms='up', brows='up', ears='fly', phase=1),
        monster(eyes='happy', mouth='open', tongue=True, arms='out', brows='up', ears='up'),
    ]
    howl = [
        monster(lean=2, look_up=True, eyes='happy', mouth='howl', brows='up', ears='hang'),
        monster(dy=-1, look_up=True, eyes='happy', mouth='howl', brows='up', ears='fly', waves=1, phase=1),
        monster(dy=-1, look_up=True, eyes='happy', mouth='howl', brows='up', ears='fly', waves=2),
    ]
    # Su poder, la cacería: agazapado largo y plano con la mirada fija, y lanzado con las manos por delante
    pounce = [
        monster(dy=0, squash=4, lean=5, wide=3, eyes='focus', look=(2, 0), brows='focus', mouth='flat', ears='up', arms='down', phase=0),
        monster(dy=-2, lean=7, wide=1, feet=(2, 5), eyes='focus', look=(2, 0), brows='focus', mouth='open', ears='fly', arms='fwd', lines=3, phase=1, blow=3),
    ]
    # Los cohetes: las orejas pegadas, los ojos enormes, las manos a la cara y tiembla
    scared = [
        monster(dy=1, squash=2, lean=0, look=(0, 0), brows='up', mouth='o', ears='back', arms='hide', sparks=True, shake=0),
        monster(dy=1, squash=2, lean=0, look=(0, 0), brows='up', mouth='o', ears='back', arms='hide', sparks=True, shake=1, phase=1),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'pounce': (pounce, 6), 'scared': (scared, 10)}


def portrait():
    """Retrato de 32×32: la cabeza negra con los mechones, los ojos color miel, la sonrisa ladeada, la oreja de flecos y la corbatita."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    for x, ln in ((9, 3), (13, 4), (17, 3), (21, 2)):
        d.polygon([(x - 2, 6), (x + 2, 6), (x - 1, 6 - ln)], fill=P['fur'])
    _ell(d, 15, 16, 12, 11, P['shade'])
    _ell(d, 15, 15, 12, 11, P['fur'])
    d.arc([3, 4, 27, 26], 200, 340, fill=P['edge'], width=1)
    d.polygon([(3, 10), (6, 10), (7, 20), (5, 23), (3, 21), (1, 23), (1, 18)], fill=P['ear'])
    d.polygon([(27, 10), (24, 10), (23, 20), (25, 23), (27, 21), (29, 23), (29, 18)], fill=P['ear'])
    _eye(d, 11, 14, 'open', (1, 0), sly=True)
    _eye(d, 19, 14, 'open', (1, 0))
    _brow(d, 11, 9, 'sly', -1)
    _brow(d, 19, 9, 'sly', 1)
    d.line([(13, 20), (16, 20), (18, 18)], fill=P['grey'], width=1)
    d.arc([5, 18, 25, 29], 20, 160, fill=P['collar_edge'], width=3)
    d.arc([5, 17, 25, 28], 20, 160, fill=P['collar'], width=2)
    d.polygon([(11, 25), (15, 27), (11, 29)], fill=P['collar'])
    d.polygon([(19, 25), (15, 27), (19, 29)], fill=P['collar'])
    d.point([(12, 26), (18, 28), (15, 27)], fill=P['dot'])
    return outlined(im, P['outline'])
