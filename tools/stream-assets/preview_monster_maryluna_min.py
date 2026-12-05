#!/usr/bin/env python3
"""
Vista previa de Maryluna minimalista (×5): todas sus poses, y una comparación con la versión anterior, en silueta y a 1× y 2× reales.

    ./.venv/bin/python preview_monster_maryluna_min.py [carpeta]      # por defecto docs/local/

Escribe `maryluna-min-poses.png` y `maryluna-min-vs-anterior.png`.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

import monster_maryluna
import monster_maryluna_min

SCALE = 5
BG = (88, 126, 92)
LINE = (60, 40, 40)
CELL_W, CELL_H = 41, 34


def poses_sheet():
    anims = monster_maryluna_min.animations()
    cw, ch = CELL_W * SCALE + 12, CELL_H * SCALE + 12
    cols = max(len(fs) for fs, _fps in anims.values())
    label_w = 90
    sheet = Image.new('RGB', (label_w + cols * cw + 12, len(anims) * ch + 12), BG)
    d = ImageDraw.Draw(sheet)
    for row, (name, (frames, fps)) in enumerate(anims.items()):
        d.text((8, 12 + row * ch + 8), f'{name}\n{len(frames)} cuadros\n{fps} fps', fill=(255, 255, 255))
        for i, f in enumerate(frames):
            big = f.resize((f.size[0] * SCALE, f.size[1] * SCALE), Image.NEAREST)
            x, y = label_w + 12 + i * cw, 12 + row * ch + (ch - 12 - big.size[1])
            sheet.paste(big, (x, y), big)
            sheet.paste(Image.new('RGB', (cw - 12, 2), LINE), (x, 12 + row * ch + ch - 12))
    portrait = monster_maryluna_min.portrait().resize((32 * SCALE, 32 * SCALE), Image.NEAREST)
    sheet = sheet.crop((0, 0, sheet.size[0], sheet.size[1] + portrait.size[1] + 24))
    ImageDraw.Draw(sheet).text((8, len(anims) * ch + 24), 'portrait\n32×32', fill=(255, 255, 255))
    sheet.paste(portrait, (label_w + 12, len(anims) * ch + 12), portrait)
    return sheet


def _black(f):
    alpha = f.split()[3].point(lambda a: 255 if a else 0)
    out = Image.new('RGBA', f.size, (0, 0, 0, 255))
    out.putalpha(alpha)
    return out


def versus_sheet():
    """Anterior (izquierda) y minimalista (derecha): color a ×5, silueta a ×3 y tamaño real 1× y 2×."""
    old = monster_maryluna.animations()['run'][0][0]
    new = monster_maryluna_min.animations()['run'][0][0]
    gap = 16
    width = 2 * (CELL_W * 5) + 5 * gap + 2 * (CELL_W * 3)
    sheet = Image.new('RGB', (width + 190, CELL_H * 5 + CELL_H * 3 + 3 * gap), (235, 235, 235))
    x = gap
    for f in (old, new):
        bg = Image.new('RGB', (CELL_W * 5, CELL_H * 5), BG)
        big = f.resize((f.size[0] * 5, f.size[1] * 5), Image.NEAREST)
        bg.paste(big, (0, 0), big)
        sheet.paste(bg, (x, gap))
        sil = _black(f).resize((f.size[0] * 3, f.size[1] * 3), Image.NEAREST)
        sheet.paste(sil, (x, CELL_H * 5 + 2 * gap), sil)
        for z, off in ((1, CELL_W * 3 + gap), (2, CELL_W * 3 + gap + CELL_W + gap)):
            small = f.resize((f.size[0] * z, f.size[1] * z), Image.NEAREST)
            tile = Image.new('RGB', small.size, BG)
            tile.paste(small, (0, 0), small)
            sheet.paste(tile, (x + off, CELL_H * 5 + 2 * gap))
        x += CELL_W * 5 + 3 * gap
    return sheet


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'docs' / 'local'
    out.mkdir(parents=True, exist_ok=True)
    poses_sheet().save(out / 'maryluna-min-poses.png')
    versus_sheet().save(out / 'maryluna-min-vs-anterior.png')
    print(f'escrito en {out}')


if __name__ == '__main__':
    main()
