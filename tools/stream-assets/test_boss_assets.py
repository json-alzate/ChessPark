"""Pruebas de los jefes de zona (M11): sprites, retrato, lo que tiran, escudos de armas y `bosses.json`.

    ./.venv/bin/python -m unittest test_boss_assets
"""
import json
import tempfile
import unittest
from itertools import combinations
from pathlib import Path

import boss_kit as bk
import export_bosses
from PIL import ImageDraw

from pack_common import compare
from pixel import layer

NANNUKK_CELL = (70, 56)
# HISTORIA.md, «Mapa»: un jefe por plan de ChessColate, del más rápido al más lento.
PLANES = {'ardilla': (1, 1), 'conejo': (2, 3), 'mono': (3, 5), 'caballo': (4, 10), 'elefante': (5, 20), 'tortuga': (6, 30)}
FRAMES = {'idle': 2, 'throw': 3, 'hurt': 2, 'defeated': 2}

BOSSES = export_bosses.bosses()
ANIMS = {m.META['animal']: m.animations() for m in BOSSES}
CRESTS = {m.META['animal']: export_bosses.crests(m) for m in BOSSES}


def _lum(c):
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


def _mask(img):
    return {(x, y) for y in range(img.size[1]) for x in range(img.size[0]) if img.getpixel((x, y))[3]}


def _all_images():
    for m in BOSSES:
        a = m.META['animal']
        for name, (frames, _fps) in ANIMS[a].items():
            for i, f in enumerate(frames):
                yield f'{a} {name}[{i}]', f
        yield f'{a} portrait', m.portrait()
        yield f'{a} projectile', export_bosses.projectile_strip(m)
        yield f'{a} crest', CRESTS[a][0]
        yield f'{a} crest-sm', CRESTS[a][1]


class BossSpritesTest(unittest.TestCase):
    def test_son_los_seis_jefes_con_su_zona_y_su_plan(self):
        self.assertEqual({m.META['animal']: (m.META['zone'], m.META['minutes']) for m in BOSSES}, PLANES)
        self.assertEqual([m.META['zone'] for m in BOSSES], [1, 2, 3, 4, 5, 6])

    def test_cuatro_animaciones_con_sus_cuadros(self):
        for a, anims in ANIMS.items():
            self.assertEqual(list(anims), list(FRAMES), a)
            for name, n in FRAMES.items():
                self.assertEqual(len(anims[name][0]), n, f'{a} {name}')
                self.assertGreater(anims[name][1], 0)

    def test_celda_unica_entre_1_3_y_1_6_veces_la_de_nannukk(self):
        for m in BOSSES:
            cw, ch = m.META['cell']
            self.assertTrue(1.3 <= cw / NANNUKK_CELL[0] <= 1.6, f'{m.META["animal"]} ancho {cw}')
            self.assertTrue(1.3 <= ch / NANNUKK_CELL[1] <= 1.6, f'{m.META["animal"]} alto {ch}')
            for name, (frames, _fps) in ANIMS[m.META['animal']].items():
                for f in frames:
                    self.assertEqual(f.size, (cw, ch), f'{m.META["animal"]} {name}')

    def test_mas_grandes_que_la_manada(self):
        """Lo opaco de cada jefe en reposo es más alto o más ancho que toda la celda de Nannukk (la más grande)."""
        for a, anims in ANIMS.items():
            x0, y0, x1, y1 = anims['idle'][0][0].getbbox()
            self.assertTrue(x1 - x0 > NANNUKK_CELL[0] or y1 - y0 > NANNUKK_CELL[1], a)

    def test_los_pies_en_la_ultima_fila(self):
        """Todas las poses de los jefes están en el suelo (también sentados y mareados en `defeated`)."""
        for a, anims in ANIMS.items():
            for name, (frames, _fps) in anims.items():
                for f in frames:
                    self.assertEqual(f.getbbox()[3], f.size[1], f'{a} {name}')

    def test_transparencia_alrededor(self):
        """Las esquinas de arriba de cada cuadro y del retrato son transparentes (el fondo del juego se ve)."""
        for label, img in _all_images():
            if 'crest' in label or 'projectile' in label:
                continue
            w, h = img.size
            for p in ((0, 0), (w - 1, 0)):
                self.assertEqual(img.getpixel(p)[3], 0, label)

    def test_al_lanzar_el_proyectil_sale_hacia_delante(self):
        """En el último cuadro de `throw` hay algo opaco en la franja derecha de la celda (lo que tiró, ya lejos)."""
        for a, anims in ANIMS.items():
            first, *_rest, last = anims['throw'][0]
            w, h = last.size
            right = lambda f: sum(1 for x in range(w - 12, w) for y in range(h) if f.getpixel((x, y))[3])
            self.assertGreater(right(last), right(first) + 20, a)

    def test_nada_toca_el_borde_de_arriba(self):
        """La fila 0 de cada cuadro es transparente: ni orejas, ni cola, ni estrellitas quedan aplastadas en una fila plana
        de contorno contra el borde de la celda."""
        for a, anims in ANIMS.items():
            for name, (frames, _fps) in anims.items():
                for i, f in enumerate(frames):
                    row = [x for x in range(f.size[0]) if f.getpixel((x, 0))[3]]
                    self.assertEqual(row, [], f'{a} {name}[{i}]')

    def test_al_soltar_el_proyectil_no_tapa_la_cara(self):
        """En `throw[1]` (soltar) el proyectil va delante de la mano, no de la boca: sus píxeles (lo que cambia al quitarlo)
        no pisan la cabeza dibujada sola en la misma pose (con su contorno: entre los dos contornos no queda ni un píxel
        compartido). La caja entera de la cabeza baja hasta el pecho (mofletes, trompa, cuello), por eso se mide la forma."""
        pose = bk.POSES['throw'][1]
        for m in BOSSES:
            a = m.META['animal']
            with_proj, without = m.frame(**pose), m.frame(**{**pose, 'proj': 0})
            w, h = with_proj.size
            proj = {(x, y) for y in range(h) for x in range(w) if with_proj.getpixel((x, y)) != without.getpixel((x, y))}
            self.assertGreater(len(proj), 40, a)
            (hx, hy), kw = m._head_at(**pose)
            alone = layer(m.W, m.H)
            m.head(ImageDraw.Draw(alone), hx, hy, **kw)
            head = _mask(bk.finish(alone, m.P))
            self.assertEqual(proj & head, set(), a)
            _x0, y0, _x1, y1 = m.head_box(**pose)
            self.assertGreater(min(y for _x, y in proj), (y0 + y1) / 2, f'{a}: el proyectil no sube a la altura de los ojos')
            self.assertEqual(ANIMS[a]['throw'][0][1].tobytes(), with_proj.tobytes(), a)

    def test_al_soltar_el_puno_no_llega_a_la_boca(self):
        """En `throw[1]` la boca va abierta (el esfuerzo): el puño de delante (con la manopla o el pulgar) queda al menos 3 px
        por debajo de la boca, para que no parezca que se come lo que lanza. Lo miden los jefes de brazo alto (`near_fist`)."""
        pose = bk.POSES['throw'][1]
        checked = 0
        for m in BOSSES:
            if not hasattr(m, 'near_fist'):
                continue
            a = m.META['animal']
            (hx, hy), kw = m._head_at(**pose)
            mouth = bk.mouth_box(m.head, (m.W, m.H), hx, hy, {m.P['mouth'], m.P['tongue']}, **kw)
            self.assertIsNotNone(mouth, a)
            fx, fy = m.near_fist(**pose)
            fist_top = fy - 7 + 1                              # el pulgar sube 7 px; +1 por el contorno del cuadro
            self.assertGreaterEqual(fist_top - mouth[3], 3, f'{a}: el puño llega a la boca')
            checked += 1
        self.assertGreaterEqual(checked, 2)

    def test_retrato_48_y_proyectil(self):
        for m in BOSSES:
            self.assertEqual(m.portrait().size, (48, 48))
            p0, p1 = m.projectile(0), m.projectile(1)
            self.assertEqual(p0.size, p1.size)
            self.assertLessEqual(max(p0.size), 16)
            self.assertNotEqual(p0.tobytes(), p1.tobytes(), 'el proyectil gira')

    def test_sin_negro_puro(self):
        for label, img in _all_images():
            black = [p for p in img.getdata() if p[3] and p[:3] == (0, 0, 0)]
            self.assertEqual(black, [], label)

    def test_siluetas_distintas(self):
        """Las siluetas en reposo, apoyadas en el mismo suelo y centradas, se solapan poco entre sí (IoU < 0,75)."""
        masks = {}
        for a, anims in ANIMS.items():
            f = anims['idle'][0][0]
            x0, _y0, x1, y1 = f.getbbox()
            cx = (x0 + x1) // 2
            masks[a] = {(x - cx, y - y1) for (x, y) in _mask(f)}
        for a, b in combinations(masks, 2):
            iou = len(masks[a] & masks[b]) / len(masks[a] | masks[b])
            self.assertLess(iou, 0.75, f'{a} y {b}: {iou:.2f}')

    def test_es_determinista(self):
        again = {m.META['animal']: m.animations() for m in BOSSES}
        for a, anims in ANIMS.items():
            for name, (frames, _fps) in anims.items():
                for fa, fb in zip(frames, again[a][name][0]):
                    self.assertEqual(fa.tobytes(), fb.tobytes(), f'{a} {name}')
        for m in BOSSES:
            self.assertEqual(m.portrait().tobytes(), m.portrait().tobytes())
            big, small = export_bosses.crests(m)
            self.assertEqual(big.tobytes(), CRESTS[m.META['animal']][0].tobytes())
            self.assertEqual(small.tobytes(), CRESTS[m.META['animal']][1].tobytes())


class CrestTest(unittest.TestCase):
    def test_tamanos_exactos(self):
        for a, (big, small) in CRESTS.items():
            self.assertEqual(big.size, (64, 72), a)
            self.assertEqual(small.size, (32, 36), a)

    def test_forma_de_escudo_opaca_y_esquinas_transparentes(self):
        """Dentro de la forma del escudo todo es opaco; fuera (las esquinas de abajo, a los lados de la punta) es transparente."""
        for a, crests in CRESTS.items():
            for img in crests:
                w, h = img.size
                shape = bk.shield_mask(w, h)
                for (x, y) in shape:
                    self.assertEqual(img.getpixel((x, y))[3], 255, f'{a} {w}x{h} ({x},{y})')
                for p in ((0, h - 1), (w - 1, h - 1), (0, 0)):
                    self.assertEqual(img.getpixel(p)[3], 0, f'{a} {w}x{h} {p}')

    def test_campo_por_zona_de_claro_y_calido_a_oscuro_y_frio(self):
        lums = [_lum(bk.FIELD[z]) for z in range(1, 7)]
        self.assertEqual(lums, sorted(lums, reverse=True))
        self.assertGreater(lums[0] - lums[-1], 80)
        first, last = bk.FIELD[1], bk.FIELD[6]
        self.assertGreater(first[0], first[2], 'la zona 1 es cálida (más rojo que azul)')
        self.assertGreater(last[2], last[0], 'la zona 6 es fría (más azul que rojo)')
        metal = [bk.METAL[z][1] for z in range(1, 7)]
        self.assertGreater(metal[0][0] - metal[0][2], 60, 'borde de oro en la 1')
        self.assertGreater(metal[5][2], metal[5][0], 'borde de plata (fría) en la 6')

    def test_colores_de_escudo_distintos(self):
        """El campo de cada escudo se ve en el escudo pequeño y los seis campos se distinguen entre sí."""
        for m in BOSSES:
            field = bk.FIELD[m.META['zone']]
            n = sum(1 for p in CRESTS[m.META['animal']][1].getdata() if p[3] and p[:3] == field[:3])
            self.assertGreaterEqual(n, 100, m.META['animal'])
        for a, b in combinations(range(1, 7), 2):
            fa, fb = bk.FIELD[a], bk.FIELD[b]
            dist = sum((fa[i] - fb[i]) ** 2 for i in range(3)) ** 0.5
            self.assertGreater(dist, 45, f'zonas {a} y {b}')

    def test_escudo_pequeno_legible(self):
        """A 32×36 el emblema sigue teniendo cuerpo: muchos píxeles distintos del campo y del metal, varios colores y
        contraste con el campo (su halo claro lo despega)."""
        for m in BOSSES:
            z = m.META['zone']
            small = CRESTS[m.META['animal']][1]
            plain = {bk.FIELD[z][:3]} | {c[:3] for c in bk.METAL[z]} | {bk.LINE[:3]}
            emblem = [p for p in small.crop((5, 3, 27, 24)).getdata() if p[3] and p[:3] not in plain]
            self.assertGreaterEqual(len(emblem), 150, m.META['animal'])
            self.assertGreaterEqual(len({p[:3] for p in emblem}), 6, m.META['animal'])
            mean = sum(_lum(p) for p in emblem) / len(emblem)
            self.assertGreater(abs(mean - _lum(bk.FIELD[z])), 15, m.META['animal'])

    def test_el_emblema_no_pisa_la_bordura(self):
        """El emblema (y su halo) quedan dentro del campo: la bordura de metal, el filo interior y el contorno del escudo
        tienen exactamente los colores del escudo vacío."""
        for m in BOSSES:
            z, mins = m.META['zone'], m.META['minutes']
            blank = layer(4, 4)
            for img, small in zip(CRESTS[m.META['animal']], (False, True)):
                empty = bk.crest(z, mins, blank, small=small)
                w, h = img.size
                dist = bk._rings(bk.shield_mask(w, h))
                edge = 2 if small else 5
                bad = [p for p, k in dist.items() if k <= edge and img.getpixel(p) != empty.getpixel(p)]
                self.assertEqual(bad, [], f'{m.META["animal"]} {w}x{h}')

    def test_la_fila_de_arriba_del_escudo_es_contorno(self):
        """Arriba del escudo solo hay contorno (las almenas del grande también lo llevan): ningún adorno lo sustituye."""
        for a, crests in CRESTS.items():
            for img in crests:
                row = {img.getpixel((x, 0)) for x in range(img.size[0]) if img.getpixel((x, 0))[3]}
                self.assertEqual(row, {bk.LINE}, f'{a} {img.size}')

    def test_reloj_mas_grande_cuanto_mas_lento(self):
        sizes = [bk.HOURGLASS[m][0] for m in (1, 3, 5, 10, 20, 30)]
        self.assertEqual(sizes, sorted(set(sizes)))
        small = [bk.HOURGLASS[m][1] for m in (1, 3, 5, 10, 20, 30)]
        self.assertEqual(small, sorted(small))
        sand = []
        for m in BOSSES:
            big = CRESTS[m.META['animal']][0]
            sand.append(sum(1 for p in big.getdata() if p[3] and p[:3] == bk.SAND[:3]))
        self.assertEqual(sand, sorted(sand))
        self.assertGreater(sand[-1], sand[0])


class ExportTest(unittest.TestCase):
    def test_lo_versionado_coincide_con_el_generador(self):
        with tempfile.TemporaryDirectory() as tmp:
            export_bosses.build(Path(tmp))
            problems, count = compare(Path(tmp), export_bosses.DEFAULT_OUT)
        self.assertEqual(problems, [])
        self.assertEqual(count, 6 * 8 + 1)   # 4 tiras + retrato + proyectil + 2 escudos, y el json

    def test_el_manifiesto_describe_cada_jefe(self):
        manifest = json.loads((export_bosses.DEFAULT_OUT / 'bosses.json').read_text())
        self.assertEqual(list(manifest['bosses']), list(PLANES))
        for a, entry in manifest['bosses'].items():
            self.assertEqual((entry['zone'], entry['minutes']), PLANES[a])
            for name, n in FRAMES.items():
                self.assertEqual(entry['animations'][name]['frames'], n)
                self.assertEqual(entry['animations'][name]['file'], f'boss-{a}-{name}.png')
            self.assertEqual(entry['crest'], {'large': f'crest-{a}.png', 'small': f'crest-{a}-sm.png'})
            self.assertEqual(entry['portrait'], f'boss-{a}-portrait.png')

    def test_no_escribe_en_los_iconos_de_planes(self):
        self.assertEqual(export_bosses.DEFAULT_OUT.name, 'bosses')
        self.assertNotIn('plan-icons', str(export_bosses.DEFAULT_OUT))


if __name__ == '__main__':
    unittest.main()
