"""
Romeo como monstruo (PROTOTIPO, solo en el Laboratorio de la manada; el juego no lo usa). Ficha: `docs/personajes/romeo-monstruo.md`.

«Muy valiente para su tamaño, y adora a Nannukk»: un **monstruito-terrier** pequeño y decidido, una judía de pelo áspero canela
rojizo con el **pecho inflado** hacia delante, la cabeza redonda encima y dos piernecitas cortas. Nada de terrorífico: todo
redondo, cejas pobladas pero amables, ojos oscuros brillantes y una sonrisa de «aquí estoy yo».

- **Su única exageración: las orejitas torcidas**, grandes y cada una por su lado: la de atrás **de punta** (con la puntita doblada)
  y la de delante **caída** hacia fuera. Así se lee distinto del bolón de Nannukk, del huevo de Zack, del cojín de Kiana y del
  cuerpo largo de Tony.
- Pelaje del perrito: canela rojizo, **pelo áspero** (mechones en punta en el lomo y la coronilla), **cejas pobladas** y la
  **barbita canosa** bajo la boca (sin hocico: la cara es plana, como en toda la manada).
- Un **cuernito torcido** entre las orejas, a juego con ellas (romo, crema).
- **Collar rojo** al cuello (`#e5483f`, el estándar de la tabla), con su chapita, visible en todas las poses.
- **Corre con el pecho adelante** y mucho ímpetu, y **salta con ganas pero sin altura** (se recoge y bota). Aúlla **como Nannukk
  pero en pequeño** (`howl`: la cabeza atrás, la boca al cielo).
- Extra de su ficha: `bark` (el ladrido, 2 cuadros) y `brave` (su pose de poder de estrella: se planta, infla el pecho y brilla).
- Talla S–M, un px más alta que la del Romeo perro (45×37 en el pack, alto 36): lienzo de 41×34 sin contorno.

    ./.venv/bin/python preview_monster_romeo.py     # hoja de poses, tallas y silueta en docs/local/

Piezas comunes en `monster_kit.py` (ojos de choque, estrellas, ondas, polvo). Determinista, como el resto.
"""
from PIL import Image, ImageDraw

import monster_kit as kit
from monster_kit import ell as _ell, fluff as _fluff
from pixel import C, layer, outlined

# Rojo de la tabla de collares (README de personajes): el estándar de Romeo.
COLLAR = '#e5483f'

META = {'id': 'romeo-monstruo', 'name': 'Romeo', 'size': 'S–M', 'cell': (43, 36), 'collar': COLLAR,
        'notes': 'monstruito-terrier canela de pelo áspero y pecho inflado: orejitas torcidas (una de punta y otra caída), '
                 'cejas pobladas, barbita canosa, cuernito torcido; collar rojo al cuello'}

W, H = 41, 34
GROUND = H - 1

P = dict(
    coat=C('#c4733f'), coat_light=C('#dd9862'), coat_mid=C('#d0824c'), coat_dark=C('#93502c'), chest=C('#e2a874'),
    grey=C('#e3d6c3'), grey_shade=C('#b9a68d'), ear_in=C('#e89a7c'),
    cream=C('#f1e4cc'), cream_shade=C('#cdb592'), tooth=C('#fffdf6'),
    pupil=C('#2b1a12'), shine=C('#fffdf6'), mouth=C('#5e2a24'), tongue=C('#ef8a8a'), blush=C('#f3a08a'),
    collar=C(COLLAR), collar_edge=C('#9e2b2b'), tag=C('#ffe08a'), tag_edge=C('#b8862e'),
    dust=C('#e8dccb'), debris=C('#a57a4f'), wave=C('#9fb2cf'), sound=C('#f6ecd4'), star=C('#ffe08a'),
    crumb=C('#8a5a2b'), crumb_light=C('#b9803f'),
    outline=C('#251917'),
)


def _ear_up(d, x, y, lift):
    """La oreja de atrás, **de punta**, con la puntita doblada hacia atrás (torcida): base en (x, y), sube 6 px."""
    t = y - 6 - lift
    d.polygon([(x - 2, y), (x - 4, t + 3), (x - 3, t), (x - 1, t), (x + 3, y)], fill=P['coat_dark'])
    d.polygon([(x - 1, y - 1), (x - 2, t + 3), (x - 1, t + 2), (x + 1, y - 1)], fill=P['ear_in'])
    d.polygon([(x - 3, t), (x - 7, t + 1), (x - 7, t + 3), (x - 4, t + 2)], fill=P['coat_dark'])   # la puntita doblada


def _ear_flop(d, x, y, flop):
    """La oreja de delante, **caída** como una hoja de trapo: sale **de lado**, ancha y plana, y solo la punta se dobla hacia
    abajo (una oreja de perro colgaría pegada a la cara). Base en (x, y); `flop` balancea la punta (+ baja)."""
    f = flop
    d.polygon([(x, y - 1), (x + 3, y - 3), (x + 6, y - 3), (x + 8, y - 1), (x + 8, y + 2 + f // 2), (x + 6, y + 2 + f // 2),
               (x + 3, y + 3), (x, y + 3)], fill=P['coat_dark'])
    d.line([(x + 2, y + 2), (x + 5, y + 1 + f // 2), (x + 7, y + 1 + f // 2)], fill=P['chest'])  # el revés, claro: de trapo
    d.line([(x + 1, y - 1), (x + 4, y - 2), (x + 6, y - 2)], fill=P['coat_mid'])              # el canto de arriba, con luz


# El cuernito torcido, de abajo arriba desde la base (x, y): `c` crema, `s` su sombra (las vueltas de la espiral), `t` brillo.
# Ancho abajo y con la punta que se tuerce hacia delante: el «giro de monstruo» que un niño ve a 1×.
_HORN = (
    (-2, ('c', 's', 'c', 'c', 's')),      # y - 1
    (-2, ('s', 'c', 't', 's', 's')),      # y - 2
    (-1, ('c', 's', 's', 'c')),           # y - 3
    (-1, ('s', 'c', 'c', 's')),           # y - 4
    (0, ('c', 's', 's')),                 # y - 5
    (1, ('c', 'c')),                      # y - 6: la punta, torcida hacia delante
)


def _horn(d, x, y):
    """El cuernito torcido entre las orejas: grande, crema y en espiral (anillado), con la punta torcida hacia delante, sobre
    un anillo oscuro (como los cuernos de Nannukk)."""
    _ell(d, x, y, 3, 1, P['coat_dark'])
    col = {'c': P['cream'], 's': P['cream_shade'], 't': P['tooth']}
    for i, (x0, row) in enumerate(_HORN):
        for j, k in enumerate(row):
            d.point([(x + x0 + j, y - 1 - i)], fill=col[k])


def _tufts(d, pts, c):
    """Mechones de pelo áspero: un piquito de 2 px hacia arriba en cada (x, y)."""
    for x, y in pts:
        d.point([(x, y), (x + 1, y + 1), (x - 1, y + 1)], fill=c)


def _eye(d, x, y, state):
    """Ojo oscuro y brillante de 4×4 en (x, y): `open`, `wide` (más grande, el ímpetu), `closed` (contento) o `gt`/`lt` (choque)."""
    if state in ('open', 'wide'):
        r = 2
        _ell(d, x + 2, y + 2, r, r if state == 'open' else r + 1, P['pupil'])
        d.point([(x + 2, y + 1), (x + 3, y + 1)], fill=P['shine'])
        d.point([(x + 1, y + 3)], fill=P['shine'])
    elif state == 'closed':
        d.line([(x, y + 3), (x + 2, y + 1), (x + 4, y + 3)], fill=P['outline'], width=1)
        d.line([(x, y + 4), (x + 2, y + 2), (x + 4, y + 4)], fill=P['outline'], width=1)
    else:
        kit.eye(d, P, x, y, 5, 3, state)


def _brows(d, hx, hy, kind):
    """Las cejas pobladas del terrier: gruesas y canosas. `brave` (decidido pero amable: rectas y altas), `up` (contento),
    `worry` (ay)."""
    near, far = (hx + 1, hy - 4), (hx - 5, hy - 4)
    for x, y in (near, far):
        if kind == 'up':                                                           # levantadas, en arco
            d.line([(x, y), (x + 1, y - 2), (x + 3, y - 2), (x + 4, y)], fill=P['grey'], width=1)
            d.line([(x + 1, y - 1), (x + 3, y - 1)], fill=P['grey'])
        elif kind == 'worry':
            d.line([(x, y), (x + 2, y - 1), (x + 4, y - 2)] if x == far[0] else [(x, y - 2), (x + 2, y - 1), (x + 4, y)],
                   fill=P['grey'], width=2)
        else:
            d.rectangle([x, y - 1, x + 4, y], fill=P['grey'])
            if x == far[0]:
                d.point([(x, y - 2), (x + 1, y - 2)], fill=P['grey'])           # los pelitos que se escapan (lejos del cuerno)


def _face(d, hx, hy, eyes, mouth, brows):
    """La cara plana del monstruito: la zona canosa de la barbilla, los ojos, las cejas pobladas, las mejillas, la boca y la
    barbita áspera que cuelga (sin hocico)."""
    _ell(d, hx + 1, hy + 6, 7, 1, P['grey'])                                      # la barba de abuelito, de mejilla a mejilla
    _eye(d, hx + 1, hy - 2, {'x': 'lt'}.get(eyes, eyes))
    _eye(d, hx - 5, hy - 2, {'x': 'gt'}.get(eyes, eyes))
    _brows(d, hx, hy, brows)
    d.point([(hx - 6, hy + 3), (hx + 6, hy + 3), (hx + 7, hy + 3)], fill=P['blush'])
    mx, my = hx + 1, hy + 3
    if mouth == 'smile':
        d.rectangle([mx - 2, my, mx + 2, my + 1], fill=P['mouth'])
        d.rectangle([mx - 1, my + 2, mx + 1, my + 2], fill=P['tongue'])
    elif mouth == 'bark':
        d.rounded_rectangle([mx - 2, my - 1, mx + 2, my + 3], radius=1, fill=P['mouth'])
        d.rectangle([mx - 1, my + 2, mx + 1, my + 3], fill=P['tongue'])
    elif mouth == 'hurt':
        d.line([(mx - 2, my + 1), (mx - 1, my), (mx + 1, my + 1), (mx + 2, my)], fill=P['mouth'])
    else:                                                                          # `calm`: la sonrisa ancha de monstruo, valiente
        d.line([(mx - 4, my - 1), (mx - 3, my), (mx - 2, my + 1), (mx + 2, my + 1), (mx + 3, my), (mx + 4, my - 1)], fill=P['mouth'])
        d.rectangle([mx - 1, my + 2, mx, my + 2], fill=P['tooth'])                # el dientecito de pala, al centro (nunca colmillos)
    # la barba de abuelito, áspera y canosa: ancha, en piquitos hacia abajo (cuelga de la cara, no es un morro)
    by = hy + 6
    d.polygon([(hx - 6, by), (hx + 8, by), (hx + 7, by + 2), (hx + 6, by + 1), (hx + 4, by + 3), (hx + 3, by + 1),
               (hx + 1, by + 4), (hx - 1, by + 1), (hx - 2, by + 3), (hx - 4, by + 1), (hx - 5, by + 2)], fill=P['grey'])
    d.point([(hx + 1, by + 2), (hx - 2, by + 1), (hx + 4, by + 1)], fill=P['grey_shade'])


def _howl_face(d, hx, hy):
    """Cara del aullido (la receta de Nannukk, en pequeño): la cabeza se echa atrás, lo canoso sube a la derecha con la boca en
    una «O» vertical hacia el cielo, los ojos cerrados en diagonal y las cejas levantadas."""
    _ell(d, hx + 3, hy, 4, 5, P['grey'])
    d.rounded_rectangle([hx + 4, hy - 5, hx + 6, hy], radius=1, fill=P['mouth'])
    d.point([(hx + 5, hy - 1)], fill=P['tongue'])
    d.line([(hx - 1, hy - 1), (hx + 1, hy - 3)], fill=P['outline'], width=1)
    d.line([(hx - 6, hy), (hx - 4, hy - 2)], fill=P['outline'], width=1)
    d.rectangle([hx - 1, hy - 6, hx + 2, hy - 5], fill=P['grey'])
    d.rectangle([hx - 6, hy - 5, hx - 3, hy - 4], fill=P['grey'])
    d.polygon([(hx + 1, hy + 4), (hx + 6, hy + 2), (hx + 5, hy + 5), (hx + 3, hy + 6)], fill=P['grey'])   # la barbita, alzada
    d.point([(hx - 6, hy + 2)], fill=P['blush'])


def _leg(d, hip, dx, lift, top, far):
    """Piernecita corta canela (más oscura la de atrás) y el piecito crema redondo."""
    x, b = hip + dx, GROUND - lift
    if b - 2 > top:
        d.line([(hip, top), (x, b - 2)], fill=P['coat_dark'] if far else P['coat'], width=4)
    d.rounded_rectangle([x - 3, b - 2, x + 3, b], radius=1, fill=P['cream_shade'] if far else P['cream'])
    if not far:
        d.point([(x + 1, b - 1)], fill=P['cream_shade'])


def _arm(d, shoulder, hand, far):
    """Bracito canela con la manopla crema redonda."""
    d.line([shoulder, hand], fill=P['coat_dark'], width=4 if not far else 3)
    if not far:
        d.line([shoulder, hand], fill=P['coat_mid'], width=2)
    hx, hy = hand
    _ell(d, hx, hy, 3, 2, P['coat_dark'] if not far else P['outline'])
    _ell(d, hx, hy, 2, 2 if far else 1, P['cream_shade'] if far else P['cream'])
    if not far:
        d.point([(hx - 1, hy - 1)], fill=P['tooth'])


def _collar(d, cx, cy, half=6):
    """El collar rojo al cuello, en arco bajo la barbita, con la chapita dorada en medio."""
    d.arc([cx - half, cy - 6, cx + half, cy + 2], 15, 165, fill=P['collar_edge'], width=3)
    d.arc([cx - half, cy - 7, cx + half, cy + 1], 15, 165, fill=P['collar'], width=2)
    _ell(d, cx + 1, cy + 2, 1, 1, P['tag_edge'])
    d.point([(cx + 1, cy + 2)], fill=P['tag'])


def romeo(dy=0, lean=0, puff=0, squash=0, feet=((14, 0, 0), (22, 0, 0)), arms=None, eyes='open', mouth='calm',
          brows='brave', flop=0, ear=0, tail=0, head=(0, 0), stars=False, waves=0, sound=0, sparkle=0, dust=(), glow=False):
    """Un cuadro. `lean` adelanta el pecho y la cabeza; `puff` infla el pecho; `squash` aplasta (+) o estira (−) el cuerpo;
    `feet` = (cadera, adelanto, alto) del pie de atrás y del de adelante; `arms` = (mano lejana, mano cercana) en el lienzo
    (se suman a `dy`), o None; `flop` balancea la oreja caída y `ear` levanta la de punta; `head` mueve la cabeza (el aullido)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    howl = mouth == 'howl'
    bx, by = 20 + lean, 22 + dy + max(squash, 0)
    rx, ry = 7 + max(squash, 0), 8 - squash
    feet = feet and ((feet[0][0] + 3,) + tuple(feet[0][1:]), (feet[1][0] + 1,) + tuple(feet[1][1:]))
    hx, hy = 24 + lean + head[0], 15 + dy + head[1] + max(squash, 0)
    body_bottom = by + ry - 1

    # detrás: la cola baja y recta, la pierna y el brazo de atrás, la oreja de punta
    tx, ty = bx - 10, by - 1 - tail                                                  # la cola: un rabito que sube…
    d.line([(bx - 5, by + 3), (bx - 8, by + 2), (tx + 1, ty + 1)], fill=P['coat_dark'], width=2)
    d.polygon([(tx - 1, ty - 3), (tx, ty - 1), (tx + 2, ty - 2), (tx + 1, ty), (tx + 2, ty + 1), (tx - 1, ty + 1),
               (tx - 3, ty + 2), (tx - 2, ty), (tx - 3, ty - 2)], fill=P['grey'])           # …y acaba en una borla de piquitos
    d.point([(tx - 1, ty), (tx - 2, ty + 1)], fill=P['grey_shade'])
    if feet:
        _leg(d, *feet[0], body_bottom - 1, True)
    if arms:
        _arm(d, (bx + 3, by - 3), (arms[0][0], arms[0][1] + dy), True)
    _ear_up(d, hx - 4, hy - 4, ear)

    # el cuerpo-judía con el pecho inflado delante, mechones ásperos en el lomo
    _ell(d, bx, by, rx, ry, P['coat_dark'])
    _ell(d, bx, by - 1, rx - 1, ry - 1, P['coat'])
    _ell(d, bx - 3, by - 4, 4, 1, P['coat_light'])
    _tufts(d, [(bx - 4, by - ry), (bx - 7, by - ry + 3)], P['coat'])
    _fluff(d, bx + 3, by, 5 + puff, 6 + puff, P['chest'], r=1, n=14)          # el pecho inflado («aquí estoy yo»)
    d.point([(bx + 2, by + 2), (bx + 4, by + 4), (bx + 1, by + 5)], fill=P['coat_mid'])

    high = bool(arms and arms[1] and arms[1][1] + dy < hy + 3)
    if high:
        _arm(d, (bx + 6, by - 3), (arms[1][0], arms[1][1] + dy), False)
    # la cabeza redonda, con mechones en la coronilla
    _ell(d, hx, hy, 9, 7, P['coat_dark'])                                          # ancha y plana, de muñeco
    _ell(d, hx, hy, 8, 6, P['coat'])
    _ell(d, hx - 6, hy - 1, 1, 2, P['coat_light'])
    _tufts(d, [(hx - 4, hy - 8)], P['coat'])
    _horn(d, hx + 1, hy - 6)
    if howl:
        _ear_flop(d, hx + 5, hy - 4, flop)
        _howl_face(d, hx, hy)
    else:
        _face(d, hx, hy, eyes, mouth, brows)

    # delante: la pierna, el brazo cercano, el collar (siempre encima: se ve en todas las poses) y la oreja caída
    if feet:
        _leg(d, *feet[1], body_bottom - 1, False)
    if arms and arms[1] and not high:
        _arm(d, (bx + 6, by), (arms[1][0], arms[1][1] + dy), False)
    _collar(d, hx, hy + 10)
    if not howl:
        _ear_flop(d, hx + 5, hy - 4, flop)
    if stars:
        kit.stars(d, P, ((5, 6), (34, 2)))
    if sparkle:
        kit.stars(d, P, ((3, 20 - sparkle), (5, 7 + sparkle), (37, 20 + sparkle)))

    out = _seal(outlined(im, P['outline']))
    if glow:                                                     # el brillo del poder: un halo dorado de 1 px por fuera
        out = Image.alpha_composite(outlined(out, P['star']).crop((1, 1, out.width + 1, out.height + 1)), out)
    if dust:
        out = kit.dust(out, P, dust)
    if waves:
        kit.howl_waves(out, (1 + hx + 5, 1 + hy - 5), waves, P['wave'], r0=4, step=2, start=-100, end=-20)
        out = _seal(out)
    if sound:
        _sound(out, 1 + hx + 9, 1 + hy + 3, sound)
    return out


def _sound(out, x, y, n):
    """Las rayitas del ladrido (sin contorno, encima), abiertas en abanico delante de la boca."""
    dw = ImageDraw.Draw(out)
    lines = [((x, y - 3), (x + 2, y - 5)), ((x + 1, y), (x + 3, y)), ((x, y + 3), (x + 2, y + 5))]
    for a, b in lines[:n] if n < 3 else lines:
        dw.line([a, b], fill=P['sound'])


def _seal(out):
    """Rellena con el contorno los huequitos transparentes encerrados (entre las orejas, el cuerno y la cabeza): a 1× se
    leerían como un agujero en el cuerpo."""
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


def animations():
    """nombre -> (cuadros RGBA, fps): las cinco del contrato, `howl` y las extra de su ficha: `bark` y `brave` (su poder)."""
    # Corre con el pecho adelante y mucho ímpetu: la cabeza por delante, la oreja caída bota, los pasitos cortos y rápidos
    run = [
        romeo(lean=2, dy=0, feet=((14, -4, 0), (22, 4, 0)), arms=((24, 22), (27, 21)), flop=2, tail=1,
              dust=((8, GROUND - 1, 1),)),
        romeo(lean=2, dy=-2, squash=-1, feet=((14, -1, 2), (22, 1, 0)), arms=((26, 20), (24, 23)), eyes='wide', flop=-1,
              tail=2),
        romeo(lean=2, dy=0, feet=((14, 4, 0), (22, -4, 0)), arms=((22, 23), (28, 20)), flop=2, tail=1),
        romeo(lean=2, dy=-2, squash=-1, feet=((14, 1, 0), (22, -1, 2)), arms=((25, 21), (25, 22)), eyes='wide', flop=-1,
              tail=2),
    ]
    # Salta con ganas pero sin altura: se agacha, bota recogido y cae plantado
    jump = [
        romeo(squash=2, lean=1, feet=((14, -1, 0), (22, 1, 0)), arms=((22, 25), (26, 24)), flop=3),
        romeo(dy=-2, squash=-1, lean=1, feet=((15, 1, 2), (21, 1, 3)), arms=((36, 6), (31, 21)), eyes='wide', mouth='smile',
              flop=-2, tail=3),
        romeo(dy=-2, lean=1, feet=((14, -1, 2), (22, 1, 3)), arms=((24, 16), (31, 21)), flop=3, tail=1),
    ]
    hurt = [
        romeo(lean=-1, squash=1, eyes='x', mouth='hurt', brows='worry', flop=4, stars=True),
        romeo(lean=-1, eyes='x', mouth='hurt', brows='worry', flop=3, feet=((14, -1, 0), (22, 1, 0)), stars=True),
    ]
    # Quieto: plantado, con el pecho inflado y la sonrisita valiente; respira despacio
    idle = [
        romeo(puff=1, arms=((22, 24), (30, 25))),
        romeo(puff=0, squash=1, arms=((22, 25), (30, 26)), flop=1),
    ]
    happy = [
        romeo(dy=-2, squash=-1, eyes='closed', mouth='smile', brows='up', feet=((14, -1, 3), (22, 1, 3)),
              arms=((36, 6), (31, 21)), flop=-2, tail=3),
        romeo(squash=1, eyes='closed', mouth='smile', brows='up', arms=((24, 16), (31, 23)), flop=2, tail=1),
    ]
    # Aúlla como Nannukk, pero en pequeño: la cabeza atrás, la boca al cielo
    howl = [
        romeo(mouth='howl', head=(-1, -1), puff=1, flop=1),
        romeo(mouth='howl', head=(-2, -1), puff=1, flop=2, waves=1),
        romeo(mouth='howl', head=(-2, -1), puff=1, flop=2, waves=3),
    ]
    # El ladrido: se echa adelante con la boca abierta y salen las rayitas
    bark = [
        romeo(lean=1, puff=1, arms=((22, 24), (31, 25)), flop=1),
        romeo(lean=2, puff=1, mouth='bark', eyes='wide', arms=((23, 23), (27, 24)), flop=-1, ear=1, sound=3),
    ]
    # Su poder de estrella («valiente ante todo»): se planta delante de las piezas grandes, infla el pecho y brilla
    brave = [
        romeo(puff=2, squash=-1, feet=((13, -2, 0), (23, 2, 0)), arms=((22, 24), (31, 25)), mouth='smile', flop=1, sparkle=1),
        romeo(puff=3, squash=-1, feet=((13, -2, 0), (23, 2, 0)), arms=((22, 24), (32, 25)), mouth='smile', flop=1, ear=1,
              sparkle=2, glow=True),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'bark': (bark, 6), 'brave': (brave, 4)}


def portrait():
    """Retrato de 32×32: la cabeza redonda con las orejitas torcidas (una de punta y otra caída), el cuernito, las cejas pobladas,
    la barbita canosa y el collar rojo abajo."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    hx, hy = 15, 15
    d.polygon([(6, 12), (5, 5), (7, 2), (9, 1), (11, 3), (12, 10)], fill=P['coat_dark'])          # la de punta, torcida
    d.polygon([(8, 10), (8, 5), (10, 4), (10, 10)], fill=P['ear_in'])
    _ell(d, hx, hy + 1, 12, 10, P['coat_dark'])                                # ancha y plana, de muñeco
    _ell(d, hx, hy + 1, 11, 9, P['coat'])
    _ell(d, hx - 3, hy - 5, 4, 2, P['coat_light'])
    _tufts(d, [(hx - 1, hy - 9), (hx + 4, hy - 9)], P['coat'])
    _horn(d, hx + 2, hy - 7)
    _ell(d, hx, hy + 6, 10, 2, P['grey'])                                       # la barba de abuelito, de mejilla a mejilla
    _eye(d, hx + 2, hy - 2, 'open')
    _eye(d, hx - 6, hy - 2, 'open')
    d.rectangle([hx + 1, hy - 5, hx + 6, hy - 4], fill=P['grey'])
    d.rectangle([hx - 7, hy - 5, hx - 2, hy - 4], fill=P['grey'])
    d.point([(hx + 6, hy - 6), (hx - 7, hy - 6)], fill=P['grey'])
    d.point([(hx - 8, hy + 3), (hx - 7, hy + 3), (hx + 7, hy + 3), (hx + 8, hy + 3)], fill=P['blush'])
    d.polygon([(hx - 8, hy + 7), (hx + 8, hy + 7), (hx + 7, hy + 10), (hx + 5, hy + 8), (hx + 3, hy + 11), (hx + 1, hy + 8),
               (hx, hy + 12), (hx - 1, hy + 8), (hx - 3, hy + 11), (hx - 5, hy + 8), (hx - 7, hy + 10)], fill=P['grey'])
    d.point([(hx - 3, hy + 9), (hx + 3, hy + 9), (hx, hy + 10)], fill=P['grey_shade'])
    d.line([(hx - 4, hy + 3), (hx - 3, hy + 4), (hx + 3, hy + 4), (hx + 4, hy + 3)], fill=P['mouth'])   # sonrisa ancha
    d.rectangle([hx - 1, hy + 5, hx, hy + 5], fill=P['tooth'])                                         # el dientecito de pala, al centro
    d.polygon([(25, 8), (27, 6), (29, 7), (29, 12), (27, 12), (25, 13)], fill=P['coat_dark'])   # la caída, de lado, de trapo
    d.line([(26, 11), (28, 10)], fill=P['chest'])
    d.arc([6, 15, 24, 28], 25, 155, fill=P['collar_edge'], width=3)           # el collar en arco, bajo la barbita
    d.arc([6, 14, 24, 27], 25, 155, fill=P['collar'], width=2)
    _ell(d, 15, 28, 1, 1, P['tag_edge'])
    d.point([(15, 28)], fill=P['tag'])
    return outlined(im, P['outline'])
