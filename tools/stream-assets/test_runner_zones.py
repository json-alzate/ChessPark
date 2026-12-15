"""
Pruebas de los fondos por zona del Chess Runner.   ./.venv/bin/python -m unittest -v test_runner_zones

Lo que importa: que regenerar sea determinista y coincida con lo versionado en la app, que el manifiesto describa bien cada
capa, que cada capa se repita sin costura, que nada sea negro puro, que la pradera no tenga montañas, que la oscuridad suba
de la zona 1 a la 7 como en el mapa (también con el tono del mundo que les pone la app), que los colores sean los del mapa y
que en las zonas oscuras la franja donde se corre quede más clara que el cielo.
"""
import colorsys
import json
import math
import tempfile
import unittest
from pathlib import Path

from PIL import Image

import export_runner_zones as exporter
import preview_runner_zones as preview
import runner_zones as rz
from export_assets import same_pixels
from pack_common import APP_IMAGES

GROUND_Y = rz.BASE_Y - 6          # el borde de arriba del tablero en el lienzo del runner (`GROUND_Y` de la app)
ZONES = rz.zones()


def _luminance(img):
    px = list(img.getdata())
    return sum(0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b, _a in px) / len(px)


def _hue_and_saturation(pixels):
    """Tono medio (grados, media circular pesada por saturación × brillo) y saturación media de lo opaco."""
    sx = sy = sat = 0.0
    n = 0
    for r, g, b, a in pixels:
        if not a:
            continue
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        sx += s * v * math.cos(2 * math.pi * h)
        sy += s * v * math.sin(2 * math.pi * h)
        sat += s
        n += 1
    return math.degrees(math.atan2(sy, sx)) % 360, sat / n


def _pair(img, x0, x1):
    """Cuánto cambian dos columnas: filas donde cambia lo opaco y diferencia media de color."""
    px = img.load()
    h = img.size[1]
    alpha = sum(1 for y in range(h) if (px[x0, y][3] > 0) != (px[x1, y][3] > 0))
    color = sum(sum(abs(px[x0, y][i] - px[x1, y][i]) for i in range(3)) for y in range(h)) / h
    return alpha, color


def _widest_mass(layers, names, min_height):
    """Columnas seguidas (dando la vuelta al tile) con algo opaco a `min_height` px o más sobre el suelo, en esas capas."""
    tall = [False] * rz.TILE_W
    for name in names:
        img = layers[name]
        top = rz.BASE_Y - img.size[1]
        limit = GROUND_Y - min_height - top           # fila de la capa a esa altura
        px = img.load()
        for x in range(rz.TILE_W):
            if any(px[x % img.size[0], y][3] for y in range(0, max(0, limit) + 1)):
                tall[x] = True
    if all(tall):
        return rz.TILE_W
    best = run = 0
    for v in tall + tall:                                # dos vueltas: una masa puede cruzar el borde
        run = run + 1 if v else 0
        best = max(best, run)
    return best


class Determinismo(unittest.TestCase):
    def test_regenerar_da_los_mismos_pixeles(self):
        with tempfile.TemporaryDirectory() as a, tempfile.TemporaryDirectory() as b:
            exporter.build(Path(a))
            exporter.build(Path(b))
            for f in sorted(p.name for p in Path(a).glob('*.png')):
                self.assertTrue(same_pixels(Path(a) / f, Path(b) / f), f)

    def test_lo_versionado_en_la_app_coincide(self):
        self.assertEqual(exporter.check(exporter.build, exporter.DEFAULT_OUT), 0)


class Manifiesto(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.out = Path(self.tmp.name)
        self.manifest = exporter.build(self.out)

    def tearDown(self):
        self.tmp.cleanup()

    def test_siete_zonas_con_sus_cuatro_capas_en_orden(self):
        self.assertEqual(list(self.manifest['zones']), [str(n) for n in range(1, 8)])
        for zid, zone in self.manifest['zones'].items():
            self.assertEqual([layer['name'] for layer in zone['layers']], list(rz.LAYER_ORDER), zid)

    def test_cada_capa_mide_lo_que_dice_y_apoya_en_la_base(self):
        for zid, zone in self.manifest['zones'].items():
            for layer in zone['layers']:
                w, h = Image.open(self.out / layer['file']).size
                self.assertEqual((w, h), (layer['w'], layer['h']), layer['file'])
                self.assertEqual((w, h), rz.LAYERS[layer['name']][:2], layer['file'])
                self.assertEqual(layer['y'] + layer['h'], self.manifest['base'], layer['file'])
                self.assertEqual(layer['speed'], rz.LAYERS[layer['name']][2], layer['file'])
        self.assertEqual(json.loads((self.out / 'zones.json').read_text()), self.manifest)

    def test_las_zonas_son_las_del_mapa(self):
        # Mismos nombres, jefes, oscuridad y número de puntos que `map.json`: la app reparte los capítulos con ellos
        mapa = json.loads((APP_IMAGES / 'map' / 'map.json').read_text())
        for zid, zone in self.manifest['zones'].items():
            ref = mapa['zones'][zid]
            self.assertEqual((zone['name'], zone['boss'], zone['darkness'], zone['points']),
                             (ref['name'], ref['boss'], ref['darkness'], len(ref['points'])), zid)

    def test_la_lejania_va_mas_lenta_que_lo_cercano(self):
        speeds = [rz.LAYERS[name][2] for name in rz.LAYER_ORDER]
        self.assertEqual(speeds, sorted(speeds))
        self.assertLess(speeds[-1], 1)                  # nada corre tanto como el tablero


class Contenido(unittest.TestCase):
    def test_el_cielo_cubre_todo_y_nunca_queda_un_hueco(self):
        # Lo que la app pinta detrás de la carrera con estas capas no deja ni un píxel transparente
        for n, layers in ZONES.items():
            self.assertEqual(layers['sky'].getextrema()[3], (255, 255), n)
            self.assertEqual(rz.compose(layers, 256).getextrema()[3], (255, 255), n)

    def test_nada_es_negro_puro(self):
        for n, layers in ZONES.items():
            for name, img in layers.items():
                dark = [p for p in img.getdata() if p[3] and max(p[:3]) < 10]
                self.assertEqual(dark, [], f'zona {n}, {name}')

    def test_cada_capa_tiene_algo(self):
        for n, layers in ZONES.items():
            for name, img in layers.items():
                self.assertIsNotNone(img.getbbox(), f'zona {n}, {name}')

    def test_la_oscuridad_sube_de_zona_en_zona(self):
        lum = [_luminance(rz.compose(ZONES[n], 256)) for n in range(1, 8)]
        for n in range(1, 7):
            self.assertGreater(lum[n - 1], lum[n], f'la zona {n + 1} no es más oscura que la {n}: {lum}')

    def test_la_oscuridad_sube_tambien_con_el_tono_de_cada_mundo(self):
        # En la app cada zona se ve con el tono del mundo de sus capítulos (más suave sobre el fondo de zona): la zona n + 1,
        # con su mundo más claro, sigue más oscura que la zona n con su mundo más oscuro (la niebla no aclara la sabana)
        worlds = preview.zone_worlds()
        lum = {n: [_luminance(preview.tinted(ZONES[n], w, 256)) for w in worlds[n]] for n in range(1, 8)}
        for n in range(1, 7):
            self.assertGreater(min(lum[n]), max(lum[n + 1]), f'zona {n} {worlds[n]} vs {n + 1} {worlds[n + 1]}: {lum}')

    def test_los_colores_son_los_de_su_zona_del_mapa(self):
        # La tierra del runner (lejanía y cerca) tiene el tono de su escena del mapa y no sale lavada (gris) a su lado
        for n, layers in ZONES.items():
            hue, sat = _hue_and_saturation(list(layers['far'].getdata()) + list(layers['near'].getdata()))
            ref_hue, ref_sat = _hue_and_saturation(Image.open(APP_IMAGES / 'map' / f'map-zone-{n}.png').convert('RGBA').getdata())
            self.assertLess(abs((hue - ref_hue + 180) % 360 - 180), 40, f'zona {n}: tono {hue:.0f} vs {ref_hue:.0f}')
            self.assertGreater(sat, 0.6 * ref_sat, f'zona {n}: saturación {sat:.2f} vs {ref_sat:.2f}')

    def test_en_las_zonas_oscuras_se_corre_sobre_una_franja_clara(self):
        # En el pantano y la guarida la bruma baja aclara lo que hay justo encima del tablero (donde corren el perrito y las
        # piezas) más que el resto del fondo
        for n in (6, 7):
            img = rz.compose(ZONES[n], 256)
            self.assertGreater(_luminance(img.crop((0, GROUND_Y - 24, 256, GROUND_Y))), _luminance(img) + 5, n)

    def test_la_pradera_no_tiene_montanas(self):
        # Ninguna masa ancha se levanta sobre la pradera: solo árboles sueltos. El detector sí ve los farallones del cañón.
        self.assertLess(_widest_mass(ZONES[2], ('far', 'near'), 24), 48)
        self.assertGreaterEqual(_widest_mass(ZONES[4], ('far', 'near'), 24), 48)
        # y su horizonte es llano: lo que pasa de 14 px sobre el suelo en la lejanía es estrecho (un árbol)
        self.assertLess(_widest_mass(ZONES[2], ('far',), 14), 20)


class SinCostura(unittest.TestCase):
    def test_el_borde_derecho_empalma_con_el_izquierdo(self):
        # Al repetir el tile, la última columna va pegada a la primera: ese salto no puede ser peor que el de dos columnas
        # vecinas cualesquiera de dentro (todo lo que toca un borde se dibuja también al otro lado)
        for n, layers in ZONES.items():
            for name, img in layers.items():
                w = img.size[0]
                inner = [_pair(img, x, x + 1) for x in range(w - 1)]
                alpha, color = _pair(img, w - 1, 0)
                self.assertLessEqual(alpha, max(a for a, _ in inner), f'zona {n}, {name}')
                self.assertLessEqual(color, max(c for _, c in inner), f'zona {n}, {name}')

    def test_el_cielo_empalma(self):
        for n, layers in ZONES.items():
            sky = layers['sky']
            w = sky.size[0]
            # el cielo solo varía con un periodo de 4 px (el punteado) salvo sus nubes, que son senos del tile
            self.assertLessEqual(_pair(sky, w - 1, 0)[1], max(_pair(sky, x, x + 1)[1] for x in range(w - 1)), n)

    def test_lo_que_toca_un_borde_aparece_al_otro_lado(self):
        img = rz.layer(32, 8)
        dot = Image.new('RGBA', (4, 2), (200, 100, 50, 255))
        rz._put(img, dot, 31, 8)                        # pie en x = 31: ocupa 29..32, se sale una columna
        self.assertEqual(img.getpixel((0, 7))[3], 255)
        self.assertEqual(img.getpixel((29, 7))[3], 255)
        self.assertEqual(img.getpixel((28, 7))[3], 0)

    def test_los_senos_del_relieve_se_repiten_cada_tile(self):
        for k in (1, 2, 3, 5, 7):
            self.assertAlmostEqual(rz.wsin(0, k, 0.4), rz.wsin(rz.TILE_W, k, 0.4))


if __name__ == '__main__':
    unittest.main()
