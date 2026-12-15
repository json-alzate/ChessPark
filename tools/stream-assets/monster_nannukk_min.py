"""
Nannukk, versión minimalista (la que sigue adelante). La primera, de capas, sigue en `monster_nannukk.py`.

Un **monstruo come galletas** de bloque único, como los generadores de monstruos en pixel art: un cuerpo (una sola masa), dos ojos grandes,
una boca enorme, brazos y pies cortitos, dos cuernitos y muy pocos colores. Sin cola (Jheison: ninguna de las probadas le gustó).
- Sigue siendo Nannukk: gris acero y crema, el **collar rosa** con su chapita y **la lengua siempre afuera** (larga, con surco y que se mueve).
- **Peluda:** pelitos en el borde (silueta esponjosa), unos trazos claros en el lomo y mechones crema en el hocico.
- **Come galletas, no las lleva:** corre con la boca abierta y, cuando coge una del juego (la galleta del tablero, de 10×10), se la come: `eat`.
- **Su salto es el de la líder fuerte y pesada:** se agacha mucho, sube poco, cae con los brazos arriba y aplasta el suelo (`land`, con polvo).
- Misma celda que el resto de la manada (70×56). Pies en el suelo.

    ./.venv/bin/python preview_monster_nannukk_min.py
"""
import math

from PIL import ImageDraw

from pixel import C, layer, outlined

W, H = 68, 54
GROUND = H - 1
COLLAR = '#ee6f86'

META = {'id': 'nannukk_monstruo', 'name': 'Nannukk (monstruo)', 'size': 'XL', 'cell': (70, 56), 'collar': COLLAR, 'style': 'minimalista',
       'notes': 'bolón peludo gris y crema, cuernitos, boca enorme, lengua siempre afuera, collar rosa; come las galletas del juego'}

P = dict(
    body=C('#6a6e78'), shade=C('#4b4e57'), fur=C('#868a94'), cream=C('#f1e9da'), cream_dark=C('#d6bf9c'),
    mouth=C('#5a1f2b'), tongue=C('#ff8a9b'), tongue_line=C('#d0566c'), tongue_light=C('#ffc2cc'), tooth=C('#fffaf0'),
    white=C('#fffaf0'), pupil=C('#2a1a14'), tan=C('#c9a674'),
    collar=C(COLLAR), collar_edge=C('#a83a52'), tag=C('#ffd24a'),
    cookie_a=C('#6b3d1e'), cookie_b=C('#e8cfa0'),
    dust=C('#e4dfd2'), wave=C('#dfe6f2'), outline=C('#1f191c'), star=C('#ffd24a'),
)
CLEAR = (0, 0, 0, 0)


def _ell(d, cx, cy, rx, ry, c):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c)


def _cookie(d, cx, cy, bites):
    """La galleta del tablero del juego (10×10, damero de chocolate y vainilla), con 0 a 3 mordiscos que se recortan (no se pintan)."""
    notches = ((cx + 4, cy - 2, 2.6), (cx + 3, cy + 3, 2.6), (cx - 3, cy - 4, 2.6))[:bites]

    def inside(x, y, r2):
        return (x - cx) ** 2 + (y - cy) ** 2 <= r2 and all((x - nx) ** 2 + (y - ny) ** 2 > nr * nr for nx, ny, nr in notches)

    for y in range(cy - 7, cy + 8):
        for x in range(cx - 7, cx + 8):
            if inside(x, y, 30):
                d.point([(x, y)], fill=P['outline'])
    for y in range(cy - 7, cy + 8):
        for x in range(cx - 7, cx + 8):
            if inside(x, y, 20):
                d.point([(x, y)], fill=P['cookie_a'] if ((x - cx + 4) // 2 + (y - cy + 4) // 2) % 2 == 0 else P['cookie_b'])


def _eye(d, x, y, state):
    """Ojo grande: aro oscuro, blanco y pupila hacia delante (o cerrado y contento, o de choque)."""
    if state == 'open':
        _ell(d, x, y, 5, 5, P['outline'])
        _ell(d, x, y, 4, 4, P['white'])
        d.rectangle([x + 1, y - 1, x + 3, y + 2], fill=P['pupil'])
    elif state == 'happy':
        d.line([(x - 4, y + 1), (x, y - 3), (x + 4, y + 1)], fill=P['outline'], width=2)
    else:
        d.line([(x - 3, y - 3), (x + 3, y + 3)], fill=P['outline'], width=2)
        d.line([(x - 3, y + 3), (x + 3, y - 3)], fill=P['outline'], width=2)


def _foot(d, x, lift):
    b = GROUND - lift
    d.rectangle([x - 5, b - 5, x + 5, b], fill=P['cream'])
    d.point([(x - 5, b - 5), (x + 5, b - 5), (x - 5, b), (x + 5, b)], fill=CLEAR)
    d.line([(x - 1, b - 2), (x - 1, b - 1)], fill=P['shade'])
    d.line([(x + 2, b - 2), (x + 2, b - 1)], fill=P['shade'])


def _tongue(d, x, y, length, sway):
    """La lengua, su rasgo: ancha, con surco y brillo, que se curva hacia un lado (`sway`, en px) y acaba redondeada; con borde oscuro."""
    for pad, color in ((1, P['mouth']), (0, P['tongue'])):
        for t in range(length):
            off = round(sway * (t / max(1, length - 1)) ** 2)
            half = (3 if t < length - 1 else 2) + pad
            d.rectangle([x + off - half, y + t, x + off + half, y + t], fill=color)
        _ell(d, x + sway, y + length, 3 + pad, 3 + pad, color)
    d.line([(x, y + 1), (x + round(sway * 0.8), y + length - 1)], fill=P['tongue_line'])
    d.line([(x - 2, y + 1), (x - 2 + round(sway * 0.2), y + 3)], fill=P['tongue_light'])


def _fur(d, cx, cy, rx, ry):
    """Pelitos: puntitas que sobresalen del borde del cuerpo (silueta esponjosa), trazos claros en el lomo y mechones en el hocico."""
    for deg in (-176, -100, -80, -12, 172):
        a = math.radians(deg)
        bx, by = cx + rx * math.cos(a), cy + ry * math.sin(a)
        nx, ny = math.cos(a), math.sin(a)
        tx, ty = -ny, nx
        d.polygon([(round(bx + tx * 1.5), round(by + ty * 1.5)), (round(bx - tx * 1.5), round(by - ty * 1.5)),
                   (round(bx + nx * 3), round(by + ny * 3))], fill=P['body'])
    for x, y in ((19, cy - 6), (24, cy - 1), (17, cy + 3), (50, cy - 13), (27, cy - 12)):
        d.line([(x, y), (x + 2, y + 3)], fill=P['fur'])
    for x, y, s in ((26, cy + 12, -1), (28, cy + 16, -1), (54, cy + 12, 1), (52, cy + 16, 1)):
        d.polygon([(x, y), (x, y + 3), (x + s * 3, y + 2)], fill=P['cream'])


def monster(dy=0, squash=0, wide=0, feet=(0, 0), eyes='open', mouth='open', cookie=None, arms='down', crumbs=0, stars=False,
            tongue=(5, 2), dust=False, lines=False, look_up=False, waves=0):
    """Un cuadro. `feet` = cuánto se levanta cada pie. `cookie` = None o (x, y, mordiscos): una galleta del juego que le llega a la boca.
    `arms`: `down`, `up` o `out`. `tongue` = (largo, curva). `look_up` sube la cara (aullido)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    cy = 27 + dy
    rx, ry = 23 + wide, 19 - squash
    fy = -3 if look_up else 0

    if dust:
        for x, y, r in ((5, 50, 3), (11, 52, 2), (62, 50, 3), (56, 52, 2), (2, 52, 2), (65, 52, 2)):
            _ell(d, x, y, r, r, P['dust'])
    _foot(d, 24, feet[0])
    _foot(d, 46, feet[1])

    # brazos cortitos, uno a cada lado, con su manita crema (por detrás del cuerpo: solo se ve lo que sale)
    for sx, sign in ((13, -1), (55, 1)):
        ex, ey = {'down': (sx + sign * 4, cy + 14), 'up': (sx + sign * 5, cy - 6), 'out': (sx + sign * 9, cy + 5)}[arms]
        d.line([(sx, cy + 6), (ex, ey)], fill=P['shade'], width=7)
        d.line([(sx, cy + 6), (ex, ey)], fill=P['body'], width=5)
        _ell(d, ex, ey, 4, 4, P['outline'])
        _ell(d, ex, ey, 3, 3, P['cream'])

    # cuernitos y cuerpo: una sola masa
    for hx, lean in ((21, 1), (47, -1)):
        base = cy - ry + 2
        _ell(d, hx, base - 1, 3, 3, P['cream_dark'])
        _ell(d, hx + lean, base - 4, 2, 3, P['cream_dark'])
        _ell(d, hx + 2 * lean, base - 7, 1, 2, P['cream_dark'])
    _ell(d, 34, cy, rx, ry, P['shade'])
    _ell(d, 34, cy - 1, rx, ry - 1, P['body'])
    _fur(d, 34, cy - 1, rx, ry - 1)

    # hocico crema, ojos y boca enorme
    _ell(d, 40, cy + 7 + fy, 15, 10, P['cream'])
    _eye(d, 32, cy - 7 + fy, eyes)
    _eye(d, 46, cy - 7 + fy, eyes)
    d.point([(31, cy - 13 + fy), (32, cy - 13 + fy), (46, cy - 13 + fy), (47, cy - 13 + fy)], fill=P['tan'])
    if mouth == 'open':
        _ell(d, 40, cy + 7 + fy, 11, 6, P['mouth'])
        d.rectangle([39, cy + 1 + fy, 41, cy + 4 + fy], fill=P['tooth'])
        mouth_bottom = cy + 12 + fy
    elif mouth == 'howl':
        _ell(d, 40, cy + 6 + fy, 7, 9, P['mouth'])
        mouth_bottom = cy + 14 + fy
    elif mouth == 'chew':
        _ell(d, 40, cy + 7 + fy, 10, 4, P['mouth'])
        mouth_bottom = cy + 10 + fy
    else:
        d.line([(30, cy + 6 + fy), (40, cy + 9 + fy), (50, cy + 6 + fy)], fill=P['mouth'], width=2)
        mouth_bottom = cy + 8 + fy

    # collar rosa con su chapita, y la lengua, siempre afuera, colgando desde la boca
    d.arc([22, cy - 2, 58, cy + 20], 20, 160, fill=P['collar_edge'], width=4)
    d.arc([22, cy - 3, 58, cy + 19], 20, 160, fill=P['collar'], width=3)
    _ell(d, 40, cy + 19, 2, 2, P['tag'])
    _tongue(d, 43, mouth_bottom - 3, tongue[0], tongue[1])

    # una galleta del juego que le llega a la boca
    if cookie:
        _cookie(d, cookie[0], cy + cookie[1], cookie[2])

    # migas de galleta (2×2, de los dos colores de la galleta, sobre el hocico y el collar)
    for k, (x, y) in enumerate(((50, cy + 13), (33, cy + 15), (54, cy + 17), (28, cy + 11), (36, cy + 18))[:crumbs]):
        d.rectangle([x, y, x + 1, y + 1], fill=P['cookie_a'] if k % 2 == 0 else P['cookie_b'])
    if lines:
        for x in (6, 62):
            d.line([(x, cy - 14), (x, cy - 8)], fill=P['wave'])
    for i in range(waves):
        r = 5 + i * 4
        d.arc([50 - r, cy - 16 - r, 50 + r, cy - 16 + r], -70, 30, fill=P['wave'], width=1)
    if stars:
        for sx, sy in ((43, 1), (59, 4)):
            d.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['star'])
    return outlined(im, P['outline'])


def animations():
    """nombre -> (cuadros, fps): las cinco del contrato más `howl`, `land` (el golpe al aterrizar) y `eat` (se come una galleta del juego)."""
    run = [
        monster(feet=(0, 3), tongue=(6, 2)),
        monster(dy=-1, tongue=(5, 0)),
        monster(feet=(3, 0), tongue=(6, -2)),
        monster(dy=-1, tongue=(5, 0)),
    ]
    # Salto de la líder fuerte y pesada: se agacha mucho, sube poco, cae con los brazos arriba y la lengua al viento
    jump = [
        monster(dy=3, squash=5, wide=3, mouth='closed', tongue=(4, 0)),
        monster(dy=-5, squash=-2, feet=(4, 4), arms='up', tongue=(7, -2)),
        monster(dy=-2, squash=-1, feet=(1, 0), arms='up', lines=True, tongue=(7, 2)),
    ]
    land = [
        monster(dy=4, squash=6, wide=4, mouth='closed', dust=True, tongue=(4, 0)),
        monster(dy=1, squash=2, wide=1, dust=True, tongue=(5, 1)),
    ]
    hurt = [
        monster(dy=2, squash=3, eyes='x', mouth='closed', stars=True, tongue=(5, 1)),
        monster(dy=2, squash=2, eyes='x', mouth='closed', stars=True, tongue=(5, -1)),
    ]
    idle = [monster(mouth='chew', crumbs=1, tongue=(5, 1)), monster(dy=1, mouth='open', crumbs=2, tongue=(6, 2))]
    happy = [
        monster(dy=-3, eyes='happy', feet=(2, 2), arms='up', tongue=(7, 2)),
        monster(eyes='happy', arms='up', tongue=(6, -2)),
    ]
    howl = [
        monster(look_up=True, eyes='happy', mouth='howl', arms='out', tongue=(6, 0)),
        monster(dy=-1, squash=-1, look_up=True, eyes='happy', mouth='howl', arms='out', tongue=(7, 2), waves=1),
        monster(dy=-1, squash=-1, look_up=True, eyes='happy', mouth='howl', arms='out', tongue=(6, -2), waves=2),
    ]
    eat = [
        monster(cookie=(62, 2, 0)),
        monster(cookie=(54, 6, 0), tongue=(5, 1)),
        monster(mouth='chew', cookie=(48, 8, 1), crumbs=2, tongue=(5, 0)),
        monster(mouth='chew', eyes='happy', crumbs=4, tongue=(6, 2)),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 3), 'happy': (happy, 6),
            'howl': (howl, 4), 'land': (land, 6), 'eat': (eat, 4)}


def portrait():
    """Retrato de 32×32: la cara con los cuernitos, el pelo, la lengua y el collar."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    for hx, lean in ((7, 1), (23, -1)):
        _ell(d, hx, 7, 2, 3, P['cream_dark'])
        _ell(d, hx + lean, 4, 1, 2, P['cream_dark'])
    _ell(d, 15, 15, 14, 12, P['shade'])
    _ell(d, 15, 14, 14, 11, P['body'])
    for deg in (-165, -140, -40, -15, 165):
        a = math.radians(deg)
        bx, by = 15 + 14 * math.cos(a), 14 + 11 * math.sin(a)
        d.polygon([(round(bx - 2), round(by)), (round(bx + 2), round(by)), (round(bx + 3 * math.cos(a)), round(by + 3 * math.sin(a)))], fill=P['body'])
    _ell(d, 15, 18, 10, 7, P['cream'])
    _eye(d, 9, 10, 'open')
    _eye(d, 21, 10, 'open')
    _ell(d, 15, 18, 6, 4, P['mouth'])
    d.rectangle([14, 15, 16, 17], fill=P['tooth'])
    d.arc([5, 12, 25, 26], 25, 155, fill=P['collar_edge'], width=3)
    d.arc([5, 11, 25, 25], 25, 155, fill=P['collar'], width=2)
    _ell(d, 15, 25, 1, 1, P['tag'])
    _tongue(d, 17, 20, 4, 1)
    return outlined(im, P['outline'])
