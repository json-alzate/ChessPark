"""
Vista previa de los **accesorios deportivos** sobre la manada simple, con la misma regla que usa la app
(`apps/chessColate/src/app/features/chess-runner/rendering/runner-outfit.ts`; si cambias una, cambia la otra):

    ./.venv/bin/python preview_outfits.py

Escribe `docs/local/preview/manada-accesorios.png`: cada monstruo descalzo y luego con tres conjuntos (zapatillas, banda y muñequeras),
en la carrera, el salto y el reposo, ×4.
"""
import importlib

from PIL import Image

from monster_simple import PART
from pack_common import PREVIEW_DIR
from pixel import C
from preview_monster_simple import NAMES, sheet

# Igual que `RUNNER_ACCESSORIES` en la app (solo los colores): (principal, suela o detalle, acento)
SETS = [
    {'feet': ('#e8403a', '#ffffff', '#ffd24a'), 'head': ('#e8403a', '#ffffff'), 'wrists': ('#e8403a', '#ffffff')},
    {'feet': ('#3d7be0', '#ffffff', '#7fe0ff'), 'head': ('#f4f4f0', '#3d7be0'), 'wrists': ('#f4f4f0', '#3d7be0')},
    {'feet': ('#ffd24a', '#fff6d8', '#c98a1b'), 'head': ('#ffd24a', '#c98a1b'), 'wrists': ('#ffd24a', '#c98a1b')},
]


def dress(frame, parts, outfit):
    """El cuadro con el conjunto puesto (la misma regla que `paintOutfit` en la app)."""
    out = frame.copy()
    px, pp = out.load(), parts.load()
    w, h = frame.size
    groups = {}
    for y in range(h):
        for x in range(w):
            r, _g, _b, a = pp[x, y]
            if a:
                groups.setdefault(r, []).append((x, y))
    for part, pts in groups.items():
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        if part in (PART['foot_back'], PART['foot_front']) and 'feet' in outfit:
            main, sole, accent = (C(c) for c in outfit['feet'])
            toe = max((x for x, y in pts if y == y1 - 1), default=None)
            for x, y in pts:
                c = main
                if y == y1:
                    c = sole
                elif y == y1 - 1 and x == toe:
                    c = sole
                elif y == y1 - 1 and x0 + 1 <= x <= x0 + max(1, (x1 - x0 - 1) // 2):
                    c = accent
                px[x, y] = c
        elif part == PART['band'] and 'head' in outfit:
            main, accent = (C(c) for c in outfit['head'])
            for x, y in pts:
                px[x, y] = accent if x1 - 3 <= x <= x1 - 2 else main
        elif part in (PART['wrist_back'], PART['wrist_front']) and 'wrists' in outfit:
            main, accent = (C(c) for c in outfit['wrists'])
            mid = (y0 + y1) // 2
            for x, y in pts:
                px[x, y] = accent if y == mid and y1 - y0 >= 3 else main
    return out


def main():
    rows = []
    for n in NAMES:
        m = importlib.import_module(f'monster_{n}_simple')
        anims = m.animations()
        frames = [anims['run'][0][0], anims['jump'][0][1], anims['idle'][0][0]]
        row = list(frames)
        for outfit in SETS:
            row += [dress(f, f.info['parts'], outfit) for f in frames]
        rows.append(row)
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    sheet(rows, 4).save(PREVIEW_DIR / 'manada-accesorios.png')
    print(f'escrito en {PREVIEW_DIR / "manada-accesorios.png"}')


if __name__ == '__main__':
    main()
