"""Pruebas del prototipo de Maryluna-monstruo: contrato de la manada (celda, pies, animaciones) y lo que dice su ficha (diminuta, la
más pequeña de las hechas, con las **orejas gigantes** en «V» que son lo más alto de su silueta y giran según la pose; distinta del
bolón de Nannukk, del huevo de Zack, del cojín de Kiana, del cuerpo largo de Tony y de las orejitas torcidas de Romeo; los dos
cuernitos; el collar fucsia siempre; el aullido con la cabeza atrás; `listen` (su poder) y `scared` (los truenos))."""
import unittest

from PIL import Image

import monster_kiana
import monster_maryluna
import monster_nannukk
import monster_romeo
import monster_tony
import monster_zack
from monster_maryluna import P

CONTRATO = {'run', 'jump', 'hurt', 'idle', 'happy'}
EXTRA = {'howl', 'listen', 'scared'}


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
    return [(name, f) for name, (fs, _fps) in monster_maryluna.animations().items() for f in fs]


def _ears(img):
    """Píxeles de oreja: el canela de fuera de las dos y el dentro oscuro."""
    return [p for c in ('coat', 'coat_mid', 'ear_in', 'ear_far_in') for p in _pixels(img, P[c])]


def _head_x(img):
    """El centro de la cabeza en x: el medio de los anillos de los dos cuernitos."""
    xs = [x for x, _y in _pixels(img, P['horn_ring'])]
    return sum(xs) / len(xs)


class MonsterMarylunaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.anims = monster_maryluna.animations()

    def test_trae_las_animaciones_del_contrato_y_las_extra_de_su_ficha(self):
        self.assertEqual(set(self.anims), CONTRATO | EXTRA)
        sizes = {'run': 4, 'jump': 3, 'hurt': 2, 'idle': 2, 'happy': 2, 'howl': 3, 'listen': 2, 'scared': 2}
        for name, n in sizes.items():
            self.assertEqual(len(self.anims[name][0]), n, name)

    def test_todos_los_cuadros_miden_su_celda(self):
        for name, f in _frames():
            self.assertEqual(f.size, monster_maryluna.META['cell'], name)

    def test_la_celda_es_de_su_talla(self):
        """Lienzo de 39×33: en el pack da 41×34 (alto 33, dentro de 31–34), la celda de la Maryluna perra."""
        self.assertEqual(monster_maryluna.META['cell'], (39, 33))

    def test_el_retrato_mide_32_por_32(self):
        self.assertEqual(monster_maryluna.portrait().size, (32, 32))

    def test_los_pies_quedan_en_la_ultima_fila_salvo_en_el_aire(self):
        _w, h = monster_maryluna.META['cell']
        air = {('jump', 1), ('jump', 2), ('happy', 0)}
        for name, (fs, _fps) in self.anims.items():
            for i, f in enumerate(fs):
                bottom = f.getbbox()[3]
                if (name, i) in air:
                    self.assertLess(bottom, h, f'{name} {i}')
                else:
                    self.assertEqual(bottom, h, f'{name} {i}')

    def test_es_la_mas_pequena_de_las_hechas(self):
        h = monster_maryluna.META['cell'][1]
        for mod in (monster_romeo, monster_tony, monster_kiana, monster_zack, monster_nannukk):
            self.assertLess(h, mod.animations()['idle'][0][0].size[1], mod.__name__)

    def test_su_silueta_es_distinta_de_los_demas(self):
        for anim in ('run', 'idle'):
            mine = _shape(self.anims[anim][0][0])
            for mod in (monster_nannukk, monster_zack, monster_kiana, monster_tony, monster_romeo):
                other = _shape(mod.animations()[anim][0][0])
                self.assertLess(len(mine & other) / len(mine | other), 0.8, f'{anim} {mod.__name__}')

    def test_el_collar_fucsia_se_ve_en_todas_las_poses(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['collar']), 10, name)
            self.assertGreaterEqual(_count(f, P['collar_black']), 2, f'{name}: la pieza negra')
            self.assertGreaterEqual(_count(f, P['tag']), 1, f'{name}: la argolla')
        self.assertGreaterEqual(_count(monster_maryluna.portrait(), P['collar']), 8)

    def test_las_orejas_gigantes_son_lo_mas_alto_y_casi_tan_grandes_como_ella(self):
        """De pie, las orejas llegan más arriba que los cuernitos, abren más que la cabeza y ocupan mucho del dibujo."""
        for name in ('idle', 'run', 'happy', 'listen'):
            for f in self.anims[name][0]:
                ears = _ears(f)
                horn_top = _top_of(f, P['cream'])
                self.assertLess(min(y for _x, y in ears), horn_top, f'{name}: las orejas por encima de los cuernitos')
                x0, y0, x1, y1 = f.getbbox()
                self.assertGreaterEqual(len(_pixels(f, P['ear_in'])) + len(_pixels(f, P['ear_far_in'])), 30, name)
                if name != 'run':                                   # al correr van echadas atrás: más planas
                    self.assertGreater(max(y for _x, y in ears) - min(y for _x, y in ears), (y1 - y0) // 2, name)

    def test_en_v_al_estar_quieta(self):
        """Quieta, una oreja a cada lado: el dentro oscuro asoma a la izquierda y a la derecha de la cara."""
        f = self.anims['idle'][0][0]
        far = [x for x, _y in _pixels(f, P['ear_far_in'])]
        near = [x for x, _y in _pixels(f, P['ear_in'])]
        self.assertGreater(min(near) - max(far), 6)

    def test_las_orejas_giran_segun_la_pose(self):
        """Hacia atrás al correr, pegadas a la cabeza con el susto (bajan) y erguidas al escuchar."""
        def ear_top(f):
            return min(y for _x, y in _ears(f))
        idle = ear_top(self.anims['idle'][0][0])
        self.assertGreater(ear_top(self.anims['scared'][0][0]), idle + 4)
        self.assertLessEqual(ear_top(self.anims['listen'][0][0]), idle)
        idle_f = self.anims['idle'][0][0]
        for run in self.anims['run'][0]:                    # medido desde el centro de la cabeza: al correr la cabeza va delante
            self.assertLess(max(x for x, _y in _pixels(run, P['ear_in'])) - _head_x(run),
                            max(x for x, _y in _pixels(idle_f, P['ear_in'])) - _head_x(idle_f) - 4)

    def test_los_cuernitos_asoman_por_encima_de_la_cabeza(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['horn_ring']), 4, name)
            ring_top = _top_of(f, P['horn_ring'])
            self.assertTrue(any(y < ring_top - 2 for _x, y in _pixels(f, P['cream'])), name)

    def test_aulla_con_la_boca_al_cielo_y_suelta_ondas(self):
        idle_mouth = _top_of(self.anims['idle'][0][0], P['mouth'])
        howl = self.anims['howl'][0]
        for f in howl:
            self.assertLess(_top_of(f, P['mouth']), idle_mouth - 4)
            self.assertGreaterEqual(_count(f, P['mouth']), 8)
        self.assertTrue(all(_count(f, P['wave']) > 0 for f in howl[1:]))

    def test_escucha_y_le_llegan_las_ondas(self):
        for f in self.anims['listen'][0]:
            self.assertGreater(_count(f, P['wave']), 6)
        self.assertGreater(_count(self.anims['listen'][0][1], P['star']), 4)

    def test_el_trueno_la_asusta_y_tiembla(self):
        a, b = self.anims['scared'][0]
        self.assertGreater(_count(a, P['bolt']), 3)
        self.assertGreater(_count(a, P['cloud']), 6)
        self.assertNotEqual(min(x for x, _y in _pixels(a, P['horn_ring'])), min(x for x, _y in _pixels(b, P['horn_ring'])))
        self.assertTrue(all(_count(f, P['sound']) >= 4 for f in (a, b)))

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
        f = monster_maryluna.portrait()
        self.assertGreaterEqual(f.getbbox()[1], 1)

    def test_sin_negro_puro(self):
        for name, f in _frames() + [('retrato', monster_maryluna.portrait())]:
            self.assertNotIn((0, 0, 0), {px[:3] for px in f.getdata() if px[3]}, name)

    def test_sin_agujeros_dentro_del_cuerpo(self):
        for name, f in _frames() + [('retrato', monster_maryluna.portrait())]:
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

    def test_los_cuernitos_son_dos_nudos_separados(self):
        """Dos nudos con su anillo, separados ≥ 3 px: no dos orejitas de conejo pegadas."""
        for name, f in _frames() + [('retrato', monster_maryluna.portrait())]:
            xs = sorted({x for x, _y in _pixels(f, P['horn_ring'])})
            gaps = [b - a - 1 for a, b in zip(xs, xs[1:])]
            self.assertGreaterEqual(max(gaps), 3, name)

    def test_con_el_susto_las_orejas_quedan_a_los_dos_lados(self):
        """En `scared` las orejas van pegadas pero una a cada lado de la cara (nada de casco hacia un lado)."""
        for f in self.anims['scared'][0]:
            cx = _head_x(f)
            self.assertLess(max(x for x, _y in _pixels(f, P['ear_far_in'])), cx - 4)
            self.assertGreater(min(x for x, _y in _pixels(f, P['ear_in'])), cx + 4)

    def test_al_correr_conserva_algo_de_la_v(self):
        """Echadas atrás, pero las dos orejas siguen separadas (el dentro de la cercana a la derecha del de la lejana)."""
        for f in self.anims['run'][0]:
            self.assertGreaterEqual(min(x for x, _y in _pixels(f, P['ear_in'])) - max(x for x, _y in _pixels(f, P['ear_far_in'])), 4)

    def test_las_ondas_de_escuchar_no_tocan_la_oreja(self):
        ear = (P['coat'], P['coat_mid'], P['coat_dark'], P['ear_in'], P['ear_far_in'])
        for f in self.anims['listen'][0]:
            ears = {p for c in ear for p in _pixels(f, c)}
            for x, y in _pixels(f, P['wave']):
                self.assertFalse(any((x + dx, y + dy) in ears for dx in (-1, 0, 1) for dy in (-1, 0, 1)), (x, y))

    def test_al_aullar_echa_la_cabeza_atras(self):
        idle = self.anims['idle'][0][0]
        for f in self.anims['howl'][0][1:]:
            self.assertLessEqual(_head_x(f), _head_x(idle) - 2)
            self.assertLessEqual(_top_of(f, P['horn_ring']), _top_of(idle, P['horn_ring']) - 2)

    def test_sin_puntitos_blancos_sueltos(self):
        """Un solo mechón claro por oreja y un brillo por cuernito (el blanco `tooth` es el mismo que el brillo de los ojos, 3 por
        ojo): nada de ruido blanco que parpadee a 1×."""
        for name, f in _frames():
            self.assertLessEqual(_count(f, P['ear_tuft']), 2, name)
            self.assertLessEqual(_count(f, P['tooth']), 2 + 6, name)

    def test_la_mitad_de_abajo_tiene_piernas_y_zapatillas(self):
        """Bajo el cuerpo crema, piernas canela oscuras y zapatillas crema: tres bloques, no una masa crema."""
        h = monster_maryluna.META['cell'][1]
        for name in ('idle', 'run'):
            for f in self.anims[name][0]:
                low = [(x, y) for x, y in _pixels(f, P['coat_dark']) + _pixels(f, P['leg_far']) if y >= h - 6]
                self.assertGreaterEqual(len(low), 10, name)
                shoes = [p for p in _pixels(f, P['cream']) + _pixels(f, P['cream_shade']) if p[1] >= h - 6]
                self.assertGreaterEqual(len(shoes), 6, name)
                self.assertLessEqual(len(_pixels(f, P['coat_light'])), 8, name)

    def test_el_collar_del_retrato_va_en_arco_bajo_la_barbilla(self):
        f = monster_maryluna.portrait()
        pts = _pixels(f, P['collar'])
        self.assertLess(max(y for _x, y in pts), f.size[1] - 3)              # no pegado al borde de abajo, como un suelo
        xs = sorted({x for x, _y in pts})
        edge = min(y for x, y in pts if x in (xs[0], xs[-1]))
        mid = max(y for x, y in pts if abs(x - (xs[0] + xs[-1]) / 2) <= 1)
        self.assertGreater(mid, edge + 1)                                      # baja por el medio: un arco, no una barra

    def test_las_orejas_son_altas_y_en_punta_roma_no_triangulos_de_zorro(self):
        """Una oreja sola, de pie: como en las fotos, **alta y en punta** (mucho más alta que ancha y afilándose arriba), pero la
        punta es roma (≥ 3 px, nada de pico de 1 px) y nace estrecha (la base, más estrecha que lo más ancho): no el triángulo de
        fenec/chihuahua, ancho abajo."""
        from PIL import ImageDraw
        from pixel import layer
        im = layer(16, 20)
        monster_maryluna._ear(ImageDraw.Draw(im), 8, 18, 0, 14, False, w=4)
        rows = {}
        for x, y in [(x, y) for y in range(20) for x in range(16) if im.getpixel((x, y))[3]]:
            rows.setdefault(y, []).append(x)
        width = {y: max(xs) - min(xs) + 1 for y, xs in rows.items()}
        top, base = min(width), max(width)
        widest = max(width.values())
        self.assertGreaterEqual(base - top + 1, 2 * widest - 4, 'alta: casi el doble de alta que de ancha')
        self.assertLessEqual(width[base], widest - 2, 'nace estrecha: la base, más estrecha que lo más ancho')
        self.assertGreaterEqual(width[top], 3, 'la punta, roma (no un pico de 1 px)')
        self.assertLess(sum(width[y] for y in range(top, top + 4)), sum(width[y] for y in range(base - 3, base + 1)),
                        'se afila hacia arriba: en punta')

    def test_las_orejas_sobresalen_muy_por_encima_de_la_cabeza(self):
        """De pie, la oreja sube ≥ 6 px por encima del anillo de los cuernitos (antes 4–5): alta, como en las fotos."""
        for name in ('idle', 'listen'):
            for f in self.anims[name][0]:
                ear_top = min(y for _x, y in _ears(f))
                self.assertGreaterEqual(_top_of(f, P['horn_ring']) - ear_top, 6, name)

    def test_el_dentro_de_la_oreja_contrasta_con_el_canela(self):
        """A 1× el dentro rosa tenía que leerse contra el canela: más claro que el canela de fuera (no un rosa tostado más oscuro)."""
        def lum(c):
            return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
        self.assertGreater(lum(P['ear_in']) - lum(P['coat']), 8)
        self.assertGreater(P['ear_in'][0] - P['ear_in'][2], 60)            # rosa, no beige

    def test_al_correr_el_cuernito_derecho_se_lee_aparte_de_la_oreja(self):
        """En `run` la oreja de delante pasa por detrás del cuernito derecho: el nudo crema lleva su propio contorno, sin tocar el
        rosa ni el canela de la oreja."""
        ear = {P[c][:3] for c in ('coat', 'ear_in', 'ear_rib')}
        for i, f in enumerate(self.anims['run'][0]):
            px = f.load()
            cx = _head_x(f)
            knot = [(x, y) for x, y in _pixels(f, P['cream']) if x > cx and y < _top_of(f, P['horn_ring'])]
            self.assertGreaterEqual(len(knot), 4, i)
            for x, y in knot:
                for dx, dy in ((1, 0), (-1, 0), (0, -1)):
                    self.assertNotIn(px[x + dx, y + dy][:3], ear, (i, x, y))

    def test_al_aullar_la_o_queda_limpia_sobre_la_cara(self):
        """La «O» del aullido no toca el dentro de ninguna oreja (antes la oreja de delante pasaba por la boca)."""
        for f in self.anims['howl'][0]:
            inner = set(_pixels(f, P['ear_in']) + _pixels(f, P['ear_far_in']))
            for x, y in _pixels(f, P['mouth']):
                self.assertFalse(any((x + dx, y + dy) in inner for dx in (-1, 0, 1) for dy in (-1, 0, 1)), (x, y))

    def test_el_collar_es_fino_como_en_la_foto(self):
        """El collar de la foto es una cinta fina: 1 px de fucsia por columna (antes una banda de 2–3 px)."""
        for name, f in _frames():
            cols = {}
            for x, y in _pixels(f, P['collar']):
                cols[x] = cols.get(x, 0) + 1
            self.assertLessEqual(max(cols.values()), 2, name)
            self.assertLessEqual(sum(1 for v in cols.values() if v > 1), 3, name)

    def test_el_dentro_de_la_oreja_es_rosa_con_su_pliegue(self):
        """El dentro ya no es el marrón oscuro de una oreja de perro: rosa (otro tono que el canela), con un pliegue claro."""
        r, g, b, _a = P['ear_in']
        self.assertGreater(r - g, 60)
        self.assertGreater(sum(P['ear_in'][:3]), sum(P['coat_dark'][:3]))
        for name in ('idle', 'happy', 'listen', 'jump'):
            for f in self.anims[name][0]:
                self.assertGreaterEqual(_count(f, P['ear_rib']) + _count(f, P['ear_rib_far']), 6, name)

    def test_sin_lomo_ni_cola_detras(self):
        """El cuerpo va debajo de la cabeza, como un bichito de pie: nada de lomo de perrito sentado ni pompón de cola detrás."""
        for name in ('idle', 'happy', 'listen', 'jump', 'scared', 'run'):
            for f in self.anims[name][0]:
                body = _pixels(f, P['body']) + _pixels(f, P['body_shade'])
                self.assertGreaterEqual(min(x for x, _y in body), _head_x(f) - 7, name)

    def test_quieta_lleva_las_manitas_al_pecho(self):
        """De pie, las manoplas suben al pecho, justo bajo el collar y pegadas a la barriga (no colgando a los lados como patas
        delanteras de un perrito sentado)."""
        for f in self.anims['idle'][0]:
            body = _pixels(f, P['body'])
            x0, x1 = min(x for x, _y in body), max(x for x, _y in body)
            collar = _top_of(f, P['collar'])
            hand = [(x, y) for x, y in _pixels(f, P['cream']) if collar < y < f.size[1] - 4]
            self.assertTrue(hand)
            self.assertLessEqual(min(y for _x, y in hand), collar + 4)
            self.assertTrue(all(x0 - 2 <= x <= x1 + 4 for x, _y in hand))

    def test_el_retrato_deja_margen_en_las_columnas_0_y_31(self):
        """Pulido 3: las orejas del retrato, 1 px hacia dentro (antes tocaban los dos bordes)."""
        x0, _y0, x1, _y1 = monster_maryluna.portrait().getbbox()
        self.assertGreaterEqual(x0, 1)
        self.assertLessEqual(x1, 31)

    def test_el_anillo_de_los_cuernitos_contrasta_con_el_contorno_y_el_canela(self):
        """Pulido 3: el anillo berenjena se separa del contorno y del canela oscuro (antes un marrón que se fundía con ellos)."""
        ring = P['horn_ring']
        for other in (P['outline'], P['coat_dark']):
            self.assertGreater(sum(abs(a - b) for a, b in zip(ring[:3], other[:3])), 90)

    def test_es_determinista(self):
        b = monster_maryluna.animations()
        for name, (fs, _fps) in self.anims.items():
            for f, g in zip(fs, b[name][0]):
                self.assertEqual(f.tobytes(), g.tobytes(), name)
        self.assertEqual(monster_maryluna.portrait().tobytes(), monster_maryluna.portrait().tobytes())


if __name__ == '__main__':
    unittest.main()
