"""
NG, la gatita, como monstruo (PROTOTIPO, solo en el Laboratorio de la manada; el juego no lo usa). Ficha:
`docs/personajes/gatita-monstruo.md`.

«Muy curiosa, saltarina y ágil»: una **monstruita calicó**, la más pequeña y ligera de la manada. Una cabecita redonda blanca
con manchas melocotón y gris atigrado, un frijolito blanco de cuerpo y dos piecitos con zapatillas. Ya **no es una gata**: sin
hocico, sin orejas de gato, sin bigotes y sin cuatro patas; la cara es plana, como en toda la manada, con dos ojos enormes
color miel, mejillas sonrosadas y una sonrisita.

- **Su única exageración: la cola en signo de interrogación «?»**, su curiosidad hecha forma: gancho arriba, el palito y,
  separado por un anillo oscuro, el **puntito** (un pompón melocotón en la base). Es anillada, gris atigrada, y va detrás.
- El giro de monstruo: **dos cuernitos** romos (crema, con su anillo oscuro) que asoman por encima de la cabeza.
- **Collar morado** (moradito, `#b79be6`, el estándar de la tabla) al cuello, con su argolla plateada, en todas las poses.
- Corre **ligera** a saltitos; **la que mejor salta**: sube más que nadie. Aúlla (un maullido largo) con la cabeza atrás y la
  boca en «O» al cielo.
- Extra de su ficha: `flip` (la voltereta en el aire, su poder de estrella «acrobacia») y `curious` (inclina la cabeza; la cola
  en «?» más alta).
- Ya no está: se dibuja como los demás, con ternura y sin ninguna imagen dura.
- Talla S, la más pequeña: la celda de la gatita (35×29 en el pack, alto 28): lienzo de 31×26 sin contorno.

    ./.venv/bin/python preview_monster_gatita.py     # hoja de poses, tallas y silueta en docs/local/

Piezas comunes en `monster_kit.py` (ojos de choque, estrellas, ondas, polvo). Determinista, como el resto.
"""
from PIL import Image, ImageDraw

import monster_kit as kit
from monster_kit import ell as _ell
from pixel import C, layer, outlined

# Morado (moradito) de la tabla de collares (README de personajes): el estándar de la gatita.
COLLAR = '#b79be6'

META = {'id': 'gatita-monstruo', 'name': 'NG', 'size': 'S', 'cell': (33, 28), 'collar': COLLAR,
        'notes': 'monstruita calicó, la más pequeña: cabecita blanca con manchas melocotón y gris, ojos enormes color miel, '
                 'cola anillada en signo de interrogación con su puntito, dos cuernitos; collar morado'}

W, H = 31, 26
GROUND = H - 1

P = dict(
    coat=C('#f7f3ec'), coat_shade=C('#d8cfc2'), peach=C('#eaa56a'), peach_dark=C('#c98048'),
    gray=C('#8e8993'), gray_dark=C('#68636e'), leg=C('#7c7681'), leg_far=C('#5d5863'),
    tail=C('#a8a3b0'), tail_ring=C('#5f5a66'), tail_dot=C('#f0b27a'),
    cream=C('#f4e2bf'), cream_shade=C('#cdb48e'), tooth=C('#fffdf6'), horn_ring=C('#5a4652'),
    iris=C('#d9a23c'), pupil=C('#2b1d17'), shine=C('#fffdf6'), mouth=C('#6a2e2a'), tongue=C('#ef8a8a'),
    blush=C('#f3a0a0'), coat_mid=C('#cfc6ba'),
    collar=C(COLLAR), collar_edge=C('#7a5bb4'), tag=C('#dfe6f0'), tag_edge=C('#7f8ca2'),
    dust=C('#e8dccb'), debris=C('#a57a4f'), wave=C('#c7b6ef'), star=C('#ffe08a'), spark=C('#fff3b0'),
    crumb=C('#8a5a2b'), crumb_light=C('#b9803f'),
    outline=C('#2e2229'),
)


def _horn(d, x, y, side=0):
    """Cuernito romo (un nudo crema de 3 px) con la base en (x, y) y su anillo oscuro; la puntita se abre hacia fuera."""
    d.rectangle([x - 1, y - 1, x + 1, y], fill=P['horn_ring'])
    d.point([(x, y - 2)], fill=P['cream_shade'])                       # el tallito
    d.rectangle([x - 1, y - 4, x + 1, y - 3], fill=P['cream'])          # el pomo redondo (no una punta de oreja)
    d.point([(x - side, y - 4)], fill=P['tooth'])


def _eye(d, x, y, state):
    """Ojo enorme color miel de 5×5 en (x, y): `open`, `wide` (curiosa: la pupila grande), `closed` (contenta) o `gt`/`lt`."""
    if state in ('open', 'wide'):
        _ell(d, x + 2, y + 2, 2, 2, P['iris'])
        if state == 'open':
            d.rectangle([x + 1, y + 1, x + 3, y + 3], fill=P['pupil'])
        else:
            d.rectangle([x + 1, y + 1, x + 3, y + 4], fill=P['pupil'])
        d.point([(x + 3, y + 1)], fill=P['shine'])
        d.point([(x + 1, y + 3)], fill=P['iris'])
    elif state == 'closed':
        d.line([(x, y + 3), (x + 2, y + 1), (x + 4, y + 3)], fill=P['outline'], width=1)
        d.line([(x, y + 4), (x + 2, y + 2), (x + 4, y + 4)], fill=P['outline'], width=1)
    else:
        kit.eye(d, P, x, y, 5, 3, state)


def _head(d, hx, hy, tilt=0):
    """La cabecita redonda blanca con sus manchas calicó (melocotón arriba a la derecha, gris atigrado a la izquierda) y los dos
    cuernitos. `tilt` la inclina: un lado sube 1 px y el otro baja (curiosa)."""
    _ell(d, hx, hy, 6, 5, P['coat_mid'])
    _ell(d, hx, hy, 5, 4, P['coat'])
    _ell(d, hx + 3, hy - 3, 3, 2, P['peach'])                   # mancha melocotón
    d.point([(hx + 2, hy - 4), (hx + 4, hy - 4)], fill=P['peach_dark'])
    _ell(d, hx - 4, hy - 2, 2, 2, P['gray'])                    # mancha gris atigrada, con sus rayitas
    d.point([(hx - 5, hy - 3), (hx - 4, hy - 1)], fill=P['gray_dark'])
    _horn(d, hx - 3, hy - 4 + tilt, -1)
    _horn(d, hx + 3, hy - 4 - tilt, 1)


def _face(d, hx, hy, eyes, mouth, tilt=0):
    """La cara plana: los ojos color miel, las mejillas y la boquita (sin hocico ni bigotes)."""
    _eye(d, hx + 1, hy - 2 - tilt, {'x': 'lt'}.get(eyes, eyes))
    _eye(d, hx - 5, hy - 2 + tilt, {'x': 'gt'}.get(eyes, eyes))
    d.point([(hx - 5, hy + 3), (hx + 5, hy + 3)], fill=P['blush'])
    mx, my = hx, hy + 3
    if mouth == 'smile':
        d.rectangle([mx - 1, my, mx + 1, my + 1], fill=P['mouth'])
        d.point([(mx, my + 1)], fill=P['tongue'])
    elif mouth == 'o':
        d.rectangle([mx - 1, my, mx, my + 1], fill=P['mouth'])
    elif mouth == 'worry':
        d.line([(mx - 2, my + 1), (mx - 1, my), (mx, my + 1), (mx + 1, my)], fill=P['mouth'])
    elif mouth == 'v':                                                            # la «v» chiquita (solo la bolita: al revés no frunce)
        d.line([(mx - 1, my), (mx, my + 1), (mx + 1, my)], fill=P['mouth'])
    else:                                                                         # `calm`: la sonrisita ancha en «u» (de la manada, no la «v» de gato)
        d.line([(mx - 2, my), (mx - 1, my + 1), (mx + 1, my + 1), (mx + 2, my)], fill=P['mouth'])


def _howl_face(d, hx, hy):
    """Cara del maullido largo: la cabeza atrás, la boca en «O» vertical hacia el cielo y los ojos cerrados en diagonal."""
    _ell(d, hx + 3, hy - 1, 3, 2, P['coat'])                                   # la barbilla blanca, alzada
    d.rounded_rectangle([hx + 2, hy - 3, hx + 4, hy + 1], radius=1, fill=P['mouth'])
    d.point([(hx + 3, hy)], fill=P['tongue'])
    d.line([(hx - 2, hy), (hx, hy - 2)], fill=P['outline'], width=1)
    d.line([(hx - 6, hy + 1), (hx - 4, hy - 1)], fill=P['outline'], width=1)
    d.point([(hx - 5, hy + 3)], fill=P['blush'])


# La cola «?» en píxeles (2 px de trazo): X gris, g raya gris oscura, t la puntita melocotón, r el anillo oscuro que separa el
# puntito, o el puntito (pompón melocotón), c su brillo. Las filas `S` son el palito (se repiten con `tall`).
TAIL = [
    '..XXXX..',
    '.XXgXXX.',
    'XX....XX',
    'XX....gX',
    'tt....XX',
    '.....XX.',
    '....XX..',
    '...gX...',   # S
    '...XX...',   # S
    '...rr...',
    '..oooo..',
    '..ocoo..',
    '...oo...',
]
TAIL_STEM = (7, 8)
TAIL_COLORS = {'X': 'tail', 'g': 'tail_ring', 't': 'peach', 'r': 'outline', 'o': 'tail_dot', 'c': 'cream'}


def _tail(d, x0, base, tall=0, sway=0, to=None):
    """La cola en signo de interrogación «?», detrás: el gancho arriba (la punta melocotón abajo a la izquierda), el palito, un
    anillo oscuro y el puntito (un pompón melocotón) con su fondo en la fila `base`. `tall` alarga el palito; `sway` mece el
    gancho; `to` es el borde del cuerpo: un tramito une el puntito al cuerpo."""
    a, b = TAIL_STEM
    rows = TAIL[:a] + (TAIL[b:b + 1] * tall if tall > 0 else []) + TAIL[a - min(tall, 0):]
    top = base - len(rows) + 1
    for j, row in enumerate(rows):
        dx = sway if j < 5 else 0
        for i, ch in enumerate(row):
            if ch in TAIL_COLORS:
                d.point([(x0 + i + dx, top + j)], fill=P[TAIL_COLORS[ch]])
    if to is not None and to >= x0 + 6:
        d.rectangle([x0 + 6, base - 2, to, base - 1], fill=P['tail'])
        d.point([(x0 + 6, base - 2)], fill=P['outline'])


def _leg(d, hip, dx, lift, top, far):
    """Piernecita gris (2 px) y la zapatilla crema con su borde: cuerpo blanco · piernas grises · zapatillas, tres bloques."""
    x, b = hip + dx, GROUND - lift
    leg = P['leg_far'] if far else P['leg']
    if b - 3 >= top:
        d.line([(hip, top), (x, b - 3)], fill=leg, width=2)
    d.rounded_rectangle([x - 3, b - 2, x + 2, b], radius=1, fill=leg)
    d.rectangle([x - 2, b - 1, x + 1, b], fill=P['cream_shade'] if far else P['cream'])


def _arm(d, shoulder, hand, far):
    """Bracito blanco con la manopla crema redonda y su aro gris (también la lejana: nada de mancha)."""
    d.line([shoulder, hand], fill=P['gray_dark'] if far else P['coat_mid'], width=3)
    if not far:
        d.line([shoulder, hand], fill=P['coat'], width=1)
    hx, hy = hand
    _ell(d, hx, hy, 2, 2, P['gray_dark'])
    d.rectangle([hx - 1, hy - 1, hx + 1, hy + 1], fill=P['cream_shade'] if far else P['cream'])


def _collar(d, cx, cy, half=5):
    """El collar morado al cuello, en arco bajo la barbilla, con la argolla plateada en medio."""
    d.arc([cx - half, cy - 3, cx + half, cy + 2], 0, 180, fill=P['collar_edge'], width=2)
    d.arc([cx - half, cy - 4, cx + half, cy + 1], 0, 180, fill=P['collar'], width=2)
    d.point([(cx, cy + 2), (cx + 1, cy + 2)], fill=P['tag_edge'])
    d.point([(cx, cy + 3)], fill=P['tag'])


def gatita(dy=0, lean=0, squash=0, feet=((12, 0, 0), (17, 0, 0)), arms=((11, 21), (21, 21)), eyes='open', mouth='calm',
           head=(0, 0), tilt=0, tall=3, sway=0, tail_x=2, stars=False, waves=0, sparkle=0, dust=()):
    """Un cuadro. `lean` adelanta todo el cuerpo; `squash` aplasta (+) o estira (−); `feet` = (cadera, adelanto, alto) del pie de
    atrás y del de adelante; `arms` = (mano lejana, mano cercana) en el lienzo (se suman a `dy`); `head` mueve la cabeza (el
    aullido); `tilt` la inclina (curiosa); `tall`, `sway` y `tail_x` son de la cola «?» (la voltereta va aparte: `_ball`)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    howl = mouth == 'howl'
    bx, by = 15 + lean, 18 + dy + max(squash, 0)
    rx, ry = 6 + max(squash, 0), 3 - min(squash, 0)
    hx, hy = 19 + lean + head[0], 12 + dy + head[1] + max(squash, 0)
    body_bottom = by + ry - 1

    # detrás: la cola «?», la pierna y el brazo de atrás
    _tail(d, tail_x, by + 1, tall, sway, to=bx - rx + 1)
    if feet:
        _leg(d, feet[0][0] + lean, *feet[0][1:], body_bottom - 1, True)
    if arms:
        _arm(d, (bx - 2, by - 1), (arms[0][0], arms[0][1] + dy), True)

    # el frijolito blanco, con su mancha melocotón y gris en el lomo
    _ell(d, bx, by, rx, ry, P['coat_shade'])
    _ell(d, bx, by - 1, rx - 1, ry - 1, P['coat'])
    d.rectangle([bx - 4, by - 2, bx - 2, by - 1], fill=P['peach'])
    d.point([(bx - 1, by - 2), (bx - 3, by)], fill=P['gray'])

    _head(d, hx, hy, tilt)
    if howl:
        _howl_face(d, hx, hy)
    else:
        _face(d, hx, hy, eyes, mouth, tilt)

    # delante: la pierna, el brazo cercano y el collar (siempre encima: se ve en todas las poses)
    if feet:
        _leg(d, feet[1][0] + lean, *feet[1][1:], body_bottom, False)
    if arms and arms[1]:
        _arm(d, (bx + 3, by + 1), (arms[1][0], arms[1][1] + dy), False)   # el hombro bajo la boca: no tapa la sonrisita
    _collar(d, hx - head[0] // 2, hy + 5 - head[1] // 2)
    if stars:
        kit.stars(d, P, ((11, 3), (28, 4)))
    if sparkle:
        kit.stars(d, P, ((28, 3 + sparkle), (27, 15 - sparkle)))
    out = _seal(outlined(im, P['outline']))
    if dust:
        out = kit.dust(out, P, dust)
    if waves:
        kit.howl_waves(out, (1 + hx + 4, 1 + hy - 4), waves, P['wave'], r0=3, step=2, start=-65, end=-5)
        out = _seal(out)
    return out


# La bolita de la voltereta: la cola «?» enroscada por fuera, a la izquierda de la bola (el gancho arriba y abierto hacia abajo,
# el palito pegado a la bola, el anillo y el puntito abajo). Mismas letras que `TAIL`.
BALL_TAIL = [
    '.........',
    '...XXXX..',
    '..XXgXXX.',
    '.XX...XX.',
    '.tt...XX.',
    '......XX.',
    '......XX.',
    '.....XX..',
    '.....XX..',
    '....XX...',
    '....gX...',
    '....XX...',
    '....XX...',
    '....XX...',
    '....Xg...',
    '....XX...',
    '....rr...',
    '...oooo..',
    '...ocoo..',
    '....oo...',
]
BALL_SIZE, BALL_CENTER = (23, 22), (14, 12)


def _ball():
    """NG hecha bolita (sin contorno, para girarla entera): la bola blanca con sus manchas, los cuernitos de pomo, la cara de
    frente (los ojos miel y la sonrisa), las manoplas abrazando las zapatillas recogidas, el collar encima y la cola «?» enroscada."""
    im = layer(*BALL_SIZE)
    d = ImageDraw.Draw(im)
    cx, cy = BALL_CENTER
    for j, row in enumerate(BALL_TAIL):
        for i, ch in enumerate(row):
            if ch in TAIL_COLORS:
                d.point([(i, j)], fill=P[TAIL_COLORS[ch]])
    _ell(d, cx, cy, 7, 7, P['coat_mid'])
    _ell(d, cx, cy + 1, 6, 6, P['coat_shade'])
    _ell(d, cx, cy - 1, 6, 6, P['coat'])
    _ell(d, cx + 3, cy - 4, 3, 2, P['peach'])
    d.point([(cx + 2, cy - 5), (cx + 4, cy - 5)], fill=P['peach_dark'])
    _ell(d, cx - 4, cy - 3, 2, 2, P['gray'])
    d.point([(cx - 5, cy - 4), (cx - 4, cy - 2)], fill=P['gray_dark'])
    _horn(d, cx - 3, cy - 6, -1)
    _horn(d, cx + 3, cy - 6, 1)
    _face(d, cx, cy - 1, 'open', 'v')                                           # la sonrisita fina: al revés no es una «gema»
    for sx in (cx - 4, cx + 3):                                                  # las zapatillas recogidas, abajo
        d.rounded_rectangle([sx - 1, cy + 7, sx + 2, cy + 9], radius=1, fill=P['leg'])
        d.rectangle([sx, cy + 8, sx + 1, cy + 9], fill=P['cream'])
    for hx in (cx - 5, cx + 5):                                                  # las manoplas abrazan las rodillas (lejos de la cara)
        d.rectangle([hx - 1, cy + 6, hx + 1, cy + 7], fill=P['gray_dark'])
        d.rectangle([hx, cy + 6, hx, cy + 7], fill=P['cream'])
    _collar(d, cx, cy + 5)                                                       # bajo la boca, no a su altura
    return im


def ball_frame(turn, sparkle=0, trail=False):
    """Un cuadro de la voltereta: la bolita girada `turn` cuartos de vuelta (0 o 2: 0° y 180°, giros exactos sin remuestreo),
    con el centro de la bola siempre en el mismo sitio del aire. `trail`: dos estelas lilas del giro del lado contrario a la cola
    (sin contorno): dicen «está dando la vuelta» aunque la bola quede al revés."""
    ball = _ball()
    bw, bh = BALL_SIZE
    cx, cy = BALL_CENTER
    if turn % 4 == 2:
        ball, cx, cy = ball.transpose(Image.ROTATE_180), bw - 1 - cx, bh - 1 - cy
    elif turn % 4 == 1:
        ball, cx, cy = ball.transpose(Image.ROTATE_90), cy, bw - 1 - cx
    elif turn % 4 == 3:
        ball, cx, cy = ball.transpose(Image.ROTATE_270), bh - 1 - cy, cx
    im = layer(W, H)
    im.alpha_composite(ball, (15 - cx, 12 - cy))
    d = ImageDraw.Draw(im)
    if sparkle:
        kit.stars(d, P, ((28, 3 + sparkle), (27, 15 - sparkle)))
    out = _seal(outlined(im, P['outline']))
    if trail:
        d = ImageDraw.Draw(out)
        d.arc([16 - 12, 13 - 12, 16 + 12, 13 + 12], 145, 215, fill=P['wave'])
        d.arc([16 - 15, 13 - 15, 16 + 15, 13 + 15], 165, 195, fill=P['wave'])
    return out


def _seal(out):
    """Rellena con el contorno los huequitos transparentes encerrados (dentro del gancho de la cola, entre los cuernitos):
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
    holes = {(x, y) for y in range(h) for x in range(w) if not px[x, y][3] and (x, y) not in seen}
    while holes:
        region, todo = set(), [holes.pop()]
        while todo:
            p = todo.pop()
            region.add(p)
            for q in ((p[0] + 1, p[1]), (p[0] - 1, p[1]), (p[0], p[1] + 1), (p[0], p[1] - 1)):
                if q in holes:
                    holes.discard(q)
                    todo.append(q)
        fill = P['outline'] if len(region) <= 4 else P['coat_shade']       # el lomo que asoma detrás, no una cuña oscura
        for p in region:
            px[p] = fill
    return out


def animations():
    """nombre -> (cuadros RGBA, fps): las cinco del contrato, `howl` y las extra de su ficha: `flip` (su poder) y `curious`."""
    # Corre ligera, a saltitos: el cuerpo bota y la cola «?» se mece
    run = [
        gatita(lean=1, feet=((12, -3, 0), (17, 3, 0)), arms=((11, 21), (22, 19)), dust=((5, GROUND, 1),)),
        gatita(lean=1, dy=-2, squash=-1, feet=((12, -1, 2), (17, 1, 0)), arms=((12, 22), (22, 20)), sway=-1),
        gatita(lean=1, feet=((12, 3, 0), (17, -3, 0)), arms=((10, 20), (22, 21))),
        gatita(lean=1, dy=-2, squash=-1, feet=((12, 1, 0), (17, -1, 2)), arms=((12, 20), (21, 22)), sway=-1),
    ]
    # La que mejor salta: se encoge, sube con los brazos arriba y la cola estirada, y baja mirando
    jump = [
        gatita(squash=1, feet=((12, -2, 0), (17, 2, 0)), arms=((10, 22), (23, 22)), tall=5, sway=-1),
        gatita(dy=-3, lean=1, squash=-1, feet=((12, 0, 6), (17, 2, 5)), arms=((9, 16), (27, 16)), eyes='wide',
               mouth='smile', tall=3, sway=-1),                                    # los pies 5 px sobre el suelo
        gatita(dy=-2, feet=((12, -1, 3), (17, 1, 4)), arms=((10, 18), (23, 18))),
    ]
    hurt = [
        gatita(lean=-1, squash=1, eyes='x', mouth='worry', sway=-1, stars=True),
        gatita(lean=-1, eyes='x', mouth='worry', feet=((12, -2, 0), (17, 2, 0)), sway=-1, stars=True),
    ]
    # Quieta: atenta, la cola «?» que se mece un poquito (siempre preguntándose algo)
    idle = [
        gatita(),
        gatita(squash=1, arms=((11, 22), (21, 22)), sway=-1),
    ]
    happy = [
        gatita(dy=-2, lean=-1, squash=-1, eyes='closed', mouth='smile', feet=((12, -3, 1), (17, 4, 4)),
               arms=((10, 17), (27, 16)), tall=4, sway=-1),                       # brazo en diagonal, piernas abiertas
        gatita(squash=1, eyes='closed', mouth='smile', arms=((10, 18), (23, 18)), sway=-1),
    ]
    # Aúlla como todos (un maullido largo): la cabeza atrás, la boca al cielo
    howl = [
        gatita(mouth='howl', head=(-1, -1)),
        gatita(mouth='howl', head=(-2, -2), waves=1),
        gatita(mouth='howl', head=(-2, -2), waves=3),
    ]
    # Su poder de estrella («acrobacia»): la voltereta en el aire, hecha bolita
    flip = [ball_frame(0, sparkle=1), ball_frame(2, trail=True)]
    # Curiosa: inclina la cabeza a un lado y al otro, los ojos muy abiertos, y la cola «?» más alta
    curious = [
        gatita(tilt=1, eyes='wide', mouth='o', tall=4, arms=((11, 21), (22, 20))),
        gatita(tilt=-1, eyes='wide', mouth='calm', tall=4, sway=-1, arms=((11, 21), (22, 20)), sparkle=1),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'flip': (flip, 10), 'curious': (curious, 3)}


def portrait():
    """Retrato de 32×32: la cabecita calicó con los ojos color miel y los cuernitos, la cola «?» asomando detrás a la izquierda,
    y el collar morado en arco abajo."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    hx, hy = 16, 15
    _tail(d, 0, 24, tall=-1)
    _ell(d, hx, 27, 7, 2, P['coat_shade'])                                      # el pecho blanco, bajo la cabeza
    _ell(d, hx, 27, 6, 1, P['coat'])
    _ell(d, hx, hy, 9, 8, P['coat_mid'])
    _ell(d, hx, hy, 8, 7, P['coat'])
    _ell(d, hx + 4, hy - 5, 4, 2, P['peach'])
    d.point([(hx + 3, hy - 6), (hx + 6, hy - 6)], fill=P['peach_dark'])
    _ell(d, hx - 6, hy - 3, 2, 3, P['gray'])
    d.point([(hx - 7, hy - 4), (hx - 6, hy - 2)], fill=P['gray_dark'])
    _horn(d, hx - 4, hy - 6, -1)
    _horn(d, hx + 4, hy - 6, 1)
    _eye(d, hx + 1, hy - 3, 'open')
    _eye(d, hx - 6, hy - 3, 'open')
    d.point([(hx - 7, hy + 3), (hx - 6, hy + 3), (hx + 5, hy + 3), (hx + 6, hy + 3)], fill=P['blush'])
    d.line([(hx - 2, hy + 3), (hx - 1, hy + 4), (hx, hy + 4), (hx + 1, hy + 3)], fill=P['mouth'])
    d.arc([hx - 7, 18, hx + 7, 26], 15, 165, fill=P['collar_edge'], width=3)    # el collar en arco bajo la barbilla
    d.arc([hx - 7, 17, hx + 7, 25], 15, 165, fill=P['collar'], width=2)
    d.point([(hx, 26), (hx + 1, 26)], fill=P['tag_edge'])
    d.point([(hx, 27)], fill=P['tag'])
    return _seal(outlined(im, P['outline']))
