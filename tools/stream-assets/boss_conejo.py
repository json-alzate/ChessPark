"""
Jefe de la zona 2 (las praderas): **Boing**, el conejo, plan Blitz (3 min). Ficha: `docs/personajes/jefes/conejo.md`.

Una liebre de pradera color caramelo, atlética y pícara (copete rebelde, mechones en las mejillas, sonrisa torcida con las
dos paletas), con las **orejas larguísimas** y unas **patas traseras enormes**. Quería saltar más alto que nadie y Antirex
le dio el pogo (se dibuja aparte, en la app) y una **armadura de hojalata** que pierde pieza a pieza (`ARMOR`, ver `boss_kit`):

  1. `orejeras`: fundas de hojalata articuladas en las dos orejas, con anillo de latón y un pitorro que echa vapor: tiesas
     como antenas. Al perderlas, las orejas de pelo con el rosa por dentro (la de delante, con la punta caída).
  2. `guantelete`: el guantelete de hojalata de la mano de lanzar (manopla con nudillos de latón y un muelle en la muñeca),
     que se mueve con el brazo. Al perderlo, la mano de pelo.
  3. `botas`: botas de hojalata en los pies enormes, con un muelle de latón en el talón (para saltar más).
  4. `core`: el peto con el **engranaje-núcleo** que brilla naranja. Debajo, el delantal azul del panadero (lo que devuelve).

Tira **zanahorias**. `defeated` va sin armadura: sentado y mareado, con el engranaje roto en el suelo.
"""
import math

from PIL import ImageDraw

import boss_kit as bk
from boss_kit import TIN
from monster_kit import ell, fluff
from pixel import C, layer, outlined

META = {'id': 'conejo', 'animal': 'conejo', 'name': 'Boing', 'zone': 2, 'plan': 'Blitz', 'minutes': 3,
        'cell': (92, 88), 'throws': 'zanahorias',
        'notes': 'liebre caramelo pícara de orejas larguísimas y patas enormes, con armadura de hojalata que pierde pieza a '
                 'pieza: orejeras articuladas, guantelete de muelle, botas de muelle y el peto con el engranaje-núcleo; debajo, el '
                 'delantal azul del panadero; tira zanahorias'}

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

P = dict(
    coat=C('#d6965a'), coat_mid=C('#eab47a'), coat_dark=C('#a8683a'), coat_deep=C('#7c4626'),
    cream=C('#fff0dc'), cream_shade=C('#e8c8a0'), tooth=C('#fffaf0'),
    ear_in=C('#ff9cb4'), ear_in_dk=C('#e07494'),
    nose=C('#ff6f96'), mouth=C('#5c2422'), tongue=C('#ff8f78'),
    pupil=C('#2a1a14'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), eye_mean=C('#fff6d8'),
    lid=C('#d6965a'), brow=C('#5c3018'), outline=bk.LINE, blush=C('#d6965a'),
    apron=C('#5f9ee0'), apron_dk=C('#3e72b4'), apron_hi=C('#a4ccf4'),
    carrot=C('#ff8a2b'), carrot_hi=C('#ffb466'), carrot_dk=C('#c85a1a'), leaf=C('#5cbc4a'), leaf_dk=C('#3a8a30'),
    star=C('#ffd24a'), pad=C('#ff9cb4'), sweat=C('#9fd8ff'),
    **TIN,
)

ARMOR = ('orejeras', 'guantelete', 'botas', 'core')

BX, BY = 45, 64          # centro del cuerpo (de pie, sin contorno)
HX, HY = 54, 41          # centro de la cabeza (de pie, sin contorno)
ARM_L = 16
RELEASE = bk.RELEASE
# Dónde queda el puño respecto al hombro: el de delante coge impulso por detrás de la cabeza y, en el choque, agita los brazos
# a los lados de la cara (nunca delante de ella); el de atrás se echa hacia la espalda.
NEAR = dict(bk.NEAR, windup=(-1.2, -0.75), hurt=(1.05, -0.55), hurt2=(1.1, -0.8))
FAR = dict(bk.FAR, rest=(-0.15, 0.75), windup=(-0.7, 0.2), release=(-0.55, 0.55), follow=(-0.45, 0.65),
           hurt=(-0.85, -0.75), hurt2=(-0.95, -0.55), sit=(-0.4, 0.6))


# ------------------------------------------------------------------ lo que tira


def projectile(phase=0):
    """Zanahoria de 13×9 en diagonal, gordita, con sus rayas y dos hojas (`phase` 1: gira, la punta abajo)."""
    im = layer(13, 9)
    d = ImageDraw.Draw(im)
    d.polygon([(3, 1), (6, 1), (12, 6), (12, 7), (10, 7), (3, 5)], fill=P['carrot'])
    d.line([(4, 2), (8, 3)], fill=P['carrot_hi'])
    d.point([(6, 4), (9, 5), (7, 2)], fill=P['carrot_dk'])
    d.line([(0, 0), (3, 2)], fill=P['leaf'], width=2)
    d.line([(0, 4), (3, 3)], fill=P['leaf_dk'], width=2)
    if phase == 1:
        im = im.transpose(1)          # volteada de arriba abajo: la punta baja
    return bk.finish(im, P)


# ------------------------------------------------------------------ la cabeza


def _ear_path(cx, cy, k, side, tilt=0, perk=0, flop=0):
    """Los puntos (x, y, r) de una oreja: `side` -1 la de atrás, 1 la de delante. `tilt` las echa hacia atrás (px en la
    punta), `perk` las sube y `flop` dobla la punta hacia delante y abajo (solo sin funda)."""
    s = lambda v: v * k
    if side < 0:
        pts = [(cx - s(5), cy - s(7), s(3.2)), (cx - s(9), cy - s(17), s(4.0)), (cx - s(12), cy - s(26), s(4.0)),
               (cx - s(14), cy - s(32), s(3.0))]
    else:
        pts = [(cx + s(4), cy - s(8), s(3.4)), (cx + s(6), cy - s(18), s(4.4)), (cx + s(8), cy - s(27), s(4.2)),
               (cx + s(10), cy - s(33), s(3.2))]
    base_y = pts[0][1]
    out = []
    for i, (x, y, r) in enumerate(pts):
        t = (base_y - y) / max(1.0, s(34))
        x -= tilt * t
        y -= perk * t
        if flop and i >= 2:
            # la punta se dobla: el último tramo cae hacia delante
            j = i - 1
            x += flop * j * 1.6
            y += flop * j * (1.2 if i == 3 else 0.2)
        out.append((x, y, r))
    return out


def _fur_ear(d, pts, far):
    """Una oreja de pelo: borde oscuro, pelo y el rosa por dentro."""
    rim, base = (P['coat_deep'], P['coat_dark']) if far else (P['coat_dark'], P['coat'])
    bk.tube(d, pts, rim, base)
    inner = [(x + (0.4 if not far else 0), y + 0.5, max(1.0, r - 2.2)) for x, y, r in pts[:-1]]
    inner.append((pts[-1][0], pts[-1][1] + 1.5, max(1.0, pts[-1][2] - 2.2)))
    bk.tube(d, inner, P['ear_in_dk'], P['ear_in_dk'] if far else P['ear_in'], rim=0)


def _sleeve(d, pts, far):
    """La funda de hojalata de una oreja (la pieza `orejeras`): un tubo tieso por encima del tercio de abajo, con anillas
    articuladas, remaches, el anillo de latón abajo y un pitorro de latón en la punta."""
    path = bk.chain(pts)
    base_y = pts[0][1]
    tip_y = pts[-1][1]
    cut = base_y - (base_y - tip_y) * 0.42
    seg = [(x, y, r + 0.2) for x, y, r in path if y <= cut]
    if len(seg) < 2:
        return
    rim, body, hi = (TIN['tin_deep'], TIN['tin_mid'], TIN['tin']) if far else (TIN['tin_dk'], TIN['tin'], TIN['tin_hi'])
    bk.tube(d, seg, rim, body, hi, light=(-0.45, -0.2))
    # anillas: una raya oscura de lado a lado cada 6 px, con un remache en el lado de la luz
    for i in range(5, len(seg) - 3, 6):
        x, y, r = seg[i]
        d.line([(round(x - r), round(y)), (round(x + r), round(y))], fill=rim)
        if not far:
            d.point([(round(x - r + 1), round(y) - 2)], fill=TIN['brass_hi'])
    # el anillo de latón de abajo (donde acaba la funda y empieza el pelo)
    x, y, r = seg[0]
    d.rectangle([round(x - r), round(y) - 1, round(x + r), round(y) + 1], fill=TIN['brass_dk'])
    d.line([(round(x - r), round(y) - 1), (round(x + r) - 1, round(y) - 1)], fill=TIN['brass'])
    d.point([(round(x - r) + 1, round(y) - 1)], fill=TIN['brass_hi'])
    # el pitorro de latón en la punta
    x, y, r = pts[-1]
    tx, ty = round(x), round(y - r)
    d.rectangle([tx - 1, ty - 2, tx + 1, ty], fill=TIN['brass'])
    d.point([(tx - 1, ty - 2)], fill=TIN['brass_hi'])
    d.point([(tx + 1, ty)], fill=TIN['brass_dk'])


def ear_tips(cx, cy, k=1.0, tilt=0, perk=0):
    """Dónde quedan los pitorros de las orejeras (para el vapor)."""
    out = []
    for side in (-1, 1):
        x, y, r = _ear_path(cx, cy, k, side, tilt, perk)[-1]
        out.append((round(x) + 4, round(y - r)))
    return out


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', rim=False, sleeves=True, tilt=0, perk=0, flop=0, phase=0):
    """La cabeza de Boing: orejas larguísimas (con las orejeras de hojalata si `sleeves`), copete rebelde, mechones en
    las mejillas, ojos de jefe, hocico crema con la nariz rosa, sonrisa torcida y las dos paletas."""
    s = lambda v: round(v * k)
    far_pts = _ear_path(cx, cy, k, -1, tilt, perk, 0)
    near_pts = _ear_path(cx, cy, k, 1, tilt, perk, 0 if sleeves else flop)
    _fur_ear(d, far_pts, True)
    if sleeves:
        _sleeve(d, far_pts, True)
    _fur_ear(d, near_pts, False)
    if sleeves:
        _sleeve(d, near_pts, False)
    # mechones de las mejillas (hacia fuera y abajo) y el copete (hacia delante): antes de la cara, salen por detrás
    for pts in (((cx - s(11), cy + s(1)), (cx - s(17), cy + s(7)), (cx - s(9), cy + s(7))),
                ((cx + s(10), cy + s(2)), (cx + s(16), cy + s(8)), (cx + s(8), cy + s(8)))):
        d.polygon(pts, fill=P['coat_dark'])
    if rim:
        fluff(d, cx, cy, s(13) + 1, s(11) + 1, P['outline'], r=2, n=20)
    fluff(d, cx, cy, s(13), s(11), P['coat_dark'], r=2, n=20)
    fluff(d, cx - 1, cy - 1, s(12), s(10), P['coat'], r=2, n=20)
    ell(d, cx - s(4), cy - s(7), s(5), max(1, s(2)), P['coat_mid'])
    # el copete: tres puntas que se echan hacia delante entre las orejas
    top = cy - s(10)
    d.polygon([(cx - s(4), top + s(3)), (cx - s(2), top - s(4)), (cx + s(1), top + s(1)), (cx + s(3), top - s(3)),
               (cx + s(4), top + s(2)), (cx + s(7), top - s(1)), (cx + s(6), top + s(4))], fill=P['coat'])
    d.line([(cx - s(2), top - s(3)), (cx - s(1), top + s(2))], fill=P['coat_mid'])
    # hocico (un poco a la derecha: mira hacia delante) y mofletes
    mx, my_ = cx + s(3), cy + s(5)
    ell(d, mx, my_, s(7), s(5), P['cream_shade'])
    ell(d, mx, my_ - 1, s(6), s(4), P['cream'])
    bk.eye_pair(d, P, (cx - s(10), cy - s(5), s(6), s(7)), (cx + s(2), cy - s(6), s(7), s(8)), eyes)
    # nariz
    nx, ny = mx, my_ - s(3)
    d.polygon([(nx - 2, ny), (nx + 2, ny), (nx, ny + 2)], fill=P['nose'])
    d.point([(nx - 1, ny)], fill=C('#ffc0d4'))
    # bigotes: rayitas claras sobre los mofletes
    for side in (-1, 1):
        d.line([(nx + side * s(4), ny + 2), (nx + side * s(9), ny + 1)], fill=P['coat_deep'])
        d.line([(nx + side * s(4), ny + 4), (nx + side * s(8), ny + 5)], fill=P['coat_deep'])
    my = ny + 3
    d.line([(nx, ny + 2), (nx, my)], fill=P['mouth'])
    if mouth in ('open', 'hurt'):
        ell(d, nx, my + s(3), s(3), s(3) if mouth == 'open' else s(2), P['mouth'])
        if mouth == 'open':
            ell(d, nx, my + s(4) + 1, s(2), 1, P['tongue'])
        d.rectangle([nx - 1, my + 1, nx + 1, my + 2], fill=P['tooth'])
        d.point([(nx, my + 2)], fill=P['cream_shade'])
    elif mouth == 'dizzy':
        d.line([(nx - s(4), my + 2), (nx - 2, my), (nx, my + 1), (nx + 2, my), (nx + s(4), my + 2)], fill=P['mouth'])
        d.rectangle([nx - 1, my + 2, nx + 1, my + 3], fill=P['tooth'])
    else:
        # la sonrisa torcida: sube por el lado de delante
        lift = 2 if mouth == 'grin' else 1
        d.line([(nx - s(3), my), (nx - 1, my + 1), (nx + 1, my + 1), (nx + s(4), my - lift)], fill=P['mouth'])
        d.rectangle([nx - 1, my + 2, nx + 1, my + 3 + (1 if mouth == 'grin' else 0)], fill=P['tooth'])
        d.line([(nx, my + 2), (nx, my + 3 + (1 if mouth == 'grin' else 0))], fill=P['cream_shade'])


# ------------------------------------------------------------------ el cuerpo y la armadura


def _arm(d, shoulder, fist, far):
    """Brazo de pelo con la mano redonda (la de delante, clara y con los deditos marcados)."""
    rim, base, paw = (P['coat_deep'], P['coat_dark'], P['coat_dark']) if far else (P['coat_dark'], P['coat'], P['coat_mid'])
    bk.tube(d, [(shoulder[0], shoulder[1], 3.5), (fist[0], fist[1], 2.8)], rim, base)
    fx, fy = fist
    ell(d, fx, fy, 4, 4, rim)
    ell(d, fx, fy, 3, 3, paw)
    if not far:
        d.line([(fx - 2, fy + 1), (fx + 2, fy + 1)], fill=P['coat_dark'])
        d.point([(fx - 1, fy - 2)], fill=P['cream'])


def _gauntlet(d, shoulder, fist, phase=0):
    """El guantelete (pieza `guantelete`): una manopla grande de hojalata con los nudillos de latón, el puño de lata que
    cubre el antebrazo y un muelle de latón enroscado en la muñeca."""
    sx, sy = shoulder
    fx, fy = fist
    L = max(1.0, math.hypot(fx - sx, fy - sy))
    ux, uy = (fx - sx) / L, (fy - sy) / L
    # el puño de lata: del codo (55 %) a la muñeca
    ex, ey = sx + (fx - sx) * 0.5, sy + (fy - sy) * 0.5
    bk.tube(d, [(ex, ey, 3.6), (fx - ux * 3, fy - uy * 3, 4.2)], TIN['tin_dk'], TIN['tin'], TIN['tin_hi'])
    # el muelle de la muñeca: espiras de latón de lado a lado del puño
    for i in range(3):
        t = 0.62 + i * 0.1
        cx_, cy_ = sx + (fx - sx) * t, sy + (fy - sy) * t
        px_, py_ = -uy * 4, ux * 4
        d.line([(round(cx_ - px_), round(cy_ - py_)), (round(cx_ + px_), round(cy_ + py_))],
               fill=TIN['brass'] if i % 2 == 0 else TIN['brass_dk'])
    # la manopla
    ell(d, fx, fy, 5, 5, TIN['tin_dk'])
    ell(d, fx - 1, fy - 1, 4, 4, TIN['tin'])
    d.point([(fx - 2, fy - 3), (fx - 3, fy - 2)], fill=TIN['tin_hi'])
    d.line([(fx - 3, fy + 2), (fx + 3, fy + 2)], fill=TIN['brass'])
    d.point([(fx - 2, fy + 2), (fx + 2, fy + 2)], fill=TIN['brass_hi'])
    bk.rivet(d, fx + 1, fy - 2)


def _boot(d, x0, x1, ground, far=False, lift=0):
    """Bota de hojalata sobre el pie largo (pieza `botas`): caña alta con su anillo de latón, empeine liso que brilla,
    puntera redonda de latón y, en el talón, un muelle de latón."""
    b = ground - lift
    rim, body, hi = (TIN['tin_deep'], TIN['tin_mid'], TIN['tin']) if far else (TIN['tin_dk'], TIN['tin'], TIN['tin_hi'])
    # el muelle del talón: espiras que asoman por detrás
    for i in range(3):
        y = b - 2 - i * 2
        d.line([(x0 - 3, y), (x0 + 1, y - 1)], fill=TIN['brass'] if i % 2 == 0 else TIN['brass_dk'])
    # la caña (detrás, más alta) y el pie
    d.rounded_rectangle([x0, b - 11, x0 + 9, b - 1], radius=2, fill=rim)
    d.rounded_rectangle([x0 + 1, b - 10, x0 + 8, b - 2], radius=1, fill=body)
    d.rounded_rectangle([x0, b - 7, x1, b], radius=3, fill=rim)
    d.rounded_rectangle([x0 + 1, b - 6, x1 - 1, b - 1], radius=2, fill=body)
    d.line([(x0 + 2, b - 6), (x1 - 6, b - 6)], fill=hi)
    d.line([(x0 + 1, b - 10), (x0 + 1, b - 3)], fill=hi)
    d.line([(x0 + 9, b - 6), (x0 + 9, b - 2)], fill=rim)
    # anillo de latón de la caña y la puntera de latón
    d.line([(x0, b - 9), (x0 + 9, b - 9)], fill=TIN['brass'] if not far else TIN['brass_dk'])
    d.rounded_rectangle([x1 - 5, b - 6, x1, b], radius=2, fill=TIN['brass_dk'] if not far else rim)
    d.rounded_rectangle([x1 - 4, b - 5, x1 - 1, b - 1], radius=1, fill=TIN['brass'] if not far else TIN['tin_dk'])
    if not far:
        d.point([(x1 - 4, b - 5)], fill=TIN['brass_hi'])
        bk.rivet(d, x0 + 4, b - 5)


def _foot(d, x0, x1, ground, far=False):
    """El pie de pelo, largo y enorme, con los deditos delante."""
    rim, body = (P['coat_deep'], P['coat_dark']) if far else (P['coat_dark'], P['coat'])
    d.rounded_rectangle([x0, ground - 7, x1, ground], radius=3, fill=rim)
    d.rounded_rectangle([x0 + 1, ground - 6, x1 - 1, ground - 1], radius=2, fill=body)
    d.line([(x0 + 2, ground - 1), (x1 - 2, ground - 1)], fill=P['cream_shade'] if not far else P['coat_deep'])
    if not far:
        d.line([(x0 + 3, ground - 6), (x1 - 6, ground - 6)], fill=P['coat_mid'])
        for tx in (x1 - 4, x1 - 8):
            d.line([(tx, ground - 4), (tx, ground - 2)], fill=P['coat_dark'])


def _apron(d, cx, top, waist, bottom):
    """El delantal azul del panadero: peto con bolsillo (se ve sin la armadura) y falda hasta las rodillas."""
    d.line([(cx - 6, top), (cx - 9, top - 6)], fill=P['apron_dk'], width=2)
    d.rounded_rectangle([cx - 8, top, cx + 8, waist + 2], radius=2, fill=P['apron_dk'])
    d.rounded_rectangle([cx - 7, top + 1, cx + 7, waist + 1], radius=2, fill=P['apron'])
    d.rectangle([cx - 3, top + 4, cx + 3, top + 8], fill=P['apron_dk'])
    d.rectangle([cx - 2, top + 5, cx + 2, top + 7], fill=P['apron_hi'])
    d.rounded_rectangle([cx - 11, waist, cx + 10, bottom], radius=3, fill=P['apron_dk'])
    d.rounded_rectangle([cx - 10, waist + 1, cx + 9, bottom - 1], radius=3, fill=P['apron'])
    d.line([(cx - 9, waist + 2), (cx - 9, bottom - 3)], fill=P['apron_hi'])
    d.line([(cx - 11, waist), (cx + 10, waist)], fill=P['apron_dk'], width=2)
    for x in range(cx - 7, cx + 8, 5):
        d.point([(x, bottom - 2)], fill=P['apron_dk'])


def _cuirass(d, cx, top, bottom, phase=0, broken=False):
    """El peto de hojalata con el engranaje-núcleo (pieza `core`): placa redondeada con remaches, las correas de latón a
    los hombros y un tubito de escape a la espalda."""
    # correas y tubito de escape
    d.line([(cx - 8, top + 1), (cx - 12, top - 4)], fill=TIN['brass_dk'], width=2)
    d.rectangle([cx - 15, top + 2, cx - 11, top + 4], fill=TIN['tin_dk'])
    d.rectangle([cx - 17, top - 1, cx - 15, top + 4], fill=TIN['tin_mid'])
    d.point([(cx - 17, top - 1)], fill=TIN['tin_hi'])
    bk.plate(d, [(cx - 10, top), (cx + 9, top), (cx + 11, top + 6), (cx + 9, bottom), (cx - 9, bottom), (cx - 12, top + 6)])
    d.line([(cx - 8, bottom - 3), (cx + 8, bottom - 3)], fill=TIN['tin_mid'])
    for x, y in ((cx - 9, top + 2), (cx + 7, top + 2), (cx - 8, bottom - 2), (cx + 6, bottom - 2)):
        bk.rivet(d, x, y)
    bk.core(d, cx, (top + bottom) // 2, 5, phase=phase * 0.5, broken=broken)


def _head_at(dy=0, phase=0, sit=False, near='rest', eyes='open', mouth='smile', armor=bk.ARMOR_PIECES, **_pose):
    """Dónde y cómo va la cabeza en un cuadro con esa pose."""
    worn = bk.worn(ARMOR, armor)
    hy = HY + dy + (9 if sit else 0) + (1 if phase else 0)
    hx = HX + (1 if sit else 0)
    tilt = 4 if eyes == 'x' else (2 if sit else 0)
    perk = 1 if near in ('windup', 'release') else 0
    flop = 3 if sit else (2 if eyes == 'x' else 1)
    return (hx, hy), dict(eyes=eyes, mouth=mouth, sleeves='orejeras' in worn, tilt=tilt, perk=perk, flop=flop, phase=phase)


def head_box(**pose):
    (hx, hy), kw = _head_at(**pose)
    return bk.head_box(head, (W, H), hx, hy, **kw)


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False,
          phase=0, armor=bk.ARMOR_PIECES):
    worn = bk.worn(ARMOR, armor)
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    (hx, hy), hkw = _head_at(dy, phase, sit, near, eyes, mouth, armor)
    if sit:
        dy += 9
    by = BY + dy
    near_sh = (BX + 14, by - 6)
    far_sh = (BX - 7, by - 9)
    near_f = bk.fist(near_sh, NEAR, near, ARM_L)
    far_f = bk.fist(far_sh, FAR, far, ARM_L)

    # detrás: el brazo de atrás, la cola de algodón y el pie de atrás
    _arm(d, far_sh, far_f, True)
    fluff(d, BX - 15, by + 6, 5, 5, P['cream_shade'], r=2, n=12)
    fluff(d, BX - 16, by + 5, 4, 4, P['cream'], r=2, n=12)
    if not sit:
        _foot(d, BX - 15, BX + 5, GROUND, far=True)
        if 'botas' in worn:
            _boot(d, BX - 15, BX + 5, GROUND, far=True)
    # el cuerpo: torso, barriga crema y el delantal
    fluff(d, BX, by, 13, 14 - squash, P['coat_dark'], r=2, n=22)
    fluff(d, BX - 1, by - 1, 12, 13 - squash, P['coat'], r=2, n=22)
    ell(d, BX + 3, by + 2, 8, 10 - squash, P['cream'])
    _apron(d, BX + 3, by - 10, by + 3 - squash // 2, by + 14 - squash)
    # el muslo de delante (enorme) y el pie largo
    fluff(d, BX - 5, by + 10 - squash // 2, 9, 8, P['coat_dark'], r=2, n=16)
    fluff(d, BX - 6, by + 9 - squash // 2, 8, 7, P['coat'], r=2, n=16)
    ell(d, BX - 9, by + 6 - squash // 2, 3, 2, P['coat_mid'])
    if sit:
        # sentado: las plantas de los pies por delante
        bk.sole(d, P, BX + 10, GROUND - 6, 6)
        bk.sole(d, P, BX + 25, GROUND - 7, 6)
    else:
        _foot(d, BX - 6, BX + 22, GROUND)
        if 'botas' in worn:
            _boot(d, BX - 6, BX + 22, GROUND)
    if 'core' in worn:
        _cuirass(d, BX, by - 11, by + 4 - squash // 2, phase)
    head(d, hx, hy, **hkw)
    _arm(d, near_sh, near_f, False)
    if 'guantelete' in worn:
        _gauntlet(d, near_sh, near_f, phase)
    if hold:
        bk.paste_proj(im, projectile(1), near_f[0] - 3, near_f[1] - 8)
    fly = near_sh[1] + 3
    if proj == 1:
        bk.paste_proj(im, projectile(0), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(0), W - 8, fly)
    d = ImageDraw.Draw(im)
    if sit:
        # el engranaje-núcleo, roto en la hierba, y un tornillo suelto
        bk.core(d, W - 9, GROUND - 5, 5, phase=0.3, broken=True)
        d.rectangle([W - 20, GROUND - 2, W - 18, GROUND], fill=TIN['tin_dk'])
        d.point([(W - 19, GROUND - 2)], fill=TIN['tin_hi'])
    if stars in (1, 2):
        bk.stars(d, P, stars, (hx - 2, hy - 6), spread=24)
    elif stars == 3:
        bk.stars(d, P, 3, (hx, hy - 16), phase=phase * 3, spread=16)
    if eyes == 'x':
        bk.sweat(d, P, hx + 15, hy - 9)
    out = bk.finish(im, P)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 14, P['carrot_hi'])
    # vapor (encima y sin contorno: es aire): por los pitorros de las orejeras al respirar; sentado, por la espalda
    dd = ImageDraw.Draw(out)
    if 'orejeras' in worn and phase and not sit:
        for x, y in ear_tips(hx, hy, tilt=hkw['tilt'], perk=hkw['perk']):
            bk.puff(dd, x + 1, y + 1, 2)
    if eyes == 'x' and 'core' in worn:
        bk.puff(dd, BX - 14, by - 15, 2)
        bk.puff(dd, BX - 18, by - 19, 1)
    if sit:
        bk.puff(dd, W - 9, GROUND - 13 - phase * 2, 2)
        bk.puff(dd, W - 6, GROUND - 19 - phase * 2, 1 + phase)
    return out


def armored_animations():
    return bk.armored_animations(frame)


def animations():
    """Las cuatro animaciones de siempre (con la armadura entera; `defeated`, sin ella)."""
    return armored_animations()[0]


# ------------------------------------------------------------------ piezas sueltas


def armor_piece(name):
    """La pieza suelta, contorneada (la que sale volando al perderla)."""
    if name == 'orejeras':
        # las dos fundas tal como van en la cabeza (a 0,8), sin las orejas
        im = layer(26, 22)
        d = ImageDraw.Draw(im)
        for side in (-1, 1):
            _sleeve(d, _ear_path(14, 32, 0.8, side), side < 0)
        return bk.finish(im.crop(im.getbbox()), P)
    if name == 'guantelete':
        im = layer(24, 20)
        d = ImageDraw.Draw(im)
        _gauntlet(d, (1, 2), (17, 13))
        return bk.finish(im, P)
    if name == 'botas':
        im = layer(26, 22)
        d = ImageDraw.Draw(im)
        _boot(d, 3, 22, 10, far=True)
        _boot(d, 3, 22, 21)
        return bk.finish(im, P)
    if name == 'core':
        im = layer(26, 22)
        d = ImageDraw.Draw(im)
        _cuirass(d, 14, 6, 20)
        return bk.finish(im, P)
    raise ValueError(name)


# ------------------------------------------------------------------ retrato, escudo y cara del mapa


def portrait():
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    fluff(d, 22, 46, 16, 9, P['coat'], r=2, n=18)
    _cuirass(d, 22, 35, 47)
    head(d, 22, 27, k=0.78, rim=True)
    return bk.finish(im, P)


def emblem_large():
    im = layer(40, 46)
    d = ImageDraw.Draw(im)
    head(d, 20, 33, k=0.72, rim=True)
    return bk.finish(im, P)


# La cara del mapa de papel (20×20), al estilo de `map_paper`: las orejas larguísimas en «V» con las orejeras de hojalata
# (pitorro y anilla de latón, y abajo el pelo con el rosa), la cabeza caramelo, cejas de jefe, hocico crema, nariz rosa y
# las dos paletas. Por fila, la columna de la izquierda de cada oreja (3 px de ancho): de la punta (fila 1) a la base.
EAR20 = {1: (3, 14), 2: (3, 14), 3: (3, 14), 4: (4, 13), 5: (4, 13), 6: (4, 13), 7: (5, 12), 8: (5, 12), 9: (5, 12)}


def paper_face():
    """La cara de 20×20 del mapa de papel (y del escudo pequeño), con la tinta de `map_paper`."""
    import map_paper
    from map_nodes import edge, put
    img = layer(map_paper.STOP, map_paper.STOP)
    for y, xs in EAR20.items():
        for x0 in xs:
            if y == 1:
                put(img, x0 + 1, y, TIN['brass'])                     # el pitorro
                continue
            if y in (2, 3, 4, 5):
                cols = (TIN['tin_hi'], TIN['tin'], TIN['tin_dk'])
                if y == 4:
                    cols = (TIN['tin_dk'],) * 3                         # la articulación
            elif y == 6:
                cols = (TIN['brass_hi'], TIN['brass'], TIN['brass_dk'])  # la anilla de latón
            else:
                cols = (P['coat'], P['ear_in'], P['coat_dark'])         # el pelo y el rosa
            for i, c in enumerate(cols):
                put(img, x0 + i, y, c)
        if y == 2:
            for x0 in xs:
                put(img, x0 + 1, 1, TIN['brass'])
    map_paper.ell(img, 9.5, 14.0, 7.4, 5.4, P['coat_dark'])
    map_paper.ell(img, 9.2, 13.6, 6.8, 4.9, P['coat'])
    for x, y in ((2, 16), (17, 16), (1, 15), (18, 15)):
        put(img, x, y, P['coat_dark'])                                   # mechones de las mejillas
    map_paper.ell(img, 10.0, 16.3, 3.4, 2.2, P['cream'])                 # hocico
    for x, y in ((5, 11), (6, 11), (7, 12), (14, 11), (13, 11), (12, 12)):
        put(img, x, y, P['brow'])                                        # cejas de jefe
    for x, y, c in ((5, 13, C('#fff6d8')), (6, 13, C('#1e1410')), (13, 13, C('#1e1410')), (14, 13, C('#fff6d8')),
                    (5, 12, P['coat_dark']), (6, 12, P['coat_dark']), (13, 12, P['coat_dark']), (14, 12, P['coat_dark'])):
        put(img, x, y, c)                                                # ojos de jefe: párpado caído y pupila hacia dentro
    put(img, 9, 15, P['nose'])
    put(img, 10, 15, P['nose'])
    put(img, 8, 17, P['mouth'])
    put(img, 11, 16, P['mouth'])
    put(img, 9, 17, C('#ffffff'))
    put(img, 10, 17, C('#ffffff'))
    put(img, 9, 18, C('#ffffff'))
    put(img, 10, 18, C('#ffffff'))
    return edge(img, map_paper.LINE)


def emblem_small():
    return paper_face()
