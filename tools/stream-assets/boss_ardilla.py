"""
Jefa de la zona 1 (el bosque): la **Ardilla**, plan Bullet (1 min). Ficha: `docs/personajes/jefes/ardilla.md`.

Una ardilla-monstruo redonda y nerviosa, naranja como su cara del mapa de papel: cabeza grande con orejitas de mechón,
paletas blancas y dos **cuernitos romos** (su giro de monstruo). Su exageración es la **cola gigante en «?»**, más alta que
ella, que sube por detrás y se enrolla por encima. Tira **bellotas** muy deprisa (es la del minuto). La pista del panadero:
una **manopla de horno** de cuadros en la mano de lanzar.
"""
from PIL import ImageDraw

import boss_kit as bk
import monster_kit as mk
from monster_kit import ell, fluff
from pixel import C, layer

META = {'id': 'ardilla', 'animal': 'ardilla', 'name': 'Ardilla', 'zone': 1, 'plan': 'Bullet', 'minutes': 1,
        'cell': (100, 84), 'throws': 'bellotas',
        'notes': 'ardilla-monstruo naranja con cuernitos romos, cola gigante en «?», paletas; manopla de horno de cuadros'}

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

P = dict(
    coat=C('#d8742e'), coat_mid=C('#ec9450'), coat_dark=C('#a4521e'),
    cream=C('#f8e6bc'), cream_shade=C('#e0be8a'), tooth=C('#fffaf0'),
    tail=C('#c4642a'), tail_hi=C('#f2a462'), tail_dk=C('#94461a'), tuft=C('#5a2c16'),
    pupil=C('#2a1a14'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), outline=bk.LINE, blush=C('#f8e0b8'),
    goggle_strap=C('#5a3418'), goggle_rim=C('#c9ccd6'), goggle_lens=C('#8fd0f0'),
    nose=C('#7a3424'), mouth=C('#6a2a22'), tongue=C('#ff8f78'),
    mitt=C('#e5483f'), mitt_check=C('#fff4e4'),
    acorn=C('#b8813e'), acorn_hi=C('#e0aa5c'), cap=C('#6e4424'), cap_hi=C('#94643a'),
    star=C('#ffd24a'), pad=C('#f2a0a8'), sweat=C('#9fd8ff'),
)

ARM_L = 20
RELEASE = bk.RELEASE
# Al soltar (`throw[1]`), el puño va más bajo que el estándar: con la boca abierta, a la altura de la cara parecería que se
# come lo que lanza (prueba `test_al_soltar_el_puno_no_llega_a_la_boca`).
NEAR = dict(bk.NEAR, release=(1.0, 0.05))


def projectile(phase=0):
    """Bellota de 10×12: el sombrerito con su rabito y la nuez brillante (gira un poco en `phase` 1)."""
    im = layer(10, 12)
    d = ImageDraw.Draw(im)
    ell(d, 5, 7, 4, 4, P['acorn'])
    ell(d, 4, 6, 1, 2, P['acorn_hi'])
    d.point([(5, 11)], fill=P['cap'])
    d.rounded_rectangle([0, 2, 9, 5], radius=2, fill=P['cap'])
    d.point([(2, 3), (4, 3), (6, 3), (8, 3)], fill=P['cap_hi'])
    d.line([(5, 0), (6, 1)] if phase == 0 else [(4, 0), (5, 1)], fill=P['cap'])
    return mk_outline(im)


def mk_outline(im):
    return bk.finish(im, P)


TAIL = [(36, 67, 7), (26, 60, 9), (18, 48, 10), (15, 36, 11), (19, 24, 10), (28, 15, 9), (40, 10, 8),
        (52, 9, 7), (62, 11, 6), (69, 16, 5), (71, 22, 4), (68, 26, 3)]


def _tail(d, pts, dy=0, droop=0):
    """La cola en «?»: sube por detrás, pasa por encima de la cabeza y la punta se enrolla hacia abajo, delante."""
    pts = [(x, y + dy + (droop if i > 6 else 0), r) for i, (x, y, r) in enumerate(pts)]
    bk.tube(d, pts, P['tail_dk'], P['tail'], P['tail_hi'], light=(-0.3, -0.45))
    # el rizo por dentro: una raya oscura que sigue la curva
    inner = [(x + (6 if i < 4 else 2), y + (2 if i < 4 else 5), 0) for i, (x, y, r) in enumerate(pts[1:-3])]
    path = bk.chain(inner)
    d.point([(round(x), round(y)) for x, y, _r in path], fill=P['tail_dk'])


def _goggles(d, cx, y, k=1.0):
    """Las gafas de aviadora subidas a la frente (conduce la bellotamóvil): correa de cuero y dos cristales con aro de metal."""
    s = lambda v: round(v * k)
    d.line([(cx - s(15), y + s(2)), (cx + s(15), y + s(1))], fill=P['goggle_strap'], width=max(2, s(3)))
    for gx in (-s(5), s(5)):
        ell(d, cx + gx, y, s(4) + 1, s(4) + 1, P['outline'])
        ell(d, cx + gx, y, s(4), s(4), P['goggle_rim'])
        ell(d, cx + gx, y, max(1, s(3) - 1), max(1, s(3) - 1), P['goggle_lens'])
        d.point([(cx + gx - 1, y - 1)], fill=P['shine'])


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', rim=False):
    """Cabeza: bola naranja con orejitas de mechón, cuernitos romos, ojos grandes, mofletes y paletas. `rim` la separa con
    un filo oscuro de lo que tiene detrás (la cola, en el retrato y el escudo)."""
    s = lambda v: round(v * k)
    if rim:
        fluff(d, cx, cy, s(16) + 1, s(14) + 1, P['outline'], r=2, n=22)
    # orejas redondas con mechón oscuro
    for ex in (-9, 8):
        ell(d, cx + s(ex), cy - s(12), s(5), s(6), P['coat_dark'])
        ell(d, cx + s(ex), cy - s(11), s(3), s(4), P['cream_shade'])
        d.line([(cx + s(ex), cy - s(18)), (cx + s(ex) + 1, cy - s(21))], fill=P['tuft'], width=2)
    # cuernitos romos entre las orejas
    for hx, lean in ((-4, -2), (4, 2)):
        bk.horn(d, P, cx + s(hx), cy - s(13), lean, k)
    fluff(d, cx, cy, s(16), s(14), P['coat'], r=2, n=22)
    ell(d, cx - s(4), cy - s(9), s(6), s(2), P['coat_mid'])
    # mofletes y hocico crema
    ell(d, cx - s(9), cy + s(6), s(6), s(5), P['cream'])
    ell(d, cx + s(9), cy + s(6), s(6), s(5), P['cream'])
    ell(d, cx, cy + s(5), s(6), s(5), P['cream'])
    ew, eh = s(8), s(9)
    bk.eye_pair(d, P, (cx - s(11), cy - s(7), ew - 1, eh - 1), (cx + s(2), cy - s(8), ew, eh), eyes)
    _goggles(d, cx, cy - s(15), k)
    # nariz y boca con las paletas
    nx, ny = cx, cy + s(2)
    d.rectangle([nx - 1, ny, nx + 1, ny + 1], fill=P['nose'])
    my = ny + s(4)
    if mouth in ('open', 'hurt'):
        ell(d, nx, my + s(2), s(4), s(3) if mouth == 'open' else s(2), P['mouth'])
        d.rectangle([nx - 2, my, nx + 1, my + s(2)], fill=P['tooth'])
        if mouth == 'open':
            ell(d, nx + 1, my + s(4), s(2), 1, P['tongue'])
    else:
        wob = mouth == 'dizzy'
        d.line([(nx - s(5), my - 1), (nx - s(2), my + (0 if wob else 1)), (nx, my), (nx + s(2), my + 1), (nx + s(5), my - (0 if wob else 1))],
               fill=P['mouth'])
        d.rectangle([nx - 2, my + 1, nx + 1, my + s(3) + (1 if mouth == 'grin' else 0)], fill=P['tooth'])
        d.line([(nx - 1 + (1 if k < 1 else 0), my + 1), (nx - 1 + (1 if k < 1 else 0), my + s(3))], fill=P['cream_shade'])


def _mitt(d, x, y):
    """La manopla de horno: cuadros 2×2 rojo/crema, puño blanco abajo y pulgar al lado (no rabito arriba)."""
    d.rounded_rectangle([x - 6, y - 5, x + 5, y + 6], radius=3, fill=P['outline'])
    d.rounded_rectangle([x - 5, y - 4, x + 4, y + 2], radius=2, fill=P['mitt'])
    for yy in range(y - 4, y + 2, 2):
        for xx in range(x - 5, x + 4, 2):
            if ((xx - x) // 2 + (yy - y) // 2) % 2 == 0:
                d.rectangle([xx, yy, xx + 1, yy + 1], fill=P['mitt_check'])
    d.rectangle([x - 5, y + 3, x + 4, y + 5], fill=P['tooth'])
    d.line([(x - 5, y + 3), (x + 4, y + 3)], fill=P['cream_shade'])
    d.rounded_rectangle([x + 4, y - 3, x + 8, y + 1], radius=1, fill=P['outline'])
    d.rectangle([x + 5, y - 2, x + 7, y], fill=P['mitt'])


def _head_at(dy=0, phase=0, sit=False, eyes='open', mouth='smile', **_pose):
    """Dónde y cómo va la cabeza en un cuadro con esa pose."""
    dy += 5 if sit else 0
    return (62, 34 + dy + (1 if phase else 0)), dict(eyes=eyes, mouth=mouth)


def near_fist(dy=0, sit=False, near='rest', **_pose):
    """Dónde queda el puño de delante (centro, en el lienzo sin contorno) en un cuadro con esa pose."""
    return bk.fist((46, 60 + dy + (5 if sit else 0) - 4), NEAR, near, ARM_L)


def head_box(**pose):
    (hx, hy), kw = _head_at(**pose)
    return bk.head_box(head, (W, H), hx, hy, **kw)


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False, phase=0):
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    (hx, hy), hkw = _head_at(dy, phase, sit, eyes, mouth)
    if sit:
        dy += 5
    by = 60 + dy
    _tail(d, TAIL, dy=max(0, dy // 2) + (3 if sit else 0) + (1 if phase else 0), droop=3 if sit else 0)

    far_sh = (64, by - 6)
    near_sh = (46, by - 4)
    far_f = bk.fist(far_sh, bk.FAR, far, ARM_L)
    near_f = near_fist(dy, False, near)          # `dy` ya lleva lo de sentarse

    # pie de atrás
    if not sit:
        bk.paw(d, P, 46, GROUND, far=True, w=8)
    # cuerpo en pera, barriga crema
    fluff(d, 52, by, 19, 18 - squash, P['coat_dark'], r=2, n=26)
    fluff(d, 52, by - 1, 18, 17 - squash, P['coat'], r=2, n=26)
    ell(d, 57, by + 3, 11, 12 - squash, P['cream'])
    mk.arm(d, P, far_sh, far_f, True)
    # cabeza
    head(d, hx, hy, **hkw)
    # pie de delante / plantas si está sentada
    if sit:
        bk.sole(d, P, 66, GROUND - 6, 6)
        bk.sole(d, P, 80, GROUND - 7, 6)
    else:
        bk.paw(d, P, 62, GROUND, w=9)
    mk.arm(d, P, near_sh, near_f, False)
    _mitt(d, *near_f)
    if hold:
        bk.paste_proj(im, projectile(0), near_f[0], near_f[1] - 10)
        d = ImageDraw.Draw(im)
    fly = near_sh[1] + 2
    if proj == 1:
        bk.paste_proj(im, projectile(1), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(0), W - 7, fly)
    d = ImageDraw.Draw(im)
    if stars in (1, 2):
        bk.stars(d, P, stars, (62, 14 + dy), spread=20)
    elif stars == 3:
        bk.stars(d, P, 3, (62, 12 + dy), phase=phase * 3, spread=16)
    if eyes == 'x':
        bk.sweat(d, P, 80, 26 + dy)
    out = bk.finish(im, P)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 14, P['tail_hi'])
    return out


def animations():
    return bk.animations(frame)


def portrait():
    """Busto: la cola en «?» asoma por detrás y por encima de la cabeza (sin ella parecería un hámster)."""
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    _tail(d, [(7, 44, 5), (5, 32, 6), (6, 19, 6), (13, 8, 6), (24, 4, 5), (34, 4, 4), (41, 8, 3), (42, 13, 2)])
    fluff(d, 26, 44, 15, 7, P['coat'], r=2, n=18)
    head(d, 26, 29, k=1.0, rim=True)
    return bk.finish(im, P)


def emblem_large():
    """El emblema del escudo grande: la cabeza con la cola en «?» que la abraza por detrás."""
    im = layer(44, 46)
    d = ImageDraw.Draw(im)
    _tail(d, [(7, 42, 4), (5, 31, 5), (6, 19, 5), (12, 9, 5), (22, 5, 4), (32, 5, 4), (39, 9, 3), (40, 14, 2)])
    head(d, 25, 29, k=0.92, rim=True)
    return bk.finish(im, P)


def emblem_small():
    import map_paper
    return map_paper.face_ardilla()
