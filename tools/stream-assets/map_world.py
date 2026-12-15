"""
El mapa continuo del Chess Runner: las siete zonas (`map_zone1.py` … `map_zone7.py`) unidas en una sola imagen, de abajo (el Bosque,
donde empieza el viaje) a arriba (la Guarida), para la pantalla inicial (`RunnerWorldMapComponent`, versión compacta).

Entre cada dos zonas va una **franja de transición** de `STRIP` px (nueva, no se monta sobre ninguna zona, así ningún punto se mueve):
  - el suelo pasa de un bioma al otro con un tramado (la mitad de abajo es casi del de abajo, la de arriba casi del de arriba), con
    las mismas paletas y texturas de `paint_ground`;
  - el camino sigue por ella (todas las zonas entran por abajo y salen por arriba en x≈110), pintado con `paint_path` en las dos paletas
    y tramado igual que el suelo;
  - la oscuridad se interpola fila a fila entre el nivel de una zona y el de la otra.
Los **objetos** de cada zona se dibujan enteros en el mapa (los que asomaban por el borde de su zona ya no quedan cortados) y
ordenados por la fila de su pie. Cada zona lleva su oscuridad (`mapkit.grade`, sin viñeta arriba ni abajo: la única oscuridad que
cambia de una zona a otra es la de la franja), así las animaciones de ambiente de cada zona (`map-fx-*`) casan con el mapa.

Exporta `map-world.png` (220 × 7·420 + 6·STRIP) y, en `map.json`, `world`: el sprite, el alto de la franja y dónde empieza (arriba) cada
zona en el mapa (`zoneTops`).
"""
import functools
import math
import random

from PIL import Image, ImageDraw

import mapkit as mk
import map_zone1
import map_zone2
import map_zone3
import map_zone4
import map_zone5
import map_zone6
import map_zone7

W, H = mk.W, mk.H
STRIP = 36
ZONES = (map_zone1, map_zone2, map_zone3, map_zone4, map_zone5, map_zone6, map_zone7)
N = len(ZONES)
WORLD_H = N * H + (N - 1) * STRIP
#: Lo que se pinta de más por arriba y por abajo de la franja (luego se recorta): así el camino no tiene borde en la junta.
MARGIN = 10


def zone_top(index):
    """Fila del mapa en que empieza (arriba) la zona `index` (0 = la primera, que va abajo del todo)."""
    return (N - 1 - index) * (H + STRIP)


def strip_top(index):
    """Fila en que empieza la franja que va encima de la zona `index` (entre ella y la siguiente)."""
    return zone_top(index) - STRIP


@functools.lru_cache(maxsize=None)
def scene(index):
    return ZONES[index]._scene()


@functools.lru_cache(maxsize=None)
def _waves(seed):
    rnd = random.Random(seed)
    return [(rnd.uniform(0.04, 0.11), rnd.uniform(0, 6.28), rnd.uniform(0.02, 0.06), rnd.uniform(0, 6.28)) for _ in range(3)]


def _noise(x, y, seed):
    """Ruido suave (0–1) para que la línea entre biomas no sea recta: unas ondas que se cruzan."""
    waves = _waves(seed)
    v = sum(math.sin(x * fx + px) * 0.5 + math.sin(y * fy + py) * 0.5 for fx, px, fy, py in waves) / len(waves)
    return 0.5 + 0.5 * v


def _path_x(curve, at_bottom):
    """La x del camino de una zona en su borde de abajo (`at_bottom`) o de arriba."""
    best = None
    for s in range(int(curve.length) + 1):
        x, y = curve.at(s)
        if at_bottom and y <= H - 1:
            return x
        if not at_bottom and y <= 0:
            return best if best is not None else x
        best = x
    return best if best is not None else W / 2


def _strip(index):
    """La franja entre la zona `index` (abajo) y la siguiente (arriba), sin oscurecer: (imagen W×STRIP)."""
    lo, hi = ZONES[index], ZONES[index + 1]
    x_lo = _path_x(lo.CURVE, at_bottom=False)       # donde sale el camino de la zona de abajo
    x_hi = _path_x(hi.CURVE, at_bottom=True)        # donde entra en la de arriba
    tall = STRIP + 2 * MARGIN
    # Máscara del camino en la franja: recto de una x a la otra, del mismo ancho que en las zonas
    mask = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(mask)
    for r in range(tall):
        t = r / max(1, tall - 1)
        cx = x_hi + (x_lo - x_hi) * t
        d.ellipse([cx - 7.5, r - 7.5, cx + 7.5, r + 7.5], fill=255)
    layers = []
    for mod, seed in ((hi, 200 + index), (lo, 100 + index)):
        g = Image.new('RGBA', (W, H), mod.GROUND['base'])
        mk.paint_ground(g, mod.GROUND, seed)
        mk.paint_path(g, mask, mod.PATH, seed)
        layers.append(g.crop((0, MARGIN, W, MARGIN + STRIP)))
    top, bottom = layers
    out = Image.new('RGBA', (W, STRIP))
    po, pt, pb = out.load(), top.load(), bottom.load()
    for y in range(STRIP):
        t = (y + 0.5) / STRIP                       # 0 arriba (la zona de arriba) … 1 abajo (la de abajo)
        for x in range(W):
            n = 0.55 * mk.dither(x, y) + 0.45 * _noise(x, y, index)
            po[x, y] = pb[x, y] if n < t else pt[x, y]
    return out


def _grade_strip(img, index):
    """La oscuridad de una franja: el nivel pasa fila a fila del de la zona de abajo al de la de arriba (con tramado entre los dos)."""
    lo, hi = ZONES[index].LEVEL, ZONES[index + 1].LEVEL
    if lo == hi:
        return mk.grade(img, lo)
    graded = {lv: mk.grade(img, lv) for lv in (lo, hi)}
    out = Image.new('RGBA', img.size)
    po = out.load()
    plo, phi = graded[lo].load(), graded[hi].load()
    for y in range(img.size[1]):
        t = (y + 0.5) / img.size[1]                 # 0 arriba (nivel de la de arriba) … 1 abajo
        for x in range(img.size[0]):
            po[x, y] = plo[x, y] if mk.dither(x + 1, y + 2) < t else phi[x, y]
    return out


@functools.lru_cache(maxsize=None)
def world():
    """El mapa entero (220 × WORLD_H), ya oscurecido."""
    img = Image.new('RGBA', (W, WORLD_H), (0, 0, 0, 255))
    # 1. el suelo de cada zona (con su camino y las sombras de sus objetos) y las franjas
    for i in range(N):
        sc = scene(i)
        img.paste(sc._final_ground(sc.shadow_color), (0, zone_top(i)))
    for i in range(N - 1):
        img.paste(_strip(i), (0, strip_top(i)))
    # 2. los objetos de todas las zonas, enteros, de los de más atrás (pie más arriba) a los de delante
    items = []
    for i in range(N):
        for it in scene(i).items:
            items.append((it['z'] + zone_top(i), i, it['n'], it))
    for _z, i, _n, it in sorted(items, key=lambda e: (e[0], e[1], e[2])):
        mk.blit(img, it['sp'], it['x'], it['y'] + zone_top(i))
    # 3. la oscuridad: cada zona con la suya (como su escena suelta) y las franjas con la de en medio
    out = img.copy()
    for i in range(N):
        top = zone_top(i)
        out.paste(mk.grade(img.crop((0, top, W, top + H)), ZONES[i].LEVEL), (0, top))
    for i in range(N - 1):
        top = strip_top(i)
        out.paste(_grade_strip(img.crop((0, top, W, top + STRIP)), i), (0, top))
    return out


def ASSETS():
    return {'map-world': world()}


META = {'world': {'sprite': 'map-world', 'strip': STRIP, 'height': WORLD_H,
                  'zoneTops': {str(ZONES[i].ZONE): zone_top(i) for i in range(N)}}}
