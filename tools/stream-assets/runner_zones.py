"""
Fondos del Chess Runner por zona del mapa: cada una de las siete zonas (`map_zone1.py` … `map_zone7.py`: bosque, praderas,
selva, cañón, sabana, pantano/costa y la guarida del Rey) tiene su propio escenario de carrera en cuatro capas que se
repiten en horizontal y se mueven con paralaje:

  - `sky`    256×148  el cielo de la zona (bandas con tramado) y lo que tiene quieto (nubes de tormenta, bancos de niebla);
  - `far`    256×96   la lejanía: copas del bosque, lomas bajísimas, la selva, mesetas, el horizonte llano, el mar, la fortaleza;
  - `near`   256×72   lo cercano: árboles, cercas, palmeras, rocas, acacias, cipreses, murallas;
  - `ground` 128×22   el borde de tierra justo detrás del tablero, con matas, flores, piedras o cascotes.

La app dibuja las capas en ese orden, apoyadas en la fila `BASE_Y` del lienzo lógico (la del tablero tapa las últimas), y
pone encima el tono del mundo del capítulo (día, atardecer, noche…). El astro y las nubes que pasan los pone la app.

Reutiliza la paleta y el decorado de cada escena del mapa (se importan sus módulos: así el runner y el mapa son la misma
tierra) y su **oscuridad progresiva**: el mismo oscurecido de `mapkit.grade` (menos saturación y luz, sombras frías) con el
nivel de la zona, sin la viñeta, que en una tira repetible haría costura. La lejanía se funde con el color del horizonte.

Todo es determinista y cada capa se repite sin costura: lo que se dibuja cerca de un borde se dibuja también al otro lado
(`_put`), los relieves son sumas de senos de periodo que divide el ancho y las texturas usan ruido de `x % ancho`.
Python 3.9 (el del `.venv`).
"""
import colorsys
import math
import random

from PIL import Image, ImageDraw

import mapkit as mk
import map_zone1 as z1
import map_zone2 as z2
import map_zone3 as z3
import map_zone4 as z4
import map_zone5 as z5
import map_zone6 as z6
import map_zone7 as z7
from pixel import C, layer, outlined

TILE_W = 256
GROUND_W = 128
BASE_Y = 148            # fila del lienzo del runner donde apoyan las capas (GROUND_Y + 6: el tablero tapa lo de abajo)
LAYERS = {              # nombre: (ancho, alto, velocidad de paralaje respecto al suelo)
    'sky': (TILE_W, 148, 0.02),
    'far': (TILE_W, 96, 0.1),
    'near': (TILE_W, 72, 0.25),
    'ground': (GROUND_W, 22, 0.55),
}
LAYER_ORDER = ('sky', 'far', 'near', 'ground')
ZONE_MODULES = (z1, z2, z3, z4, z5, z6, z7)


# ---------------------------------------------------------------- utilidades

def _zone_meta(mod):
    return mod.META['zones'][str(mod.ZONE)]


def grade_flat(img, level):
    """El oscurecido de `mapkit.grade` (nivel 0–6) sin viñeta: cada píxel depende solo de su color."""
    if level <= 0:
        return img.copy()
    sat, val, cool = 1 - 0.11 * level, 1 - 0.08 * level, 0.06 * level
    out = img.copy()
    px = out.load()
    w, h = out.size
    cache = {}
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            c = cache.get((r, g, b))
            if c is None:
                hh, ss, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                rr, gg, bb = colorsys.hsv_to_rgb(hh, ss * sat, vv * val)
                k = cool * (1 - vv * val) ** 1.5
                rr += (mk.SHADOW_TINT[0] / 255 - rr) * k
                gg += (mk.SHADOW_TINT[1] / 255 - gg) * k
                bb += (mk.SHADOW_TINT[2] / 255 - bb) * k
                c = cache[(r, g, b)] = tuple(max(10, min(255, int(round(t * 255)))) for t in (rr, gg, bb))
            px[x, y] = c + (a,)
    return out


def haze(img, col, t):
    """Funde lo opaco hacia `col` en la fracción `t` (perspectiva aérea: lo lejano se parece al horizonte)."""
    out = img.copy()
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if p[3]:
                px[x, y] = mk.mix(p, col, t)[:3] + (p[3],)
    return out


def wsin(x, k, phase=0.0, w=TILE_W):
    """Seno de periodo `w / k` (k entero): sumas de estos se repiten cada `w` píxeles."""
    return math.sin(2 * math.pi * k * x / w + phase)


def _put(img, sp, x, y):
    """Pega `sp` con el pie (centro de la base) en (x, y), repetido a ambos lados para que el borde empalme."""
    w = img.size[0]
    tmp = layer(*img.size)
    left, top = int(round(x - sp.size[0] / 2)), int(round(y - sp.size[1]))
    for dx in (-w, 0, w):
        tmp.paste(sp, (left + dx, top), sp)
    img.alpha_composite(tmp)


def _profile(img, top_of, fill, texture=None):
    """Rellena cada columna desde `top_of(x)` hasta abajo; `texture(x, y, base)` da el color de cada píxel."""
    w, h = img.size
    px = img.load()
    for x in range(w):
        top = max(0, int(top_of(x)))
        for y in range(top, h):
            px[x, y] = texture(x, y, fill) if texture else fill


def _noise(x, y, seed, w=TILE_W):
    return mk._h(x % w, y, seed)


def sky_layer(top, horizon, n=8, h=148, w=TILE_W, hy=136):
    """Cielo en `n` bandas de `top` a `horizon` (hasta la fila `hy`), con el punteado entre bandas del cielo del runner."""
    img = Image.new('RGBA', (w, h), horizon)
    d = ImageDraw.Draw(img)
    cols = [mk.mix(top, horizon, k / (n - 1)) for k in range(n)]
    bh = hy / n
    for i, c in enumerate(cols):
        d.rectangle([0, int(i * bh), w - 1, int((i + 1) * bh)], fill=c)
    px = img.load()
    for i in range(n - 1):
        y1 = int((i + 1) * bh)
        for x in range(w):
            if x % 2 == 0:
                px[x, y1 - 1] = cols[i + 1]
            if x % 4 == 1:
                px[x, y1 - 2] = cols[i + 1]
            if x % 4 == 0 and y1 + 1 < h:
                px[x, y1 + 1] = cols[i]
    return img


def _cloud_band(img, y0, thick, cols, seed, k=(3, 5), amp=(3, 2)):
    """Banda de nube quieta (sin bordes duros): un tono por fila de dentro afuera, con el borde ondulado y periódico."""
    w = img.size[0]
    px = img.load()
    for x in range(w):
        wob = amp[0] * wsin(x, k[0], seed) + amp[1] * wsin(x, k[1], seed * 2.3)
        top = y0 + wob
        bot = y0 + thick + 0.6 * wob
        for y in range(max(0, int(top)), min(img.size[1], int(bot) + 1)):
            u = (y - top) / max(1.0, bot - top)
            idx = min(len(cols) - 1, int(u * len(cols) + mk.dither(x, y) - 0.5))
            px[x, y] = cols[max(0, idx)]


def _band(img, top_of, cols, seed, w=TILE_W):
    """Franja de tierra hasta abajo: `cols` = (base, clara, oscura); manchas y rayitas periódicas."""
    base, light, dark = cols

    def tex(x, y, _):
        n = _noise(x // 2, y, seed, w // 2)
        if y == int(top_of(x)):
            return light
        if n < 0.10:
            return dark
        if n > 0.93:
            return light
        return base
    _profile(img, top_of, base, tex)


def low_mist(img, rows, col, t):
    """
    Bruma baja y clara a ras de suelo (después del oscurecido): las `rows` filas de abajo de la capa se funden hacia `col`
    hasta `t` en la última. Aclara la franja donde corren el perrito y las piezas sin aclarar el cielo de las zonas oscuras.
    """
    out = img.copy()
    px = out.load()
    w, h = out.size
    for y in range(max(0, h - rows), h):
        k = t * (y - (h - rows) + 1) / rows
        for x in range(w):
            p = px[x, y]
            if p[3]:
                px[x, y] = mk.mix(p, col, k)[:3] + (p[3],)
    return out


def _finish(img, level, haze_col=None, t=0.0):
    if haze_col is not None and t > 0:
        img = haze(img, haze_col, t)
    return grade_flat(img, level)


# ---------------------------------------------------------------- piezas propias del runner

def round_crowns(img, base_of, rmin, rmax, step, col, seed, shade=None):
    """Una fila de copas redondas que se solapan (bosque o selva de lejos), repetible."""
    w = img.size[0]
    rnd = random.Random(seed)
    d = ImageDraw.Draw(img)
    n = w // step
    for i in range(n):
        x = i * step + rnd.randint(-2, 2)
        r = rnd.randint(rmin, rmax)
        cy = base_of(x) - r * 0.6
        for dx in (-w, 0, w):
            d.ellipse([x + dx - r, cy - r, x + dx + r, cy + r], fill=col)
            if shade is not None:
                d.ellipse([x + dx - r + 2, cy - r + 1, x + dx + r - 3, cy - r + 3], fill=shade)


def pine_far(h, col, col2):
    """Pino lejano en silueta de dos tonos."""
    w = h // 2 + 3
    sp = layer(w, h)
    d = ImageDraw.Draw(sp)
    cx = w // 2
    for i in range(3):
        ty = i * (h // 4)
        half = int((i + 1) * w * 0.17) + 1
        d.polygon([(cx, ty), (cx - half, ty + h // 2), (cx + half, ty + h // 2)], fill=col)
        d.polygon([(cx, ty), (cx - half, ty + h // 2), (cx, ty + h // 2)], fill=col2)
    d.rectangle([cx, h - 4, cx, h - 1], fill=col)
    return sp


def fence_run(length, pal, step=8, h=9):
    """Cerca de frente: postes cada `step` px y dos travesaños (pie = centro de la base)."""
    wood, out = pal['wood'], pal['wood_out']
    sp = layer(length + 2, h + 2)
    d = ImageDraw.Draw(sp)
    for y in (3, 6):
        d.line([(1, y), (length, y)], fill=wood[1])
        d.line([(1, y + 1), (length, y + 1)], fill=wood[0])
    for x in range(1, length + 1, step):
        d.rectangle([x, 1, x + 1, h], fill=wood[1])
        d.point((x, 1), fill=wood[2])
        d.line([(x + 1, 2), (x + 1, h)], fill=wood[0])
    return outlined(sp, out)


def cypress(seed, h, pal):
    """Ciprés del pantano: copa alta y estrecha en punta de bolas apiladas, tronco con rodillas."""
    rnd = random.Random(seed)
    w = max(9, h // 3)
    sp = layer(w + 6, h + 2)
    cx = sp.size[0] / 2
    blobs = []
    k = 0
    y = h - 8
    while y > 3:
        rr = max(2.0, (w / 2) * (0.45 + 0.55 * (y / h)) * rnd.uniform(0.85, 1.05))
        blobs.append((cx + rnd.uniform(-1.2, 1.2), y, rr))
        y -= rr * 0.9
        k += 1
    d = ImageDraw.Draw(sp)
    b = pal['bark']
    d.rectangle([int(cx) - 1, h - 9, int(cx) + 1, h], fill=b[1])
    d.point((int(cx) - 2, h), fill=b[1])
    d.point((int(cx) + 2, h), fill=b[0])
    trunk = outlined(sp, pal['bark_out'])
    crown = layer(*sp.size)
    blobs.sort(key=lambda bb: -bb[1])
    mk._blob_canopy(crown, blobs, pal['leaf'], seed)
    crown = outlined(crown, pal['leaf_out'])
    out = layer(trunk.size[0] + 2, trunk.size[1] + 2)
    out.alpha_composite(trunk, (0, 0))
    out.alpha_composite(crown, (1, 1))
    return out


def board_chunk(seed, n, cell, light, dark, edge, out):
    """Un trozo de tablero de ajedrez caído, de frente: `n` casillas de `cell` px con su canto (zona 7)."""
    rnd = random.Random(seed)
    w = n * cell
    sp = layer(w + 2, cell + 5)
    d = ImageDraw.Draw(sp)
    for i in range(n):
        c = light if (i + seed) % 2 == 0 else dark
        d.rectangle([1 + i * cell, 1, i * cell + cell, cell], fill=c)
    d.rectangle([1, cell + 1, w, cell + 3], fill=edge)
    # una esquina rota
    cut = rnd.randint(2, 4)
    for k in range(cut):
        d.line([(w - k, 1), (w - k, 1 + cut - k)], fill=(0, 0, 0, 0))
    return outlined(sp, out)


# ---------------------------------------------------------------- zona 1: bosque (día luminoso)

def zone1():
    lv = z1.LEVEL
    horizon = C('#d6eef0')
    sky = sky_layer(C('#78b8e8'), horizon)

    far = layer(*LAYERS['far'][:2])
    fh = far.size[1]
    back = lambda x: fh - 40 + 5 * wsin(x, 2, 0.4) + 3 * wsin(x, 5, 1.3)   # noqa: E731
    for x, hh in ((30, 40), (42, 30), (150, 44), (163, 34), (212, 38)):
        _put(far, pine_far(hh, C('#4e8c6c'), C('#5e9c7a')), x, back(x) - 6)
    round_crowns(far, back, 11, 15, 12, C('#5e9c7a'), 11, shade=C('#74b08a'))
    _profile(far, lambda x: back(x) + 4, C('#5e9c7a'))      # bajo las copas, bosque: sin huecos de cielo entre ellas
    front = lambda x: fh - 22 + 3 * wsin(x, 3, 2.0) + 2 * wsin(x, 7, 0.2)   # noqa: E731
    round_crowns(far, front, 8, 12, 10, C('#4f9a5e'), 12, shade=C('#68b06e'))
    _profile(far, front, C('#4f9a5e'))
    _profile(far, lambda x: fh - 10 + wsin(x, 4, 1.0), C('#5aa458'))
    far = _finish(far, lv, horizon, 0.45)

    near = layer(*LAYERS['near'][:2])
    nh = near.size[1]
    ground = lambda x: nh - 12 + 1.5 * wsin(x, 2, 0.7)                      # noqa: E731
    _band(near, ground, (z1.GROUND['base'], z1.GROUND['light'], z1.GROUND['dark']), 21)
    pals = (z1.WALNUT, z1.OAK, z1.LIME, z1.OAK, z1.WALNUT)
    for i, (x, r) in enumerate(((18, 16), (74, 12), (124, 17), (178, 11), (224, 14))):
        _put(near, mk.tree(100 + i, r, pals[i]), x, ground(x) + 3)
    for i, x in enumerate((48, 100, 150, 200, 246)):
        _put(near, mk.bush(120 + i, 4 + i % 2, z1.BUSH), x, ground(x) + 3)
    _put(near, mk.stump(5, 8, z1.WOOD), 96, ground(96) + 2)
    near = _finish(near, lv, horizon, 0.12)

    gr = _ground_strip(z1.GROUND, 31)
    rnd = random.Random(31)
    for x in range(4, GROUND_W, 9):
        kind = rnd.random()
        y = 15
        if kind < 0.35:
            _tuft(gr, x, y, z1.GROUND['tuft'], z1.GROUND['dash2'])
        elif kind < 0.55:
            _flower(gr, x, y, rnd.choice((C('#ffd65a'), C('#ffffff'), C('#ff8fa8'))), z1.GROUND['tuft'])
        elif kind < 0.7:
            _put(gr, z1.mushroom(C('#d9563a')), x, y + 1)
        elif kind < 0.85:
            for k in range(3):
                gr.putpixel(((x + k * 2) % GROUND_W, y - (k % 2)), z1.LITTER[(x + k) % 4])
    gr = _finish(gr, lv)
    return {'sky': grade_flat(sky, lv), 'far': far, 'near': near, 'ground': gr}


# ---------------------------------------------------------------- zona 2: praderas (tarde cálida, sin montañas)

def zone2():
    lv = z2.LEVEL
    horizon = C('#ece4b0')
    sky = sky_layer(C('#86b4e0'), horizon)

    far = layer(*LAYERS['far'][:2])
    fh = far.size[1]
    # lomas bajísimas: la pradera se pierde llana en el horizonte (nunca más de ~10 px)
    swell = lambda x: fh - 14 + 2 * wsin(x, 2, 0.9) + 1 * wsin(x, 5, 2.0)  # noqa: E731

    def fields(x, y, base):
        # campos en franjas (heno, hierba, trigo): la pradera de lejos, llana
        k = ((x + 3 * (fh - y)) % TILE_W) // 32          # 8 franjas por tile: se repite sin costura
        return (C('#b4c070'), C('#c8c47a'), C('#a0b462'), C('#b4c070'), C('#a0b462'), C('#c8c47a'), C('#b4c070'),
                C('#a0b462'))[k]
    _profile(far, swell, C('#a8b868'), fields)
    rnd = random.Random(22)
    for i in range(14):                     # setos lejanos y algún árbol pequeño en la linde
        x = i * 18 + rnd.randint(0, 6)
        r = rnd.randint(2, 3)
        d = ImageDraw.Draw(far)
        for dx in (-TILE_W, 0, TILE_W):
            d.ellipse([x + dx - r * 2, swell(x) - r - 1, x + dx + r * 2, swell(x) + 1], fill=C('#7e9a52'))
    for x, r in ((60, 5), (186, 6)):
        _put(far, mk.tree(200 + x, r, z2.OAK, trunk_h=4), x, swell(x) + 2)
    lower = lambda x: fh - 8 + 1.2 * wsin(x, 3, 0.3)                          # noqa: E731
    _profile(far, lower, C('#98ae5a'))
    far = _finish(far, lv, horizon, 0.18)

    near = layer(*LAYERS['near'][:2])
    nh = near.size[1]
    ground = lambda x: nh - 13 + 1.2 * wsin(x, 2, 0.1)                       # noqa: E731
    _band(near, ground, (z2.GROUND['base'], z2.GROUND['light'], z2.GROUND['dark']), 23)
    _put(near, fence_run(96, z2.FENCE, step=10, h=9), 64, ground(64) + 2)
    _put(near, fence_run(48, z2.FENCE, step=10, h=9), 204, ground(204) + 2)
    _put(near, mk.tree(211, 15, z2.APPLE, nuts=7), 140, ground(140) + 3)
    _put(near, mk.bush(212, 5, z2.HEDGE), 118, ground(118) + 3)
    _put(near, mk.bush(213, 4, z2.HEDGE, flowers=C('#f6b0c8')), 240, ground(240) + 3)
    for i, x in enumerate((10, 34, 98, 168, 228)):
        _put(near, z2.tall_grass(230 + i, lean=(i % 3) - 1), x, ground(x) + 2)
    near = _finish(near, lv, horizon, 0.18)

    gr = _ground_strip(z2.GROUND, 32)
    rnd = random.Random(32)
    for x in range(3, GROUND_W, 8):
        kind = rnd.random()
        if kind < 0.4:
            _flower(gr, x, 15, rnd.choice(z2.FLOWERS), z2.GROUND['tuft'])
        elif kind < 0.7:
            _tuft(gr, x, 15, z2.GROUND['tuft'], z2.GROUND['dash2'])
    back, lip = z2.burrow()
    _put(gr, back, 70, 18)
    _put(gr, lip, 70, 18)
    gr = _finish(gr, lv)
    return {'sky': grade_flat(sky, lv), 'far': far, 'near': near, 'ground': gr}


# ---------------------------------------------------------------- zona 3: selva (verde oscuro, luz filtrada)

def zone3():
    lv = z3.LEVEL
    horizon = C('#cfe6b6')
    sky = sky_layer(C('#5fae8c'), horizon)

    far = layer(*LAYERS['far'][:2])
    fh = far.size[1]
    back = lambda x: fh - 50 + 6 * wsin(x, 3, 0.4) + 3 * wsin(x, 8, 1.1)    # noqa: E731
    round_crowns(far, back, 10, 15, 11, C('#3f8a5a'), 13, shade=C('#57a46a'))
    _profile(far, back, C('#3f8a5a'))
    # una pirámide escalonada en ruinas asoma por encima de las copas, con su templete arriba
    d = ImageDraw.Draw(far)
    for k in range(6):
        x0, x1, y0 = 158 + k * 4, 216 - k * 4, fh - 34 - k * 7
        d.rectangle([x0, y0, x1, y0 + 7], fill=C('#587a68'))
        d.line([(x0, y0), (x1, y0)], fill=C('#9cbca4'))
        d.rectangle([x1 - 3, y0 + 1, x1, y0 + 7], fill=C('#3e5a4c'))
        d.line([(186, y0 + 1), (188, y0 + 1)], fill=C('#3e5a4c'))      # la escalinata del centro
    d.rectangle([179, fh - 76, 195, fh - 69], fill=C('#587a68'))
    d.line([(179, fh - 76), (195, fh - 76)], fill=C('#9cbca4'))
    d.rectangle([185, fh - 74, 189, fh - 69], fill=C('#2a4036'))
    for x, y in ((166, fh - 40), (206, fh - 47), (176, fh - 61)):   # la selva se come la piedra
        d.ellipse([x - 4, y - 3, x + 4, y + 3], fill=C('#3f8a5a'))
    front = lambda x: fh - 24 + 4 * wsin(x, 4, 2.0) + 2 * wsin(x, 9, 0.5)   # noqa: E731
    round_crowns(far, front, 8, 13, 9, C('#2f7a4a'), 14, shade=C('#45925a'))
    _profile(far, front, C('#2f7a4a'))
    far = _finish(far, lv, horizon, 0.22)

    near = layer(*LAYERS['near'][:2])
    nh = near.size[1]
    ground = lambda x: nh - 12 + wsin(x, 3, 0.2)                             # noqa: E731
    _band(near, ground, (z3.GROUND['base'], z3.GROUND['light'], z3.GROUND['dark']), 24)
    _put(near, mk.palm(301, 44, z3.PALM, frond=16), 26, ground(26) + 3)
    _put(near, z3.jungle_tree(302, 15, z3.CANOPY, vines=3), 92, ground(92) + 3)
    _put(near, mk.pillar(303, 30, z3.STONE, w=8), 140, ground(140) + 2)
    _put(near, mk.ruin_block(304, 16, 10, z3.STONE), 157, ground(157) + 2)
    _put(near, mk.palm(305, 34, z3.PALM, sway=1, frond=14), 196, ground(196) + 3)
    _put(near, z3.jungle_tree(306, 12, z3.KAPOK, vines=2), 236, ground(236) + 3)
    for i, x in enumerate((56, 120, 172, 216)):
        _put(near, mk.palm(310 + i, 0, z3.FERN), x, ground(x) + 3)
    near = _finish(near, lv, horizon, 0.05)

    gr = _ground_strip(z3.GROUND, 33)
    rnd = random.Random(33)
    for x in range(5, GROUND_W, 11):
        kind = rnd.random()
        if kind < 0.5:
            _put(gr, mk.palm(330 + x, 0, z3.FERN, frond=5), x, 17)
        elif kind < 0.62:
            _put(gr, mk.rock(330 + x, 9, z3.STONE), x, 17)
        else:
            _tuft(gr, x, 15, z3.GROUND['tuft'], z3.GROUND['dash2'])
    gr = _finish(gr, lv)
    return {'sky': grade_flat(sky, lv), 'far': far, 'near': near, 'ground': gr}


# ---------------------------------------------------------------- zona 4: cañón (cielo cubierto, polvo)

def _butte(img, x0, w, top, rock, band, seed):
    """
    Farallón lejano del cañón (`x0` = borde izquierdo de la cima): cima plana con su canto claro, pared casi vertical con
    estratos, la cara izquierda al sol y la derecha en sombra, y un talud que se abre hasta el pie. `rock`: 4 tonos.
    """
    fh = img.size[1]
    tw = img.size[0]
    px = img.load()
    foot_h = (fh - top) * 0.45                       # alto del talud
    cliff_bot = fh - foot_h
    spread = foot_h * 0.9
    for x in range(int(x0 - spread) - 1, int(x0 + w + spread) + 2):
        for y in range(max(0, top), fh):
            if y < cliff_bot:
                l, r = x0 - (y - top) * 0.04, x0 + w + (y - top) * 0.04
            else:
                k = (y - cliff_bot) / foot_h
                l = x0 - (cliff_bot - top) * 0.04 - spread * k ** 0.8
                r = x0 + w + (cliff_bot - top) * 0.04 + spread * k ** 0.8
            if not (l <= x <= r):
                continue
            if y == top or (y == top + 1 and _noise(x, 1, seed) < 0.5):
                c = rock[3]
            elif y >= cliff_bot:
                c = rock[1] if _noise(x // 2, y, seed + 1) < 0.8 else rock[0]
            else:
                c = band if (y - top) % 8 in (3, 4) else rock[1]
                if (y - top) % 8 == 5:
                    c = rock[0]
            u = (x - l) / max(1.0, r - l)
            if u < 0.28 and y < cliff_bot:
                c = mk.tone(c, 1.12)
            elif u > 0.8:
                c = rock[0]
            px[x % tw, y] = c


def zone4():
    lv = z4.LEVEL
    horizon = C('#ecc6a2')
    sky = sky_layer(C('#b08c80'), horizon)
    _cloud_band(sky, 18, 12, (C('#d0b2a0'), C('#c2a292'), C('#b49486')), 1.0)
    _cloud_band(sky, 52, 9, (C('#e2c8b6'), C('#d4baaa')), 2.0, k=(2, 7))

    far = layer(*LAYERS['far'][:2])
    fh = far.size[1]
    far_rock = (C('#a04a34'), C('#c4664a'), C('#d88462'), C('#f0b48a'))
    for x0, w, top, seed in ((14, 44, fh - 66, 1), (104, 22, fh - 44, 2), (160, 60, fh - 80, 3), (236, 14, fh - 38, 4)):
        _butte(far, x0, w, top, far_rock, C('#e8a07a'), seed)
    _profile(far, lambda x: fh - 12 + 1.5 * wsin(x, 3, 0.4), C('#b8664a'))
    far = _finish(far, lv, horizon, 0.15)

    near = layer(*LAYERS['near'][:2])
    nh = near.size[1]
    ground = lambda x: nh - 12 + wsin(x, 2, 1.4)                             # noqa: E731
    _band(near, ground, (z4.GROUND['base'], z4.GROUND['light'], z4.GROUND['dark']), 25)
    near_rock = (z4.ROCK['rock'][0], z4.ROCK['rock'][1], z4.ROCK['rock'][2], z4.ROCK['rock'][3])
    # los farallones cercanos, algo velados: su rojo entero se comía al perrito (mismo tono) al pasarle por detrás
    buttes = layer(*near.size)
    _butte(buttes, 22, 30, nh - 50, near_rock, z4.ROCK['band'], 41)
    _butte(buttes, 168, 14, nh - 32, near_rock, z4.ROCK['band'], 44)
    near.alpha_composite(haze(buttes, horizon, 0.25))
    _put(near, z4.dead_tree(402, 30), 98, ground(98) + 2)
    _put(near, z4.cactus(403, 22), 130, ground(130) + 2)
    _put(near, z4.cactus(405, 16), 214, ground(214) + 2)
    _put(near, fence_run(32, z4.WOOD, step=10, h=8), 238, ground(238) + 2)
    for i, x in enumerate((70, 150, 200)):
        _put(near, mk.bush(410 + i, 3, z4.DRY), x, ground(x) + 3)
    near = _finish(near, lv, horizon, 0.12)

    gr = _ground_strip(z4.GROUND, 34)
    rnd = random.Random(34)
    for x in range(4, GROUND_W, 10):
        kind = rnd.random()
        if kind < 0.35:
            _put(gr, mk.rock(430 + x, 6, z4.STONE), x, 17)
        elif kind < 0.65:
            _weed(gr, x, 15, z4.WEED)
    _put(gr, z4.tumbleweed(0), 92, 17)
    gr = _finish(gr, lv)
    return {'sky': grade_flat(sky, lv), 'far': far, 'near': near, 'ground': gr}


# ---------------------------------------------------------------- zona 5: sabana (atardecer sucio)

def zone5():
    lv = z5.LEVEL
    horizon = C('#dc8636')
    sky = sky_layer(C('#643c26'), horizon)
    _cloud_band(sky, 96, 6, (C('#c8986c'), C('#b88a64')), 3.0, k=(2, 5), amp=(2, 1))

    far = layer(*LAYERS['far'][:2])
    fh = far.size[1]
    flat = lambda x: fh - 12 + 0.8 * wsin(x, 2, 0.6)                         # noqa: E731
    for x, hh in ((40, 28), (132, 22), (210, 32)):
        _put(far, mk.baobab(500 + x, hh, z5.BAOBAB), x, flat(x) + 2)
    for x, w in ((84, 28), (170, 22), (246, 20)):
        _put(far, mk.acacia(510 + x, w, z5.ACACIA), x, flat(x) + 2)
    _profile(far, flat, C('#a8642a'))
    far = _finish(far, lv, horizon, 0.20)

    near = layer(*LAYERS['near'][:2])
    nh = near.size[1]
    ground = lambda x: nh - 12 + wsin(x, 2, 0.3)                             # noqa: E731
    _band(near, ground, (z5.GROUND['base'], z5.GROUND['light'], z5.GROUND['dark']), 26)
    _put(near, mk.acacia(521, 60, z5.ACACIA), 46, ground(46) + 2)
    _put(near, mk.baobab(522, 52, z5.BAOBAB), 152, ground(152) + 2)
    _put(near, z5.termite_mound(523, 16), 104, ground(104) + 2)
    _put(near, mk.rock(524, 12, z5.STONE), 206, ground(206) + 2)
    for i, x in enumerate((10, 80, 122, 190, 232)):
        _put(near, z5.grass_clump(530 + i, sway=(i % 3) - 1, h=10), x, ground(x) + 2)
    near = _finish(near, lv, horizon, 0.06)

    gr = _ground_strip(z5.GROUND, 35)
    rnd = random.Random(35)
    for x in range(4, GROUND_W, 9):
        kind = rnd.random()
        if kind < 0.5:
            _put(gr, z5.grass_clump(540 + x, h=7), x, 17)
        elif kind < 0.58:
            _put(gr, z5.bone_bit(540 + x), x, 17)
    gr = _finish(gr, lv)
    return {'sky': grade_flat(sky, lv), 'far': far, 'near': near, 'ground': gr}


# ---------------------------------------------------------------- zona 6: pantano y costa (noche de niebla)

Z6_MIST = C('#a4c4bc')      # bruma de mar, clara, a ras de suelo: el perrito y las piezas se recortan contra ella


def zone6():
    lv = z6.LEVEL
    horizon = C('#6a9a9a')
    sky = sky_layer(C('#2a4a66'), horizon)
    _cloud_band(sky, 70, 10, (C('#5a8288'), C('#6a9294'), C('#5a8288')), 4.0, k=(2, 5), amp=(3, 2))
    _cloud_band(sky, 108, 8, (C('#7aa2a0'), C('#86aaa6')), 5.0, k=(3, 4), amp=(2, 2))

    far = layer(*LAYERS['far'][:2])
    fh = far.size[1]
    sea_top = fh - 34
    px = far.load()
    sea = z6.SEA
    for x in range(TILE_W):
        for y in range(sea_top, fh):
            depth = (y - sea_top) / (fh - sea_top)
            c = sea['deep'] if depth < 0.35 else (sea['mid'] if depth < 0.7 else sea['shallow'])
            # crestas de ola: rayitas periódicas que se alargan hacia la orilla
            row = y - sea_top
            if row % 5 == 2 and (x + row * 7) % 32 < 3 + row // 3:
                c = sea['crest'] if row < 14 else sea['crest2']
            px[x, y] = c
        px[x, sea_top] = sea['crest']
    # unos cipreses en una lengua de tierra a la izquierda
    spit = lambda x: fh - 8 - 6 * max(0.0, math.cos(2 * math.pi * (x - 46) / TILE_W)) ** 6   # noqa: E731
    for x in (30, 44, 60):
        _put(far, cypress(600 + x, 30 + x % 9, z6.CYPRESS), x, spit(x) + 2)
    _band(far, spit, (z6.GROUND['dark'], z6.GROUND['base'], z6.PEAT[1]), 60)
    far = low_mist(_finish(far, lv, horizon, 0.25), 24, Z6_MIST, 0.35)

    near = layer(*LAYERS['near'][:2])
    nh = near.size[1]
    ground = lambda x: nh - 12 + wsin(x, 2, 2.2)                             # noqa: E731
    _band(near, ground, (z6.GROUND['base'], z6.GROUND['light'], z6.GROUND['dark']), 27)
    _put(near, cypress(611, 58, z6.CYPRESS), 24, ground(24) + 3)
    _put(near, z6.snag(612, 38), 90, ground(90) + 2)
    _put(near, cypress(613, 48, z6.CYPRESS), 160, ground(160) + 3)
    _put(near, z6.snag(614, 28), 214, ground(214) + 2)
    for i, x in enumerate((52, 120, 184, 244)):
        _put(near, mk.reeds(620 + i, 8, 14, z6.REEDS), x, ground(x) + 2)
    near = low_mist(_finish(near, lv, horizon, 0.25), 36, Z6_MIST, 0.3)

    gr = _ground_strip(z6.GROUND, 36)
    d = ImageDraw.Draw(gr)
    for x0 in (20, 88):                      # charquitos de agua quieta
        for dx in (-GROUND_W, 0, GROUND_W):
            d.ellipse([x0 + dx, 14, x0 + dx + 16, 18], fill=z6.POOL['fill'])
            d.line([(x0 + dx + 3, 15), (x0 + dx + 9, 15)], fill=z6.POOL['light'])
    rnd = random.Random(36)
    for x in range(6, GROUND_W, 10):
        if rnd.random() < 0.55:
            _put(gr, mk.reeds(640 + x, 4, 8, z6.REEDS, heads=1), x, 17)
    gr = _finish(gr, lv)
    return {'sky': grade_flat(sky, lv), 'far': far, 'near': near, 'ground': gr}


# ---------------------------------------------------------------- zona 7: la guarida del Rey (tormenta, violeta)

Z7_MIST = C('#9a8cbc')      # la bruma lavanda a ras de suelo de la guarida: oscura pero no tétrica


def zone7():
    lv = z7.LEVEL
    horizon = C('#6a5c84')
    sky = sky_layer(C('#2e2840'), horizon)
    _cloud_band(sky, 6, 22, (z7.SKY[0], z7.SKY[1], z7.SKY[2], z7.SKY[1]), 6.0, k=(3, 7), amp=(4, 2))
    _cloud_band(sky, 44, 14, (z7.SKY[1], z7.SKY[2], z7.SKY[3]), 7.0, k=(2, 5), amp=(3, 2))

    far = layer(*LAYERS['far'][:2])
    fh = far.size[1]
    # la fortaleza en el horizonte: muralla almenada y torres como torres de ajedrez
    wall_top = fh - 22
    d = ImageDraw.Draw(far)
    d.rectangle([0, wall_top, TILE_W - 1, fh - 1], fill=C('#3a3248'))
    for x in range(0, TILE_W, 8):
        d.rectangle([x, wall_top - 4, x + 4, wall_top - 1], fill=C('#3a3248'))
    for i, (x, h, pal) in enumerate(((36, 64, z7.BLACK), (108, 84, z7.VIOLET), (176, 56, z7.BLACK), (230, 70, z7.VIOLET))):
        _put(far, z7.rook(700 + i, 14 + h // 8, h, pal, windows=2), x, fh - 6)
    # una torre rota entre las enteras: en la lejanía, para que no parezca una pieza de la carrera
    _put(far, z7.rook(715, 20, 44, z7.BLACK, windows=1, broken=True), 72, fh - 6)
    _profile(far, lambda x: fh - 8 + wsin(x, 4, 0.5), C('#2e2838'))
    far = low_mist(_finish(far, lv, horizon, 0.50), 30, Z7_MIST, 0.45)
    # ventanas encendidas en violeta (luz propia: después del oscurecido)
    glow = mk.emissive(C('#b07ef0'), lv)
    fp = far.load()
    for x, y in ((36, fh - 34), (108, fh - 46), (110, fh - 30), (176, fh - 28), (230, fh - 38)):
        for dx in (0, 1):
            for dy in (0, 1, 2):
                if fp[(x + dx) % TILE_W, y + dy][3]:
                    fp[(x + dx) % TILE_W, y + dy] = glow

    near = layer(*LAYERS['near'][:2])
    nh = near.size[1]
    ground = lambda x: nh - 12 + wsin(x, 3, 0.8)                             # noqa: E731
    _band(near, ground, (z7.GROUND['base'], z7.GROUND['light'], z7.GROUND['dark']), 28)
    _put(near, z7.wall(711, 60, 28, z7.WALL, windows=1), 40, ground(40) + 3)
    _put(near, mk.rock(712, 12, z7.RUBBLE), 96, ground(96) + 2)
    _put(near, mk.pillar(713, 32, z7.RUBBLE, w=8), 128, ground(128) + 2)
    _put(near, board_chunk(714, 4, 7, z7.BOARD['light'], z7.BOARD['dark'], z7.BOARD['joint'], z7.BOARD['void']),
         172, ground(172) + 2)
    _put(near, mk.rock(715, 10, z7.RUBBLE), 218, ground(218) + 2)
    for i, x in enumerate((70, 150, 246)):
        _put(near, mk.rock(720 + i, 9, z7.RUBBLE), x, ground(x) + 2)
    near = low_mist(_finish(near, lv, horizon, 0.30), 40, Z7_MIST, 0.35)
    # la grieta violeta que late en el suelo (aquí, quieta)
    npx = near.load()
    core = mk.emissive(z7.CRACK['core'], lv, 0.3)
    for k, x in enumerate(range(100, 122)):
        y = int(ground(x)) + 4 + (k // 3) % 2
        npx[x, y] = core

    gr = _ground_strip(z7.GROUND, 37)
    rnd = random.Random(37)
    for x in range(5, GROUND_W, 12):
        kind = rnd.random()
        if kind < 0.45:
            _put(gr, mk.rock(740 + x, 5, z7.RUBBLE), x, 17)
        elif kind < 0.75:
            _put(gr, board_chunk(750 + x, 2, 4, z7.BOARD['light'], z7.BOARD['dark'], z7.BOARD['joint'],
                                 z7.BOARD['void']), x, 18)
    gr = _finish(gr, lv)
    return {'sky': grade_flat(sky, lv), 'far': far, 'near': near, 'ground': gr}


# ---------------------------------------------------------------- borde de tierra (capa `ground`)

def _ground_strip(pal, seed):
    """La franja de tierra de la zona tras el tablero (filas 13–21) con su textura; lo de encima se pega después."""
    w, h = LAYERS['ground'][:2]
    img = layer(w, h)
    top = lambda x: 13 + (1 if _noise(x // 4, 0, seed, w // 4) < 0.35 else 0)  # noqa: E731
    _band(img, top, (pal['base'], pal['light'], pal['dark']), seed, w)
    return img


def _tuft(img, x, y, dark, light):
    w = img.size[0]
    px = img.load()
    for dx, hh in ((-1, 2), (0, 4), (1, 3), (2, 1)):
        for k in range(hh):
            px[(x + dx) % w, y - k] = light if k == hh - 1 else dark


def _flower(img, x, y, col, stem):
    w = img.size[0]
    px = img.load()
    for k in range(3):
        px[x % w, y - k] = stem
    for dx, dy in ((0, -4), (-1, -3), (1, -3), (0, -2)):
        px[(x + dx) % w, y + dy] = col
    px[x % w, y - 3] = C('#ffe27a')


def _weed(img, x, y, cols):
    w = img.size[0]
    px = img.load()
    for dx, hh in ((-2, 3), (0, 5), (2, 4)):
        for k in range(hh):
            px[(x + dx + (k // 3) * (1 if dx > 0 else -1 if dx < 0 else 0)) % w, y - k] = cols[0] if k < 2 else cols[1]


# ---------------------------------------------------------------- lo que exporta

BUILDERS = (zone1, zone2, zone3, zone4, zone5, zone6, zone7)
CLOUDS = {1: True, 2: True, 3: True, 4: False, 5: False, 6: False, 7: False}  # ¿pasan las nubes (blancas, de día) de `runner.json`?


def zones():
    """{número de zona: {capa: imagen}} de las siete zonas."""
    return {i + 1: build() for i, build in enumerate(BUILDERS)}


def zone_info():
    """{número de zona: {name, boss, darkness, points}} sacado de los módulos del mapa (la misma fuente que `map.json`)."""
    out = {}
    for mod in ZONE_MODULES:
        meta = _zone_meta(mod)
        out[mod.ZONE] = {'name': meta['name'], 'boss': meta['boss'], 'darkness': meta['darkness'],
                         'points': len(meta['points'])}
    return out


def compose(layers, width=240, distance=0, height=BASE_Y):
    """
    Lo que la app dibuja detrás de la carrera con estas capas (sin el astro, las nubes ni el tono del mundo): cada capa
    apoyada en `BASE_Y`, repetida a lo ancho y desplazada `distance × velocidad`. Sirve a la vista previa y a las pruebas.
    """
    out = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    for name in LAYER_ORDER:
        img = layers[name]
        w, h, speed = img.size[0], img.size[1], LAYERS[name][2]
        off = int(distance * speed) % w
        for x in range(-off, width, w):
            out.alpha_composite(img, (max(0, x), BASE_Y - h), (max(0, -x), 0))
    return out
