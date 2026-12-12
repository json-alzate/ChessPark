"""
Luna como monstruo (PROTOTIPO, solo en el Laboratorio de la manada; el juego no lo usa). Ficha: `docs/personajes/luna-monstruo.md`.

«Una piraña feroz, pero chiquita»: una **monstruita-piraña con patas**, la más pequeña de la manada. Un solo cuerpo redondito y
ancho, beige como la chihuahua (cabeza y cuerpo son la misma pieza, como un pez: sin cuello y **sin hocico**; la cara es plana, en
el frente), con la carita canosa, dos ojos enormes, redondos y saltones, y dos piecitos con zapatillas. Feroz **de mentira**:

- **Su única exageración: la boca de piraña**, ancha de lado a lado de la cara, con **un solo dientito cuadrado** y romo
  (nada de colmillos ni dientes afilados) y el ceño fruncido. Es humor, no miedo: mejillas sonrosadas y ojos brillantes.
- Las orejas enormes y paradas de la chihuahua, **estrechas y con la punta roma** (no son las antenas gigantes de Maryluna) con el dentro salmón.
- El giro de monstruo: **dos cuernitos** romos entre las orejas (crema, con su anillo oscuro) y una **aleta de piraña** chiquita y
  baja detrás (en horizontal: nada de cola de perro alzada).
- **Collar rosado suave** (`#ea9ec4`, el estándar de la tabla) en arco bajo la boca, con su argolla plateada, en todas las poses.
- Corre con **pasitos muy cortos y muy seguidos** (ligera y rápida) como un **pececito con patas**: el cuerpo en alto sobre las
  piernecitas, el talle estrecho con escamitas, la mandíbula más adelantada y la cola que coletea en cada cuadro; aúlla con la
  cabeza atrás y la boca en «O» al cielo.
- Extra de su ficha: `bite` (el mordisco de piraña, su poder de estrella: aquí, simpático, a una galleta).
- Ya no está (murió de vejez): se dibuja como los demás, con ternura y sin ninguna imagen dura.
- Talla S, la celda de la Luna perra (38×32 en el pack, alto 31): lienzo de 34×29 sin contorno.

    ./.venv/bin/python preview_monster_luna.py     # hoja de poses, tallas y silueta en docs/local/

Piezas comunes en `monster_kit.py` (ojos de choque, estrellas, ondas, polvo). Determinista, como el resto.
"""
import math

from PIL import ImageDraw

import monster_kit as kit
from monster_kit import ell as _ell
from pixel import C, layer, outlined

# Rosado suave de la tabla de collares (README de personajes): el estándar de Luna.
COLLAR = '#ea9ec4'

META = {'id': 'luna-monstruo', 'name': 'Luna', 'size': 'S', 'cell': (36, 31), 'collar': COLLAR,
        'notes': 'monstruita-piraña con patas, la más pequeña: cuerpo redondo beige sin cuello, carita canosa, ojos saltones, '
                 'boca ancha de piraña con un solo dientito cuadrado, orejas paradas, dos cuernitos y una aletita; '
                 'collar rosado suave'}

W, H = 34, 29
GROUND = H - 1

P = dict(
    coat=C('#d9a465'), coat_light=C('#ecc38c'), coat_mid=C('#c08a4f'), coat_dark=C('#9c6a37'),
    belly=C('#f0d6aa'), face=C('#ecdcc2'), ear_in=C('#d99a76'), ear_far_in=C('#b97f5e'), leg_far=C('#7c512b'),
    fin=C('#c99258'), fin_dark=C('#9c6a37'),
    cream=C('#f6ead2'), cream_shade=C('#cdb592'), tooth=C('#fffdf6'), horn_ring=C('#6b4128'),
    pupil=C('#22160f'), shine=C('#fffdf6'), mouth=C('#5e2a24'), tongue=C('#ef8a8a'), blush=C('#f2928c'),
    brow=C('#5a3420'),
    collar=C(COLLAR), collar_edge=C('#b8638e'), tag=C('#dfe6f0'), tag_edge=C('#7f8ca2'),
    dust=C('#e8dccb'), debris=C('#a57a4f'), wave=C('#9fb2cf'), star=C('#ffe08a'),
    crumb=C('#7a4a22'), crumb_light=C('#f0c070'),
    outline=C('#2a1c16'),
)


def _ear(d, x, y, ang, length, far, w=2.7):
    """Oreja parada de chihuahua, corta y ancha, con la base en (x, y) inclinada `ang` grados (− izquierda, + derecha): beige
    con borde, el dentro salmón y la punta redonda (nada afilado)."""
    a = math.radians(ang)
    ux, uy = math.sin(a), -math.cos(a)
    nx, ny = -uy, ux

    def pt(t, s):
        return (round(x + ux * length * t + nx * s), round(y + uy * length * t + ny * s))

    outer = P['coat_mid'] if far else P['coat']
    d.polygon([pt(0, -w), pt(0.5, -w * 0.8), pt(0.9, -1.2), pt(0.9, 1.2), pt(0.5, w * 0.8), pt(0, w)],
              fill=outer, outline=P['coat_dark'])
    tx, ty = pt(0.9, 0)
    _ell(d, tx, ty, 1, 1, P['coat_dark'])                                  # la punta roma (nada afilado)
    d.point([(tx, ty)], fill=outer)
    d.polygon([pt(0.15, -w + 1.5), pt(0.5, -w * 0.9 + 1.4), pt(0.78, 0), pt(0.5, w * 0.9 - 1.4), pt(0.15, w - 1.5)],
              fill=P['ear_far_in'] if far else P['ear_in'])


def _horn(d, x, y, side=0):
    """Cuernito romo (un nudo crema de 3 px) con la base en (x, y) y su anillo oscuro; la puntita se abre hacia fuera."""
    d.rectangle([x - 1, y - 1, x + 1, y], fill=P['horn_ring'])
    d.rectangle([x - 1, y - 3, x + 1, y - 2], fill=P['cream'])
    d.point([(x, y - 4)], fill=P['cream'])
    d.point([(x - side, y - 3)], fill=P['tooth'])


def _eye(d, x, y, state):
    """Ojo enorme y saltón de 5×5 en (x, y), con un aro canoso: `open`, `closed` (contenta), `x` (el golpe) o `gt`/`lt`."""
    if state == 'open':
        _ell(d, x + 2, y + 2, 3, 3, P['face'])
        _ell(d, x + 2, y + 2, 2, 2, P['pupil'])
        d.point([(x + 2, y + 1), (x + 3, y + 1)], fill=P['shine'])
        d.point([(x + 1, y + 3)], fill=P['shine'])
    elif state == 'closed':
        d.line([(x, y + 3), (x + 2, y + 1), (x + 4, y + 3)], fill=P['outline'], width=1)
        d.line([(x, y + 4), (x + 2, y + 2), (x + 4, y + 4)], fill=P['outline'], width=1)
    elif state == 'x':                                   # pulido 3: el golpe, una X real de 3×3 (las «≡» decían «dormida»)
        _ell(d, x + 2, y + 2, 2, 2, P['face'])
        d.point([(x + 1, y + 1), (x + 3, y + 1), (x + 2, y + 2), (x + 1, y + 3), (x + 3, y + 3)], fill=P['outline'])
    else:
        kit.eye(d, P, x, y, 5, 3, state)


def _jaw(d, hx, my, drop=0, ahead=0):
    """La mandíbula de abajo de piraña, **adelantada** (prognata simpática): asoma 2 px por delante del contorno del cuerpo
    (`ahead` la saca más, de perfil al correr), canosa, con la puntita subida. Es la pista de pez que más la aleja del hámster."""
    y, a = my + 2 + drop, ahead
    d.polygon([(hx - 2, y), (hx + 6 + a, y), (hx + 8 + a, y - 2), (hx + 9 + a, y - 2), (hx + 9 + a, y), (hx + 7 + a, y + 1),
               (hx - 1, y + 1)], fill=P['face'])
    d.line([(hx, y + 1), (hx + 7 + a, y + 1)], fill=P['cream_shade'])


def _tooth(d, hx, my, ahead=0):
    """El único dientito, cuadrado y romo (2×2), en la punta de la mandíbula adelantada: sale de abajo, por delante del labio."""
    d.rectangle([hx + 6 + ahead, my - 1, hx + 7 + ahead, my], fill=P['tooth'])


def _mouth(d, hx, my, mouth, jaw=0):
    """La boca de piraña, ancha de lado a lado de la cara, con la mandíbula de abajo adelantada y un solo dientito cuadrado y
    romo (2×2) en la punta, sin colmillos."""
    if mouth == 'grr':                                   # feroz de mentira: la boca apretada y la mandíbula por delante
        _jaw(d, hx, my, ahead=jaw)
        d.rectangle([hx - 3, my, hx + 5 + max(jaw, 1), my + 1], fill=P['mouth'])
        d.point([(hx - 4, my - 1)], fill=P['mouth'])
        _tooth(d, hx, my, jaw)
    elif mouth == 'smile':                               # la sonrisa ancha abierta, con la lengua
        _jaw(d, hx, my)
        d.rectangle([hx - 3, my, hx + 6, my + 1], fill=P['mouth'])
        d.point([(hx - 4, my - 1)], fill=P['mouth'])
        d.rectangle([hx - 1, my + 1, hx + 2, my + 1], fill=P['tongue'])
        _tooth(d, hx, my)
    elif mouth == 'open':                                # el mordisco: la mandíbula baja, la boca muy abierta
        _jaw(d, hx, my, drop=1)
        d.rounded_rectangle([hx - 3, my - 1, hx + 6, my + 2], radius=1, fill=P['mouth'])
        d.rectangle([hx - 2, my + 1, hx + 2, my + 2], fill=P['tongue'])
        d.rectangle([hx + 6, my + 1, hx + 7, my + 2], fill=P['tooth'])
    elif mouth == 'chomp':                               # ñam: la boca cerrada en sonrisa, los cachetes llenos
        _jaw(d, hx, my, drop=-1)
        d.line([(hx - 3, my), (hx - 2, my + 1), (hx + 6, my + 1)], fill=P['mouth'])
        d.rectangle([hx + 6, my, hx + 7, my], fill=P['tooth'])
    else:                                                # `worry`: la boca ondulada (el golpe)
        _jaw(d, hx, my)
        d.line([(hx - 3, my + 1), (hx - 2, my), (hx, my + 1), (hx + 2, my), (hx + 4, my + 1), (hx + 6, my + 1)],
               fill=P['mouth'])
        d.rectangle([hx + 6, my, hx + 7, my], fill=P['tooth'])


def _face(d, hx, hy, eyes, mouth, brows, jaw=0):
    """La cara plana en el frente del cuerpo: el antifaz canoso, los ojos saltones, el ceño, las mejillas y la boca."""
    _ell(d, hx + 1, hy, 6, 4, P['face'])
    _eye(d, hx + 2, hy - 3, eyes)
    _eye(d, hx - 4, hy - 3, eyes)
    if brows == 'grr':                                   # el ceño fruncido: corta la esquina de dentro de cada ojo (se lee a 1×)
        d.line([(hx - 5, hy - 5), (hx - 1, hy - 3)], fill=P['brow'])
        d.line([(hx + 3, hy - 3), (hx + 7, hy - 5)], fill=P['brow'])
    elif brows == 'worry':
        d.line([(hx - 4, hy - 4), (hx - 2, hy - 5)], fill=P['brow'])
        d.line([(hx + 4, hy - 5), (hx + 6, hy - 4)], fill=P['brow'])
    elif brows == 'up':
        d.line([(hx - 4, hy - 5), (hx - 2, hy - 6)], fill=P['brow'])
        d.line([(hx + 4, hy - 6), (hx + 6, hy - 5)], fill=P['brow'])
    d.point([(hx - 5, hy + 2), (hx + 7, hy + 2)], fill=P['blush'])
    _mouth(d, hx, hy + 3, mouth, jaw)


def _howl_face(d, hx, hy):
    """Cara del aullido: los ojos cerrados en diagonal y la boca en «O» vertical hacia el cielo, arriba a la derecha."""
    _ell(d, hx + 1, hy, 6, 4, P['face'])
    d.rounded_rectangle([hx + 3, hy - 4, hx + 6, hy + 1], radius=1, fill=P['mouth'])
    d.point([(hx + 4, hy), (hx + 5, hy)], fill=P['tongue'])
    d.line([(hx - 1, hy - 1), (hx + 1, hy - 3)], fill=P['outline'])
    d.line([(hx - 5, hy), (hx - 3, hy - 2)], fill=P['outline'])
    d.point([(hx - 5, hy + 2)], fill=P['blush'])


def _leg(d, hip, dx, lift, top, far):
    """Piernecita corta (2 px) y la zapatilla crema con su borde: tres bloques bajo el cuerpo (cuerpo · piernas · zapatillas)."""
    x, b = hip + dx, GROUND - lift
    leg = P['leg_far'] if far else P['coat_dark']
    if b - 3 >= top:
        d.line([(hip, top), (x, b - 3)], fill=leg, width=2)
    d.rounded_rectangle([x - 3, b - 2, x + 2, b], radius=1, fill=leg)
    d.rectangle([x - 2, b - 1, x + 1, b], fill=P['cream_shade'] if far else P['cream'])


def _arm(d, shoulder, hand, far):
    """Bracito beige con la manopla crema redonda y su aro (también en la lejana: nada de mancha negra)."""
    d.line([shoulder, hand], fill=P['coat_dark'], width=3)
    if not far:
        d.line([shoulder, hand], fill=P['coat'], width=1)
    hx, hy = hand
    _ell(d, hx, hy, 2, 2, P['coat_dark'])
    d.rectangle([hx - 1, hy - 1, hx + 1, hy + 1], fill=P['cream_shade'] if far else P['cream'])


def _fin(d, x, y, flap, tilt=0, big=0):
    """La aletita de piraña, baja y en horizontal detrás del cuerpo: una cola de pez en «V» con dos lóbulos redondos (nada de
    cola de perro alzada); `flap` la abre un poco más, `big` la alarga y ahonda la horquilla, y `tilt` la ondea (− las puntas
    suben, + bajan: en la carrera cambia en cada cuadro, como un pez que coletea)."""
    t, tip = tilt, x - 5 - big
    notch = (x - 1 - big, y + t // 2)
    d.polygon([(x + 3, y - 1), (tip + 2, y - 4 - flap + t), (tip, y - 4 - flap + t), notch, (tip, y + 4 + flap + t),
               (tip + 2, y + 5 + flap + t), (x + 3, y + 1)], fill=P['fin'], outline=P['fin_dark'])
    d.line([(x + 1, y), notch], fill=P['fin_dark'])
    if flap or big:                                      # abierta: se le ven los radios (a 1× dice «aleta de pez»)
        d.line([(x, y - 1), (tip + 2, y - 3 - flap + t)], fill=P['fin_dark'])
        d.line([(x, y + 1), (tip + 2, y + 3 + flap + t)], fill=P['fin_dark'])


def _collar(d, cx, cy, half=6, seam=True):
    """El collar rosado suave al cuello: un arco fino pegado bajo la mandíbula que sube por detrás de la mejilla (como si
    rodeara la cabeza), no una faja en la panza; la argolla plateada cuelga en el medio."""
    d.arc([cx - half, cy - 3, cx + half, cy + 1], 30, 168, fill=P['collar_edge'], width=2)
    d.arc([cx - half, cy - 4, cx + half, cy], 30, 168, fill=P['collar'], width=2)
    # pulido 3: una costura continua de 1 px (crema sombreado) entre la mandíbula y el collar; sin ella, a 1× el rosa pegado a
    # la boca se leía como una lengua
    if seam:                                             # en el mordisco, la boca abierta ya hace de borde
        d.arc([cx - half, cy - 6, cx + half, cy - 2], 30, 168, fill=P['cream_shade'], width=1)
    d.point([(cx, cy + 1), (cx + 1, cy + 1)], fill=P['tag_edge'])
    d.point([(cx, cy + 2)], fill=P['tag'])


def _cookie(d, x, y, bitten):
    """Galletita redonda (3 px de radio) con chispas; `bitten` le quita un mordisco del lado de la boca."""
    _ell(d, x, y, 3, 3, P['crumb_light'])
    d.point([(x - 1, y - 1), (x + 1, y + 1), (x - 1, y + 2)], fill=P['crumb'])
    if bitten:
        _ell(d, x - 3, y - 1, 1, 2, (0, 0, 0, 0))


def luna(dy=0, lean=0, squash=0, feet=((14, -1, 0), (20, 1, 0)), arms=((10, 24), (28, 24)), eyes='open', mouth='grr',
         brows='grr', ears=(-42, 40), ear_len=9, head=(0, 0), fin=0, tail=0, big=0, swim=False, jaw=0, rise=0, stars=False,
         waves=0, cookie=None, crumbs=False, sparkle=0, dust=()):
    """Un cuadro. `lean` adelanta todo el cuerpo; `squash` aplasta (+) o estira (−); `feet` = (cadera, adelanto, alto) del pie
    de atrás y del de adelante; `arms` = (mano lejana, mano cercana) en el lienzo (se suman a `dy`); `ears` = ángulos de la
    oreja de atrás y la de delante; `head` mueve la cara, las orejas y los cuernitos (el aullido); `cookie` = (x, y, mordida).
    De la carrera: `rise` sube el cuerpo sobre las piernecitas (los pies siguen en el suelo), `swim` estrecha el talle en un
    pedúnculo de pez con escamitas, `jaw` adelanta la mandíbula de abajo (y el dientito) esos px de más, `big` alarga la cola
    y `tail` la ondea."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    bx, by = 16 + lean, 17 + dy + max(squash, 0) - rise
    rx, ry = 10 + max(squash, 0), 7 - min(squash, 0) - max(squash, 0)
    hx, hy = bx + 4 + head[0], by - 3 + head[1]
    body_bottom = by + ry

    # detrás: la aletita, la pierna y el brazo de atrás, la oreja de atrás
    _fin(d, max(bx - rx, 6), by + 1, fin, tail, big)
    if feet:
        _leg(d, feet[0][0] + lean, *feet[0][1:], body_bottom - 1, True)
    if arms:
        _arm(d, (bx - 4, by + 3), (arms[0][0] + lean, arms[0][1] + dy), True)
    _ear(d, hx - 4, hy - 4, ears[0], ear_len, True)

    high = bool(arms and arms[1] and arms[1][1] + dy < by)
    if high:                                             # la mano en alto asoma por detrás: el brazo no cruza la cara
        _arm(d, (bx + 7, by), (arms[1][0] + lean, arms[1][1] + dy), False)

    # el cuerpo de piraña: una sola pieza redonda por delante (la cabeza) que se afina hacia la cola, como un pez (sin cuello);
    # el talle fino deja aire arriba y abajo de la aletita: la silueta dice «pez», no «bola»
    for k, c in ((0, P['coat_dark']), (1, P['coat'])):
        _ell(d, bx + 2, by, rx - 2 - k, ry - k, c)
        if swim:                                         # al correr: el talle se estrecha en un pedúnculo de pez
            d.polygon([(bx - 1, by - ry + 1 + k), (bx - 5, by - ry + 4 + k), (bx - rx + 1 + k, by - 1 + k),
                       (bx - rx + 1 + k, by + 1 - k), (bx - 5, by + ry - 3 - k), (bx - 1, by + ry - 1 - k)], fill=c)
        else:
            d.polygon([(bx - 1, by - ry + 1 + k), (bx - rx + 1 + k, by - 1 + k), (bx - rx + 1 + k, by + 1 - k),
                       (bx - 1, by + ry - 1 - k)], fill=c)
    _ell(d, bx - 4, by - ry + 3, 3, 1, P['coat_light'])
    if swim:                                             # escamitas en el talle (dicen «pez» a 2×, sin tocar la silueta)
        for sx, sy in ((bx - 2, by - 2), (bx - 2, by + 2), (bx - 5, by)):
            d.line([(sx - 1, sy), (sx, sy + 1), (sx + 1, sy)], fill=P['coat_mid'])
    _ell(d, bx + 2, by + ry - 3, 6, 2, P['belly'])
    _ear(d, hx + 5, hy - 4, ears[1], ear_len, False)
    _horn(d, hx - 1, hy - 6, -1)
    _horn(d, hx + 3, hy - 6, 1)
    if mouth == 'howl':
        _howl_face(d, hx, hy)
    else:
        _face(d, hx, hy, eyes, mouth, brows, jaw)

    # delante: la pierna, el brazo cercano, la galleta y el collar (siempre encima: se ve en todas las poses)
    if feet:
        _leg(d, feet[1][0] + lean, *feet[1][1:], body_bottom, False)
    if cookie:
        _cookie(d, *cookie)
    if arms and arms[1] and not high:
        _arm(d, (bx + 8, by + 4), (arms[1][0] + lean, arms[1][1] + dy), False)
    _collar(d, hx + 1 - head[0] - head[0] // 2, min(by + 5, body_bottom - 2), half=6,
            seam=mouth not in ('open', 'chomp'))
    if crumbs:
        kit.debris(d, P, ((29, 14 + dy), (31, 18 + dy)))
    if stars:
        kit.stars(d, P, ((3, 7), (30, 6)))
    if sparkle:
        kit.stars(d, P, ((30, 3 + sparkle), (3, 9 - sparkle)))

    out = _seal(outlined(im, P['outline']))
    if dust:
        out = kit.dust(out, P, dust)
    if waves:
        kit.howl_waves(out, (1 + hx + 6, 1 + hy - 4), waves, P['wave'], r0=3, step=2, start=-80, end=-10)
        out = _seal(out)
    return out


def _seal(out):
    """Rellena con el contorno los huequitos transparentes encerrados (entre las orejas, los cuernitos y el cuerpo): a 1× se
    leerían como un agujero."""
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
    """nombre -> (cuadros RGBA, fps): las cinco del contrato, `howl` y la extra de su ficha: `bite` (su poder: el mordisco)."""
    # Pasitos muy cortos y muy seguidos (12 fps, adelanto de solo ±2) de **pececito con patas**: el cuerpo en alto sobre las
    # piernecitas (se ve el hueco bajo la panza), el talle estrecho con escamitas, la mandíbula bien adelantada de perfil y la cola
    # de pez que coletea (arriba, al medio abierta, abajo, al medio cerrada); el bote lo dan las piernas (`rise`)
    R = dict(lean=1, swim=True, jaw=2, big=1, ear_len=8)  # orejas a 8: con 9 tocarían la fila 0 al botar
    run = [
        luna(**R, rise=2, feet=((14, -2, 0), (20, 2, 0)), arms=((15, 22), (28, 25)), ears=(-44, 40), tail=-1,
             dust=((4, GROUND, 1),)),
        luna(**R, rise=3, feet=((14, -1, 2), (20, 1, 0)), arms=((15, 21), (28, 24)), ears=(-56, 44), fin=1),
        luna(**R, rise=2, feet=((14, 2, 0), (20, -2, 0)), arms=((15, 22), (29, 22)), ears=(-50, 36), tail=1),
        luna(**R, rise=3, feet=((14, 1, 0), (20, -1, 2)), arms=((15, 21), (28, 23)), ears=(-56, 44)),
    ]
    # Pulido 2: todas las poses son el mismo **pececito con patas** que corre (antes solo `run`): el talle estrecho con escamitas
    # (`swim`), la cola en horquilla que ondea (`tail`) y, de pie, el hueco bajo la panza (`rise`); así ninguna pose se confunde
    # con la silueta de otro monstruo (≤ 0,70 contra la misma pose de todos, con prueba)
    F = dict(swim=True)
    J = dict(F, ear_len=8)                               # en el aire, las orejas a 8: con 9 tocarían la fila 0
    jump = [                                             # se agacha (las manitas atrás), sube estirada, cae
        luna(**J, squash=1, rise=3, lean=1, feet=((14, 2, 0), (20, 2, 0)), arms=((15, 21), (27, 27)), ears=(-30, 30),
             tail=1, fin=1),
        luna(**J, dy=-2, lean=-1, squash=-1, feet=((14, -1, 4), (20, 2, 5)), arms=((16, 14), (31, 24)), mouth='smile',
             brows='up', ears=(-36, 34), tail=2),
        luna(**J, dy=-3, feet=((14, 2, 3), (20, -2, 2)), arms=((16, 21), (28, 25)), ears=(-48, 46), tail=2),
    ]
    # El golpe: da un respingo sobre las patitas (en alto, las manitas sueltas), las orejas gachas y la cola tiesa abajo
    hurt = [
        luna(**F, lean=-1, rise=3, eyes='x', mouth='worry', brows='worry', ears=(-70, 64), stars=True, tail=2,
             feet=((14, -1, 0), (20, -2, 0)), arms=((12, 18), (31, 15))),
        luna(**F, lean=-2, squash=-1, rise=3, eyes='x', mouth='worry', brows='worry', ears=(-64, 60), stars=True, tail=2,
             feet=((14, 1, 0), (20, 0, 0)), arms=((10, 15), (30, 19))),
    ]
    # Quieta: las manitas recogidas y la cola de pez que ondea despacio
    idle = [
        luna(**F, lean=1, tail=-1, feet=((14, 2, 0), (20, -1, 0)), arms=((16, 23), (26, 27)), ears=(-54, 29)),
        luna(**F, lean=1, tail=1, fin=1, feet=((14, 2, 0), (20, -1, 0)), arms=((16, 24), (26, 26)), ears=(-56, 31)),
    ]
    # Contenta: brinca con las dos manitas arriba (¡yupi!) y la cola coleteando
    happy = [
        luna(**J, dy=-2, lean=1, squash=1, eyes='closed', mouth='smile', brows='up', feet=((14, -1, 3), (20, 1, 2)),
             arms=((14, 10), (28, 12)), ears=(-38, 35), tail=1, fin=1),
        luna(**J, lean=1, rise=2, eyes='closed', mouth='smile', brows='up', feet=((14, -1, 0), (20, 2, 0)),
             arms=((16, 16), (29, 9)), ears=(-38, 35), tail=2, fin=1),
    ]
    # Aúlla como todos (y más con la manada junta): la cabeza atrás, la boca en «O» al cielo, y se echa hacia atrás
    howl = [
        luna(**F, big=1, lean=1, mouth='howl', head=(-1, -2), ear_len=6, ears=(-64, -6), squash=-1,
             feet=((14, 1, 0), (20, -2, 0)), arms=((6, 21), (29, 25))),
        luna(**F, lean=-1, rise=1, mouth='howl', head=(-2, -2), ear_len=6, ears=(-70, -16), squash=-1, waves=1, fin=2,
             feet=((14, 1, 0), (20, -2, 0)), arms=((8, 22), (31, 26))),
        luna(**F, lean=-2, rise=1, mouth='howl', head=(-2, -2), ear_len=6, ears=(-72, -20), squash=-1, waves=3, fin=1,
             feet=((14, 2, 0), (20, -2, 0)), arms=((6, 24), (31, 23))),
    ]
    # Su poder de estrella (el mordisco de piraña), simpático: abre la boca enorme ante una galletita… y ¡ñam!
    bite = [
        luna(lean=-2, mouth='open', brows='grr', arms=((8, 24), (28, 25)), cookie=(29, 18, False), ears=(-40, 38), fin=1),
        luna(lean=-2, squash=1, eyes='closed', mouth='chomp', brows='up', arms=((8, 25), (28, 25)), cookie=(29, 19, True),
             crumbs=True, sparkle=1, ears=(-46, 44), fin=2),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'bite': (bite, 6)}


def portrait():
    """Retrato de 32×32: la cara de piraña con los ojos saltones, el ceño, la boca ancha con su dientito, las orejas paradas, los
    dos cuernitos y el collar rosado suave en arco abajo."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    hx, hy = 15, 15
    _ear(d, hx - 6, hy - 5, -40, 10, True, w=3.6)
    _ear(d, hx + 5, hy - 5, 40, 10, False, w=3.6)
    for sx in (-1, 1):                                   # las aletitas de piraña asomando a los lados (dicen «pez», no gatito)
        tip = hx + (14 if sx < 0 else 13) * sx         # el retrato no es simétrico en el lienzo: ninguna toca el borde
        d.polygon([(hx + sx * 10, hy + 1), (tip, hy - 2), (tip, hy + 6), (hx + sx * 10, hy + 4)], fill=P['fin'])
        d.line([(hx + sx * 11, hy + 2), (tip, hy)], fill=P['fin_dark'])
        d.line([(hx + sx * 11, hy + 3), (tip, hy + 5)], fill=P['fin_dark'])
    _ell(d, hx, hy + 2, 12, 9, P['coat_dark'])
    _ell(d, hx, hy + 2, 11, 8, P['coat'])
    _ell(d, hx - 5, hy - 3, 3, 1, P['coat_light'])
    _horn(d, hx - 2, hy - 7, -1)
    _horn(d, hx + 2, hy - 7, 1)
    _ell(d, hx, hy + 1, 8, 5, P['face'])
    for ex in (hx - 6, hx + 1):
        _ell(d, ex + 2, hy, 3, 3, P['face'])
        _ell(d, ex + 2, hy, 2, 2, P['pupil'])
        d.point([(ex + 2, hy - 1), (ex + 3, hy - 1), (ex + 1, hy + 1)], fill=P['shine'])
    d.line([(hx - 6, hy - 4), (hx - 3, hy - 3)], fill=P['brow'])
    d.line([(hx + 3, hy - 3), (hx + 6, hy - 4)], fill=P['brow'])
    d.point([(hx - 8, hy + 3), (hx + 8, hy + 3)], fill=P['blush'])
    d.rectangle([hx - 6, hy + 6, hx + 6, hy + 7], fill=P['face'])           # la mandíbula de abajo, adelantada y más ancha
    d.line([(hx - 5, hy + 8), (hx + 5, hy + 8)], fill=P['cream_shade'])
    d.rectangle([hx - 4, hy + 4, hx + 4, hy + 5], fill=P['mouth'])
    d.point([(hx - 5, hy + 3), (hx + 5, hy + 3)], fill=P['mouth'])
    d.rectangle([hx + 3, hy + 4, hx + 4, hy + 5], fill=P['tooth'])         # el dientito de abajo: sube de la mandíbula, a un lado
    d.arc([hx - 9, hy + 5, hx + 9, hy + 11], 20, 160, fill=P['collar_edge'], width=3)
    d.arc([hx - 9, hy + 4, hx + 9, hy + 10], 20, 160, fill=P['collar'], width=2)
    d.point([(hx, hy + 11), (hx + 1, hy + 11)], fill=P['tag_edge'])
    d.point([(hx, hy + 12)], fill=P['tag'])
    return _seal(outlined(im, P['outline']))
