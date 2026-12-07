"""
Jefa de la zona 6 (la costa, el pantano y la laguna): la **Tortuga**, plan Clásica (30 min). Ficha: `docs/personajes/jefes/tortuga.md`.

Una tortuga-monstruo verde, sabia y tranquila, de pie sobre dos patas cortas, como su cara del mapa de papel. Su exageración
es el **caparazón enorme** (más grande que todo lo demás); su giro, que el caparazón es una **galleta de damero** (vainilla y
chocolate, como las galletas del rastro: la pista del panadero) y que lleva **gafas redondas** de lectora y cejitas tranquilas. Tira **conchas** (el pan dulce con forma de concha de mar).
"""
from PIL import ImageDraw

import boss_kit as bk
import monster_kit as mk
from monster_kit import ell
from pixel import C, layer

META = {'id': 'tortuga', 'animal': 'tortuga', 'name': 'Tortuga', 'zone': 6, 'plan': 'Clásica', 'minutes': 30,
        'cell': (112, 76), 'throws': 'conchas (pan dulce)',
        'notes': 'tortuga-monstruo verde con gafas redondas, caparazón enorme de galleta de damero; tira conchas'}

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

P = dict(
    coat=C('#7cc05a'), coat_mid=C('#9ad478'), coat_dark=C('#4e8a38'),
    cream=C('#e8e4a0'), cream_shade=C('#c8c080'), tooth=C('#fffaf0'),
    plastron=C('#ecdc94'), plastron_dk=C('#c8b468'),
    van=C('#f6e2b4'), van_dk=C('#e0c48c'), choc=C('#7a4628'), choc_hi=C('#94603a'), rim=C('#5a3220'), rim_hi=C('#a8743e'),
    glasses=C('#d8a83a'), lens=C('#e8f4f4'),
    pupil=C('#2a1a14'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), outline=bk.LINE, blush=C('#7cc05a'),
    helmet=C('#e0483c'), helmet_dk=C('#a82a24'), helmet_hi=C('#ff8a7a'), stripe=C('#fff4e4'), visor=C('#2e3a4a'),
    shell_g=C('#3f8f3a'), shell_hi=C('#7cc46a'), shell_rim=C('#c9b56a'),
    mouth=C('#5a2a24'), tongue=C('#ff8f78'),
    concha=C('#e0a860'), concha_dk=C('#b87a3a'), sugar=C('#ffe6ee'), sugar_dk=C('#e8b8c8'),
    star=C('#ffd24a'), pad=C('#c8c080'), sweat=C('#9fd8ff'),
)

ARM_L = 16
RELEASE = bk.RELEASE


def projectile(phase=0):
    """Un caparazón verde de 12×10 (lo que lanza), con sus placas claras que giran."""
    im = layer(12, 10)
    d = ImageDraw.Draw(im)
    d.chord([1, 1, 11, 17], 180, 360, fill=P['shell_g'])
    d.line([(1, 8), (10, 8)], fill=P['shell_rim'])
    for x, y in (((3, 5), (6, 3)) if phase == 0 else ((5, 3), (8, 5))):
        d.rectangle([x, y, x + 1, y + 1], fill=P['shell_hi'])
    return bk.finish(im, P)


def shell(d, cx, base, rx, ry):
    """El caparazón: una cúpula de galleta de damero (vainilla y chocolate) con su canto dorado, centrada en `cx` y con la
    base en la fila `base`."""
    top = base - ry
    # máscara de la cúpula
    d.pieslice([cx - rx - 1, top - 1, cx + rx + 1, base + ry + 1], 180, 360, fill=P['rim'])
    sq = 6
    for y in range(top, base + 1):
        for x in range(cx - rx, cx + rx + 1):
            if ((x - cx) / rx) ** 2 + ((y - base) / ry) ** 2 <= 0.86:
                light = ((x - cx + 100 * sq) // sq + (y - top) // sq) % 2 == 0
                d.point([(x, y)], fill=P['van'] if light else P['choc'])
    # brillo en el lado de la luz y canto abajo
    d.arc([cx - rx + 3, top + 3, cx + rx - 3, base + ry - 3], 200, 250, fill=P['rim_hi'], width=1)
    d.rounded_rectangle([cx - rx - 1, base - 2, cx + rx + 1, base + 2], radius=2, fill=P['rim'])
    d.line([(cx - rx + 1, base - 1), (cx + rx - 1, base - 1)], fill=P['rim_hi'])


def _helmet(d, cx, cy, k=1.0):
    """El casco de carreras (pilota la patineta con cohetes): cúpula roja con una franja blanca y las gafas subidas."""
    s = lambda v: round(v * k)
    edge = cy - s(5)
    d.chord([cx - s(13), cy - s(15), cx + s(13), edge + (edge - (cy - s(15)))], 180, 360, fill=P['helmet'])
    d.line([(cx - s(12), edge), (cx + s(12), edge)], fill=P['helmet_dk'], width=2)
    d.line([(cx - s(4), cy - s(14)), (cx - s(5), edge - 1)], fill=P['stripe'], width=max(1, s(2)))
    d.line([(cx - s(8), cy - s(11)), (cx - s(6), cy - s(13))], fill=P['helmet_hi'])
    for gx in (s(3), s(9)):
        ell(d, cx + gx, cy - s(10), s(2) + 1, s(2), P['outline'])
        ell(d, cx + gx, cy - s(10), s(2), max(1, s(2) - 1), P['visor'])


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', rim=False, neck=True):
    """Cabeza verde y redonda con gafas redondas, cejitas tranquilas y una sonrisa de oreja a oreja."""
    s = lambda v: round(v * k)
    if rim:
        ell(d, cx, cy, s(12) + 1, s(11) + 1, P['outline'])
    ell(d, cx, cy, s(12), s(11), P['coat'])
    ell(d, cx - s(2), cy - s(7), s(6), s(2), P['coat_mid'])
    for x in (cx - s(9), cx - s(6), cx + s(6)):
        d.point([(x, cy - s(3))], fill=P['coat_dark'])           # pequitas de piel de tortuga
    le, re = (cx - s(7), cy - s(4), s(6), s(7)), (cx + s(2), cy - s(5), s(7), s(8))
    _helmet(d, cx, cy, k)
    bk.eye_pair(d, P, le, re, eyes)
    ell(d, cx - s(9), cy + s(5), s(2), 1, P['blush'])
    ell(d, cx + s(10), cy + s(4), s(2), 1, P['blush'])
    mx, my = cx + s(2), cy + s(6)
    if mouth in ('open', 'hurt'):
        ell(d, mx, my + 1, s(4), s(3) if mouth == 'open' else s(2), P['mouth'])
        if mouth == 'open':
            ell(d, mx, my + s(2), s(2), 1, P['tongue'])
        else:
            d.point([(mx, my + 2), (mx + 1, my + 2)], fill=P['tongue'])
    elif mouth == 'dizzy':
        d.line([(mx - s(5), my), (mx - s(2), my - 1), (mx + 1, my + 1), (mx + s(4), my - 1)], fill=P['mouth'])
    else:
        d.line([(mx - s(7), my - 1), (mx - s(3), my + 1), (mx + s(3), my + 1), (mx + s(7), my - 1)], fill=P['mouth'])


def _foot(d, x, far=False):
    c = P['coat_dark'] if far else P['coat']
    d.rounded_rectangle([x - 7, GROUND - 8, x + 7, GROUND], radius=3, fill=c)
    for tx in (x - 3, x + 3):
        d.line([(tx, GROUND - 3), (tx, GROUND - 1)], fill=P['coat_dark'] if not far else P['outline'])


def _head_at(dy=0, phase=0, sit=False, near='rest', eyes='open', mouth='smile', **_pose):
    """Dónde y cómo va la cabeza en un cuadro con esa pose."""
    dy += 6 if sit else 0
    return (80, 26 + dy + (1 if phase else 0)), dict(eyes=eyes, mouth=mouth)


def head_box(**pose):
    (hx, hy), kw = _head_at(**pose)
    return bk.head_box(head, (W, H), hx, hy, **kw)


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False, phase=0):
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    (hx, hy), hkw = _head_at(dy, phase, sit, near, eyes, mouth)
    if sit:
        dy += 6
    base = 56 + dy
    far_sh = (76, base - 12)
    near_sh = (62, base - 10)
    far_f = bk.fist(far_sh, bk.FAR, far, ARM_L)
    near_f = bk.fist(near_sh, bk.NEAR, near, ARM_L)
    # colita
    d.polygon([(22, base + 2), (12, base + 6), (22, base + 8)], fill=P['coat_dark'])
    if not sit:
        _foot(d, 50, far=True)
    # cuerpo y peto
    ell(d, 64, base - 2, 15, 17 - squash, P['coat_dark'])
    ell(d, 64, base - 3, 14, 16 - squash, P['coat'])
    ell(d, 68, base - 1, 9, 13 - squash, P['plastron'])
    for yy in (base - 8, base - 2, base + 4):
        d.line([(61, yy), (75, yy)], fill=P['plastron_dk'])
    mk.arm(d, P, far_sh, far_f, True)
    # cuello y cabeza (sale por delante, arriba)
    bk.tube(d, [(70, base - 14, 7), (hx - 4, hy + 8, 6)], P['coat_dark'], P['coat'])
    # el caparazón, la exageración: tapa la espalda
    shell(d, 40, base + 2 - squash // 2, 30, 30 - squash)
    head(d, hx, hy, **hkw)
    if sit:
        for sx, sy in ((68, GROUND - 5), (82, GROUND - 6)):
            ell(d, sx, sy, 6, 6, P['coat'])
            ell(d, sx, sy + 1, 3, 3, P['cream'])
    else:
        _foot(d, 70)
    mk.arm(d, P, near_sh, near_f, False)
    if hold:
        bk.paste_proj(im, projectile(0), near_f[0], near_f[1] - 9)
    fly = near_sh[1] + 2
    if proj == 1:
        bk.paste_proj(im, projectile(1), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(0), W - 8, fly)
    d = ImageDraw.Draw(im)
    if stars in (1, 2):
        bk.stars(d, P, stars, (hx, 9 + dy), spread=18)
    elif stars == 3:
        bk.stars(d, P, 3, (hx, 9 + dy), phase=phase * 3, spread=14)
    if eyes == 'x':
        bk.sweat(d, P, hx + 15, hy - 8)
    out = bk.finish(im, P)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 14, P['sugar'])
    return out


def animations():
    return bk.animations(frame)


def portrait():
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    shell(d, 16, 45, 16, 18)
    bk.tube(d, [(26, 44, 7), (29, 32, 6)], P['coat_dark'], P['coat'])
    head(d, 29, 22, k=1.2, rim=True)
    return bk.finish(im, P)


def emblem_large():
    im = layer(44, 40)
    d = ImageDraw.Draw(im)
    shell(d, 17, 38, 16, 17)
    bk.tube(d, [(27, 37, 6), (29, 28, 5)], P['coat_dark'], P['coat'])
    head(d, 29, 18, k=1.05, rim=True)
    return bk.finish(im, P)


def emblem_small():
    """El emblema del escudo pequeño (21×19 con contorno): de perfil, la cúpula de galleta de damero (cuadros de 2×2) y la
    cabeza con sus gafas asomando a la derecha; a 1× se lee «tortuga» (de frente, con la cabeza encima, parecía una rana)."""
    im = layer(19, 17)
    d = ImageDraw.Draw(im)
    for fx in (3, 11):                                       # patitas
        d.rectangle([fx - 1, 14, fx + 1, 16], fill=P['coat'])
        d.point([(fx - 1, 16)], fill=P['coat_dark'])
    d.line([(11, 12), (14, 9)], fill=P['coat'], width=3)     # cuello
    ell(d, 15, 6, 4, 4, P['coat'])
    d.point([(13, 3), (14, 3), (15, 2)], fill=P['coat_mid'])
    ell(d, 16, 5, 2, 2, P['glasses'])                         # gafas: aro dorado, ojo grande
    d.rectangle([15, 4, 17, 6], fill=P['eye_white'])
    d.rectangle([16, 4, 17, 6], fill=P['pupil'])
    d.point([(17, 4)], fill=P['shine'])
    d.line([(15, 9), (18, 8)], fill=P['coat_dark'])           # sonrisa
    d.point([(14, 8)], fill=P['blush'])
    cx, base, rx, ry = 7, 13, 8, 8                            # la cúpula de damero
    d.pieslice([cx - rx - 1, base - ry - 1, cx + rx + 1, base + ry + 1], 180, 360, fill=P['rim'])
    for y in range(base - ry, base + 1):
        for x in range(cx - rx, cx + rx + 1):
            if ((x - cx) / rx) ** 2 + ((y - base) / ry) ** 2 <= 0.97:
                d.point([(x, y)], fill=P['van'] if ((x // 2) + (y // 2)) % 2 == 0 else P['choc'])
    d.rectangle([cx - rx - 1, base - 1, cx + rx + 1, base + 1], fill=P['rim'])
    d.line([(cx - rx, base - 1), (cx + rx, base - 1)], fill=P['rim_hi'])
    return bk.finish(im, P)
