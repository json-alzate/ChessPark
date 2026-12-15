#!/usr/bin/env python3
"""
Vista previa de los fondos por zona del Chess Runner (`runner_zones.py`), para revisarlos a ojo.

    ./.venv/bin/python preview_runner_zones.py           # escribe en docs/local/preview/

- `runner-zones.png`: las siete zonas lado a lado como en un móvil (240 px lógicos), con el tablero, Chocolate, una torre
  negra y un peón blanco para la escala; arriba sin tono y debajo una fila por cada mundo (tono) que la app le pone encima
  en alguno de sus capítulos, con el mismo reparto que la app (`zone_worlds`).
- `runner-zone-<n>.png`: cada zona ampliada ×3.
"""
import sys
import unicodedata
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

import runner
import runner_zones as rz
from pack_common import PREVIEW_DIR

W, H = 240, 176
GROUND_Y = 142
# El mundo de cada capítulo de la campaña, en orden (`CHAPTERS` de `campaign/runner-curriculum.ts`: mantener a la par)
CHAPTER_WORLDS = ('day',) * 4 + ('sunset',) * 4 + ('night',) * 4 + ('mist',) * 3 + ('dawn',) * 3 + ('storm',) * 2
# `WORLD_TINT` de `rendering/scenery.ts`
TINT = {'day': None, 'sunset': (255, 130, 50, 0.26), 'night': (12, 20, 70, 0.58), 'mist': (150, 170, 190, 0.42),
        'dawn': (255, 120, 175, 0.22), 'storm': (70, 20, 40, 0.55)}
# Con fondo de zona la app pone el tono más suave (la zona ya trae su oscuridad): `ZONE_TINT_ALPHA` de `scenery.ts`
ZONE_TINT_ALPHA = {'mist': 0.15}
ZONE_TINT_DEFAULT = 0.6
# Desde esta oscuridad la app rodea al perrito y a las piezas negras de un filo claro (`RIM_DARKNESS` de `runner-renderer.ts`)
RIM_DARKNESS = 5
RIM = (255, 240, 220, int(0.45 * 255))


def zone_of_chapter(points, chapter, count=len(CHAPTER_WORLDS)):
    """La zona (1…7) del capítulo: el reparto proporcional de `zoneIndexForChapter` (`utils/runner-world.util.ts`)."""
    total = sum(points)
    here = min(total - 1, chapter * total // count)
    start = 0
    for i, n in enumerate(points):
        start += n
        if here < start:
            return i + 1
    return len(points)


def zone_worlds():
    """{zona: [mundos de sus capítulos, en orden]}."""
    info = rz.zone_info()
    points = [info[n]['points'] for n in sorted(info)]
    out = {n: [] for n in sorted(info)}
    for chapter, world in enumerate(CHAPTER_WORLDS):
        worlds = out[zone_of_chapter(points, chapter)]
        if world not in worlds:
            worlds.append(world)
    return out


def tinted(layers, world=None, width=W):
    """El fondo de la zona con el tono del mundo encima, como lo pinta la app (sin astro, nubes ni clima)."""
    img = Image.new('RGBA', (width, rz.BASE_Y), (58, 36, 24, 255))
    img.alpha_composite(rz.compose(layers, width))
    if world and TINT[world]:
        r, g, b, a = TINT[world]
        alpha = a * ZONE_TINT_ALPHA.get(world, ZONE_TINT_DEFAULT)
        img.alpha_composite(Image.new('RGBA', img.size, (r, g, b, int(alpha * 255))))
    return img


def _rimmed(sprite):
    """El filo claro de 1 px que la app pone al perrito y a las piezas negras en las zonas oscuras."""
    sil = Image.new('RGBA', sprite.size, RIM)
    sil.putalpha(sprite.getchannel('A').point(lambda a: RIM[3] if a else 0))
    out = Image.new('RGBA', (sprite.size[0] + 2, sprite.size[1] + 2), (0, 0, 0, 0))
    for dx, dy in ((0, 1), (2, 1), (1, 0), (1, 2)):
        out.alpha_composite(sil, (dx, dy))
    out.alpha_composite(sprite, (1, 1))
    return out


def frame(layers, world=None, distance=0, darkness=0):
    img = Image.new('RGBA', (W, H), (58, 36, 24, 255))
    img.alpha_composite(tinted(layers, world))
    floor = runner.floor_tile()
    for x in range(-(distance % 32), W, 32):
        img.alpha_composite(floor, (max(0, x), GROUND_Y), (max(0, -x), 0))
    pieces = runner.piece_sprites()
    sprites = ((runner.dog_animations()['run'][0][0], 40, True), (pieces['piece-rook-b'], 150, True),
               (pieces['piece-pawn-w'], 196, False))
    for sp, x, dark_one in sprites:
        y = GROUND_Y + 8 - sp.size[1]
        if dark_one and darkness >= RIM_DARKNESS:
            sp, x, y = _rimmed(sp), x - 1, y - 1
        img.alpha_composite(sp, (x, y))
    return img


def _ascii(text):
    return unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode()


def main():
    out_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else PREVIEW_DIR
    out_dir.mkdir(parents=True, exist_ok=True)
    font = ImageFont.load_default(size=12)
    zones, info, worlds = rz.zones(), rz.zone_info(), zone_worlds()
    rows = 1 + max(len(w) for w in worlds.values())
    pad, label = 6, 16
    sheet = Image.new('RGB', (7 * (W + pad) + pad, rows * (H + label + pad) + pad), (28, 28, 34))
    d = ImageDraw.Draw(sheet)
    for i, (n, layers) in enumerate(zones.items()):
        x = pad + i * (W + pad)
        dark = info[n]['darkness']
        for row, world in enumerate([None] + worlds[n]):
            y = pad + row * (H + label + pad)
            d.text((x, y), _ascii(f'{n} {info[n]["name"]} - {world or "sin tono"}'), font=font, fill=(235, 225, 200))
            sheet.paste(frame(layers, world, distance=0, darkness=dark).convert('RGB'), (x, y + label))
        big = frame(layers, darkness=dark).resize((W * 3, H * 3), Image.NEAREST)
        big.convert('RGB').save(out_dir / f'runner-zone-{n}.png')
    sheet.save(out_dir / 'runner-zones.png')
    print(f'vista previa -> {out_dir / "runner-zones.png"} y runner-zone-<n>.png')


if __name__ == '__main__':
    main()
