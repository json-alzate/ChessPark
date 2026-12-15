"""Pruebas del prototipo de Romeo-monstruo: contrato de la manada (celda, pies, animaciones) y lo que dice su ficha (pequeño y
derecho, con el pecho inflado, distinto del bolón de Nannukk, del huevo de Zack, del cojín de Kiana y del cuerpo largo de Tony; las
orejitas torcidas, una de punta y otra caída; las cejas y la barbita canosas; el collar rojo siempre; el salto con ganas pero sin
altura; el aullido con la cabeza atrás; el ladrido y su poder `brave`)."""
import unittest

from PIL import Image

import monster_kiana
import monster_nannukk
import monster_romeo
import monster_tony
import monster_zack
from monster_romeo import P

CONTRATO = {'run', 'jump', 'hurt', 'idle', 'happy'}
EXTRA = {'howl', 'bark', 'brave'}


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
    return [(name, f) for name, (fs, _fps) in monster_romeo.animations().items() for f in fs]


class MonsterRomeoTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.anims = monster_romeo.animations()

    def test_trae_las_animaciones_del_contrato_y_las_extra_de_su_ficha(self):
        self.assertEqual(set(self.anims), CONTRATO | EXTRA)
        sizes = {'run': 4, 'jump': 3, 'hurt': 2, 'idle': 2, 'happy': 2, 'howl': 3, 'bark': 2, 'brave': 2}
        for name, n in sizes.items():
            self.assertEqual(len(self.anims[name][0]), n, name)

    def test_todos_los_cuadros_miden_su_celda(self):
        for name, f in _frames():
            self.assertEqual(f.size, monster_romeo.META['cell'], name)

    def test_la_celda_es_de_su_talla(self):
        """Lienzo de 43×36: en el pack da 45×37 (alto 36, dentro de 34–36), el mayor de los pequeños."""
        self.assertEqual(monster_romeo.META['cell'], (43, 36))

    def test_el_retrato_mide_32_por_32(self):
        self.assertEqual(monster_romeo.portrait().size, (32, 32))

    def test_los_pies_quedan_en_la_ultima_fila_salvo_en_el_aire(self):
        _w, h = monster_romeo.META['cell']
        air = {('jump', 1), ('jump', 2), ('happy', 0)}
        for name, (fs, _fps) in self.anims.items():
            for i, f in enumerate(fs):
                bottom = f.getbbox()[3]
                if (name, i) in air:
                    self.assertLess(bottom, h, f'{name} {i}')
                else:
                    self.assertEqual(bottom, h, f'{name} {i}')

    def test_es_mas_pequeno_que_los_demas_hechos(self):
        """El mayor de los pequeños: más bajo que Tony (M), y bastante más que Kiana, Zack y Nannukk."""
        h = monster_romeo.META['cell'][1]
        for mod in (monster_tony, monster_kiana, monster_zack, monster_nannukk):
            self.assertLess(h, mod.animations()['idle'][0][0].size[1], mod.__name__)

    def test_es_derecho_y_no_alargado(self):
        """Pequeño y plantado: su caja es casi cuadrada (a diferencia de Tony y Kiana, que son largos)."""
        x0, y0, x1, y1 = self.anims['idle'][0][0].getbbox()
        self.assertLess((x1 - x0) / (y1 - y0), 1.15)

    def test_su_silueta_es_distinta_de_los_demas(self):
        mine = _shape(self.anims['run'][0][0])
        for mod in (monster_nannukk, monster_zack, monster_kiana, monster_tony):
            other = _shape(mod.animations()['run'][0][0])
            self.assertLess(len(mine & other) / len(mine | other), 0.8, mod.__name__)

    def test_el_collar_rojo_se_ve_en_todas_las_poses(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['collar']), 12, name)
            self.assertGreaterEqual(_count(f, P['tag']), 1, f'{name}: la chapita')
        self.assertGreaterEqual(_count(monster_romeo.portrait(), P['collar']), 8)

    def test_las_orejas_torcidas_una_de_punta_y_otra_caida(self):
        """La de punta asoma por encima de la cabeza y la caída cuelga por fuera, a la derecha de la cara."""
        for name, f in _frames():
            ear_in = _pixels(f, P['ear_in'])
            self.assertTrue(ear_in, f'{name}: el interior de la oreja de punta')
            darks = [x for x, _y in _pixels(f, P['coat_dark'])]
            self.assertGreater(max(darks), max(x for x, _y in ear_in) + 8, f'{name}: la oreja caída, a la derecha')

    def test_el_cuernito_asoma_por_encima_de_la_cabeza(self):
        """El cuernito torcido (crema) sobresale arriba en todas las poses: no es una mancha dentro de la coronilla."""
        for name, f in _frames():
            top = f.getbbox()[1]
            self.assertTrue(any(y <= top + 5 for _x, y in _pixels(f, P['cream'])), name)

    def test_no_se_lee_como_perro_cuerno_en_espiral_barba_ancha_y_borla(self):
        """Pulido de la noche 2: el cuernito es grande y anillado (crema con vueltas de sombra que asoman por arriba), la barba
        canosa va de mejilla a mejilla (no un morro estrecho) y la cola acaba en una borla canosa (no una cola de perro)."""
        for name, f in _frames():
            top = f.getbbox()[1]
            self.assertGreaterEqual(sum(1 for _x, y in _pixels(f, P['cream_shade']) if y <= top + 6), 4, f'{name}: espiral')
            self.assertTrue(any(x < 12 for x, _y in _pixels(f, P['grey'])), f'{name}: la borla de la cola')
        for f in self.anims['idle'][0]:
            beard = [x for x, y in _pixels(f, P['grey']) if y >= 20]
            self.assertGreaterEqual(max(beard) - min(x for x in beard if x > 12), 12, 'la barba, de mejilla a mejilla')

    def test_cejas_y_barbita_canosas(self):
        for name in ('idle', 'run', 'bark'):
            for f in self.anims[name][0]:
                self.assertGreaterEqual(_count(f, P['grey']), 20, name)

    def test_salta_con_ganas_pero_sin_altura(self):
        """Sube poco (el cuerpo como mucho 3 px), pero recoge los pies."""
        ground = self.anims['idle'][0][0].getbbox()
        up = self.anims['jump'][0][1].getbbox()
        self.assertLessEqual(ground[1] - up[1], 4)
        self.assertLess(up[3], ground[3])

    def test_aulla_con_la_boca_al_cielo_y_suelta_ondas(self):
        idle_mouth = _top_of(self.anims['idle'][0][0], P['mouth'])
        howl = self.anims['howl'][0]
        for f in howl:
            self.assertLess(_top_of(f, P['mouth']), idle_mouth - 4)
            self.assertGreaterEqual(_count(f, P['mouth']), 10)          # la «O» se ve (la oreja caída no la tapa)
        self.assertTrue(all(_count(f, P['wave']) > 0 for f in howl[1:]))

    def test_ladra_con_la_boca_abierta_y_las_rayitas(self):
        a, b = self.anims['bark'][0]
        self.assertGreater(_count(b, P['mouth']), _count(a, P['mouth']))
        self.assertGreater(_count(b, P['sound']), 4)
        self.assertEqual(_count(a, P['sound']), 0)

    def test_su_poder_infla_el_pecho_y_brilla(self):
        idle = self.anims['idle'][0][0]
        for f in self.anims['brave'][0]:
            self.assertGreater(_count(f, P['chest']), _count(idle, P['chest']))
            self.assertGreater(_count(f, P['star']), 8)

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

    def test_sin_negro_puro(self):
        for name, f in _frames() + [('retrato', monster_romeo.portrait())]:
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
        b = monster_romeo.animations()
        for name, (fs, _fps) in self.anims.items():
            for f, g in zip(fs, b[name][0]):
                self.assertEqual(f.tobytes(), g.tobytes(), name)
        self.assertEqual(monster_romeo.portrait().tobytes(), monster_romeo.portrait().tobytes())


if __name__ == '__main__':
    unittest.main()
