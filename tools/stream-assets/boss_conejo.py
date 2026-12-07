"""
Jefe de la zona 2 (las praderas): el **Conejo**, plan Blitz (3 min). Ficha: `docs/personajes/jefes/conejo.md`.

Un conejo-monstruo blanco y saltarín, como su cara del mapa de papel: su exageración son las **orejas larguísimas** (más altas
que la cabeza y el cuerpo juntos; la de delante dobla la punta), y su giro de monstruo, unos **cuernitos de jackalope**
romos entre las orejas. Patas traseras enormes. Tira **zanahorias**. La pista del panadero: un **delantal** azul con un
bolsillo del que asoma un batidor.
"""
from PIL import ImageDraw

import boss_kit as bk
import monster_kit as mk
from monster_kit import ell, fluff
from pixel import C, layer

META = {'id': 'conejo', 'animal': 'conejo', 'name': 'Conejo', 'zone': 2, 'plan': 'Blitz', 'minutes': 3,
        'cell': (92, 88), 'throws': 'zanahorias',
        'notes': 'conejo-monstruo blanco de orejas larguísimas, cuernitos de jackalope romos, patas enormes; delantal azul'}

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

P = dict(
    coat=C('#f4f0ea'), coat_mid=C('#fffaf4'), coat_dark=C('#c4b8b4'),
    cream=C('#f8d8d0'), cream_shade=C('#dcb4ac'), tooth=C('#fffaf0'),
    ear_in=C('#ff9cc0'), ear_in_dk=C('#e07aa0'), antler=C('#c8956a'), antler_hi=C('#ecd0a4'),
    pupil=C('#3a1a24'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), outline=bk.LINE, blush=C('#f4f0ea'),
    mask=C('#2e2a3a'), lid=C('#2e2a3a'),
    nose=C('#ff7aa8'), mouth=C('#8a4a5a'), tongue=C('#ff8f78'), whisker=C('#a89c98'),
    apron=C('#6fa8e0'), apron_dk=C('#4a7cb8'), apron_hi=C('#a8d0f4'), whisk=C('#d8dce4'),
    carrot=C('#ff8a2b'), carrot_dk=C('#c8601a'), leaf=C('#5cbc4a'), leaf_dk=C('#3a8a30'),
    star=C('#ffd24a'), pad=C('#ff9cc0'), sweat=C('#9fd8ff'),
)

ARM_L = 18
RELEASE = bk.RELEASE


def projectile(phase=0):
    """Zanahoria de 13×9 en diagonal, con sus hojas (`phase` 1: gira, la punta abajo)."""
    im = layer(13, 9)
    d = ImageDraw.Draw(im)
    if phase == 0:
        d.polygon([(3, 2), (7, 2), (12, 7), (11, 8), (3, 5)], fill=P['carrot'])
        d.point([(6, 4), (9, 6)], fill=P['carrot_dk'])
        d.line([(0, 1), (3, 3)], fill=P['leaf'], width=2)
        d.line([(1, 4), (3, 4)], fill=P['leaf_dk'])
    else:
        d.polygon([(3, 6), (7, 6), (12, 1), (11, 0), (3, 3)], fill=P['carrot'])
        d.point([(6, 4), (9, 2)], fill=P['carrot_dk'])
        d.line([(0, 7), (3, 5)], fill=P['leaf'], width=2)
        d.line([(1, 4), (3, 4)], fill=P['leaf_dk'])
    return bk.finish(im, P)


def _ears(d, cx, cy, k=1.0, perk=0, flop=0):
    """Las orejas larguísimas: la de atrás recta, la de delante dobla la punta hacia delante. `perk` las sube."""
    s = lambda v: round(v * k)
    far = [(cx - s(6), cy - s(8), s(5)), (cx - s(9), cy - s(21) - perk, s(6)), (cx - s(11), cy - s(33) - perk, s(5)),
           (cx - s(11), cy - s(38) - perk, s(3))]
    near = [(cx + s(4), cy - s(9), s(5)), (cx + s(6), cy - s(22) - perk, s(6)), (cx + s(8), cy - s(32) - perk, s(5)),
            (cx + s(13) + flop, cy - s(37) - perk + flop, s(4)), (cx + s(17) + flop, cy - s(35) - perk + flop * 2, s(3))]
    for ear in (far, near):
        bk.tube(d, ear, P['coat_dark'], P['coat'])
        inner = [(x, y, max(1, r - s(3))) for x, y, r in ear[1:-1]]
        bk.tube(d, inner, P['ear_in_dk'], P['ear_in'], rim=0)


def _antlers(d, cx, cy, k=1.0):
    """Astas de jackalope por fuera de las orejas: rama de 7 px hacia fuera y arriba con una ramita; puntas romas."""
    s = lambda v: round(v * k)
    for side in (-1, 1):
        bx = cx + side * s(11)
        top = (bx + side * s(5), cy - s(8))
        d.line([(bx, cy + s(2)), top], fill=P['outline'], width=max(3, s(3)) + 1)
        d.line([(bx + side * s(2), cy - s(2)), (bx + side * s(7), cy - s(3))], fill=P['outline'], width=4)
        d.line([(bx, cy + s(2)), top], fill=P['antler'], width=max(2, s(2)))
        d.line([(bx + side * s(2), cy - s(2)), (bx + side * s(7), cy - s(3))], fill=P['antler'], width=2)
        ell(d, top[0], top[1], 1, 1, P['antler_hi'])
        ell(d, bx + side * s(7), cy - s(3), 1, 1, P['antler_hi'])


def _mask(d, cx, cy, k=1.0):
    """El antifaz de bandido, sobre los ojos, con las dos cintas anudadas atrás."""
    s = lambda v: round(v * k)
    d.rounded_rectangle([cx - s(14), cy - s(6) - 1, cx + s(13), cy + s(3)], radius=max(2, s(4)), fill=P['mask'])
    for dy in (0, s(3)):
        d.line([(cx - s(14), cy - s(2)), (cx - s(19), cy + dy)], fill=P['mask'], width=2)


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', rim=False, perk=0, flop=0):
    """Cabeza blanca y redonda con las orejas largas, los cuernitos, ojos grandes, nariz rosa, bigotes y dos paletas."""
    s = lambda v: round(v * k)
    _ears(d, cx, cy, k, perk, flop)
    if rim:
        fluff(d, cx, cy, s(15) + 1, s(13) + 1, P['outline'], r=2, n=22)
    fluff(d, cx, cy, s(15), s(13), P['coat'], r=2, n=22)
    _antlers(d, cx, cy - s(8), k)
    ell(d, cx - s(3), cy - s(8), s(6), s(2), P['coat_mid'])
    ell(d, cx + s(1), cy + s(6), s(9), s(5), P['coat_mid'])
    _mask(d, cx, cy, k)
    bk.eye_pair(d, P, (cx - s(11), cy - s(5), s(7), s(8)), (cx + s(3), cy - s(6), s(8), s(9)), eyes)
    nx, ny = cx, cy + s(3)
    d.rectangle([nx - 1, ny, nx + 1, ny + 1], fill=P['nose'])
    for side in (-1, 1):                                    # bigotes
        d.line([(nx + side * s(6), ny + 2), (nx + side * s(13), ny + 1)], fill=P['whisker'])
        d.line([(nx + side * s(6), ny + 4), (nx + side * s(12), ny + 5)], fill=P['whisker'])
    my = ny + 2
    if mouth in ('open', 'hurt'):
        ell(d, nx, my + s(3), s(3), s(3) if mouth == 'open' else s(2), P['mouth'])
        d.rectangle([nx - 1, my + 1, nx + 1, my + 2], fill=P['tooth'])
        if mouth == 'open':
            ell(d, nx, my + s(5), s(2), 1, P['tongue'])
    else:
        d.line([(nx, my), (nx, my + 1)], fill=P['mouth'])
        d.line([(nx - s(4), my + 1), (nx - 1, my + 2), (nx + 1, my + 2), (nx + s(4), my + (2 if mouth == 'dizzy' else 1))], fill=P['mouth'])
        d.rectangle([nx - 1, my + 3, nx + 1, my + 4 + (1 if mouth == 'grin' else 0)], fill=P['tooth'])


def _apron(d, cx, top, bottom):
    """El delantal azul: peto con bolsillo y el batidor que asoma, las tiras al cuello y el lazo a un lado."""
    d.line([(cx - 8, top), (cx - 4, top - 8)], fill=P['apron_dk'], width=2)
    d.line([(cx + 8, top), (cx + 4, top - 8)], fill=P['apron_dk'], width=2)
    ell(d, cx - 13, top + 12, 3, 2, P['apron'])
    d.line([(cx - 15, top + 13), (cx - 17, top + 17)], fill=P['apron_dk'], width=2)
    d.rounded_rectangle([cx - 10, top, cx + 10, bottom], radius=3, fill=P['apron_dk'])
    d.rounded_rectangle([cx - 9, top + 1, cx + 9, bottom - 1], radius=3, fill=P['apron'])
    d.line([(cx - 8, top + 2), (cx - 8, bottom - 3)], fill=P['apron_hi'])
    d.rectangle([cx - 5, bottom - 10, cx + 5, bottom - 4], fill=P['apron_dk'])
    d.rectangle([cx - 4, bottom - 9, cx + 4, bottom - 5], fill=P['apron'])
    # batidor en el bolsillo
    d.line([(cx + 2, bottom - 10), (cx + 3, bottom - 15)], fill=P['whisk'], width=1)
    ell(d, cx + 3, bottom - 17, 2, 3, P['whisk'])
    ell(d, cx + 3, bottom - 17, 1, 2, P['apron'])


def _head_at(dy=0, phase=0, sit=False, near='rest', eyes='open', mouth='smile', **_pose):
    """Dónde y cómo va la cabeza en un cuadro con esa pose."""
    dy += 6 if sit else 0
    return (52, 45 + dy + (1 if phase else 0)), dict(eyes=eyes, mouth=mouth, perk=1 if (near in ('windup', 'release')) else (0 if not sit else -4), flop=2 if sit or eyes == 'x' else 0)


def head_box(**pose):
    (hx, hy), kw = _head_at(**pose)
    return bk.head_box(head, (W, H), hx, hy, **kw)


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False, phase=0):
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    (hx, hy), hkw = _head_at(dy, phase, sit, near, eyes, mouth)
    if sit:
        dy += 6
    by = 65 + dy
    far_sh = (58, by - 8)
    near_sh = (42, by - 6)
    far_f = bk.fist(far_sh, bk.FAR, far, ARM_L)
    near_f = bk.fist(near_sh, bk.NEAR, near, ARM_L)

    # pompón de cola y pata de atrás (enorme, larga)
    fluff(d, 25, by + 4, 6, 6, P['coat_dark'], r=2, n=12)
    fluff(d, 25, by + 3, 5, 5, P['coat_mid'], r=2, n=12)
    if not sit:
        bk.paw(d, P, 31, GROUND, far=True, w=10, h=6, col=P['coat_dark'])
    fluff(d, 44, by, 17, 17 - squash, P['coat_dark'], r=2, n=24)
    fluff(d, 44, by - 1, 16, 16 - squash, P['coat'], r=2, n=24)
    # muslo de la pata trasera (el conejo sentado)
    ell(d, 36, by + 9, 9, 8, P['coat_mid'])
    _apron(d, 48, by - 12, by + 13 - squash)
    mk.arm(d, P, far_sh, far_f, True)
    head(d, hx, hy, **hkw)
    if sit:
        bk.sole(d, P, 60, GROUND - 6, 6)
        bk.sole(d, P, 74, GROUND - 7, 6)
    else:
        bk.paw(d, P, 58, GROUND, w=11, h=6, col=P['coat_mid'])
        d.rectangle([62, GROUND - 2, 67, GROUND - 1], fill=P['pad'])
    mk.arm(d, P, near_sh, near_f, False)
    if hold:
        bk.paste_proj(im, projectile(1), near_f[0] - 2, near_f[1] - 9)
    fly = near_sh[1] + 2
    if proj == 1:
        bk.paste_proj(im, projectile(0), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(0), W - 8, fly)
    d = ImageDraw.Draw(im)
    if stars in (1, 2):
        bk.stars(d, P, stars, (hx, 26 + dy), spread=22)
    elif stars == 3:
        bk.stars(d, P, 3, (hx + 1, 24 + dy), phase=phase * 3, spread=15)
    if eyes == 'x':
        bk.sweat(d, P, hx + 17, hy - 8)
    out = bk.finish(im, P)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 14, P['apron_hi'])
    return out


def animations():
    return bk.animations(frame)


def portrait():
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    fluff(d, 23, 44, 15, 7, P['coat'], r=2, n=18)
    d.rounded_rectangle([15, 39, 31, 46], radius=2, fill=P['apron'])
    head(d, 22, 34, k=0.84, rim=True)
    return bk.finish(im, P)


def emblem_large():
    im = layer(40, 46)
    d = ImageDraw.Draw(im)
    head(d, 20, 33, k=0.72, rim=True)          # orejas enteras arriba y barbilla redonda abajo
    return bk.finish(im, P)


def emblem_small():
    import map_paper
    return map_paper.face_conejo()
