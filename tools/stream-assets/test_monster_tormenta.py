"""Pruebas del prototipo de Tormenta-monstruo: contrato de la manada (celda, pies, animaciones) y lo que dice su ficha (el remolino
alrededor como su única exageración, inclinada hacia delante y con el pelo de punta, distinta de los demás monstruos; los ojos
desorbitados de distinto tamaño; los cuernitos que asoman; el collar negro torcido siempre; el aullido con la boca al cielo; su poder
`spin` y el mareo `dizzy` con los ojos en espiral)."""
import unittest

from PIL import Image

import monster_kiana
import monster_maryluna
import monster_nannukk
import monster_romeo
import monster_tony
import monster_tormenta
import monster_zack
from monster_tormenta import P

CONTRATO = {'run', 'jump', 'hurt', 'idle', 'happy'}
EXTRA = {'howl', 'spin', 'dizzy'}
OTROS = (monster_nannukk, monster_zack, monster_kiana, monster_tony, monster_romeo, monster_maryluna)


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
    return [(name, f) for name, (fs, _fps) in monster_tormenta.animations().items() for f in fs]


class MonsterTormentaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.anims = monster_tormenta.animations()

    def test_trae_las_animaciones_del_contrato_y_las_extra_de_su_ficha(self):
        self.assertEqual(set(self.anims), CONTRATO | EXTRA)
        sizes = {'run': 4, 'jump': 3, 'hurt': 2, 'idle': 2, 'happy': 2, 'howl': 3, 'spin': 4, 'dizzy': 2}
        for name, n in sizes.items():
            self.assertEqual(len(self.anims[name][0]), n, name)

    def test_todos_los_cuadros_miden_su_celda(self):
        for name, f in _frames():
            self.assertEqual(f.size, monster_tormenta.META['cell'], name)

    def test_la_celda_es_de_su_talla(self):
        """Lienzo de 52×42: en el pack da 54×43 (alto 42, dentro de 38–42), la celda de la Tormenta perra."""
        self.assertEqual(monster_tormenta.META['cell'], (52, 42))

    def test_el_retrato_mide_32_por_32_y_nada_se_corta_arriba(self):
        p = monster_tormenta.portrait()
        self.assertEqual(p.size, (32, 32))
        self.assertGreater(p.getbbox()[1], 0)

    def test_los_pies_quedan_en_la_ultima_fila_salvo_en_el_aire(self):
        _w, h = monster_tormenta.META['cell']
        air = {('jump', 1), ('jump', 2), ('happy', 0)}
        for name, (fs, _fps) in self.anims.items():
            for i, f in enumerate(fs):
                bottom = f.getbbox()[3]
                if (name, i) in air:
                    self.assertLess(bottom, h, f'{name} {i}')
                else:
                    self.assertEqual(bottom, h, f'{name} {i}')

    def test_su_silueta_es_distinta_de_los_demas(self):
        for anim in ('run', 'idle'):
            mine = _shape(self.anims[anim][0][0])
            for mod in OTROS:
                other = _shape(mod.animations()[anim][0][0])
                self.assertLess(len(mine & other) / len(mine | other), 0.8, f'{anim}: {mod.__name__}')

    def test_el_collar_negro_se_ve_en_todas_las_poses(self):
        self.assertEqual(monster_tormenta.COLLAR, '#2a2a31')
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['collar']), 15, name)
            self.assertGreaterEqual(_count(f, P['collar_shine']), 6, f'{name}: el brillo del collar (se lee de noche)')
            self.assertGreaterEqual(_count(f, P['tag']), 1, f'{name}: la chapita')
        self.assertGreaterEqual(_count(monster_tormenta.portrait(), P['collar']), 15)

    def test_el_collar_no_se_funde_con_el_contorno_y_la_chapita_es_pequena(self):
        """Los extremos del collar negro van sobre pelo, no pegados al contorno oscuro (se leería como parte del borde); la chapita
        es de 3×3 (antes, un disco de 5×5 que se leía como cascabel)."""
        for name, f in _frames():
            px = f.load()
            col = _pixels(f, P['collar'])
            ends = [(x, y) for x, y in col if x in (min(x for x, _y in col), max(x for x, _y in col))]
            touching = [(x, y) for x, y in ends
                        if any(px[x + a, y + b][3] and px[x + a, y + b][:3] == P['outline'][:3]
                               for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
            self.assertEqual(touching, [], name)
            self.assertLessEqual(_count(f, P['tag_edge']) + _count(f, P['tag']), 9, f'{name}: la chapita, 3×3')

    def test_el_collar_no_es_el_amarillo_de_zack(self):
        self.assertNotEqual(monster_tormenta.COLLAR.lower(), monster_zack.COLLAR.lower())

    def test_el_remolino_la_rodea_al_moverse(self):
        """Su exageración: el remolino (anillos de viento) en la carrera, el salto, la alegría y quieta, a los dos lados del cuerpo."""
        for name in ('run', 'jump', 'idle', 'happy', 'spin'):
            for i, f in enumerate(self.anims[name][0]):
                pts = _pixels(f, P['whirl']) + _pixels(f, P['whirl_shade'])
                self.assertGreaterEqual(len(pts), 25, f'{name} {i}')
                xs = [x for x, _y in pts]
                self.assertGreater(max(xs) - min(xs), 24, f'{name} {i}: el anillo abraza el cuerpo')

    def test_el_remolino_contrasta_con_la_barriga_y_las_zapatillas(self):
        """El remolino es frío (blanco azulado): del crema de la barriga o las zapatillas no se distinguiría a 1×."""
        def dist(a, b):
            return sum((x - y) ** 2 for x, y in zip(a[:3], b[:3])) ** 0.5
        for ring in ('whirl', 'whirl_shade'):
            for other in ('belly', 'cream', 'cream_shade', 'coat', 'coat_light'):
                self.assertGreaterEqual(dist(P[ring], P[other]), 40, f'{ring} contra {other}')
        self.assertGreater(P['whirl'][2], P['whirl'][0])                       # más azul que rojo: viento, no pelo

    def test_su_silueta_se_aleja_de_romeo(self):
        """Romeo (otro bulto erguido con orejas y cuerno) era el más parecido (0,77). Con el remolino que sobresale por los lados,
        el cuerpo esbelto y la cabeza adelantada, todos los cuadros de `run` e `idle` quedan por debajo de 0,72."""
        for anim in ('run', 'idle'):
            other = _shape(monster_romeo.animations()[anim][0][0])
            for i, f in enumerate(self.anims[anim][0]):
                mine = _shape(f)
                self.assertLess(len(mine & other) / len(mine | other), 0.72, f'{anim} {i}')

    def test_el_remolino_sobresale_por_los_dos_lados(self):
        """El anillo forma parte de la silueta: a su altura, asoma por fuera del cuerpo a izquierda y derecha (quieta y corriendo)."""
        for name in ('run', 'idle'):
            for i, f in enumerate(self.anims[name][0]):
                ring = _pixels(f, P['whirl']) + _pixels(f, P['whirl_shade'])
                xs, rows = [x for x, _y in ring], {y for _x, y in ring}
                body = [x for x, y in _pixels(f, P['outline']) if y in rows]      # el contorno a la altura del anillo
                self.assertLessEqual(min(xs), min(body) + 1, f'{name} {i}: por la izquierda')
                self.assertGreaterEqual(max(xs), max(body) - 1, f'{name} {i}: por la derecha')

    def test_mechon_de_punta_en_vez_de_oreja_de_delante(self):
        """Sin la oreja de perro delante (la hacía cachorro): el rosa de oreja solo está en la de atrás (a la izquierda del ojo
        pequeño); en su sitio, un mechón de pelo de punta que sigue ahí al aullar (barrido hacia atrás, no desaparece)."""
        for name, f in _frames():
            if name == 'spin':
                continue
            small_eye_x = min(x for x, _y in _pixels(f, P['sclera'])) if _pixels(f, P['sclera']) else None
            if small_eye_x is not None:
                self.assertTrue(all(x < small_eye_x for x, _y in _pixels(f, P['ear_in'])), name)
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['tuft']), 5, f'{name}: el mechón')
            self.assertGreaterEqual(_count(f, P['tuft_hi']), 2, f'{name}: su raya clara')
        for i, f in enumerate(self.anims['howl'][0]):
            tuft = _pixels(f, P['tuft'])
            horns = _pixels(f, P['horn_ring'])
            self.assertLessEqual(min(y for _x, y in tuft), max(y for _x, y in horns), f'howl {i}: en lo alto de la cabeza')

    def test_las_pelusas_van_pegadas_al_anillo(self):
        """Nada de pelusas sueltas lejos del cuerpo: cada una toca el remolino o el cuerpo."""
        for name in ('run', 'idle', 'jump', 'happy'):
            for i, f in enumerate(self.anims[name][0]):
                px = f.load()
                for x, y in _pixels(f, P['fuzz']):
                    near = [px[x + a, y + b] for a in (-1, 0, 1, 2) for b in (-1, 0, 1)
                            if (a, b) != (0, 0) and 0 <= x + a < f.size[0] and 0 <= y + b < f.size[1]]
                    self.assertTrue(any(p[3] and p[:3] != P['fuzz'][:3] for p in near), f'{name} {i}: ({x}, {y})')

    def test_el_torbellino_lo_cruzan_arcos_de_viento(self):
        """`spin` no es un cucurucho a rayas: arcos de viento en diagonal lo cruzan por delante y sobresalen por los lados del
        embudo (columnas con `whirl` a la izquierda y a la derecha del embudo, a la altura de la cintura)."""
        for i, f in enumerate(self.anims['spin'][0]):
            pts = [(x, y) for x, y in _pixels(f, P['whirl']) if 28 <= y <= 40]
            xs = [x for x, _y in pts]
            self.assertGreater(max(xs) - min(xs), 26, f'spin {i}')
            rising = [(x, y) for x, y in pts if x > 30 and y < 34]
            self.assertTrue(rising, f'spin {i}: los arcos suben hacia delante')

    def test_el_remolino_gira(self):
        run = self.anims['run'][0]
        rings = [frozenset(_pixels(f, P['whirl'])) for f in run]
        self.assertEqual(len(set(rings)), len(run))

    def test_en_su_poder_se_vuelve_un_torbellino(self):
        """`spin`: el embudo de bandas ocupa la mitad de abajo y sin piernas; la cabeza asoma arriba con el collar."""
        idle = self.anims['idle'][0][0]
        for f in self.anims['spin'][0]:
            self.assertGreater(_count(f, P['whirl']), _count(idle, P['whirl']) + 40)
            self.assertEqual(_count(f, P['lace']), 0, 'sin zapatillas: es un torbellino')

    def test_mareada_con_los_ojos_en_espiral(self):
        idle = self.anims['idle'][0][0]
        for f in self.anims['dizzy'][0]:
            self.assertGreaterEqual(_count(f, P['star']), 8)
            self.assertGreater(_count(f, P['tongue']), 0)
            self.assertGreaterEqual(_count(f, P['spiral']), 10)                # los dos ojos, en espiral
        self.assertEqual(_count(idle, P['spiral']), 0)

    def test_ojos_desorbitados_de_distinto_tamano(self):
        """Dos blancos de ojo de distinto tamaño (uno claramente mayor), en idle y en el retrato."""
        for img in (self.anims['idle'][0][0], monster_tormenta.portrait()):
            pts = _pixels(img, P['sclera'])
            mid = (min(x for x, _y in pts) + max(x for x, _y in pts)) / 2
            left = sum(1 for x, _y in pts if x < mid)
            right = len(pts) - left
            self.assertGreater(right, left * 1.4)

    def test_los_cuernitos_asoman_por_encima_de_la_cabeza(self):
        for name, f in _frames():
            if name == 'spin':
                continue
            top = f.getbbox()[1]
            self.assertTrue(any(y <= top + 3 for _x, y in _pixels(f, P['cream'])), name)
            self.assertGreater(_count(f, P['horn_ring']), 2, f'{name}: el anillo oscuro de los cuernos')

    def test_sin_hocico_la_boca_va_entre_los_ojos_y_el_collar(self):
        f = self.anims['idle'][0][0]
        sclera_x = [x for x, _y in _pixels(f, P['sclera'])]
        mouth = _pixels(f, P['mouth'])
        self.assertLessEqual(max(x for x, _y in mouth), max(sclera_x) + 3)   # la boca no sobresale de la cara: no hay morro

    def test_aulla_con_la_boca_al_cielo_y_suelta_ondas(self):
        idle_mouth = _top_of(self.anims['idle'][0][0], P['mouth'])
        howl = self.anims['howl'][0]
        for f in howl:
            self.assertLess(_top_of(f, P['mouth']), idle_mouth - 4)
            self.assertGreaterEqual(_count(f, P['mouth']), 15)
        self.assertTrue(all(_count(f, P['wave']) > 0 for f in howl[1:]))
        self.assertLess(howl[2].getbbox()[0] + 0, 52)

    def test_la_cabeza_se_echa_atras_al_aullar(self):
        idle_h = _pixels(self.anims['idle'][0][0], P['horn_ring'])
        howl_h = _pixels(self.anims['howl'][0][2], P['horn_ring'])
        self.assertLess(min(x for x, _y in howl_h), min(x for x, _y in idle_h) - 2)

    def test_la_carrera_es_impredecible(self):
        run = self.anims['run'][0]
        for i in range(len(run)):
            self.assertLess(_iou(run[i], run[(i + 1) % len(run)]), 0.85, i)

    def test_aterriza_torcida(self):
        """El último cuadro del salto: un pie más bajo que el otro."""
        f = self.anims['jump'][0][2]
        px = f.load()

        def bottom(x0, x1):
            return max(y for x in range(x0, x1) for y in range(f.size[1]) if px[x, y][3])
        self.assertGreater(bottom(14, 22) - bottom(29, 37), 1)

    def test_nada_toca_el_borde_de_arriba_ni_los_lados(self):
        for name, f in _frames():
            w, h = f.size
            px = f.load()
            self.assertFalse(any(px[x, 0][3] for x in range(w)), f'{name}: fila 0')
            self.assertFalse(any(px[0, y][3] or px[w - 1, y][3] for y in range(h)), f'{name}: columna del borde')

    def test_sin_negro_puro(self):
        for name, f in _frames() + [('retrato', monster_tormenta.portrait())]:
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
        b = monster_tormenta.animations()
        for name, (fs, _fps) in self.anims.items():
            for f, g in zip(fs, b[name][0]):
                self.assertEqual(f.tobytes(), g.tobytes(), name)
        self.assertEqual(monster_tormenta.portrait().tobytes(), monster_tormenta.portrait().tobytes())


if __name__ == '__main__':
    unittest.main()
