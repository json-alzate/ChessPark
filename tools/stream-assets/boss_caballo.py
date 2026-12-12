"""
Jefe de la zona 4 (la llanura y el cañón): **Cataclop**, el caballo, plan Rápida (10 min). Ficha: `docs/personajes/jefes/caballo.md`.

Un semental **castaño oscuro, casi negro**, de pie sobre dos patas, con la **crin y la cola de marfil** y un lucero blanco: de perfil,
mirando a la derecha, con la cabeza y el cuello arqueado del **caballo del ajedrez**. Quería galopar sin cansarse nunca y Antirex
le dio un carruaje con motor (se dibuja aparte, en la app) y una **armadura de hojalata** con remaches de latón que pierde pieza a
pieza, una por golpe (`ARMOR`, en el orden en que se pierden):

  1. `hombrera`: la hombrera redonda del brazo de lanzar, con un engranaje y su tubo de vapor;
  2. `crinera`: las cuatro placas que le cubren la crin a lo largo del cuello (sin ellas, la crin de marfil se suelta);
  3. `testera`: el chanfrón que le tapa la frente y la caña de la nariz, con un **pincho de latón** (sin él se le ve el lucero);
  4. `core`: el peto con el **engranaje-núcleo** que brilla naranja; al romperse, se sienta mareado y el engranaje cae roto al suelo.

Al cuello lleva el **pañuelo del panadero** (blanco con rayas azules): lo devuelve al vencerlo. Tira **herraduras** de acero y resopla
vapor por los ollares. Determinista, como todo.
"""
from PIL import ImageDraw

import boss_kit as bk
from monster_kit import ell
from pixel import C, layer

META = {'id': 'caballo', 'animal': 'caballo', 'name': 'Cataclop', 'zone': 4, 'plan': 'Rápida', 'minutes': 10,
        'cell': (96, 88), 'throws': 'herraduras de acero',
        'notes': 'semental castaño oscuro de pie, de perfil como el caballo del ajedrez, crin y cola de marfil y lucero; '
                 'armadura de hojalata que pierde pieza a pieza (hombrera, crinera, testera con pincho de latón y el peto '
                 'con el engranaje-núcleo); pañuelo de panadero al cuello; tira herraduras y resopla vapor'}

ARMOR = ('hombrera', 'crinera', 'testera', 'core')

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

T = bk.TIN
P = dict(
    coat=C('#5c3626'), coat_mid=C('#7a4a32'), coat_hi=C('#966044'), coat_dark=C('#3e2419'),
    muzzle=C('#8a5c44'), muzzle_dk=C('#6a4232'), blaze=C('#fff4e4'),
    mane=C('#f2e4c6'), mane_hi=C('#fffaf0'), mane_dk=C('#c8ae86'),
    hoof=C('#3a302e'), hoof_hi=C('#5e504a'),
    nostril=C('#24140f'), mouth=C('#2e1810'), tongue=C('#ff8f78'), tooth=C('#fffaf0'),
    scarf=C('#fbf6ee'), scarf_stripe=C('#4a7ed0'), scarf_dk=C('#c8c0b4'),
    pupil=C('#2a1a14'), shine=C('#fffaf0'), eye_white=C('#fff6e6'), eye_mean=C('#fff0c8'),
    brow=C('#d8c49c'), lid=C('#5c3626'),
    cream=C('#f2e4c6'), cream_shade=C('#c8ae86'), pad=C('#5e504a'),
    outline=bk.LINE, blush=C('#5c3626'),
    star=C('#ffd24a'), sweat=C('#9fd8ff'),
    **T,
)

ARM_L = 16
RELEASE = bk.RELEASE
# Dónde queda el puño respecto al hombro: las poses del kit, con el impulso y el choque más atrás (el casco va sobre la crin, no
# sobre el ojo).
NEAR = dict(bk.NEAR, windup=(-0.95, -0.85), hurt=(-0.9, -0.7), hurt2=(-0.75, -0.85))
FAR = dict(bk.FAR)

BX, BY = 44, 60          # centro del cuerpo (de pie, sin contorno)
HX, HY = 55, 24          # centro de la cabeza (la mejilla), de pie


# ------------------------------------------------------------------ lo que tira


def projectile(phase=0):
    """Herradura de acero de 11×11 (13×13 con el contorno), con sus clavos y un brillo; en el segundo cuadro, de lado (gira)."""
    im = layer(11, 11)
    d = ImageDraw.Draw(im)
    d.arc([0, 0, 10, 13], 180, 360, fill=T['tin_mid'], width=3)
    d.rectangle([0, 6, 2, 10], fill=T['tin_mid'])
    d.rectangle([8, 6, 10, 10], fill=T['tin_mid'])
    d.arc([0, 0, 10, 13], 195, 265, fill=T['tin_hi'], width=1)
    d.line([(0, 7), (0, 9)], fill=T['tin_hi'])
    d.rectangle([0, 10, 2, 10], fill=T['tin_dk'])
    d.rectangle([8, 10, 10, 10], fill=T['tin_dk'])
    d.point([(1, 7), (9, 7), (2, 3), (8, 3), (5, 1)], fill=T['tin_deep'])
    if phase == 1:
        im = im.rotate(-90)
    return bk.finish(im, P)


# ------------------------------------------------------------------ la cabeza


def _pts(cx, cy, k, pts):
    return [(cx + round(x * k), cy + round(y * k)) for x, y in pts]


def _eye(d, pal, box, state):
    """El ojo de perfil (uno solo, como el caballo del ajedrez): de jefe (`mean_eye`, mirando hacia delante), «>» apretado al
    chocar (en claro: se lee sobre el pelo oscuro y sobre la lata) o la espiral del mareo."""
    x, y, w, h = box
    if state == 'open':
        bk.mean_eye(d, pal, x, y, w, h, True)
    elif state == 'x':
        d.line([(x, y), (x + w - 1, y + h // 2), (x, y + h - 1)], fill=pal['squint'], width=2)
    else:
        bk.eye(d, pal, x, y, w, h, state)


def _testera(d, cx, cy, k):
    """El chanfrón de hojalata: de la nuca a la caña de la nariz, con el filo de latón, remaches y el **pincho de latón** en la frente."""
    s = lambda v: round(v * k)
    plate_pts = _pts(cx, cy, k, [(-5, -12), (3, -14), (12, -10), (20, -3), (27, 3), (27, 7), (21, 7), (13, 3), (4, 2),
                                 (-3, 0), (-6, -6)])
    d.polygon(plate_pts, fill=T['tin'])
    # sombra abajo (la lata se curva) y luz arriba
    d.line(_pts(cx, cy, k, [(-5, -1), (4, 1), (13, 2), (21, 6), (27, 6)]), fill=T['tin_dk'], width=max(1, s(2)))
    d.line(_pts(cx, cy, k, [(-4, -12), (3, -13), (12, -9), (19, -3), (25, 2)]), fill=T['tin_hi'])
    # filo de latón por abajo y en la punta
    d.line(_pts(cx, cy, k, [(-5, -3), (4, -1), (13, 1), (21, 5), (27, 5)]), fill=T['brass'])
    d.line(_pts(cx, cy, k, [(27, 3), (27, 6)]), fill=T['brass_dk'])
    for x, y in ((0, -9), (15, -3), (22, 2)):
        bk.rivet(d, cx + s(x), cy + s(y))
    # el pincho de latón (romo), inclinado hacia delante, con su aro
    d.polygon(_pts(cx, cy, k, [(6, -12), (11, -10), (16, -16), (15, -17)]), fill=T['brass'])
    d.line(_pts(cx, cy, k, [(7, -12), (15, -16)]), fill=T['brass_hi'])
    d.line(_pts(cx, cy, k, [(5, -12), (11, -9)]), fill=T['brass_dk'], width=max(1, s(2)))


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', armor=bk.ARMOR_PIECES, forelock=True):
    """La cabeza de perfil, mirando a la derecha (la del caballo del ajedrez): orejas de punta, mejilla redonda, la cara larga hacia
    delante con el hocico claro y, con la `testera` puesta, el chanfrón de hojalata con su pincho. (cx, cy) es el centro de la mejilla."""
    s = lambda v: round(v * k)
    on = bk.worn(ARMOR, armor)
    plated = 'testera' in on
    pal = dict(P, lid=T['tin'] if plated else P['coat'], brow=T['tin_deep'] if plated else P['brow'],
               squint=T['tin_deep'] if plated else P['eye_white'])
    # oreja de atrás
    d.polygon(_pts(cx, cy, k, [(-8, -10), (-9, -19), (-3, -12)]), fill=P['coat_dark'])
    # mejilla, cráneo y cara larga
    ell(d, cx, cy + s(3), s(10), s(10), P['coat'])
    ell(d, cx + s(3), cy - s(5), s(9), s(8), P['coat'])
    d.polygon(_pts(cx, cy, k, [(-1, -12), (8, -11), (18, -4), (25, 2), (28, 8), (26, 15), (14, 16), (5, 13)]), fill=P['coat'])
    # el hocico claro y el belfo
    ell(d, cx + s(22), cy + s(10), s(7), s(6), P['muzzle'])
    ell(d, cx + s(19), cy + s(15), s(5), s(2), P['muzzle_dk'])
    # la mejilla marcada (el músculo redondo del caballo) y la luz del cráneo
    d.arc([cx - s(8), cy - s(5), cx + s(8), cy + s(11)], 10, 120, fill=P['coat_dark'])
    if not plated:
        ell(d, cx + s(1), cy - s(8), s(4), s(2), P['coat_mid'])
        # el lucero: de la frente al hocico
        d.line(_pts(cx, cy, k, [(4, -10), (12, -5), (19, 0), (23, 5)]), fill=P['blaze'], width=max(1, s(3)))
        d.line(_pts(cx, cy, k, [(3, -11), (6, -9)]), fill=P['blaze'], width=max(1, s(2)))
    # oreja de delante (con su hueco oscuro)
    d.polygon(_pts(cx, cy, k, [(-4, -11), (-2, -21), (3, -12)]), fill=P['coat'])
    d.line(_pts(cx, cy, k, [(-2, -18), (-1, -13)]), fill=P['coat_dark'])
    if plated:
        _testera(d, cx, cy, k)
    if forelock:
        # el copete de marfil, entre las orejas, que cae hacia delante
        d.polygon(_pts(cx, cy, k, [(-5, -12), (-1, -16), (4, -13), (7, -9), (3, -10), (1, -7), (-2, -10)]), fill=P['mane'])
        d.point([(cx + s(-1), cy - s(14)), (cx + s(1), cy - s(13))], fill=P['mane_hi'])
        d.point([(cx + s(3), cy - s(10))], fill=P['mane_dk'])
    _eye(d, pal, (cx + s(2), cy - s(6), s(8), s(8)), eyes)
    # el ollar: una coma oscura con su aleta
    nx, ny = cx + s(24), cy + s(7)
    d.line([(nx - 1, ny - 1), (nx + 1, ny - 1), (nx + 2, ny + 1)], fill=P['nostril'])
    d.point([(nx, ny)], fill=P['nostril'])
    d.point([(nx - 1, ny - 2)], fill=P['muzzle_dk'])
    # la boca, en el belfo
    mx, my = cx + s(20), cy + s(13)
    if mouth == 'open':
        d.polygon([(mx - s(7), my), (mx + s(6), my - 1), (mx + s(4), my + s(4)), (mx - s(4), my + s(4))], fill=P['mouth'])
        d.rectangle([mx - s(2), my, mx + s(4), my + 1], fill=P['tooth'])
        ell(d, mx - s(1), my + s(3), s(2), 1, P['tongue'])
    elif mouth == 'grin':
        d.line([(mx - s(7), my - 1), (mx + s(6), my - 1)], fill=P['mouth'])
        d.rectangle([mx - s(1), my, mx + s(5), my + 1], fill=P['tooth'])
        d.line([(mx + 1, my), (mx + 1, my + 1)], fill=P['muzzle_dk'])
    elif mouth == 'hurt':
        d.line([(mx - s(7), my), (mx - s(4), my - 1), (mx - s(1), my + 1), (mx + s(2), my - 1), (mx + s(5), my)], fill=P['mouth'])
    elif mouth == 'dizzy':
        d.line([(mx - s(7), my), (mx - s(3), my + 1), (mx + s(1), my - 1), (mx + s(5), my + 1)], fill=P['mouth'])
        d.rectangle([mx - s(3), my + 1, mx - s(2), my + s(3)], fill=P['tongue'])
    else:
        # media sonrisa de jefe, levantada por delante
        d.line([(mx - s(7), my - 1), (mx - s(2), my), (mx + s(3), my), (mx + s(6), my - 2)], fill=P['mouth'])


# ------------------------------------------------------------------ el cuello, la crin y la armadura

# La línea de la cresta del cuello (de la nuca a la cruz), relativa al centro de la cabeza: de ahí sale la crin.
CREST = ((-6, -9), (-11, -3), (-15, 5), (-18, 13), (-20, 21))


def _neck(d, hx, hy, bx, by):
    """El cuello grueso y arqueado (el del caballo del ajedrez), de la cabeza al pecho."""
    d.polygon([(hx - 7, hy - 10), (hx + 2, hy + 6), (hx + 5, hy + 14), (bx + 14, by - 12), (bx - 6, by - 14),
               (hx - 20, hy + 20), (hx - 15, hy + 3)], fill=P['coat'])
    d.line([(hx + 3, hy + 12), (bx + 13, by - 13)], fill=P['coat_dark'])
    d.line([(hx - 11, hy + 6), (hx - 9, hy + 16)], fill=P['coat_mid'], width=2)


def _mane(d, hx, hy, full, phase=0):
    """La crin de marfil a lo largo de la cresta, suelta en mechones grandes que caen hacia atrás. Bajo la crinera no se dibuja: así,
    al perderla, la crin aparece de golpe."""
    sw = 1 if phase else 0
    if full:
        tufts = ((-8, -9, 4), (-13, -3, 5), (-17, 4, 5), (-20, 11, 5), (-22, 18, 4), (-22, 23, 3))
        for i, (x, y, r) in enumerate(tufts):
            ell(d, hx + x - 2 - sw * (i % 2), hy + y + 1, r, r + 1, P['mane_dk'])
        for i, (x, y, r) in enumerate(tufts):
            ell(d, hx + x - 1 - sw * (i % 2), hy + y, r, r, P['mane'])
        # las puntas que caen hacia atrás (en gancho) y la luz
        for i, (x, y) in enumerate(((-14, -6), (-19, 1), (-23, 8), (-25, 15), (-25, 22))):
            tx = hx + x - sw * (i % 2)
            d.polygon([(tx + 2, hy + y - 2), (tx - 3, hy + y + 1), (tx + 1, hy + y + 3)], fill=P['mane'])
            d.point([(tx - 2, hy + y + 1)], fill=P['mane_dk'])
        for x, y in ((-9, -11), (-14, -5), (-18, 2), (-21, 9)):
            d.line([(hx + x, hy + y), (hx + x + 2, hy + y - 1)], fill=P['mane_hi'])


def _crinera(d, hx, hy):
    """La crinera: cuatro placas de hojalata solapadas a lo largo de la cresta, con su cresta de latón y un remache cada una."""
    lames = (((-11, -11), (-3, -11), (-6, -2), (-14, -3)),
             ((-15, -5), (-7, -4), (-10, 5), (-18, 4)),
             ((-19, 2), (-11, 4), (-13, 13), (-21, 11)),
             ((-21, 10), (-14, 12), (-15, 21), (-23, 19)))
    for pts in reversed(lames):
        bk.plate(d, [(hx + x, hy + y) for x, y in pts])
    for (x0, y0), (x1, y1), _a, _b in lames:
        d.line([(hx + x0, hy + y0), (hx + (x0 + x1) // 2, hy + (y0 + y1) // 2)], fill=T['brass'])
    for x, y in ((-8, -6), (-12, 1), (-15, 9), (-18, 16)):
        bk.rivet(d, hx + x, hy + y)


def _scarf(d, hx, hy, phase=0):
    """El pañuelo del panadero, anudado bajo la quijada: la banda blanca con raya azul que rodea el cuello, el pico que cuelga por
    delante y una puntita del nudo que asoma por la nuca."""
    sw = 1 if phase else 0
    # la banda, ceñida al cuello
    d.polygon([(hx - 9, hy + 11), (hx + 7, hy + 11), (hx + 7, hy + 14), (hx - 9, hy + 14)], fill=P['scarf'])
    d.line([(hx - 9, hy + 14), (hx + 7, hy + 14)], fill=P['scarf_dk'])
    d.line([(hx - 9, hy + 12), (hx + 7, hy + 12)], fill=P['scarf_stripe'])
    # el pico de delante, con su borde azul
    d.polygon([(hx - 1, hy + 13), (hx + 8, hy + 13), (hx + 3, hy + 21)], fill=P['scarf'])
    d.line([(hx + 8, hy + 13), (hx + 3, hy + 21)], fill=P['scarf_stripe'])
    d.line([(hx - 1, hy + 14), (hx + 2, hy + 19)], fill=P['scarf_dk'])
    # las puntas del nudo, en la nuca
    d.polygon([(hx - 9, hy + 11), (hx - 15, hy + 13 + sw), (hx - 9, hy + 14)], fill=P['scarf'])
    d.point([(hx - 13, hy + 13 + sw)], fill=P['scarf_stripe'])


def _peto(d, bx, by, phase=0):
    """El peto de hojalata con el **engranaje-núcleo** en medio (brilla naranja), el cuello de latón y cuatro remaches."""
    cx, cy = bx + 4, by - 3
    ell(d, cx, cy, 13, 12, T['tin_dk'])
    ell(d, cx - 1, cy - 1, 12, 11, T['tin'])
    ell(d, cx + 4, cy + 3, 8, 7, T['tin_mid'])
    d.arc([cx - 11, cy - 10, cx + 9, cy + 10], 190, 250, fill=T['tin_hi'], width=2)
    d.arc([cx - 13, cy - 13, cx + 13, cy + 11], 200, 340, fill=T['brass'], width=2)
    d.arc([cx - 13, cy - 13, cx + 13, cy + 11], 215, 300, fill=T['brass_hi'])
    for x, y in ((cx - 10, cy + 2), (cx + 10, cy + 3), (cx - 5, cy + 9), (cx + 6, cy + 9)):
        bk.rivet(d, x, y)
    bk.core(d, cx, cy + 1, 5, phase=phase * 0.5)


def _hombrera(d, sx, sy, phase=0, lames=2):
    """La hombrera del brazo de lanzar: una cúpula grande de lata con dos láminas debajo, filo de latón, un engranaje y una
    chimenea de latón detrás que echa vapor (se ve en la silueta)."""
    # la chimenea, detrás de la cúpula
    d.rectangle([sx - 8, sy - 13, sx - 5, sy - 5], fill=T['brass_dk'])
    d.line([(sx - 8, sy - 13), (sx - 8, sy - 6)], fill=T['brass'])
    d.polygon([(sx - 10, sy - 16), (sx - 3, sy - 16), (sx - 4, sy - 13), (sx - 9, sy - 13)], fill=T['brass'])
    d.line([(sx - 10, sy - 16), (sx - 4, sy - 16)], fill=T['brass_hi'])
    d.line([(sx - 9, sy - 15), (sx - 4, sy - 15)], fill=T['tin_deep'])
    for i, y in enumerate((sy + 5, sy + 9)[:lames]):
        d.rounded_rectangle([sx - 9 + i, y - 2, sx + 9 - i, y + 2], radius=2, fill=T['tin_dk'])
        d.line([(sx - 7 + i, y - 1), (sx + 7 - i, y - 1)], fill=T['tin'])
        bk.rivet(d, sx - 6 + i, y)
    ell(d, sx, sy, 10, 8, T['tin_dk'])
    ell(d, sx - 1, sy - 1, 9, 7, T['tin'])
    ell(d, sx + 3, sy + 2, 5, 4, T['tin_mid'])
    d.arc([sx - 8, sy - 7, sx + 6, sy + 5], 190, 280, fill=T['tin_hi'], width=2)
    d.arc([sx - 10, sy - 8, sx + 10, sy + 8], 15, 165, fill=T['brass'], width=2)
    bk.gear(d, sx + 2, sy - 1, 4, teeth=8, phase=phase * 0.5)
    bk.rivet(d, sx - 7, sy + 1)


def _hoof_fist(d, f, far=False):
    """El puño-casco: la cuartilla con su remate de marfil (las «calzas») y el casco oscuro con la herradura de acero."""
    fx, fy = f
    hoof = P['coat_dark'] if far else P['hoof']
    d.polygon([(fx - 4, fy - 2), (fx + 3, fy - 2), (fx + 6, fy + 5), (fx - 5, fy + 5)], fill=hoof)
    d.line([(fx - 3, fy - 1), (fx + 2, fy - 1)], fill=P['hoof_hi'])
    d.line([(fx + 3, fy), (fx + 5, fy + 4)], fill=P['hoof_hi'])
    d.line([(fx - 5, fy + 5), (fx + 6, fy + 5)], fill=T['tin_dk'] if far else T['tin_mid'])
    ell(d, fx, fy - 3, 5, 2, P['mane_dk'] if far else P['mane'])
    d.point([(fx - 3, fy - 2), (fx + 1, fy - 2)], fill=P['mane_dk'] if not far else P['coat_dark'])


def _arm(d, sh, f, far=False):
    """Una pata delantera hecha brazo: grueso del hombro al casco."""
    dark, base = (P['outline'], P['coat_dark']) if far else (P['coat_dark'], P['coat'])
    d.line([sh, f], fill=dark, width=9)
    d.line([sh, f], fill=base, width=7)
    ell(d, sh[0], sh[1], 5, 5, dark)
    ell(d, sh[0], sh[1], 4, 4, base)
    if not far:
        d.line([(sh[0] - 2, sh[1] - 2), ((sh[0] + f[0]) // 2 - 2, (sh[1] + f[1]) // 2 - 2)], fill=P['coat_mid'], width=2)
    _hoof_fist(d, f, far)


def _leg(d, x, far=False, ground=GROUND):
    """Una pata trasera: el anca, las calzas de marfil (las crines del menudillo, como un caballo de tiro) y el casco herrado."""
    base = P['coat_dark'] if far else P['coat']
    d.rectangle([x - 5, ground - 16, x + 5, ground - 8], fill=base)
    ell(d, x, ground - 8, 7, 3, P['mane_dk'] if far else P['mane'])
    d.point([(x - 5, ground - 7), (x - 2, ground - 6), (x + 3, ground - 6)], fill=P['mane_dk'] if not far else P['coat_dark'])
    d.rounded_rectangle([x - 6, ground - 6, x + 7, ground], radius=2, fill=P['hoof'] if not far else P['coat_dark'])
    d.line([(x - 5, ground - 5), (x + 5, ground - 5)], fill=P['hoof_hi'])
    d.line([(x - 6, ground), (x + 7, ground)], fill=T['tin_mid'] if not far else T['tin_dk'])


def _tail(d, by, phase=0):
    """La cola de marfil: un mechón grueso que cae por detrás en ese, con la punta que se abre."""
    sw = 1 if phase else 0
    pts = [(29, by + 1, 4), (22 - sw, by + 3, 5), (16 - sw, by + 9, 5), (13 - sw, by + 16, 5), (13 - sw * 2, by + 22, 4)]
    bk.tube(d, pts, P['mane_dk'], P['mane'], P['mane_hi'])
    tx, ty = 13 - sw * 2, by + 22
    d.polygon([(tx - 5, ty), (tx + 4, ty), (tx + 2, ty + 6), (tx - 1, ty + 4), (tx - 4, ty + 7)], fill=P['mane'])
    d.line([(tx - 1, ty), (tx - 1, ty + 3)], fill=P['mane_dk'])
    d.line([(20 - sw, by + 4), (15 - sw, by + 10)], fill=P['mane_dk'])


# ------------------------------------------------------------------ cuadros


def _head_at(dy=0, phase=0, sit=False, near='rest', eyes='open', mouth='smile', **_pose):
    """Dónde y cómo va la cabeza en un cuadro con esa pose."""
    dy += 7 if sit else 0
    return (HX, HY + dy + (1 if phase else 0)), dict(eyes=eyes, mouth=mouth)


def head_box(**pose):
    (hx, hy), kw = _head_at(**pose)
    return bk.head_box(head, (W, H), hx, hy, **kw)


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False, phase=0,
          armor=bk.ARMOR_PIECES):
    on = bk.worn(ARMOR, armor)
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    (hx, hy), hkw = _head_at(dy, phase, sit, near, eyes, mouth)
    if sit:
        dy += 7
    bx, by = BX, BY + dy
    near_sh = (bx + 13, by - 14)
    far_sh = (bx - 8, by - 15)
    near_f = bk.fist(near_sh, NEAR, near, ARM_L)
    far_f = bk.fist(far_sh, FAR, far, ARM_L)
    _tail(d, by, phase)
    _arm(d, far_sh, far_f, far=True)
    if not sit:
        _leg(d, bx - 8, far=True)
    # el cuerpo: un tonel con la luz arriba a la izquierda y el pecho que abomba hacia delante
    ell(d, bx, by, 17, 17 - squash, P['coat_dark'])
    ell(d, bx, by - 1, 16, 16 - squash, P['coat'])
    ell(d, bx + 6, by - 4, 10, 10, P['coat'])
    ell(d, bx - 6, by - 7, 6, 4, P['coat_mid'])
    d.arc([bx - 14, by - 6, bx + 14, by + 16 - squash], 30, 150, fill=P['coat_dark'])
    _neck(d, hx, hy, bx, by)
    _mane(d, hx, hy, 'crinera' not in on, phase)
    if 'crinera' in on:
        _crinera(d, hx, hy)
    if not sit:
        _leg(d, bx + 8)
    else:
        for sx, sy in ((bx + 16, GROUND - 6), (bx + 30, GROUND - 7)):
            # sentado: las plantas de los cascos por delante, con la herradura de acero
            ell(d, sx, sy, 6, 7, P['hoof_hi'])
            ell(d, sx, sy + 1, 3, 4, P['hoof'])
            d.arc([sx - 5, sy - 6, sx + 5, sy + 8], 180, 360, fill=T['tin_mid'], width=2)
            d.line([(sx - 5, sy + 1), (sx - 5, sy + 5)], fill=T['tin_mid'], width=2)
            d.line([(sx + 4, sy + 1), (sx + 4, sy + 5)], fill=T['tin_mid'], width=2)
            d.point([(sx - 3, sy - 4)], fill=T['tin_hi'])
    if 'core' in on:
        _peto(d, bx, by, phase)
    else:
        d.arc([bx - 2, by - 14, bx + 14, by + 4], 200, 290, fill=P['coat_mid'], width=2)
    head(d, hx, hy, armor=armor, **hkw)
    _scarf(d, hx, hy, phase)
    _arm(d, near_sh, near_f)
    if 'hombrera' in on:
        _hombrera(d, near_sh[0], near_sh[1] - 3, phase)
    if sit:
        # el engranaje-núcleo, roto en el suelo, y un tornillo suelto
        bk.core(d, 84, GROUND - 6, 5, phase=0.3, broken=True)
        d.rectangle([74, GROUND - 2, 76, GROUND], fill=T['tin_dk'])
        d.point([(75, GROUND - 3)], fill=T['tin_hi'])
    if hold:
        bk.paste_proj(im, projectile(0), near_f[0], near_f[1] - 9)
    fly = near_sh[1] + 2
    if proj == 1:
        bk.paste_proj(im, projectile(1), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(0), W - 7, fly)
    d = ImageDraw.Draw(im)
    if stars in (1, 2):
        bk.stars(d, P, stars, (hx + 6, 8 + dy), spread=20)
    elif stars == 3:
        bk.stars(d, P, 3, (hx + 4, 6 + dy - 7), phase=phase * 3, spread=16)
    if eyes == 'x':
        bk.sweat(d, P, hx - 4, hy - 16)
    out = bk.finish(im, P)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 14, T['tin_hi'])
    # vapor (sin contorno: es aire): resopla por los ollares al respirar y al coger impulso; la hombrera echa humo por su tubo
    d = ImageDraw.Draw(out)
    nose = (hx + 28, hy + 8)
    if (phase and eyes == 'open') or near == 'windup':
        bk.puff(d, nose[0] + 2, nose[1] + 1, 2)
        bk.puff(d, nose[0] + 5, nose[1] - 1, 1)
    if 'hombrera' in on and phase and not sit:
        bk.puff(d, near_sh[0] - 6, near_sh[1] - 22, 2)
        bk.puff(d, near_sh[0] - 10, near_sh[1] - 25, 1)
    if sit:
        bk.puff(d, 86 - phase, GROUND - 13 - phase * 2, 2)
        bk.puff(d, 89, GROUND - 18 - phase, 1)
    return out


def animations():
    """Las cuatro animaciones con la armadura entera (`defeated`, sin ella): las de siempre."""
    base, _levels = armored_animations()
    return base


def armored_animations():
    return bk.armored_animations(frame)


# ------------------------------------------------------------------ piezas sueltas


def armor_piece(name):
    """La pieza suelta (la que sale volando al perderla), contorneada, para la celda común de 28×28."""
    if name == 'hombrera':
        im = layer(24, 26)
        _hombrera(ImageDraw.Draw(im), 12, 17, lames=1)
    elif name == 'crinera':
        im = layer(18, 26)
        _crinera(ImageDraw.Draw(im), 25, 12)
    elif name == 'testera':
        im = layer(26, 22)
        _testera(ImageDraw.Draw(im), -3, 19, 0.82)
    elif name == 'core':
        im = layer(26, 24)
        _peto(ImageDraw.Draw(im), 9, 14)
    else:
        raise ValueError(f'pieza desconocida: {name}')
    return bk.finish(im.crop(im.getbbox()), P)


# ------------------------------------------------------------------ retrato, escudo y cara del mapa


def portrait():
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    hx, hy = 16, 22
    _neck(d, hx, hy, 12, 62)
    _mane(d, hx, hy, False)
    _crinera(d, hx, hy)
    ell(d, 14, 52, 14, 12, P['coat'])
    _peto(d, 6, 52)
    head(d, hx, hy, k=1.0)
    _scarf(d, hx, hy)
    return bk.finish(im, P)


def emblem_large():
    im = layer(42, 42)
    d = ImageDraw.Draw(im)
    hx, hy = 17, 20
    _neck(d, hx, hy, 10, 60)
    _mane(d, hx, hy, False)
    _crinera(d, hx, hy)
    head(d, hx, hy, k=0.92)
    # la base, como la de la pieza: un aro de latón donde acaba el cuello
    d.rectangle([2, 37, 30, 41], fill=T['brass'])
    d.line([(3, 38), (29, 38)], fill=T['brass_hi'])
    d.line([(2, 41), (30, 41)], fill=T['brass_dk'])
    for x in (7, 16, 25):
        d.point([(x, 39)], fill=T['brass_dk'])
    return bk.finish(im, P)


# La cabeza del caballo del ajedrez a 18×18, de perfil: la usan el escudo pequeño (con el contorno del kit) y la cara del mapa
# de papel (con el de `map_paper`). B pelo · b sombra · M crin · m sombra de la crin · T lata · t luz · d lata oscura · A latón ·
# a luz del latón · E ojo · e brillo · Z hocico · N ollar · S pañuelo · s raya.
KNIGHT18 = ('...a..............',
            '...A..b...........',
            '...AA.Bb..........',
            '..mMMABBb.........',
            '.mMMtTTTTBB.......',
            '.MMBBTTTTTTBB.....',
            'mMMBEeTTTTTTTB....',
            'MMBBEEdTTTTTTTB...',
            'MmBBBBBdAAATTTTB..',
            'mMBBBBBBBBBAAAAZZ.',
            'MMbBBBBBBBBBBZZZNZ',
            'mMbBBBBBBBBBBZZZZZ',
            'MMbbBBBBBBbbbZZZZ.',
            'mMMbBBBBBBb.......',
            '.MMbBBBBBBB.......',
            '.mMSSSsSSSS.......',
            '..MbBBBBBBBB......',
            '..mbBBBBBBBBB.....')


def _knight(px_put, palette):
    for y, row in enumerate(KNIGHT18):
        for x, ch in enumerate(row):
            if ch in palette:
                px_put(x, y, palette[ch])


def _knight_palette():
    return {'B': P['coat'], 'b': P['coat_dark'], 'M': P['mane'], 'm': P['mane_dk'], 'T': T['tin'], 't': T['tin_hi'],
            'd': T['tin_dk'], 'A': T['brass'], 'a': T['brass_hi'], 'E': P['eye_mean'], 'e': P['pupil'], 'Z': P['muzzle'],
            'N': P['nostril'], 'S': P['scarf'], 's': P['scarf_stripe']}


def emblem_small():
    """El emblema del escudo pequeño (20×20 con contorno): la cabeza de perfil del caballo del ajedrez, con la testera y su pincho de
    latón, la crin de marfil y el pañuelo al cuello (la misma que la cara del mapa de papel)."""
    im = layer(18, 18)
    _knight(lambda x, y, c: im.putpixel((x, y), c), _knight_palette())
    return bk.finish(im, P)


def paper_face():
    """La cara de Cataclop en el mapa de papel (20×20, como las de `map_paper`): la cabeza del caballo del ajedrez de perfil, que se
    reconoce por la silueta (también en tinta, cuando aún está cerrada)."""
    import map_paper
    from map_nodes import put

    img = layer(map_paper.STOP, map_paper.STOP)
    _knight(lambda x, y, c: put(img, x + 1, y + 1, c), _knight_palette())
    return map_paper.edge(img, map_paper.LINE)
