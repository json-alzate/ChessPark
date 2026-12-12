"""
Kiana, versión **simple** (reforma 2026-12-06, ver `monster_simple.py`). La anterior sigue en `monster_kiana_min.py`.

Una almohada cobriza con la cara y la barriga blancas, **más delgada** desde el 2026-12-07 (cuerpo 31 px de ancho en vez de 39). **Su rasgo: los ojos ámbar entrecerrados**, serenísima y dormilona.
Collar rosa antiguo. Trae además `dig` (escarba) y `sleep` (se queda dormida).
"""
import monster_simple as ms
from monster_simple import ell, tri
from pixel import C

W, H = 54, 44
COLLAR = '#c98a9c'
META = {'id': 'kiana_monstruo', 'name': 'Kiana (monstruo)', 'size': 'L', 'cell': (58, 47), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'simple: almohada cobriza de cara blanca y ojos ámbar entrecerrados; collar rosa antiguo'}

P = dict(body=C('#c8662f'), shade=C('#9a4a22'), light=C('#fbf3ea'), ear_in=C('#f3c9a8'))


def _back(d, g):
    s = g['s']
    lift = {'up': -1, 'down': 2}.get(g['pose']['ears'], 0)
    for ex in (g['cx'] - s(8), g['cx'] + s(7)):
        b = g['top'] + s(4) + lift
        tri(d, [(ex - s(5), b), (ex + s(5), b), (ex, b - s(8))], P['body'])
        tri(d, [(ex - s(2), b), (ex + s(2), b), (ex, b - s(5))], P['ear_in'])


def _patch(d, g):
    s = g['s']
    ell(d, g['fx'], g['cy'] + s(7), s(13), s(11), P['light'])
    tri(d, [(g['fx'] - s(4), g['ey'] + s(3)), (g['fx'] + s(4), g['ey'] + s(3)), (g['fx'], g['ey'] - s(4))], P['light'])


SPEC = dict(W=W, H=H, shape='box', corner=8, rx=15, ry=13, cx=26, feet_h=4, foot_w=8, band=(3, 3), arm_r=3, face_dx=4, eye_dy=-3, eye_gap=10,
            eye_size=(4, 4), iris=C('#e0a030'), mouth_dy=6, collar_dy=8, collar_w=2, collar_curve=3, P=P, collar=C(COLLAR),
            back=_back, patch=_patch, open_eyes='sleepy')


def animations():
    f = lambda **kw: ms.frame(SPEC, **kw)  # noqa: E731
    a = ms.common(SPEC)
    a['dig'] = ([f(dy=1, squash=1, arms='front', eyes='sleepy', fx=(('dirt', ((8, 30), (5, 26), (11, 24))),)),
                 f(dy=1, squash=2, arms='down', eyes='sleepy', fx=(('dirt', ((4, 22), (9, 27), (2, 29))),))], 6)
    a['sleep'] = ([f(squash=2, wide=1, eyes='closed', mouth='flat', ears='down', fx=(('glyph', 'z', 44, 10),)),
                   f(squash=3, wide=1, eyes='closed', mouth='flat', ears='down', fx=(('glyph', 'Z', 46, 6),))], 2)
    return a


def portrait():
    return ms.portrait(SPEC)
