#!/usr/bin/env python3
"""
Los hallazgos del subsuelo del Chess Runner: lo que asoma, de vez en cuando, en la tierra que se ve debajo de la carrera
(`RunnerUndergroundComponent`). Cosas que se entierran y que se reconocen de un vistazo, con gracia y sin palabras: esqueletos enteros (un
T-rex, un dinosaurio de cuello largo y un esqueleto que descansa con las manos tras la cabeza), un hueso de perro, una calavera con un gusano
que entra y sale por los ojos, y tesoros y cosas raras (un cofre pirata, un ánfora, el yelmo y la espada de un caballero, una estatua de un rey
de ajedrez, una botella con un mensaje y un ancla).

    ./.venv/bin/python export_underground.py            # escribe en apps/chessColate/src/assets/images/underground
    ./.venv/bin/python export_underground.py --check    # no escribe: falla si lo versionado no coincide píxel a píxel

Cada hallazgo es una tira horizontal (`<nombre>.png`, 1 o más cuadros del mismo tamaño) con contorno de 1 px (`#1e140e`, el de la tierra
oscura) y `underground.json` dice su tamaño, cuadros y fps. Todo por código, determinista.
"""
import argparse
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw

from pack_common import APP_IMAGES, check, write_json
from pixel import C, layer, outlined

OUT = APP_IMAGES / 'underground'
LINE = C('#1e140e')
BONE, BONE_SH, BONE_HI = C('#eadfc4'), C('#c2b08c'), C('#fff8e6')


def ell(d, cx, cy, rx, ry, col):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=col)


def finish(im):
    return outlined(im, LINE)


# ---------------------------------------------------------------- el esqueleto de dinosaurio


def dino():
    """Un T-rex fósil tumbado (mira a la derecha): calavera grande con dientes y la cuenca del ojo, columna de vértebras, costillas,
    las patitas cortas de delante, las patas de atrás y la cola que se afina."""
    im = layer(76, 30)
    d = ImageDraw.Draw(im)
    # cola y columna: una cadena de vértebras que baja de tamaño hacia la cola
    spine = [(4 + i * 3.1, 15 - math.sin(i / 3.2) * 3 + i * 0.05) for i in range(18)]
    for i, (x, y) in enumerate(spine):
        r = 1.2 + i * 0.13
        ell(d, round(x), round(y), round(r), round(r), BONE)
        d.point([(round(x), round(y - r))], fill=BONE_HI)
    # costillas: arcos que cuelgan del lomo
    for i, x in enumerate(range(34, 54, 3)):
        h = 9 - abs(i - 3) * 1.2
        d.arc([x - 3, 10, x + 3, 10 + 2 * h], 0, 180, fill=BONE, width=2)
    # patas de atrás (fémur y pie) y bracitos
    d.line([(32, 17), (28, 24), (31, 28)], fill=BONE, width=3)
    d.line([(31, 28), (35, 28)], fill=BONE, width=2)
    d.line([(36, 17), (37, 24), (41, 28)], fill=BONE, width=3)
    d.line([(41, 28), (45, 28)], fill=BONE, width=2)
    d.line([(56, 19), (59, 23), (61, 22)], fill=BONE, width=2)
    # la calavera
    ell(d, 64, 11, 9, 7, BONE)
    d.rectangle([64, 8, 74, 16], fill=BONE)
    ell(d, 73, 12, 2, 4, BONE)
    d.rectangle([62, 17, 73, 19], fill=BONE_SH)                   # mandíbula
    for x in range(64, 74, 2):
        d.point([(x, 16)], fill=BONE_HI)                          # dientes
        d.point([(x + 1, 17)], fill=LINE)
    ell(d, 63, 10, 2, 2, LINE)                                    # cuenca del ojo
    ell(d, 69, 9, 1, 1, BONE_SH)                                  # orificio de la nariz
    d.line([(58, 6), (68, 4)], fill=BONE_HI)
    return finish(im)


def brachio():
    """El esqueleto de un dinosaurio de cuello larguísimo (braquiosaurio), de lado: la cola baja, el lomo con sus costillas, cuatro patas
    como columnas y el cuello que sube hasta la cabecita. Se reconoce de un vistazo, como el del T-rex."""
    im = layer(84, 38)
    d = ImageDraw.Draw(im)
    # la columna: cola → lomo → cuello → cabeza, vértebras que engordan en el lomo
    spine = [(2, 28), (8, 25), (14, 22), (20, 19), (26, 16), (32, 15), (38, 14), (44, 14), (49, 13), (54, 10), (58, 7), (62, 5),
             (66, 3), (70, 2)]
    pts = []
    for (x0, y0), (x1, y1) in zip(spine, spine[1:]):
        for k in range(3):
            t = k / 3
            pts.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
    for i, (x, y) in enumerate(pts):
        body = 1 - abs(i - 20) / 22                                     # más gruesa en el lomo
        r = 1.1 + 1.4 * max(0, body)
        ell(d, round(x), round(y), round(r), round(r), BONE)
        d.point([(round(x), round(y - r))], fill=BONE_HI)
    # costillas colgando del lomo
    for x in range(28, 48, 3):
        d.arc([x - 3, 13, x + 3, 27], 0, 180, fill=BONE, width=2)
    # cuatro patas: fémur, rodilla y pie (las de atrás, algo más gruesas)
    for hx, kx, fx in ((27, 25, 27), (31, 30, 33), (44, 45, 44), (48, 50, 50)):
        d.line([(hx, 17), (kx, 26)], fill=BONE, width=3)
        d.line([(kx, 26), (fx, 34)], fill=BONE, width=3)
        d.rectangle([fx - 2, 34, fx + 3, 35], fill=BONE_SH)
    # la cabecita con su ojo
    ell(d, 74, 3, 4, 3, BONE)
    d.rectangle([74, 2, 79, 5], fill=BONE)
    ell(d, 74, 2, 1, 1, LINE)
    d.line([(76, 5), (79, 5)], fill=BONE_SH)
    return finish(im)


def lazy_skeleton():
    """Un esqueleto de dibujo animado tumbado a la bartola (la cabeza a la izquierda): una calavera que sonríe, los brazos detrás de la
    cabeza, la caja de costillas bien separadas, la cadera y una pierna cruzada en alto. Gracioso y nada de miedo."""
    im = layer(72, 30)
    d = ImageDraw.Draw(im)
    # brazos detrás de la cabeza (van detrás de la calavera): hombro → codo en alto → mano tras la nuca
    d.line([(24, 11), (19, 3), (8, 6)], fill=BONE_SH, width=2)
    d.line([(24, 13), (21, 4), (11, 4)], fill=BONE, width=2)
    # la calavera, de frente
    ell(d, 10, 14, 8, 8, BONE)
    d.rectangle([5, 17, 15, 23], fill=BONE)
    ell(d, 7, 13, 2, 2, LINE)
    ell(d, 13, 13, 2, 2, LINE)
    d.point([(10, 17), (9, 18), (11, 18)], fill=LINE)
    d.line([(6, 21), (14, 21)], fill=LINE)
    for x in range(7, 14, 2):
        d.point([(x, 22)], fill=BONE_SH)
    d.arc([3, 7, 17, 21], 200, 280, fill=BONE_HI)
    # cuello y columna
    d.line([(18, 15), (46, 15)], fill=BONE, width=2)
    # las costillas: cuatro aros separados
    for x in (26, 31, 36, 41):
        d.arc([x - 2, 8, x + 2, 22], 270, 90, fill=BONE, width=2)
        d.arc([x - 2, 8, x + 2, 22], 90, 270, fill=BONE_SH, width=1)
    # la cadera: dos huesos en mariposa
    ell(d, 48, 12, 3, 3, BONE)
    ell(d, 48, 18, 3, 3, BONE)
    # una pierna estirada y la otra cruzada con la rodilla en alto
    d.line([(51, 18), (61, 20), (69, 20)], fill=BONE, width=2)
    d.rectangle([68, 18, 71, 21], fill=BONE)
    d.line([(51, 12), (60, 4), (66, 12)], fill=BONE, width=2)
    d.rectangle([65, 11, 68, 14], fill=BONE)
    return finish(im)


def dog_bone():
    """Un hueso de perro enterrado (alguien de la manada lo escondió aquí)."""
    im = layer(18, 8)
    d = ImageDraw.Draw(im)
    d.rectangle([3, 2, 14, 5], fill=BONE)
    for x in (2, 15):
        ell(d, x, 2, 2, 2, BONE)
        ell(d, x, 5, 2, 2, BONE)
    d.line([(4, 2), (13, 2)], fill=BONE_HI)
    d.line([(4, 5), (13, 5)], fill=BONE_SH)
    return finish(im)


WOOD, WOOD_DK, WOOD_HI = C('#8a5a34'), C('#5e3a20'), C('#b07a48')
METAL, METAL_DK, METAL_HI = C('#a8b0bc'), C('#6a7280'), C('#e4eaf2')
GOLD, GOLD_HI = C('#f2c23a'), C('#fff0a0')
STONE, STONE_DK, STONE_HI = C('#8a8478'), C('#5e5a52'), C('#b4ae9e')
CLAY, CLAY_DK, CLAY_HI = C('#c0704a'), C('#8a4a2e'), C('#e09468')


def bone(d, x0, y0, x1, y1, w=3, col=BONE, knob=2):
    """Un hueso de dibujo animado de (x0, y0) a (x1, y1): la caña y dos bolitas en cada punta."""
    d.line([(x0, y0), (x1, y1)], fill=col, width=w)
    length = math.hypot(x1 - x0, y1 - y0) or 1
    px, py = -(y1 - y0) / length, (x1 - x0) / length
    for x, y in ((x0, y0), (x1, y1)):
        for s in (-1, 1):
            ell(d, round(x + px * s * knob * 0.9), round(y + py * s * knob * 0.9), knob, knob, col)


def skull_face(d, cx, cy, r):
    """Una calavera de dibujo animado (redonda, simpática): cráneo, cuencas, nariz y dientes."""
    ell(d, cx, cy, r, r, BONE)
    d.rectangle([cx - r + 2, cy + 1, cx + r - 2, cy + r + 2], fill=BONE)
    d.arc([cx - r + 1, cy - r + 1, cx + r - 1, cy + r - 1], 200, 300, fill=BONE_HI)
    for ex in (cx - r // 2, cx + r // 2):
        ell(d, ex, cy, max(1, r // 3), max(1, r // 3), LINE)
    d.polygon([(cx, cy + 2), (cx - 1, cy + 4), (cx + 1, cy + 4)], fill=LINE)
    for x in range(cx - r + 3, cx + r - 2, 2):
        d.line([(x, cy + r), (x, cy + r + 2)], fill=BONE_SH)


# ---------------------------------------------------------------- más huesos y fósiles


def skull_worm(frame):
    """Una calavera simpática; un gusano sale por un ojo y luego por el otro."""
    im = layer(26, 22)
    d = ImageDraw.Draw(im)
    skull_face(d, 12, 9, 8)
    worm = C('#ff8fa8')
    if frame == 0:
        d.line([(8, 9), (4, 6), (1, 7)], fill=worm, width=2)
        d.point([(1, 6)], fill=LINE)
    else:
        d.line([(16, 9), (20, 6), (23, 7)], fill=worm, width=2)
        d.point([(23, 6)], fill=LINE)
    return finish(im)


# ---------------------------------------------------------------- tesoros y cosas raras


def pirate_chest(frame):
    """Un cofre pirata: madera con bandas de hierro, una calavera con huesos cruzados en la tapa y monedas que se salen."""
    im = layer(34, 24)
    d = ImageDraw.Draw(im)
    d.rectangle([3, 10, 28, 22], fill=WOOD)
    d.pieslice([3, 1, 28, 19], 180, 360, fill=WOOD_DK)                 # tapa curva
    for x in (7, 24):
        d.rectangle([x, 2, x + 1, 22], fill=METAL_DK)                  # bandas
    d.line([(3, 10), (28, 10)], fill=METAL)
    d.rectangle([14, 11, 17, 15], fill=GOLD)                           # cerradura
    d.point([(15, 13)], fill=LINE)
    ell(d, 15, 5, 3, 3, BONE)                                          # calavera pequeña
    d.point([(14, 5), (16, 5)], fill=LINE)
    d.line([(11, 8), (19, 3)], fill=BONE)
    d.line([(11, 3), (19, 8)], fill=BONE)
    for x, y in ((28, 20), (30, 22), (32, 21), (29, 23), (31, 19), (26, 23)):
        ell(d, x, y, 1, 1, GOLD)                                       # monedas que se salen
        d.point([(x, y - 1)], fill=GOLD_HI)
    if frame == 1:
        for x, y in ((30, 17), (22, 12)):
            d.point([(x, y - 1), (x - 1, y), (x, y), (x + 1, y), (x, y + 1)], fill=C('#fff6c8'))
    return finish(im)


def amphora():
    """Un ánfora de barro tumbada, con sus dos asas y una grieta."""
    im = layer(32, 18)
    d = ImageDraw.Draw(im)
    ell(d, 14, 9, 11, 7, CLAY)
    d.polygon([(23, 6), (30, 7), (30, 11), (23, 12)], fill=CLAY)       # el cuello
    d.rectangle([29, 6, 31, 12], fill=CLAY_DK)                         # la boca
    d.polygon([(4, 7), (0, 9), (4, 11)], fill=CLAY_DK)                 # la punta
    d.arc([20, 1, 28, 9], 180, 360, fill=CLAY_DK, width=2)             # asas
    d.arc([20, 9, 28, 17], 0, 180, fill=CLAY_DK, width=2)
    d.arc([5, 3, 22, 13], 200, 320, fill=CLAY_HI)
    d.line([(11, 4), (13, 8), (11, 11)], fill=CLAY_DK)                 # la grieta
    for x in range(6, 22, 5):
        d.point([(x, 12)], fill=CLAY_DK)                               # la greca
    return finish(im)


def knight_armor():
    """Lo que quedó de un caballero: su yelmo con la visera de rendija y la espada clavada al lado."""
    im = layer(36, 30)
    d = ImageDraw.Draw(im)
    d.line([(28, 0), (24, 24)], fill=METAL, width=3)                   # la hoja
    d.line([(29, 1), (25, 22)], fill=METAL_HI)
    d.line([(20, 19), (30, 21)], fill=GOLD, width=2)                   # la guarda
    d.line([(24, 22), (23, 28)], fill=WOOD_DK, width=2)                # la empuñadura
    ell(d, 23, 29, 2, 1, GOLD)
    d.rounded_rectangle([2, 8, 19, 28], radius=6, fill=METAL)          # el yelmo
    d.rounded_rectangle([3, 9, 8, 26], radius=3, fill=METAL_HI)
    d.rectangle([5, 15, 17, 16], fill=LINE)                            # la rendija
    for x in range(7, 17, 3):
        d.point([(x, 20), (x, 22)], fill=METAL_DK)                     # respiraderos
    d.polygon([(10, 8), (11, 2), (12, 8)], fill=C('#c83a3a'))          # el penacho
    d.line([(10, 28), (19, 28)], fill=METAL_DK)
    return finish(im)


def king_statue():
    """La estatua de piedra de un rey de ajedrez, medio enterrada y algo inclinada, agrietada y con musgo: aquí se jugaba hace mucho."""
    im = layer(28, 44)
    d = ImageDraw.Draw(im)
    sil = layer(24, 40)
    s = ImageDraw.Draw(sil)
    s.rectangle([10, 0, 13, 7], fill=STONE)                            # la cruz
    s.rectangle([7, 2, 16, 4], fill=STONE)
    ell(s, 12, 12, 6, 5, STONE)                                        # la cabeza
    s.rectangle([5, 16, 18, 18], fill=STONE_DK)                        # el collarín
    s.polygon([(7, 19), (16, 19), (18, 32), (5, 32)], fill=STONE)      # el cuerpo
    s.rectangle([3, 33, 20, 35], fill=STONE_DK)
    s.rectangle([2, 36, 21, 39], fill=STONE)                           # la base
    s.line([(8, 20), (6, 31)], fill=STONE_HI)                          # luz
    s.line([(9, 9), (9, 14)], fill=STONE_HI)
    s.line([(14, 21), (12, 26), (15, 30)], fill=STONE_DK)              # grietas
    s.line([(11, 1), (12, 4)], fill=STONE_DK)
    for x, y in ((4, 38), (6, 37), (17, 37), (19, 38), (16, 31), (8, 15)):
        s.point([(x, y)], fill=C('#5a8a4a'))                           # musgo
    tilted = sil.rotate(-12, resample=Image.NEAREST, expand=True)
    im.alpha_composite(tilted.crop((0, 0, min(28, tilted.size[0]), min(44, tilted.size[1]))), (max(0, (28 - tilted.size[0]) // 2), 0))
    return finish(im)


def bottle():
    """Una botella con un mensaje enrollado dentro y su corcho."""
    im = layer(26, 12)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([1, 2, 17, 10], radius=3, fill=C('#4a8a6a'))
    d.polygon([(17, 4), (22, 5), (22, 7), (17, 8)], fill=C('#4a8a6a'))
    d.rectangle([22, 4, 25, 8], fill=C('#b8865a'))                      # corcho
    d.line([(3, 3), (14, 3)], fill=C('#b8e8c8'))
    d.rounded_rectangle([5, 5, 14, 8], radius=1, fill=C('#f2e2b8'))     # el mensaje
    d.line([(7, 6), (12, 6)], fill=C('#c8a070'))
    d.line([(5, 5), (5, 8)], fill=C('#c8a070'))
    return finish(im)


def anchor():
    """Un ancla de barco, oxidada, con su argolla y un trozo de cadena."""
    im = layer(28, 28)
    d = ImageDraw.Draw(im)
    rust, rust_dk, rust_hi = C('#8a5a3a'), C('#5e3a26'), C('#b47a52')
    d.ellipse([11, 0, 17, 6], outline=rust, width=2)                   # argolla
    d.line([(14, 6), (14, 24)], fill=rust, width=3)                    # caña
    d.line([(8, 9), (20, 9)], fill=rust, width=2)                      # cepo
    d.arc([3, 12, 25, 27], 20, 160, fill=rust, width=3)                # brazos
    d.polygon([(2, 18), (5, 22), (7, 17)], fill=rust)                  # uñas
    d.polygon([(26, 18), (23, 22), (21, 17)], fill=rust)
    d.line([(15, 7), (15, 22)], fill=rust_hi)
    for x, y in ((16, 1), (19, 3), (21, 1)):
        d.ellipse([x, y, x + 2, y + 2], outline=rust_dk)               # la cadena
    return finish(im)


FINDS = {
    'dino': ([dino()], 1),
    'brachio': ([brachio()], 1),
    'lazy-skeleton': ([lazy_skeleton()], 1),
    'dog-bone': ([dog_bone()], 1),
    'skull-worm': ([skull_worm(0), skull_worm(0), skull_worm(1), skull_worm(1)], 2),
    'pirate-chest': ([pirate_chest(0), pirate_chest(0), pirate_chest(1)], 3),
    'amphora': ([amphora()], 1),
    'knight-armor': ([knight_armor()], 1),
    'king-statue': ([king_statue()], 1),
    'bottle': ([bottle()], 1),
    'anchor': ([anchor()], 1),
}


def build(out: Path):
    out.mkdir(parents=True, exist_ok=True)
    manifest = {'version': 1, 'finds': {}}
    for name, (frames, fps) in FINDS.items():
        w = max(f.size[0] for f in frames)
        h = max(f.size[1] for f in frames)
        strip = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
        for i, f in enumerate(frames):
            strip.paste(f, (i * w, h - f.size[1]))
        strip.save(out / f'{name}.png')
        manifest['finds'][name] = {'file': f'{name}.png', 'frameW': w, 'frameH': h, 'frames': len(frames), 'fps': fps}
    write_json(out / 'underground.json', manifest)
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--out', type=Path, default=OUT)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if args.check:
        sys.exit(check(build, args.out))
    manifest = build(args.out)
    print(f'{len(manifest["finds"])} hallazgos escritos en {args.out}')


if __name__ == '__main__':
    main()
