"""
Jefe de la zona 3 (la selva y las ruinas): **Barbanana**, el mono, plan Blitz+ (5 min). Ficha: `docs/personajes/jefes/mono.md`.

Un mono marrón de orejas redondas, antifaz claro en corazón y **brazos larguísimos** (los nudillos casi tocan el suelo) que
quería ser pirata. Antirex se lo cumplió con la platanoneta (se dibuja aparte, en la app) y con **armadura pirata de
hojalata**, que pierde pieza a pieza (`ARMOR`, en el orden en que se pierden):

  1. `sombrero`: un **tricornio de hojalata** con el ala ribeteada de latón, remaches y un engranaje por insignia;
  2. `parche`: un **parche-catalejo de latón** en el ojo de atrás, con la lente azul hielo (el frío de Antirex) y su correa;
  3. `garfio`: el **brazo mecánico** de delante: hombrera remachada, brazal con aros de latón y un **garfio** de acero;
  4. `core`: el **peto** con el **engranaje-núcleo** que brilla naranja y la chimenea de vapor a la espalda.

Debajo de todo sigue el mono entero: el pañuelo pirata rojo (de tela: no se pierde), el aro de oro en la oreja, el diente de
oro y la **cola con una manita** en la punta (su giro de monstruo). Vencido (`defeated`) se sienta mareado, el engranaje roto
queda en el suelo y la manita de la cola devuelve el **rodillo del panadero**. Tira **plátanos**.
"""
import math

from PIL import Image, ImageDraw

import boss_kit as bk
import monster_kit as mk
from boss_kit import TIN
from monster_kit import ell, fluff
from pixel import C, layer

META = {'id': 'mono', 'animal': 'mono', 'name': 'Barbanana', 'zone': 3, 'plan': 'Blitz+', 'minutes': 5,
        'cell': (104, 80), 'throws': 'plátanos',
        'notes': 'mono pirata de brazos larguísimos con armadura de hojalata de Antirex: tricornio de hojalata, '
                 'parche-catalejo de latón, brazo mecánico con garfio y peto con el engranaje-núcleo y chimenea de vapor; '
                 'debajo, pañuelo rojo, aro y diente de oro y la cola con una manita; vencido devuelve el rodillo'}

# Las piezas de armadura, en el orden en que se pierden (la última, siempre el peto con el engranaje-núcleo).
ARMOR = ('sombrero', 'parche', 'garfio', 'core')

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

BX, BY = 48, 57          # centro del cuerpo (de pie, en el lienzo sin contorno)
HX, HY = 62, 32          # centro de la cabeza (de pie)
SIT = 6                  # cuánto baja todo al sentarse

P = dict(
    coat=C('#8a5a34'), coat_mid=C('#a8734a'), coat_dark=C('#5e3a20'),
    cream=C('#f0c896'), cream_shade=C('#d4a472'), tooth=C('#fffaf0'),
    pupil=C('#2a1a14'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), outline=bk.LINE, blush=C('#f0c896'),
    lid=C('#8a5a34'), brow=C('#4a2c18'),
    bandana=C('#d8383a'), bandana_dk=C('#a02428'), gold=C('#ffd24a'), gold_dk=C('#c8902a'),
    nose=C('#6a3a24'), mouth=C('#5a2418'), tongue=C('#ff8f78'),
    strap=C('#4a2c18'), lens=C('#7ad8ff'), lens_dk=C('#2a6a9a'),
    pin=C('#d8a060'), pin_hi=C('#f2c88c'), pin_dk=C('#9a6830'),
    banana=C('#ffd84a'), banana_dk=C('#d8a628'), banana_tip=C('#6a4a24'),
    star=C('#ffd24a'), pad=C('#e8a080'), sweat=C('#9fd8ff'),
)

ARM_L = 27
RELEASE = bk.RELEASE
# En reposo, el brazo de delante va adelantado a la altura del pecho (el garfio en alto, que se vea por encima de la
# platanoneta); al coger impulso, algo más bajo que el estándar (el garfio y el plátano no tocan el borde de arriba). Al
# soltar (`throw[1]`), el puño va más bajo que el estándar: con la boca abierta, a la altura de la cara parecería que se
# come lo que lanza.
NEAR = dict(bk.NEAR, rest=(0.72, 0.35), windup=(-0.5, -0.78), release=(1.0, 0.25), follow=(0.95, 0.3))
FAR = bk.FAR


def _s(k):
    return lambda v: round(v * k)


# ------------------------------------------------------------------ lo que tira


def projectile(phase=0):
    """Plátano de 12×10: media luna rellena (elipse menos elipse), dos amarillos y rabito marrón (`phase` 1: da la vuelta)."""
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


# ------------------------------------------------------------------ la armadura


def hat(d, cx, cy, k=1.0):
    """El **tricornio de hojalata** (pieza 1), visto de frente sobre la cabeza de centro (cx, cy): una pieza maciza con los
    dos picos de los lados doblados hacia arriba, la copa que asoma en medio y el pico de delante que baja hasta la frente;
    ribete de latón en el doblez, remaches y un engranaje por escarapela. Le cambia toda la silueta."""
    s = _s(k)
    top = [(cx - s(25), cy - s(28)), (cx - s(21), cy - s(24)), (cx - s(14), cy - s(23)), (cx - s(9), cy - s(28)),
           (cx, cy - s(30)), (cx + s(9), cy - s(28)), (cx + s(14), cy - s(23)), (cx + s(21), cy - s(24)),
           (cx + s(25), cy - s(28))]
    bot = [(cx + s(24), cy - s(21)), (cx + s(13), cy - s(13)), (cx, cy - s(8)), (cx - s(13), cy - s(13)),
           (cx - s(24), cy - s(21))]
    d.polygon(top + bot, fill=TIN['tin_deep'])
    shrink = lambda pts, dy: [(x + (1 if x < cx else -1 if x > cx else 0), y + dy) for x, y in pts]
    d.polygon(shrink(top, 1) + shrink(bot, -1), fill=TIN['tin'])
    # la copa: un poco más oscura, entre los dos picos
    d.polygon([(cx - s(13), cy - s(22)), (cx - s(8), cy - s(27)), (cx, cy - s(29)), (cx + s(8), cy - s(27)),
               (cx + s(13), cy - s(22)), (cx, cy - s(20))], fill=TIN['tin_mid'])
    d.line([(cx - s(7), cy - s(27)), (cx, cy - s(28))], fill=TIN['tin_hi'])
    # sombra del lado derecho y del pico de delante (la luz viene de arriba a la izquierda)
    d.polygon([(cx + s(3), cy - s(18)), (cx + s(14), cy - s(21)), (cx + s(22), cy - s(22)), (cx + s(22), cy - s(20)),
               (cx + s(12), cy - s(14)), (cx + s(1), cy - s(10))], fill=TIN['tin_mid'])
    d.line([(cx - s(21), cy - s(21)), (cx - s(8), cy - s(14))], fill=TIN['tin_hi'])
    # el ribete de latón: el doblez de los picos y el filo del pico de delante
    d.line(top[:3], fill=TIN['brass'], width=max(1, s(2)))
    d.line(top[-3:], fill=TIN['brass'], width=max(1, s(2)))
    d.line(bot[1:4], fill=TIN['brass_dk'], width=max(1, s(2)))
    d.line([(cx - s(12), cy - s(13)), (cx, cy - s(9))], fill=TIN['brass'])
    d.point([(cx - s(24), cy - s(28)), (cx - s(23), cy - s(27))], fill=TIN['brass_hi'])
    # remaches por el ala
    for rx, ry in ((-19, -20), (-11, -18), (11, -18), (18, -20)):
        bk.rivet(d, cx + s(rx), cy + s(ry))
    # la escarapela: un engranaje de latón en el pico de delante
    bk.gear(d, cx, cy - s(17), max(2, s(3)), teeth=6)


def eyepatch(d, cx, cy, k=1.0, eyes='open'):
    """El **parche-catalejo de latón** (pieza 2) en el ojo de atrás: la correa cruza la frente, un disco de latón remachado y
    una lente azul hielo que brilla (el ojo frío de Antirex). En el choque, la lente parpadea a un aro oscuro."""
    s = _s(k)
    px, py = cx - s(5), cy - s(3)
    d.line([(cx - s(14), cy - s(1)), (px, py)], fill=P['strap'], width=max(1, s(2)))
    d.line([(px, py), (cx + s(12), cy - s(14))], fill=P['strap'], width=max(1, s(2)))
    r = max(3, s(6))
    ell(d, px, py, r + 1, r + 1, TIN['brass_dk'])
    ell(d, px, py, r, r, TIN['brass'])
    ell(d, px - 1, py - 1, r - 1, r - 1, TIN['brass_hi'])
    ell(d, px, py, r - 1, r - 1, TIN['brass'])
    lr = max(1, r - 3)
    ell(d, px, py, lr + 1, lr + 1, TIN['tin_deep'])
    if eyes in ('x', 'dizzy'):
        ell(d, px, py, lr, lr, P['lens_dk'])
    else:
        ell(d, px, py, lr, lr, P['lens'])
        d.point([(px - 1, py - 1)], fill=P['shine'])
    for a in (45, 135, 225, 315):
        rx = round(px + math.cos(math.radians(a)) * (r - 1))
        ry = round(py + math.sin(math.radians(a)) * (r - 1))
        d.point([(rx, ry)], fill=TIN['brass_dk'])


def _hook_normal(ux, uy):
    """Hacia dónde se curva el garfio: la perpendicular al brazo que mira más hacia arriba y adelante."""
    a, b = (-uy, ux), (uy, -ux)
    score = lambda n: n[0] * 0.5 - n[1]
    return a if score(a) >= score(b) else b


def hook_arm(d, shoulder, fist, k=1.0):
    """El **brazo mecánico con garfio** (pieza 3) sobre el antebrazo de delante: brazal de hojalata con dos aros de latón,
    la cazoleta de latón en la muñeca y el garfio de acero que se curva hacia arriba."""
    s = _s(k)
    sx, sy = shoulder
    fx, fy = fist
    L = max(1.0, math.hypot(fx - sx, fy - sy))
    ux, uy = (fx - sx) / L, (fy - sy) / L
    nx, ny = _hook_normal(ux, uy)
    # el brazal: del codo a la muñeca
    ex, ey = sx + ux * L * 0.3, sy + uy * L * 0.3
    wx, wy = fx - ux * s(3), fy - uy * s(3)
    d.line([(ex, ey), (wx, wy)], fill=TIN['tin_deep'], width=max(3, s(12)))
    d.line([(ex, ey), (wx, wy)], fill=TIN['tin'], width=max(1, s(10)))
    d.line([(ex - nx * s(3), ey - ny * s(3)), (wx - nx * s(3), wy - ny * s(3))], fill=TIN['tin_mid'], width=max(1, s(2)))
    d.line([(ex + nx * s(3), ey + ny * s(3)), (wx + nx * s(3), wy + ny * s(3))], fill=TIN['tin_hi'])
    for t in (0.12, 0.85):
        bx, by = ex + (wx - ex) * t, ey + (wy - ey) * t
        d.line([(bx - nx * s(5), by - ny * s(5)), (bx + nx * s(5), by + ny * s(5))], fill=TIN['brass_dk'], width=max(1, s(3)))
        d.line([(bx - nx * s(4), by - ny * s(4)), (bx + nx * s(4), by + ny * s(4))], fill=TIN['brass'])
    # el garfio: una «J» de acero fina que sale de la cazoleta, se alarga y se curva hacia arriba dejando el hueco a la vista
    r = 0.9 * k + 0.2
    hook = [(fx + ux * s(3), fy + uy * s(3), r + 0.4), (fx + ux * s(9), fy + uy * s(9), r + 0.2),
            (fx + ux * s(13) + nx * s(2), fy + uy * s(13) + ny * s(2), r),
            (fx + ux * s(13) + nx * s(6), fy + uy * s(13) + ny * s(6), r),
            (fx + ux * s(10) + nx * s(8), fy + uy * s(10) + ny * s(8), r),
            (fx + ux * s(8) + nx * s(6), fy + uy * s(8) + ny * s(6), r)]
    bk.tube(d, hook, TIN['tin_deep'], TIN['tin_mid'])
    for x, y, _r in bk.chain(hook[:4]):
        d.point([(round(x - nx * 0.6 - 0.3), round(y - ny * 0.6 - 0.3))], fill=TIN['tin_hi'])
    # la cazoleta de latón en la muñeca
    ell(d, round(fx), round(fy), max(2, s(5)) + 1, max(2, s(5)) + 1, TIN['brass_dk'])
    ell(d, round(fx), round(fy), max(2, s(5)), max(2, s(5)), TIN['brass'])
    d.point([(round(fx) - s(2), round(fy) - s(2)), (round(fx) - s(1), round(fy) - s(3))], fill=TIN['brass_hi'])
    bk.rivet(d, round(fx) + s(1), round(fy) + s(1))


def peto(d, cx, cy, phase=0, k=1.0):
    """El **peto** (pieza 4, `core`): una placa de hojalata redonda en el pecho con el filo de latón, remaches y en medio el
    **engranaje-núcleo** de Antirex, que brilla naranja (gira un poco entre cuadros)."""
    s = _s(k)
    ell(d, cx, cy, s(13), s(12), TIN['tin_deep'])
    ell(d, cx, cy, s(12), s(11), TIN['tin'])
    ell(d, cx + s(4), cy + s(3), s(8), s(8), TIN['tin_mid'])
    ell(d, cx, cy, s(9), s(8), TIN['tin'])
    d.arc([cx - s(11), cy - s(10), cx + s(11), cy + s(10)], 200, 260, fill=TIN['tin_hi'], width=max(1, s(2)))
    d.arc([cx - s(12), cy - s(11), cx + s(12), cy + s(11)], 10, 170, fill=TIN['brass'], width=max(1, s(2)))
    for a in (200, 340, 90):
        rx = round(cx + math.cos(math.radians(a)) * s(10))
        ry = round(cy + math.sin(math.radians(a)) * s(9))
        bk.rivet(d, rx, ry)
    bk.core(d, cx, cy - s(1), r=max(3, s(5)), phase=phase * 0.5)


def chimney(d, x, y, k=1.0):
    """La chimenea del peto: un tubo gordo de hojalata que asoma por la espalda con un aro de latón y la boca abierta en
    embudo (de ahí sale el vapor). (x, y) es el centro de la boca."""
    s = _s(k)
    d.rectangle([x - s(3), y + s(2), x + s(3), y + s(11)], fill=TIN['tin_deep'])
    d.rectangle([x - s(2), y + s(2), x + s(2), y + s(11)], fill=TIN['tin'])
    d.line([(x - s(2), y + s(2)), (x - s(2), y + s(11))], fill=TIN['tin_hi'])
    d.line([(x + s(2), y + s(2)), (x + s(2), y + s(11))], fill=TIN['tin_mid'])
    d.rectangle([x - s(3), y + s(6), x + s(3), y + s(7)], fill=TIN['brass'])
    d.polygon([(x - s(5), y - s(1)), (x + s(5), y - s(1)), (x + s(3), y + s(3)), (x - s(3), y + s(3))], fill=TIN['tin_deep'])
    d.polygon([(x - s(4), y), (x + s(4), y), (x + s(2), y + s(2)), (x - s(2), y + s(2))], fill=TIN['tin_mid'])
    d.line([(x - s(4), y - s(1)), (x + s(4), y - s(1))], fill=TIN['tin_deep'])


# ------------------------------------------------------------------ el mono


def _bandana(d, cx, cy, k=1.0, knot=True):
    """El pañuelo pirata rojo con lunares (de tela: no es armadura), atado por detrás con las dos puntas al viento."""
    s = _s(k)
    top, edge = cy - s(17), cy - s(8)
    d.chord([cx - s(15), top, cx + s(15), edge + (edge - top)], 180, 360, fill=P['bandana'])
    d.line([(cx - s(14), edge), (cx + s(14), edge)], fill=P['bandana_dk'], width=max(1, s(2)))
    for px, py in ((-8, -12), (-1, -15), (6, -12), (11, -10)):
        d.point([(cx + s(px), cy + s(py))], fill=P['shine'])
    if knot:
        for tx, ty in ((-23, -8), (-22, -2)):
            d.polygon([(cx - s(14), edge - 2), (cx + s(tx), cy + s(ty)), (cx - s(13), edge + 1)], fill=P['bandana_dk'])
        ell(d, cx - s(14), edge - 1, max(1, s(2)), max(1, s(2)), P['bandana'])


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', rim=False, armor=bk.ARMOR_PIECES):
    """La cabeza de frente (girada un pelo a la derecha): orejas redondas, antifaz claro en corazón, pañuelo pirata, aro de oro
    y sonrisa con diente de oro; encima, lo que lleve aún puesto (`armor`): el parche-catalejo y el tricornio."""
    s = _s(k)
    on = bk.worn(ARMOR, armor)
    for ex in (-s(16), s(17)):
        ell(d, cx + ex, cy + s(2), s(6) + 1, s(6) + 1, P['coat_dark'])
        ell(d, cx + ex, cy + s(2), s(6), s(6), P['coat'])
        ell(d, cx + ex + (1 if ex > 0 else -1), cy + s(2), s(3), s(4), P['cream_shade'])
    if rim:
        fluff(d, cx, cy, s(15) + 1, s(14) + 1, P['outline'], r=2, n=22)
    fluff(d, cx, cy, s(15), s(14), P['coat'], r=2, n=22)
    # el aro de oro en la oreja de delante
    ax, ay = cx + s(19), cy + s(8)
    ell(d, ax, ay, max(1, s(2)), max(1, s(2)) + 1, P['gold_dk'])
    ell(d, ax, ay, max(1, s(2)) - 1, max(1, s(2)), (0, 0, 0, 0))
    d.point([(ax - 1, ay - 1)], fill=P['gold'])
    # antifaz en corazón y hocico claro (un poco a la derecha: mira hacia allí)
    ell(d, cx - s(4), cy - s(3), s(7), s(7), P['cream'])
    ell(d, cx + s(7), cy - s(3), s(7), s(7), P['cream'])
    ell(d, cx + s(2), cy + s(6), s(10), s(7), P['cream'])
    ell(d, cx + s(2), cy + s(9), s(8), s(4), P['cream_shade'])
    _bandana(d, cx, cy, k)
    bk.eye_pair(d, P, (cx - s(8), cy - s(7), s(7), s(8)), (cx + s(3), cy - s(7), s(8), s(9)), eyes)
    nx, ny = cx + s(2), cy + s(3)
    d.point([(nx - 1, ny), (nx + 1, ny)], fill=P['nose'])
    my = ny + s(4)
    if mouth in ('open', 'hurt'):
        ell(d, nx, my + s(1), s(5), s(3) if mouth == 'open' else s(2), P['mouth'])
        if mouth == 'open':
            d.rectangle([nx - s(4), my - 1, nx + s(4), my], fill=P['tooth'])
            d.rectangle([nx + s(1), my - 1, nx + s(1) + 1, my], fill=P['gold'])
            ell(d, nx + 1, my + s(3), s(2), 1, P['tongue'])
    elif mouth == 'dizzy':
        d.line([(nx - s(6), my), (nx - s(3), my - 1), (nx, my + 1), (nx + s(3), my - 1), (nx + s(6), my)], fill=P['mouth'])
    else:
        # sonrisa pícara de lado (sube más por la derecha) con el diente de oro
        d.line([(nx - s(6), my - 1), (nx - s(3), my + 1), (nx + s(4), my + 1), (nx + s(7), my - 3)], fill=P['mouth'])
        d.rectangle([nx + s(1), my + 2, nx + s(1) + 1, my + 3], fill=P['gold'])
        if mouth == 'grin':
            d.rectangle([nx - s(3), my + 1, nx + s(4), my + 2], fill=P['tooth'])
            d.rectangle([nx + s(1), my + 1, nx + s(1) + 1, my + 3], fill=P['gold'])
    if 'parche' in on:
        eyepatch(d, cx, cy, k, eyes)
    if 'sombrero' in on:
        hat(d, cx, cy, k)


def _tail(d, dy=0, sway=0, pin=False):
    """La cola larga que sale del trasero, da la vuelta por detrás y sube en espiral; en la punta, una manita (su giro de
    monstruo). Con `pin`, la manita levanta el rodillo del panadero (lo devuelve)."""
    pts = [(32, 68 + dy, 3), (20, 69 + dy, 3), (11, 63 + dy, 3), (6, 53 + dy, 3), (7, 43 + dy, 3), (12 + sway, 35 + dy, 3),
           (19 + sway, 32 + dy, 2.6), (24 + sway, 35 + dy, 2.4)]
    bk.tube(d, pts, P['coat_dark'], P['coat'], P['coat_mid'])
    hx, hy = 26 + sway, 31 + dy
    if pin:
        _rolling_pin(d, hx + 1, hy - 4)
    ell(d, hx, hy, 3, 3, P['coat_dark'])
    ell(d, hx, hy, 2, 2, P['cream'])
    d.point([(hx + 2, hy - 2), (hx - 1, hy - 3)], fill=P['cream'])


def _rolling_pin(d, x, y):
    """El rodillo de amasar del panadero, en horizontal y centrado en (x, y)."""
    d.rounded_rectangle([x - 7, y - 2, x + 7, y + 2], radius=2, fill=P['pin_dk'])
    d.rectangle([x - 6, y - 1, x + 6, y + 1], fill=P['pin'])
    d.line([(x - 5, y - 1), (x + 5, y - 1)], fill=P['pin_hi'])
    for hx in (x - 10, x + 9):
        d.rectangle([hx, y - 1, hx + 1, y + 1], fill=P['pin_dk'])


def _arm(d, shoulder, fist, far, hand=True):
    """Brazo largo de mono (el de la manada); sin `hand`, solo la manga peluda hasta la muñeca (debajo del garfio)."""
    if hand:
        mk.arm(d, P, shoulder, fist, far)
        return
    d.line([shoulder, fist], fill=P['outline'], width=11)
    ell(d, shoulder[0], shoulder[1], 5, 5, P['outline'])
    d.line([shoulder, fist], fill=P['coat_mid'], width=9)
    ell(d, shoulder[0], shoulder[1], 4, 4, P['coat_mid'])


def _head_at(dy=0, phase=0, sit=False, near='rest', eyes='open', mouth='smile', armor=bk.ARMOR_PIECES, **_pose):
    """Dónde y cómo va la cabeza en un cuadro con esa pose."""
    dy += SIT if sit else 0
    return (HX, HY + dy + (1 if phase else 0)), dict(eyes=eyes, mouth=mouth, armor=armor)


def _shoulders(dy=0, sit=False):
    lift = SIT if sit else 0
    return (BX + 10, BY - 11 + dy + lift), (BX - 12, BY - 11 + dy + lift)


def near_fist(dy=0, sit=False, near='rest', **_pose):
    """Dónde queda el puño de delante (centro, en el lienzo sin contorno) en un cuadro con esa pose."""
    return bk.fist(_shoulders(dy, sit)[0], NEAR, near, ARM_L)


def head_box(**pose):
    (hx, hy), kw = _head_at(**pose)
    return bk.head_box(head, (W, H), hx, hy, **kw)


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False, phase=0,
          armor=bk.ARMOR_PIECES):
    """Un cuadro de la celda (mirando a la derecha, los pies en la última fila) con `armor` piezas aún puestas."""
    on = bk.worn(ARMOR, armor)
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    (hx, hy), hkw = _head_at(dy, phase, sit, near, eyes, mouth, armor)
    near_sh, far_sh = _shoulders(dy, sit)
    lift = SIT if sit else 0
    bx, by = BX, BY + dy + lift
    near_f = bk.fist(near_sh, NEAR, near, ARM_L)
    far_f = bk.fist(far_sh, FAR, far, ARM_L)
    # detrás de todo: la cola, la chimenea del peto y el brazo de atrás
    _tail(d, dy=dy // 2 + (4 if sit else 0), sway=1 if phase else 0, pin=sit)
    if 'core' in on:
        chimney(d, bx - 16, by - 24)
    _arm(d, far_sh, far_f, True)
    if not sit:
        bk.paw(d, P, bx - 10, GROUND, far=True, w=8, h=6)
    # el cuerpo: barrigón, peludo, con la barriga clara
    fluff(d, bx, by, 20, 18 - squash, P['coat_dark'], r=2, n=26)
    fluff(d, bx, by - 1, 19, 17 - squash, P['coat'], r=2, n=26)
    ell(d, bx + 4, by + 3, 11, 12 - squash, P['cream'])
    ell(d, bx - 8, by - 12, 8, 3, P['coat_mid'])
    if 'core' in on:
        peto(d, bx - 1, by - 4 - squash // 2, phase)
    head(d, hx, hy, **hkw)
    if sit:
        bk.sole(d, P, 64, GROUND - 6, 6)
        bk.sole(d, P, 78, GROUND - 7, 6)
        # el engranaje-núcleo, roto en el suelo
        bk.core(d, 92, GROUND - 6, r=5, phase=0.3, broken=True)
    else:
        bk.paw(d, P, bx + 10, GROUND, w=9, h=6)
    hooked = 'garfio' in on
    _arm(d, near_sh, near_f, False, hand=not hooked)
    if hooked:
        hook_arm(d, near_sh, near_f)
    if hold:
        bk.paste_proj(im, projectile(1), near_f[0] + (3 if hooked else 0), near_f[1] - (13 if hooked else 9))
    fly = near_sh[1] + 2
    if proj == 1:
        bk.paste_proj(im, projectile(0), near_f[0] + RELEASE[0] + (3 if hooked else 0), near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(1), W - 8, fly)
    d = ImageDraw.Draw(im)
    if stars in (1, 2):
        bk.stars(d, P, stars, (hx, 12 + dy), spread=27)
    elif stars == 3:
        bk.stars(d, P, 3, (hx, 10 + dy + lift), phase=phase * 3, spread=17)
    if eyes == 'x':
        bk.sweat(d, P, hx + 21, hy - 6)
    out = bk.finish(im, P)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 14, P['banana'])
    # vapor (encima, sin contorno: es aire): la chimenea echa una bocanada al respirar; el engranaje roto, un hilito
    d = ImageDraw.Draw(out)
    if 'core' in on and not sit:
        cx_, cy_ = bx - 16 + 1, by - 24 + 1
        bk.puff(d, cx_ - 1, cy_ - 4 - phase, 2 + phase)
        bk.puff(d, cx_ - 4 - phase, cy_ - 9 - phase * 2, 1 + phase)
        if eyes == 'x':
            bk.puff(d, cx_ + 3, cy_ - 12, 2)
    if sit:
        bk.puff(d, 93 + phase, GROUND - 12 - phase * 2, 1 + phase)
    return out


def animations():
    """Las cuatro animaciones con toda la armadura (`defeated`, sin ninguna)."""
    return armored_animations()[0]


def armored_animations():
    return bk.armored_animations(frame)


def armor_piece(name):
    """Una pieza suelta (la que sale volando al perderla), contorneada; cabe en `bk.PIECE_CELL`."""
    if name == 'sombrero':
        im = layer(26, 14)
        hat(ImageDraw.Draw(im), 13, 16, k=0.52)
    elif name == 'parche':
        im = layer(22, 20)
        eyepatch(ImageDraw.Draw(im), 13, 12, k=1.3)
    elif name == 'garfio':
        im = layer(26, 26)
        hook_arm(ImageDraw.Draw(im), (4, 6), (14, 16), k=0.9)
    elif name == 'core':
        im = layer(26, 26)
        d = ImageDraw.Draw(im)
        chimney(d, 5, 3, k=0.7)
        peto(d, 14, 14)
    else:
        raise KeyError(name)
    im = im.crop(im.getbbox())
    return bk.finish(im, P)


# ------------------------------------------------------------------ retrato y escudos


def portrait():
    """Busto de 48×48: el peto con el engranaje-núcleo, la cabeza con el parche y el tricornio."""
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    fluff(d, 23, 45, 18, 8, P['coat'], r=2, n=18)
    peto(d, 22, 46, 0, k=0.75)
    head(d, 23, 27, k=0.76, rim=True)
    return bk.finish(im, P)


def emblem_large():
    """La cabeza con su tricornio y el parche, para el escudo grande."""
    im = layer(44, 38)
    d = ImageDraw.Draw(im)
    head(d, 22, 24, k=0.76, rim=True)
    return bk.finish(im, P)


def emblem_small():
    """La cara del mapa de papel (20×20), para el escudo pequeño."""
    return paper_face()


def paper_face():
    """La cara de 20×20 del mapa de papel (`map_paper`): el tricornio gris con el ribete de latón, las orejas redondas a los
    lados, el antifaz claro, un ojo y el parche de latón con la lente azul. Se lee «mono pirata» a 20 px."""
    import map_paper as mp
    from map_nodes import LINE, put
    img = layer(mp.STOP, mp.STOP)
    br, bd, sk = C('#8a5a34'), C('#5e3a20'), C('#f0c896')
    tin, tin_dk, tin_hi = TIN['tin'], TIN['tin_dk'], TIN['tin_hi']
    brass, brass_dk = TIN['brass'], TIN['brass_dk']
    # orejas y cabeza
    for ex in (2.6, 16.6):
        mp.ell(img, ex, 11.5, 2.4, 2.6, br)
        mp.ell(img, ex, 11.5, 1.1, 1.3, sk)
    mp.ell(img, 9.6, 11.6, 6.4, 6.6, br)
    mp.ell(img, 7.4, 10.4, 2.6, 2.4, sk)                    # antifaz en corazón
    mp.ell(img, 12.0, 10.4, 2.6, 2.4, sk)
    mp.ell(img, 9.8, 14.4, 4.4, 3.0, sk)
    # el tricornio: copa, ala en «V» con los picos de los lados en alto y ribete de latón
    HAT = ['.......tTTTm........',
           '......tTTTTTm.......',
           '.BBB.tTTTTTTTm.BBBb.',
           '.BTTBBTTTTTTTBBmmB..',
           '..BTTTTTTggTTTmmB...',
           '...BBTTTTggTTmmBB...',
           '.....BBBTTTmBBB.....',
           '.......BBBBB........']
    pal = {'T': tin, 't': tin_hi, 'm': tin_dk, 'B': brass, 'b': brass_dk, 'g': C('#a8762a')}
    for j, row in enumerate(HAT):
        for i, ch in enumerate(row):
            if ch in pal:
                put(img, i, j + 1, pal[ch])
    # el ojo de delante y el parche de latón con la lente azul
    mp.eyes(img, 10, xs=(11,))
    for x, y in ((5, 9), (6, 9), (7, 9), (5, 10), (7, 10), (5, 11), (6, 11), (7, 11)):
        put(img, x, y, brass)
    put(img, 6, 10, P['lens'])
    put(img, 8, 8, P['strap'])
    put(img, 4, 10, P['strap'])
    # nariz, sonrisa pícara y diente de oro
    put(img, 9, 13, bd)
    put(img, 11, 13, bd)
    for x in range(8, 13):
        put(img, x, 15, bd)
    put(img, 7, 14, bd)
    put(img, 13, 14, bd)
    put(img, 10, 16, P['gold'])
    return mp.edge(img, LINE)
