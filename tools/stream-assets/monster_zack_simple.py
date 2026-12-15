"""
Zack, versión **simple** (reforma 2026-12-06, ver `monster_simple.py`). La anterior sigue en `monster_zack_min.py`.

Un huevo alto gris con el gorro negro en pico y la cara blanca. **Su rasgo: el ojo azul** (el derecho de Zack, a la izquierda del
dibujo), grande y brillante, junto al castaño pequeño y sereno. Collar amarillo. Trae además `freeze` (exhala escarcha).
"""
import monster_simple as ms
from monster_simple import ell, tri, FX
from pixel import C

W, H = 54, 44
COLLAR = '#ffd447'
META = {'id': 'zack_monstruo', 'name': 'Zack (monstruo)', 'size': 'L', 'cell': (58, 47), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'simple: huevo gris de gorro negro y cara blanca, un ojo azul grande y otro castaño sereno; collar amarillo'}

P = dict(body=C('#7d828f'), shade=C('#5c606b'), light=C('#f4f6fa'), cap=C('#2d2f3a'), blue=C('#4fb4f0'), brown=C('#7a4a26'))


def _back(d, g):
    s = g['s']
    lift = {'up': -1, 'down': 2}.get(g['pose']['ears'], 0)
    for ex in (g['cx'] - s(7), g['cx'] + s(7)):
        b = g['top'] + s(5) + lift
        tri(d, [(ex - s(4), b), (ex + s(4), b), (ex, b - s(7))], P['cap'])


def _patch(d, g):
    s = g['s']
    ell(d, g['fx'] - s(1), g['cy'] + s(4), s(11), s(13), P['light'])
    if not g['pose']['back_view']:
        ell(d, g['cx'], g['top'] + s(2), g['rx'] + s(2), s(7), P['cap'])
        tri(d, [(g['fx'] - s(5), g['top'] + s(7)), (g['fx'] + s(5), g['top'] + s(7)), (g['fx'], g['ey'] - s(1))], P['cap'])
    else:
        ell(d, g['cx'], g['top'] + s(4), g['rx'] + s(2), s(9), P['cap'])


def _eyes(d, g):
    state = g['pose']['eyes']
    (bx, by), (cx_, cy_) = g['eyes']
    if state == 'open':
        ell(d, bx, by, g['s'](3) + 1, g['s'](3) + 1, FX['pupil'])
        ell(d, bx, by, g['s'](3), g['s'](3), P['blue'])
        d.rectangle([bx, by - 1, bx + 1, by + 1], fill=FX['pupil'])
        d.point([(bx - 1, by - 2)], fill=FX['white'])
        ms.eye(d, cx_, cy_ + 1, (3, 3), 'sleepy', iris=P['brown'])
    else:
        ms.eye(d, bx, by, (5, 5), state)
        ms.eye(d, cx_, cy_, (3, 3), state)


SPEC = dict(W=W, H=H, shape='round', rx=13, ry=16, cx=26, feet_h=4, foot_w=7, band=(3, 3), arm_r=3, face_dx=3, eye_dy=-3, eye_gap=10,
            eye_size=(4, 4), mouth_dy=7, mouth_dx=2, collar_dy=8, collar_w=2, collar_curve=2, P=P, collar=C(COLLAR),
            back=_back, patch=_patch, eyes_fn=_eyes)


def animations():
    f = lambda **kw: ms.frame(SPEC, **kw)  # noqa: E731
    a = ms.common(SPEC, run_fps=10, jump_lift=4)
    a['freeze'] = ([f(mouth='O', arms='out', fx=(('breath', 2),)), f(squash=-1, mouth='O', arms='out', fx=(('breath', 3),))], 4)
    return a


def portrait():
    return ms.portrait(SPEC)
