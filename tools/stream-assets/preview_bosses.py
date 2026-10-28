#!/usr/bin/env python3
"""
Hoja de comparación de los jefes de zona (M11), para revisarla a ojo:

- `bosses.png`: por jefe, sus poses (×3), el retrato, lo que tira, su escudo a 64×72 y a 32×36 (a 1×, 2× y 4×) y, al lado,
  el icono actual de su plan (`plan-icons/planN.png`, sin tocarlo) a 64 px, como se vería en una tarjeta del Home.
- `bosses-1x.png`: todo a tamaño real 1× y 2× (como en el móvil), con los jefes junto a Nannukk-monstruo para la talla.
- `bosses-silueta.png`: las siluetas en negro (¿se distinguen sin color?).

    ./.venv/bin/python preview_bosses.py [carpeta_de_salida]

Por defecto escribe en `docs/local/preview/` (ignorado por git).
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

import export_bosses
import monster_nannukk
from pack_common import APP_IMAGES, PREVIEW_DIR

BG = (66, 84, 72)
CARD = (250, 247, 240)
TXT = (255, 255, 255)


def _big(img, k):
    return img.resize((img.size[0] * k, img.size[1] * k), Image.NEAREST)


def _plan_icon(minutes, size=64):
    icon = Image.open(APP_IMAGES / 'plan-icons' / f'plan{minutes}.png').convert('RGBA')
    return icon.resize((size, size), Image.LANCZOS)


def sheet(bosses):
    k = 3
    rows = []
    for mod in bosses:
        anims = mod.animations()
        cw, ch = mod.META['cell']
        frames = [f for name in ('idle', 'throw', 'hurt', 'defeated') for f in anims[name][0]]
        row_w = 4800       # se recorta al final, a lo usado
        row_h = max(ch * k, 72 * 4) + 40
        row = Image.new('RGB', (row_w, row_h), BG)
        d = ImageDraw.Draw(row)
        m = mod.META
        d.text((8, 8), f"{m['name']}\nzona {m['zone']}\n{m['plan']} {m['minutes']} min\ncelda {cw}x{ch}\ntira {m['throws']}", fill=TXT)
        x = 140
        names = [n for n in ('idle', 'throw', 'hurt', 'defeated') for _ in anims[n][0]]
        for name, f in zip(names, frames):
            big = _big(f, k)
            row.paste(big, (x, row_h - 20 - big.size[1]), big)
            d.text((x, row_h - 16), name, fill=TXT)
            d.line([(x, row_h - 20), (x + big.size[0], row_h - 20)], fill=(40, 50, 44))
            x += big.size[0] + 6
        p = _big(mod.portrait(), 3)
        row.paste(p, (x, 10), p)
        pr = _big(export_bosses.projectile_strip(mod), 3)
        row.paste(pr, (x, 10 + p.size[1] + 8), pr)
        x += p.size[0] + 30
        crest, crest_sm = export_bosses.crests(mod)
        for kk in (1, 2, 4):
            c = _big(crest, kk)
            row.paste(c, (x, 10), c)
            x += c.size[0] + 8
        for kk in (1, 2, 4):
            c = _big(crest_sm, kk)
            row.paste(c, (x, 10), c)
            x += c.size[0] + 8
        # tarjeta del Home: el icono actual a la izquierda y los escudos al lado, sobre fondo claro
        card = Image.new('RGB', (64 + 8 + 64 + 8 + 64, 92), CARD)
        icon = _plan_icon(m['minutes'])
        card.paste(icon, (0, 14), icon)
        c2 = _big(crest_sm, 2)
        card.paste(c2, (72, 10), c2)
        card.paste(crest, (144, 10), crest)
        row.paste(card, (x, 10))
        ImageDraw.Draw(row).text((x, 106), 'icono actual | 32x36 x2 | 64x72', fill=TXT)
        rows.append(row.crop((0, 0, x + card.size[0] + 12, row_h)))
    W = max(r.size[0] for r in rows)
    out = Image.new('RGB', (W, sum(r.size[1] for r in rows)), BG)
    y = 0
    for r in rows:
        out.paste(r, (0, y))
        y += r.size[1]
    return out


def sheet_1x(bosses):
    """Todo a 1× y a 2×, con Nannukk-monstruo al lado para ver la talla, y los escudos pequeños en fila."""
    nan = monster_nannukk.animations()['idle'][0][0]
    items = [nan] + [m.animations()['idle'][0][0] for m in bosses] + [m.animations()['throw'][0][1] for m in bosses] \
        + [m.animations()['defeated'][0][0] for m in bosses]
    out = []
    for k in (1, 2):
        w = sum(f.size[0] for f in items) * k + 8 * (len(items) + 1)
        h = max(f.size[1] for f in items) * k + 16
        im = Image.new('RGB', (w, h), BG)
        x = 8
        for f in items:
            b = _big(f, k)
            im.paste(b, (x, h - 8 - b.size[1]), b)
            x += b.size[0] + 8
        out.append(im)
    crests = [export_bosses.crests(m) for m in bosses]
    row = Image.new('RGB', (len(bosses) * 80 + 16, 210), CARD)
    for i, (big, sm) in enumerate(crests):
        row.paste(big, (8 + i * 80, 8), big)
        row.paste(sm, (8 + i * 80, 90), sm)
        s2 = _big(sm, 2)
        row.paste(s2, (8 + i * 80, 132), s2)
    out.append(row)
    W = max(o.size[0] for o in out)
    res = Image.new('RGB', (W, sum(o.size[1] for o in out) + 8 * len(out)), BG)
    y = 0
    for o in out:
        res.paste(o, (0, y))
        y += o.size[1] + 8
    return res


def silhouettes(bosses):
    k = 2
    frames = [m.animations()['idle'][0][0] for m in bosses] + [m.animations()['throw'][0][0] for m in bosses]
    w = sum(f.size[0] for f in frames[:len(bosses)]) * k + 8 * (len(bosses) + 1)
    h = (max(f.size[1] for f in frames) * k + 8) * 2 + 8
    im = Image.new('RGB', (w, h), (235, 235, 235))
    for row in range(2):
        x = 8
        for f in frames[row * len(bosses):(row + 1) * len(bosses)]:
            mask = f.split()[3].point(lambda a: 255 if a else 0)
            black = Image.new('RGB', f.size, (20, 20, 20))
            b, mb = _big(black, k), _big(mask, k)
            im.paste(b, (x, 8 + row * (h // 2) + (h // 2 - 8 - b.size[1])), mb)
            x += b.size[0] + 8
    return im


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else PREVIEW_DIR
    out.mkdir(parents=True, exist_ok=True)
    bosses = export_bosses.bosses()
    sheet(bosses).save(out / 'bosses.png')
    sheet_1x(bosses).save(out / 'bosses-1x.png')
    silhouettes(bosses).save(out / 'bosses-silueta.png')
    print(f'escrito en {out}: bosses.png, bosses-1x.png, bosses-silueta.png')


if __name__ == '__main__':
    main()
