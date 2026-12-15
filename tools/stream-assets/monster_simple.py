"""
Monstruos **simples** de la manada (reforma del 2026-12-06): una sola plantilla para los diez.

Por qué: los minimalistas (`monster_*_min.py`) tenían pelitos, cuernos, sombras, manchas, chapitas y cejas a la vez, y en pixel
art a 1× y 2× se veían saturados y poco definidos. Además la tienda venderá **accesorios y trajes**, que necesitan un cuerpo
limpio donde ponerse. La receta:

- **Una sola masa** (círculo, huevo o almohada) con **un solo tono de sombra** abajo, y una mancha clara (cara, pecho o barriga).
- **Ojos de punto** con un brillo, **boca pequeña**, bracitos y patitas cortos en un color claro.
- **El collar**, una banda plana de su color (sin chapa ni dibujo): siempre a la vista y fácil de tapar con un pañuelo o un traje.
- **Un solo rasgo** por personaje (las orejas de Maryluna, el ojo azul de Zack, la lengua de Nannukk…). Nada más.
- **Sin cuernos ni adornos en la cabeza**: ahí irán los sombreros.
- **Pensados para los accesorios deportivos de la tienda:** pies con forma de zapatilla (talón y puntera hacia delante), una franja
  limpia en la frente para la banda de sudor y manos que dejan ver la muñeca. Cada cuadro guarda en `im.info['parts']` una capa del
  mismo tamaño con esas partes (`PART`: los dos pies, las dos muñecas y la banda, en el canal rojo); `export_pack.py` la escribe como
  tira `-parts.png` y la app pinta los accesorios encima (`apps/chessColate/.../rendering/runner-outfit.ts`).

Cada monstruo es un `spec` (dict) con sus medidas y colores y tres ganchos opcionales que reciben `(d, g)` (el dibujo y la
geometría del cuadro): `back` (detrás del cuerpo: orejas, cola, cresta), `patch` (manchas recortadas al cuerpo) y `front`
(encima de todo: cejas, lengua, dientito). Ver `monster_nannukk_simple.py` como ejemplo. Todo determinista.
"""
from PIL import Image, ImageChops, ImageDraw

from pixel import C, layer, outlined

CLEAR = (0, 0, 0, 0)
OUTLINE = C('#1f191c')
FX = dict(
    white=C('#fffaf0'), pupil=C('#241a18'), mouth=C('#5a1f2b'), tongue=C('#ff8a9b'), tooth=C('#fffaf0'),
    star=C('#ffd24a'), dust=C('#e4dfd2'), wave=C('#dfe6f2'), cookie_a=C('#6b3d1e'), cookie_b=C('#e8cfa0'),
    wood=C('#c08a4e'), wood_dark=C('#7a4f26'), ice=C('#bfe6ff'), ice_dark=C('#7fb8e6'), dirt=C('#8a6a48'), pink=C('#f2a7b8'),
)

GLYPHS = {
    '!': ['X', 'X', 'X', '.', 'X'],
    '?': ['XXX', '..X', '.XX', '...', '.X.'],
    'z': ['XXX', '.X.', 'XXX'],
    'Z': ['XXXX', '..X.', '.X..', 'XXXX'],
}


def darker(c, f=0.72):
    return (round(c[0] * f), round(c[1] * f), round(c[2] * f), c[3])


def ell(d, cx, cy, rx, ry, c):
    d.ellipse([round(cx - rx), round(cy - ry), round(cx + rx), round(cy + ry)], fill=c)


def tri(d, pts, c):
    d.polygon([(round(x), round(y)) for x, y in pts], fill=c)


def glyph(d, ch, x, y, c):
    for j, row in enumerate(GLYPHS[ch]):
        for i, v in enumerate(row):
            if v == 'X':
                d.point([(x + i, y + j)], fill=c)


def star(d, x, y, c=FX['star']):
    d.point([(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=c)


def cookie(d, cx, cy, bites=0):
    """La galleta del tablero del juego (damero de chocolate y vainilla), con 0 a 2 mordiscos recortados."""
    notches = ((cx + 3, cy - 2, 2.2), (cx + 3, cy + 2, 2.2))[:bites]

    def inside(x, y, r2):
        return (x - cx) ** 2 + (y - cy) ** 2 <= r2 and all((x - nx) ** 2 + (y - ny) ** 2 > nr * nr for nx, ny, nr in notches)

    for y in range(cy - 5, cy + 6):
        for x in range(cx - 5, cx + 6):
            if inside(x, y, 16):
                d.point([(x, y)], fill=FX['cookie_a'] if ((x - cx + 4) // 2 + (y - cy + 4) // 2) % 2 == 0 else FX['cookie_b'])


def crate(d, x, y, s=7):
    """Cajita de madera de `s`×`s` (esquina de arriba a la izquierda en x, y)."""
    d.rectangle([x, y, x + s - 1, y + s - 1], fill=FX['wood'])
    d.rectangle([x, y, x + s - 1, y + s - 1], outline=FX['wood_dark'])
    d.line([(x, y), (x + s - 1, y + s - 1)], fill=FX['wood_dark'])


def collar_color_edge(c):
    """Borde del collar: más oscuro; sin borde si el collar ya es casi negro."""
    return darker(c) if sum(c[:3]) > 180 else None


# ---------------------------------------------------------------- ojos y boca

def eye(d, x, y, size, state='open', style='dot', iris=None, look=1):
    """Un ojo centrado en (x, y). `size` = (ancho, alto) del ojo abierto. Estados: open, happy, closed, x, wide, spiral, sleepy."""
    w, h = size
    x0, y0 = x - w // 2, y - h // 2
    ink = FX['pupil']
    if state == 'happy':
        r = max(2, w // 2 + 1)
        d.line([(x - r, y + 1), (x, y - r + 1), (x + r, y + 1)], fill=ink, width=1)
    elif state == 'closed':
        r = max(2, w // 2 + 1)
        d.line([(x - r, y), (x - r + 1, y + 1), (x + r - 1, y + 1), (x + r, y)], fill=ink)
    elif state == 'x':
        r = max(1, w // 2)
        d.line([(x - r, y - r), (x + r, y + r)], fill=ink)
        d.line([(x - r, y + r), (x + r, y - r)], fill=ink)
    elif state == 'spiral':
        r = max(2, w // 2 + 1)
        d.ellipse([x - r, y - r, x + r, y + r], outline=ink)
        d.point([(x, y)], fill=ink)
    elif style == 'ring' and state == 'open':
        d.rectangle([x0 - 1, y0 - 1, x0 + w, y0 + h], fill=FX['white'])
        d.point([(x0 - 1, y0 - 1), (x0 + w, y0 - 1), (x0 - 1, y0 + h), (x0 + w, y0 + h)], fill=CLEAR)
        d.rectangle([x0 + 1, y0, x0 + w, y0 + h - 1], fill=iris or ink)
        if iris:
            d.rectangle([x0 + 2, y0 + 1, x0 + w, y0 + h - 1], fill=ink)
    elif state == 'wide' or style == 'googly':
        r = max(w, h) // 2 + (1 if state == 'wide' or style == 'googly' else 0)
        ell(d, x, y, r + 1, r + 1, ink)
        ell(d, x, y, r, r, FX['white'])
        p = 1 if state == 'wide' or style == 'googly' else max(1, r - 1)
        px = x + (look * (r - p) if state != 'wide' else 0)
        d.rectangle([px - p // 2, y - p // 2, px - p // 2 + p - 1, y - p // 2 + p - 1] if p > 1 else [px, y, px, y],
                    fill=iris or ink)
        if style == 'ring' and state != 'wide' and iris:
            d.point([(px, y)], fill=ink)
    elif state == 'sleepy':
        hh = max(1, h // 2)
        d.rectangle([x0, y0 + h - hh, x0 + w - 1, y0 + h - 1], fill=iris or ink)
        if iris and w >= 3:
            d.point([(x0 + w // 2 + (1 if w > 3 else 0), y0 + h - hh)], fill=ink)
        d.line([(x0 - 1, y0 + h - hh - 1), (x0 + w, y0 + h - hh - 1)], fill=ink)
    else:  # open
        d.rectangle([x0, y0, x0 + w - 1, y0 + h - 1], fill=iris or ink)
        if iris:
            d.rectangle([x0 + w // 2, y0 + 1, x0 + w - 1, y0 + h - 2 if h > 3 else y0 + h - 1], fill=ink)
            d.rectangle([x0, y0, x0 + w - 1, y0 + h - 1], outline=ink)
        d.point([(x0 + w - 1 if w > 2 else x0 + 1, y0)], fill=FX['white'])


def mouth(d, x, y, state, k=1.0):
    """Boca pequeña centrada en (x, y): smile, open, O (aullido), grin, chew, flat, wavy (miedo)."""
    r = max(2, round(2 * k))
    if state == 'smile':
        d.line([(x - r, y), (x - r + 1, y + 1), (x + r - 1, y + 1), (x + r, y)], fill=FX['mouth'])
    elif state == 'open':
        ell(d, x, y + 1, r, max(1, r - 1), FX['mouth'])
        d.point([(x - 1, y + 2), (x, y + 2)], fill=FX['tongue'])
    elif state == 'O':
        ell(d, x, y + 1, max(1, r - 1), r, FX['mouth'])
    elif state == 'grin':
        ell(d, x, y + 1, r + 1, r, FX['mouth'])
        d.line([(x - r, y - r + 1), (x + r, y - r + 1)], fill=FX['tooth'])
    elif state == 'chew':
        d.line([(x - r, y + 1), (x + r, y + 1)], fill=FX['mouth'])
        d.point([(x - r - 1, y), (x + r + 1, y)], fill=FX['mouth'])
    elif state == 'wavy':
        d.point([(x - 2, y + 1), (x - 1, y), (x, y + 1), (x + 1, y), (x + 2, y + 1)], fill=FX['mouth'])
    else:  # flat
        d.line([(x - r + 1, y + 1), (x + r - 1, y + 1)], fill=FX['mouth'])


# ---------------------------------------------------------------- el cuadro

POSE = dict(dx=0, dy=0, squash=0, wide=0, feet=(0, 0), arms='down', eyes='open', mouth=None, look_up=False, ears='normal',
            phase=0, tremble=0, back_view=False, rotate=0, fx=(), look=1)


def _scaled(v, k):
    """Una medida del dibujo escalada (el retrato): nunca se vuelve 0 si no lo era, y conserva el signo."""
    r = round(v * k)
    return r if r or not v else (1 if v > 0 else -1)


def geometry(spec, pose):
    k = spec.get('k', 1.0)
    rx = spec['rx'] + pose['wide']
    ry = spec['ry'] - pose['squash']
    ground = spec['H'] - 1
    fh = spec['feet_h']
    cx = spec['cx'] + pose['dx'] + pose['tremble']
    cy = ground - fh - ry + 1 + pose['dy']
    if spec.get('portrait'):
        cy = ground - ry - 1 + pose['dy']
    up = 2 if pose['look_up'] else 0
    fx_ = cx + spec['face_dx'] + (1 if pose['look_up'] else 0)
    ey = cy + spec['eye_dy'] - up
    gap = spec['eye_gap']
    return dict(k=k, spec=spec, pose=pose, rx=rx, ry=ry, cx=cx, cy=cy, top=cy - ry, bottom=cy + ry, ground=ground, fx=fx_, ey=ey,
                eyes=[(fx_ - gap // 2, ey), (fx_ - gap // 2 + gap, ey)], mouth=(fx_ + spec.get('mouth_dx', 1), ey + spec['mouth_dy']),
                neck=cy + spec['collar_dy'] - (1 if pose['look_up'] else 0), s=lambda v: _scaled(v, k))


def _body(d, spec, g):
    rx, ry, cx, cy = g['rx'], g['ry'], g['cx'], g['cy']
    shape = spec.get('shape', 'round')
    P = spec['P']
    if shape == 'box':
        r = g['s'](spec.get('corner', 7))
        d.rounded_rectangle([cx - rx, cy - ry, cx + rx, cy + ry], r, fill=P['shade'])
        d.rounded_rectangle([cx - rx, cy - ry, cx + rx, cy + ry - 2], r, fill=P['body'])
    else:
        ell(d, cx, cy, rx, ry, P['shade'])
        ell(d, cx, cy - 1, rx, ry - 1, P['body'])  # la sombra queda solo abajo (2 px)


def _clip(base, draw_fn):
    """Dibuja `draw_fn(d)` en una capa aparte y la pega sobre `base` solo donde `base` ya tiene cuerpo."""
    tmp = layer(*base.size)
    draw_fn(ImageDraw.Draw(tmp))
    tmp.putalpha(ImageChops.multiply(tmp.getchannel('A'), base.getchannel('A')))
    base.alpha_composite(tmp)


def _collar(d, spec, g):
    c = spec['collar']
    band = g['s'](spec.get('collar_w', 2))
    edge = collar_color_edge(c)
    span = g['rx'] * 1.3
    for x in range(g['cx'] - g['rx'] - 1, g['cx'] + g['rx'] + 2):
        t = (x - g['fx']) / span
        y = g['neck'] - round(spec.get('collar_curve', 3) * g['k'] * t * t)
        d.line([(x, y), (x, y + band - 1)], fill=c)
        if edge is not None:
            d.point([(x, y + band)], fill=edge)
    if spec.get('collar_stripe'):
        for x in range(g['cx'] - g['rx'] - 1, g['cx'] + g['rx'] + 2):
            t = (x - g['fx']) / span
            y = g['neck'] - round(spec.get('collar_curve', 3) * g['k'] * t * t)
            d.point([(x, y + band // 2)], fill=spec['collar_stripe'])


# Las partes donde se ponen los accesorios de la tienda (zapatillas, banda de la frente, muñequeras): un valor por parte en el
# canal rojo de la capa `parts` (alfa 255). La app pinta encima de esos píxeles (`rendering/runner-outfit.ts`).
PART = dict(foot_back=10, foot_front=11, wrist_back=20, wrist_front=21, band=30)


def _foot(d, x0, top, w, b, c):
    """Un pie con forma de zapatilla mirando a la derecha: talón redondeado arriba y la puntera que se alarga 1 px abajo."""
    d.rounded_rectangle([x0, top, x0 + w - 1, b], 1, fill=c)
    d.rectangle([x0 + 1, b - 1, x0 + w, b], fill=c)
    d.point([(x0 + w, b - 1)], fill=c)


def _limbs(d, spec, g, pd=None):
    """Patas y manos. `pd` (opcional) dibuja a la vez sus partes: los pies enteros y la mitad de la mano que da al cuerpo (la muñeca)."""
    P = spec['P']
    hand = P.get('hand', P['light'])
    s = g['s']
    pose = g['pose']
    if not spec.get('portrait'):
        fw, fh = s(spec['foot_w']), spec['feet_h']
        for i, sx in enumerate((-1, 1)):
            x = g['cx'] + sx * round(g['rx'] * 0.45) + spec.get('feet_dx', 1)
            b = g['ground'] - pose['feet'][i]
            top = min(b - fh - 2, g['bottom'] - 2)
            _foot(d, x - fw // 2, top, fw, b, P.get('foot', hand))
            if pd is not None:
                _foot(pd, x - fw // 2, top, fw, b, (PART['foot_back'] + i, 0, 0, 255))
        ar = s(spec.get('arm_r', 3))
        for i, sx in enumerate((-1, 1)):
            ex, ey = {'down': (g['cx'] + sx * g['rx'], g['cy'] + round(g['ry'] * 0.35)),
                      'up': (g['cx'] + sx * (g['rx'] + 1), g['cy'] - round(g['ry'] * 0.45)),
                      'out': (g['cx'] + sx * (g['rx'] + ar), g['cy'] + 1),
                      'front': (g['fx'] + sx * 2 + ar, g['cy'] + round(g['ry'] * 0.55)),
                      'none': None}[pose['arms']] or (None, None)
            if ex is not None:
                ell(d, ex, ey, ar, ar, hand)
                if pd is not None:
                    # la muñeca: la mitad de la mano que mira al centro del cuerpo
                    vx, vy = g['cx'] - ex, g['cy'] - ey
                    for yy in range(ey - ar, ey + ar + 1):
                        for xx in range(ex - ar, ex + ar + 1):
                            if (xx - ex) ** 2 + (yy - ey) ** 2 <= ar * ar + ar and (xx - ex) * vx + (yy - ey) * vy >= 0:
                                pd.point([(xx, yy)], fill=(PART['wrist_back'] + i, 0, 0, 255))


def _band(parts, spec, g, body):
    """La franja de la frente (donde va la banda de sudor): unas filas bajo lo alto de la cabeza, solo sobre el cuerpo."""
    dy, h = spec.get('band', (2, 2))
    y0 = g['top'] + dy
    tmp = layer(*body.size)
    ImageDraw.Draw(tmp).rectangle([0, y0, body.size[0] - 1, y0 + h - 1], fill=(PART['band'], 0, 0, 255))
    tmp.putalpha(ImageChops.multiply(tmp.getchannel('A'), body.getchannel('A')))
    parts.alpha_composite(tmp)


def _fx_pre(d, spec, g):
    """Efectos que llevan contorno (se pintan antes de `outlined`)."""
    for f in g['pose']['fx']:
        name, *args = f if isinstance(f, tuple) else (f,)
        if name == 'stars':
            star(d, max(1, g['fx'] - 5), max(1, g['top'] - 3))
            star(d, min(spec['W'] - 2, g['fx'] + 5), max(1, g['top'] - 1))
        elif name == 'cookie':
            cookie(d, g['mouth'][0] + args[0], g['mouth'][1] + args[1], args[2] if len(args) > 2 else 0)
        elif name == 'crumbs':
            for k, (x, y) in enumerate(((3, 4), (-4, 5), (6, 2), (-1, 7))[:args[0]]):
                d.rectangle([g['mouth'][0] + x, g['mouth'][1] + y, g['mouth'][0] + x + 1, g['mouth'][1] + y + 1],
                            fill=FX['cookie_a'] if k % 2 == 0 else FX['cookie_b'])
        elif name == 'crate':
            crate(d, args[0], g['ground'] - 6 - args[1] if len(args) > 1 else g['ground'] - 6)
        elif name == 'splinters':
            for x, y in ((0, -2), (3, -5), (5, 0), (-2, -6)):
                d.rectangle([args[0] + x, g['ground'] - 4 + y, args[0] + x + 1, g['ground'] - 4 + y], fill=FX['wood'])
        elif name == 'dirt':
            for x, y in args[0]:
                d.rectangle([x, y, x + 1, y + 1], fill=FX['dirt'])


def _fx_post(d, spec, g, off=1):
    """Efectos sin contorno (polvo, rayas, ondas, letras): se pintan sobre el cuadro ya contorneado."""
    o = off
    for f in g['pose']['fx']:
        name, *args = f if isinstance(f, tuple) else (f,)
        if name == 'lines':
            for x, y in ((g['cx'] - g['rx'] - 6, g['cy'] - 4), (g['cx'] - g['rx'] - 8, g['cy']), (g['cx'] - g['rx'] - 5, g['cy'] + 4)):
                d.line([(x + o, y + o), (x + 3 + o, y + o)], fill=FX['wave'])
        elif name == 'waves':
            mx, my = g['mouth'][0] + o, g['mouth'][1] + o - 2
            for i in range(args[0]):
                r = 4 + i * 3
                d.arc([mx - r, my - r - 3, mx + r, my + r - 3], -80, 0, fill=FX['wave'])
        elif name == 'bark':
            mx, my = g['mouth'][0] + o + 3, g['mouth'][1] + o
            for ddx, ddy in ((3, -3), (4, 0), (3, 3)):
                d.line([(mx + ddx // 2 + 1, my + ddy // 2), (mx + ddx + 1, my + ddy)], fill=FX['white'])
        elif name == 'glyph':
            glyph(d, args[0], args[1] + o, args[2] + o, args[3] if len(args) > 3 else FX['white'])
        elif name == 'breath':
            mx, my = g['mouth'][0] + o + 2, g['mouth'][1] + o
            for i, (x, y, r) in enumerate(((2, 0, 2), (6, -1, 2), (10, 1, 1))[:args[0]]):
                ell(d, mx + x, my + y, r, r, FX['ice'])
            for x, y in ((4, -5), (9, 4))[:args[0] - 1]:
                star(d, mx + x, my + y, FX['ice_dark'])
        elif name == 'shake':
            for x in (g['cx'] - g['rx'] - 3, g['cx'] + g['rx'] + 3):
                d.line([(x + o, g['cy'] - 3 + o), (x + o, g['cy'] + o)], fill=FX['wave'])
        elif name == 'swirl':
            r0 = g['rx'] + 3
            a0 = args[0] * 90
            d.arc([g['cx'] - r0 + o, g['cy'] - g['ry'] + o, g['cx'] + r0 + o, g['cy'] + g['ry'] + 2 + o], a0, a0 + 120, fill=FX['dust'])
            d.arc([g['cx'] - r0 + o, g['cy'] - g['ry'] + o, g['cx'] + r0 + o, g['cy'] + g['ry'] + 2 + o], a0 + 180, a0 + 300, fill=FX['dust'])
        elif name == 'sparkle':
            star(d, args[0] + o, args[1] + o, FX['white'])
        elif name == 'sound':
            x, y = args[0] + o, args[1] + o
            d.arc([x - 3, y - 3, x + 3, y + 3], -60, 60, fill=FX['wave'])
            d.arc([x - 5, y - 5, x + 5, y + 5], -50, 50, fill=FX['wave'])


def _dust(spec, g, size):
    im = layer(*size)
    d = ImageDraw.Draw(im)
    for f in g['pose']['fx']:
        if f == 'dust':
            for x, r in ((g['cx'] - g['rx'] - 3, 2), (g['cx'] - g['rx'] + 2, 1), (g['cx'] + g['rx'] + 3, 2), (g['cx'] + g['rx'] - 2, 1)):
                ell(d, x + 1, g['ground'] - r + 1, r, r, FX['dust'])
    return im


def frame(spec, **kw):
    """Un cuadro del monstruo `spec` con la pose `kw` (claves de `POSE`)."""
    pose = dict(POSE, **kw)
    if pose['eyes'] == 'open' and spec.get('open_eyes'):
        pose['eyes'] = spec['open_eyes']  # su mirada de siempre (Kiana, entrecerrada)
    g = geometry(spec, pose)
    W, H = spec['W'], spec['H']
    P = spec['P']
    im = layer(W, H)
    d = ImageDraw.Draw(im)

    if spec.get('back'):
        spec['back'](d, g)
    parts = layer(W, H)
    pd = ImageDraw.Draw(parts)
    _limbs(d, spec, g, None if spec.get('portrait') else pd)

    body = layer(W, H)
    bd = ImageDraw.Draw(body)
    _body(bd, spec, g)
    # el cuerpo tapa la parte de arriba de los pies y de las manos: esas no son partes visibles
    parts.putalpha(ImageChops.multiply(parts.getchannel('A'), ImageChops.invert(body.getchannel('A'))))
    if not spec.get('portrait') and not pose['back_view']:
        _band(parts, spec, g, body)
    if spec.get('patch'):
        _clip(body, lambda dd: spec['patch'](dd, g))
    if not pose['back_view']:
        _clip(body, lambda dd: _collar(dd, spec, g))
    else:
        _clip(body, lambda dd: _collar(dd, spec, dict(g, fx=g['cx'] - g['rx'] // 2)))
    im.alpha_composite(body)
    before = im.copy()

    if not pose['back_view']:
        style = spec.get('eye_style', 'dot')
        if spec.get('eyes_fn'):
            spec['eyes_fn'](d, g)
        else:
            for i, (x, y) in enumerate(g['eyes']):
                size = spec['eye_size'][i] if isinstance(spec['eye_size'][0], tuple) else spec['eye_size']
                eye(d, x, y, size, pose['eyes'], style, spec.get('iris'), pose['look'])
        m = pose['mouth'] or spec.get('mouth', 'smile')
        if m != 'none':
            if spec.get('mouth_fn'):
                spec['mouth_fn'](d, g, m)
            else:
                mouth(d, *g['mouth'], m, g['k'])
    if spec.get('front'):
        spec['front'](d, g)
    _fx_pre(d, spec, g)
    # lo que se pintó encima (ojos, boca, orejas por delante, una galleta…) ya no es parte: el accesorio no lo tapa
    changed = ImageChops.difference(im, before).convert('L').point(lambda v: 255 if v else 0)
    parts.putalpha(ImageChops.multiply(parts.getchannel('A'), ImageChops.invert(changed)))

    if pose['rotate']:
        im = im.rotate(pose['rotate'], resample=Image.NEAREST, center=(g['cx'], g['cy']))
        parts = parts.rotate(pose['rotate'], resample=Image.NEAREST, center=(g['cx'], g['cy']))
    out = outlined(im, spec.get('outline', OUTLINE))
    under = _dust(spec, g, out.size)
    under.alpha_composite(out)
    out = under
    _fx_post(ImageDraw.Draw(out), spec, g)
    # las partes, con el mismo margen de 1 px que pone el contorno; quitar los píxeles semitransparentes del giro
    framed = layer(*out.size)
    framed.alpha_composite(parts, (1, 1))
    framed.putalpha(framed.getchannel('A').point(lambda v: 255 if v >= 128 else 0))
    out.info['parts'] = framed
    return out


def mirrored(im):
    """El cuadro mirando a la izquierda (para el giro de Tormenta), con sus partes reflejadas."""
    out = im.transpose(Image.FLIP_LEFT_RIGHT)
    if 'parts' in im.info:
        out.info['parts'] = im.info['parts'].transpose(Image.FLIP_LEFT_RIGHT)
    return out


# ---------------------------------------------------------------- animaciones comunes y retrato

def common(spec, run_fps=12, idle=None, happy=None, run_feet=2, extra_run=None, jump_lift=4):
    """Las cinco del contrato más `howl`. Cada monstruo puede sumar o retocar."""
    f = lambda **kw: frame(spec, **kw)  # noqa: E731
    xr = extra_run or {}
    L = jump_lift
    run = [
        f(feet=(0, run_feet), phase=0, **xr),
        f(dy=-1, phase=1, **xr),
        f(feet=(run_feet, 0), phase=2, **xr),
        f(dy=-1, phase=3, **xr),
    ]
    jump = [
        f(dy=1, squash=2, wide=1, eyes='closed', ears='down', mouth='flat'),
        f(dy=-L, feet=(L + 1, L + 1), arms='up', ears='up', mouth='open'),
        f(dy=-(L // 2), feet=(L // 2, L // 2 - 1), arms='out', ears='up'),
    ]
    hurt = [
        f(dy=1, squash=1, eyes='x', mouth='wavy', ears='down', fx=('stars',)),
        f(dy=1, squash=2, wide=1, eyes='x', mouth='wavy', ears='down', fx=('stars',)),
    ]
    idle = idle or [f(), f(squash=1, eyes='closed')]
    happy = happy or [
        f(dy=-2, feet=(2, 2), eyes='happy', mouth='open', arms='up', ears='up'),
        f(eyes='happy', mouth='open', arms='up'),
    ]
    howl = [
        f(look_up=True, eyes='closed', mouth='O', arms='out', ears='down'),
        f(look_up=True, squash=-1, eyes='closed', mouth='O', arms='out', ears='down', fx=(('waves', 1),)),
        f(look_up=True, squash=-1, eyes='closed', mouth='O', arms='out', ears='down', fx=(('waves', 2),)),
    ]
    return {'run': (run, run_fps), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6), 'howl': (howl, 3)}


def portrait(spec, target_rx=13):
    """Retrato de 32×32: el mismo monstruo, escalado para que llene el cuadro (sin patas ni brazos) y centrado."""
    for rx in range(target_rx, 5, -1):
        k = rx / spec['rx']
        ps = dict(spec, portrait=True, k=k, W=44, H=44, rx=rx, ry=max(5, round(spec['ry'] * k)), cx=22 - round(spec['face_dx'] * k / 2),
                  face_dx=round(spec['face_dx'] * k), eye_dy=round(spec['eye_dy'] * k), eye_gap=max(5, round(spec['eye_gap'] * k)),
                  mouth_dy=max(3, round(spec['mouth_dy'] * k)), collar_dy=round(spec['collar_dy'] * k), feet_h=0)
        im = frame(ps, arms='none')
        box = im.getbbox()
        if box[2] - box[0] <= 32 and box[3] - box[1] <= 32:
            break
    out = Image.new('RGBA', (32, 32), CLEAR)
    bw, bh = box[2] - box[0], box[3] - box[1]
    crop = im.crop(box)
    out.paste(crop, ((32 - bw) // 2, 32 - bh - (32 - bh) // 2), crop)
    return out
