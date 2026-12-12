"""
Piezas de nivel por bioma del Chess Runner: las 7 zonas se distinguen entre sí y cada una es más oscura que la anterior (solo la estrella conserva todo su color).

Por zona `z` (1 a 7), en `assets/images/runner-levels/` (los escribe `export_levels.py`):
- `level-<z>-platform`: 3 cuadros de 16×10: borde izquierdo, centro que se repite, borde derecho.
- `level-<z>-void`: 2 cuadros de 16×24 (el fondo del vacío, se repite en horizontal) y `level-<z>-void-edge`: 4×24, el borde marcado (mira a la derecha; la app lo voltea).
- `level-<z>-thrower`: 3 cuadros de 20×28: la pieza traviesa (quieta, se balancea avisando, tira). Es un peón violeta con un gorrito de su bioma; amable.
- `level-<z>-projectile`: 2 cuadros de 8×8: bellota, terrón, coco, piedrita, bolita de barro, burbuja, bolita de sombra.
- `level-<z>-star`: 4 cuadros de 14×14, gira; `level-<z>-flag`: 3 cuadros de 24×50, ondea; ancla en el pie del mástil.
Determinista: el único azar es `random.Random` con semilla fija. Diseño: `docs/personajes/NIVELES.md`; contrato: `docs/personajes/ASSETS_SPEC.md`.
"""
import random

from PIL import ImageDraw

from pixel import C, layer, outlined

OUT = C('#17121a')
ZONES = {
    1: dict(name='Bosque', top=('#9bdc5a', '#6cb83e'), body=('#96633a', '#744a2a', '#54341e'), void=('#4a3626', '#2e2118', '#1c140f'), flag='#e5483f', accent='#c08a54'),
    2: dict(name='Praderas', top=('#d6cc62', '#aca542'), body=('#8e6636', '#6e4e2a', '#4e361c'), void=('#49381f', '#2e2315', '#1b140c'), flag='#f0903c', accent='#f0d078'),
    3: dict(name='Selva', top=('#4fa058', '#357a44'), body=('#646c5a', '#4a5244', '#343a30'), void=('#2a3a2c', '#1a261d', '#101812'), flag='#2ec4a0', accent='#3f8a4a'),
    4: dict(name='Cañón', top=('#c4764a', '#a05c38'), body=('#8e4f34', '#703c28', '#52291c'), void=('#3a2019', '#261411', '#180c0a'), flag='#e8bd78', accent='#c4764a'),
    5: dict(name='Sabana', top=('#9c8250', '#7c683e'), body=('#6e5a40', '#544430', '#3c3022'), void=('#2c241c', '#1c1712', '#110e0a'), flag='#c86a2a', accent='#d8ccb0'),
    6: dict(name='Pantano', top=('#558a7a', '#3e6c60'), body=('#3f544c', '#2f403a', '#212e2a'), void=('#0a2828', '#071c1e', '#051214'), flag='#4fb8c0', accent='#7ab8a8'),
    7: dict(name='Guarida', top=('#a08cc8', '#6e5a98'), body=('#3a3250', '#2c263e', '#201c2e'), void=('#1a1226', '#120c1c', '#0a0612'), flag='#9a5ae0', accent='#b888ff'),
}
PAWN = (C('#4a2a8a'), C('#7f52d8'), C('#a884f2'), C('#c9b2ff'))


def pal(z):
    return ZONES[z]


def _platform_deco(z, d, x0, x1, rnd):
    """Lo que hace reconocible al cuerpo de la plataforma en cada bioma."""
    p = pal(z)
    dark, deep = C(p['body'][1]), C(p['body'][2])
    light = C(p['accent'])
    if z == 1:                                                   # corteza y un anillo de tronco
        for x in range(x0 + 2, x1, 5):
            d.line([(x, 4), (x, 7)], fill=dark)
    elif z == 2:                                                 # tablillas de cerca
        for x in range(x0 + 3, x1, 4):
            d.line([(x, 3), (x, 8)], fill=deep)
    elif z == 3:                                                 # sillares de ruina y liana que cuelga
        d.line([(x0, 6), (x1, 6)], fill=deep)
        for x in range(x0 + 4, x1, 8):
            d.line([(x, 3), (x, 5)], fill=deep)
        d.line([(x0 + 10, 3), (x0 + 10, 9)], fill=light)
    elif z == 4:                                                 # estratos del cañón
        d.line([(x0, 5), (x1, 5)], fill=dark)
        d.line([(x0, 7), (x1, 7)], fill=deep)
    elif z == 5:                                                 # tierra reseca y un hueso
        d.line([(x0 + 3, 4), (x0 + 5, 7), (x0 + 4, 8)], fill=deep)
        d.rectangle([x0 + 8, 5, x0 + 10, 5], fill=light)
        d.point([(x0 + 7, 4), (x0 + 7, 6), (x0 + 11, 4), (x0 + 11, 6)], fill=light)
    elif z == 6:                                                 # musgo que gotea
        for x in range(x0 + 1, x1, 5):
            d.line([(x, 3), (x, 3 + rnd.randint(2, 5))], fill=light)
    else:                                                        # casillas rotas del tablero
        for x in range(x0, x1, 4):
            for y in (3, 6):
                if ((x - x0) // 4 + y // 3) % 2:
                    d.rectangle([x, y, x + 3, y + 2], fill=dark)


def platform(z):
    """[izquierda, centro, derecha], 16×10: 2 filas de superficie y cuerpo con su adorno. Los extremos se redondean abajo."""
    p = pal(z)
    frames = []
    for piece in ('left', 'mid', 'right'):
        rnd = random.Random(z * 100 + len(frames))
        im = layer(16, 10)
        d = ImageDraw.Draw(im)
        x0 = 1 if piece == 'left' else 0
        x1 = 14 if piece == 'right' else 15
        d.rectangle([x0, 0, x1, 8], fill=OUT)
        d.rectangle([x0 + (piece == 'left'), 3, x1 - (piece == 'right'), 7], fill=C(p['body'][0]))
        _platform_deco(z, d, x0 + 1, x1 - 1, rnd)
        d.rectangle([x0 + (piece == 'left'), 1, x1 - (piece == 'right'), 1], fill=C(p['top'][0]))
        d.rectangle([x0 + (piece == 'left'), 2, x1 - (piece == 'right'), 2], fill=C(p['top'][1]))
        if piece == 'left':
            d.rectangle([x0, 9, x1, 9], fill=(0, 0, 0, 0))
            d.line([(x0 + 2, 9), (x1, 9)], fill=OUT)
        elif piece == 'right':
            d.line([(x0, 9), (x1 - 2, 9)], fill=OUT)
        else:
            d.line([(x0, 9), (x1, 9)], fill=OUT)
        frames.append(im)
    return frames


def _void_deco(z, d, t):
    """El fondo de cada vacío, con un movimiento muy leve entre los dos cuadros (`t`)."""
    p = pal(z)
    light = C(p['accent'])
    if z == 1:                                                   # raíces que cuelgan
        for x, n in ((3, 7), (11, 5)):
            d.line([(x, 0), (x, n), (x + 1, n + 2 + t)], fill=C(p['body'][2]))
    elif z == 2:                                                 # madriguera: piedritas y una zanahoria perdida
        d.rectangle([4, 12 + t, 5, 13 + t], fill=C('#c8712a'))
        d.point([(5, 11 + t)], fill=C('#6cb83e'))
        d.point([(12, 6), (13, 16)], fill=C(p['body'][1]))
    elif z == 3:                                                 # lianas que se mecen
        d.line([(4, 0), (4 + t, 10)], fill=light)
        d.line([(12, 0), (12 - t, 7)], fill=light)
    elif z == 4:                                                 # estratos profundos
        for y in (6, 13):
            d.line([(0, y), (15, y)], fill=C(p['body'][2]))
        d.point([(5 + t * 4, 9)], fill=C(p['top'][1]))
    elif z == 5:                                                 # grieta seca y hueso
        d.line([(9, 0), (7, 6), (10, 12)], fill=C('#0a0806'))
        d.rectangle([2, 15, 5, 15], fill=C(p['accent'], 170))
        d.point([(12, 4 + t * 3), (4, 9 + t * 3)], fill=C('#6e5a40'))   # tierra que cae
    elif z == 6:                                                 # agua con ondas
        for y, x in ((5, 2 + t * 2), (11, 9 - t * 2), (17, 4 + t)):
            d.line([(x, y), (x + 4, y)], fill=light)
    else:                                                        # grieta violeta que late
        core = C('#c070ff') if t else C('#7a48b0')
        d.line([(8, 0), (6, 7), (9, 13), (7, 23)], fill=core)
        d.point([(3, 10 + t), (12, 5 - t)], fill=C('#7a48b0'))


def void(z):
    """Dos cuadros de 16×24: bajan del color de la zona a su fondo oscuro."""
    p = pal(z)
    frames = []
    for t in range(2):
        im = layer(16, 24)
        d = ImageDraw.Draw(im)
        for y in range(24):
            d.line([(0, y), (15, y)], fill=C(p['void'][0 if y < 6 else 1 if y < 15 else 2]))
        _void_deco(z, d, t)
        frames.append(im)
    return frames


def void_edge(z):
    """4×24: el borde del vacío se ve antes de llegar: la superficie cae en corte, con su contorno."""
    p = pal(z)
    im = layer(4, 24)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 2, 23], fill=C(p['body'][1]))
    d.rectangle([0, 0, 2, 1], fill=C(p['top'][0]))
    d.rectangle([0, 2, 2, 2], fill=C(p['top'][1]))
    d.line([(0, 8), (2, 8)], fill=C(p['body'][2]))
    d.line([(0, 16), (2, 16)], fill=C(p['body'][2]))
    d.line([(3, 0), (3, 23)], fill=OUT)
    return im


def _hat(d, z, cx, top):
    """El gorrito del bioma, encima de la cabeza del peón."""
    p = pal(z)
    a, b = C(p['accent']), C(p['flag'])
    if z == 1:                                                   # cascarilla de bellota
        d.ellipse([cx - 4, top, cx + 4, top + 4], fill=C('#8a5a34'))
        d.point([(cx, top - 1)], fill=C('#54341e'))
    elif z == 2:                                                 # sombrero de paja
        d.rectangle([cx - 5, top + 3, cx + 5, top + 3], fill=a)
        d.rectangle([cx - 3, top, cx + 3, top + 2], fill=a)
        d.line([(cx - 3, top + 2), (cx + 3, top + 2)], fill=b)
    elif z == 3:                                                 # hoja grande
        d.polygon([(cx - 5, top + 4), (cx, top - 1), (cx + 5, top + 4)], fill=C('#4fa058'))
        d.line([(cx, top), (cx, top + 3)], fill=C('#2e6c3c'))
    elif z == 4:                                                 # sombrero de vaquero
        d.rectangle([cx - 6, top + 3, cx + 6, top + 3], fill=C('#b07c48'))
        d.rectangle([cx - 3, top, cx + 3, top + 2], fill=C('#b07c48'))
    elif z == 5:                                                 # penacho de hierba seca
        for x, dx in ((-2, -2), (0, 0), (2, 2)):
            d.line([(cx + x, top + 4), (cx + x + dx, top)], fill=C('#d8b05a'))
    elif z == 6:                                                 # nenúfar
        d.ellipse([cx - 4, top + 1, cx + 4, top + 4], fill=C('#558a7a'))
        d.point([(cx, top), (cx - 1, top + 1), (cx + 1, top + 1)], fill=C('#f2b6c0'))
    else:                                                        # coronita del Rey
        d.rectangle([cx - 3, top + 2, cx + 3, top + 4], fill=C('#ffd24a'))
        d.point([(cx - 3, top + 1), (cx, top + 1), (cx + 3, top + 1)], fill=C('#ffd24a'))


def thrower_frame(z, pose):
    """El peón: `idle`, `wind` (se echa atrás y se balancea, avisando) o `throw` (adelante, con la boca abierta)."""
    im = layer(18, 26)
    d = ImageDraw.Draw(im)
    lean = {'idle': 0, 'wind': 2, 'throw': -2}[pose]
    cx = 9
    d.rectangle([3, 22, 14, 25], fill=PAWN[1])                   # basa
    d.line([(3, 22), (14, 22)], fill=PAWN[3])
    d.line([(3, 25), (14, 25)], fill=PAWN[0])
    d.polygon([(cx - 3 + lean // 2, 14), (cx + 3 + lean // 2, 14), (cx + 4, 22), (cx - 4, 22)], fill=PAWN[1])
    d.line([(cx - 3 + lean // 2, 14), (cx - 4, 21)], fill=PAWN[2])
    d.rectangle([cx - 4 + lean, 13, cx + 4 + lean, 14], fill=PAWN[2])       # collarín
    d.ellipse([cx - 6 + lean, 4, cx + 6 + lean, 13], fill=PAWN[1])          # cabeza
    d.chord([cx - 6 + lean, 4, cx + 6 + lean, 13], 170, 300, fill=PAWN[2])
    hx = cx + lean
    for ex in (hx - 3, hx + 2):                                  # ojos grandes y amables, mirando a quien corre (a la izquierda)
        d.rectangle([ex, 7, ex + 2, 10], fill=C('#fffaf0'))
        d.rectangle([ex, 8, ex + 1, 10], fill=C('#1c1820'))
    if pose == 'throw':
        d.rectangle([hx - 1, 11, hx + 1, 12], fill=C('#5a1f2b'))
    else:
        d.line([(hx - 1, 12), (hx + 1, 12)], fill=C('#1c1820'))
        d.point([(hx - 2, 11)], fill=C('#1c1820'))               # media sonrisa: traviesa, no enfadada
    _hat(d, z, hx, 0)
    return outlined(im, OUT)


def thrower(z):
    return [thrower_frame(z, 'idle'), thrower_frame(z, 'wind'), thrower_frame(z, 'throw')]


def _ball(d, c):
    """Una bola de 6×6 sin diagonales de rombo."""
    d.rectangle([1, 0, 4, 5], fill=c)
    d.rectangle([0, 1, 5, 4], fill=c)


def projectile(z):
    """Dos cuadros de 8×8 (6×6 más el contorno), redondos y blanditos: lo que tira la pieza, del bioma. El brillo salta de esquina para que se vea rodar."""
    frames = []
    for t in range(2):
        im = layer(6, 6)
        d = ImageDraw.Draw(im)
        shine = (4, 4) if t else (1, 1)
        if z == 1:                                               # bellota
            d.ellipse([1, 2, 4, 5], fill=C('#b07c48'))
            d.rectangle([1, 1, 4, 2], fill=C('#5c3a20'))
            d.point([(2 + t, 0)], fill=C('#5c3a20'))
            d.point([(2 + t * 2, 3 + t)], fill=C('#e8c090'))
        elif z == 2:                                             # terrón
            _ball(d, C('#8a6a3a'))
            d.point([shine, (5 - shine[0], shine[1])], fill=C('#6cb83e'))
        elif z == 3:                                             # coco
            _ball(d, C('#2c1a0c'))
            d.point([shine], fill=C('#f0e6d0'))
        elif z == 4:                                             # piedrita
            _ball(d, C('#f0e0d0'))
            d.point([shine], fill=C('#9a7868'))
        elif z == 5:                                             # bolita de barro
            _ball(d, C('#2e2010'))
            d.point([shine], fill=C('#b08a54'))
        elif z == 6:                                             # burbuja
            _ball(d, C('#c8f4f4'))
            d.rectangle([1, 1, 4, 4], fill=C('#2e5a5e'))
            d.point([shine], fill=C('#ffffff'))
        else:                                                    # bolita de sombra
            _ball(d, C('#b078f0'))
            d.point([shine], fill=C('#f0e0ff'))
        frames.append(outlined(im, OUT))
    return frames


def star(z):
    """Cuatro cuadros de 14×14 que giran. Conserva su oro en todas las zonas: es lo que no se apaga (`z` solo por contrato con las demás piezas)."""
    rim = C('#a8681a')
    frames = []
    for half in (6, 5, 3, 5):
        im = layer(14, 14)
        d = ImageDraw.Draw(im)
        cx, cy = 7, 7
        pts = [(cx, cy - 6), (cx + half * 0.35, cy - 2), (cx + half, cy - 2), (cx + half * 0.5, cy + 1), (cx + half * 0.8, cy + 6), (cx, cy + 3),
               (cx - half * 0.8, cy + 6), (cx - half * 0.5, cy + 1), (cx - half, cy - 2), (cx - half * 0.35, cy - 2)]
        d.polygon([(round(x), round(y)) for x, y in pts], fill=C('#ffd24a'), outline=rim)
        d.line([(cx, cy - 3), (cx, cy + 1)], fill=C('#fff0a8'))
        frames.append(im)
    return frames


def flag(z):
    """Tres cuadros de 24×50: mástil de la altura de un monstruo, base del bioma y un banderín de 18×16 que ondea con la galleta-tablero."""
    p = pal(z)
    col = C(p['flag'])
    frames = []
    for t in range(3):
        im = layer(24, 50)
        d = ImageDraw.Draw(im)
        d.rectangle([3, 3, 5, 47], fill=OUT)
        d.line([(4, 3), (4, 47)], fill=C('#e8e0cc'))
        d.ellipse([2, 0, 6, 4], fill=OUT)
        d.ellipse([3, 1, 5, 3], fill=C('#ffd24a'))
        d.rectangle([0, 46, 9, 49], fill=OUT)
        d.rectangle([1, 47, 8, 48], fill=C(p['body'][0]))
        d.line([(1, 47), (8, 47)], fill=C(p['top'][0]))
        wave = lambda x: (0, 1, 1, 0, -1, -1)[(x + t * 2) % 6]
        for x in range(5, 23):                                   # el banderín: sube y baja como una onda y se afina hacia la punta
            drop = (x - 5) // 3
            y0, y1 = 6 + wave(x) + drop, 21 + wave(x) - drop
            d.line([(x, y0 - 1), (x, y1 + 1)], fill=OUT)
            d.line([(x, y0), (x, y1)], fill=col)
        for dx, dy, c in ((9, 11, '#6b3d1e'), (10, 11, '#e8cfa0'), (11, 11, '#6b3d1e'), (9, 13, '#e8cfa0'), (10, 13, '#6b3d1e'), (11, 13, '#e8cfa0')):
            d.rectangle([dx, dy + wave(dx), dx, dy + 1 + wave(dx)], fill=C(c))  # el damero de la galleta
        frames.append(im)
    return frames


def build_zone(z):
    return {f'level-{z}-platform': (platform(z), 1), f'level-{z}-void': (void(z), 2), f'level-{z}-void-edge': ([void_edge(z)], 1),
            f'level-{z}-thrower': (thrower(z), 4), f'level-{z}-projectile': (projectile(z), 8), f'level-{z}-star': (star(z), 8),
            f'level-{z}-flag': (flag(z), 6)}
