#!/usr/bin/env python3
"""
La puerta del castillo (zona 7): una muralla con su portón y, delante, **ocho casillas como la fila de peones del tablero**. Cada personaje que llega
se para en una casilla (la app le pinta encima su carita) y, con 8 de 8, el portón se abre y deja pasar hacia el Rey de las Sombras.

- `map-gate`: tira de 5 cuadros de 128×40: 0 cerrada · 1 a 3 abriéndose · 4 abierta. Va encima de `map-zone-7`, en `zones.7.gate` de `map.json`.
- `map-gate-lit`: 14×14, 2 cuadros: la casilla ocupada, con su filo dorado que late.
`zones.7.gate` da `x`,`y` (esquina) y `squares`: la esquina de cada casilla, en px de la escena. La carita de 12×12 va 1 px dentro.

    ./.venv/bin/python map_castle.py            # escribe solo estos sprites y su entrada en map.json
    ./.venv/bin/python map_castle.py --preview  # docs/local/preview/noche3-gate.png
"""
import argparse
import json

from PIL import Image, ImageDraw

from pack_common import APP_IMAGES, PREVIEW_DIR, write_json
from pack_markers import FACES, marker
from pixel import C, layer

W, H = 128, 40
SQUARE = 14
ROW_X, ROW_Y = 8, 26           # esquina de la primera casilla, en el sprite
GATE_X, GATE_Y = 46, 57        # esquina del sprite en la escena: entre el último portal (70,106) y el Rey (110,53)
DOOR_X0, DOOR_X1, DOOR_Y0, DOOR_Y1 = 50, 77, 7, 25

OUT = C('#0c0a10')
STONE = (C('#2e2838'), C('#423a50'), C('#5a5070'), C('#766a90'))
TILE_L, TILE_L_HI = C('#a08cb4'), C('#baa8cc')
TILE_D, TILE_D_HI = C('#4e3a60'), C('#64507a')
GLYPH_ON_L, GLYPH_ON_D = C('#5e4c74'), C('#9a86ae')
WOOD = (C('#4a2c1c'), C('#6a4228'), C('#8a5a34'))
IRON, IRON_HI = C('#3a3644'), C('#6a6478')
GOLD, GOLD_HI = C('#ffd24a'), C('#fff0a8')
GLOW = (C('#ffb84a'), C('#ffd98a'), C('#fff2c8'))


def _wall(d):
    """Muralla con almenas, hiladas y dos torrecitas en los extremos."""
    d.rectangle([4, 7, W - 5, ROW_Y - 1], fill=OUT)
    d.rectangle([5, 8, W - 6, ROW_Y - 1], fill=STONE[1])
    for x in range(8, W - 8, 8):                                 # almenas
        d.rectangle([x - 1, 3, x + 4, 7], fill=OUT)
        d.rectangle([x, 4, x + 3, 7], fill=STONE[2])
    for row, y in enumerate(range(11, ROW_Y - 1, 4)):            # hiladas de sillares
        d.line([(5, y), (W - 6, y)], fill=STONE[0])
        for x in range(8 + 5 * (row % 2), W - 6, 10):
            d.line([(x, y - 3), (x, y - 1)], fill=STONE[0])
    d.line([(5, 8), (W - 6, 8)], fill=STONE[3])
    for x0 in (0, W - 9):                                        # torrecitas: bajan hasta la fila de casillas
        d.rectangle([x0, 0, x0 + 8, H - 1], fill=OUT)
        d.rectangle([x0 + 1, 1, x0 + 7, H - 2], fill=STONE[2])
        d.rectangle([x0 + 1, 1, x0 + 2, H - 2], fill=STONE[3])
        d.rectangle([x0 + 6, 1, x0 + 7, H - 2], fill=STONE[1])
        d.rectangle([x0 + 3, 1, x0 + 5, 2], fill=OUT)            # almena
        d.rectangle([x0 + 4, 10, x0 + 4, 15], fill=OUT)          # saetera
        for y in (20, 26, 32):
            d.line([(x0 + 1, y), (x0 + 7, y)], fill=STONE[1])


def _pawn(d, x, y, c):
    """El peón grabado en la casilla (`x`,`y` = esquina de la casilla)."""
    d.rectangle([x + 6, y + 3, x + 7, y + 5], fill=c)
    d.rectangle([x + 5, y + 4, x + 8, y + 5], fill=c)
    d.rectangle([x + 6, y + 6, x + 7, y + 8], fill=c)
    d.rectangle([x + 4, y + 9, x + 9, y + 10], fill=c)


def _squares(d):
    """Las ocho casillas, alternas como una fila del tablero, cada una con su peón."""
    for i in range(8):
        x, y = ROW_X + i * SQUARE, ROW_Y
        light = i % 2 == 0
        d.rectangle([x, y, x + SQUARE - 1, y + SQUARE - 1], fill=TILE_L if light else TILE_D)
        d.line([(x, y), (x + SQUARE - 1, y)], fill=TILE_L_HI if light else TILE_D_HI)
        d.line([(x, y + SQUARE - 1), (x + SQUARE - 1, y + SQUARE - 1)], fill=OUT)
        _pawn(d, x, y, GLYPH_ON_L if light else GLYPH_ON_D)


def _door_arch(d):
    """Hueco del portón con su arco de piedra: lo de dentro lo pone cada cuadro."""
    d.rectangle([DOOR_X0 - 2, DOOR_Y0 - 3, DOOR_X1 + 2, DOOR_Y1], fill=OUT)
    d.rectangle([DOOR_X0 - 1, DOOR_Y0 - 2, DOOR_X1 + 1, DOOR_Y1], fill=STONE[3])
    d.rectangle([DOOR_X0, DOOR_Y0, DOOR_X1, DOOR_Y1], fill=C('#120e1a'))


def _light(d, gap):
    """La luz cálida que sale por el hueco de `gap` px a cada lado del centro: el juego vuelve a tener color detrás de la puerta."""
    cx = (DOOR_X0 + DOOR_X1) // 2
    d.rectangle([cx - gap, DOOR_Y0, cx + gap + 1, DOOR_Y1], fill=GLOW[0])
    if gap >= 2:
        d.rectangle([cx - gap + 1, DOOR_Y0, cx + gap, DOOR_Y1], fill=GLOW[1])
    if gap >= 4:
        d.rectangle([cx - gap + 3, DOOR_Y0, cx + gap - 2, DOOR_Y1], fill=GLOW[2])
    if gap >= 6:                                                 # el suelo asoma en cuanto hay hueco
        for y, half in ((DOOR_Y1 - 1, 2), (DOOR_Y1, 4)):
            d.rectangle([cx - half, y, cx + 1 + half, y], fill=GLOW[0])
    if gap >= 9:                                                 # ya se ve dentro: el arco en sombra y el suelo que sigue
        d.rectangle([cx - gap, DOOR_Y0, cx + gap + 1, DOOR_Y0 + 1], fill=C('#120e1a'))
        d.point([(cx - gap, DOOR_Y0 + 2), (cx + gap + 1, DOOR_Y0 + 2)], fill=C('#120e1a'))
        for y, half in ((DOOR_Y1 - 4, 2), (DOOR_Y1 - 3, 4), (DOOR_Y1 - 2, 6), (DOOR_Y1 - 1, 8), (DOOR_Y1, 10)):
            d.rectangle([cx - half, y, cx + 1 + half, y], fill=GLOW[0])


def _leaves(d, gap):
    """Las dos hojas de madera, abiertas `gap` px; se pliegan hacia los lados. Con 0 llevan su cerradura de peón en el centro."""
    cx = (DOOR_X0 + DOOR_X1) // 2
    for x0, x1, planks in ((DOOR_X0, cx - gap, lambda a, b: range(a + 3, b, 4)), (cx + gap + 1, DOOR_X1, lambda a, b: range(b - 3, a, -4))):
        if x1 < x0:
            continue
        d.rectangle([x0, DOOR_Y0, x1, DOOR_Y1], fill=WOOD[1])
        for x in planks(x0, x1):
            d.line([(x, DOOR_Y0), (x, DOOR_Y1)], fill=WOOD[0])
        d.line([(x0, DOOR_Y0), (x1, DOOR_Y0)], fill=WOOD[2])
        for y in (DOOR_Y0 + 4, DOOR_Y1 - 4):                     # herrajes
            d.line([(x0, y), (x1, y)], fill=IRON)
            d.line([(x0, y - 1), (x1, y - 1)], fill=IRON_HI)
    if gap == 0:
        d.line([(cx, DOOR_Y0), (cx, DOOR_Y1)], fill=OUT)
        d.line([(cx + 1, DOOR_Y0), (cx + 1, DOOR_Y1)], fill=OUT)
        d.rectangle([cx - 3, DOOR_Y0 + 5, cx + 4, DOOR_Y0 + 13], fill=GOLD)
        d.rectangle([cx - 2, DOOR_Y0 + 6, cx + 3, DOOR_Y0 + 6], fill=GOLD_HI)
        for dy, half in ((7, 1), (8, 1), (9, 0), (10, 0), (11, 2)):   # el peón de la cerradura
            d.rectangle([cx - half, DOOR_Y0 + dy, cx + 1 + half, DOOR_Y0 + dy], fill=OUT)


def gate(gap):
    """Un cuadro de la puerta con las hojas abiertas `gap` px (0 = cerrada)."""
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    _wall(d)
    _door_arch(d)
    if gap:
        _light(d, gap)
    _leaves(d, gap)
    _squares(d)
    return im


def lit(strong):
    """La casilla ocupada: solo el filo dorado y una punta de luz en las esquinas (encima de `map-gate`, debajo de la carita)."""
    im = layer(SQUARE, SQUARE)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, SQUARE - 1, SQUARE - 1], outline=GOLD_HI if strong else GOLD)
    if strong:
        d.point([(1, 1), (SQUARE - 2, 1), (1, SQUARE - 2), (SQUARE - 2, SQUARE - 2)], fill=GOLD)
    return im


def ASSETS():
    return {'map-gate': [gate(0), gate(3), gate(6), gate(9), gate(12)], 'map-gate-lit': [lit(False), lit(True)]}


META = {'zones': {'7': {'gate': {
    'sprite': 'map-gate', 'x': GATE_X, 'y': GATE_Y, 'frames': {'closed': 0, 'opening': [1, 2, 3], 'open': 4}, 'lit': 'map-gate-lit',
    'squares': [{'x': GATE_X + ROW_X + i * SQUARE, 'y': GATE_Y + ROW_Y} for i in range(8)],
}}}}


def write_extra(assets, meta_zones=None, nodes=None):
    """Escribe unos sprites y su entrada en `map.json`, sin rehacer lo demás (las mismas tiras y claves que `export_map.build`)."""
    out = APP_IMAGES / 'map'
    path = out / 'map.json'
    manifest = json.loads(path.read_text())
    for name, frames in assets.items():
        frames = list(frames) if isinstance(frames, (list, tuple)) else [frames]
        fw, fh = frames[0].size
        tira = Image.new('RGBA', (fw * len(frames), fh), (0, 0, 0, 0))
        for i, f in enumerate(frames):
            tira.paste(f, (i * fw, 0))
        tira.save(out / f'{name}.png')
        manifest['sprites'][name] = {'file': f'{name}.png', 'frameW': fw, 'frameH': fh, 'frames': len(frames)}
    manifest['sprites'] = dict(sorted(manifest['sprites'].items()))
    for zid, extra in (meta_zones or {}).items():
        manifest['zones'][zid].update(extra)
    manifest['nodes'].update(nodes or {})
    write_json(path, manifest)


def preview():
    """Los 5 cuadros ×4 y, sobre la escena real, cerrada con 3 caritas, y abierta con las 8 que llegan (a ×2)."""
    frames = ASSETS()['map-gate']
    scene = Image.open(APP_IMAGES / 'map' / 'map-zone-7.png').convert('RGBA')
    king = Image.open(APP_IMAGES / 'map' / 'map-node-king-open.png').convert('RGBA').crop((0, 0, 20, 20))
    door = Image.open(APP_IMAGES / 'map' / 'map-node-door-open.png').convert('RGBA').crop((0, 0, 20, 20))
    arrive = [c for c in FACES if c not in ('luna', 'gatita')]
    panels = []
    for frame, count in ((frames[0], 3), (frames[2], 8), (frames[4], 8)):
        s = scene.crop((0, 0, 220, 130))
        s.paste(frame, (GATE_X, GATE_Y), frame)
        s.paste(king, (100, 43), king)
        s.paste(door, (60, 96), door)
        glow = lit(True)
        for i, cid in enumerate(arrive[:count]):
            x, y = GATE_X + ROW_X + i * SQUARE, GATE_Y + ROW_Y
            s.paste(glow, (x, y), glow)
            m = marker(cid)
            s.paste(m, (x + 1, y + 1), m)
        panels.append(s.resize((440, 260), Image.NEAREST))
    sheet = Image.new('RGBA', (W * 3 * 3 + 16, 168 + 266 * 2), (40, 40, 44, 255))
    for i, f in enumerate(frames):
        sheet.paste(f.resize((W * 2, H * 2), Image.NEAREST), (4 + i * (W * 2 + 8) if i < 3 else 4 + (i - 3) * (W * 2 + 8), 4 if i < 3 else 88), f.resize((W * 2, H * 2), Image.NEAREST))
    for i, p in enumerate(panels):
        sheet.paste(p, (4 + (i % 2) * 448, 172 + (i // 2) * 266))
    out = PREVIEW_DIR / 'noche3-gate.png'
    sheet.save(out)
    print(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--preview', action='store_true')
    args = parser.parse_args()
    if args.preview:
        preview()
        return
    write_extra(ASSETS(), META['zones'])
    print('puerta del castillo escrita')


if __name__ == '__main__':
    main()
