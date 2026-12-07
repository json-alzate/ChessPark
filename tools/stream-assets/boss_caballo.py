"""
Jefe de la zona 4 (la llanura y el cañón): el **Caballo**, plan Rápida (10 min). Ficha: `docs/personajes/jefes/caballo.md`.

Un caballo-monstruo castaño que anda sobre dos patas, como su cara del mapa de papel (lucero blanco, hocico claro, crin
oscura). Su exageración es la **cara larguísima**; su giro de monstruo, un **cuernito romo** de unicornio en la frente y una
crin de mechones esponjosos. Tira **herraduras** (y salta en L, como la pieza). La pista del panadero: un **pañuelo de
panadero** al cuello, blanco con rayas azules.
"""
from PIL import ImageDraw

import boss_kit as bk
import monster_kit as mk
from monster_kit import ell, fluff
from pixel import C, layer

META = {'id': 'caballo', 'animal': 'caballo', 'name': 'Caballo', 'zone': 4, 'plan': 'Rápida', 'minutes': 10,
        'cell': (96, 88), 'throws': 'herraduras',
        'notes': 'caballo-monstruo castaño a dos patas, cara larguísima con lucero, crin esponjosa, cuernito romo; pañuelo de panadero'}

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

P = dict(
    coat=C('#a8683c'), coat_mid=C('#c4844e'), coat_dark=C('#7a4826'),
    cream=C('#e8c094'), cream_shade=C('#c89c6c'), tooth=C('#fffaf0'), blaze=C('#fff4e4'),
    mane=C('#4a2c1a'), mane_hi=C('#6e4428'), hoof=C('#4a3a34'), hoof_hi=C('#6e5a50'),
    horn=C('#fff0c8'), horn_dk=C('#e0c080'),
    pupil=C('#2a1a14'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), outline=bk.LINE, blush=C('#a8683c'),
    hat=C('#2e2a36'), hat_hi=C('#4a4458'), hat_band=C('#c8303a'), stache=C('#3a2214'),
    nostril=C('#6a3a24'), mouth=C('#5a2418'), tongue=C('#ff8f78'),
    scarf=C('#fbf6ee'), scarf_stripe=C('#5a8ad0'), scarf_dk=C('#c8c0b4'),
    shoe=C('#b8c0cc'), shoe_hi=C('#e8eef4'), shoe_dk=C('#7a8492'),
    star=C('#ffd24a'), pad=C('#c8a088'), sweat=C('#9fd8ff'),
)

ARM_L = 18
RELEASE = bk.RELEASE


def projectile(phase=0):
    """Herradura de 11×11 con sus clavos (`phase` 1: girada de lado)."""
    im = layer(11, 11)
    d = ImageDraw.Draw(im)
    if phase == 0:
        d.arc([0, 0, 10, 12], 180, 360, fill=P['shoe'], width=3)
        d.rectangle([0, 6, 2, 10], fill=P['shoe'])
        d.rectangle([8, 6, 10, 10], fill=P['shoe'])
        d.arc([1, 1, 9, 11], 200, 300, fill=P['shoe_hi'], width=1)
        d.point([(1, 8), (9, 8), (2, 3), (8, 3)], fill=P['shoe_dk'])
    else:
        d.arc([-2, 0, 10, 10], 270, 450, fill=P['shoe'], width=3)
        d.rectangle([0, 0, 4, 2], fill=P['shoe'])
        d.rectangle([0, 8, 4, 10], fill=P['shoe'])
        d.arc([-1, 1, 9, 9], 290, 390, fill=P['shoe_hi'], width=1)
        d.point([(2, 1), (2, 9), (7, 2), (7, 8)], fill=P['shoe_dk'])
    return bk.finish(im, P)


def _top_hat(d, cx, base, k=1.0):
    """La chistera del cochero (conduce el carruaje): ala ancha, copa alta y cinta roja; un poco ladeada hacia atrás."""
    s = lambda v: round(v * k)
    d.rounded_rectangle([cx - s(11), base - 2, cx + s(10), base + 1], radius=1, fill=P['hat'])
    d.polygon([(cx - s(8), base - 1), (cx + s(7), base - 1), (cx + s(6), base - s(13)), (cx - s(9), base - s(12))], fill=P['hat'])
    d.line([(cx - s(8), base - s(4)), (cx + s(7), base - s(4))], fill=P['hat_band'], width=3)
    d.line([(cx - s(7), base - s(11)), (cx - s(7), base - s(6))], fill=P['hat_hi'])


def _moustache(d, mx, y, k=1.0):
    """El bigote de manubrio, con las puntas enroscadas hacia arriba."""
    s = lambda v: round(v * k)
    for side in (-1, 1):
        ell(d, mx + side * s(3), y, s(3), max(1, s(1)), P['stache'])
        d.line([(mx + side * s(6), y), (mx + side * s(8), y - s(2))], fill=P['stache'], width=1)
    d.point([(mx, y)], fill=P['stache'])


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', rim=False, mane=True):
    """La cabeza de perfil a tres cuartos: cráneo redondo con las orejas y el cuernito, la cara larguísima hacia delante y
    abajo con el lucero y el hocico claro, y la crin en mechones por detrás. (cx, cy) es el centro del cráneo."""
    s = lambda v: round(v * k)
    if mane:
        for mx, my, r in ((-8, -10, 5), (-12, -3, 5), (-13, 5, 5), (-12, 13, 4)):
            ell(d, cx + s(mx), cy + s(my), s(r) + 1, s(r) + 1, P['mane'])
        for mx, my, r in ((-8, -11, 3), (-12, -4, 3), (-13, 4, 3)):
            ell(d, cx + s(mx) - 1, cy + s(my) - 1, s(r) - 1, s(r) - 1, P['mane_hi'])
    # orejas (puntas redondeadas)
    for ex, lean in ((-5, -2), (3, 1)):
        bk.tube(d, [(cx + s(ex), cy - s(7), s(3)), (cx + s(ex) + lean, cy - s(14), s(2)), (cx + s(ex) + lean, cy - s(16), 1)],
                P['coat_dark'], P['coat'])
    if mane:
        _top_hat(d, cx - s(3), cy - s(8), k)
    # cuernito romo de unicornio, con su espiral (atraviesa la chistera)
    hb = (cx + s(2), cy - s(9))
    bk.tube(d, [(hb[0], hb[1], s(3)), (hb[0] + s(3), hb[1] - s(6), s(2)), (hb[0] + s(5), hb[1] - s(10), 1)], P['horn_dk'], P['horn'])
    d.point([(hb[0] + s(1), hb[1] - s(3)), (hb[0] + s(3), hb[1] - s(6))], fill=P['horn_dk'])
    if rim:
        bk.tube(d, [(cx, cy, s(10) + 1), (cx + s(9), cy + s(7), s(8) + 1), (cx + s(17), cy + s(13), s(7) + 1)], P['outline'], P['outline'], rim=0)
    # cráneo y cara larga
    bk.tube(d, [(cx, cy, s(10)), (cx + s(9), cy + s(7), s(8)), (cx + s(17), cy + s(13), s(7))], P['coat'], P['coat'], rim=0)
    ell(d, cx - s(3), cy - s(6), s(5), s(2), P['coat_mid'])
    # hocico claro
    ell(d, cx + s(18), cy + s(14), s(8), s(7), P['cream'])
    ell(d, cx + s(19), cy + s(17), s(6), s(3), P['cream_shade'])
    # lucero: franja blanca de la frente al hocico
    bk.tube(d, [(cx + s(2), cy - s(6), 1), (cx + s(7), cy + s(2), 2), (cx + s(12), cy + s(8), 2)], P['blaze'], P['blaze'], rim=0)
    # mechón de la crin sobre la frente
    if mane:
        ell(d, cx - s(2), cy - s(9), s(4), s(3), P['mane'])
        ell(d, cx - s(3), cy - s(10), s(2), 1, P['mane_hi'])
    bk.eye_pair(d, P, (cx - s(7), cy - s(3), s(7), s(8)), (cx + s(3), cy - s(4), s(8), s(9)), eyes)
    ell(d, cx + s(6), cy + s(9), s(2), 1, P['blush'])
    # ollares y boca
    d.point([(cx + s(17), cy + s(12)), (cx + s(22), cy + s(12))], fill=P['nostril'])
    d.point([(cx + s(17), cy + s(13)), (cx + s(22), cy + s(13))], fill=P['nostril'])
    mx, my = cx + s(19), cy + s(17)
    if mouth in ('open', 'hurt'):
        ell(d, mx, my + 1, s(4), s(3) if mouth == 'open' else s(2), P['mouth'])
        if mouth == 'open':
            d.rectangle([mx - s(3), my - 2, mx + s(3), my - 1], fill=P['tooth'])
            ell(d, mx, my + s(2), s(2), 1, P['tongue'])
    elif mouth == 'dizzy':
        d.line([(mx - s(5), my), (mx - s(2), my - 1), (mx + 1, my + 1), (mx + s(4), my - 1)], fill=P['mouth'])
    else:
        d.line([(mx - s(6), my - 1), (mx - s(2), my + 1), (mx + s(3), my + 1), (mx + s(6), my - 1)], fill=P['mouth'])
    if mouth not in ('open',):
        _moustache(d, mx, my - s(3), k)
        if mouth == 'grin':
            d.rectangle([mx - s(3), my, mx + s(2), my + 1], fill=P['tooth'])


def _scarf(d, cx, cy):
    """Pañuelo de panadero anudado al cuello: un triángulo blanco con una raya azul en el borde y el nudo arriba."""
    d.polygon([(cx - 9, cy - 2), (cx + 9, cy - 2), (cx + 1, cy + 9)], fill=P['scarf_dk'])
    d.polygon([(cx - 7, cy - 1), (cx + 7, cy - 1), (cx + 1, cy + 7)], fill=P['scarf'])
    d.line([(cx - 8, cy - 2), (cx + 8, cy - 2)], fill=P['scarf_stripe'], width=2)
    d.line([(cx - 4, cy + 1), (cx + 1, cy + 6)], fill=P['scarf_stripe'])
    ell(d, cx - 8, cy - 2, 2, 2, P['scarf_stripe'])


def _hoof(d, x, far=False, lift=0, ground=None):
    g = (ground or GROUND) - lift
    d.rectangle([x - 4, g - 13, x + 4, g - 6], fill=P['coat_dark'] if far else P['coat'])
    d.rounded_rectangle([x - 6, g - 6, x + 6, g], radius=2, fill=P['hoof'])
    d.line([(x - 5, g - 5), (x + 5, g - 5)], fill=P['hoof_hi'])


def _head_at(dy=0, phase=0, sit=False, near='rest', eyes='open', mouth='smile', **_pose):
    """Dónde y cómo va la cabeza en un cuadro con esa pose."""
    dy += 7 if sit else 0
    return (52, 24 + dy + (1 if phase else 0)), dict(eyes=eyes, mouth=mouth)


def head_box(**pose):
    (hx, hy), kw = _head_at(**pose)
    return bk.head_box(head, (W, H), hx, hy, **kw)


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False, phase=0):
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    (hx, hy), hkw = _head_at(dy, phase, sit, near, eyes, mouth)
    if sit:
        dy += 7
    by = 60 + dy
    # la cola: un mechón esponjoso que cae por detrás
    sw = 1 if phase else 0
    bk.tube(d, [(32, by + 2, 4), (24 - sw, by + 6, 5), (19 - sw, by + 13, 5), (18 - sw, by + 20, 4)], P['mane'], P['mane'], P['mane_hi'])
    far_sh = (54, by - 8)
    near_sh = (40, by - 6)
    far_f = bk.fist(far_sh, bk.FAR, far, ARM_L)
    near_f = bk.fist(near_sh, bk.NEAR, near, ARM_L)
    if not sit:
        _hoof(d, 36, far=True)
    # cuello y cuerpo
    bk.tube(d, [(44, by - 12, 10), (48, by - 24, 9), (hx - 2, hy + 6, 8)], P['coat_dark'], P['coat'])
    fluff(d, 42, by, 17, 18 - squash, P['coat_dark'], r=2, n=24)
    fluff(d, 42, by - 1, 16, 17 - squash, P['coat'], r=2, n=24)
    ell(d, 46, by + 3, 9, 11 - squash, P['cream'])
    mk.arm(d, P, far_sh, far_f, True)
    head(d, hx, hy, **hkw)
    _scarf(d, 49, by - 20)
    if sit:
        for sx, sy in ((58, GROUND - 6), (72, GROUND - 7)):
            # la planta del casco, de frente, con su herradura plateada
            ell(d, sx, sy, 6, 7, P['hoof_hi'])
            d.arc([sx - 4, sy - 5, sx + 4, sy + 7], 180, 360, fill=P['shoe'], width=2)
            d.line([(sx - 4, sy + 1), (sx - 4, sy + 4)], fill=P['shoe'], width=2)
            d.line([(sx + 3, sy + 1), (sx + 3, sy + 4)], fill=P['shoe'], width=2)
    else:
        _hoof(d, 52)
    mk.arm(d, P, near_sh, near_f, False)
    if hold:
        bk.paste_proj(im, projectile(0), near_f[0], near_f[1] - 9)
    fly = near_sh[1] + 2
    if proj == 1:
        bk.paste_proj(im, projectile(1), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(0), W - 7, fly)
    d = ImageDraw.Draw(im)
    if stars in (1, 2):
        bk.stars(d, P, stars, (hx + 4, 6 + dy), spread=20)
    elif stars == 3:
        bk.stars(d, P, 3, (hx + 2, 5 + dy), phase=phase * 3, spread=15)
    if eyes == 'x':
        bk.sweat(d, P, hx - 14, hy - 8)
    out = bk.finish(im, P)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 14, P['shoe_hi'])
    return out


def animations():
    return bk.animations(frame)


def portrait():
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    bk.tube(d, [(16, 46, 9), (16, 34, 8)], P['coat_dark'], P['coat'])
    head(d, 15, 19, k=1.05, rim=True)
    _scarf(d, 18, 40)
    return bk.finish(im, P)


def emblem_large():
    im = layer(42, 42)
    d = ImageDraw.Draw(im)
    bk.tube(d, [(14, 41, 7), (14, 32, 7)], P['coat_dark'], P['coat'])
    head(d, 14, 18, k=0.95, rim=True)
    return bk.finish(im, P)


def emblem_small():
    """El emblema del escudo pequeño (21×20 con contorno): la cabeza **de perfil**, mirando a la derecha, con la cara larga,
    el lucero, el cuernito y la crin. (De frente, a 32×36, la cara se leía como el ojo de una cerradura.)"""
    im = layer(19, 18)
    d = ImageDraw.Draw(im)
    d.polygon([(2, 17), (4, 9), (10, 9), (10, 17)], fill=P['coat_dark'])        # cuello
    d.polygon([(3, 17), (5, 10), (10, 10), (10, 17)], fill=P['coat'])
    for x, y, r in ((3, 4, 2), (2, 8, 2), (2, 12, 2), (3, 16, 1)):             # crin en mechones
        ell(d, x, y, r, r, P['mane'])
    d.point([(2, 3), (1, 7), (1, 11)], fill=P['mane_hi'])
    d.polygon([(5, 3), (6, 0), (8, 2)], fill=P['coat_dark'])                    # oreja
    d.polygon([(9, 3), (11, 0), (12, 0), (11, 3)], fill=P['horn'])              # cuernito
    d.point([(11, 1)], fill=P['horn_dk'])
    ell(d, 8, 6, 5, 4, P['coat'])                                               # cráneo y cara larga
    d.polygon([(7, 5), (12, 4), (17, 10), (16, 14), (9, 11)], fill=P['coat'])
    ell(d, 16, 13, 2, 2, P['cream'])                                            # hocico claro
    d.rectangle([13, 12, 15, 15], fill=P['cream'])
    d.line([(14, 15), (17, 15)], fill=P['cream_shade'])
    d.line([(10, 3), (14, 8)], fill=P['blaze'])                                 # lucero
    d.rectangle([7, 4, 9, 7], fill=P['pupil'])                                  # ojo grande
    d.point([(8, 4), (9, 5)], fill=P['shine'])
    d.point([(10, 9)], fill=P['blush'])
    d.point([(17, 11)], fill=P['nostril'])
    d.line([(14, 14), (16, 15)], fill=P['mouth'])
    d.point([(6, 2), (7, 2), (7, 1)], fill=P['mane'])                           # mechón en la frente
    return bk.finish(im, P)
