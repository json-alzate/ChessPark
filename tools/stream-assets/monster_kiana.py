"""
Kiana como monstruo (PROTOTIPO, solo en el Laboratorio de la manada; el juego no lo usa). Ficha: `docs/personajes/kiana-monstruo.md`.

«Serenísima y tranquila»: una **criatura-cojín**, una almohada viva de pelo cobrizo, ancha y baja, con las cuatro esquinas
pellizcadas de un cojín, que anda sobre dos piecitos blancos. Nada de terrorífico: todo redondo, cuernitos romos, ojos ámbar
entrecerrados de dormilona y una sonrisa suave.

- **Su única exageración: el cuerpo de cojín**, largo y blandito (más ancho que alto, las esquinas en pico suave). Así se lee
  distinta del bolón de Nannukk (una bola) y del huevo alto de Zack.
- Pelaje de la husky: manto cobrizo en el lomo y la frente, **gorro redondo que deja la cara blanca y abierta** (con el pico
  cobrizo entre los ojos y las «cejas» blancas), ojos ámbar tranquilos, barriga y piecitos blancos, la cola clara enroscada
  contra el costado como una almohadilla.
- **Cuernitos romos curvados hacia delante**, como orejitas dobladas (crema, con su anillo: cuernos, no orejas).
- **Collar rosa antiguo al cuello** (`#c98a9c`, fino y con tachuelas, como el de sus fotos), visible en todas las poses.
- **Corre ligera y juguetona** (rebota en cada paso, la cola y los cuernos saltan) y **rebota al saltar** (se aplasta, sale
  disparada estirándose y cae redondita). Aúlla con calma (`howl`: el frente del cojín se levanta y la cara mira al cielo).
- Extra de su ficha: `dig` (su poder de estrella, «desentierra galletas»: la cara al suelo, tierra volando y una galleta que
  asoma con brillo) y `sleep` (echada y aplastada como una almohada, los ojos cerrados y la «z» del sueño).
- Talla L, la celda de la Kiana perra (58×47 en el pack): lienzo de 54×44 sin contorno.

    ./.venv/bin/python preview_monster_kiana.py     # hoja de poses, tallas y silueta en docs/local/

Piezas comunes en `monster_kit.py` (ojos de choque, galleta, estrellas, ondas, escombros). Determinista, como el resto.
"""
from PIL import ImageDraw

import monster_kit as kit
from monster_kit import CLEAR, ell as _ell, fluff as _fluff
from pixel import C, layer, outlined

# Rosa antiguo de la tabla de collares (README de personajes): el de sus fotos, fino y apagado.
COLLAR = '#c98a9c'

META = {'id': 'kiana-monstruo', 'name': 'Kiana', 'size': 'L', 'cell': (56, 46), 'collar': COLLAR,
        'notes': 'criatura-cojín cobriza, ancha y baja: cara blanca con gorro cobrizo, ojos ámbar dormilones, '
                 'cuernitos doblados hacia delante; collar rosa antiguo al cuello'}

W, H = 54, 44
GROUND = H - 1

P = dict(
    coat=C('#c47548'), coat_light=C('#dd9a6b'), coat_mid=C('#d08757'), coat_dark=C('#9a5332'), crease=C('#ad6340'),
    white=C('#f7f2ea'), white_shade=C('#ddd0c4'),
    tail=C('#e6bd98'), cream=C('#f1e6d2'), cream_shade=C('#cdb796'), horn_far=C('#b49c7a'), tooth=C('#fffdf6'),
    iris=C('#e0a03c'), iris_dark=C('#a86a1f'), pupil=C('#2a1810'), shine=C('#fffdf6'),
    mouth=C('#5e2a24'), blush=C('#f3ad94'),
    crumb=C('#8a5a2b'), crumb_light=C('#b9803f'),
    collar=C(COLLAR), collar_edge=C('#8c5363'), tag=C('#eef0f4'), tag_edge=C('#9aa0ad'),
    dirt=C('#8b6440'), debris=C('#a57a4f'), dust=C('#e8dccb'), wave=C('#9fb2cf'), zzz=C('#c9b6e8'),
    outline=C('#251917'), star=C('#ffe08a'),
)


def _cushion(d, x0, x1, top_back, top_front, bottom, c, r=7):
    """El cojín: un cuadrilátero de esquinas redondas (radio `r`) con el lado de arriba inclinado si `top_front` ≠ `top_back`
    (se levanta el frente al aullar, se baja al escarbar). Se pinta como la suma de un polígono interior y un disco."""
    pts = [(x0 + r, top_back + r), (x1 - r, top_front + r), (x1 - r, bottom - r), (x0 + r, bottom - r)]
    d.polygon(pts, fill=c)
    for i in range(4):
        d.line([pts[i], pts[(i + 1) % 4]], fill=c, width=2 * r + 1)
        _ell(d, pts[i][0], pts[i][1], r, r, c)


def _corners(d, x0, x1, top_back, top_front, bottom, c, k=2):
    """La esquina pellizcada del cojín: un piquito redondo hacia fuera arriba atrás (la de delante, junto a los cuernos, se leía
    como una tercera oreja; las de abajo, aplastadas por el peso, en el suelo parecerían patas)."""
    for x, y in ((x0 + 1, top_back + 1),):
        _ell(d, x, y, k, k, c)


def _horn(d, bx, by, lean, far):
    """Cuernito romo que sube y se dobla hacia delante (a la derecha), como una orejita doblada; con su borde y un anillo para
    que se lea como cuerno y no como oreja. `lean` lo echa atrás (−) o adelante (+)."""
    body = P['horn_far'] if far else P['cream']
    path = [(0, 0, 2), (0, -2, 2), (1, -4, 2), (2 + lean, -5, 1), (3 + lean, -5, 1), (4 + lean, -4, 1), (5 + lean, -3, 1)]
    for x, y, r in path:
        _ell(d, bx + x, by + y, r + 1, r + 1, P['outline'])
    for x, y, r in path:
        _ell(d, bx + x, by + y, r, r, body)
    if not far:
        d.line([(bx - 1, by - 2), (bx + 1, by - 2)], fill=P['coat_dark'])         # el anillo (oscuro: se ve a 1×)
        d.point([(bx, by - 4)], fill=P['tooth'])


def _tail(d, x, y, up):
    """La cola clara enroscada que asoma por detrás del cojín, como una almohadilla: un rizo esponjoso que sube y se vuelve
    hacia el lomo, clara por debajo (como la de la husky). `up` la levanta (menea)."""
    _ell(d, x, y - up, 5, 5, P['coat_dark'])
    _ell(d, x, y - up, 4, 4, P['tail'])
    _ell(d, x - 1, y + 2 - up, 2, 1, P['white'])          # clara por debajo
    d.point([(x - 2, y - 2 - up), (x - 1, y - 3 - up)], fill=P['white'])


def _leg(d, hip, top, x, bottom, far):
    """Piernecita corta y blanca del cojín al pie (gris claro la de atrás)."""
    if bottom - 3 <= top:
        return
    c = P['white_shade'] if far else P['white']
    d.line([(hip, top), (x, bottom - 3)], fill=P['outline'], width=6)
    d.line([(hip, top), (x, bottom - 3)], fill=c, width=4)


def _foot(d, x, bottom, far):
    """Piecito blanco y ancho (una zapatilla), con su borde para que se lea sobre la barriga blanca."""
    c = P['white_shade'] if far else P['white']
    d.rounded_rectangle([x - 5, bottom - 4, x + 5, bottom], radius=2, fill=P['outline'])
    d.rounded_rectangle([x - 4, bottom - 3, x + 4, bottom], radius=1, fill=c)
    d.point([(x + 1, bottom - 2), (x + 3, bottom - 2)], fill=P['white_shade'] if not far else P['horn_far'])


def _arm(d, shoulder, hand, far):
    """Bracito corto y cobrizo con una manopla blanca redonda (la patita blanca de la husky)."""
    mitt = P['white_shade'] if far else P['white']
    d.line([shoulder, hand], fill=P['outline'], width=6)
    d.line([shoulder, hand], fill=P['coat_dark'] if far else P['coat_mid'], width=4)
    hx, hy = hand
    _ell(d, hx, hy, 3, 3, P['outline'])
    _ell(d, hx, hy, 2, 2, mitt)
    if not far:
        d.point([(hx - 1, hy - 1)], fill=P['tooth'])


def _eye(d, x, y, state):
    """Ojo ámbar de 6×5 en (x, y). `sleepy` (su gesto: el párpado tapa la mitad de arriba, tranquila), `open` (curiosa, bien
    abierto), `closed` (contenta: arco hacia arriba), `sleep` (dormida: arco hacia abajo) o `gt` / `lt` (choque)."""
    if state == 'open':
        _ell(d, x + 3, y + 2, 3, 3, P['pupil'])
        _ell(d, x + 3, y + 2, 2, 2, P['iris'])
        d.rectangle([x + 2, y + 3, x + 4, y + 3], fill=P['iris_dark'])
        d.rectangle([x + 3, y + 1, x + 4, y + 2], fill=P['pupil'])
        d.point([(x + 2, y + 1)], fill=P['shine'])
    elif state == 'sleepy':
        # medio ojo ámbar bajo un párpado curvo y fino que cae por las puntas: tranquila, nunca de mal humor
        _ell(d, x + 3, y + 3, 2, 2, P['iris'])
        d.rectangle([x + 3, y + 3, x + 4, y + 4], fill=P['pupil'])
        d.point([(x + 2, y + 2)], fill=P['shine'])
        d.line([(x + 2, y + 5), (x + 4, y + 5)], fill=P['iris_dark'])
        d.rectangle([x, y, x + 6, y + 2], fill=P['white'])
        d.line([(x, y + 4), (x + 1, y + 2), (x + 2, y + 1), (x + 4, y + 1), (x + 5, y + 2), (x + 6, y + 4)], fill=P['outline'],
               width=1)
        d.point([(x + 1, y + 3), (x + 5, y + 3)], fill=P['outline'])
    elif state == 'closed':
        d.line([(x, y + 3), (x + 3, y), (x + 6, y + 3)], fill=P['outline'], width=2)
    elif state == 'sleep':
        d.line([(x, y + 1), (x + 3, y + 3), (x + 6, y + 1)], fill=P['outline'], width=2)
    else:
        kit.eye(d, P, x, y, 6, 4, state)


def _mouth(d, x, y, kind):
    """Boca pequeña bajo los ojos: `calm` (sonrisa suave), `smile` (abierta), `hurt` (ay), `sniff` (la «o» que husmea)."""
    if kind == 'smile':
        d.rectangle([x - 2, y, x + 2, y + 1], fill=P['mouth'])
        d.rectangle([x - 1, y + 2, x + 1, y + 2], fill=P['blush'])
    elif kind == 'hurt':
        d.line([(x - 3, y + 1), (x - 1, y), (x + 1, y + 1), (x + 3, y)], fill=P['mouth'])
    elif kind == 'sniff':
        d.rectangle([x - 1, y, x, y + 1], fill=P['mouth'])
    else:
        d.line([(x - 3, y), (x - 1, y + 1), (x + 1, y + 1), (x + 3, y)], fill=P['mouth'])


def _face(d, fx, fy, eyes, mouth):
    """La cara blanca y abierta con el gorro cobrizo redondo encima: el pico entre los ojos, las cejas blancas de la husky, los
    ojos ámbar, las mejillas y la boca."""
    _fluff(d, fx, fy + 1, 9, 6, P['white'], r=2, n=22)
    _ell(d, fx, fy - 6, 10, 3, P['coat'])                                       # el gorro redondo
    _ell(d, fx, fy - 3, 1, 2, P['coat'])                                        # la gotita cobriza entre los ojos
    d.rectangle([fx + 4, fy - 5, fx + 6, fy - 5], fill=P['white'])                # las cejas blancas
    d.rectangle([fx - 6, fy - 5, fx - 4, fy - 5], fill=P['white'])
    near = {'x': 'lt'}.get(eyes, eyes)
    far = {'x': 'gt'}.get(eyes, eyes)
    _eye(d, fx + 2, fy - 2, near)
    _eye(d, fx - 8, fy - 2, far)
    d.rectangle([fx - 8, fy + 3, fx - 7, fy + 3], fill=P['blush'])
    d.rectangle([fx + 7, fy + 3, fx + 8, fy + 3], fill=P['blush'])
    _mouth(d, fx, fy + 4, mouth)


def _howl_face(d, fx, fy):
    """Cara del aullido, con la receta de Nannukk y Zack: la cara blanca se inclina hacia el cielo, el gorro cobrizo queda
    atrás arriba, los ojos cerrados en diagonal y la boca en una «O» vertical en un lóbulo blanco que sube."""
    _fluff(d, fx + 1, fy, 8, 6, P['white'], r=2, n=22)
    _fluff(d, fx + 5, fy - 6, 4, 4, P['white'], r=2, n=16)
    _ell(d, fx - 5, fy - 5, 6, 3, P['coat'])
    d.line([(fx - 1, fy - 1), (fx + 1, fy - 3), (fx + 3, fy - 3)], fill=P['outline'], width=2)
    d.line([(fx - 7, fy + 2), (fx - 5, fy), (fx - 3, fy)], fill=P['outline'], width=2)
    d.rounded_rectangle([fx + 5, fy - 10, fx + 8, fy - 4], radius=1, fill=P['mouth'])
    d.rectangle([fx + 6, fy - 6, fx + 7, fy - 5], fill=P['blush'])
    d.rectangle([fx - 4, fy + 3, fx - 3, fy + 3], fill=P['blush'])


def _collar(d, cx, cy, half):
    """El collar rosa antiguo, fino, al cuello (bajo la cara), con tres tachuelas claras como en sus fotos."""
    box = [cx - half, cy - 8, cx + half, cy + 2]
    d.arc([box[0], box[1] + 1, box[2], box[3] + 1], 15, 165, fill=P['collar_edge'], width=4)
    d.arc(box, 15, 165, fill=P['collar'], width=3)
    for sx, sy in ((cx - half // 2, cy), (cx, cy + 1), (cx + half // 2, cy)):
        d.point([(sx, sy - 1)], fill=P['tag'])


def kiana(dy=0, squash=0, wide=0, tilt=0, feet=((20, 0, 0), (33, 0, 0)), arms=None, eyes='sleepy',
          mouth='calm', horn=0, tail=0, cookie=False, stars=False, waves=0, dirt=0, zzz=0, lying=False, face=(0, 0)):
    """Un cuadro. `feet` = (cadera, cuánto se adelanta, cuánto se levanta) del pie de atrás y del de adelante; `arms` = (mano
    lejana, mano cercana) en el lienzo (se suman a `dy`; la cercana puede ser None), o None. `squash` aplasta el cojín (+) o lo estira (−), `wide` lo
    ensancha, `tilt` inclina el lado de arriba (− levanta el frente, + lo baja). `lying` lo echa al suelo sin pies (dormida)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    x0, x1 = 8 - wide, 46 + wide
    bottom = (GROUND if lying else 38) + dy
    tb = 15 + dy + squash
    tf = tb + tilt
    fx, fy = x1 - 11 + face[0], tf + 11 + face[1]
    howl = mouth == 'howl'

    # pie y pierna de atrás
    if feet and not lying:
        hip, dx, lift = feet[0]
        _leg(d, hip, bottom - 2, hip + dx, GROUND - lift, True)
        _foot(d, hip + dx, GROUND - lift, True)
    # cuerno lejano, detrás
    _horn(d, fx + 4, tf + 1 - horn, -1 if howl else 0, True)
    if arms:
        _arm(d, (x1 - 4, fy + 6), (arms[0][0], arms[0][1] + dy), True)

    if not lying:
        _tail(d, x0 - 1 + wide, bottom - 12, tail)      # la cola, detrás: solo asoma el rizo

    # el cojín: sombra cobriza oscura, el manto, la luz del lomo y la barriga blanca
    _cushion(d, x0, x1, tb, tf, bottom, P['coat_dark'])
    _corners(d, x0, x1, tb, tf, bottom, P['coat_dark'], k=3)
    _cushion(d, x0 + 1, x1 - 1, tb, tf, bottom - 2, P['coat'])
    _corners(d, x0 + 1, x1 - 1, tb, tf, bottom - 1, P['coat'], k=2)
    # el lado de arriba se hunde un poco entre la esquina y los cuernos: cojín relleno, no pan de molde
    mx = (x0 + fx - 9) // 2 + 1
    _ell(d, mx, tb + (tf - tb) * (mx - x0) // (x1 - x0) - 2, 9, 3, CLEAR)
    # el ribete del cojín por arriba y la luz del lomo
    d.line([(x0 + 6, tb + 2), (x1 - 6, tf + 2)], fill=P['coat_light'])
    _ell(d, x0 + 10, tb + 5, 4, 1, P['coat_light'])
    # la barriga blanca, abajo
    _cushion(d, x0 + 3, x1 - 3, bottom - 7, bottom - 7, bottom - 1, P['white_shade'], r=4)
    _cushion(d, x0 + 4, x1 - 4, bottom - 7, bottom - 7, bottom - 3, P['white'], r=3)
    # el botón del cojín (capitoné) en el costado: un 3×3 liso con su brillo
    bx, by = mx, (tb + bottom - 7) // 2 + 1
    d.rectangle([bx - 1, by - 1, bx + 1, by + 1], fill=P['coat_dark'])
    d.point([(bx - 1, by - 1)], fill=P['coat_light'])

    # pie de delante antes de la cara: la cara y el collar tapan el arranque de la pierna (sin trazos bajo la boca)
    if feet and not lying:
        hip, dx, lift = feet[1]
        _leg(d, hip, bottom - 2, hip + dx, GROUND - lift, False)
        _foot(d, hip + dx, GROUND - lift, False)
    # el brazo de delante con la mano baja va detrás de la cara (si no, su borde cruza bajo la boca como otra boca)
    near = arms[1] if arms else None
    if near and near[1] + dy >= fy:
        _arm(d, (fx + 1, fy + 7), (near[0], near[1] + dy), False)

    if not howl:
        _horn(d, fx - 5, tf + 2 - horn, 0, False)
    else:
        _horn(d, fx - 7, tf + 3 - horn, -1, False)
    if howl:
        _howl_face(d, fx, fy)
    else:
        _face(d, fx, fy, eyes, mouth)

    # el brazo de delante con la mano alta, el collar (siempre encima) y la galleta
    if near and near[1] + dy < fy:
        _arm(d, (fx - 9, fy + 6), (near[0], near[1] + dy), False)
    _collar(d, fx - (1 if howl else 0), fy + 7, 10)
    if lying:                                           # dormida y enroscada: la cola delante, sobre la nariz (foto 2)
        _tail(d, x1 - 1, GROUND - 3, 0)
    if cookie:
        kit.cookie(im, P, near[0] + 2, near[1] + dy - 2)
        d = ImageDraw.Draw(im)
    if dirt:
        # la tierra que vuela hacia atrás por encima del lomo, y el montoncito escarbado delante
        kit.debris(d, P, ((3, 14), (1, 19), (6, 9), (11, 6)) if dirt == 1 else ((2, 8), (8, 4), (14, 2), (1, 13)))
        if dirt == 2:                                                               # ¡una galleta que asoma del montoncito!
            kit.cookie(im, P, 47, GROUND - 5)
            d = ImageDraw.Draw(im)
        _ell(d, 47, GROUND - 1, 5, 2, P['dirt'])
        d.point([(45, GROUND - 2), (49, GROUND - 2)], fill=P['debris'])
        if dirt == 2:
            kit.stars(d, P, ((50, 29),))
    if stars:
        kit.stars(d, P, ((10, 4), (40, 3)))
    out = _seal(outlined(im, P['outline']))
    if waves:
        kit.howl_waves(out, (1 + fx + 7, 1 + fy - 9), waves, P['wave'], r0=6, step=2, start=-110, end=-20)
        out = _seal(out)                                    # una onda puede cerrar un huequito contra el cuerno
    if zzz:
        _zzz(out, 1 + x0 + 16, 1 + tb - 4 - zzz)
    return out


def _zzz(out, x, y):
    """La «z» del sueño (sin contorno, encima): una grande y una pequeñita."""
    dw = ImageDraw.Draw(out)
    dw.line([(x, y), (x + 4, y), (x, y + 4), (x + 4, y + 4)], fill=P['zzz'])
    dw.line([(x + 6, y - 5), (x + 8, y - 5), (x + 6, y - 3), (x + 8, y - 3)], fill=P['zzz'])


def _seal(out):
    """Rellena con el contorno los huequitos transparentes encerrados (entre el cuerno doblado y la cabeza): a 1× se leerían
    como un agujero en el cuerpo."""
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
    """nombre -> (cuadros RGBA, fps): las cinco del contrato, `howl` y las extra de su ficha: `dig` (su poder) y `sleep`."""
    # Ligera y juguetona: rebota en cada paso (se aplasta al pisar y se estira en el aire), la cola y los cuernos saltan
    run = [
        kiana(dy=1, squash=1, wide=1, feet=((20, -6, 0), (33, 6, 0)), horn=-1, tail=2),
        kiana(dy=-3, squash=-1, feet=((20, -3, 4), (33, 1, 0)), eyes='open', mouth='smile', horn=1),
        kiana(dy=1, squash=1, wide=1, feet=((20, 5, 0), (33, -6, 0)), horn=-1, tail=2),
        kiana(dy=-3, squash=-1, feet=((20, 0, 0), (33, 4, 5)), eyes='open', mouth='smile', horn=1),
    ]
    # Rebota: se aplasta, sale disparada estirándose con los pies recogidos y cae redondita
    jump = [
        kiana(dy=2, squash=3, wide=2, feet=((20, -1, 0), (33, 1, 0))),
        kiana(dy=-6, squash=-1, feet=((22, 0, 8), (31, 0, 8)), arms=((48, 14), None), eyes='open', mouth='smile', horn=1,
              tail=2),
        kiana(dy=-4, feet=((20, -1, 5), (33, 1, 5)), arms=((49, 24), None), eyes='open', tail=1),
    ]
    hurt = [
        kiana(dy=2, squash=3, wide=1, eyes='x', mouth='hurt', stars=True),
        kiana(dy=1, squash=2, eyes='x', mouth='hurt', feet=((20, -1, 0), (33, 1, 0)), stars=True),
    ]
    # Quieta: tranquila, con los ojos entrecerrados, respira despacio con su galleta
    idle = [
        kiana(cookie=True, arms=((49, 35), (45, 36))),
        kiana(squash=1, cookie=True, arms=((49, 36), (45, 37)), tail=1),
    ]
    happy = [
        kiana(dy=-3, squash=-1, eyes='closed', mouth='smile', feet=((20, -1, 3), (33, 1, 3)), arms=((49, 15), None), horn=1,
              tail=3),
        kiana(squash=1, wide=1, eyes='closed', mouth='smile', arms=((49, 24), None), tail=1),
    ]
    # Aullido sereno: el frente del cojín se levanta y la cara mira al cielo
    howl = [
        kiana(tilt=-4, mouth='howl', face=(1, -1)),
        kiana(tilt=-7, mouth='howl', face=(2, 0), waves=1),
        kiana(tilt=-7, mouth='howl', face=(2, 0), waves=3),
    ]
    # Su poder: husmea el suelo con la cara abajo, escarba con las patitas, la tierra vuela por encima del lomo y ¡asoma una galleta!
    dig = [
        kiana(dy=1, tilt=10, face=(1, -4), mouth='sniff', feet=((20, -2, 0), (33, 2, 0)), arms=((48, 40), (42, 41)), tail=3, dirt=1),
        kiana(dy=1, tilt=10, face=(1, -4), eyes='closed', mouth='smile', feet=((20, -2, 0), (33, 2, 0)), arms=((47, 37), (41, 40)), tail=1,
              dirt=2),
    ]
    # Dormida: echada y aplastada como una almohada, sin pies, respira y sale la «z»
    sleep = [
        kiana(lying=True, squash=5, wide=1, eyes='sleep', zzz=1),
        kiana(lying=True, squash=6, wide=2, eyes='sleep', zzz=3),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'dig': (dig, 6), 'sleep': (sleep, 2)}


def portrait():
    """Retrato de 32×32: la cara blanca y abierta con el gorro cobrizo, los ojos ámbar tranquilos, los cuernitos doblados
    sobre la frente (no en las esquinas) y el collar rosa antiguo abajo."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    _horn(d, 18, 7, 0, True)
    _cushion(d, 1, 28, 7, 7, 29, P['coat_dark'], r=7)
    _cushion(d, 2, 27, 7, 7, 27, P['coat'], r=7)
    _horn(d, 9, 8, 0, False)
    _fluff(d, 15, 20, 10, 6, P['white'], r=2, n=22)
    _ell(d, 15, 13, 11, 3, P['coat'])
    _ell(d, 15, 16, 1, 2, P['coat'])
    d.rectangle([19, 15, 21, 15], fill=P['white'])
    d.rectangle([8, 15, 10, 15], fill=P['white'])
    _eye(d, 17, 17, 'sleepy')
    _eye(d, 7, 17, 'sleepy')
    d.rectangle([5, 22, 6, 22], fill=P['blush'])
    d.rectangle([24, 22, 25, 22], fill=P['blush'])
    _mouth(d, 15, 23, 'calm')
    d.arc([4, 18, 26, 30], 30, 150, fill=P['collar_edge'], width=3)
    d.arc([4, 17, 26, 29], 30, 150, fill=P['collar'], width=2)
    d.point([(10, 27), (20, 27)], fill=P['tag'])
    _ell(d, 15, 28, 1, 1, P['tag'])
    return outlined(im, P['outline'])
