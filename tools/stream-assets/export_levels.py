#!/usr/bin/env python3
"""
Genera las piezas de nivel por bioma (`level_kit.py`) y su `levels.json`.

    ./.venv/bin/python export_levels.py              # escribe en apps/chessColate/src/assets/images/runner-levels
    ./.venv/bin/python export_levels.py --out DIR    # escribe en otra carpeta
    ./.venv/bin/python export_levels.py --check      # no escribe: falla si lo versionado no coincide píxel a píxel
    ./.venv/bin/python export_levels.py --preview    # docs/local/preview/noche3-levels.png: cada zona con su fondo de carrera

`levels.json`: {"version": 1, "zones": {"1": {"name": "Bosque", "sprites": {"platform": {"file", "frameW", "frameH", "frames", "fps"}, ...}}}}.
"""
import argparse
import sys
from pathlib import Path

from PIL import Image

import level_kit as kit
from pack_common import APP_IMAGES, PREVIEW_DIR, check, write_json

DEFAULT_OUT = APP_IMAGES / 'runner-levels'


def build(out: Path):
    out.mkdir(parents=True, exist_ok=True)
    zones = {}
    for z in kit.ZONES:
        sprites = {}
        for name, (frames, fps) in kit.build_zone(z).items():
            fw, fh = frames[0].size
            tira = Image.new('RGBA', (fw * len(frames), fh), (0, 0, 0, 0))
            for i, f in enumerate(frames):
                tira.paste(f, (i * fw, 0), f)
            tira.save(out / f'{name}.png')
            sprites[name.split('-', 2)[2]] = {'file': f'{name}.png', 'frameW': fw, 'frameH': fh, 'frames': len(frames), 'fps': fps}
        zones[str(z)] = {'name': kit.ZONES[z]['name'], 'sprites': sprites}
    manifest = {'version': 1, 'zones': zones}
    write_json(out / 'levels.json', manifest)
    return manifest


def preview():
    """Cada zona, a ×2, sobre su fondo real y el tablero: plataformas, vacío, pieza que tira, proyectil, estrella y bandera."""
    W, H = 220, 170
    GROUND = 142
    floor = Image.open(APP_IMAGES / 'runner' / 'scene-floor.png').convert('RGBA')
    sheet = Image.new('RGBA', (1000, 4 * (H * 2 + 6) + 4), (40, 40, 44, 255))
    for z in kit.ZONES:
        s = Image.new('RGBA', (W, H), (0, 0, 0, 255))
        for name in ('sky', 'far', 'near', 'ground'):
            lay = Image.open(APP_IMAGES / 'runner-zones' / f'zone-{z}-{name}.png').convert('RGBA')
            y = 148 - lay.size[1]
            for x in range(0, W, lay.size[0]):
                s.paste(lay, (x, y), lay)
        for x in range(0, W, floor.size[0]):
            s.paste(floor, (x, GROUND), floor)
        vd, edge = kit.void(z)[0], kit.void_edge(z)
        for x in range(96, 128, 16):
            s.paste(vd, (x, GROUND), vd)
        s.paste(edge, (92, GROUND), edge)
        flip = edge.transpose(Image.FLIP_LEFT_RIGHT)
        s.paste(flip, (128, GROUND), flip)
        pl = kit.platform(z)
        for i, piece in enumerate((pl[0], pl[1], pl[1], pl[2])):
            s.paste(piece, (30 + i * 16, GROUND - 34), piece)
        for i, f in enumerate(kit.thrower(z)):
            s.paste(f, (6 + i * 22, GROUND - 28), f)
        for i, f in enumerate(kit.projectile(z)):
            s.paste(f, (86 + i * 12, GROUND - 22), f)
        for i, f in enumerate(kit.star(z)):
            s.paste(f, (110 + i * 16, GROUND - 46), f)
        fl = kit.flag(z)[0]
        s.paste(fl, (190, GROUND - 50), fl)
        i = z - 1
        x, y = 4 + (i % 2) * (W * 2 + 60), 4 + (i // 2) * (H * 2 + 6)
        sheet.paste(s.resize((W * 2, H * 2), Image.NEAREST), (x, y))
    out = PREVIEW_DIR / 'noche3-levels.png'
    sheet.save(out)
    print(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--out', type=Path, default=DEFAULT_OUT)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--preview', action='store_true')
    args = parser.parse_args()
    if args.preview:
        preview()
        return
    if args.check:
        sys.exit(check(build, args.out))
    manifest = build(args.out)
    print(f'{len(manifest["zones"])} zonas escritas en {args.out}')


if __name__ == '__main__':
    main()
