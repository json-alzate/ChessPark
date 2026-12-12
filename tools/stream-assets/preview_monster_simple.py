"""
Vista previa de la manada simple (`monster_*_simple.py`), para revisarla a ojo:

    ./.venv/bin/python preview_monster_simple.py            # toda la manada
    ./.venv/bin/python preview_monster_simple.py luna zack  # solo esos

Escribe en `docs/local/`: `manada-simple-poses.png` (todas las animaciones ×4, una fila por monstruo, con el retrato al final),
`manada-simple-2x.png` (la carrera a 2×, como en el móvil) y `manada-simple-vs-min.png` (la versión anterior arriba, la simple abajo).
"""
import importlib
import sys

from PIL import Image

from pack_common import PREVIEW_DIR

NAMES = ['choco', 'nannukk', 'kiana', 'zack', 'romeo', 'luna', 'maryluna', 'tony', 'tormenta', 'gatita']
BG = (120, 170, 110, 255)


def sheet(rows, scale, gap=4):
    cw = max(f.width for r in rows for f in r) + gap
    ch = max(f.height for r in rows for f in r) + gap
    out = Image.new('RGBA', (max(len(r) for r in rows) * cw * scale, len(rows) * ch * scale), BG)
    for i, r in enumerate(rows):
        for j, f in enumerate(r):
            big = f.resize((f.width * scale, f.height * scale), Image.NEAREST)
            out.alpha_composite(big, (j * cw * scale, (i * ch + ch - gap - f.height) * scale))
    return out


def main():
    names = sys.argv[1:] or NAMES
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    poses, runs, old, new = [], [], [], []
    for n in names:
        m = importlib.import_module(f'monster_{n}_simple')
        anims = m.animations()
        poses.append([f for frames, _fps in anims.values() for f in frames] + [m.portrait()])
        runs.append(anims['run'][0][0])
        prev = importlib.import_module(f'monster_{n}_min')
        pa = prev.animations()
        old.append(pa['run'][0][0])
        new.append(anims['run'][0][0])
    sheet(poses, 4).save(PREVIEW_DIR / 'manada-simple-poses.png')
    sheet([runs], 2).save(PREVIEW_DIR / 'manada-simple-2x.png')
    sheet([old, new], 3).save(PREVIEW_DIR / 'manada-simple-vs-min.png')
    print(f'escrito en {PREVIEW_DIR}')


if __name__ == '__main__':
    main()
