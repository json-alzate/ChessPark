"""
Nannukk como monstruo (PROTOTIPO, no está conectado al juego ni a `pack.json`). Ficha: `docs/personajes/nannukk-monstruo.md`.

La líder de la manada: un **bolón esponjoso y bonachón** que anda sobre dos pies grandes, muy fuerte pero muy tierna. Nada de
terrorífico (el público es de adultos y niños): formas redondas, cuernitos romos y una sonrisa grande.

- **Lengua siempre afuera**, en todas las poses (también con la boca cerrada, colgando de lado).
- **Collar rosa al cuello** (`#ee6f86`, el color del de su perro original; solo el color, sin marcas), visible en todas las poses.
- **Fuerte:** brazos gruesos, puños grandes y cuerpo ancho. **Tierna:** ojos grandes y brillantes, cejitas caídas y mejillas rosadas.
- **Cola en rollo de canela** (su exageración; guiño al panadero, sin explicarlo). Misma talla XL que el Nannukk perro: celda de 70×56.
- **Salto pesado:** sube poco, cae rápido y aplasta el cuerpo al aterrizar. Pisotón (`smash`) y aullido (`howl`) como poses extra.

    ./.venv/bin/python preview_monster_nannukk.py     # hoja de poses, tallas y silueta en docs/local/

Las piezas comunes a todos los monstruos (ojos, lengua, brazos, pies, cuernitos, collar, galleta y efectos) están en
`monster_kit.py`; aquí queda lo propio de Nannukk (la cola en rollo, la cara, la boca y sus poses).

Todo se dibuja por código (Pillow), determinista, como el resto de assets.
"""
import math

from PIL import ImageDraw

import monster_kit as kit
from monster_kit import ell as _ell, fluff as _fluff
from pixel import C, layer, outlined

COLLAR = '#ee6f86'  # el color del collar del perro: aquí, el del collar al cuello (el mismo que el de su versión perro)

META = {'id': 'nannukk-monstruo', 'name': 'Nannukk', 'size': 'XL', 'cell': (70, 56), 'collar': COLLAR,
        'notes': 'bolón de pelo gris y crema, cuernitos romos, lengua siempre afuera, cola en rollo de canela; collar rosa al cuello'}

# Lienzo sin contorno: `outlined` añade 1 px por lado y da la celda de 70×56 del Nannukk perro.
W, H = 68, 54
GROUND = H - 1

P = dict(
    coat=C('#5d6068'), coat_mid=C('#6e727b'), coat_dark=C('#3c3e46'),
    cream=C('#f1e9da'), cream_shade=C('#d6bf9c'), tan=C('#c9a674'), tail=C('#6f737c'),
    # la lengua, coral: que no se confunda con el collar rosa
    mouth=C('#5a1f2b'), tongue=C('#ff8f78'), tongue_dark=C('#cc5a46'), tooth=C('#fffaf0'),
    pupil=C('#2a1a14'), shine=C('#fffaf0'), blush=C('#f4a6b0'),
    crumb=C('#8a5a2b'), crumb_light=C('#b9803f'),
    collar=C(COLLAR), collar_edge=C('#a83a52'), tag=C('#ffd24a'), tag_edge=C('#c08a1a'),
    dust=C('#e4dfd2'), debris=C('#8d8f98'), wave=C('#dfe6f2'),
    outline=C('#1f191c'), star=C('#ffd24a'),
)

def _tail(d, cx, cy):
    """Cola en rollo de canela: disco gris con una espiral de glaseado crema y la punta clara en el centro."""
    _ell(d, cx, cy, 10, 10, P['coat_dark'])
    _ell(d, cx, cy, 9, 9, P['tail'])
    for i in range(0, 80):
        a = i * 0.16
        r = 8.0 - a * 0.52
        if r < 1.5:
            break
        x, y = round(cx + r * math.cos(a)), round(cy + r * math.sin(a))
        d.rectangle([x, y, x + 1, y], fill=P['cream'])
    _ell(d, cx, cy, 1, 1, P['cream'])


def _mouth(d, cx, fcy, kind, tongue):
    """Boca: `closed` (sonrisa de lado), `open` (carcajada), `happy`, `hurt` (ay) o `howl` (aullido). Siempre con la lengua afuera."""
    if kind == 'open':
        _ell(d, cx + 1, fcy + 8, 10, 5, P['mouth'])
        d.rectangle([cx - 10, fcy + 2, cx + 12, fcy + 4], fill=P['cream'])
        d.rectangle([cx - 1, fcy + 5, cx + 2, fcy + 8], fill=P['tooth'])
        kit.tongue(d, P, cx + 3, fcy + 9, tongue)
    elif kind == 'happy':
        _ell(d, cx + 1, fcy + 8, 9, 4, P['mouth'])
        d.rectangle([cx - 10, fcy + 2, cx + 12, fcy + 5], fill=P['cream'])
        d.rectangle([cx - 1, fcy + 5, cx + 2, fcy + 7], fill=P['tooth'])
        kit.tongue(d, P, cx + 3, fcy + 9, tongue)
    elif kind == 'hurt':
        d.line([(cx - 8, fcy + 8), (cx - 4, fcy + 6), (cx, fcy + 8), (cx + 4, fcy + 6), (cx + 9, fcy + 8)], fill=P['mouth'])
        kit.tongue(d, P, cx + 2, fcy + 8, tongue)
    elif kind == 'howl':
        _ell(d, cx + 8, fcy + 2, 5, 8, P['mouth'])
        d.rectangle([cx + 4, fcy - 6, cx + 12, fcy - 4], fill=P['cream'])
        kit.tongue(d, P, cx + 6, fcy + 7, tongue)
    else:
        d.line([(cx - 8, fcy + 6), (cx + 1, fcy + 9), (cx + 11, fcy + 6)], fill=P['mouth'], width=2)
        kit.tongue(d, P, cx + 3, fcy + 9, tongue)


def _howl_face(d, cx, fcy, tongue, collar_low):
    """Cara del aullido con la cabeza echada atrás: el hocico redondo sube en un lóbulo crema con la «O» alta (la boca mirando
    al cielo), el antifaz en diagonal con los ojos cerrados a lo largo, y la lengua que cuelga por la comisura."""
    _fluff(d, cx, fcy, 12, 12, P['cream'], r=2, n=24)
    _fluff(d, cx + 6, fcy - 11, 6, 6, P['cream'], r=2, n=16)
    _ell(d, cx - 8, fcy + 1, 6, 4, P['coat_dark'])
    _ell(d, cx - 2, fcy - 3, 6, 4, P['coat_dark'])
    kit.eye(d, P, cx - 5, fcy - 6, 6, 4, 'closed')
    kit.eye(d, P, cx - 11, fcy - 2, 5, 4, 'closed')
    _ell(d, cx - 7, fcy + 7, 2, 1, P['blush'])
    _ell(d, cx + 6, fcy - 11, 3, 4, P['mouth'])
    # la lengua cuelga del labio de abajo de la «O», centrada y sobre el crema (encima del antifaz se perdía)
    kit.tongue(d, P, cx + 5, fcy - 9, max(tongue - 1, 0) if tongue else 0)
    kit.collar(d, P, cx - 2, fcy + 3, collar_low - 3)


def _face(d, cx, fcy, eyes, mouth, tongue, collar_low=14):
    """Cara crema y esponjosa: antifaz oscuro, ojos grandes, cejitas caídas, mejillas rosadas y la boca con la lengua afuera."""
    if mouth == 'howl':
        _howl_face(d, cx, fcy, tongue, collar_low)
        return
    _fluff(d, cx, fcy, 13, 11, P['cream'], r=2, n=24)
    _ell(d, cx + 1, fcy - 7, 13, 6, P['coat_dark'])
    kit.eye(d, P, cx + 2, fcy - 13, 8, 8, 'lt' if eyes == 'x' else eyes)
    kit.eye(d, P, cx - 8, fcy - 11, 6, 6, 'gt' if eyes == 'x' else eyes)
    # cejitas caídas (más altas por dentro): ternura
    d.line([(cx + 2, fcy - 16), (cx + 9, fcy - 14)], fill=P['crumb_light'])
    d.line([(cx - 8, fcy - 12), (cx - 3, fcy - 14)], fill=P['crumb_light'])
    # mejillas rosadas y migas
    _ell(d, cx - 9, fcy + 3, 2, 1, P['blush'])
    _ell(d, cx + 10, fcy + 3, 2, 1, P['blush'])
    d.point([(cx - 7, fcy + 7)], fill=P['crumb'])
    _mouth(d, cx, fcy, mouth, tongue)
    kit.collar(d, P, cx, fcy, collar_low)           # después de la boca: la lengua larga no tapa la banda ni la chapita


SHOULDER = (30, 6)        # el hombro del brazo cercano (x, y respecto al centro del cuerpo)
SHORT_ARM = 10            # por debajo de esto (px del hombro al puño) el hombro redondo se leía como una rosquilla


def _sleeve(d, shoulder, fist):
    """La manga del brazo cercano sin el hombro redondo: se pinta antes de la cara, con el hombro escondido bajo la mejilla, para
    que el brazo corto salga de detrás de la cara (con el disco del hombro a la vista parecía un segundo puño o una «C»)."""
    d.line([shoulder, fist], fill=P['outline'], width=11)
    d.line([shoulder, fist], fill=P['coat_mid'], width=9)


def _mitten(d, fist):
    """El puño-manopla del brazo cercano, el mismo de `kit.arm` (pulgar arriba y adelante, la línea de los dedos y el brillo)."""
    fx, fy = fist
    # pegada a la cara crema, las esquinas del contorno van menos redondas: si no, el crema de la manopla se une con la mejilla
    d.rounded_rectangle([fx - 6, fy - 5, fx + 5, fy + 5], radius=2, fill=P['outline'])
    d.rounded_rectangle([fx - 5, fy - 4, fx + 4, fy + 4], radius=3, fill=P['cream'])
    d.rounded_rectangle([fx + 1, fy - 7, fx + 6, fy - 2], radius=1, fill=P['outline'])
    d.rectangle([fx + 2, fy - 6, fx + 5, fy - 3], fill=P['cream'])
    d.line([(fx - 4, fy + 1), (fx + 2, fy + 1)], fill=P['cream_shade'])
    d.point([(fx - 3, fy - 3), (fx - 2, fy - 3)], fill=P['tooth'])


def monster(dy=0, squash=0, wide=0, feet=((22, 0, 0), (40, 0, 0)), arms=((62, 10), (24, 15)), eyes='open', mouth='closed',
            tongue=1, tail_dy=0, cookie=False, stars=False, face=(0, 0), waves=0, dust=False, debris=False):
    """Un cuadro. `feet` = (donde cuelga, cuánto se adelanta, cuánto se levanta) del pie de atrás y del de adelante.
    `arms` = (puño lejano, puño cercano) como (x, y respecto al centro del cuerpo). `face` desplaza la cara (aullido)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    cy = 29 + dy
    ry = 19 - squash
    far_fist = (arms[0][0], cy + arms[0][1])
    near_fist = (arms[1][0], cy + arms[1][1])

    kit.foot(d, P, *feet[0], far=True, ground=GROUND)

    # cuerpo: una bola esponjosa, más oscura abajo
    _fluff(d, 33, cy + 1, 24 + wide, ry, P['coat_dark'])
    _fluff(d, 33, cy - 1, 24 + wide, ry - 2, P['coat'])
    _ell(d, 24, cy - 11 + squash // 2, 9, 2, P['coat_mid'])
    kit.foot(d, P, *feet[1], far=False, ground=GROUND, shoe=False)       # el muslo de delante, antes que la cara: no tapa el collar
    _fluff(d, 33, cy + ry - 3, 13 + wide, 2, P['cream_shade'], r=2, n=16)   # la barriga tostada (los flancos cálidos de la foto)
    # brazo lejano: por delante del lomo (la manga oscura se lee sobre el pelo) y por detrás de la cara
    kit.arm(d, P, (52, cy + 6), far_fist, True)

    # la cola, sobre el lomo: el aro oscuro la separa del manto para que se lea el rollo de canela
    _tail(d, 11, cy - 9 + tail_dy)

    # cuernitos romos
    if mouth == 'howl':                         # con la cabeza atrás, los cuernitos se van hacia la nuca
        kit.horn(d, P, 16, cy - 17 + squash, -3)
        kit.horn(d, P, 36, cy - 18 + squash, -3)
    else:
        kit.horn(d, P, 18, cy - 17 + squash, -2)
        kit.horn(d, P, 48, cy - 17 + squash, 2)

    # el collar sube si el zapato de delante llegaría a tapar la chapita (sin moverlo en las poses normales)
    fcy = cy + 2 + face[1]
    fcx = 45 + face[0]
    shoulder = (SHOULDER[0], cy + SHOULDER[1])
    short = math.dist(shoulder, near_fist) < SHORT_ARM
    if short:                                   # brazo corto: la manga sale de detrás de la mejilla, sin el hombro a la vista
        _sleeve(d, (fcx - 6, fcy + (6 if mouth == 'howl' else 4)), near_fist)
    _face(d, fcx, fcy, eyes, mouth, tongue, collar_low=min(14, GROUND - feet[1][2] - 5 - 3 - fcy))

    # brazo de delante (y la galleta, si la tiene)
    if short:
        _mitten(d, near_fist)
    else:
        kit.arm(d, P, shoulder, near_fist, False)
    if cookie:
        # la galleta mordida, en su propia capa: el mordisco no agujerea el cuerpo de detrás
        kit.cookie(im, P, near_fist[0] + 2, near_fist[1] - 8)
        d = ImageDraw.Draw(im)

    kit.foot(d, P, *feet[1], far=False, ground=GROUND, thigh=False)

    if debris:
        kit.debris(d, P, ((2, 40), (66, 38), (5, 33), (64, 30), (1, 46), (67, 45)))     # fuera del cuerpo
    if stars:
        kit.stars(d, P, ((43, 1), (59, 4)))
    out = outlined(im, P['outline'])
    if dust:
        # el polvo va detrás y sin contorno: no engorda la silueta; `dust='back'` solo deja el de atrás (en la carrera)
        puffs = ((5, 50, 3), (11, 52, 2)) if dust == 'back' else ((5, 50, 3), (11, 52, 2), (63, 50, 3), (58, 52, 2))
        out = kit.dust(out, P, puffs)
    if waves:
        # ondas del aullido que suben desde la boca (arriba y a la derecha: hacia el cielo), sin contorno
        kit.howl_waves(out, (1 + 45 + face[0] + 6, 1 + cy + 2 + face[1] - 11), waves, C('#8fa3c4'))
    return out


def animations():
    """nombre -> (cuadros RGBA, fps): las cinco del contrato de la manada y las extra de su ficha (howl, smash, land)."""
    # Galope pesado: en los apoyos el cuerpo se aplasta y ensancha (y levanta polvo); entre medias sube y se estira
    run = [
        monster(dy=2, squash=2, wide=1, feet=((22, -9, 0), (40, 9, 0)), arms=((56, 12), (34, 6)), tongue=2, dust='back'),
        monster(dy=-2, squash=-1, feet=((22, -2, 0), (40, 3, 5)), arms=((60, 6), (27, 9)), tongue=1, tail_dy=-2),
        monster(dy=2, squash=2, wide=1, feet=((22, 8, 0), (40, -8, 0)), arms=((63, 2), (19, 4)), tongue=2, dust='back'),
        monster(dy=-2, squash=-1, feet=((22, -7, 2), (40, -2, 0)), arms=((60, 6), (26, 9)), tongue=1, tail_dy=-2),
    ]
    # Salto pesado: sube poco (apenas 4 px), cae con el cuerpo estirado y aplasta al aterrizar
    jump = [
        monster(dy=1, squash=2, wide=2, arms=((62, 12), (20, 10)), tongue=1),
        monster(dy=-4, feet=((22, -2, 4), (40, 2, 4)), arms=((60, -2), (24, -6)), mouth='happy', tongue=2, tail_dy=-2),
        monster(dy=-2, squash=-1, feet=((22, 0, 2), (40, 0, 2)), arms=((62, 4), (22, 4)), tongue=2, tail_dy=-1),
    ]
    hurt = [
        monster(dy=2, squash=3, eyes='x', mouth='hurt', arms=((58, 14), (24, 4)), tongue=0, stars=True),
        monster(dy=2, squash=2, eyes='x', mouth='hurt', feet=((22, -1, 0), (40, 1, 0)), arms=((58, 14), (25, 6)), tongue=1, stars=True),
    ]
    idle = [
        monster(cookie=True, arms=((58, 14), (24, 10)), tongue=1),
        monster(dy=1, cookie=True, arms=((58, 14), (24, 9)), tongue=2, tail_dy=1),
    ]
    happy = [
        monster(dy=-3, eyes='closed', mouth='happy', feet=((22, -2, 3), (40, 2, 3)), arms=((62, -2), (22, -8)), tongue=2, tail_dy=-2),
        monster(eyes='closed', mouth='happy', arms=((62, 8), (24, 10)), tongue=1),
    ]
    # Aullido: echa la cabeza atrás (la boca mira al cielo), se estira hacia arriba y suelta las ondas
    howl = [
        monster(squash=1, eyes='closed', mouth='howl', face=(2, -7), arms=((60, 4), (26, 6)), tongue=1),
        monster(dy=-1, squash=-1, eyes='closed', mouth='howl', face=(4, -11), arms=((60, 0), (26, 2)), tongue=2, waves=1),
        monster(dy=-1, squash=-1, eyes='closed', mouth='howl', face=(4, -11), arms=((60, 0), (26, 2)), tongue=1, waves=2),
    ]
    # Pisotón: se estira con los puños arriba, cae con un puño al suelo y golpea aplastándose, con polvo y escombros
    smash = [
        monster(dy=-1, squash=-1, arms=((58, -22), (22, -20)), mouth='closed', tongue=1),
        monster(dy=-6, squash=-2, feet=((22, -1, 3), (40, 1, 3)), arms=((60, 16), (28, 18)), mouth='open', tongue=2, tail_dy=-3),
        monster(dy=3, squash=4, wide=3, arms=((63, 20), (22, 20)), mouth='hurt', tongue=1, dust=True, debris=True, stars=True),
    ]
    land = [
        monster(dy=2, squash=3, wide=2, arms=((58, 14), (22, 11)), tongue=1, dust=True),
        monster(dy=1, squash=1, wide=1, arms=((58, 14), (24, 10)), tongue=1),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 3), 'happy': (happy, 6),
            'howl': (howl, 4), 'smash': (smash, 1), 'land': (land, 6)}


def portrait():
    """Retrato de 32×32: la cabeza esponjosa con los cuernitos por encima, el antifaz y los ojos grandes, la sonrisa con la
    lengua afuera y el collar rosa con su chapita abajo; el pelo gris asoma por los lados (que se reconozca a 1×)."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    # cuernitos romos: bultos bajos y rectos (4 px de ancho, punta plana de 2 px) con un anillo tostado y la base hundida en el
    # pelo, cerca del centro de la frente; altos, en triángulo y con un píxel claro arriba se leían como orejas de gato o de husky
    for hx in (11, 19):
        d.rectangle([hx - 1, 1, hx, 1], fill=P['cream'])              # la punta: plana, 2 px (nada de pico)
        d.rectangle([hx - 2, 2, hx + 1, 4], fill=P['cream'])
        d.point([(hx - 1, 2)], fill=P['tooth'])                        # el brillo
        d.rectangle([hx - 2, 3, hx + 1, 3], fill=P['cream_shade'])    # el anillo
        d.rectangle([hx - 3, 5, hx + 2, 5], fill=P['coat_mid'])       # la base, un mechón gris: el cuernito sale del pelo (en tostado se leía como una arandela)
    _fluff(d, 15, 17, 13, 9, P['coat_dark'], r=2, n=24)
    _fluff(d, 15, 16, 13, 8, P['coat'], r=2, n=24)
    _ell(d, 15, 8, 3, 1, P['coat_mid'])
    _fluff(d, 15, 17, 11, 8, P['cream'], r=2, n=20)
    _ell(d, 15, 13, 11, 4, P['coat_dark'])
    d.point([(9, 9)], fill=P['coat_dark'])                           # una mota crema suelta bajo la ceja izquierda
    kit.eye(d, P, 16, 9, 7, 7, 'open')
    kit.eye(d, P, 7, 10, 6, 6, 'open')
    d.line([(17, 8), (22, 9)], fill=P['crumb_light'])
    d.line([(7, 9), (11, 8)], fill=P['crumb_light'])
    _ell(d, 6, 19, 2, 1, P['blush'])
    _ell(d, 24, 19, 2, 1, P['blush'])
    # sonrisa con la comisura abierta a la derecha: la lengua sale de ahí y queda rodeada de crema (no toca la boca ni el collar)
    d.line([(9, 18), (12, 20), (16, 20)], fill=P['mouth'], width=1)
    d.rectangle([16, 19, 20, 20], fill=P['mouth'])
    d.rectangle([16, 21, 20, 22], fill=P['tongue'])
    d.rectangle([17, 23, 19, 23], fill=P['tongue'])
    d.point([(18, 21), (18, 22)], fill=P['tongue_dark'])
    d.arc([3, 15, 27, 28], 30, 150, fill=P['collar_edge'], width=3)
    d.arc([3, 14, 27, 27], 30, 150, fill=P['collar'], width=2)
    _ell(d, 15, 27, 1, 1, P['tag'])
    return outlined(im, P['outline'])
