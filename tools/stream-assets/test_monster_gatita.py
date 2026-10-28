"""Pruebas del prototipo de NG-monstruo (la gatita): contrato de la manada (celda, pies, animaciones) y lo que dice su ficha (la más
pequeña de todas; ya no es una gata: dos piecitos con zapatillas, sin hocico ni orejas de gato; **la cola en signo de
interrogación «?»** con su gancho arriba y su puntito abajo; los dos cuernitos; el collar morado siempre; el maullido largo con
la cabeza atrás; `flip` (su poder: la voltereta) y `curious`)."""
import unittest

from PIL import Image

import monster_choco
import monster_gatita
import monster_kiana
import monster_luna
import monster_maryluna
import monster_nannukk
import monster_romeo
import monster_tony
import monster_tormenta
import monster_zack
from monster_gatita import P

CONTRATO = {'run', 'jump', 'hurt', 'idle', 'happy'}
EXTRA = {'howl', 'flip', 'curious'}
OTROS = (monster_nannukk, monster_zack, monster_kiana, monster_tony, monster_romeo, monster_maryluna, monster_tormenta,
         monster_choco, monster_luna)
AIR = {('jump', 1), ('jump', 2), ('happy', 0), ('flip', 0), ('flip', 1)}


def _count(img, color):
    return sum(1 for px in img.getdata() if px[:3] == color[:3] and px[3] > 0)


def _pixels(img, color):
    w, h = img.size
    px = img.load()
    return [(x, y) for y in range(h) for x in range(w) if px[x, y][3] and px[x, y][:3] == color[:3]]


def _top_of(img, color):
    return min(y for _x, y in _pixels(img, color))


def _iou(a, b):
    sa = {i for i, px in enumerate(a.getdata()) if px[3]}
    sb = {i for i, px in enumerate(b.getdata()) if px[3]}
    return len(sa & sb) / len(sa | sb)


def _shape(img, n=24):
    """La silueta recortada a su caja y llevada a n×n: compara la forma sin importar la talla."""
    alpha = img.crop(img.getbbox()).split()[3].point(lambda a: 255 if a else 0).resize((n, n), Image.NEAREST)
    return {i for i, v in enumerate(alpha.getdata()) if v}


def _frames():
    return [(name, f) for name, (fs, _fps) in monster_gatita.animations().items() for f in fs]


def _head_x(img):
    """El centro de la cabeza en x: el medio de los anillos de los dos cuernitos."""
    xs = [x for x, _y in _pixels(img, P['horn_ring'])]
    return sum(xs) / len(xs)


class MonsterGatitaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.anims = monster_gatita.animations()

    def test_trae_las_animaciones_del_contrato_y_las_extra_de_su_ficha(self):
        self.assertEqual(set(self.anims), CONTRATO | EXTRA)
        sizes = {'run': 4, 'jump': 3, 'hurt': 2, 'idle': 2, 'happy': 2, 'howl': 3, 'flip': 2, 'curious': 2}
        for name, n in sizes.items():
            self.assertEqual(len(self.anims[name][0]), n, name)

    def test_todos_los_cuadros_miden_su_celda(self):
        for name, f in _frames():
            self.assertEqual(f.size, monster_gatita.META['cell'], name)

    def test_la_celda_es_de_su_talla(self):
        """Lienzo de 31×26: en el pack da 35×29 (alto 28, dentro de 27–30), la celda de la gatita original."""
        self.assertEqual(monster_gatita.META['cell'], (33, 28))

    def test_el_retrato_mide_32_por_32(self):
        self.assertEqual(monster_gatita.portrait().size, (32, 32))

    def test_los_pies_quedan_en_la_ultima_fila_salvo_en_el_aire(self):
        _w, h = monster_gatita.META['cell']
        for name, (fs, _fps) in self.anims.items():
            for i, f in enumerate(fs):
                bottom = f.getbbox()[3]
                if (name, i) in AIR:
                    self.assertLess(bottom, h, f'{name} {i}')
                else:
                    self.assertEqual(bottom, h, f'{name} {i}')

    def test_es_la_mas_pequena_de_la_manada(self):
        h = monster_gatita.META['cell'][1]
        for mod in OTROS:
            self.assertLess(h, mod.animations()['idle'][0][0].size[1], mod.__name__)

    def test_su_silueta_es_distinta_de_los_demas(self):
        for anim in ('run', 'idle'):
            mine = _shape(self.anims[anim][0][0])
            for mod in OTROS:
                other = _shape(mod.animations()[anim][0][0])
                self.assertLess(len(mine & other) / len(mine | other), 0.75, f'{anim} {mod.__name__}')

    def test_el_collar_morado_se_ve_en_todas_las_poses(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['collar']), 10, name)
            self.assertGreaterEqual(_count(f, P['tag']), 1, f'{name}: la argolla')
        self.assertGreaterEqual(_count(monster_gatita.portrait(), P['collar']), 8)

    def test_el_collar_va_al_cuello_bajo_los_ojos(self):
        for name in ('run', 'idle', 'curious'):
            for f in self.anims[name][0]:
                self.assertGreater(_top_of(f, P['collar']), _top_of(f, P['iris']) + 3, name)

    def test_la_cola_es_un_signo_de_interrogacion(self):
        """La cola «?» va detrás (a la izquierda de la cabeza) y de pie se lee de arriba abajo: el gancho (con el hueco dentro),
        el palito, un anillo oscuro y el puntito melocotón abajo, a la altura del cuerpo."""
        for name in ('run', 'idle', 'jump', 'hurt', 'happy', 'howl', 'curious'):
            for f in self.anims[name][0]:
                tail = [(x, y) for x, y in _pixels(f, P['tail']) if x < 12]
                dot = [(x, y) for x, y in _pixels(f, P['tail_dot']) if x < 12]
                self.assertGreaterEqual(len(tail), 25, name)
                self.assertGreaterEqual(len(dot), 6, name)
                self.assertLess(max(x for x, _y in tail), _head_x(f) - 6, name)
                top = min(y for _x, y in tail)
                self.assertGreaterEqual(min(y for _x, y in dot) - top, 12, f'{name}: el palito es largo')
                # el hueco del gancho: un píxel transparente con cola por arriba, a la izquierda y a la derecha
                px = f.load()
                hole = any(not px[x, y][3] and any(px[x, yy][:3] == P['tail'][:3] for yy in range(top, y))
                           and any(px[xx, y][:3] in (P['tail'][:3], P['tail_ring'][:3]) for xx in range(x - 4, x))
                           and any(px[xx, y][:3] in (P['tail'][:3], P['tail_ring'][:3]) for xx in range(x + 1, x + 5))
                           for x in range(1, 14) for y in range(top + 2, top + 5))
                self.assertTrue(hole, f'{name}: el gancho de la «?» está abierto')

    def test_la_cola_es_mas_alta_cuando_tiene_curiosidad(self):
        def top(f):
            return min(y for x, y in _pixels(f, P['tail']) if x < 12)
        dot = lambda f: min(y for x, y in _pixels(f, P['tail_dot']) if x < 12)
        idle, curious = self.anims['idle'][0][0], self.anims['curious'][0][0]
        self.assertGreater(dot(curious) - top(curious), dot(idle) - top(idle))

    def test_los_cuernitos_asoman_por_encima_de_la_cabeza(self):
        for name, f in _frames():
            if name == 'flip':
                continue
            self.assertGreaterEqual(_count(f, P['horn_ring']), 4, name)
            ring_top = _top_of(f, P['horn_ring'])
            self.assertTrue(any(y < ring_top - 2 for _x, y in _pixels(f, P['cream'])), name)

    def test_los_cuernitos_son_dos_nudos_separados(self):
        for name, f in _frames() + [('retrato', monster_gatita.portrait())]:
            xs = sorted({x for x, _y in _pixels(f, P['horn_ring'])})
            gaps = [b - a - 1 for a, b in zip(xs, xs[1:])]
            self.assertGreaterEqual(max(gaps), 1, name)

    def test_ojos_grandes_color_miel(self):
        for name in ('run', 'idle', 'jump', 'curious'):
            for f in self.anims[name][0]:
                self.assertGreaterEqual(_count(f, P['iris']), 12, name)
        self.assertGreaterEqual(_count(monster_gatita.portrait(), P['iris']), 12)

    def test_sin_dientes_afilados(self):
        """Amable: el blanco `tooth` solo es el brillo de los cuernitos (nada de colmillos en la boca)."""
        for name, f in _frames():
            mouth = set(_pixels(f, P['mouth']))
            near = [p for p in _pixels(f, P['tooth']) if any((p[0] + dx, p[1] + dy) in mouth for dx in (-1, 0, 1) for dy in (-1, 0, 1))]
            self.assertEqual(near, [], name)

    def test_maulla_con_la_boca_al_cielo_y_suelta_ondas(self):
        idle_mouth = _top_of(self.anims['idle'][0][0], P['mouth'])
        howl = self.anims['howl'][0]
        for f in howl:
            self.assertLess(_top_of(f, P['mouth']), idle_mouth - 4)
            self.assertGreaterEqual(_count(f, P['mouth']), 8)
        self.assertTrue(all(_count(f, P['wave']) > 0 for f in howl[1:]))

    def test_al_maullar_echa_la_cabeza_atras(self):
        idle = self.anims['idle'][0][0]
        for f in self.anims['howl'][0][1:]:
            self.assertLessEqual(_head_x(f), _head_x(idle) - 2)
            self.assertLessEqual(_top_of(f, P['horn_ring']), _top_of(idle, P['horn_ring']) - 2)

    def test_la_voltereta_gira_en_el_aire(self):
        """`flip`: dos cuadros girados (la cola «?» y la cabeza cambian de sitio) y siempre en el aire."""
        a, b = self.anims['flip'][0]
        idle = self.anims['idle'][0][0]
        self.assertLess(_iou(a, b), 0.7)
        self.assertLess(_iou(a, idle), 0.6)
        tail_b = _pixels(b, P['tail'])
        self.assertGreater(sum(x for x, _y in tail_b) / len(tail_b), _head_x(idle))

    def test_la_voltereta_es_una_bolita_girada_sin_ensuciar(self):
        """`flip` es la bolita dibujada (no el cuadro entero girado): la cara de frente con sus ojos miel, los dos cuernitos, el
        collar y la cola «?» enroscada; el segundo cuadro es la misma bolita girada 180° exactos (los mismos píxeles de cada
        color, sin remuestreo) con la cola al otro lado."""
        a, b = self.anims['flip'][0]
        for f in (a, b):
            self.assertGreaterEqual(_count(f, P['iris']), 12)
            self.assertGreaterEqual(_count(f, P['horn_ring']), 4)
            self.assertGreaterEqual(_count(f, P['tail']), 25)
        for key in ('iris', 'pupil', 'collar', 'tag', 'tail', 'tail_dot', 'coat', 'peach', 'gray', 'cream', 'mouth'):
            self.assertEqual(_count(a, P[key]), _count(b, P[key]), key)
        mid = lambda f, key: sum(x for x, _y in _pixels(f, P[key])) / len(_pixels(f, P[key]))
        self.assertLess(mid(a, 'tail'), mid(a, 'iris') - 4)
        self.assertGreater(mid(b, 'tail'), mid(b, 'iris') + 4)

    def test_la_boca_se_lee_entera(self):
        """Nada (ni el hombro ni la manopla) tapa la sonrisita: al menos 3 px de boca."""
        for name in ('idle', 'run', 'curious', 'jump', 'happy', 'flip'):
            for i, f in enumerate(self.anims[name][0]):
                self.assertGreaterEqual(_count(f, P['mouth']), 3, f'{name} {i}')

    def test_sin_cunas_oscuras(self):
        """`_seal` solo rellena con contorno los huequitos de ≤ 4 px; los grandes, con el lomo (`coat_shade`). En los cuadros no
        queda ningún bloque de 3×3 de contorno (una cuña negra a 1×)."""
        im = Image.new('RGBA', (12, 7), (0, 0, 0, 0))
        for x in range(12):
            for y in range(7):
                if x in (0, 5, 6, 11) or y in (0, 6):
                    im.putpixel((x, y), P['coat'])
        for y in range(1, 6):
            for x in (1, 2, 3, 4):
                if (x, y) not in ((1, 1), (1, 2), (2, 1), (2, 2)):
                    im.putpixel((x, y), P['coat'])
        out = monster_gatita._seal(im)
        self.assertEqual(out.getpixel((1, 1))[:3], P['outline'][:3])                 # el huequito de 4 px: contorno
        self.assertEqual(out.getpixel((8, 3))[:3], P['coat_shade'][:3])              # el bolsillo de 20 px: el lomo
        for name, f in _frames() + [('retrato', monster_gatita.portrait())]:
            w, h = f.size
            px = f.load()
            dark = lambda x, y: px[x, y][3] and px[x, y][:3] == P['outline'][:3]
            block = [(x, y) for x in range(w - 2) for y in range(h - 2) if all(dark(x + i, y + j) for i in range(3) for j in range(3))]
            self.assertEqual(block, [], name)

    def test_su_silueta_es_distinta_tambien_al_saltar_alegrarse_y_doler(self):
        """Cada cuadro de `happy`, `jump` y `hurt` contra el mismo cuadro de los demás (24×24 normalizada): < 0,75."""
        for anim in ('happy', 'jump', 'hurt'):
            for i, f in enumerate(self.anims[anim][0]):
                mine = _shape(f)
                for mod in OTROS:
                    fs = mod.animations()[anim][0]
                    other = _shape(fs[min(i, len(fs) - 1)])
                    self.assertLess(len(mine & other) / len(mine | other), 0.75, f'{anim} {i} {mod.__name__}')

    def test_salta_alto(self):
        """La que mejor salta: en lo alto del salto, los pies quedan al menos 4 px sobre el suelo."""
        h = monster_gatita.META['cell'][1]
        self.assertLessEqual(self.anims['jump'][0][1].getbbox()[3], h - 4)

    def test_curiosa_inclina_la_cabeza(self):
        """`curious`: los cuernitos a distinta altura, a un lado y al otro."""
        for f, sign in zip(self.anims['curious'][0], (1, -1)):
            ring = _pixels(f, P['horn_ring'])
            mid = _head_x(f)
            left = min(y for x, y in ring if x < mid)
            right = min(y for x, y in ring if x > mid)
            self.assertEqual((left - right) // abs(left - right), sign)

    def test_la_carrera_mueve_la_silueta(self):
        run = self.anims['run'][0]
        for i in range(len(run)):
            self.assertLess(_iou(run[i], run[(i + 1) % len(run)]), 0.9, i)

    def test_nada_toca_el_borde_de_arriba_ni_los_lados(self):
        for name, f in _frames():
            w, h = f.size
            px = f.load()
            self.assertFalse(any(px[x, 0][3] for x in range(w)), f'{name}: fila 0')
            self.assertFalse(any(px[0, y][3] or px[w - 1, y][3] for y in range(h)), f'{name}: columna del borde')

    def test_el_retrato_no_se_corta_arriba(self):
        self.assertGreaterEqual(monster_gatita.portrait().getbbox()[1], 1)

    def test_el_collar_del_retrato_va_en_arco_bajo_la_barbilla(self):
        f = monster_gatita.portrait()
        pts = _pixels(f, P['collar'])
        self.assertLess(max(y for _x, y in pts), f.size[1] - 3)
        xs = sorted({x for x, _y in pts})
        edge = min(y for x, y in pts if x in (xs[0], xs[-1]))
        mid = max(y for x, y in pts if abs(x - (xs[0] + xs[-1]) / 2) <= 1)
        self.assertGreater(mid, edge + 1)

    def test_sin_negro_puro(self):
        for name, f in _frames() + [('retrato', monster_gatita.portrait())]:
            self.assertNotIn((0, 0, 0), {px[:3] for px in f.getdata() if px[3]}, name)

    def test_sin_agujeros_dentro_del_cuerpo(self):
        for name, f in _frames() + [('retrato', monster_gatita.portrait())]:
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

    def test_la_mitad_de_abajo_tiene_piernas_y_zapatillas(self):
        h = monster_gatita.META['cell'][1]
        for name in ('idle', 'run'):
            for f in self.anims[name][0]:
                low = [(x, y) for x, y in _pixels(f, P['leg']) + _pixels(f, P['leg_far']) if y >= h - 6]
                self.assertGreaterEqual(len(low), 8, name)
                shoes = [p for p in _pixels(f, P['cream']) + _pixels(f, P['cream_shade']) if p[1] >= h - 6]
                self.assertGreaterEqual(len(shoes), 6, name)

    def test_es_determinista(self):
        b = monster_gatita.animations()
        for name, (fs, _fps) in self.anims.items():
            for f, g in zip(fs, b[name][0]):
                self.assertEqual(f.tobytes(), g.tobytes(), name)
        self.assertEqual(monster_gatita.portrait().tobytes(), monster_gatita.portrait().tobytes())


if __name__ == '__main__':
    unittest.main()
