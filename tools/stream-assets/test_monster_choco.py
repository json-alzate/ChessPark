"""Pruebas del prototipo de Chocolate-monstruo: contrato de la manada (celda, pies, animaciones) y lo que dice su ficha (el más
expresivo: ojos saltones con pupilas chiquitas que se escapan a un lado, cejas gordas que suben y bajan, la lengua de lado; las
orejas-cinta con su pompón, los cuernitos con anillo oscuro; el collar verde con franja naranja siempre; talla M como el Choco perro;
silueta distinta de los demás monstruos; el aullido con la «O» al cielo; su `dash` y su `stare`)."""
import unittest

from PIL import Image

import monster_choco
import monster_kiana
import monster_maryluna
import monster_nannukk
import monster_romeo
import monster_tony
import monster_tormenta
import monster_zack
from monster_choco import P

CONTRATO = {'run', 'jump', 'hurt', 'idle', 'happy'}
EXTRA = {'howl', 'dash', 'stare'}
OTHERS = (monster_nannukk, monster_zack, monster_kiana, monster_tony, monster_romeo, monster_maryluna, monster_tormenta)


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
    return [(name, f) for name, (fs, _fps) in monster_choco.animations().items() for f in fs]


class MonsterChocoTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.anims = monster_choco.animations()

    def test_trae_las_animaciones_del_contrato_y_las_extra_de_su_ficha(self):
        self.assertEqual(set(self.anims), CONTRATO | EXTRA)
        sizes = {'run': 4, 'jump': 3, 'hurt': 2, 'idle': 2, 'happy': 2, 'howl': 3, 'dash': 2, 'stare': 2}
        for name, n in sizes.items():
            self.assertEqual(len(self.anims[name][0]), n, name)

    def test_todos_los_cuadros_miden_su_celda(self):
        for name, f in _frames():
            self.assertEqual(f.size, monster_choco.META['cell'], name)

    def test_la_celda_es_la_del_choco_perro(self):
        """Lienzo de 52×42: en el pack da 54×43 (alto 42, dentro de 40–42), la celda del Choco perro."""
        self.assertEqual(monster_choco.META['cell'], (52, 42))

    def test_el_retrato_mide_32_por_32_y_no_se_corta_arriba(self):
        portrait = monster_choco.portrait()
        self.assertEqual(portrait.size, (32, 32))
        self.assertGreater(portrait.getbbox()[1], 0)

    def test_los_pies_quedan_en_la_ultima_fila_salvo_en_el_aire(self):
        _w, h = monster_choco.META['cell']
        air = {('jump', 1), ('jump', 2)}
        for name, (fs, _fps) in self.anims.items():
            for i, f in enumerate(fs):
                bottom = f.getbbox()[3]
                if (name, i) in air:
                    self.assertLess(bottom, h, f'{name} {i}')
                else:
                    self.assertEqual(bottom, h, f'{name} {i}')

    def test_talla_m(self):
        """Tan alto como Tony (M), más que Romeo y Maryluna y más bajo que Kiana, Zack y Nannukk."""
        h = monster_choco.META['cell'][1]
        self.assertEqual(h, monster_tony.META['cell'][1])
        for mod in (monster_romeo, monster_maryluna):
            self.assertGreater(h, mod.META['cell'][1], mod.__name__)
        for mod in (monster_kiana, monster_zack, monster_nannukk):
            self.assertLess(h, mod.animations()['idle'][0][0].size[1], mod.__name__)

    def test_su_silueta_es_distinta_de_los_demas(self):
        for anim in ('run', 'idle'):
            mine = _shape(self.anims[anim][0][0])
            for mod in OTHERS:
                other = _shape(mod.animations()[anim][0][0])
                self.assertLess(len(mine & other) / len(mine | other), 0.8, f'{anim}: {mod.__name__}')

    def test_el_collar_verde_con_franja_naranja_se_ve_en_todas_las_poses(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['collar']), 12, name)
            self.assertGreaterEqual(_count(f, P['stripe']), 4, f'{name}: la franja naranja')
            self.assertGreaterEqual(_count(f, P['tag']), 1, f'{name}: la chapita')
        portrait = monster_choco.portrait()
        self.assertGreaterEqual(_count(portrait, P['collar']), 8)
        self.assertGreaterEqual(_count(portrait, P['stripe']), 4)

    def test_el_collar_va_al_cuello_debajo_de_la_cara(self):
        for name, f in _frames():
            self.assertGreaterEqual(_top_of(f, P['collar']), f.getbbox()[1] + 18, name)

    def test_ojos_saltones_con_pupilas_chiquitas(self):
        """Lo blanco del ojo es grande y la pupila chiquita (la mirada de loquito), y el ojo de delante asoma por la derecha."""
        for name in ('run', 'idle', 'stare', 'dash'):
            for f in self.anims[name][0]:
                sclera = _count(f, P['sclera'])
                self.assertGreaterEqual(sclera, 60, name)
                self.assertGreaterEqual(sclera, 6 * _count(f, P['pupil']), name)

    def test_las_pupilas_se_escapan_a_un_lado(self):
        """En `idle` mira a un lado y luego al otro; en `stare` las dos pupilas se van hacia el gato (a la derecha)."""
        a, b = self.anims['idle'][0]
        xa = sum(x for x, _y in _pixels(a, P['pupil'])) / len(_pixels(a, P['pupil']))
        xb = sum(x for x, _y in _pixels(b, P['pupil'])) / len(_pixels(b, P['pupil']))
        self.assertGreater(xa, xb + 2)
        for f in self.anims['stare'][0]:
            sclera = _pixels(f, P['sclera'])
            mid = (min(x for x, _y in sclera) + max(x for x, _y in sclera)) / 2
            right = [x for x, _y in _pixels(f, P['pupil']) if x > mid]
            self.assertTrue(right)

    def test_las_cejas_suben_y_bajan(self):
        """Las cejas canosas cambian con el gesto: más altas de susto en el salto que en reposo, y distintas en los dos
        cuadros de `idle` (una sube y otra baja)."""
        idle0, idle1 = self.anims['idle'][0]
        rel = lambda f: _top_of(f, P['sclera']) - _top_of(f, P['brow'])
        self.assertGreater(rel(self.anims['jump'][0][1]), rel(idle0))
        self.assertNotEqual({(x - idle0.getbbox()[0], y) for x, y in _pixels(idle0, P['brow'])},
                            {(x - idle1.getbbox()[0], y - 1) for x, y in _pixels(idle1, P['brow'])})
        for name, f in _frames():
            if name not in ('hurt', 'happy', 'howl'):
                self.assertGreaterEqual(_count(f, P['brow']), 12, name)

    def test_la_lengua_solo_donde_la_pide_la_pose(self):
        """La lengua fuera, junto a las cintas, lo hacía un perrito de dibujos: en reposo, corriendo y en su `dash` sonríe con
        un dientecito de pala al centro (sin colmillos) y sin lengua; la saca de lado al caer del salto y embobado con el gato."""
        for name in ('idle', 'run', 'dash'):
            for f in self.anims[name][0]:
                self.assertEqual(_count(f, P['tongue']), 0, name)
                eyes = _top_of(f, P['sclera'])
                self.assertTrue([1 for _x, y in _pixels(f, P['tooth']) if y > eyes + 6], f'{name}: el dientecito')
        for f in (self.anims['jump'][0][2], *self.anims['stare'][0]):
            mouth = _pixels(f, P['mouth'])
            tongue = _pixels(f, P['tongue'])
            self.assertTrue(tongue)
            self.assertGreater(max(x for x, _y in tongue), max(x for x, _y in mouth))

    def test_las_manos_nunca_tapan_la_boca(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['mouth']), 5, name)

    def test_los_cuernitos_con_anillo_asoman_por_arriba(self):
        for name, f in _frames():
            top = f.getbbox()[1]
            self.assertTrue(any(y <= top + 3 for _x, y in _pixels(f, P['cream'])), name)
            self.assertGreaterEqual(_count(f, P['ring']), 6, f'{name}: el anillo oscuro')

    def test_el_anillo_del_cuerno_queda_entre_dos_claros(self):
        """Pegado a la cabeza, el anillo oscuro se fundía con el contorno: ahora tiene crema arriba (la punta) y debajo (el
        pie del cuerno), y sobresale 1 px por cada lado del cuerno."""
        for name in ('idle', 'run', 'happy', 'stare'):
            f = self.anims[name][0][0]
            px = f.load()
            cream, shade, ring = P['cream'][:3], P['cream_shade'][:3], P['ring'][:3]
            sandwich = [(x, y) for x, y in _pixels(f, P['ring'])
                        if px[x, y - 1][:3] == cream and shade in (px[x, y + 1][:3], px[x, y + 2][:3])]
            self.assertTrue(sandwich, name)
            rows = {}
            for x, y in _pixels(f, P['ring']):
                rows.setdefault(y, []).append(x)
            self.assertTrue(any(max(xs) - min(xs) >= 6 for xs in rows.values()), f'{name}: el anillo de 7 px')

    def test_las_cintas_son_cortas_y_rizadas(self):
        """Nada de orejas largas de sabueso: la cinta no se aleja más de 12 px de la cabeza y el pompón es chiquito (no una
        tercera mano)."""
        for name, f in _frames():
            self.assertLessEqual(_count(f, P['tuft']), 6, name)
            ear_left = min(x for x, _y in _pixels(f, P['tuft']))
            self.assertGreaterEqual(ear_left, min(x for x, _y in _pixels(f, P['collar'])) - 12, name)

    def test_happy_sin_tercer_brazo(self):
        """En `happy` la cinta de atrás no se estira como un brazo levantado: lo que queda más a la izquierda es la manopla,
        no la cinta."""
        for f in self.anims['happy'][0]:
            self.assertGreater(min(x for x, _y in _pixels(f, P['tuft'])), f.getbbox()[0] + 2)

    def test_las_orejas_cinta_vuelan_hacia_atras(self):
        """El pompón de las orejas queda detrás de la cabeza (a la izquierda de los ojos), nunca colgando junto a la cara."""
        for name, f in _frames():
            tuft = _pixels(f, P['tuft'])
            self.assertTrue(tuft, name)
            self.assertLess(max(x for x, _y in tuft), min(x for x, _y in _pixels(f, P['collar'])), name)

    def test_se_lee_de_noche(self):
        """Pelaje chocolate con el filo claro de 1 px arriba."""
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['coat_light']), 12, name)

    def test_salta_recogiendo_los_pies(self):
        ground = self.anims['idle'][0][0].getbbox()
        for f in self.anims['jump'][0][1:]:
            self.assertLess(f.getbbox()[3], ground[3])
        self.assertLessEqual(self.anims['jump'][0][1].getbbox()[3], ground[3] - 6)

    def test_en_el_salto_los_pies_se_ven(self):
        """En el aire, las dos zapatillas asoman bajo el cuerpo (la de atrás a la izquierda, la de delante a la derecha): no
        desaparecen detrás del cuerpo ni del collar."""
        for f in self.anims['jump'][0][1:]:
            bottom = f.getbbox()[3]
            feet = [(x, y) for c in ('cream', 'cream_shade') for x, y in _pixels(f, P[c]) if y >= bottom - 5]
            mid = sum(x for x, _y in _pixels(f, P['tag'])) / _count(f, P['tag'])
            self.assertGreaterEqual(len([1 for x, _y in feet if x < mid]), 6)
            self.assertGreaterEqual(len([1 for x, _y in feet if x > mid]), 6)

    def test_aulla_con_la_boca_al_cielo_y_suelta_ondas(self):
        idle_mouth = _top_of(self.anims['idle'][0][0], P['mouth'])
        howl = self.anims['howl'][0]
        for f in howl:
            self.assertLess(_top_of(f, P['mouth']), idle_mouth - 4)
            self.assertGreaterEqual(_count(f, P['mouth']), 10)
            self.assertEqual(_count(f, P['sclera']), 0)                      # los ojos cerrados
        self.assertTrue(all(_count(f, P['wave']) > 0 for f in howl[1:]))
        self.assertEqual(_count(howl[0], P['wave']), 0)

    def test_al_aullar_la_cabeza_se_va_atras(self):
        """Como Nannukk y Romeo: la cara (todo lo que hay por encima del collar) acaba al menos 5 px más atrás que en `idle`, y
        los cuernos (su anillo) se van con ella hacia la nuca."""
        def face_right(f):
            top = _top_of(f, P['collar'])
            px = f.load()
            return max(x for y in range(top) for x in range(f.size[0]) if px[x, y][3] and px[x, y][:3] != P['wave'][:3])
        ring_x = lambda f: sum(x for x, _y in _pixels(f, P['ring'])) / _count(f, P['ring'])
        idle = self.anims['idle'][0][0]
        for f in self.anims['howl'][0]:
            self.assertLessEqual(face_right(f), face_right(idle) - 5)
            self.assertLessEqual(ring_x(f), ring_x(idle) - 4)

    def test_la_o_del_aullido_no_lleva_labio_claro(self):
        """Con el labio `coat_light` alrededor, la «O» era un donut rojo que se leía como un ojo: ahora solo borde y hueco.
        (Se mira la mitad de abajo del aro: arriba la «O» roza el filo claro de la coronilla, que es otra cosa.)"""
        for f in self.anims['howl'][0]:
            mouth = _pixels(f, P['mouth'])
            x0, x1 = min(x for x, _y in mouth), max(x for x, _y in mouth)
            y0, y1 = min(y for _x, y in mouth), max(y for _x, y in mouth)
            lip = [(x, y) for x, y in _pixels(f, P['coat_light']) if x0 - 2 <= x <= x1 + 2 and (y0 + y1) / 2 <= y <= y1 + 2]
            self.assertEqual(lip, [])

    def test_la_chapita_es_una_moneda_sin_cruz(self):
        """El «+» amarillo sobre dorado parecía un botiquín: la chapita es un cuadradito dorado de 3×3 lleno."""
        for name, f in _frames():
            tag = _pixels(f, P['tag'])
            self.assertEqual(len(tag), 9, name)
            xs, ys = {x for x, _y in tag}, {y for _x, y in tag}
            self.assertEqual((len(xs), len(ys)), (3, 3), name)

    def test_la_manchita_del_pecho_se_ve(self):
        for name in ('idle', 'happy', 'stare'):
            for f in self.anims[name][0]:
                self.assertGreaterEqual(_count(f, P['chest']), 4, name)
        self.assertGreaterEqual(_count(self.anims['jump'][0][0], P['chest']), 4)

    def test_su_poder_dash_va_echado_adelante_con_rayas(self):
        idle = self.anims['idle'][0][0]
        for f in self.anims['dash'][0]:
            self.assertGreater(_count(f, P['speed']), 8)
            self.assertGreater(min(x for x, _y in _pixels(f, P['sclera'])), min(x for x, _y in _pixels(idle, P['sclera'])) + 3)

    def test_stare_lleva_el_signo_de_admiracion(self):
        for f in self.anims['stare'][0]:
            self.assertGreaterEqual(_count(f, P['bang']), 10)

    def test_la_carrera_mueve_la_silueta(self):
        run = self.anims['run'][0]
        for i in range(len(run)):
            self.assertLess(_iou(run[i], run[(i + 1) % len(run)]), 0.9, i)

    def test_nada_toca_el_borde_de_arriba_ni_los_lados(self):
        for name, f in _frames() + [('retrato', monster_choco.portrait())]:
            w, h = f.size
            px = f.load()
            self.assertFalse(any(px[x, 0][3] for x in range(w)), f'{name}: fila 0')
            self.assertFalse(any(px[0, y][3] or px[w - 1, y][3] for y in range(h)), f'{name}: columna del borde')

    def test_sin_negro_puro(self):
        for name, f in _frames() + [('retrato', monster_choco.portrait())]:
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
        b = monster_choco.animations()
        for name, (fs, _fps) in self.anims.items():
            for f, g in zip(fs, b[name][0]):
                self.assertEqual(f.tobytes(), g.tobytes(), name)
        self.assertEqual(monster_choco.portrait().tobytes(), monster_choco.portrait().tobytes())


if __name__ == '__main__':
    unittest.main()
