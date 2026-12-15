"""
Piezas comunes de los monstruos de la manada (sacadas de `monster_nannukk.py`, el primero).

Cada monstruo trae su propia paleta (un dict como `monster_nannukk.P`) y se la pasa a estas funciones: aquí no hay colores
fijos. Las claves que se leen de la paleta, según la pieza:

- pelo: `coat`, `coat_mid`, `coat_dark`; crema (puños, zapatos, cuernitos): `cream`, `cream_shade`; brillo: `tooth`
- ojos: `pupil`, `shine`, `outline` (y `coat_mid` para el filo claro de los ojos cerrados)
- lengua: `tongue`, `tongue_dark`; collar: `collar`, `collar_edge`, `tag`, `tag_edge`
- efectos: `dust`, `debris`, `star`; galleta: `crumb`, `crumb_light`

Convención de capas (la de Nannukk): el cuerpo se pinta en un lienzo sin contorno y `pixel.outlined` le suma 1 px por lado.
Las estrellas y los escombros van **antes** del contorno (lo llevan); el polvo va **detrás** y sin contorno (`dust`), y las
ondas del aullido **después** del contorno (`howl_waves`): ninguno de los dos engorda la silueta.

Todo determinista, como el resto de assets.
"""
import math

from PIL import Image, ImageDraw

from pixel import layer

CLEAR = (0, 0, 0, 0)


def ell(d, cx, cy, rx, ry, c):
    """Elipse rellena por centro y radios."""
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c)


def fluff(d, cx, cy, rx, ry, c, r=3, n=36):
    """Una elipse con el borde en nubecitas: pelaje esponjoso, sin picos (`n` nubecitas de radio `r`)."""
    ell(d, cx, cy, rx, ry, c)
    for i in range(n):
        a = 2 * math.pi * i / n
        ell(d, round(cx + rx * math.cos(a)), round(cy + ry * math.sin(a)), r, r, c)


def eye(d, pal, x, y, w, h, state):
    """Ojo grande y tierno en la caja (x, y, w, h): `open` (oscuro y brillante), `closed` (contento, un arco) o de choque
    apretado en «> <» con `gt` / `lt` (unas X se leerían como «muerto»). Los trazos de 2 px pueden salirse 1 px de la caja."""
    if state == 'open':
        ell(d, x + w // 2, y + h // 2, w // 2, h // 2, pal['pupil'])
        d.rectangle([x + w // 2, y + 1, x + w // 2 + 1, y + 2], fill=pal['shine'])
        d.point([(x + 1, y + h - 2)], fill=pal['shine'])
    elif state == 'closed':
        # trazo oscuro con un filo claro debajo: se lee sobre el antifaz
        d.line([(x, y + h), (x + w // 2, y + 2), (x + w - 1, y + h)], fill=pal['coat_mid'])
        d.line([(x, y + h - 1), (x + w // 2, y + 1), (x + w - 1, y + h - 1)], fill=pal['outline'], width=2)
    else:
        tip, back = (x + w - 1, x) if state == 'gt' else (x, x + w - 1)
        d.line([(back, y + 1), (tip, y + h // 2 + 1), (back, y + h)], fill=pal['coat_mid'])
        d.line([(back, y), (tip, y + h // 2), (back, y + h - 1)], fill=pal['outline'], width=2)


def tongue(d, pal, x, y, length):
    """Lengua colgando desde (x, y), 5 px de ancho: `length` 0 corta, 1 media, 2 larga."""
    n = 3 + length * 2
    d.rectangle([x, y, x + 4, y + n], fill=pal['tongue'])
    ell(d, x + 2, y + n, 2, 2, pal['tongue'])
    d.line([(x + 2, y + 1), (x + 2, y + n - 2)], fill=pal['tongue_dark'])


def arm(d, pal, shoulder, fist, far):
    """Brazo grueso del hombro al puño, con un puño grande en crema y borde oscuro para que se lea sobre el cuerpo.

    El lejano (`far`) va en gris oscuro con el puño en crema sombreado (nudillos y manga marcados); el cercano lleva la manga
    clara con borde, el hombro redondo y un puño-manopla con el pulgar arriba y adelante: a 1× se lee como una mano."""
    body = pal['coat_dark'] if far else pal['coat']
    glove = pal['cream_shade'] if far else pal['cream']
    d.line([shoulder, fist], fill=pal['outline'] if far else pal['coat_dark'], width=9)
    d.line([shoulder, fist], fill=body, width=7)
    if far:
        fx, fy = fist
        ell(d, fx, fy, 6, 5, pal['outline'])
        ell(d, fx, fy, 5, 4, glove)
        d.rectangle([fx - 3, fy - 4, fx + 1, fy - 3], fill=pal['cream'])           # luz arriba del puño
        d.line([(fx - 3, fy + 1), (fx + 3, fy + 1)], fill=pal['coat_dark'])    # los dedos (en horizontal: no son deditos de pie)
        d.line([(fx - 5, fy - 2), (fx - 5, fy + 2)], fill=pal['coat_dark'])     # la manga
        return
    d.line([shoulder, fist], fill=pal['outline'], width=11)
    ell(d, shoulder[0], shoulder[1], 5, 5, pal['outline'])
    d.line([shoulder, fist], fill=pal['coat_mid'], width=9)
    ell(d, shoulder[0], shoulder[1], 4, 4, pal['coat_mid'])
    fx, fy = fist
    d.rounded_rectangle([fx - 6, fy - 5, fx + 5, fy + 5], radius=3, fill=pal['outline'])
    d.rounded_rectangle([fx - 5, fy - 4, fx + 4, fy + 4], radius=3, fill=glove)
    d.rounded_rectangle([fx + 1, fy - 7, fx + 6, fy - 2], radius=2, fill=pal['outline'])   # el pulgar
    d.rectangle([fx + 2, fy - 6, fx + 5, fy - 3], fill=glove)
    d.line([(fx - 4, fy + 1), (fx + 2, fy + 1)], fill=pal['cream_shade'])  # la línea de los dedos
    d.point([(fx - 3, fy - 3), (fx - 2, fy - 3)], fill=pal['tooth'])


def foot(d, pal, hip, dx, lift, far, ground, thigh=True, shoe=True, thigh_top=44):
    """Pie grande con tres deditos (dos rayas) que pisa en `ground - lift`; `hip` es donde cuelga del cuerpo y `dx` cuánto se
    adelanta o atrasa. El muslo (desde `thigh_top`, o menos si el pie sube) y el zapato se pintan por separado con `thigh`
    y `shoe`: así el muslo de delante puede ir antes que la cara y el zapato después."""
    x = hip + dx
    bottom = ground - lift
    c = pal['cream_shade'] if far else pal['cream']
    if thigh:
        d.rectangle([hip - 3, min(thigh_top, bottom - 5), hip + 3, bottom - 5], fill=pal['coat_dark'] if far else pal['coat'])
    if not shoe:
        return
    d.rectangle([x - 6, bottom - 5, x + 6, bottom], fill=c)
    d.point([(x - 6, bottom - 5), (x + 6, bottom - 5), (x - 6, bottom), (x + 6, bottom)], fill=CLEAR)
    for tx in (x - 2, x + 2):
        d.line([(tx, bottom - 3), (tx, bottom - 1)], fill=pal['coat_dark'])


def horn(d, pal, cx, cy, lean):
    """Cuernito romo (un cono redondeado, nada afilado) con la base en (cx, cy); `lean` inclina la punta (+ derecha)."""
    ell(d, cx + lean, cy - 4, 3, 4, pal['cream'])
    ell(d, cx, cy, 4, 3, pal['cream_shade'])
    d.point([(cx + lean, cy - 6)], fill=pal['tooth'])


def collar(d, pal, cx, fcy, low, half=15):
    """Collar al cuello: una banda fina en arco bajo la cara (centro `cx`, `fcy`; baja `low` px) con la chapita en medio.
    `half` es la media anchura del arco."""
    d.arc([cx - half, fcy - 9, cx + half, fcy + low + 1], 20, 160, fill=pal['collar_edge'], width=3)
    d.arc([cx - half, fcy - 10, cx + half, fcy + low], 20, 160, fill=pal['collar'], width=2)
    ell(d, cx, fcy + low + 1, 2, 2, pal['tag_edge'])
    ell(d, cx, fcy + low + 1, 1, 1, pal['tag'])


def cookie(im, pal, cx, cy):
    """Galleta mordida centrada en (cx, cy), en su propia capa: el mordisco no agujerea lo que hay detrás. Compone sobre
    `im` en el sitio (después hay que volver a crear el `ImageDraw` si se sigue pintando)."""
    ck = layer(*im.size)
    dc = ImageDraw.Draw(ck)
    ell(dc, cx, cy, 5, 5, pal['crumb_light'])
    ell(dc, cx + 4, cy - 3, 3, 3, CLEAR)
    dc.point([(cx - 2, cy - 1), (cx, cy + 2), (cx + 2, cy + 1)], fill=pal['crumb'])
    im.alpha_composite(ck)


def stars(d, pal, points):
    """Estrellitas de choque en cruz (5 px) en cada (x, y) de `points`. Van antes del contorno."""
    for sx, sy in points:
        d.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=pal['star'])


def debris(d, pal, points):
    """Escombros del pisotón: cuadritos de 2×2 en cada (x, y) de `points` (mejor fuera del cuerpo). Van antes del contorno."""
    for x, y in points:
        d.rectangle([x, y, x + 1, y + 1], fill=pal['debris'])


def dust(out, pal, puffs, offset=1):
    """Polvo **detrás** de una imagen ya contorneada y sin contorno propio (no engorda la silueta): una nube por cada
    (x, y, r) de `puffs`, en coordenadas del lienzo sin contorno (`offset` suma el px del contorno). Devuelve la imagen nueva."""
    puff = layer(*out.size)
    dd = ImageDraw.Draw(puff)
    for x, y, r in puffs:
        ell(dd, x + offset, y + offset, r, r, pal['dust'])
    return Image.alpha_composite(puff, out)


def howl_waves(out, mouth, n, color, r0=8, step=4, start=-70, end=-5):
    """`n` ondas del aullido pintadas **sobre** la imagen ya contorneada (sin contorno): arcos concéntricos alrededor de
    `mouth` (coordenadas de `out`), de radio `r0`, `r0 + step`…, entre los ángulos `start` y `end` (por defecto arriba a la
    derecha: hacia el cielo)."""
    dw = ImageDraw.Draw(out)
    mx, my = mouth
    for i in range(n):
        r = r0 + i * step
        dw.arc([mx - r, my - r, mx + r, my + r], start, end, fill=color, width=1)
    return out
