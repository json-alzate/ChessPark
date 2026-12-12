"""
Chocolate, versión minimalista (la receta de `monster_nannukk_min.py`, `monster_zack_min.py` y `monster_kiana_min.py`). La primera, de capas, sigue en
`monster_choco.py`.

El **bufón** de la manada, de bloque único: un cuerpo de pera (una cabezota redonda sobre un cuerpecito más ancho) echado un poco hacia delante, como
quien está siempre a punto de salir corriendo, con muy pocos colores y sin hocico ni cola.
- Sigue siendo Chocolate: marrón chocolate (nunca negro), **orejas largas ondeando** (dos cintas con la punta canosa), la manchita blanca del pecho y el
  **collar verde con franja naranja** del juego con su chapita dorada.
- **Su única exageración, la cara de loquito:** ojos blancos **saltones** (asoman por encima de la cabeza) con pupilas chiquitas que se le escapan hacia un
  lado (¿ha visto un gato?), **cejas canosas gordas** que suben, bajan y se tuercen, y una sonrisa con un **dientecito de pala** (nunca colmillos). La lengua
  (de lado) solo sale donde la pide la pose.
- **Entusiasta y un poco torpe:** corre echado adelante con los brazos de molinillo; salta con cara de susto y cae con la lengua fuera.
- **Poder (`dash`):** la persecución de gatos, casi tumbado y con rayas de velocidad. Embobado ante un gato, `stare`. Aúlla con la cabeza atrás (`howl`).
- Misma celda que el resto de la talla M (54×43). Pies en el suelo.

    ./.venv/bin/python preview_monster_choco_min.py
"""
import math

from PIL import Image, ImageChops, ImageDraw

from pixel import C, layer, outlined

W, H = 50, 40
GROUND = H - 1
COLLAR = '#7fd35a'
STRIPE = '#f0903c'
CX, CY = 28, 19  # centro de la cabeza (el cuerpo cuelga debajo)

META = {'id': 'choco_monstruo', 'name': 'Chocolate (monstruo)', 'size': 'M', 'cell': (54, 43), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'bufón de pera marrón chocolate, ojos saltones de loquito con pupilas que se escapan, cejas canosas gordas, orejas largas ondeando, dientecito de pala, collar verde con franja naranja; persigue gatos'}

P = dict(
    brown=C('#6b4029'), shade=C('#4a2b1c'), light=C('#8a5638'), tip=C('#cfc9bc'), cream=C('#ecdcb8'), cream_dark=C('#cdb48a'),
    white=C('#fffaf0'), pupil=C('#2a1a14'), mouth=C('#5a1f2b'), tooth=C('#fffaf0'), tongue=C('#ff8a9b'), tongue_line=C('#d0566c'),
    chest=C('#f1e6d0'),
    collar=C(COLLAR), collar_edge=C('#4e9a34'), stripe=C(STRIPE), tag=C('#ffd24a'),
    wave=C('#dfe6f2'), speed=C('#ffffff'), star=C('#ffd24a'), drop=C('#8fd0f5'), alert=C('#ff4d4d'),
    outline=C('#1f191c'),
)
CLEAR = (0, 0, 0, 0)


def _ell(d, cx, cy, rx, ry, c):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c)


def _paint(im, clip, color, fn):
    """Pinta `color` donde `fn` dibuja, recortado por la máscara `clip`."""
    mask = Image.new('L', im.size, 0)
    fn(ImageDraw.Draw(mask))
    im.paste(color, (0, 0), ImageChops.multiply(mask, clip))


def _bezier(p0, p1, p2, n=12):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / (n - 1) for i in range(n))]


def _ear(d, p0, p1, p2, wave=0.0):
    """Una oreja larga: una cinta que se afina hacia la punta canosa; `wave` la ondea (en píxeles, de lado a lado)."""
    pts = _bezier(p0, p1, p2)
    shaped = []
    for i, (x, y) in enumerate(pts):
        t = i / (len(pts) - 1)
        shaped.append((x, y + wave * math.sin(t * math.pi * 1.6), 2.7 - 1.3 * t, i >= len(pts) - 2))
    # primero el contorno de toda la cinta y luego su relleno: así los círculos no se pisan los bordes y no sale a rayas
    for x, y, r, _ in shaped:
        d.ellipse([x - r - 1, y - r - 1, x + r + 1, y + r + 1], fill=P['outline'])
    for x, y, r, tip in shaped:
        d.ellipse([x - r, y - r, x + r, y + r], fill=P['tip'] if tip else P['brown'])


def _foot(d, x, lift):
    b = GROUND - lift
    d.rectangle([x - 4, b - 3, x + 4, b], fill=P['cream'])
    d.point([(x - 4, b - 3), (x + 4, b - 3), (x - 4, b), (x + 4, b)], fill=CLEAR)
    d.line([(x, b - 2), (x, b - 1)], fill=P['cream_dark'])


def _eye(d, x, y, state, size, look):
    """Ojo saltón: aro oscuro, blanco enorme y una pupila chiquita (2×2) que se escapa hacia `look` = (dx, dy). O cerrado y contento, o de choque."""
    rx, ry = size
    if state == 'open':
        _ell(d, x, y, rx + 1, ry + 1, P['outline'])
        _ell(d, x, y, rx, ry, P['white'])
        px = x + max(-rx + 1, min(rx - 2, look[0]))
        py = y + max(-ry + 1, min(ry - 2, look[1]))
        d.rectangle([px, py, px + 1, py + 1], fill=P['pupil'])
    elif state == 'happy':
        d.line([(x - 4, y + 1), (x, y - 3), (x + 4, y + 1)], fill=P['outline'], width=2)
    else:
        d.line([(x - 3, y - 3), (x + 3, y + 3)], fill=P['outline'], width=2)
        d.line([(x - 3, y + 3), (x + 3, y - 3)], fill=P['outline'], width=2)


def _brow(d, x, y, kind, side):
    """Ceja canosa gorda: sube, baja o se tuerce (`side` = -1 la de la izquierda, 1 la de la derecha)."""
    inner, outer = {'up': (-4, 0), 'flat': (0, 0), 'sad': (-3, 2), 'mad': (2, -2), 'wild': (-5, 1)}[kind]
    pts = [(x - 4, y + (outer if side < 0 else inner)), (x + 4, y + (inner if side < 0 else outer))]
    d.line(pts, fill=P['outline'], width=5)
    d.line(pts, fill=P['tip'], width=3)


def monster(dy=0, squash=0, lean=0, feet=(0, 0), eyes='open', look=(2, 0), brows='up', mouth='smile', tongue=False, arms='down', ears='droop',
            wave=0.0, stars=False, look_up=False, lines=0, waves=0, drop=False, alert=False, speed=0):
    """Un cuadro. `lean` echa la cabeza hacia delante (px). `look` = adónde se le escapan las pupilas. `ears`: `droop`, `fly` o `up`.
    `arms`: `down`, `out`, `up` o `swing`. `mouth`: `smile`, `open`, `o`, `howl` o `flat`. `speed` pone rayas de velocidad (dash)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    hx = CX + lean
    hy = CY + dy
    fy = -3 if look_up else 0

    # orejas largas (por detrás de la cabeza)
    if ears == 'fly':
        _ear(d, (hx - 10, hy - 5), (hx - 17, hy - 13), (hx - 24, hy - 8), wave)
        _ear(d, (hx - 12, hy), (hx - 19, hy - 2), (hx - 25, hy + 4), -wave)
    elif ears == 'up':
        _ear(d, (hx - 9, hy - 8), (hx - 12, hy - 16), (hx - 17, hy - 14), wave)
        _ear(d, (hx + 8, hy - 8), (hx + 11, hy - 16), (hx + 16, hy - 14), wave)
    else:
        _ear(d, (hx - 11, hy - 2), (hx - 17, hy + 2), (hx - 16, hy + 11), wave)
        _ear(d, (hx + 11, hy - 2), (hx + 17, hy + 2), (hx + 16, hy + 11), wave)

    _foot(d, CX - 6, feet[0])
    _foot(d, CX + 7, feet[1])

    # brazos marrones con manopla crema (por detrás del cuerpo: solo se ve lo que sale)
    by = hy + 12 - squash
    for sx, sign, k in ((CX - 12, -1, 0), (CX + 12, 1, 1)):
        a = arms if arms != 'swing' else ('up' if k == 0 else 'down')
        ex, ey = {'down': (sx + sign * 3, by + 6), 'up': (sx + sign * 4, by - 9), 'out': (sx + sign * 8, by)}[a]
        d.line([(sx, by - 1), (ex, ey)], fill=P['shade'], width=6)
        d.line([(sx, by - 1), (ex, ey)], fill=P['brown'], width=4)
        _ell(d, ex, ey, 3, 3, P['outline'])
        _ell(d, ex, ey, 2, 2, P['cream'])

    # el cuerpo de pera: el cuerpecito más ancho abajo y la cabezota redonda encima
    clip = Image.new('L', im.size, 0)
    cd = ImageDraw.Draw(clip)
    body_cy = hy + 12 - squash
    cd.ellipse([CX - 13, body_cy - 7, CX + 13, body_cy + 8], fill=255)
    cd.ellipse([hx - 13, hy - 12, hx + 13, hy + 12], fill=255)
    _ell(d, CX, body_cy + 1, 13, 8, P['shade'])
    _ell(d, hx, hy + 1, 13, 12, P['shade'])
    _ell(d, CX, body_cy, 13, 8, P['brown'])
    _ell(d, hx, hy, 13, 12, P['brown'])
    _paint(im, clip, P['light'], lambda m: m.ellipse([hx - 9, hy - 10, hx + 5, hy - 3], fill=255))
    _paint(im, clip, P['chest'], lambda m: m.ellipse([CX - 3 + lean // 2, body_cy + 1, CX + 5 + lean // 2, body_cy + 8], fill=255))

    # ojos saltones desiguales (asoman por encima de la cabeza), con las cejas canosas gordas
    ey = hy - 5 + fy
    _eye(d, hx - 6, ey + 1, eyes, (5, 6), look)
    _eye(d, hx + 6, ey, eyes, (4, 5), look)
    _brow(d, hx - 6, ey - 8, brows, -1)
    _brow(d, hx + 6, ey - 7, brows, 1)

    # boca: sonrisa con un dientecito de pala al centro (o abierta, en «O», aullando); la lengua, de lado
    my = hy + 5 + fy
    mx = hx + 1
    if mouth == 'smile':
        d.arc([mx - 6, my - 4, mx + 6, my + 3], 20, 160, fill=P['mouth'], width=2)
        d.rectangle([mx - 1, my + 1, mx + 1, my + 3], fill=P['tooth'])
    elif mouth == 'open':
        _ell(d, mx, my + 1, 6, 4, P['mouth'])
        d.rectangle([mx - 1, my - 2, mx + 1, my + 1], fill=P['tooth'])
    elif mouth == 'o':
        _ell(d, mx, my + 1, 3, 4, P['mouth'])
    elif mouth == 'howl':
        _ell(d, mx, my, 3, 5, P['mouth'])
    else:
        d.line([(mx - 4, my + 1), (mx + 4, my + 1)], fill=P['mouth'], width=2)
    if tongue:
        d.rectangle([mx + 1, my + 3, mx + 4, my + 6], fill=P['tongue'])
        d.rectangle([mx + 2, my + 6, mx + 3, my + 7], fill=P['tongue'])
        d.point([(mx + 2, my + 4)], fill=P['tongue_line'])

    # collar verde con franja naranja y la chapita dorada, por encima de los brazos
    ny = hy + 11 - squash
    d.arc([CX - 11, ny - 6, CX + 11, ny + 4], 15, 165, fill=P['collar_edge'], width=4)
    d.arc([CX - 11, ny - 7, CX + 11, ny + 3], 15, 165, fill=P['collar'], width=3)
    d.arc([CX - 11, ny - 6, CX + 11, ny + 4], 40, 140, fill=P['stripe'], width=1)
    _ell(d, CX + 1, ny + 3, 2, 2, P['tag'])

    if drop:
        d.rectangle([hx + 6, my + 8, hx + 7, my + 11], fill=P['drop'])
    if alert:
        for y0 in (hy - 22, hy - 21, hy - 20, hy - 19, hy - 18, hy - 17):
            d.rectangle([hx + 11, y0, hx + 12, y0], fill=P['alert'])
        d.rectangle([hx + 11, hy - 14, hx + 12, hy - 13], fill=P['alert'])
    for i in range(lines):
        y0 = hy - 8 + i * 7
        d.line([(1, y0), (7 + (i % 2) * 3, y0)], fill=P['speed'], width=1)
    if speed:
        for i, y0 in enumerate((hy - 6, hy + 4, hy + 14)):
            d.line([(0, y0), (8 + (i % 2) * 4, y0)], fill=P['speed'], width=1)
    for i in range(waves):
        r = 5 + i * 4
        d.arc([hx + 8 - r, hy - 14 - r, hx + 8 + r, hy - 14 + r], -70, 30, fill=P['wave'], width=1)
    if stars:
        for sx, sy in ((hx - 6, 2), (hx + 8, 3)):
            d.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['star'])
    return outlined(im, P['outline'])


def animations():
    """nombre -> (cuadros, fps): las cinco del contrato más `howl`, `dash` (la persecución de gatos) y `stare` (embobado con un gato)."""
    # Entusiasta: echado hacia delante, brazos de molinillo, orejas al viento y ojos de loquito
    run = [
        monster(dy=1, lean=2, feet=(0, 3), arms='swing', ears='fly', wave=1.5, mouth='open'),
        monster(dy=-1, lean=2, feet=(2, 2), arms='out', ears='fly', wave=-1.5, mouth='open'),
        monster(dy=1, lean=2, feet=(3, 0), arms='swing', ears='fly', wave=1.5, mouth='open'),
        monster(dy=-1, lean=2, feet=(2, 2), arms='out', ears='fly', wave=-1.5, mouth='open'),
    ]
    # Salta decidido, sube con cara de susto y cae con la lengua fuera
    jump = [
        monster(dy=3, squash=3, lean=1, brows='flat', mouth='flat', look=(0, 0), ears='droop'),
        monster(dy=-3, squash=-1, feet=(5, 5), arms='up', ears='up', look=(0, 0), brows='wild', mouth='o'),
        monster(dy=-1, feet=(2, 1), arms='up', ears='up', look=(1, 2), mouth='open', tongue=True),
    ]
    hurt = [
        monster(dy=2, squash=2, eyes='x', brows='sad', mouth='flat', stars=True, ears='droop'),
        monster(dy=2, squash=1, eyes='x', brows='sad', mouth='flat', stars=True, ears='droop', feet=(1, 0)),
    ]
    # Mira a un lado y al otro, las cejas bailan
    idle = [
        monster(look=(-3, 0), brows='up', ears='droop'),
        monster(dy=1, look=(3, 0), brows='mad', ears='droop', wave=1.0),
    ]
    happy = [
        monster(dy=-3, eyes='happy', mouth='open', tongue=True, feet=(3, 3), arms='out', ears='fly', wave=1.5),
        monster(eyes='happy', mouth='open', tongue=True, arms='out', ears='fly', wave=-1.5),
    ]
    howl = [
        monster(look_up=True, eyes='happy', mouth='howl', arms='out', ears='fly'),
        monster(dy=-1, look_up=True, eyes='happy', mouth='howl', arms='out', ears='fly', waves=1),
        monster(dy=-1, look_up=True, eyes='happy', mouth='howl', arms='out', ears='fly', waves=2),
    ]
    # Su poder: la carrerita tras un gato, casi tumbado hacia delante, con rayas de velocidad
    dash = [
        monster(dy=2, lean=5, feet=(0, 4), arms='out', ears='fly', wave=2.0, mouth='open', tongue=True, look=(3, 0), speed=1),
        monster(dy=0, lean=5, feet=(4, 0), arms='out', ears='fly', wave=-2.0, mouth='open', tongue=True, look=(3, 0), speed=1),
    ]
    # Embobado con un gato: las pupilas al gato, cejas arriba, la boquita abierta con la lengua asomando, babita y «!»
    stare = [
        monster(look=(3, -1), brows='up', mouth='o', tongue=True, drop=True, alert=True, ears='up'),
        monster(dy=1, look=(3, -1), brows='wild', mouth='o', tongue=True, drop=True, alert=True, ears='up', wave=1.0),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'dash': (dash, 12), 'stare': (stare, 3)}


def portrait():
    """Retrato de 32×32: la cabezota con los ojos saltones, las cejas canosas, el dientecito, las orejas y el collar."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    _ear(d, (5, 13), (0, 17), (2, 25))
    _ear(d, (25, 13), (30, 17), (28, 25))
    _ell(d, 15, 16, 12, 12, P['shade'])
    _ell(d, 15, 15, 12, 12, P['brown'])
    _eye(d, 9, 10, 'open', (4, 5), (2, 0))
    _eye(d, 21, 9, 'open', (3, 4), (2, 0))
    _brow(d, 9, 4, 'up', -1)
    _brow(d, 21, 4, 'up', 1)
    d.arc([8, 13, 22, 23], 20, 160, fill=P['mouth'], width=2)
    d.rectangle([14, 18, 16, 20], fill=P['tooth'])
    d.arc([4, 16, 26, 29], 15, 165, fill=P['collar_edge'], width=3)
    d.arc([4, 15, 26, 28], 15, 165, fill=P['collar'], width=2)
    d.arc([4, 16, 26, 29], 40, 140, fill=P['stripe'], width=1)
    return outlined(im, P['outline'])
