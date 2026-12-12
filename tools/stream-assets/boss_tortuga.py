"""
Jefa de la zona 6 (la costa, el pantano y la laguna, de noche): **Nitro**, la tortuga, plan Clásica (30 min).
Ficha: `docs/personajes/jefes/tortuga.md`.

Una tortuga de tierra **de perfil y a cuatro patas** (la silueta que se lee «tortuga» a cualquier tamaño): un **caparazón alto y
abovedado** con placas claras y anillos de crecimiento, la cabeza que asoma con un **cuello arrugado** hacia delante y patitas cortas
como columnas, con uñas. Quería no volver a ser la más lenta y Antirex le dio la patineta con cohetes (se dibuja en el juego,
`rendering/boss-rides.ts`) y su **armadura de hojalata** de piloto, que pierde pieza a pieza (`ARMOR`, en el orden en que se pierden):

1. `propulsores`: dos tubos de escape de hojalata con tobera de latón, clavados arriba y atrás del caparazón, que escupen llamas
   (cambia la silueta: se le van los «cuernos» de la espalda);
2. `placas`: el anillo de cinco placas de hojalata remachadas que cubre lo alto de la cúpula (al perderlas, el caparazón se ve
   entero de color ámbar);
3. `casco`: el casco de piloto de hojalata, ceñido, con el rayo naranja de «Nitro» en el costado y las gafas de latón subidas;
4. `core`: el peto redondo de hojalata del pecho con el **engranaje-núcleo** que brilla naranja (al vencerla se rompe y cae al
   suelo).

Tira **caparazones** verdes. Al vencerla devuelve el **molde de galletas** del panadero. Todo determinista.
"""
import math

from PIL import ImageDraw

import boss_kit as bk
import monster_kit as mk
from monster_kit import ell
from pixel import C, layer

META = {'id': 'tortuga', 'animal': 'tortuga', 'name': 'Nitro', 'zone': 6, 'plan': 'Clásica', 'minutes': 30,
        'cell': (112, 76), 'throws': 'caparazones verdes',
        'notes': 'tortuga de tierra de perfil, a cuatro patas, con caparazón alto de placas ámbar y cuello arrugado; armadura '
                 'de hojalata de piloto que pierde pieza a pieza (propulsores, placas, casco con gafas y el peto con el '
                 'engranaje-núcleo); tira caparazones verdes desde su patineta con cohetes'}

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

# En el orden en que se pierden (la última, siempre el peto con el engranaje-núcleo).
ARMOR = ('propulsores', 'placas', 'casco', 'core')

T = bk.TIN
P = dict(
    # la piel: verde oliva claro (se despega del pantano de noche) con escamas más oscuras
    skin=C('#a6c868'), skin_hi=C('#d0e496'), skin_dk=C('#6e9a42'), skin_deep=C('#4a6e2e'),
    throat=C('#e4e8a8'), claw=C('#f4ecd0'), claw_dk=C('#b8ac88'),
    # el caparazón: placas ámbar con el centro claro y las juntas de chocolate
    seam=C('#4a2814'), scute_dk=C('#9a5424'), scute=C('#cc7e32'), scute_hi=C('#eaa64a'), scute_lt=C('#f8cc72'),
    marg=C('#a8602a'), marg_dk=C('#7a4220'), marg_hi=C('#c8803a'),
    plastron=C('#f0d890'), plastron_dk=C('#c8a660'),
    # el casco de piloto
    stripe=C('#ff6a2a'), stripe_hi=C('#ffb070'), stripe_dk=C('#c03e1a'), lens=C('#6ad4ee'), lens_hi=C('#e8fbff'),
    lens_dk=C('#2e7a9a'),
    flame=C('#ff7a1a'), flame_hi=C('#ffd04a'), flame_lt=C('#fff4b0'),
    # lo que tira: un caparazón verde
    shell_g=C('#3e9a4a'), shell_gd=C('#256a34'), shell_gl=C('#8ad46e'), shell_rim=C('#f0d890'),
    # claves que leen `monster_kit` y `boss_kit`
    coat=C('#a6c868'), coat_mid=C('#d0e496'), coat_dark=C('#6e9a42'), lid=C('#a6c868'), brow=C('#3a5424'),
    cream=C('#f0d890'), cream_shade=C('#c8a660'), tooth=C('#fffaf0'),
    pupil=C('#2a1a14'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), eye_mean=C('#fff6d8'), outline=bk.LINE,
    mouth=C('#3a2418'), tongue=C('#ff8f78'), blush=C('#a6c868'),
    star=C('#ffd24a'), pad=C('#c8a660'), sweat=C('#9fd8ff'),
)

RELEASE = bk.RELEASE

# Dónde va todo, en coordenadas del cuerpo: el origen es el centro de la base del caparazón (`SX`, `SB` en el lienzo sin
# contorno, de pie). `u` crece hacia delante (la derecha) y `v` hacia abajo.
SX, SB = 44, 58
RX, RY = 31, 32                 # el caparazón: media anchura y alto de la cúpula
HEAD = (42, -22)                # centro de la cabeza (de pie: (86, 36) en el lienzo)
NECK = (23, -8)                 # de donde sale el cuello
PETO = (27, -5)                 # centro del peto con el engranaje-núcleo
LEGS = {'near_front': (20, -1), 'far_front': (31, -2), 'near_hind': (-19, -1), 'far_hind': (-6, -2)}
MARGIN = 7                      # alto de la banda de placas del borde (las marginales)

# Dónde queda la pata de delante (la que lanza) respecto al hombro, en px, en cada pose del kit. `None`: apoyada en el suelo.
NEAR_LEG = {'rest': None, 'windup': (-4, -14), 'release': (13, -7), 'follow': (12, 1), 'hurt': (13, -3), 'hurt2': (14, 0),
            'sit': (12, 4), 'cheer': (3, -14)}
FAR_LEG = {'rest': None, 'windup': None, 'release': None, 'follow': None, 'hurt': (12, -7), 'hurt2': (13, -5),
           'sit': (14, 6), 'cheer': (8, -12)}


# ------------------------------------------------------------------ el caparazón (píxel a píxel: también sirve inclinado)


def _label(u, v, rx, ry, mb):
    """Qué placa del caparazón cae en (u, v) (coordenadas del caparazón, origen en el centro de la base): `None` fuera;
    `('m', i)` las marginales del borde de abajo, `('t', i)` el anillo de arriba y `('c', i)` las tres grandes del centro."""
    if v > 2 or v < -ry - 1:
        return None
    if v > 0:
        # el labio del borde, que asoma 2 px por debajo de la base (algo más corto que la cúpula)
        if abs(u) > rx - 2 - v:
            return None
    elif (u / (rx + 0.5)) ** 2 + (v / (ry + 0.5)) ** 2 > 1:
        return None
    if v > -mb:
        seg = max(4, round(rx / 4))
        return ('m', math.floor((u + rx) / seg))
    vb = v + mb                                 # 0 en lo alto de la banda
    rb = ry - mb
    e = math.hypot(u / rx, vb / rb)
    if e > 0.66:
        phi = math.atan2(-vb, u)                # 0 delante, pi detrás
        return ('t', min(4, max(0, int(phi / (math.pi / 5)))))
    w = 2 * rx * 0.66
    return ('c', min(2, max(0, int((u + rx * 0.66) / (w / 3)))))


def shell_pixels(ox, oy, rx, ry, angle=0.0, plates=False, mb=MARGIN, only=None):
    """El caparazón en un dict {(x, y): color}: la cúpula alta con las placas ámbar (anillos de crecimiento: junta oscura,
    borde, placa y centro claro), luz arriba a la izquierda y la banda de marginales abajo. (`ox`, `oy`) es el centro de la
    base en el lienzo y `angle` lo inclina (radianes; positivo, la parte de delante sube). Con `plates`, las cinco placas del
    anillo de arriba van cubiertas de hojalata remachada. `only`: devuelve solo los píxeles de esas placas (para la pieza suelta)."""
    ca, sa = math.cos(angle), math.sin(angle)
    reach = int(max(rx, ry) + 4)
    labels = {}
    local = {}
    for y in range(oy - reach - 2, oy + reach + 2):
        for x in range(ox - reach - 2, ox + reach + 2):
            dx, dy = x + 0.5 - ox, y + 0.5 - oy
            u = ca * dx - sa * dy
            v = sa * dx + ca * dy
            lab = _label(u, v, rx, ry, mb)
            if lab is not None:
                labels[(x, y)] = lab
                local[(x, y)] = (u, v)
    # distancia a la junta más cercana (anillos de crecimiento)
    dist = {}
    frontier = []
    for (x, y), lab in labels.items():
        nb = [labels.get((x + ddx, y + ddy)) for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        if any(n is not None and n != lab for n in nb):
            dist[(x, y)] = 0
            frontier.append((x, y))
    for (x, y) in labels:
        if (x, y) not in dist and any((x + ddx, y + ddy) not in labels for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            dist[(x, y)] = 1
            frontier.append((x, y))
    while frontier:
        nxt = []
        for (x, y) in frontier:
            for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + ddx, y + ddy)
                if q in labels and q not in dist:
                    dist[q] = dist[(x, y)] + 1
                    nxt.append(q)
        frontier = nxt
    out = {}
    for p, lab in labels.items():
        u, v = local[p]
        dd = dist.get(p, 9)
        lit = -u / rx * 0.55 - (v / ry) * 0.9           # > 0.6: arriba a la izquierda (luz); < 0.15: abajo a la derecha
        if lab[0] == 'm':
            col = P['seam'] if dd == 0 else (P['marg_dk'] if dd == 1 else P['marg'])
            if dd >= 2 and v < -mb + 3 and lit > 0.25:
                col = P['marg_hi']
        elif plates and lab[0] == 't':
            col = P['seam'] if dd == 0 else (T['tin_dk'] if dd == 1 else (T['tin'] if lit < 0.75 else T['tin_hi']))
            if dd >= 2 and lit < 0.42:
                col = T['tin_mid']
        else:
            ramp = (P['seam'], P['scute_dk'], P['scute'], P['scute'], P['scute_hi'], P['scute_hi'], P['scute_lt'])
            col = ramp[min(dd, len(ramp) - 1)]
            if lit < 0.35 and dd >= 2:
                col = ramp[max(1, min(dd, len(ramp) - 1) - 2)]
            elif lit > 0.9 and 1 <= dd:
                col = ramp[min(len(ramp) - 1, dd + 2)]
        out[p] = col
    if plates:
        # los remaches: dos por placa, por el centro de la placa (a lo largo del anillo)
        for i in range(5):
            pts = [p for p, lab in labels.items() if lab == ('t', i)]
            if not pts:
                continue
            top = max(dist.get(p, 0) for p in pts)
            mid = [p for p in pts if dist.get(p, 0) >= top - 1]
            mid.sort(key=lambda p: math.atan2(-local[p][1] - mb, local[p][0]))
            for f in ((0.5,) if len(mid) < 6 else (0.2, 0.8)):
                x, y = mid[int(f * (len(mid) - 1))]
                out[(x, y)] = T['brass_hi']
                if out.get((x + 1, y + 1)) in (T['tin'], T['tin_hi'], T['tin_mid']):
                    out[(x + 1, y + 1)] = T['brass_dk']
    if only is not None:
        out = {p: c for p, c in out.items() if labels[p] in only}
    return out


def paint(im, pixels):
    """Pinta un dict {(x, y): color} en la imagen (lo que cae fuera se ignora)."""
    px = im.load()
    w, h = im.size
    for (x, y), col in pixels.items():
        if 0 <= x < w and 0 <= y < h:
            px[x, y] = col


# ------------------------------------------------------------------ piezas del cuerpo


def leg_column(d, x, top, ground, far=False, w=5, lean=0):
    """Pata corta y robusta, de columna (como la de un elefante pequeño), que baja de `top` al suelo: el muslo ancho, el tobillo
    algo más fino, el pie ancho y tres uñas claras delante; `lean` adelanta (o atrasa) el pie."""
    base, dark = (P['skin_dk'], P['skin_deep']) if far else (P['skin'], P['skin_dk'])
    ank = ground - 5
    d.polygon([(x - w - 1, top), (x + w + 1, top), (x + w + lean, ank), (x - w + 1 + lean, ank)], fill=base)
    d.rounded_rectangle([x - w - 1 + lean, ank - 1, x + w + 1 + lean, ground], radius=2, fill=base)
    d.line([(x + w, top + 2), (x + w - 1 + lean, ank)], fill=dark)                  # la sombra, detrás de la luz
    if not far:
        d.line([(x - w, top + 2), (x - w + 1 + lean, ank - 1)], fill=P['skin_hi'])
        for i, yy in enumerate(range(top + 3, ank, 3)):                          # escamas
            d.point([(x - 2 + (i % 2) * 3 + lean * (yy - top) // max(1, ank - top), yy)], fill=dark)
        d.line([(x - w + lean, ank + 1), (x + w + lean, ank + 1)], fill=dark)    # el pliegue del tobillo
    for cx in (x + w - 4 + lean, x + w - 1 + lean, x + w + 2 + lean):
        d.rectangle([cx, ground - 1, cx + 1, ground], fill=P['claw'] if not far else P['claw_dk'])


def leg_raised(d, shoulder, foot, far=False):
    """Pata levantada (para lanzar, en el choque o sentada): un tubo de piel que se afina del hombro al pie y el pie redondo
    con sus uñas."""
    base, dark = (P['skin_dk'], P['skin_deep']) if far else (P['skin'], P['skin_dk'])
    bk.tube(d, [(shoulder[0], shoulder[1], 4), (foot[0], foot[1], 3)], dark, base, None if far else P['skin_hi'])
    fx, fy = foot
    ell(d, fx, fy, 5, 4, dark)
    ell(d, fx, fy, 4, 3, base)
    ang = math.atan2(fy - shoulder[1], fx - shoulder[0])
    for da in (-0.7, 0.0, 0.7):
        cx_, cy_ = fx + math.cos(ang + da) * 5, fy + math.sin(ang + da) * 5
        d.rectangle([round(cx_) - 1, round(cy_) - 1, round(cx_), round(cy_)], fill=P['claw'] if not far else P['claw_dk'])


def tail(d, x, y, sit=False):
    """La colita: un pico corto y romo que asoma por detrás, bajo el borde del caparazón."""
    d.polygon([(x + 4, y - 3), (x - 6, y + (3 if not sit else 1)), (x + 4, y + 3)], fill=P['skin_dk'])
    d.line([(x + 3, y - 2), (x - 4, y + 2)], fill=P['skin'])


def neck(d, base, head_c, short=False):
    """El cuello arrugado que sale del caparazón hacia la cabeza, con sus pliegues (lo más «tortuga» después del caparazón)."""
    bx, by = base
    hx, hy = head_c
    pts = [(bx, by, 6), (hx - 6, hy + 5, 5)]
    bk.tube(d, pts, P['skin_dk'], P['skin'], None)
    # la garganta clara por debajo
    path = bk.chain(pts)
    for x, y, r in path:
        ell(d, round(x + 1), round(y + r * 0.45), max(1, round(r * 0.55)), max(1, round(r * 0.4)), P['throat'])
    # pliegues: arcos oscuros cruzando el cuello
    n = 2 if short else 3
    for i in range(n):
        t = (i + 1) / (n + 1)
        x = bx + (hx - 6 - bx) * t
        y = by + (hy + 5 - by) * t
        d.arc([round(x) - 3, round(y) - 5, round(x) + 3, round(y) + 5], 300, 60, fill=P['skin_deep'])


def peto(d, cx, cy, phase=0, k=1.0):
    """El peto de hojalata del pecho, atornillado al frente del caparazón, con el engranaje-núcleo que brilla."""
    s = lambda v: max(1, round(v * k))
    # un escudo redondeado: ancho arriba (cuelga del cuello) y en curva abajo, con el ribete de latón
    ell(d, cx, cy, s(8), s(9), T['brass_dk'])
    ell(d, cx, cy - 1, s(7), s(8), T['brass'])
    ell(d, cx, cy, s(6), s(7), T['tin_dk'])
    ell(d, cx, cy - 1, s(6), s(7), T['tin'])
    ell(d, cx + s(3), cy + s(1), s(3), s(5), T['tin_mid'])
    ell(d, cx - s(3), cy - s(5), s(2), 1, T['tin_hi'])
    for rx_, ry_ in ((cx - s(5), cy - s(4)), (cx + s(4), cy - s(5)), (cx, cy + s(6))):
        bk.rivet(d, rx_, ry_)
    bk.core(d, cx, cy, r=s(4) + (1 if k >= 1 else 0), phase=phase * 0.5)


def thrusters(d, u0, v0, T_, phase=0, k=1.0):
    """Los dos propulsores de hojalata clavados arriba y atrás del caparazón: tubos inclinados hacia atrás con abrazaderas de
    latón y la boquilla ensanchada. `T_` pasa de coordenadas del cuerpo al lienzo. Devuelve dónde quedan las dos boquillas
    (para la llama y el vapor, que se pintan encima sin contorno)."""
    tips = []
    for i, (du, dv, length) in enumerate(((0, 0, 17), (9, -3, 15))):
        bu, bv = u0 + du * k, v0 + dv * k
        # dirección: hacia atrás y arriba
        ax, ay = -0.62, -0.78
        x0, y0 = T_(bu, bv)
        x1, y1 = T_(bu + ax * length * k, bv + ay * length * k)
        far = i == 1
        dark = T['tin_deep'] if far else T['tin_dk']
        body = T['tin_mid'] if far else T['tin']
        r = max(2, round(3 * k))
        bk.tube(d, [(x0, y0, r), (x1, y1, r)], dark, body, None if far else T['tin_hi'])
        # la base atornillada al caparazón
        ell(d, round(x0), round(y0), r + 2, r, T['brass_dk'])
        ell(d, round(x0), round(y0) - 1, r + 1, r - 1, T['brass'])
        # una abrazadera a media altura
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2
        d.line([(round(mx - r * 0.8), round(my - r * 0.6) + 1), (round(mx + r * 0.8), round(my + r * 0.6) + 1)],
               fill=T['brass_dk'], width=2)
        # la boquilla de latón: un cono que se ensancha hacia la punta (la tobera del cohete)
        bx_, by_ = x1 + ax * 2 * k, y1 + ay * 2 * k
        bk.tube(d, [(x1, y1, r - 1), (bx_, by_, r)], T['brass_dk'], T['brass'], None)
        d.line([(round(bx_ - ay * r), round(by_ + ax * r)), (round(bx_ + ay * r), round(by_ - ax * r))], fill=T['brass_hi'])
        d.point([(round(bx_ + ax * (r + 1)), round(by_ + ay * (r + 1)))], fill=T['tin_deep'])
        tips.append((bx_ + ax * (r + 1), by_ + ay * (r + 1)))
    return tips


def flames(out, tips, phase=0, big=False, off=1):
    """La llamita de los propulsores (encima, sin contorno: es fuego) y una bocanada de vapor."""
    d = ImageDraw.Draw(out)
    for i, (x, y) in enumerate(tips):
        x, y = x + off, y + off
        n = (4 if big else 2) + ((i + phase) % 2)
        ax, ay = -0.62, -0.78
        for j in range(n, 0, -1):
            cx_, cy_ = x + ax * j * 1.4, y + ay * j * 1.4
            r = max(1, round((n - j + 2) * 0.6))
            col = P['flame'] if j > n * 0.5 else P['flame_hi']
            ell(d, round(cx_), round(cy_), r, r, col)
        ell(d, round(x), round(y), 1, 1, P['flame_lt'])
    return out


# ------------------------------------------------------------------ la cabeza y el casco


def helmet(d, cx, cy, k=1.0, lens=True):
    """El casco de piloto de hojalata, de perfil: cúpula ceñida que tapa la coronilla y la nuca, el rayo naranja de «Nitro» en
    el costado, ribete de latón, el barboquejo y las gafas de piloto de latón subidas en la frente."""
    s = lambda v: round(v * k)
    bx, by, a, b = cx - s(1), cy - s(1), s(12), s(11)
    t0, t1 = 152, 308                                  # el borde: bajo en la nuca, alto en la frente (deja ver el ojo)
    pt = lambda t, da=0, db=0: (bx + (a + da) * math.cos(math.radians(t)), by + (b + db) * math.sin(math.radians(t)))
    # la cúpula de hojalata, ceñida a la cabeza, con su luz arriba a la izquierda y la sombra delante
    d.chord([bx - a - 1, by - b - 1, bx + a + 1, by + b + 1], t0 - 2, t1 + 2, fill=T['tin_dk'])
    d.chord([bx - a, by - b, bx + a, by + b], t0, t1, fill=T['tin'])
    d.chord([bx - a + s(3), by - b + s(1), bx + a, by + b], 285, t1, fill=T['tin_mid'])
    d.arc([bx - a + 1, by - b + 1, bx + a - 1, by + b - 1], 205, 245, fill=T['tin_hi'], width=max(1, s(2)))
    # el rayo naranja de «Nitro» en el costado, grande y con su sombra
    bolt = [(3, -11), (-6, -5), (-1, -5), (-7, 2), (4, -7), (-1, -7), (6, -11)]
    pts = [(cx - s(3) + s(x), cy + s(y)) for x, y in bolt]
    d.polygon([(x + 1, y + 1) for x, y in pts], fill=P['stripe_dk'])
    d.polygon(pts, fill=P['stripe'])
    d.line([pts[0], pts[1]], fill=P['stripe_hi'])
    # el ribete de latón del borde y el barboquejo
    p0, p1 = pt(t0), pt(t1)
    d.line([p0, p1], fill=T['brass_dk'], width=2)
    d.line([(p0[0], p0[1] - 1), (p1[0], p1[1] - 1)], fill=T['brass'])
    d.line([(p0[0] + s(4), p0[1] - s(1)), (p0[0] + s(6), cy + s(7))], fill=T['brass_dk'])
    bk.rivet(d, round(p0[0]) + s(2), round(p0[1]) - s(3))
    if lens:
        # las gafas de piloto subidas en la frente: aro de latón y cristal azul con su brillo, y la correa
        gx, gy = cx + s(3), cy - s(10)
        d.line([(gx - s(3), gy + 1), (cx - s(7), cy - s(10))], fill=T['tin_deep'], width=2)
        ell(d, gx, gy, s(4), s(3), T['brass_dk'])
        ell(d, gx, gy, s(3), s(2) + (1 if k > 1.2 else 0), T['brass'])
        ell(d, gx, gy, max(1, s(2)), max(1, s(2) - 1), P['lens'])
        d.point([(gx - 1, gy - 1)], fill=P['lens_hi'])
        d.point([(gx + 1, gy + 1)], fill=P['lens_dk'])


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', helm=True, rim=False):
    """La cabeza de perfil, mirando a la derecha: cráneo redondo con escamas oscuras arriba, hocico romo con el pico de tortuga
    y la fosa nasal, garganta clara, un ojo de jefe (párpado caído y ceja) y la boca larga de tortuga con la comisura hacia
    arriba (sonrisa de piloto). Con `helm`, el casco de hojalata."""
    s = lambda v: round(v * k)
    if rim:
        ell(d, cx - s(1), cy, s(11) + 1, s(9) + 1, P['outline'])
        ell(d, cx + s(7), cy + s(1), s(6) + 1, s(6) + 1, P['outline'])
    ell(d, cx - s(1), cy, s(11), s(9), P['skin'])
    ell(d, cx + s(7), cy + s(1), s(6), s(6), P['skin'])
    ell(d, cx + s(1), cy + s(5), s(9), s(4), P['throat'])                        # la garganta y la mandíbula
    ell(d, cx + s(3), cy - s(5), s(6), s(2), P['skin_hi'])
    for ex, ey in ((-7, -4), (-9, 0), (-5, -7), (-3, 1)):
        d.rectangle([cx + s(ex), cy + s(ey), cx + s(ex) + 1, cy + s(ey) + 1], fill=P['skin_dk'])    # escamas
    d.point([(cx + s(12), cy - s(1))], fill=P['skin_deep'])                     # la fosa nasal
    # la boca: larga, del pico hacia atrás, con la comisura hacia arriba
    mx, my = cx + s(13), cy + s(3)
    back = cx - s(1)
    if mouth in ('open', 'grin'):
        drop = s(4) if mouth == 'open' else s(2)
        d.polygon([(mx, my), (back + s(2), my - 1), (back, my - s(2)), (back + s(3), my + drop), (mx - s(2), my + drop - 1)],
                  fill=P['mouth'])
        if mouth == 'open':
            ell(d, back + s(6), my + drop - s(1), s(3), 1, P['tongue'])
        d.line([(mx - s(1), my), (mx, my + 1)], fill=P['skin_dk'])            # el pico
    elif mouth in ('hurt', 'dizzy'):
        d.line([(mx, my + 1), (mx - s(3), my - 1), (mx - s(6), my + 1), (mx - s(9), my - 1), (back, my + 1)], fill=P['mouth'])
    else:
        d.line([(mx, my), (back + s(3), my + 1)], fill=P['mouth'])
        d.line([(back + s(3), my + 1), (back, my - s(2))], fill=P['mouth'])
        d.point([(back - 1, my - s(3))], fill=P['mouth'])
    d.point([(mx + 1, my - 1)], fill=P['skin_dk'])                               # la punta del pico, en gancho
    if helm:
        helmet(d, cx, cy, k)
    # el ojo (uno: de perfil)
    ex, ey, ew, eh = cx + s(2), cy - s(4), max(4, s(6)), max(5, s(7))
    if eyes == 'open':
        bk.mean_eye(d, P, ex, ey, ew, eh, True)
    elif eyes == 'x':
        mk.eye(d, P, ex, ey, ew, eh, 'lt')
    else:
        bk.eye(d, P, ex, ey, ew, eh, eyes)


# ------------------------------------------------------------------ cuadros


def _pose_geom(dy=0, squash=0, sit=False, phase=0):
    """El origen del cuerpo en el lienzo, el ángulo (sentada, inclinada hacia atrás) y la función que pasa de coordenadas
    del cuerpo al lienzo."""
    if sit:
        angle = 0.36                                  # unos 20°: sentada sobre la cola, el pecho hacia delante
        ox, oy = SX - 4, GROUND - 13 + dy             # la esquina de atrás del caparazón, apoyada en el suelo
    else:
        angle = 0.0
        ox, oy = SX, SB + dy
    ca, sa = math.cos(angle), math.sin(angle)

    def to(u, v):
        return ox + ca * u + sa * v, oy - sa * u + ca * v

    return ox, oy, angle, to


def _head_at(dy=0, phase=0, sit=False, eyes='open', mouth='smile', squash=0, **_pose):
    _, _, _, to = _pose_geom(dy, squash, sit, phase)
    hu, hv = HEAD
    if eyes == 'x':                                   # en el choque, mete la cabeza hacia el caparazón
        hu, hv = hu - 4, hv + 2
    if sit:
        hu, hv = hu - 2, hv - 2
    x, y = to(hu, hv + (1 if phase else 0))
    return (round(x), round(y)), dict(eyes=eyes, mouth=mouth)


def head_box(**pose):
    (hx, hy), kw = _head_at(**pose)
    return bk.head_box(head, (W, H), hx, hy, **kw)


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False, phase=0,
          armor=bk.ARMOR_PIECES):
    on = bk.worn(ARMOR, armor)
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    ox, oy, angle, to = _pose_geom(dy, squash, sit, phase)
    ip = lambda p: (round(p[0]), round(p[1]))
    (hx, hy), hkw = _head_at(dy, phase, sit, eyes, mouth, squash)

    # --- detrás: las patas del otro lado y la cola
    sh = {k_: ip(to(*v_)) for k_, v_ in LEGS.items()}
    if sit:
        leg_raised(d, sh['far_hind'], (sh['far_hind'][0] + 24, GROUND - 4), far=True)
        leg_raised(d, sh['far_front'], (sh['far_front'][0] + FAR_LEG['sit'][0], sh['far_front'][1] + FAR_LEG['sit'][1]), far=True)
    else:
        leg_column(d, sh['far_hind'][0], sh['far_hind'][1] - 4, GROUND, far=True, lean=-1)
        ff = FAR_LEG.get(far)
        if ff is None:
            leg_column(d, sh['far_front'][0], sh['far_front'][1] - 4, GROUND, far=True, lean=1)
        else:
            leg_raised(d, sh['far_front'], (sh['far_front'][0] + ff[0], sh['far_front'][1] + ff[1]), far=True)
    tx, ty = to(-RX + 1, -2)
    tail(d, round(tx), round(ty), sit)

    # --- el cuello (sale de debajo del borde del caparazón)
    nb = ip(to(*NECK))
    neck(d, nb, (hx, hy), short=eyes == 'x')

    # --- la tripa: el plastrón claro asoma bajo el borde del caparazón, entre las patas
    belly = [ip(to(u, v)) for u, v in ((-RX + 6, 0), (RX - 3, -1), (RX - 6, 4), (-RX + 9, 4))]
    d.polygon(belly, fill=P['plastron_dk'])
    d.polygon([belly[0], belly[1], (belly[1][0] - 2, belly[1][1] + 2), (belly[0][0] + 2, belly[0][1] + 2)], fill=P['plastron'])

    # --- las patas de este lado (de pie: columnas; el caparazón las tapa arriba)
    if sit:
        hind_foot = (sh['near_hind'][0] + 30, GROUND - 4)
        leg_raised(d, sh['near_hind'], hind_foot)
    else:
        leg_column(d, sh['near_hind'][0], sh['near_hind'][1] - 4, GROUND, lean=-1)
    nf = NEAR_LEG.get(near)
    if not sit and nf is None:
        leg_column(d, sh['near_front'][0], sh['near_front'][1] - 4, GROUND, lean=1)

    # --- el caparazón (con las placas de hojalata si aún las lleva)
    paint(im, shell_pixels(round(ox), round(oy), RX, RY - squash, angle, plates='placas' in on))
    d = ImageDraw.Draw(im)

    # --- los propulsores, arriba y atrás
    tips = []
    if 'propulsores' in on:
        tips = thrusters(d, -11, -RY + 8 + squash, to, phase)

    # --- el peto con el engranaje-núcleo
    if 'core' in on:
        px_, py_ = ip(to(*PETO))
        peto(d, px_, py_, phase)

    # --- la cabeza
    head(d, hx, hy, helm='casco' in on, **hkw)

    # --- la pata que lanza (delante de todo)
    if sit:
        leg_raised(d, sh['near_front'], (sh['near_front'][0] + NEAR_LEG['sit'][0], sh['near_front'][1] + NEAR_LEG['sit'][1]))
        near_f = None
    elif nf is not None:
        near_f = (sh['near_front'][0] + nf[0], sh['near_front'][1] + nf[1])
        leg_raised(d, sh['near_front'], near_f)
    else:
        near_f = (sh['near_front'][0] + 6, sh['near_front'][1] + 4)

    if sit:
        bk.core(d, 100, GROUND - 4, r=4, broken=True)                 # el engranaje roto, en el suelo
        d.rectangle([92, GROUND - 1, 94, GROUND], fill=T['brass_dk'])   # un diente suelto

    if hold and near_f:
        bk.paste_proj(im, projectile(0), near_f[0], near_f[1] - 9)
    fly = sh['near_front'][1] - 3
    if proj == 1 and near_f:
        bk.paste_proj(im, projectile(1), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(0), W - 8, fly)
    d = ImageDraw.Draw(im)
    if stars in (1, 2):
        bk.stars(d, P, stars, (hx, hy - 18), spread=16)
    elif stars == 3:
        bk.stars(d, P, 3, (hx - 2, hy - 16), phase=phase * 3, spread=13)
    if eyes == 'x':
        bk.sweat(d, P, hx + 14, hy - 10)
    out = bk.finish(im, P)
    if proj == 2 and near_f:
        out = bk.motion(out, fly, near_f[0] + 10, W - 14, P['shell_gl'])
    if tips:
        out = flames(out, tips, phase, big=proj > 0 or hold)
    return out


def armored_animations():
    return bk.armored_animations(frame)


def animations():
    return bk.animations(frame)


# ------------------------------------------------------------------ piezas sueltas


def armor_piece(name):
    """La pieza suelta (la que sale volando al perderla), contorneada; cabe en `bk.PIECE_CELL`."""
    if name == 'propulsores':
        im = layer(24, 24)
        d = ImageDraw.Draw(im)
        thrusters(d, 0, 0, lambda u, v: (u + 15, v + 20), 0)
        return bk.finish(im, P)
    if name == 'placas':
        # el arco de placas de hojalata remachadas, tal como va sobre el caparazón (sin el caparazón)
        im = layer(26, 24)
        paint(im, shell_pixels(13, 26, 13, 24, 0.0, plates=True, mb=2, only={('t', i) for i in range(5)}))
        return bk.finish(im.crop(im.getbbox()), P)
    if name == 'casco':
        im = layer(26, 20)
        d = ImageDraw.Draw(im)
        helmet(d, 15, 16, 1.0)
        return bk.finish(im, P)
    if name == 'core':
        im = layer(18, 22)
        d = ImageDraw.Draw(im)
        peto(d, 9, 11)
        return bk.finish(im, P)
    raise ValueError(name)


# ------------------------------------------------------------------ lo que tira, retrato y escudos


def projectile(phase=0):
    """Un caparazón verde de 12×10 (lo que tira): cúpula con placas claras que giran y el borde crema."""
    im = layer(12, 10)
    d = ImageDraw.Draw(im)
    d.chord([0, 1, 11, 16], 180, 360, fill=P['shell_gd'])
    d.chord([1, 2, 10, 15], 180, 360, fill=P['shell_g'])
    d.rectangle([0, 7, 11, 9], fill=P['shell_rim'])
    d.line([(0, 9), (11, 9)], fill=P['plastron_dk'])
    for x, y in (((2, 4), (6, 2)) if phase == 0 else ((4, 2), (8, 4))):
        d.rectangle([x, y, x + 1, y + 1], fill=P['shell_gl'])
    return bk.finish(im, P)


def portrait():
    """Busto 48×48: la cabeza con el casco, grande y de perfil, el peto con el engranaje-núcleo y detrás la cúpula del
    caparazón con su anillo de hojalata."""
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    paint(im, shell_pixels(12, 48, 15, 19, 0.0, plates=True, mb=4))
    d = ImageDraw.Draw(im)
    neck(d, (26, 48), (32, 27))
    peto(d, 25, 41)
    head(d, 30, 18, k=1.1, rim=True)
    return bk.finish(im, P)


def emblem_large():
    im = layer(44, 40)
    d = ImageDraw.Draw(im)
    paint(im, shell_pixels(11, 42, 13, 17, 0.0, plates=True, mb=4))
    d = ImageDraw.Draw(im)
    neck(d, (25, 42), (31, 25))
    head(d, 29, 16, k=1.0, rim=True)
    return bk.finish(im, P)


# Cara del mapa de papel (20×20, con el contorno dentro): de perfil, la cúpula con sus placas y la cabeza con el casco que
# asoma con su cuello hacia la derecha, y dos patitas. Así se lee tortuga (de frente parecía una rana).
FACE20 = ['....................',
          '....................',
          '....................',
          '...............tt...',
          '.............tTTTs..',
          '.............OkGGs..',
          '.....mmmm....sWpgg..',
          '...mmLLLLmm..gggggn.',
          '..mLLmLLmLLm.gmmmgg.',
          '.mLLLmLLmLLLmggg....',
          '.mLLLmLLmLLLmgg.....',
          'mmmmmmmmmmmmmg......',
          'mAAmAAAmAAAmAm......',
          'mmmmmmmmmmmmmm......',
          '..gg......gg........',
          '..ggc.....ggc.......',
          '....................',
          '....................',
          '....................',
          '....................']


def paper_face():
    """La cara de Nitro en el mapa de papel (20×20)."""
    import map_paper
    from map_nodes import LINE as PAPER_LINE, edge, put
    img = layer(map_paper.STOP, map_paper.STOP)
    pal = {'m': P['seam'], 'L': P['scute_lt'], 'A': P['scute'], 'g': P['skin'], 'n': P['skin_dk'],
           'T': T['tin'], 't': T['tin_hi'], 's': T['tin_dk'], 'O': T['brass'], 'k': T['brass_dk'], 'G': P['lens'],
           'W': P['eye_white'], 'p': P['pupil'], 'c': P['claw']}
    for y, row in enumerate(FACE20):
        for x, ch in enumerate(row):
            if ch in pal:
                put(img, x, y, pal[ch])
    return edge(img, PAPER_LINE)


def emblem_small():
    """El emblema del escudo pequeño (21×19 con contorno): la misma cara del mapa de papel, sin su contorno."""
    face = paper_face()
    im = layer(19, 17)
    im.alpha_composite(face.crop((0, 2, 19, 19)))
    px = im.load()
    for y in range(17):
        for x in range(19):
            if px[x, y][:3] == bk.LINE[:3]:
                px[x, y] = (0, 0, 0, 0)
    return bk.finish(im, P)
