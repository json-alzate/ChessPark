"""Pruebas del prototipo de Kiana-monstruo: contrato de la manada (celda, pies, animaciones) y lo que dice su ficha (el cuerpo de
cojín ancho y bajo, distinto del huevo alto de Zack; el collar rosa antiguo siempre; los ojos ámbar; el salto que rebota; el
aullido con el frente levantado; su poder `dig`, que desentierra una galleta; y `sleep`, echada y con la «z»)."""
import unittest

import monster_kiana
import monster_zack
from monster_kiana import P

CONTRATO = {'run', 'jump', 'hurt', 'idle', 'happy'}
EXTRA = {'howl', 'dig', 'sleep'}


def _rows(img):
    px = img.load()
    w, h = img.size
    return [y for y in range(h) if any(px[x, y][3] > 0 for x in range(w))]


def _count(img, color):
    return sum(1 for px in img.getdata() if px[:3] == color[:3] and px[3] > 0)


def _top_of(img, color):
    w, h = img.size
    px = img.load()
    return min(y for y in range(h) for x in range(w) if px[x, y][3] and px[x, y][:3] == color[:3])


def _iou(a, b):
    sa = {i for i, px in enumerate(a.getdata()) if px[3]}
    sb = {i for i, px in enumerate(b.getdata()) if px[3]}
    return len(sa & sb) / len(sa | sb)


def _body_box(img):
    """Caja del cuerpo (lo de color pelaje: cobrizo, su sombra y la barriga), sin cuernos, cola ni efectos."""
    w, h = img.size
    px = img.load()
    keys = {P['coat'][:3], P['coat_dark'][:3], P['white'][:3]}
    pts = [(x, y) for y in range(h) for x in range(w) if px[x, y][3] and px[x, y][:3] in keys]
    xs, ys = [x for x, _y in pts], [y for _x, y in pts]
    return min(xs), min(ys), max(xs), max(ys)


def _frames():
    return [(name, f) for name, (fs, _fps) in monster_kiana.animations().items() for f in fs]


class MonsterKianaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.anims = monster_kiana.animations()

    def test_trae_las_animaciones_del_contrato_y_las_extra_de_su_ficha(self):
        self.assertEqual(set(self.anims), CONTRATO | EXTRA)
        self.assertEqual(len(self.anims['howl'][0]), 3)
        self.assertEqual(len(self.anims['dig'][0]), 2)
        self.assertEqual(len(self.anims['sleep'][0]), 2)

    def test_todos_los_cuadros_miden_su_celda(self):
        for name, f in _frames():
            self.assertEqual(f.size, monster_kiana.META['cell'], name)

    def test_la_celda_es_la_de_la_kiana_perra(self):
        """Lienzo de 56×46: en el pack da 58×47, como la Kiana perra (talla L, alto 46 dentro de 44–48)."""
        self.assertEqual(monster_kiana.META['cell'], (56, 46))

    def test_el_retrato_mide_32_por_32(self):
        self.assertEqual(monster_kiana.portrait().size, (32, 32))

    def test_los_pies_quedan_en_la_ultima_fila_salvo_en_el_aire(self):
        _w, h = monster_kiana.META['cell']
        for name in ('run', 'hurt', 'idle', 'howl', 'dig', 'sleep'):
            for frame in self.anims[name][0]:
                self.assertEqual(max(_rows(frame)), h - 1, name)
        for name in ('jump', 'happy'):
            self.assertTrue(any(max(_rows(f)) < h - 1 for f in self.anims[name][0]), name)

    def test_es_un_cojin_ancho_y_bajo(self):
        """Su exageración: el cuerpo es mucho más ancho que alto (≥ 1,4 veces), al revés que el huevo alto de Zack."""
        x0, y0, x1, y1 = _body_box(self.anims['idle'][0][0])
        self.assertGreaterEqual((x1 - x0 + 1) / (y1 - y0 + 1), 1.4)

    def test_se_distingue_de_zack_que_es_de_su_talla(self):
        """Misma celda que Zack, pero más baja y más ancha: en `idle`, el contenido de Kiana es más ancho y menos alto."""
        k = self.anims['idle'][0][0].getbbox()
        z = monster_zack.animations()['idle'][0][0].getbbox()
        self.assertGreater(k[2] - k[0], z[2] - z[0] + 6)
        self.assertLess(k[3] - k[1], z[3] - z[1])

    def test_el_collar_rosa_antiguo_se_ve_en_todas_las_poses(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['collar']), 40, name)   # al cuello y entero (r2: la galleta ya no lo tapa)
        self.assertGreaterEqual(_count(monster_kiana.portrait(), P['collar']), 8)

    def test_las_tachuelas_del_collar_se_ven(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['tag']), 1, name)

    def test_los_ojos_ambar_se_ven_con_los_ojos_abiertos(self):
        for name in ('run', 'jump', 'idle'):
            for f in self.anims[name][0]:
                self.assertGreaterEqual(_count(f, P['iris']), 6, name)
        self.assertGreaterEqual(_count(self.anims['dig'][0][0], P['iris']), 6)
        self.assertGreaterEqual(_count(monster_kiana.portrait(), P['iris']), 6)

    def test_el_salto_rebota(self):
        """Se aplasta antes de saltar (más ancha y más baja que quieta) y en el pico los pies suben ≥ 6 px."""
        _w, h = monster_kiana.META['cell']
        jump = self.anims['jump'][0]
        idle = self.anims['idle'][0][0]
        a, b = _body_box(jump[0]), _body_box(idle)
        self.assertGreater(a[2] - a[0], b[2] - b[0])
        self.assertGreater(a[1], b[1])
        self.assertGreaterEqual(max(h - 1 - max(_rows(f)) for f in jump), 6)

    def test_aulla_con_el_frente_levantado_y_suelta_ondas(self):
        """En `howl` la boca está más arriba que en `idle` (mira al cielo) y salen las ondas."""
        idle_mouth = _top_of(self.anims['idle'][0][0], P['mouth'])
        howl = self.anims['howl'][0]
        for f in howl:
            self.assertLess(_top_of(f, P['mouth']), idle_mouth - 4)
        self.assertTrue(all(_count(f, P['wave']) > 0 for f in howl[1:]))

    def test_su_poder_escarba_y_desentierra_una_galleta(self):
        dig = self.anims['dig'][0]
        for f in dig:
            self.assertGreaterEqual(_count(f, P['debris']), 8)
            self.assertGreaterEqual(_count(f, P['dirt']), 10)
        self.assertEqual(_count(dig[0], P['crumb_light']), 0)
        self.assertGreaterEqual(_count(dig[1], P['crumb_light']), 20)

    def test_duerme_echada_con_la_z(self):
        """En `sleep` queda más baja que quieta (echada), con los ojos cerrados (sin ámbar) y la «z» del sueño."""
        idle_top = self.anims['idle'][0][0].getbbox()[1]
        for f in self.anims['sleep'][0]:
            self.assertGreater(_body_box(f)[1], _body_box(self.anims['idle'][0][0])[1])
            self.assertEqual(_count(f, P['iris']), 0)
            self.assertGreater(_count(f, P['zzz']), 4)
        self.assertLessEqual(idle_top, self.anims['sleep'][0][0].getbbox()[1] + 8)

    def test_la_carrera_mueve_la_silueta(self):
        """Corre ligera y rebota: el cojín sube, se aplasta y se estira (solape entre cuadros seguidos < 0,85)."""
        run = self.anims['run'][0]
        for i in range(len(run)):
            self.assertLess(_iou(run[i], run[(i + 1) % len(run)]), 0.85, i)

    def test_nada_toca_el_borde_de_arriba_ni_los_lados(self):
        for name, f in _frames():
            w, h = f.size
            px = f.load()
            self.assertFalse(any(px[x, 0][3] for x in range(w)), f'{name}: fila 0')
            self.assertFalse(any(px[0, y][3] or px[w - 1, y][3] for y in range(h)), f'{name}: columna del borde')

    def test_sin_negro_puro(self):
        for name, f in _frames():
            self.assertNotIn((0, 0, 0), {px[:3] for px in f.getdata() if px[3]}, name)

    def test_sin_agujeros_dentro_del_cuerpo(self):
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

    def test_es_determinista(self):
        b = monster_kiana.animations()
        for name in self.anims:
            for fa, fb in zip(self.anims[name][0], b[name][0]):
                self.assertEqual(fa.tobytes(), fb.tobytes())
        self.assertEqual(monster_kiana.portrait().tobytes(), monster_kiana.portrait().tobytes())


if __name__ == '__main__':
    unittest.main()
