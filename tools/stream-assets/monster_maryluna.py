"""
Maryluna como monstruo (PROTOTIPO, solo en el Laboratorio de la manada; el juego no lo usa). Ficha: `docs/personajes/maryluna-monstruo.md`.

«Pequeña, y destaca por sus orejas: oye muchísimo»: una **monstruita orejuda** diminuta que se tiene de pie, un frijolito crema de pelo
hirsuto con una cabeza redonda canela encima, las manitas al pecho y dos piecitos con zapatillas. Nada de terrorífico: todo redondo, ojos grandes y atentos, cejas y
flequillo de barbita crema, mejillas sonrosadas y una boquita pequeña (sin hocico: la cara es plana, como en toda la manada).

- **Su única exageración: las orejas gigantes**, casi tan grandes como ella, abiertas en «V». Como en sus fotos, **altas y en
  punta**, pero de monstruo: hojas largas que nacen estrechas y suben afilándose hasta una **punta roma** (no el triángulo ancho
  de zorro), canela con el dentro rosa claro y un pliegue. Son lo más alto de su silueta y **giran como antenas** según la pose (hacia atrás al correr,
  giradas al saltar, erguidas al escuchar, **pegadas a la cabeza** con el susto del trueno).
- El giro de monstruo: **dos cuernitos** romos entre las orejas (crema, con su anillo oscuro), más bajos que ellas.
- Pelaje de la perrita: crema hirsuto en el cuerpo, la cabeza y las orejas en canela, mechones sueltos. Sin lomo ni cola detrás:
  el cuerpo va debajo de la cabeza, como el de un bichito de pie, no el de un perrito sentado.
- **Collar fucsia** fino al cuello (`#e8338a`, el estándar de la tabla), con la pieza negra de la foto y la argolla plateada, en todas las poses.
- Corre **ligera** con las orejas hacia atrás; salta y **gira las orejas** en el aire. Aúlla con la cabeza atrás y la boca al cielo.
- Extra de su ficha: `listen` (su poder de estrella, «oído fino»: las orejas erguidas y giradas hacia lo que suena) y `scared` (los
  truenos: orejas pegadas y temblor; solo personalidad).
- Talla S, la celda de la Maryluna perra (41×34 en el pack, alto 33): lienzo de 37×31 sin contorno.

    ./.venv/bin/python preview_monster_maryluna.py     # hoja de poses, tallas y silueta en docs/local/

Piezas comunes en `monster_kit.py` (ojos de choque, estrellas, ondas, polvo). Determinista, como el resto.
"""
import math

from PIL import ImageDraw

import monster_kit as kit
from monster_kit import ell as _ell
from pixel import C, layer, outlined

# Fucsia de la tabla de collares (README de personajes): el estándar de Maryluna.
COLLAR = '#e8338a'

META = {'id': 'maryluna-monstruo', 'name': 'Maryluna', 'size': 'S', 'cell': (39, 33), 'collar': COLLAR,
        'notes': 'monstruita orejuda diminuta, crema hirsuta con la cabeza canela: orejas gigantes en V, altas y en punta '
                 'roma con el dentro rosa, que giran como antenas; '
                 'dos cuernitos, cejas y barbita crema; collar fucsia con su pieza negra al cuello'}

W, H = 37, 31
GROUND = H - 1

P = dict(
    coat=C('#d08a4b'), coat_light=C('#e4ad74'), coat_mid=C('#c27c40'), coat_dark=C('#9a5a2c'),
    ear_in=C('#e8908e'), ear_far_in=C('#bf6c6c'), ear_rib=C('#f8c4b6'), ear_rib_far=C('#d89488'), ear_tuft=C('#f7eedb'),
    leg_far=C('#73412a'),
    body=C('#efe3c8'), body_shade=C('#d3c09c'), fur=C('#fbf5e6'),
    cream=C('#f6ead2'), cream_shade=C('#cdb592'), tooth=C('#fffdf6'), horn_ring=C('#6e2f52'),
    pupil=C('#24170f'), shine=C('#fffdf6'), mouth=C('#5e2a24'), tongue=C('#ef8a8a'), blush=C('#f39a96'),
    collar=C(COLLAR), collar_edge=C('#981e5c'), collar_black=C('#2d2429'), tag=C('#dfe6f0'), tag_edge=C('#7f8ca2'),
    dust=C('#e8dccb'), debris=C('#a57a4f'), wave=C('#9fb2cf'), sound=C('#f6ecd4'), star=C('#ffe08a'),
    cloud=C('#b9c0cc'), cloud_dark=C('#8e97a6'), bolt=C('#ffd75e'),
    crumb=C('#8a5a2b'), crumb_light=C('#b9803f'),
    outline=C('#2a1c16'),
)

# Las orejas: ángulo (grados desde la vertical: − hacia atrás/izquierda, + hacia delante/derecha) de la de atrás y la de delante.
EARS = {
    'v': (-34, 32),          # altas y abiertas en «V» (de pie), como en las fotos
    'back': (-76, -24),      # hacia atrás (corre): echadas atrás, pero sin perder la «V»
    'turn': (-44, 56),       # giradas (en el aire)
    'up': (-26, 24),         # erguidas y más juntas (contenta)
    'listen': (-30, 12),     # escuchando: la de delante se gira hacia lo que suena
    'flat': (-112, 112),     # pegadas a la cabeza (el susto del trueno)
    'droop': (-100, 102),      # caídas a los lados (el golpe)
    'howl': (-74, -34),      # la cabeza atrás: las orejas se van con ella
}


def _ear(d, x, y, ang, length, far, w=3.4, curl=1):
    """Oreja gigante con la base en (x, y), inclinada `ang` grados desde la vertical. Como las de la Maryluna de las fotos, **alta y
    en punta**, pero de monstruo: una hoja larga que nace estrecha, se ensancha abajo y sube afilándose hasta una **punta roma**
    (2–3 px, nada de pico de zorro). Por dentro, un rosa claro que se lee contra el canela incluso a 1×, con un pliegue claro.
    El último cuarto se **curva `curl` px hacia fuera y abajo**, como la punta de una hoja que cae (en «V», la de atrás a su lado y
    la de delante al suyo): una punta de monstruo que ningún perro tiene (fenec, chihuahua y Eevee llevan la oreja recta), y
    echada atrás no sube a la fila 0."""
    a = math.radians(ang)
    ux, uy = math.sin(a), -math.cos(a)
    nx, ny = -uy, ux
    out = 1 if ux > 0 else -1        # el lado de la normal que baja

    def pt(t, s):
        s += out * curl * (max(t - 0.75, 0) / 0.27) ** 2
        return (round(x + ux * length * t + nx * s), round(y + uy * length * t + ny * s))

    prof = ((0, 0.55), (0.14, 0.8), (0.3, 1.0), (0.46, 1.0), (0.62, 0.84), (0.78, 0.6), (0.9, 0.42), (0.98, 0.3))
    outer = P['coat_mid'] if far else P['coat']
    d.polygon([pt(t, -w * s) for t, s in prof] + [pt(1.02, 0)] + [pt(t, w * s) for t, s in reversed(prof)],
              fill=outer, outline=P['coat_dark'])
    inner = ((0.16, 0.3), (0.3, 0.55), (0.48, 0.55), (0.66, 0.4), (0.82, 0.2))
    ins = P['ear_far_in'] if far else P['ear_in']
    # con su borde del mismo tono: sin él quedaban motas canela sueltas entre el dentro y el canto (a 2×, un «cuadriculado»)
    d.polygon([pt(t, -w * s) for t, s in inner] + [pt(0.88, 0)] + [pt(t, w * s) for t, s in reversed(inner)], fill=ins, outline=ins)
    d.line([pt(0.4, -w * 0.45), pt(0.4, w * 0.45)], fill=P['ear_rib_far'] if far else P['ear_rib'])   # un solo pliegue


def _horn(d, x, y, side=0, rim=False):
    """Cuernito romo (un nudo crema de 3 px, como los de Nannukk) con la base en (x, y) y su anillo berenjena (contrasta con el canela y el contorno, que el marrón oscuro se fundía con ellos); la puntita se abre
    hacia fuera (`side` −1 a la izquierda, +1 a la derecha): dos nudos separados, no dos orejitas de conejo."""
    if rim:     # con la oreja detrás (al correr): su propio contorno alrededor, para que no sea una mota dentro de la oreja
        d.point([(x + 2, y - 2), (x + 2, y - 3), (x - 2, y - 2), (x - 2, y - 3), (x + 1, y - 4), (x - 1, y - 4),
                 (x, y - 5), (x - side, y - 5)], fill=P['outline'])
    d.rectangle([x - 1, y - 1, x + 1, y], fill=P['horn_ring'])
    d.rectangle([x - 1, y - 3, x + 1, y - 2], fill=P['cream'])
    d.point([(x, y - 4)], fill=P['cream'])
    d.point([(x - side, y - 3)], fill=P['tooth'])
    d.point([(x + 1 if side < 0 else x - 1, y - 2)], fill=P['cream_shade'])


def _tufts(d, pts, c):
    """Mechones de pelo hirsuto: un piquito de 2 px en cada (x, y)."""
    for x, y in pts:
        d.point([(x, y), (x + 1, y + 1), (x - 1, y + 1)], fill=c)


def _eye(d, x, y, state):
    """Ojo grande y atento de 4×4 en (x, y): `open`, `wide` (el susto, la escucha: más alto), `closed` (contenta) o `gt`/`lt`."""
    if state in ('open', 'wide'):
        _ell(d, x + 2, y + 2, 2, 2 if state == 'open' else 3, P['pupil'])
        d.point([(x + 2, y + 1), (x + 3, y + 1)], fill=P['shine'])
        d.point([(x + 1, y + 3)], fill=P['shine'])
    elif state == 'closed':
        d.line([(x, y + 3), (x + 2, y + 1), (x + 4, y + 3)], fill=P['outline'], width=1)
        d.line([(x, y + 4), (x + 2, y + 2), (x + 4, y + 4)], fill=P['outline'], width=1)
    else:
        kit.eye(d, P, x, y, 5, 3, state)


def _face(d, hx, hy, eyes, mouth, brows):
    """La cara plana: ojos, cejas de pelo crema, mejillas, la boquita y el flequillo de barbita crema bajo la barbilla (sin hocico)."""
    _eye(d, hx + 1, hy - 2, {'x': 'lt'}.get(eyes, eyes))
    _eye(d, hx - 5, hy - 2, {'x': 'gt'}.get(eyes, eyes))
    for x in (hx - 5, hx + 1):                                                    # cejas de pelo crema
        if brows == 'worry':
            d.line([(x, hy - 3), (x + 2, hy - 4)] if x < hx else [(x + 1, hy - 4), (x + 3, hy - 3)], fill=P['cream'])
        elif brows == 'up':
            d.line([(x, hy - 4), (x + 1, hy - 5), (x + 2, hy - 5)], fill=P['cream'])
        else:
            d.line([(x + 1, hy - 4), (x + 3, hy - 4)], fill=P['cream'])
    d.point([(hx - 6, hy + 2), (hx + 6, hy + 2)], fill=P['blush'])
    mx, my = hx, hy + 3
    if mouth == 'smile':
        d.rectangle([mx - 1, my, mx + 1, my + 1], fill=P['mouth'])
        d.point([(mx, my + 1)], fill=P['tongue'])
    elif mouth == 'o':                                                            # la boquita redonda del susto
        d.rectangle([mx - 1, my, mx, my + 1], fill=P['mouth'])
    elif mouth == 'worry':
        d.line([(mx - 2, my + 1), (mx - 1, my), (mx, my + 1), (mx + 1, my)], fill=P['mouth'])
    else:                                                                         # `calm`: la sonrisita
        d.line([(mx - 1, my), (mx, my + 1), (mx + 1, my)], fill=P['mouth'])
    # la barbita: dos mechoncitos crema en las mejillas, por dentro del contorno (sin mancha de morro)
    d.point([(hx - 5, hy + 4), (hx - 4, hy + 5), (hx + 4, hy + 4), (hx + 3, hy + 5)], fill=P['cream'])


def _howl_face(d, hx, hy):
    """Cara del aullido (la receta de Nannukk, en pequeño): la cabeza atrás, la boca en «O» vertical hacia el cielo arriba a la
    derecha, los ojos cerrados en diagonal y la barbita alzada."""
    # un filo canela alrededor de la «O»: la oreja de delante pasa por ahí y su rosa tostado se comía la boca (a 1×, una mancha)
    d.rounded_rectangle([hx + 2, hy - 6, hx + 6, hy + 1], radius=1, fill=P['coat'])
    d.rounded_rectangle([hx + 3, hy - 5, hx + 5, hy], radius=1, fill=P['mouth'])
    d.point([(hx + 4, hy - 1)], fill=P['tongue'])
    d.line([(hx - 1, hy - 1), (hx + 1, hy - 3)], fill=P['outline'], width=1)
    d.line([(hx - 6, hy), (hx - 4, hy - 2)], fill=P['outline'], width=1)
    d.line([(hx - 1, hy - 5), (hx + 1, hy - 6)], fill=P['fur'])
    d.line([(hx - 6, hy - 3), (hx - 4, hy - 4)], fill=P['fur'])
    d.point([(hx + 2, hy + 2), (hx + 3, hy + 3)], fill=P['fur'])                                      # la barbita, alzada
    d.point([(hx - 6, hy + 2)], fill=P['blush'])


def _leg(d, hip, dx, lift, top, far):
    """Piernecita canela oscura (2 px) y la zapatilla crema de 6 px con su borde: bajo el cuerpo crema se leen tres bloques
    (cuerpo · piernas · zapatillas), no una masa crema."""
    x, b = hip + dx, GROUND - lift
    leg = P['leg_far'] if far else P['coat_dark']
    if b - 3 >= top:
        d.line([(hip, top), (x, b - 3)], fill=leg, width=2)
    d.rounded_rectangle([x - 3, b - 2, x + 2, b], radius=1, fill=leg)
    d.rectangle([x - 2, b - 1, x + 1, b], fill=P['cream_shade'] if far else P['cream'])


def _arm(d, shoulder, hand, far):
    """Bracito canela con la manopla crema redonda."""
    d.line([shoulder, hand], fill=P['coat_dark'], width=3)
    if not far:
        d.line([shoulder, hand], fill=P['coat'], width=1)
    hx, hy = hand
    _ell(d, hx, hy, 2, 2, P['coat_dark'])                         # aro canela oscuro también en la lejana: nada de mancha negra
    d.rectangle([hx - 1, hy - 1, hx + 1, hy + 1], fill=P['cream_shade'] if far else P['cream'])   # manopla redonda, no una cruz
    if not far:     # los deditos, en canela oscuro: sobre la barriga crema se lee la mano (crema sobre crema, a 1×, desaparecía)
        d.point([(hx - 1, hy + 1), (hx + 1, hy + 1)], fill=P['coat_dark'])


def _collar(d, cx, cy, half=5):
    """El collar fucsia al cuello, en arco bajo la barbita, con la pieza negra de la foto a un lado y la argolla plateada."""
    # fino, como en la foto: 1 px fucsia sobre 1 px de borde (antes una banda de 3 px)
    d.arc([cx - half, cy - 3, cx + half, cy + 1], 0, 180, fill=P['collar_edge'], width=2)
    d.arc([cx - half, cy - 4, cx + half, cy], 0, 180, fill=P['collar'], width=1)
    d.rectangle([cx - half + 1, cy - 2, cx - half + 2, cy - 1], fill=P['collar_black'])   # la pieza negra
    d.point([(cx + 1, cy + 1), (cx + 2, cy + 1)], fill=P['tag_edge'])
    d.point([(cx + 1, cy + 2)], fill=P['tag'])


def _cloud(d, x, y, flash):
    """La nubecita del trueno (el susto): gris, redonda, con un rayito amarillo debajo cuando `flash`."""
    _ell(d, x, y, 3, 2, P['cloud_dark'])
    _ell(d, x + 3, y - 1, 2, 2, P['cloud'])
    _ell(d, x - 1, y - 1, 2, 1, P['cloud'])
    if flash:
        d.line([(x + 1, y + 2), (x, y + 4), (x + 2, y + 4), (x + 1, y + 6)], fill=P['bolt'])


def maryluna(dy=0, lean=0, squash=0, feet=((15, 0, 0), (20, 0, 0)), arms=None, eyes='open', mouth='calm', brows='calm',
             ears='v', ear_len=13, head=(0, 0), shake=0, stars=False, waves=0, listen=0, tremble=0, cloud=0, sparkle=0, dust=()):
    """Un cuadro. `lean` adelanta todo el cuerpo; `squash` aplasta (+) o estira (−); `feet` = (cadera, adelanto, alto) del pie de
    atrás y del de adelante; `arms` = (mano lejana, mano cercana) en el lienzo (se suman a `dy`), o None; `ears` es la pose de las
    orejas (ver `EARS`) o un par de ángulos; `head` mueve la cabeza (el aullido); `shake` la sacude en x (el temblor)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    howl = mouth == 'howl'
    bx, by = 18 + lean + shake, 23 + dy + max(squash, 0)
    rx, ry = 5 + max(squash, 0), 4 - min(squash, 0) - max(squash, 0) // 2
    hx, hy = 19 + lean + shake + head[0], 15 + dy + head[1] + max(squash, 0)
    back, front = EARS[ears] if isinstance(ears, str) else ears
    body_bottom = by + ry - 1

    if cloud:
        _cloud(d, 5, 4, cloud > 1)

    # detrás: la pierna y el brazo de atrás y la oreja de atrás (sin cola: nada de lomo ni de cola de perro detrás)
    if feet:
        _leg(d, feet[0][0] + lean + shake, *feet[0][1:], body_bottom - 1, True)
    if arms:
        _arm(d, (bx - 2, by - 2), (arms[0][0] + shake, arms[0][1] + dy), True)
    _ear(d, hx - 5, hy - 3, back, ear_len, True)
    if howl:                    # aullando, la de delante se va detrás de la cabeza: la «O» queda limpia sobre la cara canela
        _ear(d, hx, hy - 3, front, ear_len, False)

    # el frijolito crema de pelo hirsuto, con su mancha canela en el lomo
    _ell(d, bx, by, rx, ry, P['body_shade'])
    _ell(d, bx, by - 1, rx - 1, ry - 1, P['body'])
    _tufts(d, [(bx - 3, by - 3)], P['body'])

    high = bool(arms and arms[1] and arms[1][1] + dy < hy + 4)
    if high:
        _arm(d, (bx + 3, by - 2), (arms[1][0] + shake, arms[1][1] + dy), False)
    # la cabeza redonda canela, con mechones crema en las mejillas y los dos cuernitos arriba
    _ell(d, hx, hy, 7, 6, P['coat_dark'])
    _ell(d, hx, hy, 6, 5, P['coat'])
    _ell(d, hx - 3, hy - 3, 2, 1, P['coat_light'])
    # echada atrás (corre), la oreja de delante nace 2 px más a la derecha: si no, el cuernito derecho quedaba dentro de la pala
    if not howl:
        _ear(d, hx + (6 if front < 0 else 5), hy - 3, front, ear_len, False)
    _horn(d, hx - 3, hy - 6, -1)                                 # los cuernitos, encima de la base de las orejas: siempre asoman
    _horn(d, hx + 3, hy - 6, 1, rim=front < 0 and not howl)
    if howl:
        _howl_face(d, hx, hy)
    else:
        _face(d, hx, hy, eyes, mouth, brows)

    # delante: la pierna, el brazo cercano y el collar (siempre encima: se ve en todas las poses)
    if feet:
        _leg(d, feet[1][0] + lean + shake, *feet[1][1:], body_bottom, False)
    if arms and arms[1] and not high:
        _arm(d, (bx + 3, by - 1), (arms[1][0] + shake, arms[1][1] + dy), False)
    _collar(d, hx - head[0] // 2, hy + 6 - head[1] // 2, 6 if howl else 5)   # al cuello, aunque la cabeza se eche atrás
    if stars:
        kit.stars(d, P, ((3, 12), (33, 15)))
    if sparkle:
        kit.stars(d, P, ((34, 2 + sparkle), (33, 20 - sparkle)))

    out = _seal(outlined(im, P['outline']))
    if dust:
        out = kit.dust(out, P, dust)
    if waves:
        kit.howl_waves(out, (1 + hx + 5, 1 + hy - 4), waves, P['wave'], r0=4, step=2, start=-80, end=-10)
        out = _seal(out)
    if listen:
        _listen_waves(out, listen)
        out = _seal(out)
    if tremble:
        _tremble(out, bx + 1, by + 1, tremble)
        out = _seal(out)
    return out


def _listen_waves(out, n):
    """Lo que oye su oído fino: arcos que llegan desde la derecha hacia la oreja de delante (sin contorno, encima)."""
    dw = ImageDraw.Draw(out)
    cx, cy = 30, 11
    for i in range(n):
        r = 3 + i * 2
        dw.arc([cx - r, cy - r, cx + r, cy + r], -40, 50, fill=P['wave'], width=1)   # el azul del `howl`: el crema se perdía


def _tremble(out, x, y, phase):
    """Las rayitas del temblor a los dos lados del cuerpo (sin contorno, encima)."""
    dw = ImageDraw.Draw(out)
    o = phase % 2
    for sx in (x - 11, x + 11):
        dw.line([(sx, y - 3 + o), (sx, y - 1 + o)], fill=P['sound'])
        dw.line([(sx + (1 if sx > x else -1), y + 1 - o), (sx + (1 if sx > x else -1), y + 3 - o)], fill=P['sound'])


def _seal(out):
    """Rellena con el contorno los huequitos transparentes encerrados (entre las orejas, los cuernitos y la cabeza): a 1× se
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
    """nombre -> (cuadros RGBA, fps): las cinco del contrato, `howl` y las extra de su ficha: `listen` (su poder) y `scared`."""
    # Corre ligera, con las orejas hacia atrás: pasitos rápidos, un botecito y las orejas que ondean
    run = [
        maryluna(lean=2, head=(1, 0), feet=((14, -5, 0), (19, 5, 0)), arms=((14, 23), (26, 24)), ears='back', ear_len=11,
                 dust=((6, GROUND, 1),)),
        maryluna(lean=1, dy=-2, squash=-1, head=(1, 0), feet=((15, -1, 2), (20, 1, 0)), arms=((15, 25), (24, 22)),
                 ears=(-80, -36), ear_len=11),
        maryluna(lean=2, head=(1, 0), feet=((14, 5, 0), (19, -5, 0)), arms=((13, 24), (26, 22)), ears='back', ear_len=11),
        maryluna(lean=1, dy=-2, squash=-1, head=(1, 0), feet=((15, 1, 0), (20, -1, 2)), arms=((15, 23), (25, 25)),
                 ears=(-80, -36), ear_len=11),
    ]
    # Salta ligera y gira las orejas en el aire
    jump = [
        maryluna(squash=1, feet=((15, -1, 0), (20, 1, 0)), arms=((12, 25), (25, 25)), ears=(-46, 46)),
        maryluna(dy=-3, squash=-1, feet=((15, 1, 2), (20, 1, 3)), arms=((11, 18), (28, 18)), eyes='wide', mouth='smile',
                 ears='turn', ear_len=11),
        maryluna(dy=-2, feet=((15, -1, 2), (20, 1, 3)), arms=((13, 22), (26, 21)), ears=(-54, 40), ear_len=11),
    ]
    hurt = [
        maryluna(lean=-1, squash=1, eyes='x', mouth='worry', brows='worry', ears='droop', ear_len=11, stars=True),
        maryluna(lean=-1, eyes='x', mouth='worry', brows='worry', ears=(-86, 88), ear_len=11, feet=((15, -1, 0), (20, 1, 0)), stars=True),
    ]
    # Quieta: atenta, con las orejas en «V» que se mueven un poquito (siempre escuchando)
    idle = [
        maryluna(arms=((14, 23), (22, 24))),
        maryluna(squash=1, arms=((14, 24), (22, 25)), ears=(-30, 36)),
    ]
    happy = [
        maryluna(dy=-2, squash=-1, eyes='closed', mouth='smile', brows='up', feet=((15, -1, 3), (20, 1, 3)),
                 arms=((10, 16), (29, 16)), ears=(-40, 38), ear_len=11),
        maryluna(squash=1, eyes='closed', mouth='smile', brows='up', arms=((11, 21), (27, 20)), ears='v'),
    ]
    # Aúlla como todos: la cabeza atrás, la boca al cielo
    howl = [
        maryluna(mouth='howl', head=(-2, -2), ears='howl', ear_len=9, arms=((14, 23), (22, 24))),
        maryluna(mouth='howl', head=(-3, -3), ears='howl', ear_len=9, arms=((14, 23), (22, 24)), waves=1),
        maryluna(mouth='howl', head=(-3, -3), ears=(-78, -38), ear_len=9, arms=((14, 23), (22, 24)), waves=3),
    ]
    # Su poder de estrella («oído fino»): las orejas erguidas, la de delante girada hacia lo que suena, y le llegan las ondas
    listen = [
        maryluna(eyes='wide', brows='up', mouth='o', ears='listen', ear_len=11, head=(1, 0), arms=((14, 23), (28, 18)), listen=2),
        maryluna(eyes='wide', brows='up', mouth='smile', ears=(-36, 14), ear_len=11, head=(1, 0), arms=((14, 23), (28, 19)),
                 listen=3, sparkle=1),
    ]
    # El trueno: las orejas pegadas a la cabeza, encogida, y tiembla (solo personalidad)
    scared = [
        maryluna(squash=1, shake=-1, eyes='wide', brows='worry', mouth='o', ears='flat', ear_len=7, arms=((13, 22), (23, 22)),
                 tremble=1, cloud=2),
        maryluna(squash=1, shake=1, eyes='wide', brows='worry', mouth='worry', ears=(-108, 108), ear_len=7,
                 arms=((13, 22), (23, 22)), tremble=2, cloud=1),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'listen': (listen, 4), 'scared': (scared, 10)}


def portrait():
    """Retrato de 32×32: la cabeza redonda canela con las orejas gigantes en «V», los dos cuernitos, las cejas y la barbita crema,
    y el collar fucsia abajo."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    hx, hy = 15, 18
    # metidas hacia dentro (antes tocaban las columnas 0 y 31): la punta curvada cabe con margen
    _ear(d, hx - 4, hy - 5, -36, 14, True, w=4)
    _ear(d, hx + 4, hy - 5, 34, 14, False, w=4)
    _ell(d, hx, hy, 9, 8, P['coat_dark'])
    _ell(d, hx, hy, 8, 7, P['coat'])
    _ell(d, hx - 4, hy - 4, 3, 1, P['coat_light'])
    _horn(d, hx - 3, hy - 8, -1)
    _horn(d, hx + 3, hy - 8, 1)
    _eye(d, hx + 1, hy - 3, 'open')
    _eye(d, hx - 6, hy - 3, 'open')
    d.line([(hx + 2, hy - 5), (hx + 4, hy - 5)], fill=P['cream'])
    d.line([(hx - 5, hy - 5), (hx - 3, hy - 5)], fill=P['cream'])
    d.point([(hx - 7, hy + 2), (hx - 6, hy + 2), (hx + 5, hy + 2), (hx + 6, hy + 2)], fill=P['blush'])
    d.line([(hx - 2, hy + 2), (hx - 1, hy + 3), (hx, hy + 3), (hx + 1, hy + 2)], fill=P['mouth'])
    d.point([(hx - 6, hy + 4), (hx - 5, hy + 5), (hx + 5, hy + 4), (hx + 4, hy + 5)], fill=P['cream'])
    _ell(d, hx, 28, 7, 2, P['body'])                                          # el pecho crema, bajo la cabeza
    d.arc([8, 20, 22, 27], 15, 165, fill=P['collar_edge'], width=3)           # el collar en arco bajo la barbilla (no una barra)
    d.arc([8, 19, 22, 26], 15, 165, fill=P['collar'], width=2)
    d.rectangle([10, 24, 11, 25], fill=P['collar_black'])
    d.point([(16, 27), (17, 27)], fill=P['tag_edge'])
    d.point([(16, 28)], fill=P['tag'])
    return _seal(outlined(im, P['outline']))
