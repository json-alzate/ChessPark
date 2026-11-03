"""
Nannukk, el alaskan malamute del Chess Runner, en pixel art.

No comparte cuerpo con `dog.py`: es otra raza (más grande, esponjosa, de orejas paradas y cola enroscada sobre el lomo),
así que dibuja sus propios poses, con el mismo estilo de mascota (cabezón, lengua afuera) y las mismas convenciones:
mira a la derecha, los pies quedan abajo y el contorno de 1 px lo añade `outlined()`.

Tamaño: cuadro de 66×53 antes del contorno (68×55 con él), frente a los 50×38 (52×40) de Chocolate. Es unas 1,3 veces
más grande: la mayor de la manada. Ver `docs/personajes/README.md` para la regla de tamaños.
"""
from dataclasses import dataclass

from PIL import ImageDraw

from pixel import C, R, layer, outlined

OX = 6   # holgura a la izquierda para la cola, que sobresale
TOP = 5  # holgura arriba para las orejas y la cola
W, H = 66, 53


@dataclass(frozen=True)
class MalamutePalette:
    saddle: tuple        # manto gris de lomo y flancos
    saddle_light: tuple  # reflejo del manto
    saddle_dark: tuple   # antifaz y sombra del manto
    cream: tuple         # pecho, mejillas y patas
    cream_shade: tuple
    tan: tuple           # cejas y marcas canela
    white: tuple         # hocico, panza, patitas y la punta de la cola
    nose: tuple
    eye: tuple
    ear_inner: tuple
    collar: tuple
    collar_stripe: tuple
    tag: tuple
    tongue: tuple
    tongue_shade: tuple
    paw: tuple
    outline: tuple
    mouth_dark: tuple = C('#3d1420')
    eye_white: tuple = C('#ffffff')


# Colores sacados de las fotos: manto gris acero con antifaz casi negro, cara y pecho crema, hocico y patas blancas.
NANNUKK = MalamutePalette(
    saddle=C('#5d6068'), saddle_light=C('#82868f'), saddle_dark=C('#33353c'),
    cream=C('#e6d8bd'), cream_shade=C('#c4b08f'), tan=C('#bf9a68'), white=C('#f7f3ea'),
    nose=C('#1c1819'), eye=C('#3a2418'), ear_inner=C('#d9b8a4'),
    collar=C('#ee6f86'), collar_stripe=C('#ffd2dc'), tag=C('#ffd24a'),
    tongue=C('#ff8aa1'), tongue_shade=C('#e0587a'), paw=C('#d9cfbd'), outline=C('#1f191c'),
)


def _tufts(d, pts, color):
    """Pelillos sueltos: píxeles sobre el borde que rompen la silueta y la hacen esponjosa."""
    for x, y in pts:
        d.point((x + OX, y), fill=color)


def _leg(d, x, y0, y1, dx, color, p):
    x += OX
    d.polygon([(x, y0), (x + 7, y0), (x + dx + 7, y1), (x + dx, y1)], fill=color)
    R(d, x + dx - 1, y1 - 2, x + dx + 8, y1, p.white)       # patota blanca
    R(d, x + dx + 1, y1, x + dx + 2, y1, p.paw)             # almohadilla
    R(d, x + dx + 5, y1, x + dx + 6, y1, p.paw)


def _tail(d, p, tail):
    """Cola enroscada sobre el lomo, con la punta blanca. `tail` la sube o la baja un poco (meneo)."""
    t = {0: 0, 1: -2, -1: 2}[tail] + TOP
    d.polygon([(x + OX, y + t) for x, y in
               [(9, 21), (3, 18), (0, 12), (1, 6), (6, 2), (13, 1), (19, 4), (17, 8), (12, 7), (8, 11), (11, 18)]],
              fill=p.saddle)
    d.polygon([(x + OX, y + t) for x, y in [(10, 1), (13, 1), (19, 4), (17, 8), (14, 7), (12, 4)]], fill=p.white)
    d.line([(1 + OX, 8 + t), (3 + OX, 4 + t)], fill=p.saddle_light)   # reflejo del plumero
    d.point((7 + OX, 12 + t), fill=p.saddle_dark)


def _eye(d, ex, ey, p, closed=False):
    if closed:
        R(d, ex, ey + 1, ex, ey + 1, p.nose)
        R(d, ex + 1, ey, ex + 2, ey, p.nose)
        R(d, ex + 3, ey + 1, ex + 3, ey + 1, p.nose)
    else:
        R(d, ex, ey, ex + 2, ey + 2, p.eye)
        d.point((ex, ey), fill=p.eye_white)


def _head(d, p, X, Y, mouth='smile', eye='open', ear=0):
    """La cabezota: antifaz, cejas canela, hocico blanco, mejillas esponjosas, orejas paradas y collar."""
    # oreja lejana (detrás de la cabeza)
    d.polygon([(33 + X, 5 + Y), (35 + X, -3 + Y), (41 + X, 3 + Y)], fill=p.saddle_dark)
    # cabeza crema y manto en la frente
    d.ellipse([29 + X, 1 + Y, 52 + X, 22 + Y], fill=p.cream)
    d.pieslice([29 + X, 1 + Y, 52 + X, 22 + Y], 180, 360, fill=p.saddle)
    R(d, 31 + X, 8 + Y, 51 + X, 9 + Y, p.cream)
    # franja clara que baja por el entrecejo hasta el hocico
    d.polygon([(40 + X, 2 + Y), (44 + X, 2 + Y), (47 + X, 10 + Y), (42 + X, 10 + Y)], fill=p.cream)
    # antifaz oscuro alrededor del ojo
    R(d, 38 + X, 6 + Y, 46 + X, 7 + Y, p.saddle_dark)
    R(d, 34 + X, 5 + Y, 37 + X, 6 + Y, p.saddle_dark)
    # cejas canela
    R(d, 40 + X, 4 + Y, 42 + X, 4 + Y, p.tan)
    R(d, 45 + X, 4 + Y, 47 + X, 4 + Y, p.tan)
    # hocico
    d.rounded_rectangle([42 + X, 9 + Y, 56 + X, 19 + Y], radius=4, fill=p.white)
    R(d, 43 + X, 18 + Y, 55 + X, 19 + Y, p.cream)
    R(d, 55 + X, 9 + Y, 56 + X, 12 + Y, p.nose)
    d.point((54 + X, 9 + Y), fill=p.nose)
    # ojo
    _eye(d, 42 + X, 6 + Y, p, closed=(eye == 'closed'))
    # boca
    if mouth == 'smile':
        R(d, 44 + X, 16 + Y, 54 + X, 16 + Y, p.saddle_dark)
        d.point((43 + X, 15 + Y), fill=p.saddle_dark)
        R(d, 47 + X, 17 + Y, 50 + X, 21 + Y, p.tongue)
        R(d, 48 + X, 19 + Y, 49 + X, 20 + Y, p.tongue_shade)
    elif mouth == 'open':
        R(d, 45 + X, 15 + Y, 54 + X, 16 + Y, p.mouth_dark)
        R(d, 46 + X, 17 + Y, 54 + X, 18 + Y, p.white)
        R(d, 47 + X, 16 + Y, 51 + X, 21 + Y, p.tongue)
        R(d, 49 + X, 18 + Y, 50 + X, 20 + Y, p.tongue_shade)
    # mejillas esponjosas (picos de pelo bajo la cabeza)
    for x in (31, 34, 37, 40):
        d.polygon([(x + X, 19 + Y), (x + 3 + X, 19 + Y), (x + 1 + X, 24 + Y)], fill=p.cream)
    d.polygon([(32 + X, 18 + Y), (37 + X, 18 + Y), (36 + X, 22 + Y)], fill=p.cream_shade)
    # oreja cercana, parada, con el interior claro
    ey = 0 if ear == 0 else 2
    d.polygon([(30 + X, 7 + Y + ey), (32 + X, -3 + Y + ey), (40 + X, 3 + Y + ey)], fill=p.saddle)
    d.polygon([(32 + X, 5 + Y + ey), (33 + X, 0 + Y + ey), (37 + X, 3 + Y + ey)], fill=p.ear_inner)
    d.point((31 + X, 1 + Y + ey), fill=p.saddle_light)
    # collar
    R(d, 28 + X, 18 + Y, 37 + X, 22 + Y, p.collar)
    d.point([(29 + X, 19 + Y), (31 + X, 19 + Y), (33 + X, 19 + Y), (35 + X, 19 + Y)], fill=p.collar_stripe)
    d.ellipse([32 + X, 22 + Y, 35 + X, 25 + Y], fill=p.tag)


def nannukk(legs=(0, 0, 0, 0), bob=0, tail=0, hd=(0, 0), mouth='smile', eye='open', ear=0, lift=0,
            palette=NANNUKK):
    """De pie / caminando / corriendo. `legs` son los desplazamientos de las 4 patas; `hd` mueve la cabeza."""
    p = palette
    sp = layer(W, H)
    d = ImageDraw.Draw(sp)
    oy = bob + TOP
    X, Y = OX + hd[0], oy + hd[1] + 1
    for i, x in ((0, 9), (2, 26)):                    # patas del lado lejano
        _leg(d, x, 29 + oy, 45 + TOP - lift, legs[i], p.cream_shade, p)
    _tail(d, p, tail)
    # cuerpo: manto arriba y a los lados, panza crema y pecho esponjoso
    d.ellipse([3 + OX, 12 + oy, 36 + OX, 34 + oy], fill=p.saddle)
    d.ellipse([9 + OX, 28 + oy, 34 + OX, 38 + oy], fill=p.cream)
    d.ellipse([16 + OX, 31 + oy, 33 + OX, 38 + oy], fill=p.white)
    R(d, 9 + OX, 12 + oy, 24 + OX, 13 + oy, p.saddle_light)
    # la raya del lomo y el borde inferior del manto, para que no sea una mancha plana
    for x in range(8, 28, 3):
        d.point((x + OX, 17 + oy), fill=p.saddle_dark)
    for x in range(5, 17, 2):
        d.point((x + OX, 27 + oy + (x % 3)), fill=p.saddle_dark)
    # pecho crema esponjoso, hacia la cabeza
    d.ellipse([27 + OX, 17 + oy, 39 + OX, 36 + oy], fill=p.cream)
    for yy in (22, 26, 30, 34):
        d.point((38 + OX, yy + oy), fill=p.cream)
    _tufts(d, [(8, 12 + oy), (13, 11 + oy), (19, 11 + oy), (25, 12 + oy), (4, 16 + oy), (3, 22 + oy),
               (4, 28 + oy)], p.saddle)
    for i, x in ((1, 5), (3, 30)):                    # patas del lado cercano
        _leg(d, x, 29 + oy, 45 + TOP - lift, legs[i], p.cream, p)
    _head(d, p, X, Y, mouth=mouth, eye=eye, ear=ear)
    return outlined(sp, p.outline)


def nannukk_sit(f=0, palette=NANNUKK):
    """Sentado, mirando al frente-derecha. `f` alterna la cola (0/1)."""
    p = palette
    sp = layer(W, H - TOP)
    d = ImageDraw.Draw(sp)
    wag = (0, 2)[f]
    # cola enroscada detrás
    d.polygon([(x, y - wag) for x, y in
               [(6, 44), (1, 38), (1, 30), (6, 26), (12, 28), (11, 33), (8, 34), (10, 41), (13, 44)]], fill=p.saddle)
    d.polygon([(x, y - wag) for x, y in [(1, 38), (1, 31), (4, 28), (6, 33), (4, 38)]], fill=p.white)
    # anca y cuerpo erguido
    d.ellipse([5, 28, 25, 47], fill=p.saddle)
    d.ellipse([10, 12, 34, 44], fill=p.saddle)
    R(d, 14, 12, 26, 13, p.saddle_light)
    d.ellipse([20, 20, 36, 46], fill=p.cream)
    d.ellipse([22, 32, 34, 47], fill=p.white)
    # patas delanteras y trasera
    R(d, 24, 36, 31, 47, p.white)
    R(d, 24, 47, 31, 47, p.paw)
    R(d, 13, 44, 25, 47, p.white)
    R(d, 6, 44, 14, 47, p.white)
    R(d, 14, 38, 20, 44, p.cream_shade)
    # cabeza
    _head(d, p, -2, 5, mouth='smile', eye='open')
    full = layer(W, H)
    full.paste(sp, (0, TOP), sp)
    return outlined(full, p.outline)


def animations(palette=NANNUKK):
    """Las poses de Nannukk en el runner: nombre -> (cuadros, fps). Mismos nombres y ritmos que las de Chocolate."""
    n = lambda **kw: nannukk(palette=palette, **kw)  # noqa: E731
    return {
        'run': ([n(legs=(-7, -5, 7, 5), bob=-2, lift=2, ear=1, mouth='open', tail=1),
                 n(legs=(2, 3, -2, -3), bob=0, lift=3, ear=1, mouth='open'),
                 n(legs=(5, 7, -5, -7), bob=-2, lift=2, ear=1, mouth='open', tail=1),
                 n(legs=(-2, -3, 2, 3), bob=0, lift=3, ear=1, mouth='open')], 12),
        'jump': ([n(legs=(-8, -6, 8, 6), bob=-3, lift=3, ear=1, mouth='open', hd=(1, -1), tail=1),
                  n(legs=(1, 1, -1, -1), bob=-3, lift=8, ear=1, mouth='open', hd=(0, -1), tail=0),
                  n(legs=(6, 4, 9, 7), bob=-1, lift=2, ear=1, mouth='open', hd=(0, 1), tail=-1)], 1),
        'hurt': ([n(legs=(0, 0, 0, 0), bob=2, eye='closed', mouth='open', hd=(-2, 2), ear=1, tail=-1),
                  n(legs=(0, 0, 0, 0), bob=3, eye='closed', mouth='open', hd=(-1, 3), ear=1, tail=-1)], 8),
        'happy': ([n(bob=-3, mouth='open', tail=1, hd=(0, -1), ear=1),
                   n(bob=0, mouth='open', tail=-1)], 6),
        'idle': ([nannukk_sit(0, palette), nannukk_sit(1, palette)], 3),
    }
