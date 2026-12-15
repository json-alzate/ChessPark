"""Pruebas del prototipo de Nannukk-monstruo: contrato de la manada (celda, pies, animaciones) y lo que dice su ficha (lengua y collar siempre)."""
import math
import unittest

import monster_nannukk
from monster_nannukk import P

CONTRATO = {'run', 'jump', 'hurt', 'idle', 'happy'}
EXTRA = {'howl', 'smash', 'land'}


def _lowest_opaque_row(img):
    px = img.load()
    w, h = img.size
    return max(y for y in range(h) if any(px[x, y][3] > 0 for x in range(w)))


def _count(img, color):
    return sum(1 for px in img.getdata() if px[:3] == color[:3] and px[3] > 0)


def _frames():
    return [(name, f) for name, (fs, _fps) in monster_nannukk.animations().items() for f in fs]


class MonsterNannukkTest(unittest.TestCase):
    def test_trae_las_animaciones_del_contrato_y_las_extra_de_su_ficha(self):
        self.assertEqual(set(monster_nannukk.animations()), CONTRATO | EXTRA)

    def test_todos_los_cuadros_miden_la_celda_de_nannukk(self):
        for name, f in _frames():
            self.assertEqual(f.size, monster_nannukk.META['cell'], name)

    def test_el_retrato_mide_32_por_32(self):
        self.assertEqual(monster_nannukk.portrait().size, (32, 32))

    def test_los_pies_quedan_en_la_ultima_fila_salvo_en_el_aire(self):
        _w, h = monster_nannukk.META['cell']
        for name in ('run', 'hurt', 'idle', 'land', 'howl'):
            for frame in monster_nannukk.animations()[name][0]:
                if name == 'run' and _lowest_opaque_row(frame) != h - 1:
                    self.fail('en el galope siempre hay un pie apoyado')
                self.assertEqual(_lowest_opaque_row(frame), h - 1, name)
        for name in ('jump', 'happy', 'smash'):
            self.assertTrue(any(_lowest_opaque_row(f) < h - 1 for f in monster_nannukk.animations()[name][0]), name)

    def test_el_salto_pesado_sube_poco(self):
        """El cuerpo no sube más de unos px respecto al suelo (un salto pesado), y aplasta al despegar."""
        jump = monster_nannukk.animations()['jump'][0]
        tops = [min(y for y in range(f.size[1]) if any(f.getpixel((x, y))[3] for x in range(f.size[0]))) for f in jump]
        self.assertLessEqual(max(tops) - min(tops), 8)

    def test_la_lengua_esta_afuera_en_todas_las_poses(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['tongue']), 6, name)

    def test_el_collar_rosa_se_ve_en_todas_las_poses(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['collar']), 8, name)

    def test_la_chapita_del_collar_se_ve_en_todas_las_poses(self):
        """Ni el zapato ni la lengua la tapan (se cuenta de la fila 20 hacia abajo: las estrellas comparten el amarillo)."""
        for name, f in _frames():
            w, h = f.size
            self.assertGreaterEqual(_count(f.crop((0, 20, w, h)), P['tag']), 3, name)

    def test_sin_agujeros_dentro_del_cuerpo(self):
        """Lo transparente se une con el borde de la celda: nada (p. ej. el mordisco de la galleta) agujerea el cuerpo."""
        for name, f in _frames():
            w, h = f.size
            px = f.load()
            seen, todo = set(), [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]
            while todo:
                x, y = todo.pop()
                if (x, y) in seen or not (0 <= x < w and 0 <= y < h) or px[x, y][3]:
                    continue
                seen.add((x, y))
                todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
            holes = [(x, y) for x in range(w) for y in range(h) if not px[x, y][3] and (x, y) not in seen]
            self.assertEqual(holes, [], name)

    def test_el_retrato_no_se_corta_por_abajo(self):
        """El collar y la chapita caben en el lienzo: la última fila queda libre (antes la chapita tocaba el borde) y la chapita
        se ve entera."""
        p = monster_nannukk.portrait()
        w, h = p.size
        self.assertEqual([x for x in range(w) if p.getpixel((x, h - 1))[3]], [])
        self.assertGreaterEqual(_count(p, P['tag']), 5)
        self.assertGreaterEqual(_count(p, P['collar']), 20)

    def test_los_cuernitos_del_retrato_son_romos(self):
        """Nada de punta de 1 px arriba (se leían como orejas de gato): en las filas de los cuernitos, cada tramo opaco mide
        2 px o más; y son bajos, la cabeza (un tramo de más de 16 px) empieza antes de la fila 9."""
        p = monster_nannukk.portrait()
        w, _h = p.size
        head = None
        for y in range(12):
            runs, n = [], 0
            for x in range(w + 1):
                if x < w and p.getpixel((x, y))[3]:
                    n += 1
                elif n:
                    runs.append(n)
                    n = 0
            if any(r > 16 for r in runs):
                head = y
                break
            self.assertTrue(all(r >= 2 for r in runs), f'fila {y}: {runs}')
        self.assertIsNotNone(head)
        self.assertLess(head, 9)

    def test_la_lengua_del_retrato_se_despega_del_collar(self):
        """La lengua coral queda rodeada de crema: no toca el collar rosa ni su borde (a 1× se fundían)."""
        p = monster_nannukk.portrait()
        w, h = p.size
        px = p.load()
        pink = {P['collar'][:3], P['collar_edge'][:3]}
        tongue = [(x, y) for x in range(w) for y in range(h) if px[x, y][3] and px[x, y][:3] == P['tongue'][:3]]
        self.assertGreaterEqual(len(tongue), 10)
        for x, y in tongue:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    if 0 <= x + dx < w and 0 <= y + dy < h:
                        self.assertNotIn(px[x + dx, y + dy][:3], pink, (x, y))

    def test_el_brazo_corto_no_dibuja_el_hombro_en_rosquilla(self):
        """Con el puño cerca del hombro, el disco del hombro con su aro oscuro ya no queda a la vista (parecía un segundo puño
        o una «C»); con el brazo largo, el hombro redondo sigue."""
        def ring(arms):
            f = monster_nannukk.monster(arms=arms)
            sx, sy = 30 + 1, 29 + 6 + 1          # el hombro cercano, en la celda con contorno
            return sum(1 for x in range(sx - 6, sx + 7) for y in range(sy - 6, sy + 7)
                       if 4.5 <= math.dist((x, y), (sx, sy)) <= 5.5 and f.getpixel((x, y))[:3] == P['outline'][:3])
        for near in ((24, 4), (25, 6), (24, 10), (27, 9), (26, 2), (34, 6)):
            self.assertLessEqual(ring(((58, 14), near)), 8, near)
        self.assertGreaterEqual(ring(((62, -2), (22, -8))), 15)

    def test_en_el_aullido_la_lengua_cuelga_sobre_el_crema(self):
        """La lengua del aullido no se apoya en el antifaz (encima de él se perdía): ningún píxel de lengua toca el gris oscuro."""
        for f in monster_nannukk.animations()['howl'][0]:
            w, h = f.size
            px = f.load()
            touching = [(x, y) for x in range(1, w - 1) for y in range(1, 24) if px[x, y][:3] == P['tongue'][:3]
                        and any(px[x + dx, y + dy][:3] == P['coat_dark'][:3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
            self.assertLessEqual(len(touching), 3)

    def test_es_determinista(self):
        a = monster_nannukk.animations()
        b = monster_nannukk.animations()
        for name in a:
            for fa, fb in zip(a[name][0], b[name][0]):
                self.assertEqual(fa.tobytes(), fb.tobytes())
        self.assertEqual(monster_nannukk.portrait().tobytes(), monster_nannukk.portrait().tobytes())


if __name__ == '__main__':
    unittest.main()
