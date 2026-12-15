"""
Luna, versión **simple** (reforma 2026-12-06, ver `monster_simple.py`). La anterior sigue en `monster_luna_min.py`.

La más chiquita de los perros: una bolita beige con dos orejas enormes y paradas. **Su rasgo: la cara de feroz de mentira**, el ceño
fruncido y un solo dientito. Collar rosado suave. Trae además `bite` (el mordisco de piraña que rompe una cajita de madera).
"""
import monster_simple as ms
from monster_simple import ell, tri, FX
from pixel import C

W, H = 34, 31
COLLAR = '#ea9ec4'
META = {'id': 'luna_monstruo', 'name': 'Luna (monstruo)', 'size': 'S', 'cell': (38, 32), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'simple: bolita beige de orejas enormes, ceño fruncido y un solo dientito; collar rosado suave'}

P = dict(body=C('#d9b27c'), shade=C('#b08a58'), light=C('#f3e6cf'), ear_in=C('#f2a7b8'), brow=C('#3a2616'))


def _back(d, g):
    s = g['s']
    ears = g['pose']['ears']
    for ex, lean in ((g['cx'] - s(4), -1), (g['cx'] + s(5), 1)):
        b = g['top'] + s(3)
        if ears == 'down':
            tri(d, [(ex - s(3), b), (ex + s(3), b), (ex + lean * s(7), b - s(2))], P['body'])
            continue
        tip = (ex + lean * s(3), b - s(9) - (1 if ears == 'up' else 0))
        tri(d, [(ex - s(4), b), (ex + s(4), b), tip], P['body'])
        tri(d, [(ex - s(2), b), (ex + s(2), b), (tip[0], tip[1] + s(3))], P['ear_in'])


def _patch(d, g):
    ell(d, g['fx'], g['ey'] + g['s'](2), g['s'](6), g['s'](4), P['light'])


def _front(d, g):
    p = g['pose']
    if p['back_view'] or p['eyes'] not in ('open',):
        return
    (lx, ly), (rx, ry) = g['eyes']
    d.line([(lx - 2, ly - 4), (lx + 1, ly - 2)], fill=P['brow'])
    d.line([(rx - 1, ry - 2), (rx + 2, ry - 4)], fill=P['brow'])


def _mouth(d, g, state):
    mx, my = g['mouth']
    if state in ('smile', 'flat'):  # su boca de feroz: una rendija con las comisuras abajo y un dientito
        d.line([(mx - 2, my + 1), (mx - 1, my), (mx + 1, my), (mx + 2, my + 1)], fill=FX['mouth'])
        d.point([(mx, my - 1)], fill=FX['tooth'])
    elif state == 'bite':
        ell(d, mx + 1, my, 3, 3, FX['mouth'])
        d.point([(mx + 1, my - 3)], fill=FX['tooth'])
    else:
        ms.mouth(d, mx, my, state)


SPEC = dict(W=W, H=H, rx=10, ry=8, cx=15, feet_h=4, foot_w=5, band=(1, 2), arm_r=2, face_dx=3, eye_dy=-1, eye_gap=7, eye_size=(3, 3),
            mouth_dy=4, collar_dy=5, collar_w=2, collar_curve=2, P=P, collar=C(COLLAR), back=_back, patch=_patch, front=_front,
            mouth_fn=_mouth)


def animations():
    f = lambda **kw: ms.frame(SPEC, **kw)  # noqa: E731
    a = ms.common(SPEC, run_fps=14, jump_lift=3)
    a['bite'] = ([f(mouth='bite', arms='out', fx=(('crate', 26),)),
                  f(dx=1, squash=1, mouth='chew', eyes='happy', fx=(('splinters', 26),))], 6)
    return a


def portrait():
    return ms.portrait(SPEC, target_rx=10)
