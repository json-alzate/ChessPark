"""
Jefe de la zona 3 (la selva y las ruinas): el **Mono**, plan Blitz+ (5 min). Ficha: `docs/personajes/jefes/mono.md`.

Un mono-monstruo marrón y travieso, como su cara del mapa de papel: **orejas redondas**, **antifaz** claro en forma de
corazón y un copete. Su exageración son los **brazos larguísimos** (los nudillos casi tocan el suelo). Su giro de monstruo,
la **cola con una manita** en la punta, en la que lleva un **rodillo de amasar** (la pista del panadero). Tira **plátanos**.
"""
from PIL import ImageDraw

import boss_kit as bk
import monster_kit as mk
from monster_kit import ell, fluff
from pixel import C, layer

META = {'id': 'mono', 'animal': 'mono', 'name': 'Mono', 'zone': 3, 'plan': 'Blitz+', 'minutes': 5,
        'cell': (104, 80), 'throws': 'plátanos',
        'notes': 'mono-monstruo marrón de orejas redondas y antifaz, brazos larguísimos, cola con manita y rodillo de amasar'}

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

P = dict(
    coat=C('#8a5a34'), coat_mid=C('#a8734a'), coat_dark=C('#5e3a20'),
    cream=C('#f0c896'), cream_shade=C('#d4a472'), tooth=C('#fffaf0'), tuft=C('#4a2c18'),
    pupil=C('#2a1a14'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), outline=bk.LINE, blush=C('#f0c896'),
    bandana=C('#d8383a'), bandana_dk=C('#a02428'), gold=C('#ffd24a'),
    nose=C('#6a3a24'), mouth=C('#5a2418'), tongue=C('#ff8f78'),
    pin=C('#d8a060'), pin_hi=C('#f2c88c'), pin_dk=C('#9a6830'),
    banana=C('#ffd84a'), banana_dk=C('#d8a628'), banana_tip=C('#6a4a24'),
    star=C('#ffd24a'), pad=C('#e8a080'), sweat=C('#9fd8ff'),
)

ARM_L = 26
RELEASE = bk.RELEASE
# Al soltar (`throw[1]`), el puño va más bajo que el estándar: con la boca abierta, a la altura de la cara parecería que se
# come lo que lanza (prueba `test_al_soltar_el_puno_no_llega_a_la_boca`).
NEAR = dict(bk.NEAR, release=(1.0, 0.2))


def projectile(phase=0):
    """Plátano de 12×10: media luna rellena (elipse menos elipse), dos amarillos y rabito marrón (`phase` 1: da la vuelta)."""
    from PIL import Image
    im = layer(12, 10)
    d = ImageDraw.Draw(im)
    d.ellipse([0, 0, 11, 9], fill=P['banana_dk'])
    d.ellipse([1, 0, 10, 7], fill=P['banana'])
    d.ellipse([1, -4, 10, 4], fill=(0, 0, 0, 0))
    d.rectangle([10, 3, 11, 4], fill=P['banana_tip'])
    d.point([(0, 4)], fill=P['banana_tip'])
    if phase:
        im = im.transpose(Image.FLIP_TOP_BOTTOM)
    return bk.finish(im, P)


def _rolling_pin(d, x, y):
    """Rodillo de amasar en horizontal, centrado en (x, y)."""
    d.rounded_rectangle([x - 7, y - 2, x + 7, y + 2], radius=2, fill=P['pin_dk'])
    d.rectangle([x - 6, y - 1, x + 6, y + 1], fill=P['pin'])
    d.line([(x - 5, y - 1), (x + 5, y - 1)], fill=P['pin_hi'])
    for hx in (x - 10, x + 9):
        d.rectangle([hx, y - 1, hx + 1, y + 1], fill=P['pin_dk'])


def _tail(d, dy=0, sway=0):
    """La cola sube por detrás y se enrolla; en la punta, una manita que sostiene el rodillo."""
    pts = [(30, 62 + dy, 3), (20, 60 + dy, 3), (12, 52 + dy, 3), (9, 42 + dy, 3), (11 + sway, 32 + dy, 3),
           (17 + sway, 26 + dy, 3), (22 + sway, 28 + dy, 2)]
    bk.tube(d, pts, P['coat_dark'], P['coat'])
    hx, hy = 23 + sway, 25 + dy
    ell(d, hx, hy, 3, 3, P['cream_shade'])
    _rolling_pin(d, hx, hy - 4)
    ell(d, hx, hy - 2, 2, 2, P['cream'])


def _bandana(d, cx, cy, k=1.0):
    """El pañuelo pirata rojo con lunares, tapando el copete, y el nudo con sus dos puntas detrás."""
    s = lambda v: round(v * k)
    top, edge = cy - s(19), cy - s(8)
    d.chord([cx - s(15), top, cx + s(15), edge + (edge - top)], 180, 360, fill=P['bandana'])
    d.line([(cx - s(14), edge), (cx + s(14), edge)], fill=P['bandana_dk'], width=2)
    for px, py in ((-8, -12), (-1, -16), (6, -13), (11, -10)):
        d.point([(cx + s(px), cy + s(py))], fill=P['shine'])
    for tx, ty in ((-20, -6), (-19, -1)):
        d.polygon([(cx - s(14), edge - 2), (cx + s(tx), cy + s(ty)), (cx - s(13), edge + 1)], fill=P['bandana_dk'])


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', rim=False):
    """Cabeza redonda con las orejas redondas a los lados, el antifaz en corazón, el copete y una sonrisa traviesa."""
    s = lambda v: round(v * k)
    for ex, ey in ((-s(16), s(1)), (s(16), s(1))):
        ell(d, cx + ex, cy + ey, s(6) + 1, s(6) + 1, P['coat_dark'])
        ell(d, cx + ex, cy + ey, s(6), s(6), P['coat'])
        ell(d, cx + ex, cy + ey, s(3), s(3), P['cream_shade'])
    # cuernitos romos de monstruo (los de la manada) a los lados del copete
    for hx, lean in ((-9, -2), (9, 2)):
        bk.horn(d, P, cx + s(hx), cy - s(12), lean, k * 0.8)
    if rim:
        fluff(d, cx, cy, s(15) + 1, s(14) + 1, P['outline'], r=2, n=22)
    fluff(d, cx, cy, s(15), s(14), P['coat'], r=2, n=22)
    # copete: tres mechones redondos
    for tx, ty in ((-4, -15), (0, -17), (4, -15)):
        ell(d, cx + s(tx), cy + s(ty), s(3), s(3), P['coat_dark'])
    ell(d, cx, cy - s(15), s(2), s(2), P['coat'])
    # antifaz en corazón y hocico claro
    ell(d, cx - s(5), cy - s(3), s(7), s(7), P['cream'])
    ell(d, cx + s(6), cy - s(3), s(7), s(7), P['cream'])
    ell(d, cx + s(1), cy + s(6), s(10), s(7), P['cream'])
    ell(d, cx + s(1), cy + s(9), s(8), s(4), P['cream_shade'])
    _bandana(d, cx, cy, k)
    bk.eye_pair(d, P, (cx - s(9), cy - s(7), s(7), s(8)), (cx + s(2), cy - s(7), s(8), s(9)), eyes)
    ell(d, cx - s(11), cy + s(4), s(2), 1, P['blush'])
    ell(d, cx + s(12), cy + s(4), s(2), 1, P['blush'])
    nx, ny = cx + s(1), cy + s(3)
    d.point([(nx - 1, ny), (nx + 1, ny)], fill=P['nose'])
    my = ny + s(4)
    if mouth in ('open', 'hurt'):
        ell(d, nx, my + s(1), s(5), s(3) if mouth == 'open' else s(2), P['mouth'])
        if mouth == 'open':
            d.rectangle([nx - s(4), my - 1, nx + s(4), my], fill=P['tooth'])
            ell(d, nx + 1, my + s(3), s(2), 1, P['tongue'])
    elif mouth == 'dizzy':
        d.line([(nx - s(6), my), (nx - s(3), my - 1), (nx, my + 1), (nx + s(3), my - 1), (nx + s(6), my)], fill=P['mouth'])
    else:
        # sonrisa ancha, de oreja a oreja (traviesa)
        d.line([(nx - s(7), my - 2), (nx - s(4), my + 1), (nx + s(4), my + 1), (nx + s(7), my - 2)], fill=P['mouth'], width=1)
        d.rectangle([nx + s(1), my + 2, nx + s(1) + 1, my + 3], fill=P['gold'])    # el diente de oro
        if mouth == 'grin':
            d.rectangle([nx - s(3), my, nx + s(3), my + 1], fill=P['tooth'])


def _head_at(dy=0, phase=0, sit=False, near='rest', eyes='open', mouth='smile', **_pose):
    """Dónde y cómo va la cabeza en un cuadro con esa pose."""
    dy += 6 if sit else 0
    return (62, 32 + dy + (1 if phase else 0)), dict(eyes=eyes, mouth=mouth)


def near_fist(dy=0, sit=False, near='rest', **_pose):
    """Dónde queda el puño de delante (centro, en el lienzo sin contorno) en un cuadro con esa pose."""
    return bk.fist((46, 56 + dy + (6 if sit else 0) - 6), NEAR, near, ARM_L)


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
    _tail(d, dy=dy // 2 + (4 if sit else 0), sway=1 if phase else 0)
    far_sh = (66, by - 6)
    near_sh = (46, by - 6)
    far_f = bk.fist(far_sh, bk.FAR, far, ARM_L)
    near_f = near_fist(dy, False, near)          # `dy` ya lleva lo de sentarse
    if not sit:
        bk.paw(d, P, 38, GROUND, far=True, w=8, h=6)
    fluff(d, 48, by, 21, 19 - squash, P['coat_dark'], r=2, n=26)
    fluff(d, 48, by - 1, 20, 18 - squash, P['coat'], r=2, n=26)
    ell(d, 52, by + 3, 11, 12 - squash, P['cream'])
    ell(d, 40, by - 12, 9, 3, P['coat_mid'])
    mk.arm(d, P, far_sh, far_f, True)
    head(d, hx, hy, **hkw)
    if sit:
        bk.sole(d, P, 62, GROUND - 6, 6)
        bk.sole(d, P, 76, GROUND - 7, 6)
    else:
        bk.paw(d, P, 58, GROUND, w=9, h=6)
    mk.arm(d, P, near_sh, near_f, False)
    if hold:
        bk.paste_proj(im, projectile(1), near_f[0], near_f[1] - 9)
    fly = near_sh[1] + 2
    if proj == 1:
        bk.paste_proj(im, projectile(0), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(1), W - 8, fly)
    d = ImageDraw.Draw(im)
    if stars in (1, 2):
        bk.stars(d, P, stars, (hx, 12 + dy), spread=22)
    elif stars == 3:
        bk.stars(d, P, 3, (hx, 11 + dy), phase=phase * 3, spread=16)
    if eyes == 'x':
        bk.sweat(d, P, hx + 19, hy - 10)
    out = bk.finish(im, P)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 14, P['banana'])
    return out


def animations():
    return bk.animations(frame)


def portrait():
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    fluff(d, 23, 44, 16, 7, P['coat'], r=2, n=18)
    head(d, 23, 25, k=1.05, rim=True)
    return bk.finish(im, P)


def emblem_large():
    im = layer(44, 38)
    d = ImageDraw.Draw(im)
    head(d, 22, 20, k=1.0, rim=True)
    return bk.finish(im, P)


def emblem_small():
    import map_paper
    return map_paper.face_mono()
