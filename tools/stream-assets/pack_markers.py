#!/usr/bin/env python3
"""
Caritas de la manada para el mapa: `pack-<id>-marker.png`, 12×12, una por personaje (los 10; Luna y NG también).

Son el mismo camino que `monster_nannukk_min.py`: pocos colores y lo que distingue a cada monstruo y nada más (su forma de cabeza,
sus ojos y el color de su collar). Tienen que leerse a 1× encima de un nodo de 20×20, sobre el bosque y sobre el papel oscurecido.
Se dibujan fila a fila (como `dog.py`), con su contorno ya incluido; el collar sale del `META` de cada monstruo, salvo las excepciones
de `MARKER_COLLAR`. `export_pack.py` las escribe y las registra en `pack.json` (`marker`).

    ./.venv/bin/python pack_markers.py            # escribe solo las caritas y su clave en pack.json
    ./.venv/bin/python pack_markers.py --preview  # hoja en docs/local/preview/noche3-markers.png (1×, 2× y ×8, sobre bosque, guarida y papel)
"""
import argparse
import importlib
import json

from PIL import Image, ImageDraw

from pack_common import APP_IMAGES, PREVIEW_DIR, write_json
from pixel import C

SIZE = 12
OUTLINE = '#1f191c'
EYE_WHITE = '#fffaf0'
PUPIL = '#2a1a14'

# Solo en la carita: a 12×12 el negro de Tormenta se funde con el contorno y el rosa de Kiana se confunde con el de Luna.
MARKER_COLLAR = {'tormenta': '#5b6478', 'kiana': '#a85f78'}

# id -> (paleta propia, 12 filas). `.` transparente · `O` contorno · `W` blanco del ojo · `P` pupila · `C` collar;
# las demás letras son de cada personaje. `C` sale del collar del monstruo: no se escribe aquí.
FACES = {
    'choco': ({'B': '#6b4029', 'S': '#4a2b1c', 'H': '#e8dcc0', 'F': '#f0903c'}, [
        '.OO......OO.',
        'OHHO.OO.OHHO',
        '.OBBOBBOBBO.',
        'OBWWWBBWWWBO',
        'OBWPWBBWPWBO',
        'OBWWWBBWWWBO',
        'OBBBBBBBBBBO',
        'OSBBBOOBBBSO',
        '.OSBBBBBBSO.',
        '.OCCFCCFCCO.',
        '..OOOOOOOO..',
        '............',
    ]),
    'tormenta': ({'B': '#d9a869', 'S': '#b08148', 'M': '#7c4a30', 'T': '#ff8a9b', 'G': '#ffd24a'}, [
        '...O.OO.O...',
        '..OBOBBOBO..',
        '.OBBBBBBBBO.',
        '.OBBBBBBBBO.',
        'OBWWBBBWWWBO',
        'OBWPBBBWWPBO',
        'OBBBBBBWWPBO',
        'OSBMMMMMMBSO',
        '.OSBMTTMBSO.',
        '.OCCCGGCCCO.',
        '..OOOOOOOO..',
        '............',
    ]),
    'tony': ({'B': '#4f4a64', 'S': '#37344a', 'A': '#8b86a3', 'Y': '#e0a040', 'T': '#f7f8fb'}, [
        '.OO......OO.',
        '.OAO....OAO.',
        '..OAO..OAO..',
        '..OOBBBBOO..',
        '.OBBBBBBBBO.',
        'OBYYBBBBYYBO',
        'OBYPBBBBYPBO',
        'OSBBBAABBBSO',
        '.OSBBBBBBSO.',
        '.OCCCTTCCCO.',
        '..OOOOOOOO..',
        '............',
    ]),
    'kiana': ({'B': '#b5623a', 'S': '#8a4628', 'L': '#fbf3e6', 'Y': '#c98a2e', 'H': '#e8d8b8'}, [
        '............',
        '...OO..OO...',
        '..OHHOOHHO..',
        '.OBBBLLBBBO.',
        'OBBLLLLLLBBO',
        'OBLYYLLYYLBO',
        'OBLYPLLYPLBO',
        'OBLLLOOLLLBO',
        '.OSLLLLLLSO.',
        '.OCCCCCCCCO.',
        '..OOOOOOOO..',
        '............',
    ]),
    'zack': ({'B': '#3c3f4c', 'L': '#f4f1ec', 'U': '#3f9cf0', 'N': '#7a5230', 'H': '#d6d0c4'}, [
        '.OOO....OOO.',
        'OHHHOOOOHHHO',
        'OHOBBBBBBOHO',
        '.OBBBBBBBBO.',
        'OBBBBBBBBBBO',
        'OBLLLBBWWWLO',
        'OLNPLLWUPWLO',
        'OLLLLLLWWLLO',
        '.OLLLOOLLLO.',
        '.OCCCCCCCCO.',
        '..OOOOOOOO..',
        '............',
    ]),
    'nannukk': ({'B': '#6a6e78', 'S': '#4b4e57', 'H': '#d6bf9c', 'M': '#5a1f2b', 'T': '#ff8a9b', 'L': '#f1e9da'}, [
        '..OO....OO..',
        '..OHO..OHO..',
        '.OBBOOOOBBO.',
        'OBBWWBBWWBBO',
        'OBBWPBBWPBBO',
        'OBBBBBBBBBBO',
        'OBLMMMMMMLBO',
        'OSLMMTTMMLSO',
        '.OSLLTTLLSO.',
        '.OCCCCCCCCO.',
        '..OOOOOOOO..',
        '............',
    ]),
    'romeo': ({'B': '#b5602f', 'S': '#8c4522', 'L': '#efd9b4', 'E': '#7a3a1c', 'G': '#ffd24a', 'H': '#efe5cf'}, [
        '...O........',
        '..OHO.......',
        '.OHHO.OOOOO.',
        '.OEBBBBBBEEO',
        '.OBBBBBBBEEO',
        'OBWWBBBWWBEO',
        'OBWPBBBWPBOO',
        'OBBLLLLLLBO.',
        'OSLLOOLLLSO.',
        '.OCCCGCCCO..',
        '..OOOOOOO...',
        '............',
    ]),
    'maryluna': ({'B': '#c98a4e', 'S': '#a26a35', 'I': '#f2b6c0', 'L': '#efe0c2'}, [
        'O..........O',
        'OO........OO',
        'OBOO....OOBO',
        'OIBBO..OBBIO',
        'OIIBBOOBBIIO',
        '.OBBBBBBBBO.',
        '..OWPBBWPO..',
        '..OWPBBWPO..',
        '..OBLOOLBO..',
        '..OCCCCCCO..',
        '...OOOOOO...',
        '............',
    ]),
    'luna': ({'B': '#d9b27c', 'S': '#b08a58', 'I': '#d98f7a', 'L': '#f4e6cc', 'M': '#7c4a30'}, [
        '............',
        '.OO......OO.',
        'OBIO....OIBO',
        'OBIBOOOOBIBO',
        '.OBBBLLBBBO.',
        'OBWWBLLBWWBO',
        'OBWPBLLBWPBO',
        'OBBLMMMMLBBO',
        '.OSLLLLLLSO.',
        '.OCCCCCCCCO.',
        '..OOOOOOOO..',
        '............',
    ]),
    'gatita': ({'B': '#f7f3ea', 'S': '#d7cfc0', 'N': '#e8a06a', 'G': '#7d7a80', 'Y': '#d99a2b', 'R': '#f2a5a0'}, [
        '..OO....OO..',
        '..OGOOOONO..',
        '..OGGBBNNO..',
        '.OGGBBBBNNO.',
        '.OGBBBBBBNO.',
        'OBYYBBBBYYBO',
        'OBYPBBBBYPBO',
        'OBRBBOOBBRBO',
        '.OSBBBBBBSO.',
        '.OCCCCCCCCO.',
        '..OOOOOOOO..',
        '............',
    ]),
}


def collar_of(cid):
    """El collar del monstruo (un solo sitio por personaje: su `META`), salvo donde a 12×12 no se distingue (`MARKER_COLLAR`)."""
    return MARKER_COLLAR.get(cid) or importlib.import_module(f'pack_char_{cid}_monstruo').META['collar']


def marker(cid):
    """La carita de 12×12 de un personaje."""
    own, rows = FACES[cid]
    palette = {'O': OUTLINE, 'W': EYE_WHITE, 'P': PUPIL, 'C': collar_of(cid), **own}
    im = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    px = im.load()
    for y, row in enumerate(rows):
        if len(row) != SIZE:
            raise ValueError(f'{cid}: la fila {y} mide {len(row)}')
        for x, ch in enumerate(row):
            if ch != '.':
                px[x, y] = C(palette[ch])
    return im


def add_markers(manifest, out):
    """Escribe las caritas en `out` y añade `marker` a los personajes del manifiesto que tienen una."""
    for cid in FACES:
        file = f'pack-{cid}-marker.png'
        marker(cid).save(out / file)
        manifest['characters'][cid]['marker'] = file


def preview():
    """Fila ×8 y, sobre recortes reales del mapa (bosque, guarida y papel limpio y chamuscado), a 1× y 2× y encima de un nodo."""
    maps = APP_IMAGES / 'map'
    backs = [('map-zone-1.png', (20, 200)), ('map-zone-7.png', (20, 200)), ('paper-map-d0.png', (20, 120)), ('paper-map-d2.png', (20, 120))]
    ids = list(FACES)
    node = Image.open(maps / 'map-node-pattern-done3.png').convert('RGBA')
    S = 2
    strip_w = 18 * len(ids) + 8
    sheet = Image.new('RGBA', (len(ids) * 100 + 8, 104 + len(backs) * 130), (40, 40, 44, 255))
    for i, cid in enumerate(ids):
        big = marker(cid).resize((96, 96), Image.NEAREST)
        sheet.paste(big, (4 + i * 100, 4), big)
    y = 104
    for name, (bx, by) in backs:
        back = Image.open(maps / name).convert('RGBA')
        tile = Image.new('RGBA', (strip_w, 40), (0, 0, 0, 255))
        for tx in range(0, strip_w, back.size[0] - 40):
            tile.paste(back.crop((bx, by, bx + back.size[0] - 40, by + 40)), (tx, 0))
        for i, cid in enumerate(ids):
            m = marker(cid)
            tile.paste(m, (4 + i * 18, 2), m)
            tile.paste(node.crop((0, 0, 20, 20)), (i * 18 + 2, 18), node.crop((0, 0, 20, 20)))
            tile.paste(m, (4 + i * 18, 14), m)
        sheet.paste(tile.resize((strip_w * S, 80), Image.NEAREST), (4, y))
        sheet.paste(tile, (strip_w * S + 12, y))
        y += 126 // 1
    out = PREVIEW_DIR / 'noche3-markers.png'
    sheet.save(out)
    print(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--preview', action='store_true')
    args = parser.parse_args()
    if args.preview:
        preview()
        return
    out = APP_IMAGES / 'pack'
    path = out / 'pack.json'
    manifest = json.loads(path.read_text())
    add_markers(manifest, out)
    write_json(path, manifest)
    print(f'{len(FACES)} caritas escritas en {out}')


if __name__ == '__main__':
    main()
