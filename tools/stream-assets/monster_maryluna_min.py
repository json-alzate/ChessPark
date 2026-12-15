"""
Maryluna, versión minimalista (la receta de `monster_nannukk_min.py`, `monster_zack_min.py`, `monster_kiana_min.py` y `monster_choco_min.py`). La primera,
de capas, sigue en `monster_maryluna.py`.

La más pequeña de la manada, de bloque único: un **frijolito** canela (la cabeza y el cuerpo son una sola masa redonda) con la cara y la barriga crema,
dos ojos grandes y atentos, una boquita, brazos y pies cortitos y muy pocos colores. Sin cola, sin hocico y sin cuernos.
- Sigue siendo Maryluna: canela y crema de **pelo hirsuto** (mechones crema que se salen por las mejillas y una barbita), cejas crema y el
  **collar fucsia con su pieza negra** y la argolla plateada.
- **Su única exageración, las orejas:** dos palas altas en punta roma, canela por fuera y rosa claro por dentro, **casi tan altas como ella**: lo más
  alto de su silueta. Giran como antenas hacia lo que oye.
- **Ligera y atenta:** corre con las orejas echadas atrás (aletean) y salta girándolas.
- **Poder (`listen`):** oído fino, las orejas erguidas hacia delante y las ondas que le llegan. Con el trueno, **`scared`**: orejas pegadas y temblor.
- Misma celda que antes (41×34, talla S). Pies en el suelo.

    ./.venv/bin/python preview_monster_maryluna_min.py
"""
import math

from PIL import Image, ImageChops, ImageDraw

from pixel import C, layer, outlined

W, H = 37, 31
GROUND = H - 1
COLLAR = '#e8338a'
CX, CY = 19, 20  # centro del frijolito

META = {'id': 'maryluna_monstruo', 'name': 'Maryluna (monstruo)', 'size': 'S', 'cell': (41, 34), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'frijolito canela y crema de pelo hirsuto, orejas gigantes en pala con el dentro rosa que giran como antenas, ojos grandes atentos, '
                 'cejas y barbita crema, collar fucsia con su pieza negra; oye lo oculto y la asustan los truenos'}

P = dict(
    coat=C('#d08a4b'), coat_dark=C('#9a5a2c'), coat_light=C('#e4ad74'),
    ear_in=C('#f0a3a0'), ear_in_dark=C('#c97872'),
    cream=C('#f6ead2'), cream_shade=C('#d8c39e'),
    pupil=C('#24170f'), shine=C('#fffdf6'), mouth=C('#5e2a24'), tongue=C('#ef8a8a'), blush=C('#f39a96'),
    collar=C(COLLAR), collar_edge=C('#981e5c'), collar_black=C('#2d2429'), ring=C('#dfe6f0'),
    wave=C('#9fb2cf'), star=C('#ffe08a'), cloud=C('#b9c0cc'), cloud_dark=C('#8e97a6'), bolt=C('#ffd75e'), wind=C('#dfe6f2'),
    outline=C('#2a1c16'),
)
CLEAR = (0, 0, 0, 0)

# Orejas: (ángulo de la de atrás, ángulo de la de delante), en grados desde la vertical (− hacia atrás/izquierda, + hacia delante/derecha)
EARS = {
    'v': (-30, 28),        # altas y abiertas, de pie
    'back': (-70, -38),    # echadas atrás al correr
    'back2': (-80, -50),   # aletean (el otro paso)
    'turn': (-40, 48),     # giradas, en el aire
    'up': (-14, 12),       # erguidas y juntas (contenta)
    'listen': (-18, 38),   # escuchando: la de delante se gira hacia lo que suena
    'twitch': (-30, 8),    # una se mueve un poquito
    'flat': (-98, -78),    # echadas atrás, en avión (el susto del trueno)
    'droop': (-108, 106),  # caídas a los lados (el golpe)
    'howl': (-58, -28),    # la cabeza al cielo: las orejas se van atrás
}


def _ell(d, cx, cy, rx, ry, c):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c)


def _paint(im, clip, color, fn):
    """Pinta `color` donde `fn` dibuja, recortado por la máscara `clip`."""
    mask = Image.new('L', im.size, 0)
    fn(ImageDraw.Draw(mask))
    im.paste(color, (0, 0), ImageChops.multiply(mask, clip))


def _ear(d, bx, by, ang, length):
    """Una oreja en pala: nace estrecha, se ensancha a media altura y se afila hasta una punta roma; canela con el dentro rosa claro."""
    a = math.radians(ang)
    ux, uy = math.sin(a), -math.cos(a)
    pts = []
    n = 16
    for i in range(n):
        t = i / (n - 1)
        r = 1.3 + 2.4 * math.sin(math.pi * t / 1.1) ** 0.6 if t < 0.5 else 0.7 + 3.0 * (1 - t) / 0.5
        pts.append((bx + ux * length * t, by + uy * length * t, r, t))
    for x, y, r, _ in pts:
        d.ellipse([x - r - 1, y - r - 1, x + r + 1, y + r + 1], fill=P['outline'])
    for x, y, r, _ in pts:
        d.ellipse([x - r, y - r, x + r, y + r], fill=P['coat'])
    for x, y, r, t in pts:
        if 0.2 < t < 0.78:
            ri = max(0.5, r - 1.6)
            d.ellipse([x - ri, y - ri, x + ri, y + ri], fill=P['ear_in'])


def _foot(d, x, lift):
    b = GROUND - lift
    d.rectangle([x - 3, b - 2, x + 3, b], fill=P['cream'])
    d.point([(x - 3, b - 2), (x + 3, b - 2)], fill=CLEAR)
    d.point([(x, b - 1)], fill=P['cream_shade'])


def _eye(d, x, y, state, look):
    """Ojo grande y atento: oscuro, redondo, con un brillo; o contento, cerrado, apretado (susto) o de choque."""
    if state == 'open':
        _ell(d, x, y, 2, 3, P['pupil'])
        px = x + look[0]
        d.rectangle([px - 1, y - 2 + look[1], px, y - 1 + look[1]], fill=P['shine'])
    elif state == 'wide':
        _ell(d, x, y, 2, 3, P['pupil'])
        d.rectangle([x - 1, y - 2, x, y - 1], fill=P['shine'])
        d.point([(x + 1, y + 1)], fill=P['shine'])
    elif state == 'happy':
        d.line([(x - 2, y + 1), (x, y - 1), (x + 2, y + 1)], fill=P['outline'], width=1)
        d.point([(x - 2, y + 2), (x + 2, y + 2)], fill=P['outline'])
    elif state == 'closed':
        d.line([(x - 2, y), (x + 2, y)], fill=P['outline'], width=1)
    elif state == 'squeeze':
        d.line([(x - 2, y - 1), (x + 1, y), (x - 2, y + 1)] if x < CX else [(x + 2, y - 1), (x - 1, y), (x + 2, y + 1)], fill=P['outline'], width=1)
    else:
        d.line([(x - 2, y - 2), (x + 2, y + 2)], fill=P['outline'], width=1)
        d.line([(x - 2, y + 2), (x + 2, y - 2)], fill=P['outline'], width=1)


def _cloud(d, x, y, flash):
    """La nubecita del trueno, con su rayo cuando relampaguea."""
    for cx, cy, r in ((x, y, 3), (x + 4, y - 1, 4), (x + 8, y, 3)):
        _ell(d, cx, cy + 1, r, r - 1, P['cloud_dark'])
        _ell(d, cx, cy, r, r - 1, P['cloud'])
    if flash:
        d.line([(x + 5, y + 3), (x + 3, y + 6), (x + 5, y + 6), (x + 3, y + 9)], fill=P['bolt'], width=1)


def monster(dy=0, squash=0, lean=0, ears='v', ear_len=13, feet=(0, 0), eyes='open', look=(0, 0), mouth='smile', tongue=False, arms='down',
            look_up=False, stars=False, lines=False, waves=0, cloud=None, shake=0, blush=True, wind=False, howl_waves=0):
    """Un cuadro. `squash` aplasta el frijolito (con `dy` igual los pies no se despegan). `lean` echa la cara hacia delante.
    `ears` = clave de `EARS`. `arms`: `down`, `chest`, `out`, `up`, `ear` (la de delante a la oreja). `waves` = ondas de sonido que le llegan.
    `cloud` = None, 0 (nube) o 1 (nube con rayo). `shake` tiembla (rayitas a los lados)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    cx = CX + shake
    cy = CY + dy
    rx, ry = 9, 8 - squash // 2
    top = cy - ry
    fx = cx + lean + 1
    fy = -2 if look_up else 0

    # las orejas, por detrás del cuerpo
    back, front = EARS[ears]
    _ear(d, cx - 4 + lean, top + 3, back, ear_len)
    _ear(d, cx + 5 + lean, top + 3, front, ear_len)

    _foot(d, cx - 4, feet[0])
    _foot(d, cx + 5, feet[1])

    # brazos canela con manopla crema (por detrás del cuerpo: solo se ve lo que sale)
    sy = cy + 3
    for sx, sign, k in ((cx - rx + 1, -1, 0), (cx + rx - 1, 1, 1)):
        a = arms
        if arms == 'ear':
            a = 'up' if k == 1 else 'chest'
        ex, ey = {'down': (sx + sign * 1, sy + 4), 'up': (sx + sign * 3, sy - 6), 'out': (sx + sign * 4, sy + 2),
                  'chest': (sx - sign * 3, sy + 3)}[a]
        d.line([(sx, sy), (ex, ey)], fill=P['coat_dark'], width=4)
        d.line([(sx, sy), (ex, ey)], fill=P['coat'], width=2)
        d.rectangle([ex - 2, ey - 1, ex + 2, ey + 1], fill=P['outline'])
        d.rectangle([ex - 1, ey - 2, ex + 1, ey + 2], fill=P['outline'])
        d.rectangle([ex - 1, ey - 1, ex + 1, ey + 1], fill=P['cream'])

    # el frijolito: una sola masa canela, con la cara y la barriga crema
    clip = Image.new('L', im.size, 0)
    ImageDraw.Draw(clip).ellipse([cx - rx, cy - ry, cx + rx, cy + ry + 1], fill=255)
    _ell(d, cx, cy + 1, rx, ry, P['coat_dark'])
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=P['coat'])
    _paint(im, clip, P['coat_light'], lambda m: m.ellipse([cx - 6, top + 1, cx + 2, top + 3], fill=255))
    _paint(im, clip, P['cream'], lambda m: m.ellipse([fx - 7, cy - 3 + fy, fx + 7, cy + ry + 6], fill=255))
    # pelo hirsuto: mechones crema que se salen por las mejillas y una barbita
    for x, y in ((cx - rx - 1, cy + 1), (cx - rx, cy + 3), (cx + rx + 1, cy + 1), (cx + rx, cy + 3)):
        d.point([(x, y)], fill=P['cream'])
    d.point([(fx - 1, cy + 6 + fy), (fx + 1, cy + 6 + fy), (fx, cy + 7 + fy)], fill=P['cream'])
    # cejas crema, un poco desordenadas
    ey = cy - 3 + fy
    for x in (fx - 4, fx + 3):
        d.rectangle([x - 1, ey - 4, x + 1, ey - 4], fill=P['cream'])
        d.point([(x + 1, ey - 5)], fill=P['cream'])

    _eye(d, fx - 4, ey, eyes, look)
    _eye(d, fx + 3, ey, eyes, look)
    if blush and eyes != 'x':
        d.point([(fx - 6, ey + 3), (fx + 5, ey + 3)], fill=P['blush'])

    my = cy + 3 + fy
    mx = fx
    if mouth == 'smile':
        d.line([(mx - 2, my), (mx - 1, my + 1), (mx + 1, my + 1), (mx + 2, my)], fill=P['mouth'], width=1)
    elif mouth == 'open':
        _ell(d, mx, my + 1, 2, 1, P['mouth'])
        if tongue:
            d.point([(mx, my + 2), (mx + 1, my + 2)], fill=P['tongue'])
    elif mouth == 'o':
        d.rectangle([mx - 1, my, mx + 1, my + 2], fill=P['mouth'])
    elif mouth == 'howl':
        d.rectangle([mx - 1, my - 3, mx + 1, my + 1], fill=P['mouth'])
        d.point([(mx - 2, my - 2), (mx + 2, my - 2), (mx - 2, my), (mx + 2, my)], fill=P['mouth'])
        d.point([(mx, my)], fill=P['tongue'])
    elif mouth == 'wobbly':
        d.line([(mx - 3, my + 1), (mx - 2, my), (mx - 1, my + 1), (mx, my), (mx + 1, my + 1), (mx + 2, my)], fill=P['mouth'], width=1)
    else:
        d.line([(mx - 2, my + 1), (mx + 2, my + 1)], fill=P['mouth'], width=1)

    # collar fucsia con su pieza negra y la argolla plateada
    ny = cy + 4 - squash // 2
    d.arc([cx - 8, ny - 4, cx + 8, ny + 3], 20, 160, fill=P['collar_edge'], width=2)
    d.arc([cx - 8, ny - 5, cx + 8, ny + 2], 20, 160, fill=P['collar'], width=1)
    d.rectangle([cx - 6, ny, cx - 4, ny + 1], fill=P['collar_black'])
    d.point([(cx + 1, ny + 3)], fill=P['ring'])

    if cloud is not None:
        _cloud(d, 2, 3, cloud)
    if shake:
        for x in (1, W - 2):
            d.line([(x, cy - 2), (x, cy + 2)], fill=P['wind'])
    # las ondas del sonido que le llega, por delante de la cara («(» que se acercan)
    for i in range(waves):
        r = 2 + i * 3
        ox, oy = W, cy - 4
        d.arc([ox - r, oy - r, ox + r, oy + r], 150, 210, fill=P['wave'], width=1)
    # las ondas del aullido, hacia el cielo por delante de la cabeza
    for i in range(howl_waves):
        r = 2 + i * 3
        ox, oy = cx + 11, 9
        d.arc([ox - r, oy - r, ox + r, oy + r], 220, 320, fill=P['wave'], width=1)
    if lines:
        for x in (2, 3):
            d.line([(x, cy - 3 + (x - 2) * 5), (x + 2, cy - 3 + (x - 2) * 5)], fill=P['wind'])
    if stars:
        for sx, sy in ((cx - 9, 6), (cx + 9, 7)):
            d.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['star'])
    return outlined(im, P['outline'])


def animations():
    """nombre -> (cuadros, fps): las cinco del contrato más `howl`, `listen` (su poder: oído fino) y `scared` (el trueno)."""
    # Ligera y atenta: va echada adelante, las orejas atrás que aletean y rebota un poco
    run = [
        monster(dy=1, lean=1, ears='back', feet=(0, 2), arms='out', mouth='open'),
        monster(dy=-1, lean=1, ears='back2', feet=(2, 2), arms='down', mouth='open'),
        monster(dy=1, lean=1, ears='back', feet=(2, 0), arms='out', mouth='open'),
        monster(dy=-1, lean=1, ears='back2', feet=(2, 2), arms='down', mouth='open'),
    ]
    # Se agacha, sube girando las orejas y cae atenta
    jump = [
        monster(dy=2, squash=2, ears='v', eyes='closed', mouth='flat', ear_len=12),
        monster(dy=-3, ears='turn', feet=(4, 4), arms='up', mouth='o', lines=True),
        monster(dy=-1, ears='up', feet=(2, 1), arms='out', mouth='open'),
    ]
    hurt = [
        monster(dy=2, squash=2, ears='droop', eyes='x', mouth='flat', stars=True, ear_len=11, blush=False),
        monster(dy=2, squash=2, ears='droop', eyes='x', mouth='flat', stars=True, ear_len=11, feet=(1, 0), blush=False),
    ]
    # Quieta, las manitas al pecho y una oreja que se mueve hacia algo que oye
    idle = [
        monster(ears='v', arms='chest', look=(0, 0)),
        monster(ears='twitch', arms='chest', look=(1, 0)),
    ]
    happy = [
        monster(dy=-2, ears='up', eyes='happy', mouth='open', tongue=True, feet=(3, 3), arms='up'),
        monster(ears='v', eyes='happy', mouth='open', tongue=True, arms='out'),
    ]
    howl = [
        monster(look_up=True, ears='howl', eyes='happy', mouth='howl', arms='chest'),
        monster(dy=-1, look_up=True, ears='howl', eyes='happy', mouth='howl', arms='chest', howl_waves=1),
        monster(dy=-1, look_up=True, ears='howl', eyes='happy', mouth='howl', arms='chest', howl_waves=2),
    ]
    # Su poder: oído fino; las orejas erguidas, la de delante girada hacia lo que suena y la manita a la oreja
    listen = [
        monster(ears='listen', ear_len=14, eyes='wide', look=(1, 0), mouth='o', arms='ear', waves=1),
        monster(dy=-1, ears='listen', ear_len=14, eyes='wide', look=(1, -1), mouth='o', arms='ear', waves=2),
    ]
    # El trueno: orejas pegadas, ojos apretados, boquita temblona y tiembla
    scared = [
        monster(dy=1, squash=1, ears='flat', ear_len=12, eyes='squeeze', mouth='wobbly', arms='up', cloud=1, shake=1),
        monster(dy=1, squash=1, ears='flat', ear_len=12, eyes='squeeze', mouth='wobbly', arms='up', cloud=0, shake=-1),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'listen': (listen, 4), 'scared': (scared, 10)}


def portrait():
    """Retrato de 32×32: la carita crema con los ojos atentos, las orejas gigantes y el collar fucsia."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    _ear(d, 9, 13, -26, 12)
    _ear(d, 20, 13, 26, 12)
    clip = Image.new('L', im.size, 0)
    ImageDraw.Draw(clip).ellipse([4, 10, 25, 29], fill=255)
    _ell(d, 15, 20, 10, 9, P['coat_dark'])
    d.ellipse([5, 10, 25, 28], fill=P['coat'])
    _paint(im, clip, P['cream'], lambda m: m.ellipse([7, 15, 23, 33], fill=255))
    for x, y in ((4, 20), (5, 22), (26, 20), (25, 22)):
        d.point([(x, y)], fill=P['cream'])
    for x in (11, 19):
        d.rectangle([x - 1, 14, x + 1, 14], fill=P['cream'])
    _eye(d, 11, 18, 'open', (0, 0))
    _eye(d, 19, 18, 'open', (0, 0))
    d.point([(8, 21), (22, 21)], fill=P['blush'])
    d.line([(13, 22), (14, 23), (16, 23), (17, 22)], fill=P['mouth'], width=1)
    d.arc([6, 21, 24, 29], 20, 160, fill=P['collar_edge'], width=2)
    d.arc([6, 20, 24, 28], 20, 160, fill=P['collar'], width=1)
    d.rectangle([8, 25, 10, 26], fill=P['collar_black'])
    return outlined(im, P['outline'])
