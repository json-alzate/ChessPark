"""
Tormenta, versión **simple** (reforma 2026-12-06, ver `monster_simple.py`). La anterior sigue en `monster_tormenta_min.py`.

Bolita de **un solo color**, el amarillo crema que antes era su barriga (2026-12-07: todo el cuerpo de ese tono, sin parche), con una
sonrisa de loca. **Su rasgo: el pelo de punta**, una cresta de cuatro picos como recién
salida de un torbellino. Collar negro. Trae además `spin` (el torbellino) y `dizzy` (queda mareada).
"""
import monster_simple as ms
from monster_simple import ell, tri, FX
from pixel import C

W, H = 50, 41
COLLAR = '#2a2a31'
META = {'id': 'tormenta_monstruo', 'name': 'Tormenta (monstruo)', 'size': 'M', 'cell': (54, 43), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'simple: bolita amarilla crema de un solo color, cresta en picos y sonrisa loca; collar negro'}

# Un solo color: el cuerpo, la cresta, las manos y los pies son del amarillo crema; la sombra (abajo) es el mismo tono más oscuro
P = dict(body=C('#f2dcb6'), shade=C('#cfab74'), light=C('#f2dcb6'), hand=C('#e3c38f'))


def _back(d, g):
    s = g['s']
    wob = (0, 1, 0, -1)[g['pose']['phase'] % 4]
    for i, (dx, h, lean) in enumerate(((-11, 6, -4), (-5, 9, -3), (1, 9, -1), (7, 6, 1))):
        x = g['cx'] + s(dx)
        base = g['top'] + s(4 + abs(dx) // 3)
        tri(d, [(x - s(2), base), (x + s(2), base), (x + s(lean) + (wob if i % 2 else -wob), base - s(h))], P['body'])


def _mouth(d, g, state):
    mx, my = g['mouth']
    if state == 'grin':
        ell(d, mx, my + 1, 4, 2, FX['mouth'])
        d.line([(mx - 3, my), (mx + 3, my)], fill=FX['tooth'])
        d.rectangle([mx + 1, my + 2, mx + 3, my + 4], fill=FX['tongue'])
    else:
        ms.mouth(d, mx, my, state)


SPEC = dict(W=W, H=H, rx=14, ry=12, cx=23, feet_h=4, foot_w=7, band=(3, 3), arm_r=3, face_dx=5, eye_dy=-3, eye_gap=9, eye_size=((3, 4), (2, 3)),
            mouth_dy=5, collar_dy=7, collar_w=2, collar_curve=3, P=P, collar=C(COLLAR), back=_back, mouth_fn=_mouth,
            mouth='grin')


def animations():
    f = lambda **kw: ms.frame(SPEC, **kw)  # noqa: E731
    a = ms.common(SPEC)
    a['idle'] = ([f(), f(squash=1, eyes='closed', phase=1)], 4)
    a['spin'] = ([
        f(fx=(('swirl', 0),)),
        f(back_view=True, phase=1, fx=(('swirl', 1),)),
        ms.mirrored(f(phase=2, fx=(('swirl', 2),))),
        f(back_view=True, phase=3, fx=(('swirl', 3),)),
    ], 14)
    a['dizzy'] = ([f(eyes='spiral', mouth='wavy', fx=('stars',)), f(dx=1, eyes='spiral', mouth='wavy', phase=1, fx=('stars',))], 4)
    return a


def portrait():
    return ms.portrait(SPEC)
