"""
Luna, versión minimalista (la receta de `monster_nannukk_min.py`, `monster_zack_min.py`, `monster_kiana_min.py` y `monster_choco_min.py`). La
primera, de capas (una piraña con aleta), sigue en `monster_luna.py`.

La **piranita** de la manada, de bloque único: una bolita beige (una sola masa) con dos orejas enormes, dos ojazos, brazos y pies cortitos y muy
pocos colores. Sin cola, sin aleta y sin hocico.
- Sigue siendo Luna, la chihuahua: leonado claro, **orejas gigantes y paradas** (por dentro rosadas), la **cara canosa** alrededor de los ojos y
  la boca, **ojos negros enormes y brillantes** y el **collar rosado suave** con su argolla.
- **Su única exageración, la cara de feroz de mentira:** el ceño fruncido de dos cejas oscuras y una **boca ancha de piraña** con la mandíbula de
  abajo adelantada y **un solo dientito** que asoma hacia arriba (nunca colmillos). Es diminuta y se cree la más temible: da risa, no miedo.
- **Pasitos muy cortos y muy seguidos:** corre dando botecitos con las orejas echadas atrás. No la asusta nada: salta con el ceño puesto.
- **Poder (`bite`):** el mordisco de piraña que rompe las cajas de madera: abre la bocaza ante una cajita y, ¡ñam!, la deja en astillas.
- Misma celda que la Luna anterior, talla S (38×32). Pies en el suelo.

    ./.venv/bin/python preview_monster_luna_min.py
"""
from PIL import Image, ImageChops, ImageDraw

from pixel import C, layer, outlined

W, H = 34, 29
GROUND = H - 1
COLLAR = '#ea9ec4'
CX, CY = 16, 17  # centro de la bolita

META = {'id': 'luna_monstruo', 'name': 'Luna (monstruo)', 'size': 'S', 'cell': (38, 32), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'piranita: bolita leonada con orejas gigantes paradas, cara canosa, ojazos negros, ceño de feroz de mentira, boca ancha con un solo dientito, collar rosado suave; muerde y rompe cajas'}

P = dict(
    fawn=C('#d9a066'), fawn_dark=C('#b07a45'), fawn_light=C('#ecc08a'), ear_in=C('#f2a6a6'),
    gray=C('#efe6d6'), gray_shade=C('#cfc3ad'),
    eye=C('#1d1418'), shine=C('#ffffff'), brow=C('#5a3a24'),
    mouth=C('#5a1f2b'), tooth=C('#fffaf0'), tongue=C('#ff8a9b'),
    shoe=C('#f4e9d4'), shoe_dark=C('#cdb99a'),
    collar=C(COLLAR), collar_edge=C('#b86a92'), ring=C('#e8ecf2'),
    wood=C('#a8703a'), wood_dark=C('#6e4420'), wood_light=C('#d39a5a'),
    wave=C('#dfe6f2'), star=C('#ffd24a'), speed=C('#ffffff'),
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


def _ear(d, base_l, base_r, tip, inner=True):
    """Una oreja gigante de chihuahua: un triángulo de punta roma, rosado por dentro."""
    d.polygon([base_l, tip, base_r], fill=P['fawn'])
    d.ellipse([tip[0] - 1, tip[1] - 1, tip[0] + 1, tip[1] + 1], fill=P['fawn'])
    if inner:
        mx, my = (base_l[0] + base_r[0]) / 2, (base_l[1] + base_r[1]) / 2
        a = (base_l[0] * 0.55 + mx * 0.45, base_l[1] * 0.55 + my * 0.45)
        b = (base_r[0] * 0.55 + mx * 0.45, base_r[1] * 0.55 + my * 0.45)
        t = (tip[0] * 0.75 + mx * 0.25, tip[1] * 0.75 + my * 0.25)
        d.polygon([a, t, b], fill=P['ear_in'])


def _foot(d, x, lift):
    b = GROUND - lift
    d.rectangle([x - 3, b - 2, x + 3, b], fill=P['shoe'])
    d.point([(x - 3, b - 2), (x + 3, b - 2), (x - 3, b), (x + 3, b)], fill=CLEAR)
    d.point([(x, b - 1)], fill=P['shoe_dark'])


def _eye(d, x, y, state):
    """Ojazo negro y brillante (con dos brillos), o cerrado y contento, o de choque."""
    if state == 'open':
        _ell(d, x, y, 3, 3, P['eye'])
        d.rectangle([x - 2, y - 2, x - 1, y - 1], fill=P['shine'])
        d.point([(x + 1, y + 1)], fill=P['shine'])
    elif state == 'wide':
        _ell(d, x, y, 3, 4, P['eye'])
        d.rectangle([x - 2, y - 3, x - 1, y - 2], fill=P['shine'])
        d.point([(x + 1, y + 1)], fill=P['shine'])
    elif state == 'happy':
        d.line([(x - 3, y + 1), (x, y - 2), (x + 3, y + 1)], fill=P['eye'], width=2)
    elif state == 'closed':
        d.line([(x - 3, y), (x - 1, y + 1), (x + 1, y + 1), (x + 3, y)], fill=P['eye'], width=1)
    else:
        d.line([(x - 2, y - 2), (x + 2, y + 2)], fill=P['eye'], width=1)
        d.line([(x - 2, y + 2), (x + 2, y - 2)], fill=P['eye'], width=1)


def _brows(d, fx, y, kind):
    """El ceño: dos cejas oscuras que bajan hacia el centro (feroz), o arriba (sorpresa, contenta), o caídas (golpe)."""
    if kind == 'none':
        return
    inner, outer = {'mad': (2, -1), 'up': (-2, 0), 'sad': (-1, 1)}[kind]
    for x0, x1, a, b in ((fx - 8, fx - 3, outer, inner), (fx + 3, fx + 8, inner, outer)):
        d.line([(x0, y + a), (x1, y + b)], fill=P['brow'], width=2)


def _mouth(d, fx, my, kind):
    """La boca de piraña: ancha, con la mandíbula de abajo adelantada y un solo dientito que sube desde ella."""
    if kind == 'grr':
        # ancha y gruñona: una rendija oscura con las comisuras abajo y la mandíbula de abajo asomando con su dientito
        d.rectangle([fx - 5, my - 1, fx + 5, my], fill=P['mouth'])
        d.point([(fx - 6, my + 1), (fx + 6, my + 1)], fill=P['mouth'])
        d.line([(fx - 4, my + 1), (fx + 4, my + 1)], fill=P['gray_shade'])
        d.rectangle([fx + 2, my - 1, fx + 3, my], fill=P['tooth'])
    elif kind == 'smile':
        d.chord([fx - 5, my - 3, fx + 5, my + 3], 0, 180, fill=P['mouth'])
        d.rectangle([fx - 2, my + 2, fx + 2, my + 2], fill=P['tongue'])
        d.rectangle([fx + 2, my, fx + 3, my + 1], fill=P['tooth'])
    elif kind == 'open':
        _ell(d, fx, my, 5, 3, P['mouth'])
        d.rectangle([fx - 3, my + 1, fx + 3, my + 2], fill=P['tongue'])
        d.rectangle([fx + 2, my - 1, fx + 3, my + 1], fill=P['tooth'])
    elif kind == 'chomp':
        # la bocaza abierta de par en par, con el dientito arriba en la mandíbula de abajo
        _ell(d, fx + 1, my, 6, 5, P['mouth'])
        d.rectangle([fx - 2, my + 3, fx + 4, my + 4], fill=P['tongue'])
        d.rectangle([fx + 3, my + 1, fx + 4, my + 3], fill=P['tooth'])
    elif kind == 'bit':
        # ¡ñam!: la boca cerrada en zigzag, con el dientito fuera
        d.rectangle([fx - 5, my - 1, fx + 5, my], fill=P['mouth'])
        d.point([(fx - 6, my - 2), (fx + 6, my - 2)], fill=P['mouth'])
        d.rectangle([fx + 2, my - 3, fx + 3, my - 2], fill=P['tooth'])
    elif kind == 'howl':
        _ell(d, fx, my, 2, 4, P['mouth'])
    else:
        d.line([(fx - 3, my), (fx + 3, my)], fill=P['mouth'], width=1)


def _box(d, x, y, broken=False):
    """La cajita de madera que se rompe con el mordisco (7×7), o sus astillas volando."""
    if not broken:
        d.rectangle([x, y, x + 7, y + 7], fill=P['wood'])
        d.line([(x, y + 2), (x + 7, y + 2)], fill=P['wood_dark'])
        d.line([(x, y + 5), (x + 7, y + 5)], fill=P['wood_dark'])
        d.line([(x + 1, y), (x + 6, y + 7)], fill=P['wood_light'])
        d.rectangle([x, y, x + 7, y + 7], outline=P['wood_dark'])
        return
    for sx, sy, w, h, c in ((x, y - 3, 3, 2, 'wood'), (x + 5, y - 6, 2, 3, 'wood_light'), (x + 6, y + 1, 3, 2, 'wood'),
                            (x + 2, y + 6, 3, 2, 'wood_dark'), (x + 7, y + 6, 2, 2, 'wood_light'), (x + 3, y + 1, 2, 2, 'wood_light')):
        d.rectangle([sx, sy, sx + w - 1, sy + h - 1], fill=P[c])
        d.rectangle([sx, sy + h, sx + w - 1, sy + h], fill=P['wood_dark'])


def monster(dy=0, squash=0, feet=(0, 0), eyes='open', brows='mad', mouth='grr', arms='down', ears='up', stars=False, look_up=False,
            waves=0, lean=0, box=None, lines=0):
    """Un cuadro. `squash` aplasta la bolita (con `dy` igual, los pies no se despegan). `ears`: `up` (paradas), `back` (al viento) o `droop`.
    `arms`: `down`, `out` o `up`. `lean` adelanta la cara (px). `box`: `whole` (la cajita delante) o `broken` (en astillas)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    cy = CY + dy
    rx, ry = 11 + max(0, squash // 2), 9 - squash
    top = cy - ry
    fx = CX + 2 + lean
    fy = -2 if look_up else 0

    # orejas gigantes (por detrás de la bolita)
    if ears == 'up':
        _ear(d, (CX - 11, top + 7), (CX - 1, top + 2), (CX - 10, top - 8))
        _ear(d, (CX + 2, top + 2), (CX + 12, top + 7), (CX + 13, top - 8))
    elif ears == 'back':
        _ear(d, (CX - 11, top + 8), (CX - 1, top + 2), (CX - 14, top - 5))
        _ear(d, (CX + 1, top + 2), (CX + 10, top + 5), (CX + 1, top - 7))
    else:
        _ear(d, (CX - 10, top + 6), (CX - 4, top + 1), (CX - 14, top + 11))
        _ear(d, (CX + 4, top + 1), (CX + 10, top + 6), (CX + 15, top + 11))

    _foot(d, CX - 4, feet[0])
    _foot(d, CX + 5, feet[1])

    # bracitos leonados con manopla canosa (por detrás de la bolita: solo se ve lo que sale)
    for sx, sign in ((CX - rx + 2, -1), (CX + rx - 2, 1)):
        ex, ey = {'down': (sx + sign * 2, cy + 6), 'up': (sx + sign * 3, cy - 6), 'out': (sx + sign * 5, cy + 1)}[arms]
        d.line([(sx, cy + 2), (ex, ey)], fill=P['fawn_dark'], width=4)
        d.line([(sx, cy + 2), (ex, ey)], fill=P['fawn'], width=2)
        d.rectangle([ex - 1, ey - 1, ex + 1, ey + 1], fill=P['gray'])

    # la bolita, con su brillo arriba y la cara canosa alrededor de los ojos y la boca
    clip = Image.new('L', im.size, 0)
    ImageDraw.Draw(clip).ellipse([CX - rx, cy - ry, CX + rx, cy + ry], fill=255)
    _ell(d, CX, cy + 1, rx, ry, P['fawn_dark'])
    _ell(d, CX, cy, rx, ry, P['fawn'])
    _paint(im, clip, P['fawn_light'], lambda m: m.ellipse([CX - rx + 3, top + 1, CX + 2, top + 4], fill=255))
    _paint(im, clip, P['gray'], lambda m: m.ellipse([fx - 10, cy - 6 + fy, fx + 9, cy + 7 + fy], fill=255))
    _paint(im, clip, P['fawn'], lambda m: m.polygon([(fx - 2, cy - 7 + fy), (fx + 2, cy - 7 + fy), (fx, cy - 2 + fy)], fill=255))

    # ojazos negros con el ceño encima, y la boca de piraña
    ey = cy - 2 + fy
    _eye(d, fx - 5, ey, eyes)
    _eye(d, fx + 5, ey, eyes)
    _brows(d, fx, ey - 5, brows)
    _mouth(d, fx, cy + 4 + fy, mouth)

    # collar rosado suave con su argolla, bajo la boca
    ny = cy + 7 - squash // 2
    d.arc([CX - rx + 3, ny - 4, CX + rx - 3, ny + 2], 25, 155, fill=P['collar_edge'], width=2)
    d.arc([CX - rx + 3, ny - 5, CX + rx - 3, ny + 1], 25, 155, fill=P['collar'], width=2)
    d.rectangle([CX + 1, ny + 1, CX + 2, ny + 2], fill=P['ring'])

    if box:
        _box(d, W - 8, GROUND - 9, broken=(box == 'broken'))
    for i in range(lines):
        y0 = cy - 4 + i * 6
        d.line([(0, y0), (3 + (i % 2) * 2, y0)], fill=P['speed'])
    for i in range(waves):
        r = 4 + i * 3
        d.arc([fx + 6 - r, top - 2 - r, fx + 6 + r, top - 2 + r], -70, 30, fill=P['wave'], width=1)
    if stars:
        for sx, sy in ((CX - 6, 1), (CX + 8, 2)):
            d.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['star'])
    return outlined(im, P['outline'])


def animations():
    """nombre -> (cuadros, fps): las cinco del contrato más `howl` y `bite` (su poder: el mordisco que rompe cajas)."""
    # Pasitos muy cortos y muy seguidos: botecitos con las orejas al viento y el ceño puesto
    run = [
        monster(dy=1, squash=1, feet=(0, 2), ears='back', arms='out'),
        monster(dy=-1, feet=(1, 1), ears='back', arms='down'),
        monster(dy=1, squash=1, feet=(2, 0), ears='back', arms='out'),
        monster(dy=-1, feet=(1, 1), ears='back', arms='down'),
    ]
    # No le da miedo nada: se agacha con el ceño, sube con los ojazos abiertos y cae decidida
    jump = [
        monster(dy=2, squash=2, ears='back', eyes='open', mouth='grr'),
        monster(dy=-3, feet=(4, 4), arms='up', ears='up', eyes='wide', brows='up', mouth='open'),
        monster(dy=-1, feet=(2, 1), arms='out', ears='up', mouth='grr'),
    ]
    hurt = [
        monster(dy=1, squash=1, eyes='x', brows='sad', mouth='flat', ears='droop', stars=True),
        monster(dy=1, squash=1, eyes='x', brows='sad', mouth='flat', ears='droop', stars=True, feet=(1, 0)),
    ]
    # Vigila con el ceño fruncido; las orejas se mueven
    idle = [
        monster(),
        monster(dy=1, eyes='closed', ears='back'),
    ]
    # Contenta se le olvida ser feroz
    happy = [
        monster(dy=-2, eyes='happy', brows='none', mouth='smile', feet=(2, 2), arms='up'),
        monster(eyes='happy', brows='none', mouth='smile', arms='out'),
    ]
    howl = [
        monster(look_up=True, eyes='closed', brows='none', mouth='howl', arms='out', ears='back'),
        monster(dy=-1, look_up=True, eyes='closed', brows='none', mouth='howl', arms='out', ears='back', waves=1),
        monster(dy=-1, look_up=True, eyes='closed', brows='none', mouth='howl', arms='out', ears='back', waves=2),
    ]
    # Su poder: la bocaza abierta ante la cajita y, ¡ñam!, astillas
    bite = [
        monster(lean=1, mouth='chomp', eyes='wide', brows='mad', ears='back', arms='out', box='whole'),
        monster(dy=1, squash=1, lean=2, mouth='bit', eyes='closed', brows='mad', ears='up', arms='out', box='broken'),
    ]
    return {'run': (run, 14), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'bite': (bite, 6)}


def portrait():
    """Retrato de 32×32: la bolita con las orejas gigantes, la cara canosa, los ojazos, el ceño, la boca de piraña y el collar."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    _ear(d, (3, 15), (11, 9), (1, 0))
    _ear(d, (19, 9), (27, 15), (29, 0))
    clip = Image.new('L', im.size, 0)
    ImageDraw.Draw(clip).ellipse([2, 7, 28, 30], fill=255)
    _ell(d, 15, 19, 13, 11, P['fawn_dark'])
    _ell(d, 15, 18, 13, 11, P['fawn'])
    _paint(im, clip, P['gray'], lambda m: m.ellipse([4, 12, 26, 30], fill=255))
    _paint(im, clip, P['fawn'], lambda m: m.polygon([(13, 11), (17, 11), (15, 16)], fill=255))
    _eye(d, 10, 17, 'open')
    _eye(d, 20, 17, 'open')
    _brows(d, 15, 12, 'mad')
    _mouth(d, 15, 22, 'grr')
    d.arc([5, 19, 25, 29], 25, 155, fill=P['collar_edge'], width=3)
    d.arc([5, 18, 25, 28], 25, 155, fill=P['collar'], width=2)
    d.rectangle([15, 28, 16, 29], fill=P['ring'])
    return outlined(im, P['outline'])
