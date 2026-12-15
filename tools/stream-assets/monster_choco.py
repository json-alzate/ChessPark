"""
Chocolate como monstruo (PROTOTIPO, solo en el Laboratorio de la manada; el juego no lo usa). Ficha:
`docs/personajes/chocolate-monstruo.md`.

«El más divertido de todos: persigue gatos como un loquito, pero es muy tierno»: un **monstruito-bufón** chocolate, de pie sobre
dos zapatillas, con una **cabezota redonda** encima de un cuerpecito de pera. Nada de terrorífico: todo redondo, sin hocico (cara
plana, boca pequeña y sin mancha de «morro»), sin cola.

- **Su única exageración: la cara, la más expresiva de la manada.** Ojos **saltones** (blancos, enormes y desiguales, el de
  delante asoma por fuera de la cabeza) con **pupilas chiquitas** que se le escapan hacia un lado (¿ha visto un gato?), y
  **cejas canosas muy gordas** que suben, bajan y se tuercen (salen del contorno: la silueta cambia con el gesto). Sonríe con un
  **dientecito de pala al centro** (nunca colmillos); la lengua (de lado) solo sale al caer del salto, feliz y embobado con un gato.
- **Las orejas largas ondeando** convertidas en dos **cintas cortas y rizadas** que nacen detrás de la coronilla, con un
  **pompón canoso** chiquito en la punta (el hocico gris del perro, llevado a las puntas): nunca cuelgan como las de un perro.
- Giro de monstruo: dos **cuernitos romos** con su **anillo oscuro** entre dos claros, echados hacia atrás, que sobresalen del
  contorno.
- Pelaje del labrador: **marrón chocolate** (nunca negro), con la **manchita blanca del pecho** de sus fotos y un filo claro
  de 1 px arriba para que se lea de noche.
- **Collar verde con franja naranja** (`#7fd35a`, `#f0903c`, el del juego) al cuello, encima de los brazos, en todas las poses.
- **Entusiasta y un poco torpe:** corre echado hacia delante con los brazos como molinillos y las cintas al viento; salta con
  cara de susto (el cuerpo encogido y los pies recogidos) y cae con la lengua fuera. Aúlla con la cabeza atrás y la «O» al cielo (`howl`).
- Extra de su ficha: `dash` (la carrerita de su poder, la Persecución de gatos: casi tumbado hacia delante, rayas de
  velocidad) y `stare` (mira embobado a un gato: las dos pupilas a un lado, las cejas arriba, la boquita abierta y el «!»).
- Talla M, la celda del Choco perro (54×43 en el pack): lienzo de 50×40 sin contorno.

    ./.venv/bin/python preview_monster_choco.py     # hoja de poses, tallas y silueta en docs/local/

Piezas comunes en `monster_kit.py` (estrellas, ondas, polvo). Determinista, como el resto.
"""
from PIL import ImageDraw

import monster_kit as kit
from monster_kit import ell as _ell
from pixel import C, layer, outlined

# Verde con franja naranja: el collar del Choco del juego (`pack_char_choco.py`).
COLLAR = '#7fd35a'
STRIPE = '#f0903c'

META = {'id': 'choco-monstruo', 'name': 'Chocolate', 'size': 'M', 'cell': (52, 42), 'collar': COLLAR,
        'notes': 'monstruito-bufón chocolate de cabezota redonda y cara muy expresiva: ojos saltones con pupilas chiquitas, '
                 'cejas canosas gordas, lengua de lado, orejas-cinta con pompón canoso, cuernitos con anillo oscuro, '
                 'zapatillas y manoplas; collar verde con franja naranja'}

W, H = 50, 40
GROUND = H - 1

P = dict(
    coat=C('#6e4532'), coat_mid=C('#8a5a43'), coat_light=C('#a8775c'), coat_dark=C('#4e3023'),
    chest=C('#efe6da'), grey=C('#cfc4b6'), tuft=C('#a48e80'), tuft_light=C('#c7b6a8'), grey_light=C('#ece4d8'), brow=C('#ddd2c3'),
    sclera=C('#fbf7ee'), sclera_shade=C('#d6ccbd'), pupil=C('#22160f'), shine=C('#ffffff'),
    cream=C('#efe5cf'), cream_shade=C('#c4b597'), tooth=C('#fffdf6'), ring=C('#33201a'),
    mouth=C('#4e1a22'), tongue=C('#ff8a9e'), tongue_dark=C('#d95f7c'), blush=C('#d98a86'),
    collar=C(COLLAR), collar_edge=C('#4b9a35'), stripe=C(STRIPE), tag=C('#ffd36b'), tag_edge=C('#b8862e'),
    crumb=C('#8a5a2b'), crumb_light=C('#b9803f'),
    dust=C('#cdbfae'), debris=C('#8d7f70'), wave=C('#9fb2cf'), speed=C('#e9e1d4'), bang=C('#ffe08a'),
    drool=C('#bfe3ff'), outline=C('#1d1310'), star=C('#ffe08a'),
)

# Las orejas-cinta: (dx, dy, radio) desde la base, detrás de la coronilla; la última bolita es el pompón canoso. Cortas y
# rizadas hacia arriba (un tirabuzón, como un lazo): nunca cuelgan largas como las orejas de un sabueso.
EARS = {
    'stream': [(0, 0, 2), (-3, 0, 2), (-6, -1, 2), (-9, -2, 1), (-10, -4, 1), (-8, -6, 1)],
    'stream2': [(0, 0, 2), (-3, 1, 2), (-6, 0, 2), (-9, -1, 1), (-10, -3, 1), (-9, -5, 1)],
    'wave': [(0, 0, 2), (-3, -1, 2), (-5, -3, 2), (-6, -6, 1), (-4, -8, 1)],
    'wave2': [(0, 0, 2), (-3, 0, 2), (-6, -2, 2), (-7, -5, 1), (-6, -7, 1)],
    'up': [(0, 0, 2), (-1, -3, 2), (-3, -5, 2), (-6, -6, 1), (-7, -4, 1)],
    'limp': [(0, 0, 2), (-3, 1, 2), (-5, 3, 1), (-5, 5, 1)],
    'curl': [(0, 0, 2), (-1, -3, 2), (-2, -6, 2), (-4, -8, 1), (-6, -7, 1)],      # de pie, con el rizo arriba
    'hook': [(0, 0, 2), (-3, 2, 2), (-6, 3, 2), (-9, 3, 1), (-11, 1, 1), (-10, -1, 1)],   # atrás, rizada en «J»
    'hook2': [(0, 0, 2), (-3, 1, 2), (-6, 1, 2), (-9, 0, 1), (-11, -2, 1), (-10, -4, 1)],
}


def _ear(d, x, y, style, far):
    """Una oreja-cinta: una cadena de bolitas con su propio borde oscuro (se lee sobre la cabeza y la otra oreja) y el pompón
    canoso de la punta."""
    blobs = EARS[style]
    body = P['coat_dark'] if far else P['coat']
    for bx, by, r in blobs:
        _ell(d, x + bx, y + by, r + 1, r + 1, P['outline'])
    for bx, by, r in blobs[:-1]:
        _ell(d, x + bx, y + by, r, r, body)
    for bx, by, r in blobs[:-1]:                                                # el filo claro de arriba de la cinta
        d.line([(x + bx - 1, y + by - r), (x + bx + 1, y + by - r)], fill=P['coat_mid'] if far else P['coat_light'])
    tx, ty, r = blobs[-1]
    _ell(d, x + tx, y + ty, r, r, P['coat_mid'] if far else P['tuft'])
    d.point([(x + tx, y + ty - 1)], fill=P['tuft'] if far else P['tuft_light'])


def _horn(d, x, y, lean, far):
    """Cuernito romo con su anillo oscuro (x, y = el pie del cuerno, sobre la coronilla): la punta crema, el anillo de 7 px
    que sobresale 1 px a cada lado del cuerno y, debajo, otra franjita crema: el anillo queda entre dos claros y se lee a 1×
    (pegado a la cabeza se fundía con el contorno)."""
    c = P['cream_shade'] if far else P['cream']
    _ell(d, x + lean, y - 4, 2, 3, c)
    d.rectangle([x - 3, y - 2, x + 3, y - 1], fill=P['ring'])
    d.line([(x - 2, y), (x + 2, y)], fill=P['cream_shade'])
    if not far:
        d.point([(x + lean, y - 6)], fill=P['tooth'])


def _eye(d, cx, cy, r, state, look):
    """Ojo saltón: `open` (pupila chiquita, mirando hacia `look` = (dx, dy)), `crazy` (la pupila más chiquita y escapada al
    borde), `squint` (decidido: el párpado de pelo tapa la mitad de arriba), `closed` (contento, un arco), `gt` / `lt`
    (choque)."""
    if state in ('open', 'crazy', 'squint'):
        _ell(d, cx, cy, r, r, P['outline'])
        _ell(d, cx, cy, r - 1, r - 1, P['sclera'])
        d.line([(cx - r + 2, cy + r - 1), (cx + r - 2, cy + r - 1)], fill=P['sclera_shade'])
        lx, ly = look
        reach = r - 2 if state == 'crazy' else r - 3
        px, py = cx + lx * reach, cy + ly * reach
        d.rectangle([px - 1, py - 1, px, py], fill=P['pupil'])                 # pupila chiquita (2×2): la mirada de loquito
        d.point([(cx - r + 2, cy - r + 3)], fill=P['shine'])
        if state == 'squint':
            d.rectangle([cx - r, cy - r, cx + r, cy - 1], fill=P['coat'])
            d.line([(cx - r + 1, cy - 1), (cx + r - 1, cy - 1)], fill=P['outline'])
    elif state == 'closed':
        d.line([(cx - r + 1, cy + 1), (cx, cy - 2), (cx + r - 1, cy + 1)], fill=P['outline'], width=2)
        d.line([(cx - r + 1, cy), (cx, cy - 3), (cx + r - 1, cy)], fill=P['grey_light'])
    else:
        tip, back = (cx + r - 2, cx - r + 2) if state == 'gt' else (cx - r + 2, cx + r - 2)
        d.line([(back, cy - 3), (tip, cy), (back, cy + 3)], fill=P['outline'], width=2)
        d.line([(back, cy - 3), (tip, cy), (back, cy + 3)], fill=P['grey_light'])


# Cejas: (alto de la punta de dentro, alto de la de fuera) sobre el ojo, en px por encima del borde del ojo. Dentro es el lado
# de la nariz (la izquierda del ojo de delante y la derecha del de atrás).
BROWS = {
    'level': ((2, 2), (2, 2)),
    'up': ((4, 4), (4, 4)),
    'wiggle': ((5, 4), (1, 1)),            # una arriba y otra abajo: su gesto de loquito
    'worried': ((4, 1), (4, 1)),
    'determined': ((1, 4), (1, 4)),
    'happy': ((3, 3), (3, 3)),
}


def _brow(d, cx, cy, r, inner, outer, near):
    """Ceja gorda canosa (2 px) sobre el ojo: sube y baja con el gesto."""
    left, right = (inner, outer) if near else (outer, inner)
    # más corta por el lado de la nariz: entre las dos cejas quedan 3-4 px de pelaje (a 1× no se funden en una diadema)
    a = (cx - r + (3 if near else 1), cy - r - left)
    b = (cx + r - (1 if near else 3), cy - r - right)
    d.line([(a[0], a[1] + 1), (b[0], b[1] + 1)], fill=P['outline'])
    d.line([a, b], fill=P['brow'])
    d.line([(a[0], a[1] - 1), (b[0], b[1] - 1)], fill=P['brow'])


def _mouth(d, x, y, kind):
    """Boca pequeña (sin hocico): `smile` (sonrisa de monstruito con un dientecito de pala, sin lengua), `whee` (abierta de emoción,
    con el dientecito), `tongue` (sonrisa con la lengua de lado: solo al caer del salto), `grin` (feliz, abierta, con la
    lengua), `o` (susto), `wobble` (dolor), `gape` (embobado: la boquita abierta con la lengua asomando)."""
    m = P['mouth']
    if kind == 'smile':
        d.line([(x - 3, y - 1), (x - 2, y), (x + 1, y), (x + 2, y - 1)], fill=m)
        d.rectangle([x - 1, y + 1, x, y + 1], fill=P['tooth'])                  # el dientecito de pala, al centro (de 1×2 de lado era un colmillo)
    elif kind == 'whee':
        d.rectangle([x - 3, y - 1, x + 2, y + 1], fill=m)
        d.rectangle([x - 2, y + 2, x + 1, y + 2], fill=m)
        d.rectangle([x - 1, y - 1, x, y], fill=P['tooth'])                      # dientecito de pala 2×2 al centro, como Nannukk
    elif kind == 'tongue':
        d.line([(x - 3, y - 1), (x - 2, y), (x + 1, y), (x + 2, y - 1)], fill=m)
        d.rectangle([x + 1, y, x + 3, y + 2], fill=P['tongue'])                 # la lengua de lado
        d.point([(x + 3, y + 3), (x + 2, y + 3)], fill=P['tongue'])
        d.point([(x + 2, y + 1)], fill=P['tongue_dark'])
    elif kind == 'grin':
        d.rectangle([x - 3, y - 1, x + 2, y + 1], fill=m)
        d.rectangle([x - 2, y + 2, x + 1, y + 2], fill=m)
        d.rectangle([x - 1, y + 1, x + 1, y + 2], fill=P['tongue'])
        d.rectangle([x + 2, y + 1, x + 3, y + 3], fill=P['tongue'])             # asoma de lado
    elif kind == 'o':
        d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=m)
        d.point([(x, y + 1)], fill=P['tongue'])
    elif kind == 'wobble':
        d.line([(x - 3, y + 1), (x - 2, y), (x - 1, y + 1), (x, y), (x + 1, y + 1), (x + 2, y)], fill=m)
    elif kind == 'gape':
        d.rectangle([x - 2, y - 1, x + 1, y + 2], fill=m)
        d.rectangle([x - 1, y + 1, x + 1, y + 2], fill=P['tongue'])
        d.point([(x + 2, y), (x + 2, y + 1)], fill=P['tongue'])               # asoma de lado, por encima del collar


def _arm(d, shoulder, paw, far):
    """Bracito corto con la manopla crema y redonda (sin garras), con el pulgar arriba."""
    d.line([shoulder, paw], fill=P['outline'], width=5)
    d.line([shoulder, paw], fill=P['coat_dark'] if far else P['coat_mid'], width=3)
    px, py = paw
    c = P['cream_shade'] if far else P['cream']
    _ell(d, px, py, 3, 3, P['outline'])
    _ell(d, px, py, 2, 2, c)
    d.point([(px + 1, py - 3)], fill=P['outline'])
    d.point([(px + 2, py - 2)], fill=c)                                         # el pulgar
    d.point([(px - 1, py + 1)], fill=P['cream_shade'] if not far else P['debris'])


def _leg(d, top_x, top, x, bottom, far):
    if bottom - 3 <= top:
        return
    d.line([(top_x, top), (x, bottom - 3)], fill=P['outline'], width=6)
    d.line([(top_x, top), (x, bottom - 3)], fill=P['coat_dark'] if far else P['coat_mid'], width=4)


def _foot(d, x, bottom, far):
    """Zapatilla crema y redonda con la punta hacia delante (como las de la manada)."""
    c, shade = (P['cream_shade'], P['debris']) if far else (P['cream'], P['cream_shade'])
    if far:
        d.rounded_rectangle([x - 5, bottom - 4, x + 5, bottom], radius=2, fill=P['outline'])
    d.rounded_rectangle([x - 4, bottom - 3, x + 5, bottom], radius=1, fill=c)
    d.line([(x - 3, bottom), (x + 4, bottom)], fill=shade)
    d.point([(x + 1, bottom - 2)], fill=shade)


def _body(d, bx, by, lean):
    """El cuerpecito de pera, de pie (no una judía tumbada), con la manchita blanca del pecho de sus fotos."""
    _ell(d, bx, by, 7, 6, P['coat_dark'])
    _ell(d, bx + lean, by - 3, 6, 4, P['coat_dark'])
    _ell(d, bx, by - 1, 7, 5, P['coat'])
    _ell(d, bx + lean, by - 4, 6, 3, P['coat'])
    d.line([(bx - 4, by - 2), (bx - 2, by - 4)], fill=P['coat_mid'])


def _head(d, hx, hy):
    _ell(d, hx, hy, 11, 9, P['coat_dark'])
    _ell(d, hx, hy - 1, 11, 8, P['coat'])
    _ell(d, hx - 5, hy - 5, 3, 2, P['coat_mid'])                                # luz en la coronilla


def _face(d, hx, hy, eyes, look, brows, mouth):
    """Los ojos saltones (el de delante grande y asomando por la derecha, el de atrás más chico), las cejas, el colorete y la
    boca pequeña (sin hocico ni mancha alrededor)."""
    near = {'x': 'lt'}.get(eyes, eyes)
    far = {'x': 'gt'}.get(eyes, eyes)
    # en `crazy` cada pupila se escapa a un sitio: la de delante al borde, la de atrás un poco más arriba
    flook = (look[0], look[1] - 1) if eyes == 'crazy' else look
    _eye(d, hx - 2, hy - 2, 4, far, flook)
    _eye(d, hx + 7, hy - 1, 5, near, look)
    if eyes not in ('closed', 'x'):
        (ni, no), (fi, fo) = BROWS[brows]
        _brow(d, hx + 7, hy - 1, 5, ni, no, True)
        _brow(d, hx - 2, hy - 2, 4, fi, fo, False)
    elif eyes == 'x':
        _brow(d, hx + 7, hy - 1, 5, 4, 1, True)
        _brow(d, hx - 2, hy - 2, 4, 4, 1, False)
    d.rectangle([hx + 9, hy + 5, hx + 10, hy + 5], fill=P['blush'])
    d.rectangle([hx - 6, hy + 4, hx - 5, hy + 4], fill=P['blush'])
    _mouth(d, hx + 3, hy + 6, mouth)


def _howl_face(d, hx, hy):
    """Aullido con la receta de la manada: la cara mirando al cielo (los ojos cerrados en diagonal y las cejas, corridos atrás)
    y la boca en una «O» redonda arriba a la derecha, dentro de la cabeza (en el borde se leería como una oreja)."""
    _head(d, hx, hy)
    d.line([(hx - 9, hy + 1), (hx - 6, hy - 1)], fill=P['outline'], width=2)
    d.line([(hx - 9, hy), (hx - 6, hy - 2)], fill=P['grey_light'])
    d.line([(hx - 3, hy), (hx + 1, hy - 3)], fill=P['outline'], width=2)
    d.line([(hx - 3, hy - 1), (hx + 1, hy - 4)], fill=P['grey_light'])
    d.line([(hx - 9, hy - 4), (hx - 6, hy - 6)], fill=P['brow'], width=2)
    d.line([(hx - 3, hy - 6), (hx + 1, hy - 8)], fill=P['brow'], width=2)
    # la «O» sin labio claro (con él era un donut rojo: se leía como un ojo): solo el borde y el hueco, más alta que ancha
    _ell(d, hx + 5, hy - 2, 3, 4, P['outline'])
    _ell(d, hx + 5, hy - 2, 2, 3, P['mouth'])
    d.rectangle([hx + 4, hy, hx + 6, hy + 1], fill=P['tongue'])
    d.rectangle([hx + 3, hy + 4, hx + 4, hy + 4], fill=P['blush'])


def _collar(d, cx, cy):
    """El collar verde con su franja naranja al cuello (bajo la cabeza, encima de los brazos), con la chapita."""
    box = [cx - 9, cy - 8, cx + 9, cy + 2]
    d.arc([box[0], box[1] + 1, box[2], box[3] + 1], 15, 165, fill=P['collar_edge'], width=4)
    d.arc(box, 15, 165, fill=P['collar'], width=3)
    d.arc([box[0] + 1, box[1] + 1, box[2] - 1, box[3] - 1], 20, 160, fill=P['stripe'], width=1)
    # la chapita: una moneda dorada llena (un cuadradito de 3×3 en su borde) (con el «+» de antes parecía un botiquín)
    _ell(d, cx + 1, cy + 3, 2, 2, P['tag_edge'])
    d.rectangle([cx, cy + 2, cx + 2, cy + 4], fill=P['tag'])


def _rim(im):
    """El filo claro de arriba: el primer píxel de pelaje bajo el aire (o bajo un borde que da al aire) se aclara un tono, para
    que el chocolate oscuro se lea sobre un fondo de noche."""
    w, h = im.size
    px = im.load()
    lift = {P['coat'][:3]: P['coat_light'], P['coat_dark'][:3]: P['coat_mid'], P['coat_mid'][:3]: P['coat_light']}
    o = P['outline'][:3]
    hits = []
    for y in range(h):
        for x in range(w):
            c = px[x, y]
            if not c[3] or c[:3] not in lift:
                continue
            up = px[x, y - 1] if y else (0, 0, 0, 0)
            up2 = px[x, y - 2] if y > 1 else (0, 0, 0, 0)
            if not up[3] or (up[:3] == o and not up2[3]):
                hits.append((x, y, lift[c[:3]]))
    for x, y, c in hits:
        px[x, y] = c


def _seal(out):
    """Rellena con el contorno los huequitos transparentes encerrados (entre las cintas, los cuernos y la cabeza)."""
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


def _speed(out, y0, n):
    """Rayas de velocidad detrás (sin contorno, encima): la carrerita."""
    dw = ImageDraw.Draw(out)
    for i, (x, y, ln) in enumerate(((3, y0, 6), (5, y0 + 5, 5), (2, y0 + 10, 7))[:n]):
        dw.line([(x, y), (x + ln, y)], fill=P['speed'])


def _bang(out, x, y):
    """El «!» de «¡un gato!» (sin contorno, encima)."""
    dw = ImageDraw.Draw(out)
    dw.rectangle([x, y, x + 1, y + 4], fill=P['bang'])
    dw.rectangle([x, y + 6, x + 1, y + 7], fill=P['bang'])


def _drool(out, x, y):
    dw = ImageDraw.Draw(out)
    dw.point([(x, y), (x, y + 1)], fill=P['drool'])


def choco(dy=0, body=(25, 31), head=(28, 18), lean=0, feet=((22, 0, 0), (29, 0, 0)), arms=((17, 32), (34, 32)),
          eyes='open', look=(1, 0), brows='level', mouth='smile', ears=('wave', 'wave'), stars=False, waves=0, speed=0,
          dust=(), bang=None, drool=False):
    """Un cuadro. `body` y `head` son los centros del cuerpecito y de la cabeza (se suman a `dy`); `feet` = (x de la pata,
    cuánto se adelanta, cuánto se levanta) de la de atrás y la de delante; `arms` = (mano lejana, mano cercana) en el lienzo
    (se suman a `dy`). `ears` = (estilo de la oreja de atrás, de la de delante)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    bx, by = body[0], body[1] + dy
    hx, hy = head[0], head[1] + dy
    howl = mouth == 'howl'

    _ear(d, hx - 8, hy - 4, ears[0], True)
    _ear(d, hx - 9, hy + 1, ears[1], False)
    if arms:
        # el hombro nunca sube a la altura de la boca (en el salto el cuerpo se encoge bajo la cabeza): la mano no tapa la cara
        _arm(d, (bx - 4, max(by - 3, hy + 9)), (arms[0][0], arms[0][1] + dy), True)
    x, dx, lift = feet[0]
    _leg(d, x, by + 3, x + dx, GROUND - lift, True)
    _foot(d, x + dx, GROUND - lift, True)
    _body(d, bx, by, lean)
    # la manchita blanca del pecho, bajo la chapita (más arriba la tapaban el collar y la chapita en todos los cuadros)
    d.rectangle([bx - 1 + lean, by + 1, bx + 1 + lean, by + 2], fill=P['chest'])
    d.point([(bx + lean, by + 3)], fill=P['chest'])
    x, dx, lift = feet[1]
    _leg(d, x, by + 3, x + dx, GROUND - lift, False)
    _foot(d, x + dx, GROUND - lift, False)
    if howl:
        _howl_face(d, hx, hy)
        _horn(d, hx - 10, hy - 2, -3, True)                                    # con la cabeza atrás, los cuernos a la nuca
        _horn(d, hx - 7, hy - 6, -3, False)
    else:
        _head(d, hx, hy)
        _horn(d, hx - 9, hy - 4, -2, True)
        _horn(d, hx - 5, hy - 8, -2, False)
        _face(d, hx, hy, eyes, look, brows, mouth)
    if arms:
        _arm(d, (bx + 5, max(by - 2, hy + 10)), (arms[1][0], arms[1][1] + dy), False)
    _collar(d, hx - 1, hy + 9)                                                   # siempre encima: se ve en todas las poses
    if stars:
        kit.stars(d, P, ((hx - 13, hy - 9), (hx + 12, hy - 11)))
    _rim(im)
    out = _seal(outlined(im, P['outline']))
    if dust:
        out = kit.dust(out, P, dust)
    if waves:
        kit.howl_waves(out, (1 + hx + 7, 1 + hy - 4), waves, P['wave'], r0=7, step=3, start=-80, end=-20)
    if speed:
        _speed(out, hy + 1, speed)
    if bang:
        _bang(out, *bang)
    if drool:
        _drool(out, 1 + hx + 4, 1 + hy + 10)
    return out


def animations():
    """nombre -> (cuadros RGBA, fps): las cinco del contrato, `howl` y las extra de su ficha: `dash` (su poder) y `stare`."""
    # Entusiasta y un poco torpe: echado hacia delante, los brazos como molinillos, las cintas al viento y la boca abierta de
    # emoción con su dientecito (la lengua fuera, junto a las cintas, lo hacía un perrito de dibujos)
    run = [
        choco(dy=1, head=(30, 18), lean=1, feet=((22, -4, 0), (28, 5, 0)), arms=((15, 33), (37, 28)), eyes='crazy',
              brows='up', mouth='whee', ears=('stream', 'stream2'), dust=((5, 37, 2), (9, 38, 1))),
        choco(dy=-1, head=(30, 18), lean=1, feet=((23, 2, 4), (28, -2, 0)), arms=((19, 30), (33, 33)), eyes='crazy',
              brows='wiggle', mouth='whee', ears=('stream2', 'stream')),
        choco(dy=1, head=(30, 18), lean=1, feet=((22, 5, 0), (28, -4, 0)), arms=((19, 29), (31, 34)), eyes='crazy',
              brows='up', mouth='whee', ears=('stream', 'stream2')),
        choco(dy=-1, head=(30, 18), lean=1, feet=((23, -2, 0), (28, 3, 4)), arms=((15, 32), (36, 29)), eyes='crazy',
              brows='wiggle', mouth='whee', ears=('stream2', 'stream'), dust=((9, 38, 1),)),
    ]
    # Se agacha decidido, sale con cara de susto (las cintas arriba) y cae con la lengua fuera. En el aire encoge el cuerpo
    # (el cuerpecito sube bajo la cabeza) y recoge los pies justo debajo: así sube 7 px sin que los cuernos toquen el techo
    # ni los pies se escondan detrás del cuerpo
    jump = [
        choco(dy=2, feet=((21, -1, 0), (30, 1, 0)), arms=((17, 33), (34, 33)), eyes='squint', brows='determined',
              ears=('wave', 'wave2')),
        choco(dy=-2, body=(25, 28), feet=((21, -3, 7), (28, 2, 7)), arms=((14, 25), (39, 25)), look=(0, -1),
              brows='up', mouth='o', ears=('up', 'up')),
        choco(dy=-1, body=(25, 30), feet=((21, -1, 4), (28, 3, 3)), arms=((15, 28), (37, 28)), brows='up', mouth='tongue',
              ears=('up', 'wave2')),
    ]
    # El golpe: «> <», cejas de pena, las cintas caídas y estrellitas
    hurt = [
        choco(dy=1, head=(27, 18), eyes='x', mouth='wobble', ears=('hook', 'limp'), arms=((18, 33), (32, 33)), stars=True),
        choco(dy=1, head=(26, 18), eyes='x', mouth='wobble', ears=('limp', 'wave'), feet=((21, -1, 0), (28, 1, 0)),
              arms=((18, 33), (32, 34)), stars=True),
    ]
    # Quieto pero a punto de salir corriendo: los ojos de un lado a otro, las cejas que bailan y la sonrisa con el dientecito
    idle = [
        choco(brows='level', look=(1, 0), ears=('hook', 'wave2'), arms=((19, 33), (32, 33))),
        choco(dy=1, brows='wiggle', look=(-1, 0), ears=('hook2', 'up'), arms=((19, 33), (32, 32))),
    ]
    # Los brazos abiertos; la cinta de atrás se queda rizada (levantada parecía un tercer brazo)
    happy = [
        choco(dy=-1, eyes='closed', mouth='grin', arms=((12, 23), (44, 24)), ears=('wave', 'up'),
              feet=((21, -1, 0), (30, 1, 0))),
        choco(eyes='closed', mouth='grin', arms=((14, 28), (42, 27)), ears=('wave2', 'wave')),
    ]
    # Aúlla: la cabeza se va atrás (y un poco abajo, hacia la nuca), los cuernos con ella y la «O» al cielo, con ondas
    howl = [
        choco(head=(23, 19), mouth='howl', ears=('wave', 'limp'), arms=((18, 33), (32, 33))),
        choco(head=(23, 19), mouth='howl', ears=('wave2', 'limp'), arms=((18, 33), (32, 33)), waves=1),
        choco(head=(23, 19), mouth='howl', ears=('wave', 'limp'), arms=((18, 33), (32, 33)), waves=2),
    ]
    # Su poder, la Persecución de gatos: casi tumbado hacia delante, los pies hechos un lío y rayas de velocidad
    dash = [
        choco(dy=2, body=(26, 31), head=(34, 19), lean=3, feet=((20, -5, 0), (29, 6, 2)), arms=((17, 30), (41, 30)),
              eyes='crazy', brows='determined', mouth='whee', ears=('stream', 'stream2'), speed=3,
              dust=((4, 37, 2), (8, 38, 1))),
        choco(dy=2, body=(26, 31), head=(34, 19), lean=3, feet=((20, 4, 2), (29, -4, 0)), arms=((19, 33), (40, 27)),
              eyes='crazy', brows='determined', mouth='whee', ears=('stream2', 'stream'), speed=2, dust=((7, 38, 2),)),
    ]
    # Mira embobado a un gato: las dos pupilas a un lado, las cejas arriba, la boquita abierta, una gotita y el «!»
    stare = [
        choco(look=(1, -1), brows='up', mouth='gape', ears=('up', 'wave2'), arms=((18, 32), (33, 32)), bang=(46, 2)),
        choco(dy=1, look=(1, -1), brows='wiggle', mouth='gape', ears=('up', 'up'), arms=((18, 32), (33, 32)),
              bang=(46, 3), drool=True),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'dash': (dash, 12), 'stare': (stare, 3)}


def portrait():
    """Retrato de 32×32: la cabezota con los ojos saltones y las cejas canosas, la sonrisa con el dientecito, los cuernitos con
    su anillo (enteros, sin cortar), las cintas cortas rizadas hacia arriba con su pompón y el collar verde y naranja en arco."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    for tip, mid, far in (((4, 5), (3, 10), True), ((25, 5), (26, 10), False)):
        x0 = 8 if far else 22
        d.line([(x0, 12), mid, tip], fill=P['outline'], width=5)
        d.line([(x0, 12), mid, tip], fill=P['coat_dark'] if far else P['coat'], width=3)
        _ell(d, tip[0], tip[1], 1, 1, P['coat_mid'] if far else P['tuft'])
    _ell(d, 15, 29, 11, 5, P['coat_dark'])
    _ell(d, 15, 17, 11, 10, P['coat_dark'])
    _ell(d, 15, 16, 11, 9, P['coat'])
    _ell(d, 10, 10, 3, 2, P['coat_mid'])
    _horn(d, 10, 9, -1, True)
    _horn(d, 18, 8, 1, False)
    _ell(d, 20, 28, 2, 1, P['chest'])
    _eye(d, 10, 15, 4, 'open', (1, 0))
    _eye(d, 20, 15, 5, 'open', (1, 0))
    _brow(d, 10, 15, 4, 2, 3, False)
    _brow(d, 20, 15, 5, 3, 4, True)
    _mouth(d, 15, 23, 'smile')
    d.rectangle([4, 21, 5, 21], fill=P['blush'])
    d.rectangle([25, 21, 26, 21], fill=P['blush'])
    d.arc([4, 17, 26, 30], 30, 150, fill=P['collar_edge'], width=4)
    d.arc([4, 16, 26, 29], 30, 150, fill=P['collar'], width=3)
    d.arc([5, 17, 25, 28], 35, 145, fill=P['stripe'], width=1)
    _rim(im)
    return outlined(im, P['outline'])
