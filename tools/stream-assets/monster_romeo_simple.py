"""
Romeo, versión **simple** (reforma 2026-12-06, ver `monster_simple.py`). La anterior sigue en `monster_romeo_min.py`.

Bolita canela con hocico claro. **Su rasgo: las orejitas torcidas**, una parada y la otra caída. Collar rojo. Trae además
`bark` (ladra) y `brave` (saca pecho).
"""
import monster_simple as ms
from monster_simple import ell, tri
from pixel import C

W, H = 41, 36
COLLAR = '#e5483f'
META = {'id': 'romeo_monstruo', 'name': 'Romeo (monstruo)', 'size': 'S', 'cell': (43, 36), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'simple: bolita canela de hocico claro con una oreja parada y otra caída; collar rojo'}

P = dict(body=C('#b9783f'), shade=C('#8c5629'), light=C('#f0d9b5'), ear=C('#8c5629'))


def _back(d, g):
    s, ears = g['s'], g['pose']['ears']
    lift = {'up': -1, 'down': 2}.get(ears, 0)
    # la de atrás, parada (se dobla hacia delante en la punta)
    ex, b = g['cx'] - s(5), g['top'] + s(4) + lift
    tri(d, [(ex - s(4), b), (ex + s(4), b), (ex + s(1), b - s(9))], P['body'])
    tri(d, [(ex + s(1), b - s(8)), (ex + s(4), b - s(6)), (ex + s(1), b - s(5))], P['ear'])


def _patch(d, g):
    ell(d, g['mouth'][0], g['mouth'][1] + g['s'](1), g['s'](5), g['s'](3), P['light'])


def _front(d, g):
    s = g['s']
    lift = {'up': -2, 'down': 1}.get(g['pose']['ears'], 0)
    # la de delante, caída: una solapa que cuelga por el lado de la cabeza
    x0, t = g['cx'] + s(5), g['top']
    d.polygon([(x0, t + 1), (x0 + s(5), t - s(1) + lift), (g['cx'] + g['rx'] + s(2), t + s(6) + lift), (g['cx'] + g['rx'] - s(1), t + s(8) + lift)],
              fill=P['ear'])
    if g['pose']['back_view'] or g['pose']['eyes'] not in ('open',):
        return
    for x, y in g['eyes']:
        d.line([(x - 2, y - 3), (x + 1, y - 3)], fill=P['shade'])


SPEC = dict(W=W, H=H, rx=12, ry=10, cx=18, feet_h=4, foot_w=5, band=(1, 2), arm_r=2, face_dx=4, eye_dy=-3, eye_gap=8, eye_size=(2, 3),
            mouth_dy=5, collar_dy=6, collar_w=2, collar_curve=2, P=P, collar=C(COLLAR), back=_back, patch=_patch, front=_front)


def animations():
    f = lambda **kw: ms.frame(SPEC, **kw)  # noqa: E731
    a = ms.common(SPEC, jump_lift=4)
    a['bark'] = ([f(mouth='open', ears='up', fx=('bark',)), f(dy=-1, mouth='grin', ears='up', arms='out', fx=('bark',))], 6)
    a['brave'] = ([f(squash=-1, wide=1, mouth='smile', ears='up', fx=(('sparkle', 30, 20),)),
                   f(squash=-1, wide=1, dy=-1, mouth='smile', ears='up', arms='up', fx=(('sparkle', 8, 8),))], 4)
    return a


def portrait():
    return ms.portrait(SPEC)
