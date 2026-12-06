"""
Nannukk, versión **simple** (reforma 2026-12-06, ver `monster_simple.py`). La anterior, minimalista, sigue en `monster_nannukk_min.py`.

El bolón gris y crema de la manada, el más grande. **Su rasgo: la boca enorme con la lengua siempre afuera.** Sin cuernos ni pelitos.
Trae además `land` (aplasta el suelo al caer) y `eat` (se come una galleta del juego).

    ./.venv/bin/python preview_monster_simple.py
"""
import monster_simple as ms
from monster_simple import ell, tri, FX
from pixel import C

W, H = 68, 55
COLLAR = '#ee6f86'
META = {'id': 'nannukk_monstruo', 'name': 'Nannukk (monstruo)', 'size': 'XL', 'cell': (70, 56), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'simple: bolón gris con hocico crema, boca enorme y la lengua siempre afuera, collar rosa; come las galletas del juego'}

P = dict(body=C('#737884'), shade=C('#555963'), light=C('#f1e9da'), ear_in=C('#4d505a'))


def _back(d, g):
    s = g['s']
    lift = {'up': -1, 'down': 2}.get(g['pose']['ears'], 0)
    for ex, lean in ((g['cx'] - s(11), -1), (g['cx'] + s(9), 1)):
        b = g['top'] + s(5) + lift
        tri(d, [(ex - s(5), b), (ex + s(5), b), (ex + lean * s(1), b - s(10))], P['body'])
        tri(d, [(ex - s(2), b), (ex + s(2), b), (ex + lean * s(1), b - s(6))], P['ear_in'])


def _patch(d, g):
    ell(d, g['fx'] + g['s'](1), g['ey'] + g['s'](10), g['s'](14), g['s'](9), P['light'])


def _mouth(d, g, state):
    s = g['s']
    mx, my = g['mouth']
    sway = (0, 1, 0, -1)[g['pose']['phase'] % 4]
    if state in ('open', 'smile'):
        ell(d, mx, my + s(1), s(8), s(5), FX['mouth'])
        top = my + s(3)
    elif state == 'O':
        ell(d, mx, my + s(1), s(4), s(5), FX['mouth'])
        top = my + s(3)
    else:  # flat, chew, wavy: boca cerrada, la lengua sigue afuera
        ms.mouth(d, mx, my + 1, 'chew' if state == 'chew' else 'smile', g['k'] * 2)
        top = my + s(2)
    tx = mx + s(2)
    length = s(6) if state != 'chew' else s(4)
    d.rectangle([tx - s(3) + sway, top, tx + s(3) + sway, top + length - 1], fill=FX['tongue'])
    ell(d, tx + sway, top + length - 1, s(3), s(2), FX['tongue'])
    d.line([(tx + sway, top + 1), (tx + sway, top + length - 1)], fill=C('#d0566c'))


SPEC = dict(W=W, H=H, rx=23, ry=18, cx=32, feet_h=5, foot_w=10, band=(3, 3), arm_r=4, face_dx=6, eye_dy=-7, eye_gap=14, eye_size=(4, 5),
            mouth_dy=7, collar_dy=8, collar_w=3, collar_curve=4, P=P, collar=C(COLLAR), back=_back, patch=_patch, mouth_fn=_mouth,
            mouth='open')


def animations():
    f = lambda **kw: ms.frame(SPEC, **kw)  # noqa: E731
    a = ms.common(SPEC, idle=[f(mouth='chew'), f(squash=1, mouth='open', phase=1)], jump_lift=5)
    a['jump'] = ([
        f(dy=2, squash=4, wide=3, eyes='closed', mouth='flat', ears='down'),
        f(dy=-5, squash=-1, feet=(5, 5), arms='up', ears='up'),
        f(dy=-2, feet=(2, 1), arms='up', ears='up', fx=('lines',)),
    ], 1)
    a['land'] = ([f(dy=2, squash=5, wide=4, eyes='closed', mouth='flat', fx=('dust',)), f(squash=2, wide=1, fx=('dust',), phase=1)], 6)
    a['eat'] = ([
        f(fx=(('cookie', 16, -4),)),
        f(phase=1, fx=(('cookie', 10, -1),)),
        f(mouth='chew', fx=(('cookie', 7, 1, 1), ('crumbs', 2))),
        f(mouth='chew', eyes='happy', fx=(('crumbs', 4),)),
    ], 4)
    a['howl'] = (a['howl'][0], 4)
    a['idle'] = (a['idle'][0], 3)
    return a


def portrait():
    return ms.portrait(SPEC)
