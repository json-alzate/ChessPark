"""
Romeo, versión minimalista (la receta de `monster_nannukk_min.py`, `monster_zack_min.py`, `monster_kiana_min.py` y `monster_choco_min.py`). La primera, de
capas, sigue en `monster_romeo.py`.

El **valiente chiquito** de la manada, de bloque único: un ladrillito canela rojizo (más alto que ancho, con las esquinas redondas) con el **pecho
inflado** que le sale por delante, dos ojos decididos, piecitos y manoplas crema y muy pocos colores. Sin hocico ni cola.
- Sigue siendo Romeo: canela rojizo de terrier, **cejas pobladas canosas** bajadas hacia el centro («aquí estoy yo») y una **barba canosa de abuelito**
  de mejilla a mejilla con una sonrisa de lado, y el **collar rojo** con su chapita dorada.
- **Su única exageración, las orejitas torcidas:** la de atrás, de punta, con la puntita doblada hacia delante; la de delante, caída hacia fuera como un
  trapito (con el revés claro). Cada una por su lado.
- **Corre con el pecho por delante** y bota; salta con ímpetu, pero sin altura (es el mayor de los pequeños).
- **Poder (`brave`):** se planta con las piernas abiertas, infla el pecho todavía más y brilla (las piezas grandes huyen). Ladra (`bark`) y aúlla como
  Nannukk en pequeño (`howl`), con la cabeza atrás.
- Misma celda que el Romeo anterior (45×37 en el pack, talla S–M). Pies en el suelo.

    ./.venv/bin/python preview_monster_romeo_min.py
"""
import math

from PIL import Image, ImageChops, ImageDraw

from pixel import C, layer, outlined

W, H = 41, 34
GROUND = H - 1
COLLAR = '#e5483f'
CX = 19  # centro del ladrillito (el pecho sale hacia la derecha, hacia donde corre)

META = {'id': 'romeo_monstruo', 'name': 'Romeo (monstruo)', 'size': 'S–M', 'cell': (43, 36), 'collar': COLLAR, 'style': 'minimalista',
        'notes': 'ladrillito canela rojizo con el pecho inflado, orejitas torcidas (una de punta doblada y otra caída de trapito), cejas y barba canosas de abuelito, collar rojo; valiente ante las piezas grandes'}

P = dict(
    fur=C('#c0673a'), shade=C('#8e4626'), light=C('#dc8a55'), chest=C('#e9b07c'), chest_shade=C('#cf9461'),
    grey=C('#e4ddd0'), grey_dark=C('#b9ae9c'), ear_in=C('#f0b98e'),
    cream=C('#ecdcb8'), cream_dark=C('#cdb48a'),
    white=C('#fffaf0'), pupil=C('#2a1a14'), mouth=C('#5a1f2b'), tongue=C('#ff8a9b'),
    collar=C(COLLAR), collar_edge=C('#9c2620'), tag=C('#ffd24a'),
    wave=C('#dfe6f2'), glow=C('#ffe27a'), glow_dark=C('#f0b43a'), bark=C('#ffffff'), star=C('#ffd24a'),
    outline=C('#1f191c'),
)
CLEAR = (0, 0, 0, 0)


def _ell(d, cx, cy, rx, ry, c):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=c)


def _paint(im, clip, color, fn):
    """Pinta `color` donde `fn` dibuja, recortado por la máscara `clip`."""
    mask = Image.new('L', im.size, 0)
    fn(ImageDraw.Draw(mask))
    im.paste(color, (0, 0), ImageChops.multiply(mask, clip))


def _foot(d, x, lift):
    b = GROUND - lift
    d.rectangle([x - 3, b - 2, x + 3, b], fill=P['cream'])
    d.point([(x - 3, b - 2), (x + 3, b - 2)], fill=CLEAR)
    d.point([(x, b - 1)], fill=P['cream_dark'])


def _ear_up(d, x, y, tilt=0, fold=True):
    """La oreja de punta (la de atrás): un triangulito canela que sube y, si `fold`, la puntita doblada hacia delante."""
    tip = (x - 1 + tilt, max(1, y - 9))  # en lo alto del salto la oreja se aplasta contra el borde en vez de cortarse
    d.polygon([(x - 4, y + 1), (x + 3, y + 1), tip], fill=P['fur'])
    d.polygon([(x - 2, y), (x + 1, y), (tip[0], tip[1] + 4)], fill=P['ear_in'])
    if fold:
        d.polygon([tip, (tip[0] + 4, tip[1] + 2), (tip[0] + 1, tip[1] + 3)], fill=P['shade'])


def _ear_flop(d, x, y, droop=0):
    """La oreja caída (la de delante): un trapito que sale de lado y cuelga, con el revés claro. `droop` la baja (px; negativo, vuela)."""
    d.polygon([(x - 2, y - 1), (x + 3, y - 2), (x + 7, y + 3 + droop), (x + 6, y + 7 + droop), (x + 3, y + 6 + droop), (x - 1, y + 3)], fill=P['shade'])
    d.polygon([(x + 1, y), (x + 4, y + 2 + droop), (x + 5, y + 5 + droop), (x + 3, y + 4 + droop), (x, y + 2)], fill=P['ear_in'])


def _eye(d, x, y, state, look):
    """Ojo decidido: blanco pequeño con la pupila grande mirando al frente; contento (^), de choque (x) o cerrado de aullar."""
    if state == 'open':
        _ell(d, x, y, 3, 4, P['outline'])
        _ell(d, x, y, 2, 3, P['white'])
        px, py = x + look[0], y + look[1]
        d.rectangle([px - 1, py - 1, px, py + 1], fill=P['pupil'])
    elif state == 'happy':
        d.line([(x - 2, y + 1), (x, y - 1), (x + 2, y + 1)], fill=P['outline'], width=1)
    elif state == 'shut':
        d.line([(x - 2, y), (x + 2, y)], fill=P['outline'], width=1)
    else:
        d.line([(x - 2, y - 2), (x + 2, y + 2)], fill=P['outline'], width=1)
        d.line([(x - 2, y + 2), (x + 2, y - 2)], fill=P['outline'], width=1)


def _brow(d, x, y, kind, side):
    """Ceja canosa poblada: `brave` bajada hacia el centro (decidido), `up` sorprendido, `sad` caída hacia fuera."""
    inner, outer = {'brave': (1, -1), 'up': (-1, -3), 'sad': (-1, 2), 'flat': (0, 0)}[kind]
    a, b = (x - 3, y + outer), (x + 2, y + inner)
    if side > 0:
        a, b = (x - 2, y + inner), (x + 3, y + outer)
    thick = kind in ('brave', 'sad')
    d.line([a, b], fill=P['outline'], width=4 if thick else 3)
    d.line([a, b], fill=P['grey'], width=2 if thick else 1)


def monster(dy=0, squash=0, lean=0, feet=(0, 0), spread=0, eyes='open', look=(1, 0), brows='brave', mouth='grin', arms='down', ear_up=0, ear_fold=True,
            ear_droop=0, chest=0, look_up=False, waves=0, glow=False, bark=0, stars=False, lines=0):
    """Un cuadro. `lean` echa todo el ladrillito hacia delante (px, arriba más que abajo). `chest` infla el pecho (px de más). `arms`: `down`, `hips`
    (puños en la cadera), `pump` (uno adelante y otro atrás), `up` o `out`. `mouth`: `grin`, `open`, `bark`, `howl` u `o`. `spread` abre las piernas."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    top = 10 + dy + squash
    bot = GROUND - 3 - max(feet) // 2 + min(0, dy) // 2
    bot = min(bot, GROUND - 3)
    x0, x1 = CX - 10 + lean // 2, CX + 9 + lean // 2
    hx = CX + lean  # la cara va un poco más adelantada que el cuerpo
    fy = -2 if look_up else 0

    # las orejas, por detrás del bloque
    _ear_up(d, hx - 6, top + 1, tilt=ear_up, fold=ear_fold)

    _foot(d, CX - 5 - spread, feet[0])
    _foot(d, CX + 5 + spread, feet[1])
    # piernecitas cortas (lo que asoma entre el bloque y los pies)
    for fx, lift in ((CX - 5 - spread, feet[0]), (CX + 5 + spread, feet[1])):
        d.rectangle([fx - 2, bot - 1, fx + 1, GROUND - lift - 2], fill=P['shade'])

    # brazos canela con manopla crema (por detrás del bloque: solo asoma lo que sale)
    ay = top + 15
    for sx, sign, k in ((x0 + 2, -1, 0), (x1 - 1, 1, 1)):
        a = arms
        if arms == 'pump':
            a = 'fwd' if k == 1 else 'back'
        ex, ey = {'down': (sx + sign * 3, ay + 6), 'hips': (sx + sign * 3, ay + 3), 'up': (sx + sign * 3, ay - 11),
                  'out': (sx + sign * 7, ay - 2), 'fwd': (sx + 6, ay + 1), 'back': (sx - 6, ay + 3)}[a]
        d.line([(sx, ay - 2), (ex, ey)], fill=P['shade'], width=4)
        d.line([(sx, ay - 2), (ex, ey)], fill=P['fur'], width=2)
        _ell(d, ex, ey, 2, 2, P['outline'])
        _ell(d, ex, ey, 1, 1, P['cream'])

    # el ladrillito (cabeza y cuerpo en un solo bloque) con el pecho inflado por delante
    clip = Image.new('L', im.size, 0)
    cd = ImageDraw.Draw(clip)
    cd.rounded_rectangle([x0, top, x1, bot], radius=8, fill=255)
    crx, cry = 5 + chest // 2, 5 + chest // 3
    ccx, ccy = x1 - 1 + chest // 2, top + 18 - squash // 2
    cd.ellipse([ccx - crx, ccy - cry, ccx + crx, ccy + cry], fill=255)
    im.paste(P['shade'], (0, 1), clip)
    im.paste(P['fur'], (0, 0), clip)
    _paint(im, clip, P['light'], lambda m: m.ellipse([x0 + 3, top + 2, x0 + 12, top + 7], fill=255))
    _paint(im, clip, P['chest'], lambda m: m.ellipse([ccx - crx + 2, ccy - cry + 1, ccx + crx, ccy + cry], fill=255))
    _paint(im, clip, P['chest_shade'], lambda m: m.ellipse([ccx - crx + 4, ccy + 2, ccx + crx, ccy + cry + 2], fill=255))

    # la oreja caída, por delante del bloque (sale de lado como un trapito)
    _ear_flop(d, hx + 8, top + 1, droop=ear_droop)

    # la barba canosa de abuelito, de mejilla a mejilla, y la sonrisa de lado dentro
    by = top + 12 + fy
    _paint(im, clip, P['grey'], lambda m: m.ellipse([hx - 7, by - 2, hx + 9, by + 5], fill=255))
    _paint(im, clip, P['grey_dark'], lambda m: m.arc([hx - 7, by - 2, hx + 9, by + 6], 30, 150, fill=255))
    mx, my = hx + 2, by + 2
    if mouth == 'grin':
        d.line([(mx - 4, my - 1), (mx - 2, my + 1), (mx + 2, my + 1), (mx + 4, my - 2)], fill=P['mouth'], width=1)
    elif mouth == 'open':
        _ell(d, mx, my + 1, 3, 2, P['mouth'])
        d.rectangle([mx - 1, my + 2, mx + 1, my + 2], fill=P['tongue'])
    elif mouth == 'bark':
        _ell(d, mx + 1, my + 1, 3, 3, P['mouth'])
        d.rectangle([mx, my + 3, mx + 2, my + 3], fill=P['tongue'])
    elif mouth == 'howl':
        _ell(d, mx, my, 2, 3, P['mouth'])
    elif mouth == 'o':
        _ell(d, mx, my + 1, 2, 2, P['mouth'])
    else:
        d.line([(mx - 3, my + 1), (mx + 3, my + 1)], fill=P['mouth'], width=1)

    # ojos decididos con las cejas canosas pobladas encima
    ey = top + 7 + fy
    _eye(d, hx - 3, ey, eyes, look)
    _eye(d, hx + 6, ey, eyes, look)
    _brow(d, hx - 4, ey - 6, brows, -1)
    _brow(d, hx + 6, ey - 6, brows, 1)

    # collar rojo con la chapita dorada, entre la barba y el pecho
    ny = top + 18 - squash // 2
    d.arc([x0 + 1, ny - 6, x1 + 1, ny + 3], 15, 165, fill=P['collar_edge'], width=3)
    d.arc([x0 + 1, ny - 7, x1 + 1, ny + 2], 15, 165, fill=P['collar'], width=2)
    _ell(d, (x0 + x1) // 2 + 2, ny + 3, 1, 1, P['tag'])

    if bark:
        bx, byy = hx + 13, by + 1
        for i in range(bark):
            r = 3 + i * 3
            d.arc([bx - r, byy - r, bx + r, byy + r], -50, 50, fill=P['bark'], width=1)
    for i in range(waves):
        r = 4 + i * 3
        d.arc([hx + 6 - r, top - 2 - r, hx + 6 + r, top - 2 + r], -80, 20, fill=P['wave'], width=1)
    for i in range(lines):
        y0 = top + 4 + i * 6
        d.line([(0, y0), (4 + (i % 2) * 2, y0)], fill=P['wave'], width=1)
    if stars:
        for sx, sy in ((hx - 5, max(1, top - 6)), (hx + 7, max(1, top - 5))):
            d.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['star'])
    out = outlined(im, P['outline'])
    if glow:
        # el halo dorado del poder: un segundo contorno de 1 px por fuera del oscuro, y unas chispitas
        ring = Image.new('RGBA', out.size, CLEAR)
        a = out.split()[3]
        px, rp = a.load(), ring.load()
        w, h = out.size
        for y in range(h):
            for x in range(w):
                if px[x, y] == 0 and any(0 <= x + dx < w and 0 <= y + dy2 < h and px[x + dx, y + dy2] > 0
                                         for dx, dy2 in ((-1, 0), (1, 0), (0, -1), (0, 1))):
                    rp[x, y] = P['glow'] if (x + y) % 3 else P['glow_dark']
        ring.paste(out, (0, 0), out)
        out = ring
        gd = ImageDraw.Draw(out)
        for sx, sy in ((3, top + 2), (W - 2, top + 6), (2, top + 16)):
            gd.point([(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], fill=P['glow'])
    return out


def animations():
    """nombre -> (cuadros, fps): las cinco del contrato más `howl`, `bark` (el ladrido) y `brave` (su poder: valiente ante todo)."""
    # El pecho por delante: todo el ladrillito echado adelante, bota en cada paso y la oreja caída bota con él
    run = [
        monster(dy=1, lean=3, feet=(0, 3), arms='pump', ear_droop=2, ear_up=1, chest=1),
        monster(dy=-1, lean=3, feet=(2, 1), arms='pump', ear_droop=-1, chest=1),
        monster(dy=1, lean=3, feet=(3, 0), arms='pump', ear_droop=2, ear_up=1, chest=1),
        monster(dy=-1, lean=3, feet=(1, 2), arms='pump', ear_droop=-1, chest=1),
    ]
    # Se agacha con ímpetu, sale recogido y decidido (sin mucha altura) y cae con la boca abierta
    jump = [
        monster(dy=2, squash=3, lean=1, brows='brave', mouth='flat', ear_droop=2),
        monster(dy=-3, feet=(4, 4), arms='up', brows='brave', mouth='grin', ear_up=-2, ear_droop=-2, chest=2),
        monster(dy=-1, feet=(2, 1), arms='out', look=(1, 1), brows='up', mouth='open', ear_droop=3),
    ]
    hurt = [
        monster(dy=2, squash=2, eyes='x', brows='sad', mouth='flat', stars=True, ear_droop=4, ear_fold=True, ear_up=-2),
        monster(dy=2, squash=1, eyes='x', brows='sad', mouth='flat', stars=True, ear_droop=4, feet=(1, 0), ear_up=-2),
    ]
    # Plantado con los puños en la cadera y sonrisita valiente; la oreja de punta se mueve
    idle = [
        monster(arms='hips', brows='brave', chest=1),
        monster(dy=1, arms='hips', brows='brave', look=(0, 0), ear_up=2, ear_droop=1, chest=1),
    ]
    happy = [
        monster(dy=-3, eyes='happy', mouth='open', feet=(3, 3), arms='up', brows='up', ear_droop=-2),
        monster(eyes='happy', mouth='open', arms='out', brows='up', ear_droop=2),
    ]
    # Aúlla como Nannukk, pero en pequeño: la cabeza atrás y la boca al cielo
    howl = [
        monster(look_up=True, eyes='shut', mouth='howl', arms='hips', brows='up', chest=1),
        monster(dy=-1, look_up=True, eyes='shut', mouth='howl', arms='out', brows='up', waves=1, chest=1),
        monster(dy=-1, look_up=True, eyes='shut', mouth='howl', arms='out', brows='up', waves=2, chest=1),
    ]
    bark = [
        monster(lean=2, mouth='bark', brows='brave', arms='hips', bark=1, chest=2),
        monster(dy=1, lean=3, mouth='bark', brows='brave', arms='hips', bark=2, chest=2, ear_up=2),
    ]
    # Su poder: se planta con las piernas abiertas, infla el pecho y brilla
    brave = [
        monster(spread=2, arms='hips', brows='brave', chest=3, glow=True),
        monster(dy=-1, spread=2, arms='hips', brows='brave', chest=4, glow=True, mouth='grin', ear_up=1),
    ]
    return {'run': (run, 12), 'jump': (jump, 1), 'hurt': (hurt, 8), 'idle': (idle, 2), 'happy': (happy, 6),
            'howl': (howl, 3), 'bark': (bark, 6), 'brave': (brave, 4)}


def portrait():
    """Retrato de 32×32: la cara con las orejitas torcidas, las cejas y la barba de abuelito y el collar rojo."""
    im = layer(30, 30)
    d = ImageDraw.Draw(im)
    _ear_up(d, 8, 9, tilt=0, fold=True)
    d.rounded_rectangle([4, 7, 25, 30], radius=8, fill=P['shade'])
    d.rounded_rectangle([4, 6, 25, 29], radius=8, fill=P['fur'])
    _ell(d, 10, 9, 4, 2, P['light'])
    d.polygon([(23, 9), (27, 8), (29, 13), (27, 16), (23, 13)], fill=P['fur'])
    d.polygon([(24, 10), (27, 10), (27, 14), (24, 12)], fill=P['ear_in'])
    _ell(d, 15, 20, 9, 5, P['grey'])
    d.arc([6, 15, 24, 25], 30, 150, fill=P['grey_dark'], width=1)
    d.line([(12, 20), (16, 21), (19, 19)], fill=P['mouth'], width=1)
    _eye(d, 11, 14, 'open', (1, 0))
    _eye(d, 19, 14, 'open', (1, 0))
    _brow(d, 11, 10, 'brave', -1)
    _brow(d, 19, 10, 'brave', 1)
    d.arc([5, 20, 25, 30], 15, 165, fill=P['collar_edge'], width=3)
    d.arc([5, 19, 25, 29], 15, 165, fill=P['collar'], width=2)
    return outlined(im, P['outline'])
