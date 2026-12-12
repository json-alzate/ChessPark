"""
El jefe final (zona 7, el castillo-taller): el **Antirex**, el «Rey de Hojalata». Ficha: `docs/personajes/jefes/rey.md`.

Un autómata de ajedrez (la historia está en la ficha): un **caballero de hojalata**
con armadura de remaches y **cuernos curvos de latón** en el yelmo. Su silueta es la del rey de ajedrez (yelmo alto con un
aro de corona, gola como el collarín de la pieza y una falda de placas que se abre abajo como la base), pero con cuernos en
vez de cruz. Es «tecnología moderna de la Edad Media»: la **rendija del yelmo brilla como un vitral** (ámbar cuando calcula,
roja cuando manda callar, cálida cuando por fin se ríe), en el pecho lleva su **tablero-cerebro** (un tablerito con cuentas
que se mueven solas, como un ábaco), un **engranaje** en la hombrera, una **llave de cuerda** a la espalda y suelta vapor.
Tira **peones de hojalata a cuerda**. Además de las cuatro animaciones de todos los jefes trae tres para la historia: `fly`
(vuela con chorros de vapor en las botas y los brazos abiertos para agarrar), `shush` (levanta la mano de hierro
y el visor se pone rojo) y `happy` (vencido, se ríe con una galleta). El id sigue siendo `rey`: la app lo usa así.
"""
import math

from PIL import ImageDraw

import boss_kit as bk
import monster_kit as mk
from monster_kit import ell
from pixel import C, layer

META = {'id': 'rey', 'animal': 'automata', 'name': 'Antirex', 'zone': 7, 'plan': '', 'minutes': None,
        'cell': (120, 104), 'throws': 'peones de hojalata a cuerda',
        'notes': 'caballero de hojalata con cuernos de latón y silueta de rey de ajedrez: visor que brilla como un vitral, '
                 'tablero-cerebro en el pecho, engranaje en la hombrera y llave de cuerda a la espalda; tira peones de '
                 'hojalata a cuerda; vuela con vapor, manda callar con la mano de hierro y, vencido, se ríe con una galleta'}

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

P = dict(
    tin=C('#b8c4d0'), tin_hi=C('#e4ecf4'), tin_mid=C('#94a2b2'), tin_dk=C('#66748a'), tin_deep=C('#3e4858'),
    brass=C('#e0b04a'), brass_hi=C('#ffe08a'), brass_dk=C('#a8762a'),
    visor=C('#262434'),
    glow=C('#ffb43a'), glow_hi=C('#fff0a0'),            # ámbar: calcula
    red=C('#ff4a3a'), red_hi=C('#ffb0a0'),              # rojo: manda callar
    warm=C('#ffc878'), warm_hi=C('#fff4d6'),            # cálido: se ríe
    gem=C('#4ad0ff'),
    sq_light=C('#f2e6c8'), sq_dark=C('#7a5232'), bead=C('#ffb43a'), bead2=C('#4ad0ff'),
    steam=C('#eef4fa'), steam_dk=C('#c4d2e0'),
    pawn=C('#b8c4d0'), pawn_hi=C('#e4ecf4'), pawn_dk=C('#66748a'),
    cream=C('#e0b04a'), cream_shade=C('#a8762a'), tooth=C('#fffaf0'), pad=C('#66748a'),
    pupil=C('#2a1a14'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), outline=bk.LINE,
    mouth=C('#3e4858'), tongue=C('#ff8f78'), blush=C('#e89ab8'),
    crumb_light=C('#e8b070'), crumb=C('#7a4628'),
    star=C('#ffd24a'), sweat=C('#9fd8ff'), shh=C('#ffd0c8'),
)

ARM_L = 20
RELEASE = bk.RELEASE
# Dónde queda el puño respecto al hombro (en unidades de brazo): las del kit más `shush` (la mano de hierro en alto, al lado
# del yelmo) y `cookie` (la galleta junto a la rejilla del yelmo).
NEAR = dict(bk.NEAR, windup=(0.25, -1.0), hurt=(0.6, -0.95), hurt2=(0.8, -0.8), shush=(0.55, -1.05), cookie=(-0.1, -0.6))
FAR = dict(bk.FAR, rest=(-0.3, 0.7), windup=(-0.6, -0.45), release=(-0.5, 0.6), follow=(-0.4, 0.7), hurt=(-0.6, -0.9),
           hurt2=(-0.7, -0.8), sit=(-0.5, 0.5), shush=(-0.3, 0.7), cookie=(-0.4, 0.65))

BX = 56          # centro del cuerpo
HX, HY = 58, 28  # centro del yelmo (de pie)

# Las cuentas del tablero-cerebro (columna, fila en el tablerito de 4×4): se mueven entre cuadros, como si calculara.
BEADS = (((0, 1), (2, 3), (3, 0)), ((1, 1), (2, 2), (3, 0)))


# ------------------------------------------------------------------ piezas


def projectile(phase=0):
    """Peón de hojalata a cuerda de 13×13 (con contorno, 15×15): con dos ojitos ámbar y su llavecita en la espalda; en el
    segundo cuadro, tumbado (gira)."""
    im = layer(13, 13)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 7, 2, 7], fill=P['brass_dk'])          # la llavecita: el eje…
    d.rectangle([0, 5, 0, 9], fill=P['brass'])             # …y el ojo de la llave
    ell(d, 6, 3, 2, 2, P['pawn'])                          # cabeza
    d.rectangle([4, 6, 8, 6], fill=P['pawn_dk'])           # collarín
    d.polygon([(5, 7), (7, 7), (9, 10), (3, 10)], fill=P['pawn'])
    d.rectangle([2, 10, 10, 12], fill=P['pawn_dk'])        # base
    d.line([(3, 11), (9, 11)], fill=P['brass'])
    d.point([(5, 2), (5, 8)], fill=P['pawn_hi'])
    d.point([(5, 3), (7, 3)], fill=P['glow'])
    if phase == 1:
        im = im.rotate(-90)
    return bk.finish(im, P)


def gear(d, cx, cy, r, teeth=8, rot=0.0, col=None, hub=None):
    """Un engranaje de latón: dientes cuadrados alrededor, la rueda y el eje en medio."""
    col = col or P['brass']
    for i in range(teeth):
        a = rot + 2 * math.pi * i / teeth
        tx, ty = cx + math.cos(a) * (r + 1), cy + math.sin(a) * (r + 1)
        d.rectangle([round(tx) - 1, round(ty) - 1, round(tx), round(ty)], fill=col)
    ell(d, cx, cy, r, r, col)
    ell(d, cx, cy, max(1, r // 2), max(1, r // 2), hub or P['brass_dk'])
    d.point([(cx - max(1, r // 2), cy - max(1, r // 2))], fill=P['brass_hi'])


def horn(d, cx, cy, side, k=1.0):
    """Un cuerno curvo de latón que sale del costado del yelmo, sube hacia fuera y se vuelve hacia dentro en la punta (romo,
    nada afilado). `side` 1 = derecha, -1 = izquierda."""
    s = lambda v: v * k
    pts = [(cx + side * s(12), cy - s(8), max(1.5, s(4))), (cx + side * s(19), cy - s(12), max(1.2, s(3.4))),
           (cx + side * s(23), cy - s(19), max(1.0, s(2.6))), (cx + side * s(21), cy - s(25), max(1.0, s(1.6)))]
    bk.tube(d, pts, P['brass_dk'], P['brass'], P['brass_hi'], light=(-0.4 * side if side < 0 else -0.2, -0.5))


def visor_eyes(d, cx, cy, eyes, k=1.0):
    """Lo que brilla dentro de la rendija: dos ojos de luz (ceñudos), rojos al mandar callar, «^ ^» al reírse, «> <» al
    chocar o espirales al quedar mareado."""
    s = lambda v: round(v * k)
    if eyes == 'dizzy':
        for ex in (cx - s(6), cx + s(5)):
            for j, row in enumerate(bk.SPIRAL[1:6]):
                for i, ch in enumerate(row[1:6]):
                    if ch == '#':
                        d.point([(ex - 2 + i, cy - 2 + j)], fill=P['glow'])
        return
    if eyes == 'x':
        for ex, dx in ((cx - s(6), 1), (cx + s(6), -1)):
            d.line([(ex - 2 * dx, cy - 2), (ex + dx, cy), (ex - 2 * dx, cy + 2)], fill=P['glow'], width=1)
        return
    if eyes == 'closed':
        for ex in (cx - s(6), cx + s(6)):
            d.line([(ex - 3, cy + 1), (ex, cy - 2), (ex + 3, cy + 1)], fill=P['warm'], width=1)
            d.point([(ex, cy - 2)], fill=P['warm_hi'])
        return
    col, hi = (P['red'], P['red_hi']) if eyes == 'stern' else (P['glow'], P['glow_hi'])
    cut = 2 if eyes == 'stern' else 1
    for ex, side in ((cx - s(6), -1), (cx + s(6), 1)):
        # un ojo de luz en bloque (5×3) con el lado de dentro recortado en diagonal: ceño de jefe, no de malo
        d.rectangle([ex - 2, cy - 1, ex + 2, cy + 1], fill=col)
        inner = ex - side * 2
        for i in range(cut):
            d.point([(inner + side * i, cy - 1)], fill=P['visor'])
        d.point([(ex + side, cy)], fill=hi)


def helm(d, cx, cy, k=1.0, eyes='open', mouth='smile', rim=False, horns=True):
    """El yelmo de frente: los dos cuernos de latón, el casco alto de hojalata con su aro de corona, la rendija oscura que
    brilla (los ojos), la rejilla de abajo (la boca) y los remaches.

    `eyes`: open · stern (rojo, mandando callar) · closed (contento) · x · dizzy.
    `mouth`: smile (rejilla quieta) · grin · open (riéndose o gritando) · hurt · dizzy."""
    s = lambda v: round(v * k)
    if horns:
        horn(d, cx, cy, -1, k)
        horn(d, cx, cy, 1, k)
    if rim:
        d.rounded_rectangle([cx - s(14) - 1, cy - s(14) - 1, cx + s(14) + 1, cy + s(14) + 1], radius=s(6) + 1,
                            fill=P['outline'])
        ell(d, cx, cy - s(12), s(14) + 1, s(7) + 1, P['outline'])
    # el casco: un cubo redondeado con la cúpula arriba
    ell(d, cx, cy - s(12), s(14), s(7), P['tin'])
    d.rounded_rectangle([cx - s(14), cy - s(14), cx + s(14), cy + s(14)], radius=s(6), fill=P['tin'])
    d.rounded_rectangle([cx + s(6), cy - s(11), cx + s(14), cy + s(13)], radius=s(4), fill=P['tin_mid'])
    ell(d, cx - s(5), cy - s(16), s(5), max(1, s(2)), P['tin_hi'])
    d.line([(cx - s(11), cy - s(9)), (cx - s(11), cy + s(9))], fill=P['tin_hi'], width=max(1, s(2)))
    # el aro de corona alrededor de la cúpula (es un rey), con tres puntas y una gema de vitral
    band = cy - s(10)
    d.rectangle([cx - s(14), band, cx + s(14), band + max(1, s(2))], fill=P['brass'])
    d.line([(cx - s(13), band), (cx - s(2), band)], fill=P['brass_hi'])
    for px in (cx - s(8), cx, cx + s(8)):
        d.polygon([(px - s(2), band), (px, band - s(3)), (px + s(2), band)], fill=P['brass'])
    d.point([(cx, band + 1)], fill=P['gem'])
    # la rendija (el visor que brilla)
    vy0, vy1 = cy - s(2), cy + s(3)
    if eyes == 'dizzy':
        vy0, vy1 = cy - s(3), cy + s(3)
    d.rounded_rectangle([cx - s(11), vy0, cx + s(11), vy1], radius=1, fill=P['visor'])
    visor_eyes(d, cx, cy + (0 if eyes != 'dizzy' else 0), eyes, k)
    # el refuerzo de la nariz y la rejilla (la boca)
    my = cy + s(7)
    d.line([(cx, vy1 + 1), (cx, cy + s(13))], fill=P['tin_mid'])
    if mouth == 'open':
        d.arc([cx - s(6), my - s(4), cx + s(6), my + s(3)], 20, 160, fill=P['tin_deep'], width=2)
    elif mouth in ('hurt', 'dizzy'):
        d.line([(cx - s(5), my + 1), (cx - s(2), my - 1), (cx + s(2), my + 1), (cx + s(5), my - 1)], fill=P['tin_deep'])
    else:
        for gx in (cx - s(4), cx - s(1), cx + s(2), cx + s(5)):
            d.line([(gx, my), (gx, my + s(2))], fill=P['tin_deep'])
        if mouth == 'grin':
            d.point([(cx + s(7), my - 1)], fill=P['tin_deep'])
    # remaches alrededor de la rendija
    for rx_, ry_ in ((cx - s(12), cy - s(5)), (cx + s(12), cy - s(5)), (cx - s(12), cy + s(10)), (cx + s(12), cy + s(10))):
        d.point([(rx_, ry_)], fill=P['tin_hi'])
        d.point([(rx_ + 1, ry_ + 1)], fill=P['tin_dk'])


def gorget(d, cx, cy, rx, ry):
    """La gola (el collarín de la pieza del rey): un aro de placas con remaches de latón."""
    ell(d, cx, cy + 1, rx, ry, P['tin_dk'])
    ell(d, cx, cy, rx, ry - 1, P['tin_mid'])
    d.line([(cx - rx + 4, cy - ry + 2), (cx + rx - 8, cy - ry + 2)], fill=P['tin_hi'])
    for x in range(cx - rx + 4, cx + rx - 2, 6):
        d.point([(x, cy + 1)], fill=P['brass'])


def chest_board(d, x0, y0, phase=0):
    """El tablero-cerebro: un tablerito de 4×4 casillas de 3 px con marco de latón y tres cuentas que se mueven (calcula)."""
    d.rectangle([x0 - 1, y0 - 1, x0 + 12, y0 + 12], fill=P['brass_dk'])
    d.line([(x0 - 1, y0 - 1), (x0 + 12, y0 - 1)], fill=P['brass'])
    for i in range(4):
        for j in range(4):
            col = P['sq_light'] if (i + j) % 2 == 0 else P['sq_dark']
            d.rectangle([x0 + i * 3, y0 + j * 3, x0 + i * 3 + 2, y0 + j * 3 + 2], fill=col)
    for n, (i, j) in enumerate(BEADS[phase % 2]):
        bx, by = x0 + i * 3, y0 + j * 3
        d.rectangle([bx, by, bx + 2, by + 2], fill=P['bead'] if n != 1 else P['bead2'])
        d.point([(bx, by)], fill=P['glow_hi'] if n != 1 else P['tin_hi'])


def body(d, bx, top, bottom, squash=0, sit=False, phase=0):
    """El peto de hojalata con su tablero-cerebro y la falda de placas que se abre abajo como la base de la pieza, con su
    franja de latón. De pie, `bottom` es donde acaba la base (debajo van las botas)."""
    waist = bottom - 14
    cy = (top + waist) // 2 + squash // 2
    ry = (waist - top) // 2 + 2 - squash // 2
    # la falda (antes que el peto: la cintura queda debajo)
    base_y = bottom - 4
    d.polygon([(bx - 19, waist - 2), (bx + 19, waist - 2), (bx + 27, base_y), (bx - 27, base_y)], fill=P['tin_mid'])
    for y in range(waist + 2, base_y, 4):
        t = (y - waist) / max(1, base_y - waist)
        half = round(19 + 8 * t)
        d.line([(bx - half, y), (bx + half, y)], fill=P['tin_dk'])
        d.line([(bx - half + 1, y + 1), (bx - half + 6, y + 1)], fill=P['tin_hi'])
    d.rounded_rectangle([bx - 28, base_y, bx + 28, bottom], radius=2, fill=P['brass'])
    d.line([(bx - 26, base_y + 1), (bx + 18, base_y + 1)], fill=P['brass_hi'])
    d.line([(bx - 27, bottom), (bx + 27, bottom)], fill=P['brass_dk'])
    # el peto
    ell(d, bx, cy, 22 + squash // 2, ry, P['tin'])
    ell(d, bx + 10, cy + 2, 11, ry - 4, P['tin_mid'])
    ell(d, bx - 11, cy - ry // 2, 5, max(2, ry // 3), P['tin_hi'])
    for rx_ in (bx - 17, bx + 17):
        d.point([(rx_, cy + 4)], fill=P['tin_hi'])
        d.point([(rx_ + 1, cy + 5)], fill=P['tin_dk'])
    chest_board(d, bx - 4, top + 7, phase)


def wind_key(d, x, y, turned=False):
    """La llave de cuerda a la espalda: el eje sale del peto y, en la punta, el ojo de dos aros; `turned`, vista de canto
    (gira)."""
    d.rectangle([x, y - 1, x + 12, y + 1], fill=P['brass_dk'])
    d.line([(x, y - 1), (x + 12, y - 1)], fill=P['brass'])
    if turned:
        d.rounded_rectangle([x - 4, y - 7, x, y + 7], radius=1, fill=P['brass'])
        d.line([(x - 3, y - 6), (x - 3, y + 6)], fill=P['brass_hi'])
        return
    for oy in (-5, 5):
        ell(d, x - 3, y + oy, 4, 4, P['brass'])
        ell(d, x - 3, y + oy, 1, 1, (0, 0, 0, 0))
        d.point([(x - 5, y + oy - 2)], fill=P['brass_hi'])


def arm(d, shoulder, fist, far=False, gear_rot=None, palm=False, claw=False):
    """Brazo de hojalata: la hombrera redonda (la de delante con su engranaje), el tubo del brazo y el guantelete. `palm`:
    la mano abierta en alto (manda parar); `claw`: abierta para agarrar (volando)."""
    dark, base, hi = (P['tin_deep'], P['tin_dk'], None) if far else (P['tin_dk'], P['tin'], P['tin_hi'])
    bk.tube(d, [(shoulder[0], shoulder[1], 4), (fist[0], fist[1], 3)], dark, base, hi)
    ell(d, shoulder[0], shoulder[1], 8, 6, dark)
    ell(d, shoulder[0], shoulder[1] - 1, 7, 5, base)
    if not far:
        d.line([(shoulder[0] - 5, shoulder[1] - 4), (shoulder[0] + 1, shoulder[1] - 5)], fill=P['tin_hi'])
    if gear_rot is not None:
        gear(d, shoulder[0] + 1, shoulder[1], 3, 7, gear_rot)
    fx, fy = fist
    if palm:
        d.rounded_rectangle([fx - 3, fy - 9, fx + 3, fy + 2], radius=2, fill=dark)
        d.rounded_rectangle([fx - 2, fy - 8, fx + 2, fy + 1], radius=1, fill=base)
        for gx in (fx - 1, fx + 1):
            d.line([(gx, fy - 8), (gx, fy - 5)], fill=P['tin_dk'])
        d.line([(fx + 3, fy - 2), (fx + 5, fy - 4)], fill=dark, width=2)       # el pulgar
        return
    if claw:
        ell(d, fx, fy, 4, 4, dark)
        ell(d, fx, fy, 3, 3, base)
        for dx, dy in ((-5, -4), (0, -7), (5, -4)):
            d.line([(fx + dx * 0.4, fy + dy * 0.4), (fx + dx, fy + dy)], fill=dark, width=3)
            d.point([(fx + dx, fy + dy)], fill=P['tin_hi'] if not far else base)
        return
    ell(d, fx, fy, 4, 4, dark)
    ell(d, fx, fy, 3, 3, P['tin_mid'] if not far else base)
    d.line([(fx - 2, fy - 1), (fx + 2, fy - 1)], fill=dark)


def sabaton(d, x, ground, flip=False):
    """Bota de placas puntiaguda (mira a la derecha)."""
    k = -1 if flip else 1
    d.polygon([(x - 5 * k, ground - 5), (x + 3 * k, ground - 5), (x + 8 * k, ground), (x - 6 * k, ground)], fill=P['tin_mid'])
    d.line([(x - 4 * k, ground - 4), (x + 3 * k, ground - 4)], fill=P['tin_hi'])
    d.line([(x - 5 * k, ground - 2), (x + 5 * k, ground - 2)], fill=P['tin_dk'])


def puffs(out, pts, phase):
    """Bocanadas de vapor (encima, sin contorno: son aire)."""
    d = ImageDraw.Draw(out)
    for i, (x, y) in enumerate(pts):
        r = 2 + ((i + phase) % 2)
        ell(d, x, y, r + 1, r, P['steam_dk'])
        ell(d, x - 1, y - 1, r, r - 1 if r > 1 else r, P['steam'])
    return out


# ------------------------------------------------------------------ cuadros


def _head_at(dy=0, phase=0, sit=False, **_pose):
    return HX, HY + dy + (8 if sit else 0) + (1 if phase else 0)


def head_box(**pose):
    hx, hy = _head_at(**pose)
    return bk.head_box(helm, (W, H), hx, hy, eyes=pose.get('eyes', 'open'), mouth=pose.get('mouth', 'smile'))


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False,
          phase=0, extra=None):
    """Un cuadro de pie (o sentado). `extra`: `shush` (la mano en alto y las ondas), `cookie` (la galleta en la mano) o
    `gear` (un engranaje que sale disparado, en el choque)."""
    if eyes == 'x' and extra is None:
        extra = 'gear'
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    hx, hy = _head_at(dy, phase, sit)
    lift = 8 if sit else 0
    top = 48 + dy + lift
    bottom = GROUND - (6 if not sit else 2)
    near_sh = (BX + 20, 58 + dy + lift)
    far_sh = (BX - 18, 58 + dy + lift)
    near_f = bk.fist(near_sh, NEAR, near, ARM_L)
    far_f = bk.fist(far_sh, FAR, far, ARM_L)
    # detrás de todo: la llave de cuerda y el brazo de atrás
    wind_key(d, BX - 33, 64 + dy + lift, turned=bool(phase) and not sit)
    arm(d, far_sh, far_f, far=True)
    if not sit:
        for fx in (BX - 9, BX + 11):
            d.rectangle([fx - 3, bottom, fx + 3, GROUND - 4], fill=P['tin_dk'])
        sabaton(d, BX - 9, GROUND)
        sabaton(d, BX + 11, GROUND)
    body(d, BX, top, bottom, squash, sit, phase)
    if sit:
        for sx in (BX - 12, BX + 16):              # sentado: las suelas de las botas por delante
            ell(d, sx, GROUND - 4, 6, 4, P['tin_mid'])
            ell(d, sx, GROUND - 4, 4, 2, P['tin_dk'])
            d.point([(sx - 2, GROUND - 7)], fill=P['tin_hi'])
    gorget(d, BX + 2, top - 1, 20, 6)
    # el yelmo (sentado, torcido: se dibuja aparte y se inclina)
    if sit:
        hl = layer(W, H)
        helm(ImageDraw.Draw(hl), hx, hy, eyes=eyes, mouth=mouth)
        hl = hl.rotate(-12, center=(hx, hy + 10), resample=0)
        im.alpha_composite(hl, (3, 0))
        d = ImageDraw.Draw(im)
    else:
        helm(d, hx, hy, eyes=eyes, mouth=mouth)
    gear_rot = None if extra == 'gear' else phase * 0.4
    arm(d, near_sh, near_f, gear_rot=gear_rot, palm=extra == 'shush')
    if hold:
        bk.paste_proj(im, projectile(0), near_f[0], near_f[1] - 11)
    fly = near_sh[1] - 4
    if proj == 1:
        bk.paste_proj(im, projectile(1), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(0), W - 9, fly)
    d = ImageDraw.Draw(im)
    if extra == 'cookie':
        mk.cookie(im, P, near_f[0] + 1, near_f[1] - 7)
        d = ImageDraw.Draw(im)
        for x, y in ((hx + 12, hy + 18 + phase), (hx + 7, hy + 22 - phase), (hx + 16, hy + 24)):
            d.point([(x, y)], fill=P['crumb_light'])
    if extra == 'gear':
        # el engranaje de la hombrera sale disparado hacia arriba y a la derecha
        gear(d, hx + 26 + phase * 3, hy - 12 - phase * 4, 3, 7, phase * 0.5)
    if stars in (1, 2):
        bk.stars(d, P, stars, (hx, 6 + dy), spread=28, top=2)
    elif stars == 3:
        bk.stars(d, P, 3, (hx + 3, 8 + dy + lift), phase=phase * 3, spread=20, top=2)
    if eyes == 'x':
        bk.sweat(d, P, hx - 24, hy - 2)
    out = bk.finish(im, P)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 16, P['pawn_hi'])
    if extra == 'shush':
        out = _shh(out, near_f[0] + 7, near_f[1] - 4, phase)
    # vapor: una bocanada por la espalda al respirar; sentado y trabado, más
    if sit:
        out = puffs(out, [(hx - 27, hy - 2 - phase * 2), (hx + 31, hy + 8 - phase * 2), (BX - 36, 56 + lift - phase * 2)], phase)
    elif phase and eyes == 'open':
        out = puffs(out, [(BX - 26, 46 + dy)], phase)
    return out


def _shh(out, x, y, phase):
    """Las ondas de «¡alto!» que salen de la mano de hierro (sin contorno, encima: son aire)."""
    d = ImageDraw.Draw(out)
    for i, r in enumerate((5, 9, 13)):
        if phase == 0 and i == 2:
            continue
        d.arc([x - r + 1, y - r + 1, x + r + 1, y + r + 1], -40, 40, fill=P['shh'])
    return out


def fly_frame(phase):
    """Volando de frente con chorros de vapor en las botas (`phase` 0, 1, 2: los brazos suben y bajan y el chorro
    parpadea), los brazos abiertos y las manos listas para agarrar."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    bx = 59
    dy = (-2, 0, 2)[phase]
    top, bottom = 44 + dy, GROUND - 24 + dy
    near_sh, far_sh = (bx + 20, 54 + dy), (bx - 20, 54 + dy)
    lift = (-0.95, -0.6, -0.25)[phase]
    near_f = (round(near_sh[0] + 0.85 * ARM_L), round(near_sh[1] + lift * ARM_L))
    far_f = (round(far_sh[0] - 0.85 * ARM_L), round(far_sh[1] + lift * ARM_L))
    # las botas colgando, con la tobera de latón abajo (el vapor sale después, sin contorno: es aire)
    for fx in (bx - 9, bx + 9):
        d.rectangle([fx - 3, bottom, fx + 3, bottom + 4], fill=P['tin_dk'])
        d.rounded_rectangle([fx - 4, bottom + 4, fx + 4, bottom + 9], radius=2, fill=P['tin_mid'])
        d.line([(fx - 3, bottom + 5), (fx + 2, bottom + 5)], fill=P['tin_hi'])
        d.rectangle([fx - 2, bottom + 9, fx + 2, bottom + 10], fill=P['brass'])
    arm(d, far_sh, far_f, far=True, claw=True)
    body(d, bx, top, bottom, phase=phase % 2)
    gorget(d, bx + 2, top - 1, 20, 6)
    helm(d, bx, 25 + dy, eyes='open', mouth='grin')
    arm(d, near_sh, near_f, gear_rot=phase * 0.4, claw=True)
    out = bk.finish(im, P)
    # los chorros de vapor: un cono que se abre hacia abajo y acaba en bocanadas (parpadea con `phase`)
    d = ImageDraw.Draw(out)
    jet = (11, 8, 13)[phase]
    for fx in (bx - 9 + 1, bx + 9 + 1):
        y0 = bottom + 12
        d.polygon([(fx - 2, y0), (fx + 2, y0), (fx + 4, y0 + jet), (fx - 4, y0 + jet)], fill=P['steam_dk'])
        d.polygon([(fx - 1, y0), (fx + 1, y0), (fx + 2, y0 + jet - 2), (fx - 2, y0 + jet - 2)], fill=P['steam'])
        d.line([(fx - 1, y0), (fx + 1, y0)], fill=P['glow_hi'])
    return puffs(out, [(bx - 9 + 1 - 2 + phase, bottom + 13 + jet), (bx + 9 + 1 + 2 - phase, bottom + 14 + jet)], phase)


def animations():
    anims = bk.animations(frame)
    anims['fly'] = ([fly_frame(0), fly_frame(1), fly_frame(2), fly_frame(1)], 8)
    anims['shush'] = ([frame(near='shush', eyes='stern', extra='shush', phase=0),
                       frame(near='shush', eyes='stern', extra='shush', phase=1, dy=1)], 3)
    anims['happy'] = ([frame(near='cookie', eyes='closed', mouth='open', extra='cookie', phase=0),
                       frame(near='cookie', eyes='closed', mouth='open', extra='cookie', phase=1, dy=1, squash=1)], 4)
    return anims


# ------------------------------------------------------------------ retrato y escudo


def portrait():
    im = layer(46, 46)
    d = ImageDraw.Draw(im)
    ell(d, 23, 46, 20, 9, P['tin'])
    chest_board(d, 18, 40)
    gorget(d, 23, 38, 16, 4)
    helm(d, 23, 24, k=0.78, rim=True)
    return bk.finish(im, P)


def emblem_large():
    im = layer(44, 40)
    d = ImageDraw.Draw(im)
    gorget(d, 22, 36, 14, 3)
    helm(d, 22, 22, k=0.7, rim=True)
    return bk.finish(im, P)


def emblem_small():
    """El emblema del escudo pequeño (21×19 con contorno): el yelmo a 1×: dos cuernos de latón, el casco con su aro de
    corona, la rendija con los ojos ámbar y la gola."""
    im = layer(19, 17)
    d = ImageDraw.Draw(im)
    for pts in (((4, 6), (2, 4), (2, 2), (3, 0)), ((14, 6), (16, 4), (16, 2), (15, 0))):
        d.line(pts, fill=P['brass'], width=2)
    d.rounded_rectangle([4, 3, 14, 14], radius=3, fill=P['tin'])
    d.rectangle([11, 4, 14, 13], fill=P['tin_mid'])
    d.line([(5, 5), (5, 11)], fill=P['tin_hi'])
    d.line([(4, 5), (14, 5)], fill=P['brass'])
    d.rectangle([5, 8, 13, 10], fill=P['visor'])
    d.point([(6, 8), (7, 9), (12, 8), (11, 9)], fill=P['glow'])
    d.point([(8, 12), (10, 12)], fill=P['tin_deep'])
    d.rectangle([3, 15, 15, 16], fill=P['tin_mid'])
    return bk.finish(im, P)
