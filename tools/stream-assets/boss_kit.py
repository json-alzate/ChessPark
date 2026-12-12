"""
Piezas comunes de los seis jefes de zona (M11): las poses estándar, pies, ojos mareados, estrellas, el contorno y el
**escudo de armas** (`docs/personajes/jefes/README.md`, `docs/personajes/noche/protocolo-noche-2.md` §5).

Cada jefe es un módulo `boss_<animal>.py` con:

    META = {'id', 'animal', 'name', 'zone', 'plan', 'minutes', 'cell': (w, h), 'throws', 'notes'}
    P = {...}                                  # su paleta (claves de `monster_kit` + las suyas)
    def frame(**pose) -> PIL RGBA              # un cuadro de la celda exacta (ver `POSE_KEYS`)
    def head(d, cx, cy, k=1.0, eyes='open', mouth='smile')   # la cabeza, a escala `k` (cuadros, retrato y escudo)
    def projectile(phase=0) -> PIL RGBA        # lo que tira, suelto (para el juego), ~12×12
    def portrait() -> PIL RGBA                 # 48×48
    def emblem_large() -> PIL RGBA             # la cabeza (≈ 40×40) para el escudo de 64×72
    def emblem_small() -> PIL RGBA             # su cara del mapa de papel (20×20) para el escudo de 32×36

y `boss_kit.animations(frame)` le da las cuatro animaciones con las mismas poses para todos: `idle` (2), `throw` (3),
`hurt` (2) y `defeated` (2, mareado y sentado: nunca muerto).

Paleta: tonos oscuros pero nunca negro puro; contorno de 1 px con `pixel.outlined` (el de la manada). Determinista.
"""
import math

from PIL import Image, ImageDraw

import monster_kit as mk
from monster_kit import ell
from pixel import C, layer, outlined

LINE = C('#2a1c18')         # el contorno de los jefes y del escudo (el del mapa de papel y las zonas)

# ------------------------------------------------------------------ poses

# Dónde queda el puño respecto al hombro, en unidades de brazo (se multiplica por el largo `L` de cada jefe).
NEAR = {'rest': (0.25, 0.75), 'windup': (-0.55, -0.95), 'release': (1.0, -0.15), 'follow': (0.95, 0.25),
        'hurt': (-0.25, -1.0), 'hurt2': (0.1, -1.05), 'sit': (0.55, 0.5), 'cheer': (0.3, -1.0)}
FAR = {'rest': (0.2, 0.75), 'windup': (0.55, 0.35), 'release': (0.1, 0.75), 'follow': (-0.15, 0.75),
       'hurt': (0.45, -0.95), 'hurt2': (0.4, -1.0), 'sit': (0.45, 0.55), 'cheer': (0.5, -0.9)}

POSE_KEYS = ('dy', 'squash', 'near', 'far', 'eyes', 'mouth', 'hold', 'proj', 'stars', 'sit', 'phase')

# Dónde va el proyectil respecto al puño al soltarlo (`throw[1]`): delante de la mano, un poco por debajo del puño (nunca delante
# de la boca: parecería que se lo come). Cada jefe puede afinarlo con su propio `RELEASE`.
RELEASE = (10, 5)

# Las poses de las cuatro animaciones (las mismas para todos los jefes; las pruebas las reutilizan).
POSES = {
    'idle': [{}, dict(dy=1, squash=1, phase=1)],
    'throw': [
        dict(dy=-1, squash=-1, near='windup', far='windup', hold=True, mouth='grin'),
        dict(near='release', far='release', proj=1, mouth='open'),
        dict(dy=1, squash=1, near='follow', far='follow', proj=2, mouth='grin'),
    ],
    'hurt': [
        dict(dy=2, squash=3, near='hurt', far='hurt', eyes='x', mouth='hurt', stars=1),
        dict(dy=1, squash=2, near='hurt2', far='hurt2', eyes='x', mouth='hurt', stars=2),
    ],
    'defeated': [
        dict(sit=True, near='sit', far='sit', eyes='dizzy', mouth='dizzy', stars=3, phase=0),
        dict(sit=True, dy=1, near='sit', far='sit', eyes='dizzy', mouth='dizzy', stars=3, phase=1),
    ],
}
FPS = {'idle': 3, 'throw': 8, 'hurt': 8, 'defeated': 4}


def fist(shoulder, table, state, L):
    dx, dy = table[state]
    return (round(shoulder[0] + dx * L), round(shoulder[1] + dy * L))


def animations(frame):
    """Las cuatro animaciones de todos los jefes, con las mismas poses (cada jefe las dibuja a su manera)."""
    return {name: ([frame(**pose) for pose in poses], FPS[name]) for name, poses in POSES.items()}


# ------------------------------------------------------------------ piezas


def finish(im, pal):
    """Contorno de 1 px alrededor de todo (el lienzo crece 1 px por lado)."""
    return outlined(im, pal['outline'])


# Ojo mareado: una espiral fija de 7×7 (1 px de trazo) sobre un blanco redondo de 9×9; se ve igual en los dos ojos y a
# cualquier tamaño (con los arcos de PIL, un ojo pequeño salía como «◒», no como espiral).
SPIRAL = (
    '.#####.',
    '#.....#',
    '#.###.#',
    '#.#.#.#',
    '#.#...#',
    '#..###.',
    '.#.....',
)


def eye(d, pal, x, y, w, h, state):
    """Ojo grande y tierno (`monster_kit.eye`) más el mareado (`dizzy`: una espiral, nunca unas X). El mareado mide al
    menos 9×9 (centrado en la caja del ojo) para que la espiral se lea."""
    if state == 'dizzy':
        cx, cy = x + w // 2, y + h // 2
        rx, ry = max(4, w // 2), max(4, h // 2)
        ell(d, cx, cy, rx, ry, pal['eye_white'])
        for j, row in enumerate(SPIRAL):
            for i, c in enumerate(row):
                if c == '#':
                    d.point([(cx - 3 + i, cy - 3 + j)], fill=pal['pupil'])
        return
    st = {'x': 'gt'}.get(state, state)
    mk.eye(d, pal, x, y, w, h, st)


def mean_eye(d, pal, x, y, w, h, inner_right):
    """El ojo de jefe: claro, con la pupila pequeña mirando hacia dentro, el párpado caído en diagonal hacia la nariz (`inner_right`:
    la nariz queda a la derecha de este ojo) y una ceja gruesa que baja hacia el centro. Se lee «enfadado» a 1×."""
    ell(d, x + w // 2, y + h // 2, w // 2, h // 2, pal.get('eye_mean', pal['eye_white']))
    px = x + round(w * (0.62 if inner_right else 0.38))
    py = y + round(h * 0.6)
    ell(d, px, py, max(1, round(w * 0.22)), max(1, round(h * 0.26)), pal['pupil'])
    d.point([(px - 1 if inner_right else px + 1, py - 1)], fill=pal['shine'])
    lid = pal.get('lid', pal['coat'])
    hi, lo = y + round(h * 0.15), y + round(h * 0.55)
    outer_y, inner_y = (hi, lo) if inner_right else (lo, hi)
    left_y, right_y = (hi, lo) if inner_right else (lo, hi)
    d.polygon([(x - 1, y - 2), (x + w, y - 2), (x + w, right_y), (x - 1, left_y)], fill=lid)
    d.line([(x - 1, left_y), (x + w, right_y)], fill=pal['outline'])
    # la ceja: gruesa, separada 1 px del párpado y más baja junto a la nariz
    bl, br = (left_y - 4, right_y - 2) if inner_right else (left_y - 2, right_y - 4)
    d.line([(x - 2, bl), (x + w + 1, br)], fill=pal.get('brow', pal['outline']), width=2)


def eye_pair(d, pal, left, right, state):
    """Dos ojos: (x, y, w, h) del de atrás y del de adelante. Abiertos, de jefe (`mean_eye`: párpado caído y ceja enfadada). En
    el choque, «> <» (el de atrás «>», el de adelante «<»); cerrados y mareados, como los de la manada."""
    if state == 'x':
        mk.eye(d, pal, *left, 'gt')
        mk.eye(d, pal, *right, 'lt')
    elif state == 'open':
        mean_eye(d, pal, *left, True)
        mean_eye(d, pal, *right, False)
    else:
        eye(d, pal, *left, state)
        eye(d, pal, *right, state)


def fang(d, pal, x, y, size=2):
    """Un colmillo que asoma bajo el labio (la sonrisa de jefe): blanco, de `size` px de ancho y una punta."""
    d.rectangle([x, y, x + size - 1, y + 1], fill=pal['tooth'])
    d.point([(x + (size - 1) // 2, y + 2)], fill=pal['tooth'])


def chain(pts, step=1.0):
    """Interpola una cadena de (x, y, r) cada `step` px: sirve para colas, trompas y crines de grosor variable."""
    out = []
    for (x0, y0, r0), (x1, y1, r1) in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) / step))
        for i in range(n):
            t = i / n
            out.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t))
    out.append(pts[-1])
    return out


def tube(d, pts, dark, base, hi=None, rim=1, light=(-0.35, -0.35)):
    """Una forma de tubo esponjoso a lo largo de `pts` (x, y, r): borde oscuro de `rim` px, relleno y, si hay `hi`, una
    banda de luz continua hacia arriba a la izquierda (no manchas)."""
    path = chain(pts)
    for x, y, r in path:
        ell(d, round(x), round(y), round(r) + rim, round(r) + rim, dark)
    for x, y, r in path:
        ell(d, round(x), round(y), round(r), round(r), base)
    if hi is not None:
        for x, y, r in path:
            rr = max(1, round(r * 0.4))
            ell(d, round(x + r * light[0]), round(y + r * light[1]), rr, rr, hi)


def paw(d, pal, x, ground, far=False, lift=0, w=8, h=7, col=None, toes=True):
    """Pie grande y redondo (tipo zapatilla de peluche) centrado en `x`, apoyado en `ground - lift`."""
    c = col or (pal['cream_shade'] if far else pal['cream'])
    b = ground - lift
    d.rounded_rectangle([x - w, b - h, x + w, b], radius=3, fill=c)
    if toes:
        for tx in (x - w // 3, x + w // 3):
            d.line([(tx, b - 3), (tx, b - 1)], fill=pal['coat_dark'])


def sole(d, pal, x, y, r=6):
    """La planta del pie vista de frente (sentado): un óvalo crema con tres almohadillas rosadas."""
    ell(d, x, y, r, r + 1, pal['cream'])
    ell(d, x, y + 1, r - 3, r - 3, pal['pad'])
    for dx in (-3, 0, 3):
        ell(d, x + dx, y - r + 2, 1, 1, pal['pad'])


def stars(d, pal, kind, center, phase=0, spread=14, top=4):
    """Estrellitas del choque (`kind` 1 o 2: dos a cada lado) o las que dan vueltas sobre la cabeza del mareado (3).
    Ninguna sube de la fila `top` (la cruz y su contorno caben enteros en la celda)."""
    cx, cy = center
    if kind in (1, 2):
        pts = ((cx - spread, cy - 4), (cx + spread, cy - 8)) if kind == 1 else ((cx - spread + 3, cy - 8), (cx + spread - 2, cy - 3))
    else:
        pts = []
        for i in range(3):
            a = 2 * math.pi * (i / 3 + phase / 6)
            pts.append((round(cx + spread * math.cos(a)), round(cy + 3 * math.sin(a))))
    mk.stars(d, pal, [(x, max(top, y)) for x, y in pts])


def sweat(d, pal, x, y):
    """Gotita de apuro (azul claro), en el choque."""
    ell(d, x, y + 1, 1, 2, pal['sweat'])
    d.point([(x, y - 2)], fill=pal['sweat'])


def motion(out, y, x0, x1, color, offset=1):
    """Rayitas de velocidad detrás del proyectil, **por debajo** del sprite ya contorneado (sin contorno propio): solo se
    ven donde no hay jefe, nunca cruzan la cara. Devuelve la imagen nueva."""
    lines = layer(*out.size)
    d = ImageDraw.Draw(lines)
    for i, dy in enumerate((-2, 2)):
        d.line([(x0 + offset + i * 2, y + dy + offset), (x1 + offset, y + dy + offset)], fill=color)
    return Image.alpha_composite(lines, out)


def head_box(head, size, hx, hy, **kw):
    """La caja (x0, y0, x1, y1) de la cabeza dibujada sola en un lienzo de `size`, en coordenadas del cuadro ya contorneado
    (+1 px): sirve para comprobar que el proyectil no queda delante de la cara."""
    im = layer(*size)
    head(ImageDraw.Draw(im), hx, hy, **kw)
    x0, y0, x1, y1 = im.getbbox()
    return x0 + 1, y0 + 1, x1 + 1, y1 + 1


def horn(d, pal, cx, cy, lean=0, k=1.0):
    """Cuernito romo de monstruo (el de la manada, `monster_kit.horn`) con contorno de 1 px, para que se lea sobre el pelo:
    base en (cx, cy) y la punta redonda inclinada `lean` px. Se dibuja **antes** del pelo de la cabeza (la base queda debajo)."""
    rx, ry = max(2, round(3 * k)), max(3, round(4 * k))
    tx, ty = cx + lean, cy - ry
    ell(d, tx, ty, rx + 1, ry + 1, pal['outline'])
    ell(d, cx, cy, rx + 2, ry, pal['outline'])
    ell(d, tx, ty, rx, ry, pal['cream'])
    ell(d, cx, cy, rx + 1, ry - 1, pal['cream_shade'])
    d.point([(tx - (1 if lean >= 0 else -1), ty - ry + 2)], fill=pal['tooth'])


def mouth_box(head, size, hx, hy, colors, **kw):
    """La caja de la boca (los píxeles de los colores `colors`) de la cabeza dibujada sola, en coordenadas del cuadro ya
    contorneado (+1 px): sirve para comprobar que el puño de lanzar no llega a la boca."""
    im = layer(*size)
    head(ImageDraw.Draw(im), hx, hy, **kw)
    px = im.load()
    pts = [(x, y) for y in range(size[1]) for x in range(size[0]) if px[x, y] in colors]
    if not pts:
        return None
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return min(xs) + 1, min(ys) + 1, max(xs) + 2, max(ys) + 2


def paste_proj(im, sprite, x, y):
    """Pega el proyectil (en el lienzo sin contorno) con su centro en (x, y)."""
    im.alpha_composite(sprite, (x - sprite.size[0] // 2, y - sprite.size[1] // 2))


# ------------------------------------------------------------------ escudo de armas

# Campo por zona: de claro y cálido (1, el bosque al sol) a oscuro y frío (6, la costa de noche), con el eco del color de
# cada zona del mapa (`map_zoneN.py`). El metal del borde también se enfría: oro → oro viejo → bronce → peltre → plata.
FIELD = {
    1: C('#a8d860'),     # bosque: verde hoja al sol
    2: C('#e88a68'),     # praderas: amapolas al sol (coral)
    3: C('#3f9256'),     # selva: verde hondo
    4: C('#9a5040'),     # cañón: tierra roja a la sombra
    5: C('#5c4e2e'),     # sabana al anochecer: ocre apagado
    6: C('#1c3e50'),     # costa y pantano: azul de noche (la única fría de verdad)
    7: C('#2e3440'),     # el taller de Antirex: gris pizarra de forja
}
METAL = {
    1: (C('#ffe07a'), C('#f2c046'), C('#b8862a')),
    2: (C('#fbd877'), C('#e6b444'), C('#a87a28')),
    3: (C('#f0d080'), C('#d4a84a'), C('#9a742e')),
    4: (C('#e8c890'), C('#c49a5c'), C('#8a6638')),
    5: (C('#d8d0b8'), C('#ada58a'), C('#7e7860')),
    6: (C('#e4ecf4'), C('#a8b4c2'), C('#64707e')),
    7: (C('#ffe08a'), C('#d0a040'), C('#7a5a22')),    # latón, el metal de Antirex
}
# Reloj de arena (la «carga»): más grande cuanto más lento el plan. Alto en px del grande y del pequeño.
HOURGLASS = {1: (6, 4), 3: (7, 4), 5: (8, 5), 10: (10, 5), 20: (11, 6), 30: (13, 7)}
SAND = C('#f2c24a')
GLASS = C('#e6f2f4')

LARGE, SMALL = (64, 72), (32, 36)


def _mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)


def lighten(c, t):
    return _mix(c, (255, 255, 255), t)


def darken(c, t):
    return _mix(c, (0, 0, 0), t)


# Almenas de torre (las del grande): 3 merlones de 4 px que asoman 3 filas por encima del borde de arriba; dicen «ajedrez».
MERLON_W, MERLON_GAP, CROWN = 4, 3, 3


def shield_mask(w, h):
    """Escudo de punta (tipo «heater»): arriba recto con las esquinas redondeadas, lados rectos hasta algo menos de la
    mitad y luego una curva que cierra en punta abajo. El grande (≥ 48 px) lleva encima tres almenas de torre.
    Devuelve el conjunto de (x, y) opacos."""
    top = CROWN if w >= 48 else 0
    hh = h - top
    cx = (w - 1) / 2
    y0 = round(hh * 0.42)
    pts = set()
    for y in range(hh):
        if y <= y0:
            hw = w / 2
        else:
            t = (y - y0) / (hh - 1 - y0)
            hw = (w / 2) * (1 - t ** 1.7) ** 0.85
        for x in range(w):
            if abs(x - cx) <= hw - 0.5:
                pts.add((x, y + top))
    # esquinas de arriba redondeadas
    r = 2 if w >= 48 else 1
    for (x, y) in list(pts):
        for corner_x in (0, w - 1):
            yy = y - top
            if abs(x - corner_x) < r and yy < r and abs(x - corner_x) + yy < r + (1 if r == 2 else 0):
                pts.discard((x, y))
    if top:
        span = 3 * MERLON_W + 2 * MERLON_GAP
        x0 = (w - span) // 2
        for i in range(3):
            mx = x0 + i * (MERLON_W + MERLON_GAP)
            for y in range(top):
                for x in range(mx, mx + MERLON_W):
                    pts.add((x, y))
    return pts


def _rings(mask):
    """Distancia (en anillos de 4 vecinos) de cada píxel al borde del escudo: 0 = el anillo de fuera."""
    dist, frontier, rest = {}, set(), set(mask)
    for (x, y) in mask:
        if any((x + dx, y + dy) not in mask for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            frontier.add((x, y))
    k = 0
    while frontier:
        for p in frontier:
            dist[p] = k
        rest -= frontier
        nxt = set()
        for (x, y) in frontier:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + dx, y + dy)
                if q in rest:
                    nxt.add(q)
        frontier = nxt
        k += 1
    return dist


def hourglass(height):
    """Reloj de arena de `height` filas (con su contorno), en su capa: tapas de metal, vidrio claro y arena dorada abajo."""
    h = height
    w = max(3, h // 2 + 2) | 1          # impar: el cuello queda en el centro
    im = layer(w, h)
    px = im.load()
    cap = C('#a8743e')
    mid = (h - 1) / 2
    cx = w // 2
    for y in range(h):
        if y in (0, h - 1):
            for x in range(w):
                px[x, y] = cap
            continue
        hw = (abs(y - mid) / max(mid, 1)) * (w / 2 - 1)
        half = max(0, round(hw))
        lower = y > mid
        for x in range(cx - half, cx + half + 1):
            # arena: casi todo el bulbo de abajo y un poquito en el cuello de arriba
            sand = (lower and (y >= mid + 1 or h <= 4)) or (not lower and y >= mid - 0.5 and h > 5)
            px[x, y] = SAND if sand else GLASS
        if h >= 8:                      # el hilo de arena que cae
            px[cx, round(mid)] = SAND
    return outlined(im, LINE)


def crown_charge(height):
    """La carga del escudo del Rey (que no tiene plan ni reloj): una coronita de `height` filas con su contorno: banda,
    tres puntas con su bolita y una gema."""
    h = max(5, height)
    w = (h + 4) | 1
    im = layer(w, h)
    d = ImageDraw.Draw(im)
    band = max(2, h // 3)
    by = h - band
    tip = 1
    for x0, x1 in ((0, w // 2 - 1), (w // 4, w - 1 - w // 4), (w // 2 + 1, w - 1)):
        mid = (x0 + x1) // 2
        d.polygon([(x0, by), (mid, tip), (x1, by)], fill=SAND)
        d.point([(mid, tip - 1)], fill=SAND)
    d.rectangle([0, by, w - 1, h - 1], fill=SAND)
    d.line([(0, h - 1), (w - 1, h - 1)], fill=C('#a8743e'))
    d.point([(w // 2, by + band // 2 - (0 if band > 2 else 1))], fill=C('#ff6fe0'))
    return outlined(im, LINE)


def crest(zone, minutes, emblem, small=False):
    """Escudo de armas de un jefe: contorno, bordura de metal con remaches (el grande), campo del color de la zona con un
    damero sutil (el ajedrez), el emblema con un halo claro para que se despegue del campo y el reloj de arena abajo."""
    w, h = SMALL if small else LARGE
    mask = shield_mask(w, h)
    dist = _rings(mask)
    hi, metal, metal_dk = METAL[zone]
    field = FIELD[zone]
    field_alt = lighten(field, 0.08) if zone < 4 else lighten(field, 0.06)
    border = 2 if small else 4
    im = layer(w, h)
    px = im.load()
    cx = (w - 1) / 2
    for (x, y), k in dist.items():
        if k == 0:
            px[x, y] = LINE
        elif k <= border:
            # bordura de metal: luz arriba a la izquierda, sombra abajo a la derecha
            lit = (x - cx) / w - y / h
            col = hi if (k == 1 and lit > -0.35) else metal
            if k == border and not small:
                col = metal_dk
            if (x - cx) / w + y / h > 0.95 and k < border:
                col = metal_dk
            px[x, y] = col
        elif k == border + 1 and not small:
            px[x, y] = darken(field, 0.35)        # filo interior: separa la bordura del campo
        else:
            sq = 6 if not small else 4
            alt = ((x // sq) + (y // sq)) % 2 == 1
            px[x, y] = field_alt if (alt and not small) else field
    d = ImageDraw.Draw(im)
    if not small:
        # remaches del borde (en el centro de la bordura), como un escudo claveteado
        for y in (8, 19, 30):
            for x in (2, w - 3):
                d.rectangle([x, y, x + 1, y + 1], fill=hi)
                d.point([(x + 1, y + 1)], fill=metal_dk)
        for x in (8, 17, 45, 54):
            d.rectangle([x, CROWN + 2, x + 1, CROWN + 3], fill=hi)
            d.point([(x + 1, CROWN + 3)], fill=metal_dk)

    # emblema con halo claro (1 px) sobre el campo
    ew, eh = emblem.size
    ex = (w - ew) // 2
    ey = 3 if small else 7 + CROWN
    field_from = border if small else border + 1      # en el grande, el filo interior también es borde
    halo = layer(w, h)
    hal = halo.load()
    epx = emblem.load()
    halo_col = lighten(field, 0.45) if zone >= 3 else lighten(field, 0.55)
    for y in range(eh):
        for x in range(ew):
            if epx[x, y][3]:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    X, Y = ex + x + dx, ey + y + dy
                    if 0 <= X < w and 0 <= Y < h and dist.get((X, Y), 0) > field_from:
                        hal[X, Y] = halo_col
    im.alpha_composite(halo)
    # el emblema, recortado al campo: nunca pisa la bordura (donde se recorta, el filo oscuro hace de contorno)
    clip = layer(w, h)
    cpx = clip.load()
    for y in range(eh):
        for x in range(ew):
            X, Y = ex + x, ey + y
            if epx[x, y][3] and dist.get((X, Y), 0) > field_from:
                cpx[X, Y] = epx[x, y]
    im.alpha_composite(clip)

    # el reloj de arena (o, para el Rey, que no tiene plan, una coronita), en la punta
    hg = hourglass(HOURGLASS[minutes][1 if small else 0]) if minutes else crown_charge(5 if small else 9)
    gx = (w - hg.size[0]) // 2
    bottom = h - (4 if small else 7)
    im.alpha_composite(hg, (gx, bottom - hg.size[1]))
    return im


# ------------------------------------------------------------------ armadura de hojalata
#
# Los seis jefes animales llevan **armadura de hojalata** de Antirex (`docs/personajes/HISTORIA.md`): cuatro piezas que pierden
# una por golpe. Cada módulo `boss_<animal>.py` declara:
#
#     ARMOR = ('<pieza 1>', '<pieza 2>', '<pieza 3>', 'core')   # en el ORDEN EN QUE SE PIERDEN; la última siempre es `core`:
#                                                                # el peto con el engranaje-núcleo, que se rompe con el golpe final
#     def frame(..., armor=ARMOR_PIECES)      # `armor` = cuántas piezas lleva aún puestas (4 entero … 0 sin nada): lleva
#                                             # puestas `ARMOR[ARMOR_PIECES - armor:]`
#     def armor_piece(name) -> PIL RGBA       # la pieza suelta (la que sale volando al perderla), cabe en `PIECE_CELL`
#
# El exportador saca `idle`, `throw` y `hurt` con 4 piezas (los archivos de siempre) y con 3, 2 y 1 (`boss-<id>-<anim>-a<n>.png`);
# `defeated` va sin armadura (0) y con el engranaje roto en el suelo si el jefe quiere dibujarlo. Las piezas sueltas van en una
# tira (`boss-<id>-armor.png`), en el orden en que se pierden.

ARMOR_PIECES = 4
PIECE_CELL = (28, 28)

TIN = dict(
    tin=C('#b8c4d0'), tin_hi=C('#e4ecf4'), tin_mid=C('#94a2b2'), tin_dk=C('#66748a'), tin_deep=C('#3e4858'),
    brass=C('#e0b04a'), brass_hi=C('#ffe08a'), brass_dk=C('#a8762a'),
    core=C('#ff9a2a'), core_hi=C('#fff0a0'), core_dk=C('#b8501a'),
    steam=C('#eef4fa'), steam_dk=C('#c4d2e0'),
)


def worn(armor_order, armor):
    """Las piezas que aún lleva puestas con `armor` piezas (las últimas de la lista: se pierden de la primera a la última)."""
    return set(armor_order[ARMOR_PIECES - max(0, min(ARMOR_PIECES, armor)):])


def rivet(d, x, y, big=False):
    """Un remache de latón (1 px con su sombra; 2×2 si `big`)."""
    if big:
        d.rectangle([x, y, x + 1, y + 1], fill=TIN['brass'])
        d.point([(x, y)], fill=TIN['brass_hi'])
        d.point([(x + 1, y + 1)], fill=TIN['brass_dk'])
    else:
        d.point([(x, y)], fill=TIN['brass_hi'])
        d.point([(x + 1, y + 1)], fill=TIN['brass_dk'])


def plate(d, pts, light=True):
    """Una placa de hojalata con la forma del polígono `pts`: relleno de lata, borde de 1 px más oscuro abajo y a la derecha y un
    filo de luz arriba a la izquierda (la lata brilla). Devuelve la caja (x0, y0, x1, y1)."""
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    d.polygon(pts, fill=TIN['tin_dk'])
    inner = [(x + (1 if x < (min(xs) + max(xs)) / 2 else -1), y + (1 if y < (min(ys) + max(ys)) / 2 else -1)) for x, y in pts]
    d.polygon(inner, fill=TIN['tin'])
    if light:
        top = min(ys)
        for (x0, y0), (x1, y1) in zip(inner, inner[1:] + inner[:1]):
            if y0 <= top + 2 and y1 <= top + 2:
                d.line([(x0, y0), (x1, y1)], fill=TIN['tin_hi'])
    return min(xs), min(ys), max(xs), max(ys)


def gear(d, cx, cy, r, teeth=8, phase=0.0, body=None, hi=None, dk=None, hub=None):
    """Un engranaje de radio `r` (con dientes de 1–2 px) centrado en (cx, cy); `phase` lo gira (en dientes). Por defecto, de latón."""
    body = body or TIN['brass']
    hi = hi or TIN['brass_hi']
    dk = dk or TIN['brass_dk']
    for i in range(teeth):
        a = 2 * math.pi * (i + phase) / teeth
        tx, ty = cx + math.cos(a) * (r + 1), cy + math.sin(a) * (r + 1)
        d.rectangle([round(tx) - 1, round(ty) - 1, round(tx), round(ty)], fill=dk)
    ell(d, cx, cy, r, r, dk)
    ell(d, cx, cy, r - 1, r - 1, body)
    if r >= 3:
        d.point([(cx - r // 2, cy - r // 2)], fill=hi)
    ell(d, cx, cy, max(1, r // 3), max(1, r // 3), hub or TIN['tin_deep'])


def core(d, cx, cy, r=5, phase=0.0, broken=False):
    """El **engranaje-núcleo** de Antirex en el peto: un engranaje de latón con el centro que brilla naranja (la potencia que le dio).
    Roto (`broken`), sin brillo y con una muesca."""
    gear(d, cx, cy, r, teeth=8, phase=phase)
    if broken:
        ell(d, cx, cy, max(1, r // 2), max(1, r // 2), TIN['tin_deep'])
        d.line([(cx, cy), (cx + r, cy - r)], fill=TIN['tin_deep'])
        return
    ell(d, cx, cy, max(1, r // 2), max(1, r // 2), TIN['core'])
    d.point([(cx - 1, cy - 1)], fill=TIN['core_hi'])


def puff(d, x, y, r=2):
    """Una bocanada de vapor (blanca con su sombra)."""
    ell(d, x + 1, y + 1, r, r, TIN['steam_dk'])
    ell(d, x, y, r, r, TIN['steam'])


def piece_cell(im):
    """Centra una pieza suelta (ya contorneada) en la celda común `PIECE_CELL`."""
    cw, ch = PIECE_CELL
    if im.size[0] > cw or im.size[1] > ch:
        raise ValueError(f'la pieza mide {im.size} y la celda {PIECE_CELL}')
    out = layer(cw, ch)
    out.alpha_composite(im, ((cw - im.size[0]) // 2, (ch - im.size[1]) // 2))
    return out


def armored_animations(frame, extra=None):
    """Las animaciones de un jefe con armadura: las de siempre con las cuatro piezas (`defeated` sin ninguna) y, aparte,
    `idle`/`throw`/`hurt` con 3, 2 y 1 piezas. Devuelve (base, por_nivel) con por_nivel[n][anim] = (cuadros, fps)."""
    base = {}
    for name, poses in POSES.items():
        armor = 0 if name == 'defeated' else ARMOR_PIECES
        base[name] = ([frame(armor=armor, **pose) for pose in poses], FPS[name])
    if extra:
        base.update(extra)
    levels = {}
    for n in range(ARMOR_PIECES - 1, 0, -1):
        levels[n] = {name: ([frame(armor=n, **pose) for pose in POSES[name]], FPS[name]) for name in ('idle', 'throw', 'hurt')}
    return base, levels
