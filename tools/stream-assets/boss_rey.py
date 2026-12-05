"""
El jefe final (zona 7, la Guarida): el **Rey de las Sombras**, un **búho con forma de rey de ajedrez**. Ficha:
`docs/personajes/jefes/rey.md`.

Un búho-monstruo violeta, gruñón y solemne, que odia que el ajedrez sea divertido. Su silueta es la del rey: los penachos de
las orejas y la corona con la cruz arriba, un cuello de armiño (el collarín de la pieza) y el plumaje que se abre abajo como
la base. Su exageración son las **cejas enormes** fruncidas que suben hasta los penachos; lleva **monóculo** con cadenita en el
ojo de delante y una **miga de galleta** en la comisura del pico (la pista del panadero: en el fondo le gustan). Tira
**peones de sombra**. Además de las cuatro animaciones de todos los jefes trae tres para la historia: `fly` (vuela con las
garras abiertas, para llevarse al panadero), `shush` (manda callar con el ala) y `happy` (vencido, se ríe con una galleta).
"""
import math

from PIL import ImageDraw

import boss_kit as bk
import monster_kit as mk
from monster_kit import ell
from pixel import C, layer

META = {'id': 'rey', 'animal': 'buho', 'name': 'Rey de las Sombras', 'zone': 7, 'plan': '', 'minutes': None,
        'cell': (120, 104), 'throws': 'peones de sombra',
        'notes': 'búho-monstruo violeta con forma de rey de ajedrez: corona con cruz, cejas enormes, monóculo y cuello de '
                 'armiño; tira peones de sombra; vuela, manda callar y, vencido, se ríe con una galleta'}

W, H = META['cell'][0] - 2, META['cell'][1] - 2
GROUND = H - 1

P = dict(
    coat=C('#5a3e8a'), coat_mid=C('#7a5cae'), coat_dark=C('#3a2660'),
    disc=C('#cfc2e6'), disc_dk=C('#a090c4'),
    belly=C('#8a74bc'), chevron=C('#5e4690'),
    brow=C('#2a1a40'),
    iris=C('#ffb43a'), iris_rim=C('#d07a1a'),
    beak=C('#f2a846'), beak_dk=C('#c07a28'),
    crown=C('#ffd23a'), crown_dk=C('#c08a1a'), crown_hi=C('#fff0a0'), gem=C('#ff6fe0'),
    ermine=C('#f6f2fc'), ermine_dk=C('#d4cce4'), ermine_dot=C('#2a1c18'),
    monocle=C('#e8c04a'), lens=C('#e8f4f4'),
    pawn=C('#3a2660'), pawn_hi=C('#8a6ad0'), pawn_eye=C('#d8c8ff'),
    cream=C('#f2a846'), cream_shade=C('#c07a28'), tooth=C('#fffaf0'), pad=C('#c07a28'),
    pupil=C('#2a1a14'), shine=C('#fffaf0'), eye_white=C('#fffaf0'), outline=bk.LINE,
    mouth=C('#5a2a24'), tongue=C('#ff8f78'), blush=C('#e89ab8'),
    crumb_light=C('#e8b070'), crumb=C('#7a4628'),
    star=C('#ffd24a'), sweat=C('#9fd8ff'), shh=C('#e6dcf6'),
)

ARM_L = 20
RELEASE = bk.RELEASE
# Dónde queda la punta del ala respecto al hombro (en unidades de ala): las del kit más `shush` (al pico) y `cookie` (la
# galleta junto al pico). El ala de delante no sube por delante de la cara al preparar el tiro: sube por su lado.
NEAR = dict(bk.NEAR, windup=(0.25, -1.0), hurt=(0.6, -0.95), hurt2=(0.8, -0.8), shush=(-0.4, -0.8), cookie=(-0.1, -0.55))
FAR = dict(bk.FAR, rest=(-0.3, 0.7), windup=(-0.6, -0.45), release=(-0.5, 0.6), follow=(-0.4, 0.7), hurt=(-0.6, -0.9),
           hurt2=(-0.7, -0.8), sit=(-0.5, 0.5), shush=(-0.3, 0.7), cookie=(-0.4, 0.65))

BX = 56          # centro del cuerpo
HX, HY = 60, 30  # centro de la cabeza (de pie)


# ------------------------------------------------------------------ piezas


def projectile(phase=0):
    """Peón de sombra de 13×13 (con contorno, 15×15): violeta, con dos ojitos lilas; en el segundo cuadro, tumbado (gira)."""
    im = layer(13, 13)
    d = ImageDraw.Draw(im)
    ell(d, 6, 3, 2, 2, P['pawn'])                       # cabeza
    d.rectangle([4, 6, 8, 6], fill=P['pawn'])           # collarín
    d.polygon([(5, 7), (7, 7), (9, 10), (3, 10)], fill=P['pawn'])
    d.rectangle([2, 10, 10, 12], fill=P['pawn'])        # base
    d.point([(5, 2), (5, 7), (3, 11)], fill=P['pawn_hi'])
    d.point([(5, 3), (7, 3)], fill=P['pawn_eye'])
    if phase == 1:
        im = im.rotate(-90)
    return bk.finish(im, P)


def tuft(d, base, tip, k=1.0):
    """Penacho de oreja: un tubo esponjoso que se afina hacia la punta redonda (nunca un pico)."""
    bk.tube(d, [(base[0], base[1], max(2, round(4 * k))), (tip[0], tip[1], max(1, round(2 * k)))],
            P['coat_dark'], P['coat'], P['coat_mid'])


def crown(d, cx, top, k=1.0):
    """La corona del rey de ajedrez con su cruz: tres puntas redondas, banda con una gema rosa y la cruz en medio.
    `top` es la fila de arriba de la cruz."""
    s = lambda v: max(1, round(v * k))
    band_y = top + s(10)
    # la cruz
    d.rectangle([cx - s(1), top, cx + s(1) - (0 if k >= 1 else 1), top + s(7)], fill=P['crown_dk'])
    d.rectangle([cx - s(3), top + s(2), cx + s(3), top + s(3)], fill=P['crown_dk'])
    d.point([(cx - s(1), top), (cx - s(3), top + s(2))], fill=P['crown_hi'])
    # puntas (bolitas encima de cada una) y banda
    for px in (cx - s(8), cx, cx + s(8)):
        d.polygon([(px - s(3), band_y), (px, band_y - s(5)), (px + s(3), band_y)], fill=P['crown'])
        if px != cx:
            ell(d, px, band_y - s(5), s(1), s(1), P['crown'])
    d.rectangle([cx - s(10), band_y, cx + s(10), band_y + s(4)], fill=P['crown'])
    d.line([(cx - s(10), band_y + s(4)), (cx + s(10), band_y + s(4))], fill=P['crown_dk'])
    d.line([(cx - s(9), band_y + 1), (cx - s(2), band_y + 1)], fill=P['crown_hi'])
    ell(d, cx, band_y + s(2), s(2), s(1), P['gem'])
    for gx in (cx - s(6), cx + s(6)):
        d.point([(gx, band_y + s(2))], fill=P['gem'])


def head(d, cx, cy, k=1.0, eyes='open', mouth='smile', rim=False, monocle=True, crown_at=(0, 0), brows=None):
    """Cabeza de búho de frente (un poco girada hacia la derecha): penachos, disco facial lila, ojos ámbar enormes,
    cejas gruesas fruncidas, pico pequeño con su miga, monóculo y la corona encima.

    `eyes`: open · stern (párpados a media asta, mandando callar) · closed (contento) · x · dizzy.
    `mouth`: smile (el pico cerrado: serio) · grin (ufano) · open (riéndose o gritando) · hurt · dizzy.
    `crown_at`: cuánto se corre la corona (torcida al caer). `brows`: grumpy · worried · up (por defecto, según los ojos)."""
    s = lambda v: round(v * k)
    brows = brows or {'closed': 'up', 'x': 'worried', 'dizzy': 'worried'}.get(eyes, 'grumpy')
    # penachos (antes de la cabeza: la base queda debajo)
    tuft(d, (cx - s(15), cy - s(10)), (cx - s(21), cy - s(20)), k)
    tuft(d, (cx + s(15), cy - s(10)), (cx + s(21), cy - s(20)), k)
    if rim:
        ell(d, cx, cy, s(22) + 1, s(18) + 1, P['outline'])
    ell(d, cx, cy, s(22), s(18), P['coat'])
    ell(d, cx - s(6), cy - s(12), s(9), s(3), P['coat_mid'])
    # disco facial: dos círculos lila que forman el corazón del búho
    for ex in (cx - s(9), cx + s(9)):
        ell(d, ex, cy + s(1), s(10), s(11), P['disc_dk'])
    for ex in (cx - s(9), cx + s(9)):
        ell(d, ex, cy + s(1), s(9), s(10), P['disc'])
    # ojos
    le, re = (cx - s(9), cy), (cx + s(9), cy)
    if eyes in ('x', 'dizzy'):
        box = lambda e: (e[0] - s(4), e[1] - s(4), s(9), s(9))
        bk.eye_pair(d, P, box(le), box(re), eyes)
    elif eyes == 'closed':
        for ex, ey in (le, re):
            d.line([(ex - s(5), ey + s(2)), (ex, ey - s(2)), (ex + s(5), ey + s(2))], fill=P['brow'], width=2)
    else:
        for ex, ey in (le, re):
            ell(d, ex, ey, s(6), s(6), P['iris_rim'])
            ell(d, ex, ey, s(5), s(5), P['iris'])
            ell(d, ex + 1, ey, s(3), s(3), P['pupil'])
            d.rectangle([ex + 1, ey - s(2), ex + 2, ey - s(2) + 1], fill=P['shine'])
            if eyes == 'stern':
                # párpado a media asta: tapa la mitad de arriba con el color del disco y un filo oscuro
                d.pieslice([ex - s(6), ey - s(6), ex + s(6), ey + s(6)], 180, 360, fill=P['disc_dk'])
                d.line([(ex - s(6), ey), (ex + s(6), ey)], fill=P['brow'], width=2)
    # cejas (la exageración): gruesas, de lado a lado del disco
    width = max(2, s(3))
    if brows == 'grumpy':
        d.line([(cx - s(20), cy - s(10)), (cx - s(3), cy - s(5))], fill=P['brow'], width=width)
        d.line([(cx + s(3), cy - s(5)), (cx + s(20), cy - s(10))], fill=P['brow'], width=width)
    elif brows == 'worried':
        d.line([(cx - s(19), cy - s(6)), (cx - s(4), cy - s(11))], fill=P['brow'], width=width)
        d.line([(cx + s(4), cy - s(11)), (cx + s(19), cy - s(6))], fill=P['brow'], width=width)
    else:
        d.line([(cx - s(18), cy - s(9)), (cx - s(9), cy - s(13)), (cx - s(3), cy - s(11))], fill=P['brow'], width=width)
        d.line([(cx + s(3), cy - s(11)), (cx + s(9), cy - s(13)), (cx + s(18), cy - s(9))], fill=P['brow'], width=width)
    # pico
    bx, by = cx + 1, cy + s(4)
    if mouth in ('open', 'hurt'):
        d.polygon([(bx - s(3), by), (bx + s(3), by), (bx, by + s(4))], fill=P['beak'])
        ell(d, bx, by + s(7), s(3) if mouth == 'open' else s(2), s(3) if mouth == 'open' else s(2), P['mouth'])
        if mouth == 'open':
            ell(d, bx, by + s(8), s(2), 1, P['tongue'])
        d.polygon([(bx - s(3), by + s(9)), (bx + s(3), by + s(9)), (bx, by + s(11))], fill=P['beak_dk'])
    else:
        d.polygon([(bx - s(3), by), (bx + s(3), by), (bx, by + s(7))], fill=P['beak'])
        d.line([(bx, by + 1), (bx, by + s(6))], fill=P['beak_dk'])
        if mouth == 'grin':
            d.line([(bx + s(3), by + s(4)), (bx + s(6), by + s(2))], fill=P['brow'])
        elif mouth == 'dizzy':
            d.line([(bx - s(5), by + s(8)), (bx - s(2), by + s(7)), (bx + s(2), by + s(9)), (bx + s(5), by + s(8))],
                   fill=P['brow'])
    # la miga de galleta en la comisura (la pista del panadero)
    d.rectangle([bx + s(4), by + s(5), bx + s(4) + 1, by + s(5) + 1], fill=P['crumb_light'])
    d.point([(bx + s(4) + 1, by + s(5) + 1)], fill=P['crumb'])
    # monóculo en el ojo de delante, con su cadenita hasta el cuello
    if monocle is True and eyes not in ('x', 'dizzy', 'closed'):
        ex, ey = re
        d.ellipse([ex - s(7), ey - s(7), ex + s(7), ey + s(7)], outline=P['monocle'], width=1)
        d.line([(ex + s(5), ey + s(5)), (ex + s(9), ey + s(12)), (ex + s(6), cy + s(18))], fill=P['crown_dk'])
    # la corona
    if crown_at is not None:
        dx, dy = crown_at
        crown(d, cx + s(dx), cy - s(29) + s(dy), k)


def collar(d, cx, cy, rx, ry):
    """Cuello de armiño (el collarín de la pieza del rey): blanco, con su sombra abajo y las colitas negras."""
    ell(d, cx, cy + 1, rx, ry, P['ermine_dk'])
    ell(d, cx, cy, rx, ry - 1, P['ermine'])
    for i, x in enumerate(range(cx - rx + 4, cx + rx - 2, 6)):
        y = cy - 1 + (i % 2) * 2
        d.rectangle([x, y, x, y + 1], fill=P['ermine_dot'])


def body(d, bx, top, bottom, squash=0, sit=False):
    """El cuerpo: un huevo violeta con el pecho moteado (chevrones), que se abre abajo como la base de la pieza."""
    cy = (top + bottom) // 2 + squash // 2
    ry = (bottom - top) // 2 - squash // 2
    ell(d, bx, cy, 24 + squash // 2, ry, P['coat'])
    ell(d, bx - 9, cy - ry // 2, 7, ry // 3, P['coat_mid'])
    ell(d, bx + 4, cy + 2, 15, ry - 6, P['belly'])
    for row, y in enumerate(range(cy - ry + 12, cy + ry - 6, 6)):
        for x in range(bx - 8 + (row % 2) * 3, bx + 16, 6):
            d.line([(x - 2, y - 1), (x, y + 1), (x + 2, y - 1)], fill=P['chevron'])
    # la base de la pieza
    base_top = bottom - (6 if sit else 9)
    d.rounded_rectangle([bx - 28, base_top, bx + 28, bottom], radius=4, fill=P['coat_dark'])
    d.rounded_rectangle([bx - 27, base_top + 1, bx + 27, bottom - 1], radius=3, fill=P['coat'])
    d.line([(bx - 24, base_top + 2), (bx + 20, base_top + 2)], fill=P['coat_mid'])


def wing(d, shoulder, tip, far=False):
    """Ala-brazo: un tubo de plumas del hombro a la punta, con tres plumas de vuelo abiertas como dedos."""
    dark, base, hi = (P['outline'], P['coat_dark'], None) if far else (P['coat_dark'], P['coat_mid'], P['disc_dk'])
    bk.tube(d, [(shoulder[0], shoulder[1], 6), (tip[0], tip[1], 4)], dark, base, hi)
    ux, uy = tip[0] - shoulder[0], tip[1] - shoulder[1]
    n = math.hypot(ux, uy) or 1
    ux, uy = ux / n, uy / n
    px, py = -uy, ux
    for off in (-3, 0, 3):
        fx = round(tip[0] + ux * 4 + px * off)
        fy = round(tip[1] + uy * 4 + py * off)
        ell(d, fx, fy, 3, 3, dark)
        ell(d, fx, fy, 2, 2, base)


def big_wing(d, shoulder, angle, length, left):
    """Ala abierta para volar: cinco plumas de vuelo en abanico desde el hombro; `angle` es la del borde de delante y el
    abanico se abre hacia abajo (a la izquierda o a la derecha según `left`)."""
    step = -0.3 if left else 0.3
    tips = []
    for i, share in enumerate((1.0, 0.94, 0.84, 0.72, 0.58)):
        a = angle + step * i
        tips.append((shoulder[0] + math.cos(a) * length * share, shoulder[1] + math.sin(a) * length * share))
    d.polygon([shoulder] + [(round(x), round(y)) for x, y in tips], fill=P['coat_dark'])
    for x, y in tips:
        bk.tube(d, [(shoulder[0], shoulder[1], 5), (x, y, 3)], P['coat_dark'], P['coat'])
    for x, y in tips[:3]:
        ell(d, round(x), round(y), 3, 3, P['coat_mid'])
    # las cobertoras (una banda clara cerca del hombro)
    bx, by = shoulder[0] + math.cos(angle + step) * 10, shoulder[1] + math.sin(angle + step) * 10
    ell(d, round(bx), round(by), 6, 5, P['coat_mid'])


def foot(d, x, ground, open_=False):
    """Pata de búho naranja y redonda (tipo pantufla): tres deditos romos; abiertas, en abanico para agarrar."""
    if open_:
        for dx, dy in ((-4, 1), (0, 3), (4, 1)):
            d.line([(x, ground - 6), (x + dx, ground - 1 + dy - 3)], fill=P['beak_dk'], width=3)
            ell(d, x + dx, ground - 2 + dy - 3, 2, 2, P['beak'])
        ell(d, x, ground - 7, 4, 3, P['beak'])
        return
    d.rounded_rectangle([x - 6, ground - 5, x + 6, ground], radius=2, fill=P['beak'])
    for tx in (x - 2, x + 2):
        d.line([(tx, ground - 2), (tx, ground)], fill=P['beak_dk'])


# ------------------------------------------------------------------ cuadros


def _head_at(dy=0, phase=0, sit=False, **_pose):
    return HX, HY + dy + (8 if sit else 0) + (1 if phase else 0)


def head_box(**pose):
    hx, hy = _head_at(**pose)
    return bk.head_box(head, (W, H), hx, hy, eyes=pose.get('eyes', 'open'), mouth=pose.get('mouth', 'smile'))


def frame(dy=0, squash=0, near='rest', far='rest', eyes='open', mouth='smile', hold=False, proj=0, stars=0, sit=False,
          phase=0, extra=None):
    """Un cuadro de pie (o sentado) con las alas como brazos. `extra`: `shush` (las ondas del «¡shhh!»), `cookie` (la
    galleta en el ala) o `monocle` (el monóculo saltando, en el choque)."""
    if eyes == 'x' and extra is None:
        extra = 'monocle'                          # en el choque, el monóculo sale disparado
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    hx, hy = _head_at(dy, phase, sit)
    lift = 8 if sit else 0
    top, bottom = 50 + dy + lift, GROUND - (0 if not sit else 0)
    near_sh = (BX + 18, 62 + dy + lift)
    far_sh = (BX - 16, 62 + dy + lift)
    near_f = bk.fist(near_sh, NEAR, near, ARM_L)
    far_f = bk.fist(far_sh, FAR, far, ARM_L)
    wing(d, far_sh, far_f, far=True)
    body(d, BX, top, bottom - 2, squash, sit)
    collar(d, BX + 3, top + 2, 21, 6)
    if sit:
        for sx in (BX - 10, BX + 14):              # sentado: las plantas de las patas por delante
            ell(d, sx, GROUND - 4, 6, 4, P['beak'])
            for tx in (sx - 3, sx, sx + 3):
                d.point([(tx, GROUND - 7)], fill=P['beak_dk'])
    else:
        foot(d, BX - 8, GROUND)
        foot(d, BX + 12, GROUND)
    monocle = extra != 'monocle'
    crown_at = (6, 4) if sit else (0, 0)
    head(d, hx, hy, eyes=eyes, mouth=mouth, monocle=monocle, crown_at=crown_at)
    wing(d, near_sh, near_f)
    if extra == 'shush':
        # una pluma de vuelo levantada como un dedo, delante del pico: «¡shhh!»
        bk.tube(d, [(near_f[0] - 1, near_f[1] - 2, 3), (hx + 1, hy + 2, 2)], P['coat_dark'], P['coat_mid'], P['disc_dk'])
    if hold:
        bk.paste_proj(im, projectile(0), near_f[0], near_f[1] - 11)
    fly = near_sh[1] - 4
    if proj == 1:
        bk.paste_proj(im, projectile(1), near_f[0] + RELEASE[0], near_f[1] + RELEASE[1])
    elif proj == 2:
        bk.paste_proj(im, projectile(0), W - 9, fly)
    d = ImageDraw.Draw(im)
    if extra == 'cookie':
        mk.cookie(im, P, near_f[0] + 1, near_f[1] - 8)
        d = ImageDraw.Draw(im)
        for x, y in ((hx + 12, hy + 18 + phase), (hx + 7, hy + 22 - phase), (hx + 16, hy + 24)):
            d.point([(x, y)], fill=P['crumb_light'])
    if extra == 'monocle':
        # el monóculo sale disparado hacia arriba y a la derecha
        mx, my = hx + 24 + phase * 3, hy - 14 - phase * 4
        d.ellipse([mx - 4, my - 4, mx + 4, my + 4], outline=P['monocle'], width=1)
        d.line([(mx + 3, my + 3), (mx + 6, my + 8)], fill=P['crown_dk'])
    if stars in (1, 2):
        bk.stars(d, P, stars, (hx, 6 + dy), spread=26, top=2)
    elif stars == 3:
        bk.stars(d, P, 3, (hx, 8 + dy + lift), phase=phase * 3, spread=18, top=2)
    if eyes == 'x':
        bk.sweat(d, P, hx - 24, hy - 4)
    out = bk.finish(im, P)
    if proj == 2:
        out = bk.motion(out, fly, near_f[0] + 8, W - 16, P['pawn_hi'])
    if extra == 'shush':
        out = _shh(out, hx + 4, hy + 6, phase)
    return out


def _shh(out, x, y, phase):
    """Las ondas del «¡shhh!» delante del pico (sin contorno, encima: son aire)."""
    d = ImageDraw.Draw(out)
    for i, r in enumerate((10, 15, 20)):
        if phase == 0 and i == 2:
            continue
        d.arc([x - r + 1, y - r + 1, x + r + 1, y + r + 1], -35, 35, fill=P['shh'])
    return out


def fly_frame(phase):
    """Volando de frente, las alas abiertas (`phase` 0 arriba, 1 en medio, 2 abajo) y las patas abiertas para agarrar."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    bx = 59
    dy = (-2, 0, 2)[phase]
    near_sh, far_sh = (bx + 17, 58 + dy), (bx - 17, 58 + dy)
    angle = (-1.0, -0.25, 0.55)[phase]
    big_wing(d, far_sh, math.pi - angle, 38, left=True)
    big_wing(d, near_sh, angle, 38, left=False)
    for fx in (bx - 9, bx + 9):
        foot(d, fx, GROUND - 2 + dy, open_=True)
    body(d, bx, 48 + dy, GROUND - 10 + dy)
    collar(d, bx + 2, 50 + dy, 21, 6)
    head(d, bx + 2, 28 + dy, eyes='open', mouth='grin')
    return bk.finish(im, P)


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
    ell(d, 23, 46, 20, 10, P['coat'])
    collar(d, 23, 42, 18, 5)
    head(d, 23, 25, k=0.86, rim=True)
    return bk.finish(im, P)


def emblem_large():
    im = layer(44, 40)
    d = ImageDraw.Draw(im)
    collar(d, 22, 37, 15, 3)
    head(d, 22, 22, k=0.74, rim=True)
    return bk.finish(im, P)


def emblem_small():
    """El emblema del escudo pequeño (21×19 con contorno): la cara del búho a 1×: corona, penachos, dos ojos ámbar enormes
    bajo las cejas y el pico."""
    im = layer(19, 17)
    d = ImageDraw.Draw(im)
    for x0, x1 in ((2, 0), (16, 18)):                       # penachos
        d.line([(x0, 6), (x1, 2)], fill=P['coat'], width=2)
    ell(d, 9, 10, 8, 6, P['coat'])
    ell(d, 6, 10, 4, 4, P['disc'])
    ell(d, 12, 10, 4, 4, P['disc'])
    for ex in (6, 12):
        ell(d, ex, 10, 2, 2, P['iris'])
        d.point([(ex, 10)], fill=P['pupil'])
    d.line([(2, 6), (8, 8)], fill=P['brow'])                 # cejas fruncidas
    d.line([(10, 8), (16, 6)], fill=P['brow'])
    d.polygon([(8, 12), (10, 12), (9, 15)], fill=P['beak'])
    d.rectangle([5, 2, 13, 4], fill=P['crown'])             # la corona con su cruz
    d.point([(5, 1), (13, 1)], fill=P['crown'])
    d.line([(9, 0), (9, 2)], fill=P['crown_dk'])
    d.point([(9, 3)], fill=P['gem'])
    return bk.finish(im, P)
