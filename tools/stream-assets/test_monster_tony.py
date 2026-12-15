"""Pruebas del prototipo de Tony-monstruo: contrato de la manada (celda, pies, animaciones) y lo que dice su ficha (el cuerpo largo,
distinto del bolón de Nannukk, del huevo de Zack y del cojín de Kiana; ni perro ni gato: la cola baja, zapatillas y manoplas blancas;
el filo claro que lo hace legible de noche; el collar azul con la corbatita siempre; los ojos miel;
las orejas-antena con su mechón canoso; los cuernitos mínimos; el salto en flecha; el aullido con la cabeza al cielo; su poder
`pounce`, que se agazapa y se lanza; y `scared`, encogido con los cohetes)."""
import unittest

from PIL import Image

import monster_kiana
import monster_nannukk
import monster_tony
import monster_zack
from monster_tony import P

CONTRATO = {'run', 'jump', 'hurt', 'idle', 'happy'}
EXTRA = {'howl', 'pounce', 'scared'}


def _rows(img):
    px = img.load()
    w, h = img.size
    return [y for y in range(h) if any(px[x, y][3] > 0 for x in range(w))]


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
    return [(name, f) for name, (fs, _fps) in monster_tony.animations().items() for f in fs]


class MonsterTonyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.anims = monster_tony.animations()

    def test_trae_las_animaciones_del_contrato_y_las_extra_de_su_ficha(self):
        self.assertEqual(set(self.anims), CONTRATO | EXTRA)
        self.assertEqual(len(self.anims['run'][0]), 4)
        self.assertEqual(len(self.anims['jump'][0]), 3)
        self.assertEqual(len(self.anims['howl'][0]), 3)
        self.assertEqual(len(self.anims['pounce'][0]), 2)
        self.assertEqual(len(self.anims['scared'][0]), 2)

    def test_todos_los_cuadros_miden_su_celda(self):
        for name, f in _frames():
            self.assertEqual(f.size, monster_tony.META['cell'], name)

    def test_la_celda_es_la_del_tony_perro(self):
        """Lienzo de 52×42: en el pack da 54×43, como el Tony perro (talla M, alto 42 dentro de 38–42)."""
        self.assertEqual(monster_tony.META['cell'], (52, 42))

    def test_el_retrato_mide_32_por_32(self):
        self.assertEqual(monster_tony.portrait().size, (32, 32))

    def test_los_pies_quedan_en_la_ultima_fila_salvo_en_el_aire(self):
        _w, h = monster_tony.META['cell']
        for name in ('run', 'hurt', 'idle', 'howl', 'pounce', 'scared'):
            for frame in self.anims[name][0]:
                self.assertEqual(max(_rows(frame)), h - 1, name)
        for name in ('jump', 'happy'):
            self.assertTrue(any(max(_rows(f)) < h - 1 for f in self.anims[name][0]), name)

    def test_corre_largo_y_bajo(self):
        """Su exageración: estirado en la carrera ocupa casi todo el ancho de su celda y es bastante más largo que alto. Desde la
        ronda 2 corre erguido sobre dos patas (la cabeza más alta), así que la proporción baja de 1,4 a 1,3: sigue siendo largo."""
        for f in self.anims['run'][0][::2]:
            x0, y0, x1, y1 = f.getbbox()
            self.assertGreaterEqual(x1 - x0, 46)
            self.assertGreaterEqual((x1 - x0) / (y1 - y0), 1.3)

    def test_la_cola_no_sube_por_encima_de_la_cabeza(self):
        """La cola va baja y recta (la de un hurón): en `run` e `idle` lo más alto de la cola (las 12 columnas de la izquierda)
        queda por debajo de los ojos. En alto se leería como la cola de un gato."""
        for name in ('run', 'idle'):
            for f in self.anims[name][0]:
                x0 = f.getbbox()[0]
                px = f.load()
                tail_top = min(y for x in range(x0, x0 + 12) for y in range(f.size[1]) if px[x, y][3])
                self.assertGreater(tail_top, _top_of(f, P['iris']), name)

    def test_zapatillas_y_manoplas_blancas(self):
        """Como el resto de la manada: dos zapatillas y dos manoplas blancas (nada de patitas finas de animal)."""
        for name in ('run', 'idle', 'hurt', 'jump'):
            for f in self.anims[name][0]:
                self.assertGreaterEqual(_count(f, P['white']) + _count(f, P['white_shade']), 40, name)

    def test_se_lee_sobre_fondo_oscuro(self):
        """El filo claro de arriba: en casi todas las columnas, el primer píxel bajo el contorno no es el pelaje negro (así la
        silueta no se funde con un fondo azul noche)."""
        dark = {P['coat'][:3], P['coat_dark'][:3]}
        for name, f in _frames():
            px = f.load()
            w, h = f.size
            cols = [x for x in range(w) if any(px[x, y][3] for y in range(h))]
            lit = 0
            for x in cols:
                y = next(y for y in range(h) if px[x, y][3])
                while y < h - 1 and px[x, y][3] and px[x, y][:3] == P['outline'][:3]:
                    y += 1
                lit += px[x, y][:3] not in dark
            self.assertGreaterEqual(lit / len(cols), 0.8, name)

    def test_su_silueta_no_es_la_de_los_otros_monstruos(self):
        """Comparadas a la misma talla, la silueta de su carrera se aparta de la de Nannukk, Zack y Kiana (solape < 0,8; Kiana y
        Nannukk, en cambio, se parecen más entre ellos)."""
        tony = _shape(self.anims['run'][0][0])
        for other in (monster_nannukk, monster_zack, monster_kiana):
            o = _shape(other.animations()['run'][0][0])
            self.assertLess(len(tony & o) / len(tony | o), 0.8, other.__name__)

    def test_el_collar_azul_y_la_corbatita_se_ven_en_todas_las_poses(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['collar']), 20, name)
            self.assertGreaterEqual(_count(f, P['tag']), 12, name)              # la corbatita entera (ni el suelo la corta)
            self.assertGreaterEqual(_count(f, P['dot']), 1, name)
        portrait = monster_tony.portrait()
        self.assertGreaterEqual(_count(portrait, P['collar']), 8)
        self.assertGreaterEqual(_count(portrait, P['tag']), 1)

    def test_los_ojos_miel_se_ven_con_los_ojos_abiertos(self):
        for name in ('run', 'idle', 'scared'):
            for f in self.anims[name][0]:
                self.assertGreaterEqual(_count(f, P['iris']), 12, name)
        self.assertGreaterEqual(_count(self.anims['jump'][0][1], P['iris']), 12)
        self.assertGreaterEqual(_count(self.anims['pounce'][0][1], P['iris']), 12)
        self.assertGreaterEqual(_count(monster_tony.portrait(), P['iris']), 12)

    def test_las_orejas_antena_y_los_cuernitos_estan_en_todas_las_poses(self):
        """Los dos mechones canosos de las orejas-antena (el claro y el oscuro) y los cuernitos crema, en todos los cuadros; los
        cuernitos son los más chicos de la manada (pocos píxeles)."""
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['coat_light']), 4, name)
            cream = _count(f, P['cream']) + _count(f, P['tooth'])
            self.assertGreaterEqual(cream, 3, name)
            self.assertLessEqual(cream + _count(f, P['cream_shade']), 14, name)

    def test_las_antenas_suben_de_la_coronilla_y_no_cuelgan_detras(self):
        """Pulido de la noche 2: las antenas se leen como antenas y no como orejas. La bolita de la antena cercana queda por
        encima de los cuernitos en todas las poses menos el aullido, y donde se ven los ojos queda sobre la cara (no tendida
        detrás de la nuca, donde se leía como una oreja larga y caída de perro)."""
        for name, f in _frames():
            if name == 'howl':
                continue
            ball = _pixels(f, P['grizzle'])
            top = min(y for _x, y in ball)
            horns = _pixels(f, P['cream']) + _pixels(f, P['tooth'])
            self.assertLess(top, min(y for _x, y in horns), name)
            iris = _pixels(f, P['iris'])
            if iris:
                self.assertGreaterEqual(min(x for x, y in ball if y == top), min(x for x, _y in iris) - 1, name)

    def test_la_caceria_no_es_el_impulso_del_salto(self):
        """`pounce` 0 y `jump` 0 eran casi el mismo cuadro. Ahora el agazapado de la Cacería es largo y plano, con la estrella
        de su poder en los ojos y en las puntas de las antenas; el impulso del salto es un muelle compacto y alegre, sin
        estrellas. Las siluetas se separan (solape < 0,7)."""
        crouch, spring = self.anims['pounce'][0][0], self.anims['jump'][0][0]
        self.assertGreaterEqual(_count(crouch, P['star']), 8)
        self.assertEqual(_count(spring, P['star']), 0)
        self.assertLess(_iou(crouch, spring), 0.7)
        self.assertGreater(crouch.getbbox()[2] - crouch.getbbox()[0], spring.getbbox()[2] - spring.getbbox()[0])

    def test_el_salto_es_una_flecha(self):
        """Se encoge antes de saltar (más bajo que quieto), sale con la nariz arriba y cae con la nariz abajo; en el aire los pies
        suben ≥ 6 px."""
        _w, h = monster_tony.META['cell']
        jump = self.anims['jump'][0]
        idle = self.anims['idle'][0][0]
        self.assertGreater(jump[0].getbbox()[1], idle.getbbox()[1])
        self.assertGreaterEqual(max(h - 1 - max(_rows(f)) for f in jump), 6)
        # la nariz arriba al salir: los ojos más altos que al caer
        self.assertLess(_top_of(jump[1], P['iris']), _top_of(jump[2], P['iris']))

    def test_aulla_con_la_cabeza_al_cielo_y_suelta_ondas(self):
        """En `howl` la boca está más arriba que en `idle` y salen las ondas."""
        idle_mouth = _top_of(self.anims['idle'][0][0], P['mouth'])
        howl = self.anims['howl'][0]
        for f in howl:
            self.assertLess(_top_of(f, P['mouth']), idle_mouth - 4)
        self.assertTrue(all(_count(f, P['wave']) > 0 for f in howl[1:]))

    def test_su_poder_se_agazapa_y_se_lanza(self):
        """`pounce`: agazapado (más bajo que quieto, la mirada de caza con el párpado bajo y la estrella en la pupila, no los ojos
        abiertos de par en par) y después estirado
        hacia delante (más largo que quieto, con las manos más adelante)."""
        crouch, leap = self.anims['pounce'][0]
        idle = self.anims['idle'][0][0]
        self.assertGreater(crouch.getbbox()[1], idle.getbbox()[1] + 6)
        self.assertGreater(leap.getbbox()[2] - leap.getbbox()[0], idle.getbbox()[2] - idle.getbbox()[0])
        self.assertLess(_count(crouch, P['iris']), _count(leap, P['iris']))

    def test_con_los_cohetes_se_encoge(self):
        """`scared`: más bajo que quieto (el cuerpo), los ojos muy abiertos, la gotita de sudor y los cohetes de colores lejos."""
        idle = self.anims['idle'][0][0]
        for f in self.anims['scared'][0]:
            self.assertGreater(_top_of(f, P['coat']), _top_of(idle, P['coat']))
            self.assertGreater(_count(f, P['iris']), _count(idle, P['iris']))
            self.assertGreater(_count(f, P['sweat']), 0)
            self.assertGreater(_count(f, P['spark']) + _count(f, P['spark2']), 10)

    def test_la_carrera_mueve_la_silueta(self):
        """Galope de hurón: se estira y se encoge (solape entre cuadros seguidos < 0,85)."""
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
        self.assertNotIn((0, 0, 0), {px[:3] for px in monster_tony.portrait().getdata() if px[3]})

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

    def test_no_hay_manchas_grandes_de_contorno(self):
        """El sellado de huequitos no debe dejar parches oscuros: ningún bloque de 4×4 macizo del color del contorno (entre las
        patas sí puede haber sombras de 3×3)."""
        for name, f in _frames():
            w, h = f.size
            px = f.load()
            o = P['outline'][:3]
            for y in range(h - 3):
                for x in range(w - 3):
                    block = all(px[x + i, y + j][3] and px[x + i, y + j][:3] == o for i in range(4) for j in range(4))
                    self.assertFalse(block, f'{name}: mancha de contorno en {(x, y)}')

    def test_es_determinista(self):
        b = monster_tony.animations()
        for name in self.anims:
            for fa, fb in zip(self.anims[name][0], b[name][0]):
                self.assertEqual(fa.tobytes(), fb.tobytes())
        self.assertEqual(monster_tony.portrait().tobytes(), monster_tony.portrait().tobytes())


if __name__ == '__main__':
    unittest.main()
