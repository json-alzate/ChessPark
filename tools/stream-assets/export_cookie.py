#!/usr/bin/env python3
"""
La galleta de ChessColate en pixel art: **el logo de la app** (`assets/images/home_icon.png`), un tablero de 4×4 en chocolate y vainilla
girado y visto desde arriba, con su canto: las esquinas de delante y de atrás son claras, las de los lados de chocolate, y las casillas del
borde bajan por el canto como columnas. Se dibuja con ejes enteros (cada casilla avanza 4 px a la derecha y 2 abajo por un lado, 3 a la
izquierda y 2 abajo por el otro) para que los bordes salgan limpios: 28×21.

    ./.venv/bin/python export_cookie.py      # escribe assets/images/cookie-logo.png, imprime las filas para `COOKIE_ART`
                                             # (rendering/pixel-art.ts) y deja una hoja ×8 junto al logo en docs/local/galleta-logo/

El juego la dibuja a media escala (14×10,5 px lógicos: en el móvil, 2 o 3 píxeles de pantalla por píxel del dibujo) y la interfaz, a 14 px
de ancho con `image-rendering: pixelated`.
"""
from pathlib import Path

from PIL import Image

from pack_common import APP_IMAGES

U, V, T = (4, 2), (-3, 2), 3
PALETTE = {'L': '#fab254', 'H': '#ffe2a4', 'D': '#5a280c', 'S': '#ea8c2e', 's': '#421a06', 'm': '#c46c1e', 'X': '#180a02'}


def build() -> list:
    u, v = U, V
    xs = [0, 4 * u[0], 4 * v[0], 4 * u[0] + 4 * v[0]]
    ys = [0, 4 * u[1], 4 * v[1], 4 * u[1] + 4 * v[1]]
    minx, maxx, maxy = min(xs), max(xs), max(ys)
    w, h = maxx - minx + 2, maxy + T + 2
    det = u[0] * v[1] - u[1] * v[0]

    def cell(px, py):
        x, y = px + 0.5 + minx - 1, py + 0.5 - 1
        return (x * v[1] - y * v[0]) / det, (u[0] * y - u[1] * x) / det

    g = [['.'] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            a, b = cell(x, y)
            if 0 <= a < 4 and 0 <= b < 4:
                i, j = int(a), int(b)
                light = (i + j) % 2 == 0
                g[y][x] = 'L' if light else 'D'
                if light and (a - i) < 0.28 and (b - j) < 0.28:
                    g[y][x] = 'H'  # el brillo, en la esquina de atrás de cada casilla clara
    # El canto: bajo el borde de delante, T filas del color de la casilla del borde (a la izquierda, a la luz; a la derecha, en sombra)
    for x in range(w):
        col = [y for y in range(h) if g[y][x] in 'LHD']
        if not col:
            continue
        yb = max(col)
        a, b = cell(x, yb)
        i, j = min(int(a), 3), min(int(b), 3)
        light = (i + j) % 2 == 0
        left = b >= 3.0 and (4 - b) < (4 - a)
        for k in range(1, T + 1):
            if yb + k < h:
                g[yb + k][x] = ('S' if light else 's') if left else ('m' if light else 's')
    out = [r[:] for r in g]
    for y in range(h):
        for x in range(w):
            near = any(0 <= y + dy < h and 0 <= x + dx < w and g[y + dy][x + dx] != '.' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if g[y][x] == '.' and near:
                out[y][x] = 'X'
    art = [''.join(r) for r in out]
    art = [r for r in art if r.strip('.')]
    left = min(len(r) - len(r.lstrip('.')) for r in art)
    right = max(len(r.rstrip('.')) for r in art)
    return [r[left:right] for r in art]


def image(art) -> Image.Image:
    im = Image.new('RGBA', (len(art[0]), len(art)), (0, 0, 0, 0))
    for y, row in enumerate(art):
        for x, c in enumerate(row):
            if c in PALETTE:
                im.putpixel((x, y), tuple(int(PALETTE[c][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im


if __name__ == '__main__':
    art = build()
    im = image(art)
    im.save(APP_IMAGES / 'cookie-logo.png')
    docs = Path(__file__).resolve().parents[2] / 'docs' / 'local' / 'galleta-logo'
    docs.mkdir(parents=True, exist_ok=True)
    logo = Image.open(APP_IMAGES / 'home_icon.png').convert('RGBA').resize((212, 120), Image.LANCZOS)
    sheet = Image.new('RGBA', (212 + im.width * 8 + 40, max(120, im.height * 8) + 20), (120, 180, 220, 255))
    sheet.alpha_composite(logo, (10, 10))
    sheet.alpha_composite(im.resize((im.width * 8, im.height * 8), Image.NEAREST), (232, 10))
    sheet.save(docs / 'cookie-vs-logo.png')
    print(f'{len(art[0])}x{len(art)}')
    for row in art:
        print(f"  '{row}',")
