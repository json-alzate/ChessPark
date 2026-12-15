#!/usr/bin/env python3
"""
Vista previa de Nannukk-monstruo, para revisarla a ojo:

- `nannukk-monstruo-poses.png`: todas las poses ×6, etiquetadas por animación.
- `nannukk-monstruo-tallas.png`: Chocolate, el Nannukk perro y el monstruo a la misma escala.
- `nannukk-monstruo-silueta.png`: la silueta en negro (¿se lee sin color?) y a tamaño real 1× y 2× (como se ve en el móvil).

    ./.venv/bin/python preview_monster_nannukk.py [carpeta_de_salida]

Por defecto escribe en `docs/local/` (ignorado por git).
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

import monster_nannukk
import pack_char_choco
import pack_char_nannukk

SCALE = 6
BG = (88, 126, 92)
LINE = (60, 40, 40)
CELL_W, CELL_H = monster_nannukk.META['cell']


def poses_sheet():
    anims = monster_nannukk.animations()
    cw, ch = CELL_W * SCALE + 12, CELL_H * SCALE + 12
    cols = max(len(fs) for fs, _fps in anims.values())
    label_w = 110
    sheet = Image.new('RGB', (label_w + cols * cw + 12, len(anims) * ch + 12), BG)
    d = ImageDraw.Draw(sheet)
    for row, (name, (frames, fps)) in enumerate(anims.items()):
        d.text((8, 12 + row * ch + 8), f'{name}\n{len(frames)} cuadros\n{fps} fps', fill=(255, 255, 255))
        for i, f in enumerate(frames):
            big = f.resize((f.size[0] * SCALE, f.size[1] * SCALE), Image.NEAREST)
            x, y = label_w + 12 + i * cw, 12 + row * ch + (ch - 12 - big.size[1])
            sheet.paste(big, (x, y), big)
            sheet.paste(Image.new('RGB', (cw - 12, 2), LINE), (x, 12 + row * ch + ch - 12))
    portrait = monster_nannukk.portrait().resize((32 * SCALE, 32 * SCALE), Image.NEAREST)
    sheet = sheet.crop((0, 0, sheet.size[0], sheet.size[1] + portrait.size[1] + 24))
    ImageDraw.Draw(sheet).text((8, len(anims) * ch + 24), 'portrait\n32×32', fill=(255, 255, 255))
    sheet.paste(portrait, (label_w + 12, len(anims) * ch + 12), portrait)
    return sheet


def sizes_sheet():
    """Chocolate, Nannukk perro y Nannukk monstruo a la misma escala, con los pies en el mismo suelo."""
    items = [
        pack_char_choco.animations()['run'][0][0],
        pack_char_nannukk.animations()['run'][0][0],
        monster_nannukk.animations()['run'][0][0],
    ]
    scale = 5
    gap = 24
    width = sum(f.size[0] for f in items) * scale + gap * (len(items) + 1)
    height = max(f.size[1] for f in items) * scale + 40
    sheet = Image.new('RGB', (width, height), BG)
    x = gap
    for f in items:
        big = f.resize((f.size[0] * scale, f.size[1] * scale), Image.NEAREST)
        sheet.paste(big, (x, height - 20 - big.size[1]), big)
        x += big.size[0] + gap
    sheet.paste(Image.new('RGB', (width, 2), LINE), (0, height - 20))
    return sheet


def silhouette_sheet():
    """Silueta negra de 4 poses (se tiene que leer sin color) y la pose de carrera a 1× y 2× reales."""
    anims = monster_nannukk.animations()
    picks = [anims['run'][0][0], anims['jump'][0][1], anims['smash'][0][2], anims['howl'][0][1]]
    scale = 3
    gap = 16
    width = len(picks) * (CELL_W * scale + gap) + gap + 330
    sheet = Image.new('RGB', (width, CELL_H * scale + 2 * gap), (235, 235, 235))
    x = gap
    for f in picks:
        alpha = f.split()[3].point(lambda a: 255 if a else 0)
        black = Image.new('RGBA', f.size, (0, 0, 0, 255))
        black.putalpha(alpha)
        big = black.resize((f.size[0] * scale, f.size[1] * scale), Image.NEAREST)
        sheet.paste(big, (x, gap), big)
        x += CELL_W * scale + gap
    run = anims['run'][0][0]
    for z in (1, 2):
        small = run.resize((run.size[0] * z, run.size[1] * z), Image.NEAREST)
        bg = Image.new('RGB', small.size, BG)
        bg.paste(small, (0, 0), small)
        sheet.paste(bg, (x, gap))
        x += small.size[0] + gap
    return sheet


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'docs' / 'local'
    out.mkdir(parents=True, exist_ok=True)
    poses_sheet().save(out / 'nannukk-monstruo-poses.png')
    sizes_sheet().save(out / 'nannukk-monstruo-tallas.png')
    silhouette_sheet().save(out / 'nannukk-monstruo-silueta.png')
    print(f'escrito en {out}')


if __name__ == '__main__':
    main()
