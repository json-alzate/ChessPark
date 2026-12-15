"""
Tormenta como monstruo (PROTOTIPO, solo en el Laboratorio de la manada; el juego no lo usa). Ficha: `docs/personajes/tormenta-monstruo.md`.

«Una locura, como el diablo de Tasmania»: un **monstruito-torbellino** canela claro (el pelo de la perrita), con el cuerpo como un
huevo **inclinado hacia delante** (va siempre con prisa), la cabeza grande pegada al cuerpo sin cuello y el pelo **de punta** en
mechones romos por la coronilla y el lomo. Nada de terrorífico: los mechones acaban en punta roma, los ojos son redondos y la
sonrisa es de «¡allá voy!».

- **Su única exageración: el remolino.** Va rodeada de un torbellino de polvo y pelo (dos anillos que giran alrededor de la
  cintura, con pelusas sueltas) y en su poder (`spin`) se vuelve un tornado del que solo asoma la cabeza.
- Ojos **desorbitados de distinto tamaño** (uno grande y otro pequeño, cada uno mirando a un lado), la **sonrisa loca** abierta
  (sin dientes), las mejillas sonrosadas. Cara plana: sin hocico.
- **Una oreja medio caída** (la de atrás, doblada hacia atrás, como la de la perrita); en el sitio de la de delante, un **mechón
  de pelo de punta** (con la oreja de perro delante parecía un cachorro).
- Dos **cuernitos romos** crema con anillo oscuro en la base, que asoman por encima de los mechones.
- **Cola como un resorte**, baja y en zigzag (no alzada como la de un perro).
- **Collar negro** (`#2a2a31`, el estándar de la tabla; no negro puro) **torcido, a medio caer**, con un brillo gris arriba para
  que se lea de noche y la chapita plateada colgando de lado.
- **Corre impredecible**: zigzaguea (el cuerpo va de un lado a otro), se inclina a cada cuadro distinto y los brazos van a su
  aire. **Salta y aterriza torcida.** Aúlla con la cabeza atrás y la boca en «O» al cielo (`howl`).
- Extra de su ficha: `spin` (el torbellino, 4 cuadros: su poder de estrella) y `dizzy` (mareada, los ojos en espiral, 2).
- Talla M, la celda de la Tormenta perra (54×43 en el pack, alto 42): lienzo de 50×40 sin contorno.

    ./.venv/bin/python preview_monster_tormenta.py     # hoja de poses, tallas y silueta en docs/local/

Piezas comunes en `monster_kit.py` (ojos de choque, estrellas, ondas, polvo). Determinista, como el resto.
"""
import math

from PIL import Image, ImageDraw

import monster_kit as kit
from monster_kit import ell as _ell
from pixel import C, layer, outlined

# Negro de la tabla de collares (README de personajes): el estándar de Tormenta, sin negro puro.
COLLAR = '#2a2a31'

META = {'id': 'tormenta-monstruo', 'name': 'Tormenta', 'size': 'M', 'cell': (52, 42), 'collar': COLLAR,
        'notes': 'monstruito-torbellino canela claro, inclinado hacia delante y con el pelo de punta: el remolino a su '
                 'alrededor, ojos desorbitados de distinto tamaño, sonrisa loca, cuernitos romos, cola de resorte; '
                 'collar negro torcido'}

W, H = 50, 40
GROUND = H - 1
WHIRL_RX = 20      # el anillo ancho del remolino: sobresale por los dos lados del cuerpo (es parte de su silueta)
WHIRL_TILT = -12   # y va inclinado: sube por delante, como un aro que gira a lo loco
HEAD = (33, 17)    # la cabeza, adelantada respecto al cuerpo: va inclinada hacia delante, con prisa
BODY = (23, 28)
EGG = (6, 9)       # el cuerpo-huevo, esbelto (la ficha la quiere delgada)
CHEST = 8          # el pecho bajo la barbilla (el collar va sobre pelo, no sobre el contorno)

P = dict(
    coat=C('#dcaa6a'), coat_light=C('#f0cb92'), coat_mid=C('#c9965a'), coat_dark=C('#a8743e'), belly=C('#f4dfb6'),
    ear_in=C('#e9a787'), tuft=C('#b9824a'), tuft_hi=C('#f6d9a4'),
    cream=C('#f7ecd6'), cream_shade=C('#d3bf9c'), tooth=C('#fffdf6'), horn_ring=C('#6a4426'),
    sclera=C('#fffaf0'), pupil=C('#2b1a12'), spiral=C('#4a2f6a'), shine=C('#fffdf6'), mouth=C('#5e2a24'), tongue=C('#ef8a8a'),
    blush=C('#f39a7c'), lace=C('#c25b45'),
    collar=C(COLLAR), collar_shine=C('#8a8a9a'), collar_edge=C('#2a2a31'), tag=C('#d9e1ee'), tag_edge=C('#7f8ea8'),
    whirl=C('#eef5ff'), whirl_shade=C('#7f98c2'), fuzz=C('#e7bf86'),
    dust=C('#e8dccb'), debris=C('#a57a4f'), wave=C('#9fb2cf'), star=C('#ffe08a'),
    crumb=C('#8a5a2b'), crumb_light=C('#b9803f'),
    outline=C('#2e1c14'),
)


def _tilted(d, cx, cy, rx, ry, ang, c, n=48):
    """Elipse rellena inclinada `ang` grados (+ la parte de arriba se va hacia la derecha)."""
    a = math.radians(ang)
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x, y = rx * math.cos(t), ry * math.sin(t)
        pts.append((round(cx + x * math.cos(a) - y * math.sin(a)), round(cy + x * math.sin(a) + y * math.cos(a))))
    d.polygon(pts, fill=c)


def _spike(d, x, y, ang, length, c, width=3):
    """Mechón de pelo de punta desde (x, y) hacia `ang` grados (0 = derecha, -90 = arriba), con la punta **roma** (2 px)."""
    a = math.radians(ang)
    ux, uy = math.cos(a), math.sin(a)
    nx, ny = -uy, ux
    tip = (x + ux * length, y + uy * length)
    d.polygon([(round(x + nx * width), round(y + ny * width)), (round(tip[0] + nx * 0.6), round(tip[1] + ny * 0.6)),
               (round(tip[0] - nx * 0.6), round(tip[1] - ny * 0.6)), (round(x - nx * width), round(y - ny * width))], fill=c)


def _horn(d, x, y, lean):
    """Cuernito romo crema con el anillo oscuro en la base; `lean` tuerce la punta."""
    _ell(d, x, y, 2, 1, P['horn_ring'])
    d.rectangle([x - 1, y - 4, x + 1, y - 1], fill=P['cream'])
    d.rectangle([x - 1 + lean, y - 6, x + lean, y - 4], fill=P['cream'])
    d.point([(x + 1, y - 2), (x + 1, y - 3)], fill=P['cream_shade'])
    d.point([(x - 1 + lean, y - 6)], fill=P['tooth'])


def _ear_back(d, x, y, flap):
    """La oreja de atrás, medio caída y doblada hacia atrás: base en (x, y); `flap` la sacude (+ más alta)."""
    d.polygon([(x - 1, y + 2), (x - 3, y - 2 - flap), (x - 7, y - 2 - flap), (x - 10, y - flap), (x - 7, y + 1),
               (x - 4, y + 1), (x + 2, y + 1)], fill=P['coat_dark'])
    d.polygon([(x - 2, y), (x - 4, y - 2 - flap), (x - 6, y - 2 - flap), (x - 4, y)], fill=P['ear_in'])


def _forelock(d, x, y, flap, swept=False):
    """En lugar de la oreja de delante (que la hacía cachorro): un **mechón de pelo de punta** más oscuro, con la raya clara
    del viento, que sale del borde de delante de la cabeza hacia arriba; `flap` lo sacude y `swept` lo barre hacia atrás (al
    aullar no desaparece: se tumba sobre la cabeza, lejos de la «O» de la boca)."""
    ang = (-150 if swept else -62) - flap * 4
    _spike(d, x, y, ang, 7 + (flap > 1), P['tuft'], width=2)
    a = math.radians(ang)
    d.line([(round(x + math.cos(a) * 1), round(y + math.sin(a) * 1)),
            (round(x + math.cos(a) * 5), round(y + math.sin(a) * 5))], fill=P['tuft_hi'])


def _eye(d, x, y, r, look, state):
    """Ojo desorbitado: blanco redondo de radio `r` con borde oscuro y la pupila corrida hacia `look` (dx, dy).
    `closed` (contento: un arco claro con borde), `spiral` (mareada) o `gt`/`lt` (el golpe)."""
    if state in ('gt', 'lt'):
        kit.eye(d, {**P, 'coat_mid': P['coat_light']}, x - r, y - 2, r * 2 + 1, 4, state)
        return
    if state == 'closed':
        d.arc([x - r - 1, y - r + 1, x + r + 1, y + r + 3], 200, 340, fill=P['outline'], width=2)
        d.arc([x - r, y - r + 3, x + r, y + r + 4], 210, 330, fill=P['coat_light'], width=1)
        return
    _ell(d, x, y, r + 1, r + 1, P['outline'])
    _ell(d, x, y, r, r, P['sclera'])
    if state == 'spiral':
        pts = [(x + round(t / 2.2 * math.cos(t)), y + round(t / 2.2 * math.sin(t))) for t in [i * 0.5 for i in range(2 * r + 6)]]
        d.line(pts, fill=P['spiral'], width=1)
        return
    px, py = x + look[0], y + look[1]
    pr = max(1, r - 2)
    _ell(d, px, py, pr, pr, P['pupil'])
    d.point([(px, py - pr + 1 if pr > 1 else py)], fill=P['shine'])


def _face(d, hx, hy, eyes, mouth):
    """La cara plana: el ojo grande (delante) y el pequeño (detrás), mirando cada uno a un lado; la sonrisa loca y las mejillas."""
    _eye(d, hx + 4, hy - 2, 3, (1, 0), {'x': 'lt'}.get(eyes, eyes))
    _eye(d, hx - 3, hy - 3, 2, (-1, 1), {'x': 'gt'}.get(eyes, eyes))
    d.point([(hx - 5, hy + 2), (hx - 4, hy + 2), (hx + 8, hy + 2)], fill=P['blush'])
    mx, my = hx + 1, hy + 3
    if mouth in ('grin', 'wild'):
        deep = 5 if mouth == 'wild' else 4
        d.chord([mx - 5, my - deep, mx + 6, my + deep], 0, 180, fill=P['mouth'])
        _ell(d, mx + 1, my + deep - 1, 2, 1, P['tongue'])
        d.line([(mx - 4, my), (mx + 5, my)], fill=P['mouth'])
    elif mouth == 'tongue':                                        # mareada: la sonrisa ladeada con la lengua fuera
        d.line([(mx - 4, my + 1), (mx - 2, my + 2), (mx + 1, my + 2), (mx + 4, my), (mx + 5, my - 1)], fill=P['mouth'], width=2)
        d.rectangle([mx, my + 3, mx + 2, my + 5], fill=P['tongue'])
        d.point([(mx + 1, my + 3)], fill=P['mouth'])
    else:                                                          # `hurt`: la boca en zigzag
        d.line([(mx - 3, my + 2), (mx - 1, my), (mx + 1, my + 2), (mx + 3, my), (mx + 4, my + 1)], fill=P['mouth'], width=1)


def _howl_face(d, hx, hy):
    """Cara del aullido: la cabeza echada atrás, los ojos cerrados en diagonal y la boca en una «O» vertical hacia el cielo."""
    d.line([(hx - 4, hy - 1), (hx - 2, hy - 3)], fill=P['outline'], width=2)
    d.line([(hx + 1, hy - 3), (hx + 3, hy - 5)], fill=P['outline'], width=2)
    d.rounded_rectangle([hx + 3, hy - 9, hx + 7, hy - 2], radius=2, fill=P['mouth'])
    d.rectangle([hx + 4, hy - 4, hx + 6, hy - 3], fill=P['tongue'])
    d.point([(hx - 4, hy + 2), (hx - 3, hy + 2)], fill=P['blush'])


def _leg(d, hip, dx, lift, top, far, tilt=0):
    """Pierna corta y gruesa y la zapatilla crema con la suela marcada y el cordón rojizo; `tilt` la ladea (aterrizar torcida)."""
    x, b = hip + dx, GROUND - lift
    if b - 3 > top:
        d.line([(hip, top), (x, b - 3)], fill=P['coat_dark'] if far else P['coat'], width=5)
    c = P['cream_shade'] if far else P['cream']
    d.polygon([(x - 4, b - 3 + max(tilt, 0)), (x + 3, b - 4 - max(-tilt, 0)), (x + 5, b - 2), (x + 5, b), (x - 4, b)], fill=c)
    d.line([(x - 4, b), (x + 5, b)], fill=P['cream_shade'] if not far else P['coat_dark'])
    d.point([(x, b - 3), (x + 1, b - 3)], fill=P['lace'])


def _arm(d, shoulder, hand, far):
    """Bracito canela con la manopla crema redonda (el pulgar arriba)."""
    d.line([shoulder, hand], fill=P['coat_dark'], width=5 if not far else 4)
    if not far:
        d.line([shoulder, hand], fill=P['coat_mid'], width=3)
    hx, hy = hand
    _ell(d, hx, hy, 3, 3, P['coat_dark'] if not far else P['outline'])
    _ell(d, hx, hy, 2, 2, P['cream_shade'] if far else P['cream'])
    if not far:
        d.point([(hx - 1, hy - 1)], fill=P['tooth'])
        d.point([(hx + 2, hy - 3), (hx + 3, hy - 2)], fill=P['cream'])   # el pulgar


def _collar(d, cx, cy, tilt):
    """El collar negro, **torcido y a medio caer**: una banda ladeada bajo la cabeza con un brillo gris encima (para que se
    lea de noche) y la chapita plateada colgando de lado."""
    a, b = (cx - 7, cy - 2 - tilt), (cx + 5, cy + 1 + tilt)       # 1–2 px dentro del borde: no se funde con el contorno
    d.line([a, b], fill=P['collar'], width=3)
    d.line([(a[0], a[1] - 1), (b[0], b[1] - 1)], fill=P['collar_shine'], width=1)
    d.point([(a[0], a[1] + 1), (b[0], b[1] + 1)], fill=P['collar_shine'])     # los extremos, marcados también abajo
    tx, ty = cx + 3, cy + 3 + tilt
    d.rectangle([tx - 1, ty - 1, tx + 1, ty + 1], fill=P['tag_edge'])       # la chapita, 3×3
    d.point([(tx, ty)], fill=P['tag'])


def _tail(d, x, y, bounce):
    """La cola de resorte: un zigzag bajo hacia atrás (nada de cola alzada); `bounce` la estira o la encoge."""
    s = 3 + bounce
    pts = [(x, y), (x - 2, y - 3), (x - 3, y + 1), (x - 2 - s, y - 2), (x - 3 - s, y + 1)]
    d.line(pts, fill=P['coat_dark'], width=3)
    d.line(pts, fill=P['coat_mid'], width=1)
    _ell(d, pts[-1][0], pts[-1][1], 2, 2, P['coat_mid'])


def _tufts(d, bx, by, hx, hy, wild):
    """El pelo de punta: mechones romos en la coronilla y el lomo (más largos con `wild`)."""
    k = 1 + wild
    for x, y, ang, ln in ((hx - 5, hy - 5, -125, 5), (hx + 1, hy - 7, -95, 3), (hx + 7, hy - 5, -45, 3),
                          (hx - 8, hy - 1, -160, 5), (bx - 7, by - 4, -165, 4), (bx - 8, by + 2, 175, 3)):
        _spike(d, x, y, ang, ln + k, P['coat'], width=2)
    d.point([(hx - 7, hy - 7), (bx - 11, by - 5)], fill=P['coat_light'])


def tormenta(dx=0, dy=0, lean=18, head=(0, 0), feet=((19, 0, 0, 0), (27, 0, 0, 0)), arms=((22, 30), (36, 29)), eyes='open',
             mouth='grin', flap=0, tilt=0, wild=0, bounce=0, stars=False, waves=0, ring=0, ring_size=1.0, fuzz=(), dust=(),
             orbit=0):
    """Un cuadro. `dx`/`dy` mueven todo (el zigzag); `lean` inclina el cuerpo-huevo hacia delante (grados); `head` mueve la
    cabeza (el aullido); `feet` = (cadera, adelanto, alto, ladeo) del pie de atrás y del de delante; `arms` = (mano lejana, mano
    cercana) en el lienzo (se suman a `dx`/`dy`), o None; `tilt` tuerce el collar; `wild` alarga los mechones; `ring` es la fase
    del remolino (None: sin remolino), `ring_size` su anchura; `orbit` hace girar estrellitas sobre la cabeza (mareada)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    howl = mouth == 'howl'
    bx, by = BODY[0] + dx, BODY[1] + dy
    hx, hy = HEAD[0] + dx + head[0], HEAD[1] + dy + head[1]
    body_bottom = by + 7

    # detrás: la cola de resorte, la pierna y el brazo de atrás, la oreja de atrás
    _tail(d, bx - 8, by + 5, bounce)
    if feet:
        f = feet[0]
        _leg(d, f[0] + dx, f[1], f[2], body_bottom - 1, True, f[3])
    if arms:
        _arm(d, (bx + 1, by - 3), (arms[0][0] + dx, arms[0][1] + dy), True)
    _ear_back(d, hx - 6, hy - 4, flap)
    _tufts(d, bx, by, hx, hy, wild)

    # el cuerpo-huevo inclinado hacia delante, con la barriga clara y la cabeza grande encima, sin cuello
    erx, ery = EGG
    _tilted(d, bx, by, erx, ery, lean + 8, P['coat_dark'])
    _tilted(d, bx, by - 1, erx - 1, ery - 1, lean + 8, P['coat'])
    _tilted(d, bx + 3, by + 2, max(2, erx - 4), ery - 4, lean + 8, P['belly'])
    _ell(d, hx - 2, hy + 10, CHEST, 4, P['coat'])                  # el pecho bajo la barbilla: el collar va sobre pelo
    _ell(d, hx, hy, 9, 8, P['coat_dark'])
    _ell(d, hx, hy - 1, 8, 7, P['coat'])
    _ell(d, hx - 4, hy - 4, 3, 1, P['coat_light'])
    d.point([(bx - 4, by - 6), (bx - 5, by - 5), (bx - 6, by + 1)], fill=P['coat_light'])
    if howl:                                                       # el mechón, barrido hacia atrás por encima de la cabeza
        _forelock(d, hx + 4, hy - 4, flap, swept=True)
    _horn(d, hx - 2, hy - 7, -1)
    _horn(d, hx + 4, hy - 6, 1)
    if howl:
        _howl_face(d, hx, hy)
    else:
        _face(d, hx, hy, eyes, mouth)

    # delante: la pierna, el brazo cercano, el collar (siempre encima: se ve en todas las poses) y la oreja de delante
    if feet:
        f = feet[1]
        _leg(d, f[0] + dx, f[1], f[2], body_bottom - 1, False, f[3])
    if arms and arms[1]:
        _arm(d, (bx + 5, by - 2), (arms[1][0] + dx, arms[1][1] + dy), False)
    _collar(d, hx - 1, hy + 9, tilt)
    if not howl:
        _forelock(d, hx + 6, hy - 4, flap)
    if stars:
        kit.stars(d, P, ((6, 6), (45, 4)))

    out = _seal(outlined(im, P['outline']))
    if dust:
        out = kit.dust(out, P, dust)
    if ring is not None:
        out = _whirl(out, 1 + bx + 1, 1 + by + 3, ring, ring_size, fuzz)
    if orbit:
        _orbit(out, 1 + hx, 1 + hy - 11, orbit)
    if waves:
        kit.howl_waves(out, (1 + hx + 5, 1 + hy - 6), waves, P['wave'], r0=3, step=2, start=-110, end=-20)
    return _seal(out)


def _whirl(out, cx, cy, phase, size, fuzz):
    """El remolino alrededor de la cintura (sin contorno, como el polvo): dos anillos a trozos que giran con `phase`; la mitad
    de atrás va detrás del cuerpo y la de delante encima. El anillo ancho **sobresale por los dos lados** del cuerpo (es parte
    de su silueta). `fuzz` = ángulos (grados) de las pelusas, pegadas por fuera del anillo ancho."""
    rx, ry = round(WHIRL_RX * size), round(4 * size)
    back = layer(*out.size)
    db, df = ImageDraw.Draw(back), ImageDraw.Draw(out)
    tilt = math.radians(WHIRL_TILT)

    def at(r_x, r_y, deg, ox=0, oy=0):
        """Punto del anillo inclinado `WHIRL_TILT` (sube por delante, como un aro que gira a lo loco)."""
        t = math.radians(deg)
        x, y = r_x * math.cos(t), r_y * math.sin(t)
        return round(cx + ox + x * math.cos(tilt) - y * math.sin(tilt)), round(cy + oy + x * math.sin(tilt) + y * math.cos(tilt))

    # un anillo ancho a la cintura y otro más estrecho y más alto, corrido hacia delante: juntos dibujan el embudo
    for r_x, r_y, col, off, dx_, dy_ in ((rx, ry, P['whirl'], 0, 0, 0), (rx - 4, ry - 1, P['whirl_shade'], 40, 2, -8)):
        for k in range(4):
            a0 = phase * 25 + off + k * 90
            # los trozos de arriba (180–360) van detrás; los de abajo (0–180), delante. El anillo de arriba, entero detrás
            # (asoma a los lados del pecho, sin tapar el collar)
            dd = db if (a0 + 29) % 360 >= 180 or dy_ else df
            for i in range(0, 59, 3):
                pts = [at(r_x, r_y, a0 + i, dx_, dy_)]
                if off == 0:                                               # el ancho, de 2 px
                    pts.append(at(r_x, r_y - 1, a0 + i, dx_, dy_))
                dd.point(pts, fill=col)
            if off == 0:
                dd.line([at(r_x, r_y, a0 + i, dx_, dy_) for i in range(0, 59, 3)], fill=col)
    for ang in fuzz:
        x, y = at(rx + 1, ry + 1, ang)
        df.rectangle([x, y, x + 1, y], fill=P['fuzz'])
        df.point([(x + (1 if math.cos(math.radians(ang)) > 0 else 0), y - 1)], fill=P['whirl'])
    return _seal(Image.alpha_composite(back, out), P['whirl'])


def _orbit(out, cx, cy, phase):
    """Las estrellitas que giran sobre la cabeza cuando se marea (sin contorno, encima)."""
    d = ImageDraw.Draw(out)
    for k in range(3):
        a = math.radians(phase * 40 + k * 120)
        kit.stars(d, P, ((round(cx + 9 * math.cos(a)), round(cy + 2 * math.sin(a))),))


def _seal(out, col=None):
    """Rellena con el contorno los huequitos transparentes encerrados (entre los mechones, la oreja y los cuernos): a 1× se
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
                px[x, y] = col or P['outline']
    return out


def _tornado(phase):
    """Un cuadro de `spin` (su poder de estrella): se vuelve un torbellino. Un embudo de bandas de pelo y viento que gira (las
    bandas corren con `phase`) y del que solo asoman la cabeza con los cuernitos, la sonrisa loca, el collar y las manoplas."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    sway = (0, 2, 0, -2)[phase % 4]
    hx, hy = 25 + sway, 14
    top, bottom = 20, GROUND

    def width(t):                                                  # medio ancho del embudo; la punta de abajo, de 1 px
        return round(16 * (1 - t) ** 1.3 + 0.4)
    for y in range(top, bottom + 1):
        if y < top + 2 and (y - top + phase) % 2:
            continue
        t = (y - top) / (bottom - top)
        half = width(t)
        cx = 25 + round(sway * (1 - t)) + round(2 * math.sin(t * 5 + phase))
        for x in range(cx - half, cx + half + 1):
            band = ((y + (x - cx) // 2 + phase * 2) // 3) % 3
            d.point([(x, y)], fill=(P['coat'], P['whirl'], P['coat_mid'])[band])
        d.point([(cx - half, y), (cx + half, y)], fill=P['coat_dark'])
    # las manoplas que salen despedidas del embudo, a distinta altura en cada cuadro
    for side, yy in ((-1, (22, 26, 30, 24)[phase % 4]), (1, (28, 22, 24, 30)[phase % 4])):
        t = (yy - top) / (bottom - top)
        x = 25 + side * (width(t) + 2)
        _ell(d, x, yy, 3, 3, P['coat_dark'])
        _ell(d, x, yy, 2, 2, P['cream'])
    _ear_back(d, hx - 6, hy - 4, 2)
    for x, y, ang in ((hx - 5, hy - 5, -130), (hx - 1, hy - 7, -100), (hx + 3, hy - 7, -60), (hx + 7, hy - 3, -20)):
        _spike(d, x, y, ang + phase * 8, 5, P['coat'], width=2)
    _ell(d, hx, hy, 9, 8, P['coat_dark'])
    _ell(d, hx, hy - 1, 8, 7, P['coat'])
    _ell(d, hx - 4, hy - 4, 3, 1, P['coat_light'])
    _horn(d, hx - 2, hy - 7, -1)
    _horn(d, hx + 4, hy - 6, 1)
    _face(d, hx, hy, 'open', 'wild')
    _collar(d, hx - 1, hy + 9, (1, -1, 1, 0)[phase % 4])
    _forelock(d, hx + 6, hy - 4, 1)
    out = _seal(outlined(im, P['outline']))
    out = kit.dust(out, P, ((8 + phase % 2 * 2, GROUND - 1, 2), (42 - phase % 2 * 2, GROUND - 1, 2), (13, GROUND, 1),
                            (37, GROUND, 1)))
    out = _whirl(out, 26, 30, phase, 1.15, (200 + phase * 10, -20 - phase * 10, 160))
    # los arcos de viento que cruzan el embudo **por delante**, en diagonal (suben hacia delante) y bajan con `phase`:
    # el embudo deja de ser un cucurucho a rayas y se lee torbellino
    df = ImageDraw.Draw(out)
    for k in range(3):
        y0 = 29 + (k * 4 + phase * 2) % 10                        # por debajo del collar y la chapita
        t = (y0 - top) / (bottom - top)
        cx, r = 26 + round(sway * (1 - t)), width(t) + 3
        pts = [(x, round(y0 - 0.35 * (x - cx) + 2 * (1 - ((x - cx) / r) ** 2))) for x in range(cx - r, cx + r + 1)]
        df.line(pts, fill=P['whirl'])
        df.point(pts[:2] + pts[-2:], fill=P['whirl_shade'])
    return _seal(out, P['whirl'])


def animations():
    """nombre -> (cuadros RGBA, fps): las cinco del contrato, `howl` y las extra de su ficha: `spin` (su poder) y `dizzy`."""
    # Corre impredecible: el cuerpo zigzaguea, cada cuadro se inclina distinto y los brazos van a su aire; siempre un pie abajo
    run = [
        tormenta(dx=-2, lean=24, feet=((19, -5, 0, 0), (27, 5, 0, 0)), arms=((14, 22), (38, 30)), flap=2, ring=0,
                 fuzz=(195, -20), dust=((9, GROUND - 1, 2),)),
        tormenta(dx=1, dy=-1, lean=12, feet=((19, 2, 0, 0), (27, -1, 5, 0)), arms=((24, 18), (39, 24)), mouth='wild', flap=-1,
                 tilt=1, wild=1, bounce=1, ring=1, fuzz=(165, -30)),
        tormenta(dx=-1, lean=26, feet=((19, 5, 0, 0), (27, -5, 0, 0)), arms=((15, 27), (35, 33)), flap=3, tilt=-1, ring=2,
                 fuzz=(180, -10), dust=((32, GROUND - 1, 2),)),
        tormenta(dx=3, dy=-1, lean=16, feet=((19, -1, 6, 0), (27, 2, 0, 0)), arms=((16, 22), (40, 27)), mouth='wild', flap=0,
                 tilt=1, wild=1, bounce=-1, ring=3, fuzz=(205, 15)),
    ]
    # Salta y aterriza torcida: se agacha, sale disparada dando vueltas y cae ladeada con un pie antes que el otro
    jump = [
        tormenta(dy=2, lean=24, feet=((19, -2, 0, 0), (27, 2, 0, 0)), arms=((20, 32), (34, 33)), flap=3, ring=0, ring_size=0.9),
        tormenta(dy=-2, lean=8, feet=((19, -1, 6, 0), (27, 2, 7, 0)), arms=((11, 19), (40, 14)), mouth='wild', flap=-2, tilt=1,
                 wild=1, bounce=2, ring=2, fuzz=(170, 10)),
        tormenta(dy=-2, dx=1, lean=30, feet=((19, -3, 2, 2), (27, 3, 5, -2)), arms=((15, 24), (40, 22)), eyes='open', flap=3,
                 tilt=-2, wild=1, ring=3, fuzz=(185,)),
    ]
    hurt = [
        tormenta(lean=8, eyes='x', mouth='hurt', flap=4, wild=2, tilt=2, arms=((18, 26), (33, 30)), stars=True, ring=None),
        tormenta(dx=-1, lean=4, eyes='x', mouth='hurt', flap=3, wild=2, tilt=-1, feet=((19, -2, 0, 0), (27, 2, 0, 0)),
                 arms=((17, 25), (34, 31)), stars=True, ring=None),
    ]
    # Quieta (lo que puede): vibra en el sitio, el remolino da vueltas despacio a su alrededor
    idle = [
        tormenta(arms=((17, 28), (40, 30)), ring=0, ring_size=1.05, fuzz=(190,)),
        tormenta(dx=1, lean=20, arms=((18, 30), (40, 28)), flap=1, tilt=1, bounce=1, ring=2, ring_size=1.05, fuzz=(-15,)),
    ]
    happy = [
        tormenta(dy=-2, lean=10, eyes='closed', mouth='wild', feet=((19, -1, 3, 0), (27, 1, 3, 0)), arms=((13, 24), (44, 8)),
                 flap=-2, wild=1, bounce=2, ring=1, fuzz=(200, -25)),
        tormenta(lean=20, eyes='closed', mouth='grin', arms=((14, 27), (44, 10)), flap=2, tilt=1, ring=3, fuzz=(175,)),
    ]
    # Aúlla: la cabeza atrás y la boca en «O» al cielo; el remolino se calma
    howl = [
        tormenta(mouth='howl', head=(-1, -1), lean=6, arms=((20, 30), (34, 31)), flap=1, ring=None),
        tormenta(mouth='howl', head=(-4, -2), lean=0, arms=((20, 30), (33, 31)), flap=2, waves=1, ring=None),
        tormenta(mouth='howl', head=(-4, -2), lean=0, arms=((20, 30), (33, 31)), flap=2, tilt=1, waves=3, ring=None),
    ]
    spin = [_tornado(i) for i in range(4)]
    # Mareada al acabar el torbellino: se tambalea con los ojos en espiral, la lengua fuera y estrellitas girando
    dizzy = [
        tormenta(dx=-2, lean=-6, eyes='spiral', mouth='tongue', arms=((17, 28), (35, 33)), flap=3, tilt=2, wild=1,
                 feet=((19, -2, 0, 1), (27, 3, 0, 0)), ring=None, orbit=1),
        tormenta(dx=2, lean=28, eyes='spiral', mouth='tongue', arms=((21, 33), (40, 27)), flap=-1, tilt=-2, wild=1,
                 feet=((19, -3, 0, 0), (27, 2, 0, -1)), ring=None, orbit=2),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 4), 'happy': (happy, 6),
            'howl': (howl, 3), 'spin': (spin, 14), 'dizzy': (dizzy, 4)}


def portrait():
    """Retrato de 32×32: la cabeza con el pelo de punta, los cuernitos, la oreja de atrás doblada y el mechón de delante, los ojos desorbitados de
    distinto tamaño, la sonrisa loca y el collar negro torcido en arco abajo."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    hx, hy = 15, 15
    for x, y, ang, ln in ((9, 8, -125, 5), (14, 6, -95, 5), (19, 7, -65, 4), (6, 13, -165, 4), (24, 12, -20, 4)):
        _spike(d, x, y, ang, ln, P['coat'], width=2)
    d.polygon([(5, 12), (2, 8), (1, 12), (3, 16), (6, 16)], fill=P['coat_dark'])                 # la de atrás, doblada
    d.polygon([(4, 11), (3, 12), (4, 14)], fill=P['ear_in'])
    _ell(d, hx, hy + 1, 11, 10, P['coat_dark'])
    _ell(d, hx, hy, 10, 9, P['coat'])
    _ell(d, hx - 4, hy - 5, 4, 2, P['coat_light'])
    _horn(d, hx - 4, hy - 7, -1)
    _horn(d, hx + 4, hy - 7, 1)
    _forelock(d, 22, 9, 0)                                                     # el mechón de punta (sin oreja delante)
    _eye(d, hx + 4, hy - 1, 4, (1, 0), 'open')
    _eye(d, hx - 5, hy - 2, 2, (-1, 1), 'open')
    d.point([(hx - 8, hy + 3), (hx - 7, hy + 3), (hx + 8, hy + 4), (hx + 9, hy + 4)], fill=P['blush'])
    d.chord([hx - 5, hy, hx + 6, hy + 8], 0, 180, fill=P['mouth'])
    _ell(d, hx + 1, hy + 7, 2, 1, P['tongue'])
    d.line([(hx - 4, hy + 4), (hx + 5, hy + 4)], fill=P['mouth'])
    d.arc([5, 14, 25, 28], 18, 150, fill=P['collar'], width=3)                 # el collar en arco, torcido
    d.arc([5, 13, 25, 27], 30, 140, fill=P['collar_shine'], width=1)
    d.rectangle([11, 26, 13, 28], fill=P['tag_edge'])                    # la chapita, 3×3
    d.point([(12, 27)], fill=P['tag'])
    return outlined(im, P['outline'])
