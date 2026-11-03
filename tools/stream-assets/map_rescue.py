#!/usr/bin/env python3
"""
Jaulas de rescate y marcadores de estado de cada personaje en el mapa.

- `map-cage`: 18×18, 2 cuadros (cerrada, abierta). Encima del punto `rescue`: la app pinta la carita de 12×12 y luego esta jaula, con los barrotes por delante.
- `map-cage-big`: 84×72, 4 cuadros (cerrada, la puerta se suelta, abriéndose, abierta): la del final del tramo de rescate, para que quepa hasta Nannukk (celda 72×57).
- `map-status-<estado>`: 9×9, la insignia que acompaña a la carita: `caged` (en su jaula) · `freed` (liberado) · `road` (en el camino) · `castle` (en el castillo) · `gone` (se fue: una estrella tranquila).
Monstruos amables: las jaulas son de madera y cuerda, sin pinchos ni cadenas.

    ./.venv/bin/python map_rescue.py            # escribe solo estos sprites y su entrada en map.json
    ./.venv/bin/python map_rescue.py --preview  # docs/local/preview/noche3-cage.png
"""
import argparse

from PIL import Image, ImageDraw

from map_castle import write_extra
from pack_common import APP_IMAGES, PREVIEW_DIR
from pack_markers import marker
from pixel import C, layer

OUT = C('#2a1c18')
WOOD = (C('#6a4228'), C('#94633a'), C('#c08a54'))
ROPE, ROPE_HI = C('#d8bd84'), C('#f2e0ac')
LATCH = C('#ffd24a')


def _bar(d, x, y0, y1, width=1):
    """Un barrote de madera con su contorno y su filo de luz."""
    d.rectangle([x - 1, y0, x + width, y1], fill=OUT)
    d.rectangle([x, y0, x + width - 1, y1], fill=WOOD[1])
    d.line([(x, y0), (x, y1)], fill=WOOD[2])


def _beam(d, x0, x1, y, h):
    """Una viga horizontal con contorno, luz arriba y sombra abajo."""
    d.rectangle([x0, y, x1, y + h - 1], fill=OUT)
    d.rectangle([x0 + 1, y + 1, x1 - 1, y + h - 2], fill=WOOD[1])
    d.line([(x0 + 1, y + 1), (x1 - 1, y + 1)], fill=WOOD[2])
    if h > 3:
        d.line([(x0 + 1, y + h - 2), (x1 - 1, y + h - 2)], fill=WOOD[0])


def cage_small(opened):
    """La jaula del mapa: vigas de 3 px que dejan libres las 12 filas de la carita y un barrote fino en medio; abierta, la puerta queda a un lado."""
    im = layer(18, 18)
    d = ImageDraw.Draw(im)
    _bar(d, 1, 2, 15)
    if opened:
        d.rectangle([14, 3, 17, 14], fill=OUT)
        d.rectangle([15, 4, 16, 13], fill=WOOD[2])
        d.line([(16, 4), (16, 13)], fill=WOOD[1])
        d.point([(15, 8), (16, 8)], fill=LATCH)
    else:
        _bar(d, 16, 2, 15)
        d.line([(8, 3), (8, 14)], fill=WOOD[2])                  # el barrote de en medio, sin contorno: se tienen que ver los ojos
        d.line([(9, 3), (9, 14)], fill=WOOD[1])
    _beam(d, 0, 17, 0, 3)
    _beam(d, 0, 17, 15, 3)
    if not opened:
        d.rectangle([7, 14, 10, 17], fill=OUT)                   # el pestillo, en la viga: sobre la boca parecía un pico
        d.rectangle([8, 15, 9, 16], fill=LATCH)
    return im


def cage_big(step):
    """La jaula de la carrera. `step`: 0 cerrada · 1 el pestillo salta · 2 la puerta a media altura · 3 subida del todo."""
    W, H = 84, 72
    im = layer(W, H)
    d = ImageDraw.Draw(im)
    for x in (2, 79):                                            # los postes, siempre
        _bar(d, x, 8, H - 6, 3)
    rise = (0, 2, 26, 55)[step]                                  # la reja sube: se mete por detrás del techo
    for x in range(13, 73, 11):
        y0 = 8
        y1 = H - 8 - rise
        if y1 > y0:
            _bar(d, x, y0, y1, 3)
    if H - 22 - rise > 6:
        _beam(d, 6, 77, H - 24 - rise, 5)                        # el travesaño de la reja, que sube con ella
    _beam(d, 0, W - 1, 0, 8)                                     # techo
    for x in range(10, W - 8, 16):
        d.line([(x, 2), (x + 3, 6)], fill=WOOD[0])
    _beam(d, 0, W - 1, H - 7, 7)                                 # base
    if step == 0:                                                # el pestillo de cuerda, con su nudo dorado
        d.rectangle([38, H - 32, 45, H - 22], fill=OUT)
        d.rectangle([39, H - 31, 44, H - 23], fill=ROPE)
        d.line([(39, H - 31), (44, H - 31)], fill=ROPE_HI)
        d.rectangle([40, H - 28, 43, H - 26], fill=LATCH)
    elif step == 1:                                              # la cuerda se suelta y cuelga
        d.line([(40, H - 22), (37, H - 12)], fill=OUT, width=3)
        d.line([(40, H - 22), (37, H - 12)], fill=ROPE)
    return im


def _disc(d, fill):
    d.ellipse([0, 0, 8, 8], fill=OUT)
    d.ellipse([1, 1, 7, 7], fill=fill)


def status(kind):
    """Insignia de 9×9: un disco de color con un dibujito claro."""
    im = layer(9, 9)
    d = ImageDraw.Draw(im)
    white = C('#fffaf0')
    if kind == 'caged':
        _disc(d, C('#5a4638'))
        for x in (2, 4, 6):
            d.line([(x, 2), (x, 6)], fill=white)
    elif kind == 'freed':
        _disc(d, C('#3cc060'))
        d.line([(2, 4), (3, 6), (6, 2)], fill=white)
    elif kind == 'road':
        _disc(d, C('#f0903c'))
        d.rectangle([3, 4, 5, 6], fill=white)
        d.point([(2, 3), (3, 2), (5, 2), (6, 3)], fill=white)
    elif kind == 'castle':
        _disc(d, C('#7448c8'))
        d.rectangle([2, 4, 6, 6], fill=white)
        d.point([(2, 3), (4, 3), (6, 3)], fill=white)
        d.point([(4, 6)], fill=C('#7448c8'))
    elif kind == 'gone':
        _disc(d, C('#2a3a68'))
        gold = C('#ffe08a')
        d.point([(4, 2), (3, 6), (5, 6)], fill=gold)
        d.line([(3, 3), (5, 3)], fill=gold)
        d.line([(2, 4), (6, 4)], fill=gold)
        d.line([(3, 5), (5, 5)], fill=gold)
    return im


STATES = ('caged', 'freed', 'road', 'castle', 'gone')


def ASSETS():
    out = {'map-cage': [cage_small(False), cage_small(True)], 'map-cage-big': [cage_big(i) for i in range(4)]}
    out.update({f'map-status-{k}': status(k) for k in STATES})
    return out


META = {'nodes': {'cage': {'sprite': 'map-cage', 'closed': 0, 'open': 1}, 'cageBig': {'sprite': 'map-cage-big', 'closed': 0, 'opening': [1, 2], 'open': 3},
                  'statuses': list(STATES)}}


def preview():
    """Jaulas ×4 con un monstruo dentro, jaula e insignias sobre los mapas, a 1× y ×3."""
    maps = APP_IMAGES / 'map'
    pack = APP_IMAGES / 'pack'
    sheet = Image.new('RGBA', (1004, 570), (88, 126, 92, 255))
    nan = Image.open(pack / 'pack-nannukk_monstruo-idle.png').convert('RGBA').crop((0, 0, 72, 57))
    for i in range(4):
        c = cage_big(i)
        back = Image.new('RGBA', (84, 72), (88, 126, 92, 255))
        back.paste(nan, (6, 8), nan)
        back.paste(c, (0, 0), c)
        sheet.paste(back.resize((252, 216), Image.NEAREST), (1 + i * 250, 4))
    y = 234
    faces = ('choco', 'tony', 'nannukk', 'gatita')
    for b, name in enumerate(('map-zone-1.png', 'map-zone-5.png', 'map-zone-7.png', 'paper-map-d2.png')):
        back = Image.open(maps / name).convert('RGBA').crop((20, 120, 180, 170))
        for i, cid in enumerate(faces):
            for j, opened in enumerate((False, True)):
                m = marker(cid)
                x = 4 + i * 40 + j * 20
                back.paste(m, (x + 3, 4), m)
                c = cage_small(opened)
                back.paste(c, (x, 1), c)
        for i, k in enumerate(STATES):
            m = marker(faces[i % 4])
            x = 4 + i * 28
            back.paste(m, (x, 30), m)
            s = status(k)
            back.paste(s, (x + 7, 37), s)
        sheet.paste(back.resize((480, 150), Image.NEAREST), (4 + (b % 2) * 490, y + (b // 2) * 160))
    out = PREVIEW_DIR / 'noche3-cage.png'
    sheet.save(out)
    print(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--preview', action='store_true')
    args = parser.parse_args()
    if args.preview:
        preview()
        return
    write_extra(ASSETS(), nodes=META['nodes'])
    print('jaulas y marcadores escritos')


if __name__ == '__main__':
    main()
