"""
Maryluna, versión **simple** (reforma 2026-12-06, ver `monster_simple.py`). La anterior sigue en `monster_maryluna_min.py`.

Bolita crema y chiquita. **Su rasgo: las orejas gigantes**, abiertas como antenas, que se paran al escuchar y se pegan cuando truena.
Collar fucsia. Trae además `listen` (para las orejas) y `scared` (tiembla con los truenos).
"""
import monster_simple as ms
from monster_simple import ell, tri
from pixel import C

W, H = 37, 33
COLLAR = '#e8338a'
META = {'id': 'maryluna_monstruo', 'name': 'Maryluna (monstruo)', 'size': 'S', 'cell': (41, 34), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'simple: bolita crema de orejas gigantes abiertas como antenas; collar fucsia'}

P = dict(body=C('#e8d3a6'), shade=C('#c4ab7c'), light=C('#fff6e2'), ear_in=C('#f2a7b8'))


def _back(d, g):
    s = g['s']
    ears = g['pose']['ears']
    for ex, side in ((g['cx'] - s(5), -1), (g['cx'] + s(5), 1)):
        b = g['top'] + s(4)
        if ears == 'down':
            tip = (ex + side * s(11), b + s(2))
        elif ears == 'up':
            tip = (ex + side * s(4), b - s(11))
        else:
            tip = (ex + side * s(8), b - s(9))
        tri(d, [(ex - s(4), b), (ex + s(4), b), tip], P['body'])
        mid = ((ex + tip[0]) / 2, (b + tip[1]) / 2)
        tri(d, [(ex - s(1), b - s(1)), (ex + s(1) + side, b - s(1)), (round((mid[0] + tip[0]) / 2), round((mid[1] + tip[1]) / 2))],
            P['ear_in'])


def _patch(d, g):
    ell(d, g['mouth'][0], g['mouth'][1], g['s'](4), g['s'](3), P['light'])


SPEC = dict(W=W, H=H, rx=10, ry=9, cx=18, feet_h=4, foot_w=5, band=(2, 2), arm_r=2, face_dx=3, eye_dy=-2, eye_gap=7, eye_size=(2, 3),
            mouth_dy=4, collar_dy=5, collar_w=2, collar_curve=2, P=P, collar=C(COLLAR), back=_back, patch=_patch)


def animations():
    f = lambda **kw: ms.frame(SPEC, **kw)  # noqa: E731
    a = ms.common(SPEC, jump_lift=3)
    a['listen'] = ([f(ears='up', mouth='O', fx=(('sound', 30, 6),)), f(ears='up', dy=-1, mouth='O', fx=(('glyph', '?', 29, 1),))], 4)
    a['scared'] = ([f(tremble=-1, squash=1, ears='down', eyes='wide', mouth='wavy', arms='up', fx=('shake',)),
                    f(tremble=1, squash=1, ears='down', eyes='wide', mouth='wavy', arms='up', fx=('shake',))], 10)
    return a


def portrait():
    return ms.portrait(SPEC, target_rx=8)
