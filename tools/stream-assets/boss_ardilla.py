"""
Jefa de la zona 1 (el bosque): **Zip**, la ardilla, plan Bullet (1 min). Ficha: `docs/personajes/jefes/ardilla.md`.

Una ardilla roja piloto de carreras, pícara y con prisa, con la **armadura de hojalata** de Antirex. Se le ve la ardilla por
todas partes: la **cola en penacho** que sube pegada a la espalda y se riza hacia atrás en lo alto, los **mechones de las
orejas** que asoman por el casco, las **paletas** y los mofletes. Encima, cuatro piezas de lata con remaches de latón que pierde
una por golpe (`ARMOR`, en ese orden):

  1. `casco`: casco de hojalata en punta de **bala**, con la punta y el aro de latón; las orejas salen por dos ranuras;
  2. `cola`: tres aros de lata que blindan la cola (la punta rizada queda fuera, esponjosa);
  3. `hombrera`: la hombrera del brazo de lanzar, una cúpula con dos láminas y un engranaje que gira;
  4. `core`: el peto con el **engranaje-núcleo** que brilla naranja y suelta vapor (lo último que se rompe).

Las gafas de aviadora (conduce la bellotamóvil) y la **manopla de horno** de cuadros (la pista del panadero) no son armadura:
las lleva siempre. Tira **bellotas** con sombrerito de latón, muy deprisa. Vencida, se sienta mareada, ya sin armadura, y el
engranaje roto queda a sus pies.
"""
import math

from PIL import ImageDraw

import boss_kit as bk
import monster_kit as mk
from monster_kit import ell, fluff
from pixel import C, layer

META = {'id': 'ardilla', 'animal': 'ardilla', 'name': 'Zip', 'zone': 1, 'plan': 'Bullet', 'minutes': 1,
        'cell': (100, 84), 'throws': 'bellotas con sombrerito de latón',
        'notes': 'ardilla roja piloto con la armadura de hojalata de Antirex: casco en punta de bala con las orejas '
                 'asomando, cola en penacho blindada con aros de lata, hombrera con engranaje y peto con el '
                 'engranaje-núcleo naranja; gafas de aviadora y manopla de horno de cuadros; pierde una pieza por golpe'}

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

ARMOR = ('casco', 'cola', 'hombrera', 'core')

T = bk.TIN
P = dict(
    coat=C('#c8582a'), coat_mid=C('#e47c42'), coat_dark=C('#8e3a1c'), coat_deep=C('#5e2412'),
    cream=C('#fbe6c0'), cream_shade=C('#e0b986'), tooth=C('#fffaf0'),
    tail=C('#d0662e'), tail_hi=C('#f4a05c'), tail_dk=C('#963e1c'),
    pupil=C('#2a1a14'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), eye_mean=C('#fff4dc'), outline=bk.LINE,
    lid=C('#c8582a'), brow=C('#5e2412'), blush=C('#e8a868'),
    strap=C('#5a3418'), lens=C('#8fd8f4'), lens_hi=C('#e6f8ff'),
    nose=C('#5a2216'), mouth=C('#6a2420'), tongue=C('#ff8f78'),
    mitt=C('#e5483f'), mitt_check=C('#fff4e4'),
    acorn=C('#b8783a'), acorn_hi=C('#e2a860'), acorn_dk=C('#8a5226'), cap=C('#6e4424'),
    star=C('#ffd24a'), pad=C('#f2a0a8'), sweat=C('#9fd8ff'),
    **T,
)

ARM_L = 20
RELEASE = bk.RELEASE
# Al soltar (`throw[1]`), el puño va más bajo que el estándar: con la boca abierta, a la altura de la cara parecería que se
# come lo que lanza.
NEAR = dict(bk.NEAR, release=(1.0, 0.1))

BX, BY = 54, 60          # centro del cuerpo (de pie, en el lienzo sin contorno; en la celda, +1)
HX, HY = 64, 33          # centro de la cabeza
LIGHT = (-0.6, -0.8)     # de dónde viene la luz (arriba a la izquierda)


# ------------------------------------------------------------------ lo que tira


def projectile(phase=0):
    """Bellota de 10×12 con el sombrerito de latón de Antirex (dos remaches) y la nuez brillante; en `phase` 1 se inclina."""
    im = layer(10, 12)
    d = ImageDraw.Draw(im)
    ell(d, 5, 7, 4, 4, P['acorn'])
    d.point([(7, 8), (6, 10), (8, 7)], fill=P['acorn_dk'])
    ell(d, 3, 7, 1, 2, P['acorn_hi'])
    d.point([(5, 11)], fill=P['acorn_dk'])
    d.rounded_rectangle([0, 2, 9, 5], radius=2, fill=T['brass_dk'])
    d.rectangle([1, 2, 8, 4], fill=T['brass'])
    d.line([(1, 2), (6, 2)], fill=T['brass_hi'])
    d.point([(3, 4), (6, 4)], fill=T['brass_dk'])
    d.line([(5, 0), (6, 1)] if phase == 0 else [(3, 0), (4, 1)], fill=P['cap'])
    if phase:
        im = im.rotate(-25, resample=0, center=(5, 6))
    return bk.finish(im, P)


# ------------------------------------------------------------------ la cola


def _tail_pts(dy=0, droop=0):
    """El espinazo de la cola (x, y, r): sale de la espalda, sube pegada a ella en penacho y en lo alto se riza hacia atrás."""
    pts = [(42, 72, 5), (34, 67, 7), (29, 58, 9), (27, 47, 10), (27, 36, 10), (25, 25, 9), (20, 16, 8), (13, 12, 7),
           (8, 14, 5), (6, 19, 4), (8, 23, 3)]
    return [(x, y + dy + (droop if i > 4 else 0), r) for i, (x, y, r) in enumerate(pts)]


def _dir(path, i):
    """La dirección (unitaria) de la cola en el punto `i`."""
    j0, j1 = max(0, i - 2), min(len(path) - 1, i + 2)
    tx, ty = path[j1][0] - path[j0][0], path[j1][1] - path[j0][1]
    n = math.hypot(tx, ty) or 1.0
    return tx / n, ty / n


def _lit_normal(ux, uy):
    """La normal de la cola que mira hacia la luz."""
    nx, ny = -uy, ux
    if nx * LIGHT[0] + ny * LIGHT[1] < 0:
        nx, ny = -nx, -ny
    return nx, ny


def _tail(d, pts):
    """La cola en penacho: borde en mechones (el radio sube y baja), banda de luz del lado de la luz y una raya de pelo oscuro
    del otro. Devuelve el camino (x, y, r) para ponerle los aros."""
    path = bk.chain(pts)
    wob = lambda i, r: r + (1.2 if (i // 3) % 2 == 0 else 0) * min(1.0, r / 6)
    for i, (x, y, r) in enumerate(path):
        rr = round(wob(i, r)) + 1
        ell(d, round(x), round(y), rr, rr, P['tail_dk'])
    for i, (x, y, r) in enumerate(path):
        rr = round(wob(i, r))
        ell(d, round(x), round(y), rr, rr, P['tail'])
    for i, (x, y, r) in enumerate(path):
        if r >= 3:
            nx, ny = _lit_normal(*_dir(path, i))
            rr = max(1, round(r * 0.32))
            ell(d, round(x + nx * r * 0.5), round(y + ny * r * 0.5), rr, rr, P['tail_hi'])
    # mechones de pelo: trazos cortos que siguen la cola, alternando hacia dentro y hacia el centro
    for i, (x, y, r) in enumerate(path):
        if i % 6 == 0 and r >= 5:
            ux, uy = _dir(path, i)
            nx, ny = _lit_normal(ux, uy)
            off = 0.55 if (i // 6) % 2 == 0 else 0.15
            x0, y0 = x - nx * r * off, y - ny * r * off
            d.line([(round(x0), round(y0)), (round(x0 + ux * 3 - nx), round(y0 + uy * 3 - ny))], fill=P['tail_dk'])
    return path


def _ring(d, x, y, ux, uy, r, w=3.0):
    """Un aro de lata que envuelve la cola en (x, y): `ux, uy` es la dirección de la cola y `r` su radio ahí."""
    nx, ny = _lit_normal(ux, uy)
    half = r + 2

    def quad(a, b):
        return [(round(x - ux * a + nx * b), round(y - uy * a + ny * b)), (round(x + ux * a + nx * b), round(y + uy * a + ny * b)),
                (round(x + ux * a - nx * b), round(y + uy * a - ny * b)), (round(x - ux * a - nx * b), round(y - uy * a - ny * b))]

    d.polygon(quad(w, half), fill=T['tin_deep'])
    d.polygon(quad(w - 1, half - 1), fill=T['tin_mid'])
    d.polygon([(round(x - ux * (w - 1) + nx * (half - 1)), round(y - uy * (w - 1) + ny * (half - 1))),
               (round(x + ux * (w - 1) + nx * (half - 1)), round(y + uy * (w - 1) + ny * (half - 1))),
               (round(x + ux * (w - 1) - nx * 1), round(y + uy * (w - 1) - ny * 1)),
               (round(x - ux * (w - 1) - nx * 1), round(y - uy * (w - 1) - ny * 1))], fill=T['tin'])
    d.line([(round(x + nx * (half - 2)), round(y + ny * (half - 2))), (round(x + nx * 2), round(y + ny * 2))], fill=T['tin_hi'])
    bk.rivet(d, round(x - nx * (half - 4)), round(y - ny * (half - 4)))


TAIL_RINGS = (0.16, 0.33, 0.50)    # dónde van los aros, en fracción del largo de la cola (la punta rizada queda fuera)


def _tail_armor(d, path):
    """La cola blindada: tres aros de lata en la parte que sube por la espalda."""
    n = len(path)
    for t in TAIL_RINGS:
        i = min(n - 1, round(t * (n - 1)))
        x, y, r = path[i]
        _ring(d, x, y, *_dir(path, i), r)


# ------------------------------------------------------------------ cabeza


def _goggles(d, cx, y, k=1.0):
    """Las gafas de aviadora: correa de cuero y dos cristales con aro de latón."""
    s = lambda v: round(v * k)
    d.line([(cx - s(15), y + 1), (cx + s(14), y)], fill=P['strap'], width=max(2, s(2)))
    for gx in (-s(5), s(5)):
        ell(d, cx + gx, y, s(3) + 1, s(3) + 1, P['outline'])
        ell(d, cx + gx, y, s(3), s(3), T['brass'])
        ell(d, cx + gx, y, max(1, s(2)), max(1, s(2)), P['lens'])
        d.point([(cx + gx - 1, y - 1)], fill=P['lens_hi'])


EARS = ((-11, -1), (10, 1))       # dónde salen las orejas (x respecto al centro de la cabeza) y hacia dónde se inclina el mechón


def _ears(d, cx, cy, k=1.0, slots=False):
    """Las orejas con su mechón largo (lo más «ardilla» de la cabeza); con el casco asoman por dos ranuras oscuras."""
    s = lambda v: round(v * k)
    for ex, lean in EARS:
        x, y = cx + s(ex), cy - s(13)
        if slots:
            ell(d, x, y + s(1), s(4), s(2), T['tin_deep'])
        ell(d, x, y - s(2), s(4), s(5), P['coat_dark'])
        ell(d, x, y - s(2), s(3), s(4), P['coat'])
        ell(d, x, y - s(1), max(1, s(2) - 1), s(2), P['cream_shade'])
        tip = y - s(10)
        d.line([(x, y - s(5)), (x + lean, tip + s(2))], fill=P['coat_deep'], width=max(2, s(3)))
        d.line([(x + lean, tip + s(2)), (x + lean * 2, tip)], fill=P['coat_deep'], width=max(1, s(2)))


def _helmet(d, cx, cy, k=1.0):
    """El casco de hojalata en punta de **bala**: la cúpula alta y apuntada con su punta de latón, una banda de luz a la izquierda,
    sombra a la derecha y abajo el aro de latón con remaches."""
    s = lambda v: round(v * k)
    brim, apex, hw = cy - s(8), cy - s(27), s(15)
    rows = []
    for y in range(apex, brim + 1):
        u = (brim - y) / max(1, brim - apex)
        rows.append((y, hw * max(0.0, 1 - u ** 1.8) ** 0.62))
    for y, half in rows:
        d.line([(round(cx - half) - 1, y), (round(cx + half) + 1, y)], fill=T['tin_deep'])
    d.line([(cx - 1, apex - 1), (cx + 1, apex - 1)], fill=T['tin_deep'])
    for y, half in rows[1:]:
        if half >= 0.5:
            d.line([(round(cx - half), y), (round(cx + half), y)], fill=T['tin'])
            d.line([(round(cx + half * 0.4), y), (round(cx + half), y)], fill=T['tin_mid'])
            if half > 3:
                d.line([(round(cx - half * 0.62), y), (round(cx - half * 0.62) + (1 if half > 7 else 0), y)], fill=T['tin_hi'])
    # una costura de remaches en medio, de la punta al aro
    for y in range(apex + s(6), brim - s(2), max(3, s(4))):
        bk.rivet(d, cx - 1, y)
    # la punta de latón
    ell(d, cx, apex, 2, 2, T['brass_dk'])
    ell(d, cx, apex, 1, 1, T['brass'])
    d.point([(cx - 1, apex - 1)], fill=T['brass_hi'])
    # el aro de latón
    d.rectangle([cx - hw - 1, brim - 2, cx + hw + 1, brim + 1], fill=T['brass_dk'])
    d.line([(cx - hw, brim - 1), (cx + hw, brim - 1)], fill=T['brass'])
    d.line([(cx - hw, brim - 1), (cx + s(5), brim - 1)], fill=T['brass_hi'])
    d.line([(cx - hw, brim), (cx + hw, brim)], fill=T['brass'])


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', rim=False, helmet=True):
    """Cabeza de ardilla roja: cráneo esponjoso, mofletes crema, hocico corto algo adelantado, ojos de jefa, nariz, boca pícara
    con las paletas y las gafas de aviadora. `helmet`: con el casco de hojalata (las orejas asoman por las ranuras y las gafas
    van en el casco); sin él, las orejas enteras y las gafas en la frente. `rim` la separa con un filo oscuro de lo que tiene
    detrás (la cola, en el retrato y el escudo)."""
    s = lambda v: round(v * k)
    if rim:
        fluff(d, cx, cy, s(15) + 1, s(13) + 1, P['outline'], r=2, n=22)
    if not helmet:
        _ears(d, cx, cy, k)
    fluff(d, cx, cy, s(15), s(13), P['coat'], r=2, n=22)
    ell(d, cx - s(5), cy - s(8), s(6), s(3), P['coat_mid'])
    # mofletes crema y hocico corto, algo adelantado
    ell(d, cx - s(8), cy + s(6), s(6), s(5), P['cream'])
    ell(d, cx + s(9), cy + s(6), s(7), s(5), P['cream'])
    ell(d, cx + s(3), cy + s(4), s(6), s(5), P['cream'])
    ell(d, cx + s(2), cy + s(11), s(5), s(2), P['cream_shade'])
    if helmet:
        _helmet(d, cx, cy, k)
        _ears(d, cx, cy, k, slots=True)
        _goggles(d, cx, cy - s(12), k)
    else:
        _goggles(d, cx, cy - s(10), k)
    ew, eh = s(8), s(9)
    bk.eye_pair(d, P, (cx - s(10), cy - s(4), ew - 1, eh - 1), (cx + s(3), cy - s(5), ew, eh), eyes)
    # nariz y boca pícara (una comisura más alta) con las paletas
    nx, ny = cx + s(3), cy + s(4)
    d.rectangle([nx - 2, ny, nx + 1, ny + 1], fill=P['nose'])
    d.point([(nx - 1, ny)], fill=P['coat_mid'])
    my = ny + s(4)
    if mouth in ('open', 'hurt'):
        ell(d, nx, my + s(2), s(4), s(3) if mouth == 'open' else s(2), P['mouth'])
        d.rectangle([nx - 2, my, nx + 1, my + s(2)], fill=P['tooth'])
        if mouth == 'open':
            ell(d, nx + 1, my + s(4), s(2), 1, P['tongue'])
    else:
        lift = 0 if mouth == 'dizzy' else 1
        d.line([(nx - s(5), my), (nx - s(2), my + 1), (nx + s(2), my + 1), (nx + s(5), my - lift - (1 if mouth == 'grin' else 0))],
               fill=P['mouth'])
        d.rectangle([nx - 2, my + 1, nx + 1, my + s(3) + (1 if mouth == 'grin' else 0)], fill=P['tooth'])
        d.line([(nx - 1 + (1 if k < 1 else 0), my + 1), (nx - 1 + (1 if k < 1 else 0), my + s(3))], fill=P['cream_shade'])


# ------------------------------------------------------------------ cuerpo y piezas


def _mitt(d, x, y):
    """La manopla de horno (la pista del panadero): cuadros 2×2 rojo/crema, puño blanco abajo y pulgar al lado."""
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


def _pauldron(d, x, y, phase=0):
    """La hombrera: una lámina que asoma por debajo y encima la cúpula de lata con el ribete de latón, la punta (como el casco),
    remaches y un engranaje que gira."""
    ell(d, x + 1, y + 6, 7, 4, T['tin_deep'])
    ell(d, x + 1, y + 6, 6, 3, T['tin_dk'])
    d.line([(x - 3, y + 4), (x + 4, y + 4)], fill=T['tin_mid'])
    ell(d, x, y, 9, 7, T['tin_deep'])
    ell(d, x, y, 8, 6, T['tin'])
    d.chord([x - 8, y - 6, x + 8, y + 6], 300, 90, fill=T['tin_mid'])
    ell(d, x - 3, y - 3, 3, 2, T['tin_hi'])
    d.arc([x - 8, y - 6, x + 8, y + 6], 25, 155, fill=T['brass'], width=2)
    d.arc([x - 9, y - 7, x + 9, y + 7], 25, 155, fill=T['brass_dk'])
    ell(d, x, y - 7, 1, 1, T['brass'])
    d.point([(x, y - 8)], fill=T['brass_hi'])
    bk.gear(d, x + 1, y, 3, teeth=7, phase=phase * 0.5)
    bk.rivet(d, x - 6, y)
    bk.rivet(d, x + 6, y - 2)


def _peto(d, cx, top, bottom, squash=0, phase=0, half=12):
    """El peto de hojalata sobre el pecho: placa en escudo con su gola de latón arriba, la arista de luz, remaches y en medio
    el engranaje-núcleo que brilla naranja."""
    bottom -= squash
    d.rounded_rectangle([cx - half - 1, top - 1, cx + half + 1, bottom - 6], radius=5, fill=T['tin_deep'])
    ell(d, cx, bottom - 7, half, 7, T['tin_deep'])
    d.rounded_rectangle([cx - half, top, cx + half, bottom - 6], radius=4, fill=T['tin'])
    ell(d, cx, bottom - 7, half - 1, 6, T['tin'])
    # sombra a la derecha y luz a la izquierda
    d.rectangle([cx + 5, top + 3, cx + half - 1, bottom - 8], fill=T['tin_mid'])
    ell(d, cx + 5, bottom - 7, half - 6, 5, T['tin_mid'])
    d.line([(cx - half + 3, top + 3), (cx - half + 3, bottom - 8)], fill=T['tin_hi'])
    # la gola de latón
    d.rounded_rectangle([cx - half - 1, top - 2, cx + half + 1, top + 1], radius=1, fill=T['brass_dk'])
    d.line([(cx - half, top - 1), (cx + half, top - 1)], fill=T['brass'])
    d.line([(cx - half, top - 1), (cx + 2, top - 1)], fill=T['brass_hi'])
    for rx, ry in ((cx - 8, top + 3), (cx + 8, top + 3), (cx - 8, bottom - 9), (cx + 8, bottom - 9)):
        bk.rivet(d, rx, ry)
    bk.core(d, cx, top + 10, r=5, phase=phase * 0.5)


def _head_at(dy=0, phase=0, sit=False, eyes='open', mouth='smile', armor=bk.ARMOR_PIECES, **_pose):
    """Dónde y cómo va la cabeza en un cuadro con esa pose."""
    dy += 5 if sit else 0
    return (HX, HY + dy + (1 if phase else 0)), dict(eyes=eyes, mouth=mouth, helmet='casco' in bk.worn(ARMOR, armor))


def _near_shoulder(by):
    return (46, by - 7)


def near_fist(dy=0, sit=False, near='rest', **_pose):
    """Dónde queda el puño de delante (centro, en el lienzo sin contorno) en un cuadro con esa pose."""
    return bk.fist(_near_shoulder(BY + dy + (5 if sit else 0)), NEAR, near, ARM_L)


def head_box(**pose):
    (hx, hy), kw = _head_at(**pose)
    return bk.head_box(head, (W, H), hx, hy, **kw)


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False, phase=0,
          armor=bk.ARMOR_PIECES):
    """Un cuadro de pie (o sentada) con `armor` piezas puestas (4 entera … 0 sin nada; ver `ARMOR`)."""
    wear = bk.worn(ARMOR, armor)
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    (hx, hy), hkw = _head_at(dy, phase, sit, eyes, mouth, armor)
    if sit:
        dy += 5
    by = BY + dy
    path = _tail(d, _tail_pts(dy=max(0, dy // 2) + (3 if sit else 0) + (1 if phase else 0), droop=3 if sit else 0))
    if 'cola' in wear:
        _tail_armor(d, path)

    far_sh = (66, by - 9)
    near_sh = _near_shoulder(by)
    far_f = bk.fist(far_sh, bk.FAR, far, ARM_L)
    near_f = near_fist(dy, False, near)          # `dy` ya lleva lo de sentarse

    if not sit:
        bk.paw(d, P, 46, GROUND, far=True, w=8)
    mk.arm(d, P, far_sh, far_f, True)
    fluff(d, BX, by, 18, 18 - squash, P['coat_dark'], r=2, n=26)
    fluff(d, BX, by - 1, 17, 17 - squash, P['coat'], r=2, n=26)
    ell(d, BX + 4, by + 3, 11, 12 - squash, P['cream'])
    if 'core' in wear:
        _peto(d, BX + 4, by - 12, by + 15, squash, phase)
    head(d, hx, hy, **hkw)
    if sit:
        bk.sole(d, P, 64, GROUND - 6, 6)
        bk.sole(d, P, 80, GROUND - 7, 6)
        if armor == 0:
            bk.core(d, 91, GROUND - 4, r=4, broken=True)
    else:
        bk.paw(d, P, 63, GROUND, w=9)
    mk.arm(d, P, near_sh, near_f, False)
    if 'hombrera' in wear:
        _pauldron(d, near_sh[0], near_sh[1] - 2, phase)
    _mitt(d, *near_f)
    if hold:
        bk.paste_proj(im, projectile(0), near_f[0], near_f[1] - 10)
        d = ImageDraw.Draw(im)
    fly = near_sh[1] + 6
    if proj == 1:
        bk.paste_proj(im, projectile(1), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(0), W - 7, fly)
    d = ImageDraw.Draw(im)
    if stars in (1, 2):
        bk.stars(d, P, stars, (hx, 12 + dy), spread=22, top=2)
    elif stars == 3:
        bk.stars(d, P, 3, (hx, 10 + dy), phase=phase * 3, spread=17, top=2)
    if eyes == 'x':
        bk.sweat(d, P, hx + 19, hy - 6)
    out = bk.finish(im, P)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 14, P['tail_hi'])
    if 'core' in wear and phase and not stars:
        bk.puff(ImageDraw.Draw(out), BX - 11, by - 21, 2)       # el núcleo suelta vapor por la espalda al respirar
    return out


def armored_animations():
    return bk.armored_animations(frame)


def animations():
    """Las cuatro animaciones con la armadura entera (`defeated`, sin ella)."""
    return armored_animations()[0]


# ------------------------------------------------------------------ piezas sueltas


def armor_piece(name):
    """Cada pieza suelta (la que sale volando en la tarjeta del golpe), contorneada y dentro de `bk.PIECE_CELL`."""
    if name == 'casco':
        im = layer(26, 26)
        d = ImageDraw.Draw(im)
        _helmet(d, 12, 31, k=0.82)
        for x in (4, 20):                              # las ranuras de las orejas
            d.rectangle([x - 1, 13, x + 1, 17], fill=T['tin_deep'])
    elif name == 'cola':
        im = layer(26, 26)
        d = ImageDraw.Draw(im)
        for i in range(3):
            _ring(d, 8 + i * 5, 18 - i * 6, 0.6, -0.8, 6 - i // 2)
    elif name == 'hombrera':
        im = layer(22, 22)
        d = ImageDraw.Draw(im)
        _pauldron(d, 10, 8)
    elif name == 'core':
        im = layer(26, 28)
        d = ImageDraw.Draw(im)
        _peto(d, 12, 3, 26, half=10)
    else:
        raise KeyError(name)
    im = im.crop(im.getbbox())
    return bk.finish(im, P)


# ------------------------------------------------------------------ retrato, escudos y mapa de papel


def portrait():
    """Busto con la armadura entera: la cola blindada sube por detrás y se riza, el casco con las orejas, las gafas y el núcleo."""
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    path = _tail(d, [(10, 47, 6), (7, 37, 7), (6, 27, 7), (7, 17, 6), (10, 10, 5), (14, 6, 3), (17, 5, 2)])
    _ring(d, *path[len(path) // 3][:2], *_dir(path, len(path) // 3), 6)
    fluff(d, 26, 47, 16, 8, P['coat'], r=2, n=18)
    _peto(d, 27, 40, 60)
    head(d, 26, 27, k=0.86, rim=True)
    return bk.finish(im, P)


def emblem_large():
    """El emblema del escudo grande: la cabeza con el casco y la cola blindada que asoma por detrás."""
    im = layer(42, 44)
    d = ImageDraw.Draw(im)
    path = _tail(d, [(9, 45, 5), (6, 35, 6), (5, 25, 6), (6, 16, 5), (9, 9, 4), (13, 6, 3), (16, 5, 2)])
    _ring(d, *path[len(path) // 3][:2], *_dir(path, len(path) // 3), 5)
    head(d, 24, 27, k=0.82, rim=True)
    return bk.finish(im, P)


# La cara de papel, píxel a píxel (20×20; el contorno lo pone `edge`). o/c/d pelo (claro, sombra, mechón) · e crema · w paletas ·
# k ojos · n nariz · B/T/t/m hojalata (borde, lata, luz, sombra) · L/l latón · G cristal · y correa · R/r/q cola (pelo, luz, sombra).
FACE20 = ['....................',
          '.d....LL....d..rrr..',
          '.dd..BTTB..dd.rRRRr.',
          '..dcBtTTmB.cd.rRRRRr',
          '..ccBtTTTmBcc.rRqRRr',
          '..cBtTTTTTmBc.rRqRRr',
          '...BtTTTTTmB..rRRqRr',
          '..LGGLLLLGGLL..rRqRr',
          '.cLGGLLLLGGLc..rRqRr',
          '.oowkooooowko.rRRqr.',
          '.ookkoooookko.rRqRr.',
          'oeeoooonnooeeorRqRr.',
          'oeeeeooooeeeeorqRr..',
          '.oeeeeeeeeeeeorRqr..',
          '.ooeeeewweeeo.rRr...',
          '..ooeeewweeo..Rr....',
          '...ooooooooo.rr.....',
          '.....ooooo..........',
          '....................',
          '....................']


def paper_face():
    """La cara de 20×20 del mapa de papel (y del escudo pequeño): la cabeza con el casco de hojalata y las gafas, los mechones
    de las orejas asomando y las paletas, delante de la cola en penacho (se lee también en silueta)."""
    import map_paper
    from map_nodes import edge, put
    img = layer(20, 20)
    pal = {'o': P['coat'], 'c': P['coat_dark'], 'd': P['coat_deep'], 'e': P['cream'], 'w': C('#ffffff'),
           'k': C('#1e1410'), 'n': P['nose'], 'B': T['tin_dk'], 'T': T['tin'], 't': T['tin_hi'], 'm': T['tin_mid'],
           'L': T['brass'], 'l': T['brass_hi'], 'G': P['lens'], 'y': P['strap'],
           'R': P['tail'], 'r': P['tail_hi'], 'q': P['tail_dk']}
    for y, row in enumerate(FACE20):
        for x, ch in enumerate(row):
            if ch != '.':
                put(img, x, y, pal[ch])
    return edge(img, map_paper.LINE)


def emblem_small():
    return paper_face()
