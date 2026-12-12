"""Pruebas del prototipo de Luna-monstruo: contrato de la manada (celda, pies, animaciones) y lo que dice su ficha (la más pequeña,
una **piraña con patas**: un solo cuerpo redondo y ancho, con la boca ancha de piraña y **un solo dientito cuadrado y romo**, sin
colmillos; la aletita baja detrás; distinta del bolón de Nannukk, del huevo de Zack, del cojín de Kiana, del cuerpo largo de Tony,
de las orejitas torcidas de Romeo, de las orejas gigantes de Maryluna, de Tormenta y de Chocolate; los dos cuernitos; el collar
rosado suave siempre; el aullido con la cabeza atrás; `bite` (su poder: el mordisco, a una galletita))."""
import importlib
import unittest
from pathlib import Path

from PIL import Image

import monster_choco
import monster_kiana
import monster_luna
import monster_maryluna
import monster_nannukk
import monster_romeo
import monster_tony
import monster_tormenta
import monster_zack
from monster_luna import P

CONTRATO = {'run', 'jump', 'hurt', 'idle', 'happy'}
EXTRA = {'howl', 'bite'}
OTROS = (monster_nannukk, monster_zack, monster_kiana, monster_tony, monster_romeo, monster_maryluna, monster_tormenta,
         monster_choco)
# todos los monstruos hechos (los que haya en la carpeta, Gatita incluida), menos Luna y el kit
TODOS = [importlib.import_module(p.stem) for p in sorted(Path(__file__).resolve().parent.glob('monster_*.py'))
         if p.stem not in ('monster_kit', 'monster_luna')]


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
    return [(name, f) for name, (fs, _fps) in monster_luna.animations().items() for f in fs]


def _head_x(img):
    """El centro de la cabeza en x: el medio de los anillos de los dos cuernitos."""
    xs = [x for x, _y in _pixels(img, P['horn_ring'])]
    return sum(xs) / len(xs)


class MonsterLunaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.anims = monster_luna.animations()

    def test_trae_las_animaciones_del_contrato_y_las_extra_de_su_ficha(self):
        self.assertEqual(set(self.anims), CONTRATO | EXTRA)
        sizes = {'run': 4, 'jump': 3, 'hurt': 2, 'idle': 2, 'happy': 2, 'howl': 3, 'bite': 2}
        for name, n in sizes.items():
            self.assertEqual(len(self.anims[name][0]), n, name)

    def test_todos_los_cuadros_miden_su_celda(self):
        for name, f in _frames():
            self.assertEqual(f.size, monster_luna.META['cell'], name)

    def test_la_celda_es_de_su_talla(self):
        """Lienzo de 36×31: en el pack da 38×32 (alto 31, dentro de 29–32), la celda de la Luna perra."""
        self.assertEqual(monster_luna.META['cell'], (36, 31))

    def test_el_retrato_mide_32_por_32(self):
        self.assertEqual(monster_luna.portrait().size, (32, 32))

    def test_los_pies_quedan_en_la_ultima_fila_salvo_en_el_aire(self):
        _w, h = monster_luna.META['cell']
        air = {('jump', 1), ('jump', 2), ('happy', 0)}
        for name, (fs, _fps) in self.anims.items():
            for i, f in enumerate(fs):
                bottom = f.getbbox()[3]
                if (name, i) in air:
                    self.assertLess(bottom, h, f'{name} {i}')
                else:
                    self.assertEqual(bottom, h, f'{name} {i}')

    def test_es_la_mas_pequena_de_las_hechas(self):
        h = monster_luna.META['cell'][1]
        for mod in OTROS:
            self.assertLess(h, mod.animations()['idle'][0][0].size[1], mod.__name__)

    def test_su_silueta_es_distinta_de_los_demas(self):
        for anim in ('run', 'idle'):
            mine = _shape(self.anims[anim][0][0])
            for mod in OTROS:
                other = _shape(mod.animations()[anim][0][0])
                self.assertLess(len(mine & other) / len(mine | other), 0.75, f'{anim} {mod.__name__}')

    def test_su_silueta_se_aleja_de_los_demas_tambien_quieta_y_en_el_salto(self):
        """Ronda 2: la forma (recortada y llevada a 24×24) queda por debajo de 0,72 frente a todos en `run 0`, en los dos de
        `idle` y en los tres de `jump` (`jump 1` estaba a 0,78 de Romeo e `idle` a 0,72–0,73 de varios)."""
        picks = [('run', 0), ('idle', 0), ('idle', 1), ('jump', 0), ('jump', 1), ('jump', 2)]
        for anim, i in picks:
            mine = _shape(self.anims[anim][0][i])
            for mod in OTROS:
                fs = mod.animations()[anim][0]
                other = _shape(fs[min(i, len(fs) - 1)])
                self.assertLess(len(mine & other) / len(mine | other), 0.72, f'{anim} {i} {mod.__name__}')

    def test_en_la_carrera_su_silueta_se_aleja_de_todos_los_monstruos(self):
        """Pulido: los cuatro cuadros de `run` (forma recortada y llevada a 24×24, como arriba) quedan a ≤ 0,70 de **cualquier**
        cuadro de `run` de cada uno de los demás monstruos hechos (antes `run 1–3` iban a 0,73–0,74 de Kiana, el cojín)."""
        self.assertGreaterEqual(len(TODOS), 9)
        for i, f in enumerate(self.anims['run'][0]):
            mine = _shape(f)
            for mod in TODOS:
                for j, g in enumerate(mod.animations()['run'][0]):
                    other = _shape(g)
                    self.assertLessEqual(len(mine & other) / len(mine | other), 0.70, f'run {i} vs {mod.__name__} run {j}')

    def test_todas_las_poses_comunes_se_alejan_de_la_misma_pose_de_los_demas(self):
        """Pulido 2: cada cuadro de `idle`, `run`, `jump`, `hurt`, `happy` y `howl` (forma recortada y llevada a 24×24) queda a
        ≤ 0,71 de **cualquier** cuadro de la misma pose de cada uno de los demás monstruos (antes `happy 0` iba a 0,78 de Kiana,
        `hurt 0` a 0,75 de Zack y `howl` a 0,75 de Tormenta). El techo real es `jump 1` (0,707 con Tormenta): con los pies
        recogidos ≥ 4 px no bajaba de 0,70; las demás quedan ≤ 0,694."""
        for anim in ('idle', 'run', 'jump', 'hurt', 'happy', 'howl'):
            for i, f in enumerate(self.anims[anim][0]):
                mine = _shape(f)
                for mod in TODOS:
                    for j, g in enumerate(mod.animations().get(anim, ((),))[0]):
                        other = _shape(g)
                        self.assertLessEqual(len(mine & other) / len(mine | other), 0.71,
                                             f'{anim} {i} vs {mod.__name__} {anim} {j}')

    def test_en_la_carrera_va_en_alto_sobre_las_piernecitas(self):
        """Pececito con patas: al correr el cuerpo va ≥ 2 px más alto que quieta (se ve el hueco bajo la panza)."""
        idle = max(y for _x, y in _pixels(self.anims['idle'][0][0], P['belly']))
        for i, f in enumerate(self.anims['run'][0]):
            self.assertLessEqual(max(y for _x, y in _pixels(f, P['belly'])), idle - 2, i)

    def test_en_la_carrera_la_mandibula_va_mas_adelantada(self):
        """De perfil, corriendo, la mandíbula de piraña asoma ≥ 2 px más por delante de los ojos que quieta."""
        def lead(f):
            low = max(y for _x, y in _pixels(f, P['mouth']))
            jaw = max(x for x, y in _pixels(f, P['face']) if y >= low - 1)
            return jaw - max(x for x, _y in _pixels(f, P['pupil']))
        for i, f in enumerate(self.anims['run'][0]):
            self.assertGreaterEqual(lead(f), lead(self.anims['idle'][0][0]) + 2, i)

    def test_la_cola_de_pez_coletea_en_cada_cuadro_de_la_carrera(self):
        """La cola cambia en cada cuadro de `run` (arriba, al medio abierta, abajo, al medio): medida respecto a la cabeza, para
        que no cuente el bote."""
        tails = set()
        for f in self.anims['run'][0]:
            fin, ring = _pixels(f, P['fin']), _top_of(f, P['horn_ring'])
            x0 = min(x for x, _y in fin)
            tails.add(frozenset((x - x0, y - ring) for x, y in fin))
        self.assertEqual(len(tails), len(self.anims['run'][0]))

    def test_la_mandibula_de_pirana_va_adelantada_con_el_dientito_delante(self):
        """La piraña (no el hámster): la mandíbula de abajo, canosa, asoma por delante de la boca y el dientito va en la punta,
        no al centro (el incisivo de roedor)."""
        for name in ('idle', 'run', 'jump'):
            for f in self.anims[name][0]:
                mouth = _pixels(f, P['mouth'])
                front, low = max(x for x, _y in mouth), max(y for _x, y in mouth)
                jaw = [x for x, y in _pixels(f, P['face']) if y >= low - 1]
                self.assertGreater(max(jaw), front, f'{name}: la mandíbula asoma por delante')
                teeth = [x for x, y in _pixels(f, P['tooth']) if y >= low - 3]
                self.assertGreaterEqual(min(teeth), front - 1, f'{name}: el dientito en la punta')

    def test_el_retrato_tiene_aletitas_de_pez(self):
        f = monster_luna.portrait()
        fin = _pixels(f, P['fin'])
        mid = f.size[0] / 2
        self.assertGreaterEqual(len([x for x, _y in fin if x < mid]), 4, 'izquierda')
        self.assertGreaterEqual(len([x for x, _y in fin if x > mid]), 4, 'derecha')

    def test_el_ceno_se_ve(self):
        """El ceño de «feroz de mentira», oscuro y de ≥ 8 px, en la pose quieta."""
        self.assertGreaterEqual(_count(self.anims['idle'][0][0], P['brow']), 8)

    def test_el_collar_va_pegado_bajo_la_boca(self):
        """Al cuello, no en la panza: el collar empieza a ≤ 2 filas del borde de abajo de la boca (salvo al aullar)."""
        for name, f in _frames():
            if name == 'howl':
                continue
            low = max(y for _x, y in _pixels(f, P['mouth']))
            self.assertLessEqual(_top_of(f, P['collar']) - low, 2, name)

    def test_en_el_salto_recoge_los_pies(self):
        h = monster_luna.META['cell'][1]
        self.assertLessEqual(self.anims['jump'][0][1].getbbox()[3], h - 4)

    def test_es_mas_ancha_que_alta_como_una_pirana(self):
        """El cuerpo de piraña: de pie, la silueta es más ancha que alta (Maryluna y Romeo son más altos que anchos)."""
        for name in ('idle', 'run'):
            for f in self.anims[name][0]:
                x0, y0, x1, y1 = f.getbbox()
                self.assertGreater(x1 - x0, y1 - y0, name)

    def test_el_collar_rosado_suave_se_ve_en_todas_las_poses(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['collar']), 10, name)
            self.assertGreaterEqual(_count(f, P['tag']), 1, f'{name}: la argolla')
        self.assertGreaterEqual(_count(monster_luna.portrait(), P['collar']), 8)

    def test_una_costura_crema_separa_el_collar_de_la_boca(self):
        """Pulido 3: sobre el collar, en la columna de la argolla, hay una costura de crema sombreado (no rosa pegado a la
        mandíbula, que a 1× se leía como lengua); el rosa del centro son 2 filas como mucho."""
        for name, f in _frames():
            if name in ('howl', 'bite'):
                continue
            px = f.load()
            tx = min(x for x, _y in _pixels(f, P['tag']))
            col = [y for x, y in _pixels(f, P['collar']) if x == tx]
            self.assertEqual(px[tx, min(col) - 1][:3], P['cream_shade'][:3], name)
            self.assertLessEqual(len(col), 2, name)

    def test_en_el_golpe_los_ojos_son_una_x(self):
        """Pulido 3: los ojos de `hurt` son una X real de 3×3 (las «≡» de antes decían «dormida»)."""
        x_ = {(0, 0), (2, 0), (1, 1), (0, 2), (2, 2)}
        for f in self.anims['hurt'][0]:
            w, h = f.size
            px = f.load()
            hits = sum(1 for y in range(h - 2) for x in range(w - 2)
                       if all((px[x + i, y + j][:3] == P['outline'][:3]) == ((i, j) in x_) for i in range(3) for j in range(3)))
            self.assertGreaterEqual(hits, 2)

    def test_quieta_la_cola_es_la_pequena(self):
        """Pulido 3: la cola grande, solo en `run` y `jump`; quieta ocupa menos que en la versión 2 (584 px en `idle 0`)."""
        self.assertLess(sum(1 for px in self.anims['idle'][0][0].getdata() if px[3]), 584)

    def test_el_collar_va_bajo_la_boca(self):
        """Al cuello, bajo la boca (no tapándola): el collar empieza por debajo de lo más alto de la boca."""
        for name, f in _frames():
            self.assertGreater(_top_of(f, P['collar']), _top_of(f, P['mouth']), name)

    def test_la_boca_de_pirana_es_ancha_y_con_un_solo_dientito_romo(self):
        """Su exageración: la boca ancha (≥ 9 px) y un solo dientito cuadrado de 2×2 como mucho (sin colmillos ni picos)."""
        for name in ('idle', 'run', 'jump', 'bite'):
            for f in self.anims[name][0]:
                xs = [x for x, _y in _pixels(f, P['mouth'])]
                self.assertGreaterEqual(max(xs) - min(xs) + 1, 9, name)
        for name, f in _frames() + [('retrato', monster_luna.portrait())]:
            if name == 'howl':
                continue
            teeth = _pixels(f, P['tooth'])
            mouth = set(_pixels(f, P['mouth']))
            # el dientito: dentro de la boca, en un bloque de 2×2 o menos (el blanco `tooth` es también el brillo del cuernito)
            in_mouth = [(x, y) for x, y in teeth if any((x + dx, y + dy) in mouth for dx in (-1, 0, 1) for dy in (-1, 0, 1))]
            self.assertGreaterEqual(len(in_mouth), 1, name)
            xs, ys = {x for x, _y in in_mouth}, {y for _x, y in in_mouth}
            self.assertLessEqual(len(xs), 2, f'{name}: un solo dientito')
            self.assertLessEqual(len(ys), 2, f'{name}: cuadrado, sin colmillo largo')

    def test_tiene_la_aletita_baja_detras(self):
        """La aletita de piraña va detrás y baja (por debajo de la cara): nada de cola de perro alzada."""
        for name, f in _frames():
            fin = _pixels(f, P['fin'])
            self.assertGreaterEqual(len(fin), 6, name)
            self.assertLess(max(x for x, _y in fin), _head_x(f) - 6, name)
            self.assertGreater(min(y for _x, y in fin), _top_of(f, P['horn_ring']) + 4, name)

    def test_los_cuernitos_asoman_por_encima_de_la_cabeza(self):
        for name, f in _frames():
            self.assertGreaterEqual(_count(f, P['horn_ring']), 4, name)
            ring_top = _top_of(f, P['horn_ring'])
            self.assertTrue(any(y < ring_top - 2 for _x, y in _pixels(f, P['cream'])), name)

    def test_los_cuernitos_son_dos_nudos_separados(self):
        for name, f in _frames() + [('retrato', monster_luna.portrait())]:
            xs = sorted({x for x, _y in _pixels(f, P['horn_ring'])})
            gaps = [b - a - 1 for a, b in zip(xs, xs[1:])]
            self.assertGreaterEqual(max(gaps), 1, name)

    def test_aulla_con_la_boca_al_cielo_y_suelta_ondas(self):
        idle_mouth = _top_of(self.anims['idle'][0][0], P['mouth'])
        howl = self.anims['howl'][0]
        for f in howl:
            self.assertLess(_top_of(f, P['mouth']), idle_mouth - 4)
            self.assertGreaterEqual(_count(f, P['mouth']), 8)
        self.assertTrue(all(_count(f, P['wave']) > 0 for f in howl[1:]))

    def test_al_aullar_echa_la_cabeza_atras(self):
        idle = self.anims['idle'][0][0]
        for f in self.anims['howl'][0][1:]:
            self.assertLessEqual(_head_x(f), _head_x(idle) - 2)
            self.assertLessEqual(_top_of(f, P['horn_ring']), _top_of(idle, P['horn_ring']) - 2)

    def test_muerde_una_galletita(self):
        """`bite`: abre la boca grande ante la galleta y luego ¡ñam!, con la galleta mordida y migas."""
        a, b = self.anims['bite'][0]
        self.assertGreater(_count(a, P['mouth']), _count(self.anims['idle'][0][0], P['mouth']))
        self.assertGreaterEqual(_count(a, P['crumb_light']), 15)
        self.assertLess(_count(b, P['crumb_light']), _count(a, P['crumb_light']))
        self.assertGreaterEqual(_count(b, P['debris']), 4)

    def test_la_carrera_mueve_la_silueta(self):
        run = self.anims['run'][0]
        for i in range(len(run)):
            self.assertLess(_iou(run[i], run[(i + 1) % len(run)]), 0.9, i)

    def test_pasitos_cortos(self):
        """Corre con pasitos muy cortos: las zapatillas nunca abarcan más de 15 px."""
        h = monster_luna.META['cell'][1]
        for f in self.anims['run'][0]:
            shoes = [x for x, y in _pixels(f, P['cream']) + _pixels(f, P['cream_shade']) if y >= h - 3]
            self.assertLessEqual(max(shoes) - min(shoes), 14)

    def test_nada_toca_el_borde_de_arriba_ni_los_lados(self):
        for name, f in _frames() + [('retrato', monster_luna.portrait())]:
            w, h = f.size
            px = f.load()
            self.assertFalse(any(px[x, 0][3] for x in range(w)), f'{name}: fila 0')
            self.assertFalse(any(px[0, y][3] or px[w - 1, y][3] for y in range(h)), f'{name}: columna del borde')

    def test_el_retrato_no_se_corta_arriba(self):
        self.assertGreaterEqual(monster_luna.portrait().getbbox()[1], 1)

    def test_el_collar_del_retrato_va_en_arco_bajo_la_barbilla(self):
        f = monster_luna.portrait()
        pts = _pixels(f, P['collar'])
        self.assertLess(max(y for _x, y in pts), f.size[1] - 3)
        xs = sorted({x for x, _y in pts})
        edge = min(y for x, y in pts if x in (xs[0], xs[-1]))
        mid = max(y for x, y in pts if abs(x - (xs[0] + xs[-1]) / 2) <= 1)
        self.assertGreater(mid, edge + 1)

    def test_sin_negro_puro(self):
        for name, f in _frames() + [('retrato', monster_luna.portrait())]:
            self.assertNotIn((0, 0, 0), {px[:3] for px in f.getdata() if px[3]}, name)

    def test_sin_agujeros_dentro_del_cuerpo(self):
        for name, f in _frames() + [('retrato', monster_luna.portrait())]:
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
        h = monster_luna.META['cell'][1]
        for name in ('idle', 'run'):
            for f in self.anims[name][0]:
                low = [(x, y) for x, y in _pixels(f, P['coat_dark']) + _pixels(f, P['leg_far']) if y >= h - 6]
                self.assertGreaterEqual(len(low), 8, name)
                shoes = [p for p in _pixels(f, P['cream']) + _pixels(f, P['cream_shade']) if p[1] >= h - 6]
                self.assertGreaterEqual(len(shoes), 6, name)

    def test_es_determinista(self):
        b = monster_luna.animations()
        for name, (fs, _fps) in self.anims.items():
            for f, g in zip(fs, b[name][0]):
                self.assertEqual(f.tobytes(), g.tobytes(), name)
        self.assertEqual(monster_luna.portrait().tobytes(), monster_luna.portrait().tobytes())


if __name__ == '__main__':
    unittest.main()
