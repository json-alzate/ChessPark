"""
Jefe de la zona 5 (la sabana seca al anochecer): **Splash**, el elefante, plan Rápida+ (20 min).
Ficha: `docs/personajes/jefes/elefante.md`.

Un elefante-monstruo grande, de pie y de tres cuartos (mira a la derecha), con el pecho hinchado de almirante. Quería agua
en la sabana seca y Antirex le dio una bañera con ruedas (se dibuja aparte, en el juego) y una **armadura de hojalata**
de almirante. Lleva cuatro piezas y pierde una con cada golpe, en este orden (`ARMOR`):

  1. `bicornio`: el sombrero de almirante, de hojalata pavonada (azul marino) con galón de latón, la escarapela-engranaje y
     una chimenea de latón que echa vapor como un penacho;
  2. `boquilla`: dos anillos de latón en la trompa y una boquilla de manguera con su llave de paso en la punta (por ahí
     sale el agua en la batalla);
  3. `charretera`: la hombrera de almirante, de latón con flecos, en el hombro de delante;
  4. `core`: el peto de hojalata remachado, como la tapa de una caldera, con el **engranaje-núcleo** que brilla naranja.

Debajo de todo está el elefante entero: orejaza que abanica, trompa con arrugas, colmillos cortos y uñas claras. Mientras
lleva el engranaje es gris frío (la potencia fría de Antirex); vencido, con el engranaje roto en el suelo, recupera el
gris cálido y las orejas rosadas. Tira **bolas de masa** enharinadas (la pista del panadero) en su tira de lanzar; lo que
vuela en la batalla (`projectile`) es su **chorro de agua** por la trompa.
"""
import math

from PIL import ImageDraw

import boss_kit as bk
from monster_kit import ell
from pixel import C, layer

META = {'id': 'elefante', 'animal': 'elefante', 'name': 'Splash', 'zone': 5, 'plan': 'Rápida+', 'minutes': 20,
        'cell': (112, 84), 'throws': 'bolas de masa (y chorros de agua por la trompa, desde su bañera)',
        'notes': 'elefante almirante con armadura de hojalata: bicornio pavonado con chimenea de vapor, boquilla de latón '
                 'en la trompa, charretera con flecos y peto de caldera con el engranaje-núcleo; pierde una pieza por golpe; '
                 'tira bolas de masa y echa agua por la trompa'}

ARMOR = ('bicornio', 'boquilla', 'charretera', 'core')

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

T = bk.TIN

# La piel: gris frío mientras lleva el engranaje-núcleo; gris cálido cuando se le rompe (recupera su color).
COLD = dict(coat=C('#8c95a4'), coat_mid=C('#a8b0bd'), coat_hi=C('#c2c9d4'), coat_dark=C('#646c7c'), coat_deep=C('#4c5262'),
            ear_in=C('#b49cae'), ear_in_dk=C('#8e7690'), belly=C('#9ea6b4'))
WARM = dict(coat=C('#a69c98'), coat_mid=C('#bdb3ad'), coat_hi=C('#d6ccc4'), coat_dark=C('#7c7270'), coat_deep=C('#5e5452'),
            ear_in=C('#eaa8b0'), ear_in_dk=C('#c47e8c'), belly=C('#b8aea8'))

P = dict(
    COLD,
    cream=C('#c2c9d4'), cream_shade=C('#a8b0bd'), tooth=C('#fffaf0'), tusk=C('#f6ecd6'), tusk_dk=C('#d2c2a0'),
    nail=C('#efe6d2'), pad=C('#8e7690'),
    pupil=C('#24182a'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), eye_mean=C('#fff4dc'), outline=bk.LINE,
    brow=C('#3a3442'),
    mouth=C('#4a2430'), tongue=C('#ff8f9a'),
    navy=C('#34405e'), navy_hi=C('#4e5e84'), navy_dk=C('#222a40'), cockade=C('#4ad0ff'),
    water=C('#5aaef0'), water_dk=C('#2a6ab8'), water_hi=C('#dff3ff'),
    dough=C('#f6ead2'), dough_dk=C('#d8c49c'), flour=C('#ffffff'),
    star=C('#ffd24a'), sweat=C('#9fd8ff'),
)

ARM_L = 17
RELEASE = (8, 4)

BX, BY = 46, 55        # centro del cuerpo (de pie)
HX, HY = 74, 29        # centro de la cabeza (de pie)
NEAR_SH = (38, -7)     # hombro de delante y de atrás, respecto al centro del cuerpo
FAR_SH = (66, -9)


def skin(worn_set):
    """La paleta del cuadro: fría con el engranaje puesto, cálida sin él."""
    return dict(P, **(COLD if 'core' in worn_set else WARM))


# ------------------------------------------------------------------ lo que tira


def projectile(phase=0):
    """El chorro de agua de la trompa (12×12, con contorno 14×14): una bola de agua con su cola de gotas; el brillo cambia
    de lado al temblar. Es lo que vuela en la batalla."""
    im = layer(12, 12)
    d = ImageDraw.Draw(im)
    ell(d, 7, 6, 4, 4, P['water_dk'])
    ell(d, 7, 6, 3, 3, P['water'])
    d.polygon([(4, 4), (0, 6), (4, 8)], fill=P['water'])
    d.point([(1, 6), (2, 5)], fill=P['water_hi'])
    hx = 6 if phase == 0 else 8
    d.rectangle([hx, 4, hx + 1, 4], fill=P['water_hi'])
    d.point([(9 if phase == 0 else 6, 8)], fill=P['water_hi'])
    if phase:
        d.point([(1, 9), (2, 2)], fill=P['water'])
    return bk.finish(im, P)


def dough_ball(phase=0):
    """La bola de masa enharinada que lanza con la mano (12×12 con contorno): crema, con su pliegue y la harina que suelta."""
    im = layer(11, 11)
    d = ImageDraw.Draw(im)
    ell(d, 5, 5, 5, 5, P['dough_dk'])
    ell(d, 5, 4, 4, 4, P['dough'])
    d.line([(3, 6), (5, 7), (7, 6)], fill=P['dough_dk'])
    for x, y in (((3, 2), (6, 1)) if phase == 0 else ((2, 3), (7, 2))):
        d.point([(x, y)], fill=P['flour'])
    return bk.finish(im, P)


# ------------------------------------------------------------------ las piezas de hojalata


def bicorne(d, cx, base, k=1.0, tilt=0):
    """El bicornio de almirante, puesto de lado a lado: una media luna de hojalata pavonada con las dos puntas, el galón de
    latón por el borde, la escarapela-engranaje delante y la chimenea de latón (su penacho de vapor sale aparte).
    `base` es la fila del ala, sobre la coronilla; `tilt` sube la punta de delante (pomposo)."""
    s = lambda v: round(v * k)
    rx, ry = s(19), s(13)
    x0, x1 = cx - rx, cx + rx
    # la chimenea de latón, detrás de la copa (se pinta antes)
    px, top = cx - s(6), base - ry - s(3)
    d.rectangle([px - s(2), top, px + s(2), base - ry + s(3)], fill=T['brass_dk'])
    d.rectangle([px - s(2) + 1, top + 1, px + s(2) - 1, base - ry + s(3)], fill=T['brass'])
    d.rectangle([px - s(3), top - 1, px + s(3), top + 1], fill=T['brass_dk'])
    d.line([(px - s(3) + 1, top - 1), (px + s(3) - 1, top - 1)], fill=T['brass_hi'])
    # la copa en media luna: el galón de latón (2 px) y dentro el azul pavonado, con un reflejo
    d.chord([x0, base - ry, x1, base + ry], 180, 360, fill=T['brass_dk'])
    d.chord([x0 + 1, base - ry + 1, x1 - 1, base + ry - 1], 180, 360, fill=T['brass'])
    d.chord([x0 + 3, base - ry + 3, x1 - 3, base + ry - 3], 180, 360, fill=P['navy'])
    d.arc([x0 + 5, base - ry + 5, x1 - 5, base + ry - 5], 200, 250, fill=P['navy_hi'], width=max(1, s(2)))
    d.arc([x0 + 1, base - ry + 1, x1 - 1, base + ry - 1], 195, 255, fill=T['brass_hi'])
    # las puntas: caen un poco hacia fuera a cada lado (la de delante sube con `tilt`)
    d.polygon([(x0 - s(3), base + s(3)), (x0 + s(4), base - s(3)), (x0 + s(6), base + 1)], fill=T['brass_dk'])
    d.polygon([(x0 - s(2), base + s(2)), (x0 + s(4), base - s(2)), (x0 + s(5), base)], fill=T['brass'])
    d.polygon([(x1 + s(3), base + s(3) - tilt), (x1 - s(4), base - s(3)), (x1 - s(6), base + 1)], fill=T['brass_dk'])
    d.polygon([(x1 + s(2), base + s(2) - tilt), (x1 - s(4), base - s(2)), (x1 - s(5), base)], fill=T['brass'])
    # el ala: una franja de latón con luz arriba y sombra abajo, con remaches
    d.rectangle([x0 + 1, base - 1, x1 - 1, base + 1], fill=T['brass'])
    d.line([(x0 + 2, base - 1), (x1 - s(8), base - 1)], fill=T['brass_hi'])
    d.line([(x0 + 2, base + 1), (x1 - 2, base + 1)], fill=T['brass_dk'])
    for rx_ in range(x0 + s(5), x1 - s(3), max(4, s(7))):
        d.point([(rx_, base)], fill=T['brass_dk'])
    # la escarapela: un engranaje de latón con el centro azul de vitral, delante
    gx, gy = cx + s(8), base - s(7)
    bk.gear(d, gx, gy, max(2, s(4)), teeth=8, phase=0.25, hub=P['cockade'])
    return px, top - 2


def nozzle(d, trunk, k=1.0):
    """La boquilla de la trompa: dos anillos de latón (uno en la bajada y otro en la subida de la trompa) y, en la punta que
    apunta hacia arriba, una boquilla de manguera que se abre, con su boca oscura y la
    palanca de la llave de paso. `trunk` es la lista de (x, y, r) de la trompa. Devuelve la boca (por donde sale el agua)."""
    # un anillo en la bajada y otro en la subida (ahí la trompa va casi vertical y salen nítidos)
    for (x0, y0, r0), (x1, y1, r1), t in ((trunk[2], trunk[3], 0.0), (trunk[-3], trunk[-2], 0.3)):
        x, y, r = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t
        xa, xb = round(x - r - 1), round(x + r + 1)
        yy = round(y)
        d.line([(xa, yy), (xb, yy)], fill=T['brass'])
        d.line([(xa, yy + 1), (xb, yy + 1)], fill=T['brass_dk'])
        d.line([(xa + 1, yy), (xa + 2, yy)], fill=T['brass_hi'])
    tx, ty, tr = trunk[-1]
    tx, ty = round(tx), round(ty)
    hw = max(2, round(tr + 0.5))
    L = max(3, round(5 * k))
    top = ty - L
    d.polygon([(tx - hw, ty + 1), (tx + hw, ty + 1), (tx + hw + 1, top), (tx - hw - 1, top)], fill=T['brass_dk'])
    d.polygon([(tx - hw + 1, ty), (tx + hw - 1, ty), (tx + hw, top + 1), (tx - hw, top + 1)], fill=T['brass'])
    d.line([(tx - hw + 1, ty - 1), (tx - hw, top + 2)], fill=T['brass_hi'])
    d.rectangle([tx - hw - 1, top - 1, tx + hw + 1, top], fill=T['brass_dk'])
    d.line([(tx - hw, top - 1), (tx + hw, top - 1)], fill=T['brass'])
    d.line([(tx - hw + 1, top), (tx + hw - 1, top)], fill=T['tin_deep'])
    # la palanca de la llave de paso, por fuera de la boquilla
    d.line([(tx + hw + 1, ty - 1), (tx + hw + 2, ty - 3)], fill=T['brass_dk'])
    d.point([(tx + hw + 2, ty - 4)], fill=T['brass_hi'])
    return tx, top - 1


def epaulette(d, x, y, k=1.0):
    """La charretera de almirante sobre el hombro (x, y): una almohadilla de latón abombada con el botón de hojalata y una
    cortina de flecos gruesos de latón que cuelga (lo que la hace «de almirante»)."""
    s = lambda v: round(v * k)
    rx, ry = s(9), s(4)
    # los flecos: cordones de 2 px, más largos en el centro (debajo de la almohadilla)
    for i, fx in enumerate(range(x - rx + 1, x + rx - 1, 3)):
        long = s(9) - round(abs(fx + 1 - x) * 0.35)
        d.rectangle([fx, y, fx + 1, y + long], fill=T['brass_dk'])
        d.line([(fx, y), (fx, y + long - 1)], fill=T['brass'])
        d.point([(fx, y + long)], fill=T['brass_hi'])
    ell(d, x, y, rx, ry, T['brass_dk'])
    ell(d, x, y - 1, rx - 1, ry - 1, T['brass'])
    d.line([(x - rx + 2, y - ry + 1), (x + 2, y - ry)], fill=T['brass_hi'])
    ell(d, x + 1, y - 1, s(3), max(1, s(2)), T['tin_dk'])
    ell(d, x + 1, y - 1, s(2), 1, T['tin'])
    d.point([(x, y - 2)], fill=T['tin_hi'])


def breastplate(d, cx, cy, rx, ry, phase=0, glow=True):
    """El peto: una tapa de caldera de hojalata, con borde de latón, dos filas de remaches y el engranaje-núcleo en medio."""
    ell(d, cx, cy, rx + 1, ry + 1, T['brass_dk'])
    ell(d, cx, cy, rx, ry, T['brass'])
    ell(d, cx, cy, rx - 2, ry - 2, T['tin_dk'])
    ell(d, cx - 1, cy - 1, rx - 3, ry - 3, T['tin'])
    ell(d, cx + 3, cy + 3, max(2, rx - 8), max(2, ry - 7), T['tin_mid'])
    ell(d, cx - rx // 2, cy - ry // 2, max(1, rx // 4), max(1, ry // 5), T['tin_hi'])
    # la juntura de las placas (horizontal) y los remaches
    d.line([(cx - rx + 3, cy + ry // 2), (cx + rx - 3, cy + ry // 2)], fill=T['tin_dk'])
    for i in range(10):
        a = 2 * math.pi * (i + 0.5) / 10
        bk.rivet(d, round(cx + (rx - 2) * math.cos(a)) - (1 if math.cos(a) > 0 else 0), round(cy + (ry - 2) * math.sin(a)))
    r = max(3, min(6, rx // 2 - 1))
    bk.core(d, cx, cy - 1, r, phase=phase * 0.5, broken=not glow)


# ------------------------------------------------------------------ la cabeza


def trunk_path(cx, cy, k=1.0, up=0):
    """La trompa (x, y, r): baja larga desde entre los ojos, se dobla hacia delante y la punta sube como una manguera
    apuntando (más si barrita, `up`). Entre la bajada y la punta queda un hueco: se lee «trompa» y no «muñón»."""
    s = lambda v: v * k
    return [(cx + s(11), cy + s(0), s(4.6)), (cx + s(15), cy + s(9), s(4.0)), (cx + s(16), cy + s(17), s(3.4)),
            (cx + s(18), cy + s(23) - up * 0.2, s(3.0)), (cx + s(23), cy + s(25) - up * 0.5, s(2.7)),
            (cx + s(27), cy + s(21) - up, s(2.4)), (cx + s(28), cy + s(14) - up * 1.2, s(2.2)),
            (cx + s(28), cy + s(9) - up * 1.4, s(2.0))]


def ear(d, pal, cx, cy, k=1.0, flap=0):
    """La orejaza de delante: un abanico grande con el borde de abajo ondulado y el interior rosado."""
    s = lambda v: round(v * k)
    rx, ry = s(11) + flap, s(15)
    ell(d, cx, cy, rx + 1, ry + 1, pal['coat_deep'])
    ell(d, cx, cy, rx, ry, pal['coat'])
    ell(d, cx - s(4), cy + s(10), s(7) + flap // 2, s(7), pal['coat'])
    ell(d, cx + s(1), cy + s(1), rx - s(4), ry - s(5), pal['ear_in'])
    ell(d, cx + s(3), cy + s(3), max(1, rx - s(8)), max(1, ry - s(10)), pal['ear_in_dk'])
    d.arc([cx - rx, cy - ry, cx + rx, cy + ry], 200, 260, fill=pal['coat_hi'])
    # el pliegue de la oreja (la vena)
    d.line([(cx - s(5), cy - s(6)), (cx - s(3), cy + s(4)), (cx - s(6), cy + s(10))], fill=pal['coat_dark'])


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', rim=False, flap=0, trunk_up=0, worn=None, pal=None):
    """La cabeza de tres cuartos mirando a la derecha: la cúpula de la frente, la orejaza a la izquierda, los ojos de jefe, la
    trompa larga, los colmillos cortos y la boca bajo la trompa. `worn`: las piezas puestas (`bicornio`, `boquilla`).
    Devuelve dónde sale el vapor de la chimenea (o `None`)."""
    worn = set(ARMOR) if worn is None else worn
    pal = pal or skin(worn)
    s = lambda v: round(v * k)
    trunk = trunk_path(cx, cy, k, trunk_up)
    if rim:
        ell(d, cx, cy, s(15) + 1, s(14) + 1, pal['outline'])
        ell(d, cx + s(6), cy + s(5), s(10) + 1, s(9) + 1, pal['outline'])
        bk.tube(d, trunk, pal['outline'], pal['outline'], rim=1)
    # la oreja de atrás asoma por la derecha, arriba
    ell(d, cx + s(11), cy - s(8), s(5) + 1, s(6) + 1, pal['coat_deep'])
    ell(d, cx + s(11), cy - s(8), s(5), s(6), pal['coat_dark'])
    # cúpula y cara
    ell(d, cx, cy, s(15), s(14), pal['coat'])
    ell(d, cx + s(6), cy + s(5), s(10), s(9), pal['coat'])
    ell(d, cx + s(2), cy - s(8), s(8), s(3), pal['coat_mid'])
    ell(d, cx + s(1), cy - s(10), s(4), s(1), pal['coat_hi'])
    d.arc([cx - s(15), cy - s(14), cx + s(15), cy + s(14)], 20, 110, fill=pal['coat_dark'])
    # colmillo de delante: corto y romo, sale bajo la mejilla y se mete detrás de la trompa
    bk.tube(d, [(cx + s(8), cy + s(10), max(1, s(1.6))), (cx + s(11), cy + s(15), max(1, s(1.4))), (cx + s(15), cy + s(17), max(1, s(1.1)))],
            pal['tusk_dk'], pal['tusk'])
    # la trompa (con arrugas)
    bk.tube(d, trunk, pal['coat_dark'], pal['coat'], pal['coat_mid'], light=(-0.45, -0.3))
    path = bk.chain(trunk)
    for i in range(4, len(path) - 3, 3):
        x, y, r = path[i]
        x2, y2, _ = path[i + 1]
        ang = math.atan2(y2 - y, x2 - x) + math.pi / 2
        dx, dy = math.cos(ang) * r * 0.7, math.sin(ang) * r * 0.7
        d.line([(round(x - dx), round(y - dy)), (round(x + dx * 0.3), round(y + dy * 0.3))], fill=pal['coat_dark'])
    # la boca, a la izquierda de la trompa
    mx, my = cx + s(5), cy + s(11)
    if mouth in ('open', 'hurt'):
        ell(d, mx, my + 1, s(3), s(3) if mouth == 'open' else s(2), pal['mouth'])
        if mouth == 'open':
            ell(d, mx, my + s(2), s(2), 1, pal['tongue'])
    elif mouth == 'dizzy':
        d.line([(mx - s(3), my + 1), (mx - 1, my - 1), (mx + 1, my + 1), (mx + s(2), my)], fill=pal['mouth'])
    elif mouth == 'grin':
        d.chord([mx - s(4), my - s(2), mx + s(2), my + s(3)], 0, 180, fill=pal['mouth'])
        d.line([(mx - s(3), my + 1), (mx + 1, my + 1)], fill=pal['tooth'])
    else:
        d.line([(mx - s(4), my - 1), (mx - s(2), my + 1), (mx + 1, my + 1)], fill=pal['mouth'])
    # la orejaza, a la izquierda (deja 4–5 px de gris hasta el ojo)
    ear(d, pal, cx - s(15), cy + s(4), k, flap)
    # los ojos
    bk.eye_pair(d, pal, (cx + s(1), cy - s(5), s(6), s(8)), (cx + s(9), cy - s(6), s(6), s(9)), eyes)
    steam = None
    if 'boquilla' in worn:
        nozzle(d, trunk, k)
    if 'bicornio' in worn:
        steam = bicorne(d, cx + s(1), cy - s(10), k, tilt=s(1))
    return steam


# ------------------------------------------------------------------ cuerpo, brazos y patas


def arm(d, pal, shoulder, fist, far=False):
    """Brazo de elefante: un tubo gris grueso y la mano redonda con tres uñas claras."""
    dark, base, hi = (pal['coat_deep'], pal['coat_dark'], None) if far else (pal['coat_dark'], pal['coat'], pal['coat_mid'])
    bk.tube(d, [(shoulder[0], shoulder[1], 5), (fist[0], fist[1], 4)], dark, base, hi)
    fx, fy = fist
    ell(d, fx, fy, 6, 5, dark)
    ell(d, fx, fy, 5, 4, base)
    if not far:
        ell(d, fx - 1, fy - 2, 2, 1, pal['coat_mid'])
    for nx in (fx - 3, fx, fx + 3):
        d.rectangle([nx - 1, fy + 2, nx, fy + 3], fill=pal['nail'] if not far else pal['tusk_dk'])


def foot(d, pal, x, far=False, ground=GROUND):
    """Pata de elefante: una columna con tres uñas claras."""
    c, rim = (pal['coat_dark'], pal['coat_deep']) if far else (pal['coat'], pal['coat_dark'])
    d.rounded_rectangle([x - 8, ground - 11, x + 8, ground], radius=3, fill=rim)
    d.rounded_rectangle([x - 7, ground - 11, x + 7, ground - 1], radius=3, fill=c)
    if not far:
        d.line([(x - 6, ground - 9), (x - 6, ground - 4)], fill=pal['coat_mid'])
    for nx in (x - 5, x, x + 5):
        d.rectangle([nx - 1, ground - 2, nx + 1, ground - 1], fill=pal['nail'])


def tail(d, pal, x, y):
    """La colita con su borla."""
    d.line([(x, y), (x - 5, y + 6), (x - 6, y + 10)], fill=pal['coat_dark'], width=3)
    ell(d, x - 7, y + 12, 2, 3, pal['coat_deep'])


def body(d, pal, bx, by, squash=0):
    """El cuerpo: un barril grande y redondo, con la barriga más clara y una luz arriba."""
    ry = 22 - squash
    ell(d, bx, by, 27, ry + 1, pal['coat_dark'])
    ell(d, bx, by - 1, 26, ry, pal['coat'])
    ell(d, bx - 8, by - ry + 6, 12, 4, pal['coat_mid'])
    ell(d, bx - 12, by - ry + 4, 5, 1, pal['coat_hi'])
    ell(d, bx + 8, by + 8, 16, max(6, 11 - squash), pal['belly'])
    d.arc([bx - 26, by - ry, bx + 26, by + ry], 100, 170, fill=pal['coat_dark'])


def _head_at(dy=0, phase=0, sit=False, mouth='smile', eyes='open', **_pose):
    """Dónde y cómo va la cabeza en un cuadro con esa pose."""
    dy += 6 if sit else 0
    up = 3 if mouth in ('open', 'grin') else 0
    return (HX, HY + dy + (1 if phase else 0)), dict(eyes=eyes, mouth=mouth, flap=2 if phase else 0, trunk_up=up)


def head_box(armor=bk.ARMOR_PIECES, **pose):
    (hx, hy), kw = _head_at(**pose)
    return bk.head_box(head, (W, H), hx, hy, worn=bk.worn(ARMOR, armor), **kw)


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False, phase=0,
          armor=bk.ARMOR_PIECES):
    worn = bk.worn(ARMOR, armor)
    pal = skin(worn)
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    (hx, hy), hkw = _head_at(dy, phase, sit, mouth, eyes)
    if sit:
        dy += 6
    bx, by = BX, BY + dy
    near_sh = (NEAR_SH[0], by + NEAR_SH[1])
    far_sh = (FAR_SH[0], by + FAR_SH[1])
    near_f = bk.fist(near_sh, bk.NEAR, near, ARM_L)
    far_f = bk.fist(far_sh, bk.FAR, far, ARM_L)
    tail(d, pal, bx - 24, by + 2)
    arm(d, pal, far_sh, far_f, far=True)
    if not sit:
        foot(d, pal, bx - 12, far=True)
    body(d, pal, bx, by, squash)
    if 'core' in worn:
        breastplate(d, bx + 10, by + 2, 15, 15 - squash, phase)
    steam = head(d, hx, hy, worn=worn, pal=pal, **hkw)
    if sit:
        # sentado: las plantas de las patas por delante, con sus uñas
        for sx, sy in ((bx - 4, GROUND - 6), (bx + 16, GROUND - 5)):
            ell(d, sx, sy, 7, 6, pal['coat_dark'])
            ell(d, sx, sy, 6, 5, pal['coat_mid'])
            ell(d, sx, sy + 1, 4, 3, pal['ear_in'])
            for nx in (sx - 4, sx, sx + 4):
                ell(d, nx, sy - 5, 1, 1, pal['nail'])
        # el engranaje-núcleo, roto en el suelo
        bk.core(d, 98, GROUND - 5, 5, phase=0.3, broken=True)
        d.point([(91, GROUND - 1), (104, GROUND - 2)], fill=T['brass_dk'])
    else:
        foot(d, pal, bx + 10)
    arm(d, pal, near_sh, near_f)
    if 'charretera' in worn:
        epaulette(d, near_sh[0], near_sh[1] - 2)
    if hold:
        bk.paste_proj(im, dough_ball(0), near_f[0], near_f[1] - 9)
    fly = near_sh[1] - 2
    if proj == 1:
        bk.paste_proj(im, dough_ball(1), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, dough_ball(0), W - 7, fly)
    d = ImageDraw.Draw(im)
    if stars in (1, 2):
        bk.stars(d, pal, stars, (hx, 12 + dy), spread=26, top=3)
    elif stars == 3:
        bk.stars(d, pal, 3, (hx, 12 + dy), phase=phase * 3, spread=17)
    if eyes == 'x':
        bk.sweat(d, pal, hx - 30, hy - 10)
    out = bk.finish(im, pal)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 14, P['dough'])
    # el penacho de vapor de la chimenea (encima, sin contorno: es aire)
    if steam is not None:
        sx, sy = steam
        d = ImageDraw.Draw(out)
        sx, sy = sx + 1, sy + 1                     # el lienzo contorneado va 1 px corrido
        if phase or eyes == 'x':
            bk.puff(d, sx - 3, sy, 2)
            bk.puff(d, sx - 8, sy - 1, 2)
        else:
            bk.puff(d, sx - 2, sy, 2)
    return out


def animations():
    return bk.animations(frame)


def armored_animations():
    return bk.armored_animations(frame)


def armor_piece(name):
    """Cada pieza suelta (la que sale volando al perderla), contorneada, para la celda `bk.PIECE_CELL`."""
    if name == 'bicornio':
        im = layer(26, 20)
        d = ImageDraw.Draw(im)
        bicorne(d, 13, 15, k=0.62)
        return bk.finish(im, P)
    if name == 'boquilla':
        im = layer(18, 26)
        d = ImageDraw.Draw(im)
        trunk = [(9, 25, 3.6), (9, 21, 3.4), (9, 12, 3.0), (9, 9, 2.6)]
        nozzle(d, trunk, 1.0)                                    # los anillos y la boquilla, sueltos (sin trompa)
        return bk.finish(im, P)
    if name == 'charretera':
        im = layer(22, 16)
        d = ImageDraw.Draw(im)
        epaulette(d, 11, 5, 1.0)
        return bk.finish(im, P)
    if name == 'core':
        im = layer(26, 26)
        d = ImageDraw.Draw(im)
        breastplate(d, 13, 13, 11, 11)
        return bk.finish(im, P)
    raise ValueError(name)


# ------------------------------------------------------------------ retrato, escudo y mapa


def portrait():
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    ell(d, 20, 47, 18, 9, P['coat'])
    breastplate(d, 22, 46, 10, 7)
    head(d, 21, 25, k=0.78, rim=True)
    return bk.finish(im, P)


def emblem_large():
    im = layer(46, 40)
    d = ImageDraw.Draw(im)
    head(d, 20, 22, k=0.7, rim=True)
    return bk.finish(im, P)


def emblem_small():
    return paper_face()


FACE20 = ['........bhb.........',
          '.....BBBBhBBBBB.....',
          '...BBNNNNNNNNNNBB...',
          '..BNNnnNNNgggNNNNB..',
          '.BNNnNNNNNgcgNNNNNB.',
          'bBBBBBBBBBgggBBBBBBb',
          '.eeeeGGGGGGGGGGeeee.',
          'eEPPeGlllGGlllGePPEe',
          'eEPPeGwkkGGwkkGePPEe',
          'eEPPeGwkkGGwkkGePPEe',
          'eEPPeGGGGGGGGGGePPEe',
          '.eEPeGGGGGGGGGGePEe.',
          '..eeeGtGGGGGGtGeee..',
          '.....GtGGGGGGtG.BBB.',
          '......ttGGGGtt..BhB.',
          '........BBBB....GG..',
          '........GGGG....GG..',
          '........GGGGGGGGGd..',
          '.........dGGGGGGd...',
          '....................']


def paper_face():
    """La cara del mapa de papel (20×20): el bicornio azul marino con galón de latón y escarapela-engranaje, la cabeza gris
    con las orejazas rosadas a los lados, ojos ceñudos, colmillos y la trompa con su anillo y su boquilla de latón.
    Se lee «elefante con sombrero de almirante» a 20 px (también en silueta)."""
    import map_paper
    from map_nodes import edge, put
    img = layer(map_paper.STOP, map_paper.STOP)
    pal = {'N': P['navy'], 'n': P['navy_hi'], 'B': T['brass'], 'b': T['brass_dk'], 'h': T['brass_hi'],
           'g': T['brass_hi'], 'G': COLD['coat'], 'c': P['cockade'], 'e': COLD['coat_dark'], 'E': COLD['coat'],
           'P': COLD['ear_in'], 'l': P['brow'], 'w': P['eye_white'], 'k': P['pupil'], 'd': COLD['coat_dark'],
           't': P['tusk']}
    for y, row in enumerate(FACE20):
        for x, ch in enumerate(row):
            if ch in pal:
                put(img, x, y, pal[ch])
    return edge(img, map_paper.LINE)
