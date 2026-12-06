"""
La gatita (NG), versión **simple** (reforma 2026-12-06, ver `monster_simple.py`). La anterior sigue en `monster_gatita_min.py`.

La más pequeña: bolita blanca calicó (una mancha naranja y una gris) con orejas de gata. **Su rasgo: la cola en signo de
interrogación**, su curiosidad hecha forma. Collar morado. Trae además `flip` (voltereta) y `curious` (ladea la cabeza).
"""
import monster_simple as ms
from monster_simple import ell, tri
from pixel import C

W, H = 31, 27
COLLAR = '#b79be6'
META = {'id': 'gatita_monstruo', 'name': 'La gatita (monstruo)', 'size': 'S', 'cell': (35, 29), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'simple: bolita blanca calicó con orejas de gata y la cola en signo de interrogación; collar morado'}

P = dict(body=C('#f7f3ec'), shade=C('#d6cfc4'), light=C('#f7f3ec'), hand=C('#f7f3ec'), orange=C('#e8964a'), gray=C('#6f6a70'),
         ear_in=C('#f2a7b8'))


def _back(d, g):
    s, ph = g['s'], g['pose']['phase']
    if not g['pose'].get('portrait_like'):
        # la cola: sube por detrás y se enrosca arriba como un «?»
        x0, y0 = g['cx'] - g['rx'] + s(1), g['cy'] + s(2)
        sway = (0, 1, 0, -1)[ph % 4]
        pts = [(x0, y0), (x0 - s(3), y0 - s(2)), (x0 - s(4), y0 - s(6)), (x0 - s(3) + sway, y0 - s(9)), (x0 + sway, y0 - s(10)),
               (x0 + s(2) + sway, y0 - s(8))]
        d.line(pts, fill=P['gray'], width=2)
    ears = g['pose']['ears']
    for ex, col in ((g['cx'] - s(4), P['orange']), (g['cx'] + s(4), P['body'])):
        b = g['top'] + s(3) + (s(1) if ears == 'down' else 0)
        tri(d, [(ex - s(3), b), (ex + s(3), b), (ex, b - s(5) - (1 if ears == 'up' else 0))], col)
        tri(d, [(ex - s(1), b), (ex + s(1), b), (ex, b - s(3))], P['ear_in'])


def _patch(d, g):
    s = g['s']
    ell(d, g['cx'] - s(4), g['top'] + s(2), s(5), s(4), P['orange'])
    ell(d, g['cx'] - s(7), g['cy'] + s(2), s(3), s(4), P['gray'])


SPEC = dict(W=W, H=H, rx=8, ry=7, cx=17, feet_h=4, foot_w=4, band=(1, 2), arm_r=2, face_dx=2, eye_dy=-1, eye_gap=6, eye_size=(2, 3),
            iris=None, mouth_dy=3, collar_dy=4, collar_w=2, collar_curve=1, P=P, collar=C(COLLAR), back=_back, patch=_patch)


def animations():
    f = lambda **kw: ms.frame(SPEC, **kw)  # noqa: E731
    a = ms.common(SPEC, jump_lift=4)
    a['flip'] = ([f(dy=-3, feet=(4, 4), arms='up', eyes='happy', rotate=90), f(dy=-4, feet=(5, 5), arms='up', eyes='happy', rotate=180)], 8)
    a['curious'] = ([f(dx=1, ears='up', mouth='O', fx=(('glyph', '?', 23, 1, C('#b79be6')),)),
                     f(dx=1, dy=-1, ears='down', mouth='O', look=1, fx=(('glyph', '?', 24, 0, C('#b79be6')),))], 3)
    return a


def portrait():
    return ms.portrait(SPEC, target_rx=9)
