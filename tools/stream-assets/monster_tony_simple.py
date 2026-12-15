"""
Tony, versión **simple** (reforma 2026-12-06, ver `monster_simple.py`). La anterior sigue en `monster_tony_min.py`.

Bolita negra de orejitas caídas y ojos ámbar. **Su rasgo: el pecho blanco**, un babero que se ve de lejos. Collar azul. Trae
además `pounce` (salto de cazador) y `scared` (los cohetes).
"""
import monster_simple as ms
from monster_simple import ell, tri
from pixel import C

W, H = 50, 41
COLLAR = '#3d7be0'
META = {'id': 'tony_monstruo', 'name': 'Tony (monstruo)', 'size': 'M', 'cell': (52, 42), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'simple: bolita negra de orejitas caídas, ojos ámbar y el pecho blanco; collar azul'}

P = dict(body=C('#34323e'), shade=C('#22202a'), light=C('#f4f2ee'), hand=C('#f4f2ee'), foot=C('#f4f2ee'), ear=C('#5e596e'))


def _back(d, g):
    s = g['s']
    if g['pose']['ears'] == 'up':  # al saltar o de contento se le levantan
        for ex, side in ((g['cx'] - s(8), -1), (g['cx'] + s(7), 1)):
            b = g['top'] + s(3)
            tri(d, [(ex - s(4), b + s(2)), (ex + s(4), b + s(2)), (ex + side * s(2), b - s(6))], P['body'])


def _front(d, g):
    s, ears = g['s'], g['pose']['ears']
    if ears == 'up':
        return
    low = s(2) if ears == 'down' else 0
    for ex, side in ((g['cx'] - g['rx'] + s(4), -1), (g['cx'] + g['rx'] - s(4), 1)):
        t = g['top'] + s(3)
        d.polygon([(ex - side * s(3), t), (ex + side * s(2), t - s(1)), (ex + side * s(4), t + s(7) + low), (ex + side * s(1), t + s(8) + low)],
                  fill=P['ear'])


def _patch(d, g):
    s = g['s']
    ell(d, g['fx'] - s(1), g['cy'] + s(9), s(7), s(8), P['light'])
    ell(d, g['mouth'][0], g['mouth'][1], s(4), s(3), C('#4a4756'))


SPEC = dict(W=W, H=H, rx=15, ry=13, cx=22, feet_h=4, foot_w=7, band=(2, 3), arm_r=3, face_dx=5, eye_dy=-4, eye_gap=9, eye_size=(2, 3),
            eye_style='ring', mouth_dy=5, collar_dy=4, collar_w=2, collar_curve=3, P=P, collar=C(COLLAR),
            back=_back, patch=_patch, front=_front, outline=C('#0f0d14'))


def animations():
    f = lambda **kw: ms.frame(SPEC, **kw)  # noqa: E731
    a = ms.common(SPEC)
    a['pounce'] = ([f(dy=2, squash=3, wide=2, ears='down', mouth='flat'),
                    f(dx=3, dy=-4, squash=1, wide=2, feet=(4, 6), arms='out', ears='up', mouth='open', fx=('lines',))], 6)
    a['scared'] = ([f(tremble=-1, squash=2, ears='down', eyes='wide', mouth='wavy', arms='up', fx=('shake',)),
                    f(tremble=1, squash=2, ears='down', eyes='wide', mouth='wavy', arms='up', fx=('shake',))], 10)
    return a


def portrait():
    return ms.portrait(SPEC)
