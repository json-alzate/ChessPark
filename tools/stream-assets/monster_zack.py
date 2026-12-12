"""
Zack como monstruo (PROTOTIPO, solo en el Laboratorio de la manada; el juego no lo usa). Ficha: `docs/personajes/zack-monstruo.md`.

«El señor de la manada»: un **yeti de las nieves alto y vertical**, un huevo esponjoso y erguido que anda sobre dos pies
pequeños, sereno y elegante. Nada de terrorífico: formas redondas, cuernos largos y romos, una sonrisa tranquila.

- **Su única exageración: el ojo azul**, más grande, con el aro delineado y brillo; el otro, castaño y medio cerrado (sereno).
- Pelaje del husky: gorro gris plomo que baja en pico hasta el entrecejo, con las «cejas» blancas; cara, pecho y pies blancos;
  lomo y nuca gris oscuro. **Cuernos largos, suaves y curvados hacia atrás** (los de un sabio), sin cola: un huevo limpio y erguido.
- **Collar amarillo al cuello** (solo el color), con una chapita de hielo; visible en todas las poses.
- **Ligero y elegante:** zancada larga de puntillas en la carrera; en el salto sube alto, encoge los pies y cae despacio
  (los brazos abiertos, flotando). Aúlla con calma, la cabeza en alto (`howl`), y su pose de poder es `freeze`: exhala vaho helado
  (la «escarcha serena» de `PODERES.md`; la escarcha del nivel va por código).
- Talla L, la celda del Zack perro (58×47 en el pack): lienzo de 54×44 sin contorno.

    ./.venv/bin/python preview_monster_zack.py     # hoja de poses, tallas y silueta en docs/local/

Piezas comunes en `monster_kit.py` (ojos de choque, galleta, estrellas, ondas). Determinista, como el resto de assets.
"""
import math

from PIL import ImageDraw

import monster_kit as kit
from monster_kit import ell as _ell, fluff as _fluff
from pixel import C, layer, outlined

# Amarillo estándar del collar de Zack (tabla de collares: `#ffd23f`). Va un pelo más claro porque el sprite del perro de Tormenta
# aún lleva `#ffd23f` (su collar nuevo es negro): cuando se actualice Tormenta, se puede volver al tono exacto.
COLLAR = '#ffd447'

META = {'id': 'zack-monstruo', 'name': 'Zack', 'size': 'L', 'cell': (56, 46), 'collar': COLLAR,
        'notes': 'yeti alto y vertical: gorro gris en pico, un ojo azul grande, cuernos largos hacia atrás; collar amarillo al cuello'}

W, H = 54, 44
GROUND = H - 1

P = dict(
    coat=C('#62616f'), coat_mid=C('#7c7b89'), coat_dark=C('#464553'), cap=C('#302f3b'),
    white=C('#f5f4f1'), white_shade=C('#d2d1da'),
    cream=C('#eee6d6'), cream_shade=C('#c9bea8'), horn_far=C('#a99d87'), tooth=C('#fffdf6'),
    iris=C('#7cc8ff'), iris_dark=C('#3a7fc4'), brown=C('#8a5530'),
    pupil=C('#1d1b24'), shine=C('#fffdf6'), mouth=C('#5a1f2b'), blush=C('#f2b8c2'),
    crumb=C('#8a5a2b'), crumb_light=C('#b9803f'),
    collar=C(COLLAR), collar_edge=C('#c2901a'), tag=C('#d9efff'), tag_edge=C('#6f95b8'),
    frost=C('#cfe9fb'), frost_light=C('#f2fbff'), wave=C('#8fb0d6'),
    dust=C('#e4e6ee'), debris=C('#8d8f98'),
    outline=C('#1c1b23'), star=C('#ffeb99'),
)


def _horn(d, bx, by, sweep, far):
    """Cuerno largo y suave, curvado hacia atrás (a la izquierda) como el de un sabio: sube desde la base (bx, by), se va
    hacia la nuca y la punta roma se enrosca un poco hacia abajo. `sweep` lo echa más atrás (aullido, salto). Lleva su
    propio borde oscuro para que se lea separado de la cabeza y del otro cuerno; nada afilado."""
    body = P['horn_far'] if far else P['cream']
    # media luna: sube desde la frente casi en vertical (la punta asoma por encima de la cabeza), pasa por encima y baja por
    # detrás hacia la nuca
    rx, ry = 8 + sweep, 7
    pts = []
    for i in range(16):
        a = math.radians(35 + 165 * i / 15)
        x = bx - rx * math.cos(math.radians(35)) + rx * math.cos(a)
        y = by + ry * math.sin(math.radians(35)) - ry * math.sin(a)
        pts.append((round(x), round(y), 2 if i < 5 else 1))
    for x, y, r in pts:
        _ell(d, x, y, r + 1, r + 1, P['outline'])
    for x, y, r in pts:
        _ell(d, x, y, r, r, body)
    if not far:
        for i in (6, 10):                                   # dos anillos de cuerno de sabio
            x, y, _r = pts[i]
            d.point([(x, y + 1)], fill=P['cream_shade'])
        x, y, _r = pts[1]
        d.point([(x, y - 1), (x + 1, y - 1)], fill=P['tooth'])


def _foot(d, x, bottom, far):
    """Pie pequeño y blanco (de puntillas: elegante), con borde propio para que se lea sobre la barriga blanca."""
    c = P['white_shade'] if far else P['white']
    d.rounded_rectangle([x - 5, bottom - 4, x + 4, bottom], radius=2, fill=P['outline'])
    d.rounded_rectangle([x - 4, bottom - 3, x + 3, bottom], radius=1, fill=c)
    d.point([(x - 1, bottom - 2), (x + 1, bottom - 2)], fill=P['white_shade'] if not far else P['coat_mid'])


def _leg(d, hip, x, top, bottom, far):
    """Pierna fina del cuerpo al pie: blanca (gris claro la de atrás)."""
    c = P['white_shade'] if far else P['white']
    d.line([(hip, top), (x, bottom - 3)], fill=P['outline'], width=5)
    d.line([(hip, top), (x, bottom - 3)], fill=c, width=3)


def _arm(d, shoulder, hand, far):
    """Brazo fino y relajado con una manopla redonda (no un puño: Zack es sereno)."""
    sleeve = P['coat_mid']                                  # gris también el de delante: sobre la barriga blanca se lee
    mitt = P['white_shade'] if far else P['white']
    d.line([shoulder, hand], fill=P['outline'], width=6)
    d.line([shoulder, hand], fill=sleeve, width=4)
    hx, hy = hand
    _ell(d, hx, hy, 3, 3, P['outline'])
    _ell(d, hx, hy, 2, 2, mitt)
    if not far:
        d.point([(hx - 1, hy - 1)], fill=P['tooth'])


def _blue_eye(d, x, y, state):
    """El ojo azul, su exageración: 8×9 con el aro delineado en oscuro, el iris hielo con su sombra, la pupila y dos brillos."""
    if state == 'open':
        _ell(d, x + 4, y + 4, 4, 5, P['pupil'])
        _ell(d, x + 4, y + 4, 3, 4, P['iris'])
        d.rectangle([x + 2, y + 6, x + 6, y + 7], fill=P['iris_dark'])
        d.rectangle([x + 4, y + 4, x + 5, y + 5], fill=P['pupil'])
        d.rectangle([x + 2, y + 2, x + 3, y + 3], fill=P['shine'])
        d.point([(x + 6, y + 7)], fill=P['shine'])
    elif state == 'closed':
        d.line([(x, y + 6), (x + 4, y + 3), (x + 8, y + 6)], fill=P['outline'], width=2)
    else:
        kit.eye(d, P, x + 1, y + 2, 7, 5, state)


def _brown_eye(d, x, y, state):
    """El ojo castaño, pequeño y medio cerrado (sereno): un párpado curvo encima, media luna castaña y un brillo."""
    if state == 'open':
        _ell(d, x + 2, y + 2, 2, 2, P['brown'])
        d.point([(x + 2, y + 2)], fill=P['pupil'])
        d.line([(x - 1, y + 1), (x + 1, y), (x + 3, y), (x + 5, y + 1)], fill=P['outline'], width=2)   # párpado curvo: sereno, contento
        d.point([(x + 1, y + 2)], fill=P['shine'])
    elif state == 'closed':
        d.line([(x - 1, y + 3), (x + 2, y + 1), (x + 5, y + 3)], fill=P['outline'], width=2)
    else:
        kit.eye(d, P, x, y, 5, 4, state)


def _mouth(d, x, y, kind):
    """Boca pequeña bajo los ojos: `calm` (sonrisa tranquila), `smile` (abierta, feliz), `hurt` (ay), `blow` (la «o» que sopla)."""
    # (la boca va un poco a la izquierda: no toca el aro del ojo azul, que queda justo encima a la derecha)
    if kind == 'smile':
        d.rectangle([x - 4, y, x, y + 1], fill=P['mouth'])
        d.rectangle([x - 3, y + 2, x - 1, y + 2], fill=P['blush'])
    elif kind == 'hurt':
        d.line([(x - 3, y + 1), (x - 1, y), (x + 1, y + 1), (x + 3, y)], fill=P['mouth'])
    elif kind == 'blow':
        _ell(d, x + 6, y + 1, 2, 2, P['outline'])
        d.rectangle([x + 5, y, x + 6, y + 1], fill=P['mouth'])
    elif kind == 'puff':
        d.line([(x - 3, y + 1), (x + 1, y + 1)], fill=P['mouth'])
    else:
        d.line([(x - 5, y), (x - 3, y + 1), (x - 1, y + 1), (x, y)], fill=P['mouth'])


def _face(d, fx, fy, eyes, mouth):
    """Cara blanca con el gorro gris que baja en pico hasta el entrecejo, las «cejas» blancas del husky, el ojo azul grande,
    el castaño medio cerrado, una mejilla rosada y la boca."""
    _fluff(d, fx, fy + 1, 9, 7, P['white'], r=2, n=22)
    # el gorro, con el pico hacia el entrecejo
    _ell(d, fx - 1, fy - 7, 11, 4, P['cap'])
    d.polygon([(fx - 4, fy - 5), (fx + 1, fy - 5), (fx - 2, fy + 1)], fill=P['cap'])     # la punta, entre los dos ojos
    # las cejas blancas, sobre el gorro
    d.rectangle([fx + 3, fy - 7, fx + 5, fy - 6], fill=P['white'])
    d.rectangle([fx - 7, fy - 6, fx - 6, fy - 5], fill=P['white'])
    blue = {'x': 'lt'}.get(eyes, eyes)
    brown = {'x': 'gt', 'wink': 'closed'}.get(eyes, eyes)
    if blue == 'wink':
        blue = 'open'
    _blue_eye(d, fx + 1, fy - 4, blue)
    _brown_eye(d, fx - 8, fy - 2, brown)
    d.rectangle([fx + 6, fy + 4, fx + 7, fy + 4], fill=P['blush'])
    _mouth(d, fx + 1, fy + 5, mouth)


def _howl_face(d, fx, fy):
    """Cara del aullido con la cabeza echada atrás, con la receta de Nannukk. La cabeza es gris (coronilla y nuca de husky,
    no un fantasma) con el gorro oscuro atrás arriba; la cara y la garganta blancas miran al cielo y la boca sube en un
    lóbulo blanco (la «O» en vertical, con la lengüita). Los ojos cerrados quedan en diagonal, en el borde del gorro."""
    _fluff(d, fx - 1, fy - 1, 9, 8, P['coat'], r=2, n=22)
    _ell(d, fx - 4, fy - 5, 6, 4, P['cap'])
    _fluff(d, fx + 3, fy + 1, 7, 6, P['white'], r=2, n=20)
    _fluff(d, fx + 6, fy - 7, 4, 4, P['white'], r=2, n=16)
    # los ojos cerrados (arcos contentos), en diagonal: el azul arriba, el castaño abajo
    d.line([(fx + 1, fy - 2), (fx + 3, fy - 4), (fx + 5, fy - 4)], fill=P['outline'], width=2)
    d.line([(fx - 5, fy + 2), (fx - 3, fy), (fx - 1, fy)], fill=P['outline'], width=2)
    d.rounded_rectangle([fx + 5, fy - 11, fx + 8, fy - 5], radius=1, fill=P['mouth'])     # la «O» en vertical, al cielo
    d.rectangle([fx + 6, fy - 7, fx + 7, fy - 6], fill=P['blush'])                       # la lengüita en el labio de abajo
    d.rectangle([fx + 3, fy + 2, fx + 4, fy + 2], fill=P['blush'])


def zack(dy=0, stretch=0, wide=0, feet=((21, 0, 0), (30, 0, 0)), arms=((37, 33), (25, 34)), eyes='open', mouth='calm',
         horn=0, cookie=False, stars=False, waves=0, breath=0, face=(0, 0), tuck=0):
    """Un cuadro. `feet` = (cadera, cuánto se adelanta, cuánto se levanta) del pie de atrás y del de adelante.
    `arms` = (mano lejana, mano cercana) en coordenadas del lienzo (se suman a `dy`). `stretch` estira el huevo hacia arriba,
    `horn` echa los cuernos atrás, `tuck` recoge la barriga (en el aire), `breath` 1–2 dibuja el vaho helado (pose de poder), `waves` las ondas del aullido."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    cx = 26
    low_y = 31 + dy
    up_y = 20 + dy - stretch
    neck_y = up_y + 10                                  # el cuello no se mueve aunque la cabeza se eche atrás
    fx, fy = cx + 3 + face[0], up_y + 3 + face[1]
    howl = mouth == 'howl'

    # pierna y pie de atrás
    hip, dx, lift = feet[0]
    _leg(d, hip, hip + dx, low_y + 6 - 2 * tuck, GROUND - lift, True)
    _foot(d, hip + dx, GROUND - lift, True)

    # cuerno lejano, detrás de la cabeza
    if howl:                                            # con la cabeza atrás, los cuernos nacen de la coronilla, atrás arriba
        _horn(d, fx, fy - 7, horn + 3, True)
    else:
        _horn(d, fx + 6, up_y - 9, horn, True)
    # brazo lejano, asomando por delante a la derecha
    _arm(d, (cx + 8, low_y - 4), (arms[0][0], arms[0][1] + dy), True)

    # el cuerpo: un huevo alto y esponjoso, gris plomo con el lomo oscuro
    _fluff(d, cx, low_y + 1 - tuck, 11 + wide, 9 - tuck, P['coat_dark'], r=2, n=28)
    _fluff(d, cx + 1, up_y, 10 + wide, 10 + stretch // 2, P['coat_dark'], r=2, n=28)
    d.rectangle([cx - 10 - wide, up_y, cx + 11 + wide, low_y], fill=P['coat_dark'])
    _fluff(d, cx + 1, low_y - 1 - tuck, 10 + wide, 8 - tuck, P['coat'], r=2, n=28)
    _fluff(d, cx + 2, up_y, 9 + wide, 9 + stretch // 2, P['coat'], r=2, n=28)
    d.rectangle([cx - 8 - wide, up_y, cx + 11 + wide, low_y - 1], fill=P['coat'])
    _ell(d, cx - 4, up_y - 4, 3, 5, P['coat_mid'])                       # el brillo del lomo
    # barriga gris claro y encima el babero blanco del husky, que acaba en tres picos de pelo: no la barriga lisa de un pingüino
    _fluff(d, cx + 4, low_y - tuck, 7 + wide, 8 - tuck, P['white_shade'], r=2, n=22)
    _fluff(d, cx + 4, low_y - 1 - tuck, 7 + wide, 6 - tuck, P['white'], r=2, n=22)
    by = low_y + 5 - 2 * tuck
    for bx in (cx, cx + 4, cx + 8):
        d.polygon([(bx - 2, by - 1), (bx + 2, by - 1), (bx, by + 2)], fill=P['white'])
    _ell(d, cx + 4, low_y + 6 - 2 * tuck, 5, 2, P['white_shade'])

    # cuerno cercano y la cara
    if howl:
        _horn(d, fx - 6, fy - 4, horn + 3, False)
    else:
        _horn(d, fx - 3, up_y - 8, horn, False)
    if howl:
        _howl_face(d, fx, fy)
    else:
        _face(d, fx, fy, eyes, mouth)

    # pierna, brazo y pie de delante
    hip, dx, lift = feet[1]
    _leg(d, hip, hip + dx, low_y + 6 - 2 * tuck, GROUND - lift, False)
    _arm(d, (cx - 5, low_y - 1), (arms[1][0], arms[1][1] + dy), False)      # el hombro bajo el collar, no en la cara
    # el collar amarillo al cuello, con la chapita de hielo: después del brazo de delante, para que siempre se vea
    ccy = neck_y
    d.arc([cx - 9, ccy - 6, cx + 13, ccy + 3], 15, 165, fill=P['collar_edge'], width=3)
    d.arc([cx - 9, ccy - 7, cx + 13, ccy + 2], 15, 165, fill=P['collar'], width=2)
    _ell(d, cx + 2, ccy + 3, 2, 2, P['tag_edge'])
    _ell(d, cx + 2, ccy + 3, 1, 1, P['tag'])

    if cookie:
        kit.cookie(im, P, arms[1][0] - 2, arms[1][1] + dy - 5)
        d = ImageDraw.Draw(im)
    _foot(d, hip + dx, GROUND - lift, False)

    if stars:
        kit.stars(d, P, ((12, 3), (44, 5)))
    out = _seal(outlined(im, P['outline']))
    if breath:
        _breath(out, fx + 1 + 7, fy + 1 + 6, breath)
    if waves:
        kit.howl_waves(out, (1 + fx + 8, 1 + fy - 8), waves, P['wave'], r0=4, step=2, start=-50, end=10)
    return out


def _seal(out):
    """Rellena con el contorno los huequitos transparentes encerrados (entre la curva del cuerno y la cabeza, en algún cuadro):
    a 1× se leerían como un agujero en el cuerpo."""
    w, h = out.size
    px = out.load()
    seen, todo = set(), [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]
    while todo:
        x, y = todo.pop()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h) or px[x, y][3]:
            continue
        seen.add((x, y))
        todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    for y in range(h):
        for x in range(w):
            if not px[x, y][3] and (x, y) not in seen:
                px[x, y] = P['outline']
    return out


def _breath(out, mx, my, n):
    """El vaho helado que exhala (sin contorno, sobre la imagen ya contorneada): una nube que se abre hacia delante y copitos."""
    dw = ImageDraw.Draw(out)
    puffs = [(mx + 3, my, 2), (mx + 7, my - 1, 3)] + ([(mx + 12, my - 2, 4), (mx + 12, my + 3, 2)] if n > 1 else [])
    for x, y, r in puffs:                   # un aro azul debajo: sobre el cielo claro o la nieve (su zona) el vaho no se pierde
        _ell(dw, x, y, r + 1, r + 1, P['wave'])
    for x, y, r in puffs:
        _ell(dw, x, y, r, r, P['frost'])
    for x, y, r in puffs:
        _ell(dw, x - 1, y - 1, max(r - 2, 0), max(r - 2, 0), P['frost_light'])
    if n > 1:
        for sx, sy in ((mx + 15, my - 7), (mx + 14, my + 7), (mx + 8, my - 7)):
            dw.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['iris'])
            dw.point([(sx, sy)], fill=P['frost_light'])


def animations():
    """nombre -> (cuadros RGBA, fps): las cinco del contrato, `howl` y su pose de poder `freeze`."""
    # Zancada larga y ligera, de puntillas: sube entre apoyos (sin aplastarse) y los cuernos se echan atrás
    run = [
        zack(dy=1, feet=((21, -6, 0), (30, 7, 0)), arms=((44, 29), (17, 31)), face=(1, 0), horn=2),
        zack(dy=-3, stretch=1, feet=((21, -1, 0), (30, 2, 6)), arms=((38, 33), (25, 33)), horn=1),
        zack(dy=1, feet=((21, 7, 0), (30, -6, 0)), arms=((36, 35), (41, 33)), face=(1, 0), horn=2),
        zack(dy=-3, stretch=1, feet=((21, -5, 2), (30, -1, 0)), arms=((41, 31), (19, 35)), horn=1),   # el pie de atrás asoma pateando
    ]
    # Salto ligero y elegante: un leve impulso, sube alto con los pies recogidos y cae despacio con los brazos abiertos
    jump = [
        zack(dy=1, wide=1, feet=((21, 0, 0), (30, 0, 0)), arms=((38, 34), (23, 35))),
        zack(dy=-3, stretch=1, tuck=2, feet=((21, 1, 8), (30, 2, 7)), arms=((43, 22), (17, 24)), mouth='smile', horn=2),
        zack(dy=-2, tuck=1, feet=((21, -1, 6), (30, 1, 5)), arms=((44, 28), (16, 30)), horn=1),
    ]
    hurt = [
        zack(dy=1, wide=1, eyes='x', mouth='hurt', arms=((40, 30), (22, 30)), stars=True),
        zack(dy=1, eyes='x', mouth='hurt', feet=((21, -1, 0), (30, 1, 0)), arms=((39, 31), (23, 31)), stars=True),
    ]
    idle = [
        zack(cookie=True, arms=((37, 34), (21, 36))),
        zack(stretch=1, cookie=True, arms=((37, 34), (21, 35))),
    ]
    # Feliz: un guiño (el ojo azul abierto, el castaño cerrado) y un saltito con los brazos arriba
    happy = [
        zack(dy=-2, stretch=1, eyes='wink', mouth='smile', feet=((21, -1, 3), (30, 1, 3)), arms=((42, 18), (13, 21))),
        zack(eyes='wink', mouth='smile', arms=((39, 31), (22, 32))),
    ]
    # Aullido sereno: se estira, levanta la cabeza (la boca mira al cielo) y suelta las ondas con calma
    howl = [
        zack(stretch=1, eyes='closed', mouth='howl', face=(3, -4), arms=((37, 34), (24, 34))),
        zack(stretch=1, eyes='closed', mouth='howl', face=(4, -7), arms=((37, 34), (24, 34)), waves=1),
        zack(stretch=1, eyes='closed', mouth='howl', face=(4, -7), arms=((37, 34), (24, 34)), waves=3),
    ]
    # Escarcha serena (su poder): toma aire inflando el pecho y exhala el vaho helado hacia delante
    freeze = [
        zack(wide=1, stretch=1, eyes='wink', mouth='puff', arms=((38, 31), (25, 31))),
        zack(mouth='blow', arms=((41, 28), (24, 33)), breath=2),
    ]
    return {'run': (run, 10), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'freeze': (freeze, 4)}


def portrait():
    """Retrato de 32×32: la cabeza con el gorro en pico, el ojo azul grande, el castaño sereno, los cuernos hacia atrás
    (desde la frente, no en las esquinas) y el collar amarillo abajo."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    _horn(d, 21, 5, -3, True)                 # los cuernos en media luna, de la frente hacia la nuca, separados
    _fluff(d, 15, 19, 12, 10, P['coat_dark'], r=2, n=24)
    _fluff(d, 15, 18, 11, 9, P['coat'], r=2, n=24)
    _horn(d, 11, 6, -3, False)
    _fluff(d, 16, 21, 10, 6, P['white'], r=2, n=20)
    _ell(d, 15, 12, 10, 3, P['cap'])
    d.polygon([(11, 13), (16, 13), (14, 19)], fill=P['cap'])
    d.rectangle([20, 12, 22, 12], fill=P['white'])
    d.rectangle([7, 13, 8, 13], fill=P['white'])
    _blue_eye(d, 17, 13, 'open')
    _brown_eye(d, 7, 16, 'open')
    d.rectangle([23, 21, 24, 21], fill=P['blush'])
    d.line([(12, 23), (14, 24), (17, 24), (18, 23)], fill=P['mouth'])
    d.arc([4, 18, 28, 30], 30, 150, fill=P['collar_edge'], width=3)
    d.arc([4, 17, 28, 29], 30, 150, fill=P['collar'], width=2)
    _ell(d, 16, 28, 1, 1, P['tag'])
    return outlined(im, P['outline'])
