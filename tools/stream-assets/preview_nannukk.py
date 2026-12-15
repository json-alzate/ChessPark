#!/usr/bin/env python3
"""
Hoja de contacto de Nannukk (todas sus poses ×8) y comparación de tamaño con Chocolate, para revisarla a ojo.

    ./.venv/bin/python preview_nannukk.py [carpeta_de_salida]

Por defecto escribe en `docs/local/` (ignorado por git): `nannukk-poses.png` y `nannukk-vs-chocolate.png`.
"""
import sys
from pathlib import Path

from PIL import Image

import dog_nannukk
import runner

SCALE = 8
BG = (88, 126, 92)


def poses_sheet():
    frames = [f for _, (fs, _fps) in dog_nannukk.animations().items() for f in fs]
    cols = 3
    cw, ch = max(f.size[0] for f in frames) * SCALE + 12, max(f.size[1] for f in frames) * SCALE + 12
    rows = -(-len(frames) // cols)
    sheet = Image.new('RGB', (cols * cw + 12, rows * ch + 12), BG)
    for i, f in enumerate(frames):
        big = f.resize((f.size[0] * SCALE, f.size[1] * SCALE), Image.NEAREST)
        x, y = 12 + (i % cols) * cw, 12 + (i // cols) * ch + (ch - 12 - big.size[1])
        sheet.paste(big, (x, y), big)
    return sheet


def size_comparison():
    scale = 6
    pair = [runner.dog_animations()['run'][0][0], dog_nannukk.animations()['run'][0][0]]
    width = sum(f.size[0] * scale + 30 for f in pair) + 30
    height = max(f.size[1] for f in pair) * scale + 30
    out = Image.new('RGB', (width, height), BG)
    x = 30
    for f in pair:
        big = f.resize((f.size[0] * scale, f.size[1] * scale), Image.NEAREST)
        out.paste(big, (x, height - 15 - big.size[1]), big)
        x += big.size[0] + 30
    return out


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'docs' / 'local'
    out.mkdir(parents=True, exist_ok=True)
    poses_sheet().save(out / 'nannukk-poses.png')
    size_comparison().save(out / 'nannukk-vs-chocolate.png')
    print(f'hojas -> {out}')


if __name__ == '__main__':
    main()
