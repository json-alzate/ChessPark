"""Pruebas del prototipo de Zack-monstruo: contrato de la manada (celda, pies, animaciones) y lo que dice su ficha (el ojo azul,
el collar amarillo siempre, el salto ligero, el aullido con la cabeza echada atrás, los dos cuernos, la carrera que mueve
la silueta y el vaho helado de su poder)."""
import unittest

import monster_zack
from monster_zack import P

CONTRATO = {'run', 'jump', 'hurt', 'idle', 'happy'}
EXTRA = {'howl', 'freeze'}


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


def _pixels(img, color):
    w, h = img.size
    px = img.load()
    return [(x, y) for y in range(h) for x in range(w) if px[x, y][3] and px[x, y][:3] == color[:3]]


def _iou(a, b):
    sa = {i for i, px in enumerate(a.getdata()) if px[3]}
    sb = {i for i, px in enumerate(b.getdata()) if px[3]}
    return len(sa & sb) / len(sa | sb)


def _frames():
    return [(name, f) for name, (fs, _fps) in monster_zack.animations().items() for f in fs]


class MonsterZackTest(unittest.TestCase):
    def test_trae_las_animaciones_del_contrato_y_las_extra_de_su_ficha(self):
        anims = monster_zack.animations()
        self.assertEqual(set(anims), CONTRATO | EXTRA)
        self.assertEqual(len(anims['howl'][0]), 3)
        self.assertEqual(len(anims['freeze'][0]), 2)

    def test_todos_los_cuadros_miden_su_celda(self):
        for name, f in _frames():
            self.assertEqual(f.size, monster_zack.META['cell'], name)

    def test_la_celda_es_la_del_zack_perro(self):
        """Lienzo de 56×46: en el pack da 58×47, como el Zack perro (talla L, alto 46 dentro de 44–48)."""
        self.assertEqual(monster_zack.META['cell'], (56, 46))

    def test_el_retrato_mide_32_por_32(self):
        self.assertEqual(monster_zack.portrait().size, (32, 32))

    def test_los_pies_quedan_en_la_ultima_fila_salvo_en_el_aire(self):
        _w, h = monster_zack.META['cell']
        anims = monster_zack.animations()
        for name in ('run', 'hurt', 'idle', 'howl', 'freeze'):
            for frame in anims[name][0]:
                self.assertEqual(max(_rows(frame)), h - 1, name)
        for name in ('jump', 'happy'):
            self.assertTrue(any(max(_rows(f)) < h - 1 for f in anims[name][0]), name)

    def test_el_salto_ligero_sube_alto_y_cae_despacio(self):
        """Al revés que Nannukk: en el pico los pies quedan bien arriba (≥ 6 px) y el último cuadro aún flota (cae despacio)."""
        _w, h = monster_zack.META['cell']
        jump = monster_zack.animations()['jump'][0]
        lifts = [h - 1 - max(_rows(f)) for f in jump]
        self.assertGreaterEqual(max(lifts), 6)
        self.assertGreater(lifts[-1], 0)

    def test_es_alto_y_vertical(self):
        """Más alto que ancho (el huevo erguido), sin contar los brazos ni el vaho: el cuerpo de pie en idle."""
        f = monster_zack.animations()['idle'][0][0]
        box = f.getbbox()
        self.assertGreater(box[3] - box[1], box[2] - box[0])

    def test_el_ojo_azul_se_ve_y_es_su_exageracion(self):
        """El iris azul se ve en las poses con los ojos abiertos y es mayor que el ojo castaño."""
        for name in ('run', 'jump', 'idle', 'happy', 'freeze'):
            for f in monster_zack.animations()[name][0]:
                self.assertGreaterEqual(_count(f, P['iris']), 12, name)
        idle = monster_zack.animations()['idle'][0][0]
        self.assertGreater(_count(idle, P['iris']), 2 * _count(idle, P['brown']))
        self.assertGreaterEqual(_count(monster_zack.portrait(), P['iris']), 12)

    def test_el_collar_amarillo_se_ve_en_todas_las_poses(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['collar']), 8, name)
        self.assertGreaterEqual(_count(monster_zack.portrait(), P['collar']), 8)

    def test_la_chapita_de_hielo_se_ve_en_todas_las_poses(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['tag']), 1, name)

    def test_aulla_con_la_cabeza_en_alto_y_suelta_ondas(self):
        """En `howl` la boca está más arriba que en `idle` (mira al cielo) y salen las ondas."""
        anims = monster_zack.animations()
        idle_mouth = _top_of(anims['idle'][0][0], P['mouth'])
        for f in anims['howl'][0]:
            self.assertLess(_top_of(f, P['mouth']), idle_mouth - 4)
        self.assertTrue(all(_count(f, P['wave']) > 0 for f in anims['howl'][0][1:]))

    def test_en_el_aullido_la_cabeza_se_echa_atras_de_verdad(self):
        """La «O» sube y se va adelante (arriba a la derecha, fuera del huevo), es más alta que ancha (en vertical, mirando al
        cielo; no un tercer ojo redondo) y la cabeza conserva el gris de husky por encima del collar (no un fantasma blanco)."""
        anims = monster_zack.animations()
        idle_right = max(x for x, _y in _pixels(anims['idle'][0][0], P['mouth']))
        for f in anims['howl'][0]:
            mouth = _pixels(f, P['mouth'])
            xs, ys = [x for x, _y in mouth], [y for _x, y in mouth]
            self.assertGreater(min(xs), idle_right, 'la boca no se fue adelante')
            self.assertGreater(max(ys) - min(ys), max(xs) - min(xs), 'la «O» no está en vertical')
            collar_top = _top_of(f, P['collar'])
            grey = sum(1 for _x, y in _pixels(f, P['coat']) if y < collar_top)
            self.assertGreaterEqual(grey, 80, 'la cabeza perdió el gris de husky')

    def test_se_ven_los_dos_cuernos(self):
        """El de atrás, de su propio tono (más oscuro que el de delante), asoma en todas las poses: dos cuernos, no una media luna."""
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['horn_far']), 10, name)
            self.assertGreaterEqual(_count(f, P['cream']), 40, name)
        self.assertGreaterEqual(_count(monster_zack.portrait(), P['horn_far']), 10)

    def test_la_carrera_mueve_la_silueta(self):
        """No solo los pies: el cuerpo sube y baja y los brazos salen del huevo (solape entre cuadros seguidos < 0,78)."""
        run = monster_zack.animations()['run'][0]
        for i in range(len(run)):
            self.assertLess(_iou(run[i], run[(i + 1) % len(run)]), 0.78, i)

    def test_nada_toca_el_borde_de_arriba_ni_los_lados(self):
        """Margen de 1 px arriba y a los lados: ni los cuernos, ni las ondas, ni el copito del vaho se cortan."""
        for name, f in _frames():
            w, h = f.size
            px = f.load()
            self.assertFalse(any(px[x, 0][3] for x in range(w)), f'{name}: fila 0')
            self.assertFalse(any(px[0, y][3] or px[w - 1, y][3] for y in range(h)), f'{name}: columna del borde')

    def test_su_poder_exhala_vaho_helado(self):
        freeze = monster_zack.animations()['freeze'][0]
        self.assertEqual(_count(freeze[0], P['frost']), 0)
        self.assertGreaterEqual(_count(freeze[1], P['frost']), 20)

    def test_sin_negro_puro(self):
        for name, f in _frames():
            self.assertNotIn((0, 0, 0), {px[:3] for px in f.getdata() if px[3]}, name)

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

    def test_es_determinista(self):
        a = monster_zack.animations()
        b = monster_zack.animations()
        for name in a:
            for fa, fb in zip(a[name][0], b[name][0]):
                self.assertEqual(fa.tobytes(), fb.tobytes())
        self.assertEqual(monster_zack.portrait().tobytes(), monster_zack.portrait().tobytes())


if __name__ == '__main__':
    unittest.main()
