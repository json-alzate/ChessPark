"""
Chocolate («Choco»), versión **simple** (reforma 2026-12-06, ver `monster_simple.py`). La anterior sigue en `monster_choco_min.py`.

Bolita marrón con hocico crema y orejas caídas que se mueven al correr. **Su rasgo: la mirada de loquito**, dos ojazos blancos
saltones con las pupilas chiquitas. Collar verde con la franja naranja. Trae además `dash` (sale disparado) y `stare` (¡un gato!).
"""
import monster_simple as ms
from monster_simple import ell
from pixel import C

W, H = 50, 41
COLLAR = '#7fd35a'
META = {'id': 'choco_monstruo', 'name': 'Choco (monstruo)', 'size': 'M', 'cell': (54, 43), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'simple: bolita marrón de orejas caídas y ojazos de loquito; collar verde con franja naranja'}

P = dict(body=C('#6e4331'), shade=C('#4d2e21'), light=C('#e3d9cf'), ear=C('#4a2b1e'))


def _back(d, g):
    s, ears, ph = g['s'], g['pose']['ears'], g['pose']['phase']
    sway = (0, 1, 0, -1)[ph % 4]
    for ex, side in ((g['cx'] - g['rx'] + s(2), -1), (g['cx'] + g['rx'] - s(3), 1)):
        if ears == 'wind':
            ell(d, ex - s(3), g['top'] + s(5) + side, s(6), s(2), P['ear'])
        elif ears == 'up':
            ell(d, ex + side * s(2), g['top'] + s(2), s(3), s(5), P['ear'])
        elif side == 1:  # la de atrás asoma por el lado de la cara
            ell(d, g['cx'] + g['rx'], g['top'] + s(9) + (s(2) if ears == 'down' else 0) - sway, s(3), s(6), P['ear'])


def _front(d, g):
    """Las orejas caídas, por delante: dos solapas que cuelgan a los lados de la cabeza y se balancean al correr."""
    s, ears, ph = g['s'], g['pose']['ears'], g['pose']['phase']
    if ears in ('wind', 'up'):
        return
    sway = (0, 1, 0, -1)[ph % 4]
    drop = s(2) if ears == 'down' else 0
    ell(d, g['cx'] - g['rx'] + s(1), g['top'] + s(9) + drop - sway, s(3), s(6), P['ear'])


def _patch(d, g):
    ell(d, g['mouth'][0], g['mouth'][1] + g['s'](1), g['s'](6), g['s'](4), P['light'])


SPEC = dict(W=W, H=H, rx=15, ry=13, cx=22, feet_h=4, foot_w=7, band=(1, 3), arm_r=3, face_dx=5, eye_dy=-4, eye_gap=10, eye_size=(6, 6),
            eye_style='googly', mouth_dy=7, collar_dy=8, collar_w=3, collar_stripe=C('#f0903c'), P=P, collar=C(COLLAR),
            back=_back, patch=_patch, front=_front)


def animations():
    f = lambda **kw: ms.frame(SPEC, **kw)  # noqa: E731
    a = ms.common(SPEC)
    a['dash'] = ([f(dx=2, feet=(0, 3), arms='out', ears='wind', mouth='open', fx=('lines',)),
                  f(dx=2, dy=-1, feet=(3, 0), arms='out', ears='wind', mouth='open', phase=2, fx=('lines',))], 12)
    a['stare'] = ([f(ears='up', mouth='O', fx=(('glyph', '!', SPEC['cx'] + 13, 2, C('#ffd24a')),)),
                   f(dy=-1, ears='up', mouth='O', look=1, fx=(('glyph', '!', SPEC['cx'] + 13, 1, C('#ffd24a')),))], 3)
    return a


def portrait():
    return ms.portrait(SPEC)
