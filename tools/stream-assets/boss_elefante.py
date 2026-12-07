"""
Jefe de la zona 5 (la sabana seca): el **Elefante**, plan Rápida+ (20 min). Ficha: `docs/personajes/jefes/elefante.md`.

Un elefante-monstruo gris, redondo y enorme (el más grande de los jefes), como su cara del mapa de papel. Su exageración son
las **orejazas** (más grandes que la cabeza; se abanica con ellas). Su giro de monstruo: **mechones de lana** en la coronilla
y el lomo, como un mamut de peluche. Trompa con la punta enroscada y colmillitos romos. Tira **bolas de masa** enharinadas
(la pista del panadero).
"""
from PIL import ImageDraw

import boss_kit as bk
import monster_kit as mk
from monster_kit import ell, fluff
from pixel import C, layer

META = {'id': 'elefante', 'animal': 'elefante', 'name': 'Elefante', 'zone': 5, 'plan': 'Rápida+', 'minutes': 20,
        'cell': (112, 84), 'throws': 'bolas de masa',
        'notes': 'elefante-monstruo gris de orejazas, trompa enroscada, mechones de lana de mamut; tira bolas de masa enharinadas'}

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

P = dict(
    coat=C('#a4aab4'), coat_mid=C('#bcc2cc'), coat_dark=C('#7a808c'),
    cream=C('#dde0e6'), cream_shade=C('#b8bcc6'), tooth=C('#fffaf0'), tusk=C('#fff6e4'),
    ear_in=C('#e8b0b8'), ear_in_dk=C('#c88c98'), wool=C('#b89a7c'), wool_hi=C('#dcc4a4'),
    pupil=C('#2a1a24'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), outline=bk.LINE, blush=C('#a4aab4'),
    cap=C('#f4f6fb'), cap_dk=C('#c9d2e0'), visor=C('#24304a'), anchor=C('#e6b84a'),
    water=C('#5aaef0'), water_dk=C('#2a6ab8'), water_hi=C('#dff3ff'),
    mouth=C('#5a2a34'), tongue=C('#ff8f9a'), nail=C('#f4ecdc'),
    dough=C('#f6ead2'), dough_dk=C('#d8c49c'), flour=C('#ffffff'),
    star=C('#ffd24a'), pad=C('#c8a8b0'), sweat=C('#9fd8ff'),
)

ARM_L = 18
RELEASE = bk.RELEASE


def projectile(phase=0):
    """Una bola de agua de 12×12 (lo que echa por la trompa): azul, con su brillo que cambia de lado al temblar."""
    im = layer(12, 12)
    d = ImageDraw.Draw(im)
    ell(d, 6, 6, 5, 5, P['water_dk'])
    ell(d, 6, 6, 4, 4, P['water'])
    hx = 4 if phase == 0 else 7
    ell(d, hx, 4, 1, 1, P['water_hi'])
    d.point([(9 if phase == 0 else 3, 8)], fill=P['water_hi'])
    return bk.finish(im, P)


def _captain_cap(d, cx, base, k=1.0):
    """La gorra de capitán (la bañera es su barco): copa blanca, cinta oscura, la visera hacia delante y un ancla dorada."""
    s = lambda v: round(v * k)
    d.chord([cx - s(11), base - s(9), cx + s(11), base + s(5)], 180, 360, fill=P['cap'])
    d.line([(cx - s(8), base - s(4)), (cx + s(4), base - s(6))], fill=P['cap_dk'])
    d.rectangle([cx - s(11), base - 1, cx + s(11), base + 1], fill=P['visor'])
    d.polygon([(cx + s(4), base + 1), (cx + s(15), base + 1), (cx + s(12), base + s(3)), (cx + s(4), base + s(3))], fill=P['visor'])
    ax, ay = cx + s(1), base - s(4)
    d.line([(ax, ay - 2), (ax, ay + 1)], fill=P['anchor'])
    d.line([(ax - 1, ay + 1), (ax + 1, ay + 1)], fill=P['anchor'])
    d.point([(ax - 1, ay - 1), (ax + 1, ay - 1)], fill=P['anchor'])


def _ear(d, cx, cy, k=1.0, flap=0):
    """La orejaza, a un lado de la cabeza: gris con el interior rosado (más ancha si se abanica)."""
    s = lambda v: round(v * k)
    rx, ry = s(11) + flap, s(17)
    ell(d, cx, cy, rx + 1, ry + 1, P['coat_dark'])
    ell(d, cx, cy, rx, ry, P['coat'])
    ell(d, cx + s(2), cy + s(1), rx - s(4), ry - s(5), P['ear_in'])
    ell(d, cx + s(4), cy + s(3), max(1, rx - s(9)), max(1, ry - s(10)), P['ear_in_dk'])


def _wool(d, x, y, k=1.0):
    """Un mechón de lana rizada (el giro de mamut)."""
    s = lambda v: round(v * k)
    for dx, dy in ((-s(4), 0), (0, -s(2)), (s(4), 0), (-s(2), s(2)), (s(2), s(2))):
        ell(d, x + dx, y + dy, s(3), s(3), P['wool'])
    for dx, dy in ((-s(4), -1), (0, -s(3)), (s(4), -1)):
        d.point([(x + dx, y + dy)], fill=P['wool_hi'])


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', rim=False, flap=0, trunk_up=0):
    """Cabeza redonda con la orejaza por delante del lado izquierdo (tapa un tercio de la cabeza), el mechón de lana, ojos
    grandes, colmillitos romos y la trompa larga que se enrosca hacia arriba."""
    s = lambda v: round(v * k)
    # la otra oreja asoma por detrás, arriba a la derecha
    ell(d, cx + s(9), cy - s(9), s(6) + 1, s(6) + 1, P['coat_dark'])
    ell(d, cx + s(9), cy - s(9), s(6), s(6), P['coat'])
    if rim:
        ell(d, cx, cy, s(14) + 1, s(13) + 1, P['outline'])
    ell(d, cx, cy, s(14), s(13), P['coat'])
    ell(d, cx + s(2), cy - s(8), s(6), s(2), P['coat_mid'])
    _wool(d, cx + s(1), cy - s(13), k)
    _captain_cap(d, cx + s(1), cy - s(10), k)
    # trompa larga: baja desde la cara y la punta se enrosca hacia arriba (más alta si barrita)
    trunk = [(cx + s(6), cy + s(3), s(5)), (cx + s(10), cy + s(11), s(4)), (cx + s(15), cy + s(16) - trunk_up, s(3)),
             (cx + s(20), cy + s(14) - trunk_up * 2, s(3)), (cx + s(22), cy + s(9) - trunk_up * 2, s(2)),
             (cx + s(20), cy + s(6) - trunk_up * 2, 1)]
    bk.tube(d, trunk, P['coat_dark'], P['coat'], P['coat_mid'], light=(0.0, -0.5))
    for i in range(1, 4):
        x, y, _r = trunk[i]
        d.point([(round(x) - 1, round(y)), (round(x) + 1, round(y))], fill=P['coat_dark'])
    # colmillitos romos a los lados de la trompa
    for tx in (cx + s(1), cx + s(12)):
        ell(d, tx, cy + s(9), 1, s(2), P['tusk'])
    bk.eye_pair(d, P, (cx - s(2), cy - s(6), s(6), s(8)), (cx + s(6), cy - s(7), s(7), s(9)), eyes)
    ell(d, cx + s(13), cy + s(2), s(2), 1, P['blush'])
    # la orejaza, por delante del lado izquierdo de la cabeza
    _ear(d, cx - s(17), cy + s(2), k, flap)
    mx, my = cx + s(5), cy + s(10)
    if mouth in ('open', 'hurt'):
        ell(d, mx, my, s(3), s(3) if mouth == 'open' else s(2), P['mouth'])
        if mouth == 'open':
            ell(d, mx, my + 1, s(2), 1, P['tongue'])
    elif mouth == 'dizzy':
        d.line([(mx - s(4), my), (mx - s(2), my - 1), (mx, my + 1)], fill=P['mouth'])
    else:
        d.line([(mx - s(5), my - 1), (mx - s(3), my + 1), (mx, my + 1)], fill=P['mouth'])


def _foot(d, x, far=False):
    """Pata de elefante: una columna con tres uñas claras."""
    c = P['coat_dark'] if far else P['coat_mid']
    d.rounded_rectangle([x - 8, GROUND - 9, x + 8, GROUND], radius=3, fill=c)
    for nx in (x - 5, x, x + 5):
        d.rectangle([nx - 1, GROUND - 2, nx + 1, GROUND - 1], fill=P['nail'])


def _head_at(dy=0, phase=0, sit=False, near='rest', eyes='open', mouth='smile', **_pose):
    """Dónde y cómo va la cabeza en un cuadro con esa pose."""
    dy += 6 if sit else 0
    return (72, 32 + dy + (1 if phase else 0)), dict(eyes=eyes, mouth=mouth, flap=2 if phase else 0, trunk_up=3 if mouth in ('open', 'grin') else 0)


def head_box(**pose):
    (hx, hy), kw = _head_at(**pose)
    return bk.head_box(head, (W, H), hx, hy, **kw)


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False, phase=0):
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    (hx, hy), hkw = _head_at(dy, phase, sit, near, eyes, mouth)
    if sit:
        dy += 6
    by = 56 + dy
    # colita con su pompón de lana
    d.line([(26, by + 2), (19, by + 8)], fill=P['coat_dark'], width=3)
    _wool(d, 18, by + 10, 0.7)
    far_sh = (74, by - 4)
    near_sh = (56, by - 2)
    far_f = bk.fist(far_sh, bk.FAR, far, ARM_L)
    near_f = bk.fist(near_sh, bk.NEAR, near, ARM_L)
    if not sit:
        _foot(d, 40, far=True)
    fluff(d, 50, by, 26, 23 - squash, P['coat_dark'], r=2, n=30)
    ell(d, 50, by - 1, 25, 22 - squash, P['coat'])
    ell(d, 40, by - 15, 12, 4, P['coat_mid'])
    ell(d, 56, by + 7, 15, 12 - squash, P['cream_shade'])
    mk.arm(d, P, far_sh, far_f, True)
    head(d, hx, hy, **hkw)
    if sit:
        for sx, sy in ((66, GROUND - 6), (82, GROUND - 7)):
            ell(d, sx, sy, 7, 7, P['cream'])
            for nx in (sx - 4, sx, sx + 4):
                ell(d, nx, sy - 5, 1, 1, P['nail'])
            ell(d, sx, sy + 1, 4, 3, P['pad'])
    else:
        _foot(d, 62)
    mk.arm(d, P, near_sh, near_f, False)
    if hold:
        bk.paste_proj(im, projectile(0), near_f[0], near_f[1] - 10)
    fly = near_sh[1] + 2
    if proj == 1:
        bk.paste_proj(im, projectile(1), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(0), W - 8, fly)
    d = ImageDraw.Draw(im)
    if stars in (1, 2):
        bk.stars(d, P, stars, (hx, 12 + dy), spread=24)
    elif stars == 3:
        bk.stars(d, P, 3, (hx, 12 + dy), phase=phase * 3, spread=17)
    if eyes == 'x':
        bk.sweat(d, P, hx + 20, hy - 12)
    out = bk.finish(im, P)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 14, P['dough'])
    return out


def animations():
    return bk.animations(frame)


def portrait():
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    ell(d, 22, 46, 17, 8, P['coat'])
    head(d, 24, 22, k=1.0, rim=True)
    return bk.finish(im, P)


def emblem_large():
    im = layer(46, 40)
    d = ImageDraw.Draw(im)
    head(d, 24, 20, k=0.8, rim=True)          # la oreja (más atrás desde r3) cabe entera
    return bk.finish(im, P)


def emblem_small():
    import map_paper
    return map_paper.face_elefante()
