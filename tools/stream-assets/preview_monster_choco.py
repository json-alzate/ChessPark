#!/usr/bin/env python3
"""
Vista previa de Chocolate-monstruo, para revisarlo a ojo:

- `choco-monstruo-poses.png`: todas las poses ×6, etiquetadas por animación, y el retrato.
- `choco-monstruo-tallas.png`: el Choco perro, Chocolate monstruo y los demás monstruos hechos, a la misma escala y en el mismo suelo.
- `choco-monstruo-silueta.png`: arriba, las siluetas en negro de Chocolate (5 poses) y la carrera a 1× y 2× reales (como en el
  móvil); abajo, la silueta de carrera de **todos los monstruos hechos** lado a lado (tienen que leerse distintos).
- `choco-monstruo-noche.png`: todas las poses a 1× y 2× sobre el azul noche del juego (`#1e2a44`): el chocolate tiene que leerse.

    ./.venv/bin/python preview_monster_choco.py [carpeta_de_salida]

Por defecto escribe en `docs/local/` (ignorado por git).
"""
import importlib
import sys
from pathlib import Path

from PIL import Image, ImageDraw

import monster_choco
import pack_char_choco

SCALE = 6
BG = (88, 126, 92)
NIGHT = (0x1e, 0x2a, 0x44)
LINE = (60, 40, 40)
HERE = Path(__file__).resolve().parent


def _monsters():
    """[(nombre, módulo)] de todos los `monster_*.py` hechos (menos el kit), Chocolate incluido."""
    mods = []
    for p in sorted(HERE.glob('monster_*.py')):
        if p.stem == 'monster_kit':
            continue
        mods.append((p.stem.replace('monster_', ''), importlib.import_module(p.stem)))
    return mods


def _black(f):
    alpha = f.split()[3].point(lambda a: 255 if a else 0)
    black = Image.new('RGBA', f.size, (0, 0, 0, 255))
    black.putalpha(alpha)
    return black


def poses_sheet():
    anims = monster_choco.animations()
    cw_, ch_ = monster_choco.META['cell']
    cw, ch = cw_ * SCALE + 12, ch_ * SCALE + 12
    cols = max(len(fs) for fs, _fps in anims.values())
    label_w = 110
    portrait = monster_choco.portrait().resize((32 * SCALE, 32 * SCALE), Image.NEAREST)
    sheet = Image.new('RGB', (label_w + cols * cw + 12, len(anims) * ch + portrait.size[1] + 36), BG)
    d = ImageDraw.Draw(sheet)
    for row, (name, (frames, fps)) in enumerate(anims.items()):
        d.text((8, 12 + row * ch + 8), f'{name}\n{len(frames)} cuadros\n{fps} fps', fill=(255, 255, 255))
        for i, f in enumerate(frames):
            big = f.resize((f.size[0] * SCALE, f.size[1] * SCALE), Image.NEAREST)
            x, y = label_w + 12 + i * cw, 12 + row * ch + (ch - 12 - big.size[1])
            sheet.paste(big, (x, y), big)
            sheet.paste(Image.new('RGB', (cw - 12, 2), LINE), (x, 12 + row * ch + ch - 12))
    d.text((8, len(anims) * ch + 24), 'portrait\n32×32', fill=(255, 255, 255))
    sheet.paste(portrait, (label_w + 12, len(anims) * ch + 24), portrait)
    return sheet


def sizes_sheet():
    """El Choco perro, y todos los monstruos hechos (Nannukk, Zack…), a la misma escala con los pies en el mismo suelo."""
    items = [pack_char_choco.animations()['run'][0][0]] + [m.animations()['run'][0][0] for _n, m in _monsters()]
    scale = 5
    gap = 24
    width = sum(f.size[0] for f in items) * scale + gap * (len(items) + 1)
    height = max(f.size[1] for f in items) * scale + 40
    sheet = Image.new('RGB', (width, height), BG)
    x = gap
    for f in items:
        big = f.resize((f.size[0] * scale, f.size[1] * scale), Image.NEAREST)
        bottom = f.getbbox()[3] * scale
        sheet.paste(big, (x, height - 20 - bottom), big)
        x += big.size[0] + gap
    sheet.paste(Image.new('RGB', (width, 2), LINE), (0, height - 20))
    return sheet


def silhouette_sheet():
    anims = monster_choco.animations()
    cw, ch = monster_choco.META['cell']
    picks = [anims['run'][0][0], anims['jump'][0][1], anims['howl'][0][2], anims['dash'][0][0], anims['stare'][0][1]]
    others = [m.animations()['run'][0][0] for _n, m in _monsters()]
    scale = 3
    gap = 16
    row1 = len(picks) * (cw * scale + gap) + gap + 3 * cw + 2 * gap
    row2 = sum(f.size[0] * scale + gap for f in others) + gap
    h2 = max(f.size[1] for f in others) * scale
    sheet = Image.new('RGB', (max(row1, row2), ch * scale + h2 + 3 * gap), (235, 235, 235))
    x = gap
    for f in picks:
        big = _black(f).resize((f.size[0] * scale, f.size[1] * scale), Image.NEAREST)
        sheet.paste(big, (x, gap), big)
        x += cw * scale + gap
    run = anims['run'][0][0]
    for z in (1, 2):
        small = run.resize((run.size[0] * z, run.size[1] * z), Image.NEAREST)
        bg = Image.new('RGB', small.size, BG)
        bg.paste(small, (0, 0), small)
        sheet.paste(bg, (x, gap))
        x += small.size[0] + gap
    x, base = gap, ch * scale + 2 * gap + h2
    for f in others:
        big = _black(f).resize((f.size[0] * scale, f.size[1] * scale), Image.NEAREST)
        sheet.paste(big, (x, base - f.getbbox()[3] * scale), big)
        x += big.size[0] + gap
    return sheet


def night_sheet():
    """Todas las poses a 1× (arriba) y 2× (abajo) sobre el azul noche, como se ven en el móvil de noche."""
    frames = [f for fs, _fps in monster_choco.animations().values() for f in fs] + [monster_choco.portrait()]
    cw, ch = monster_choco.META['cell']
    gap = 6
    sheet = Image.new('RGB', (len(frames) * (cw * 2 + gap) + gap, ch * 3 + 3 * gap), NIGHT)
    for i, f in enumerate(frames):
        sheet.paste(f, (gap + i * (cw + gap), gap), f)
        big = f.resize((f.size[0] * 2, f.size[1] * 2), Image.NEAREST)
        sheet.paste(big, (gap + i * (cw * 2 + gap), ch + 2 * gap), big)
    return sheet


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'docs' / 'local'
    out.mkdir(parents=True, exist_ok=True)
    poses_sheet().save(out / 'choco-monstruo-poses.png')
    sizes_sheet().save(out / 'choco-monstruo-tallas.png')
    silhouette_sheet().save(out / 'choco-monstruo-silueta.png')
    night_sheet().save(out / 'choco-monstruo-noche.png')
    print(f'escrito en {out}')


if __name__ == '__main__':
    main()
