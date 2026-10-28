"""Pruebas de `monster_kit`: las piezas comunes de los monstruos (deterministas, dentro de su caja, con la paleta que se les pasa)."""
import unittest

from PIL import ImageDraw

import monster_kit as kit
from pixel import C, layer, outlined

# Una paleta propia (no la de Nannukk): el kit no debe leer colores de ningún monstruo
PAL = dict(
    coat=C('#406080'), coat_mid=C('#5070a0'), coat_dark=C('#203040'),
    cream=C('#f0e0c0'), cream_shade=C('#c0a080'), tooth=C('#ffffff'),
    pupil=C('#101010'), shine=C('#fefefe'), outline=C('#000001'),
    tongue=C('#ff8070'), tongue_dark=C('#c05040'),
    collar=C('#30c060'), collar_edge=C('#208040'), tag=C('#ffd000'), tag_edge=C('#c09000'),
    dust=C('#e0e0d0'), debris=C('#808080'), star=C('#ffe000'),
    crumb=C('#805020'), crumb_light=C('#b08040'),
)


def _canvas(w=40, h=40):
    im = layer(w, h)
    return im, ImageDraw.Draw(im)


def _bbox(im):
    return im.getbbox()


def _colors(im):
    return {px for px in im.getdata() if px[3] > 0}


def _inside(bbox, box):
    return bbox is not None and bbox[0] >= box[0] and bbox[1] >= box[1] and bbox[2] <= box[2] and bbox[3] <= box[3]


class MonsterKitTest(unittest.TestCase):
    def test_es_determinista(self):
        def draw():
            im, d = _canvas(60, 60)
            kit.fluff(d, 30, 30, 15, 12, PAL['coat'])
            kit.arm(d, PAL, (20, 30), (40, 35), False)
            kit.arm(d, PAL, (40, 25), (50, 40), True)
            kit.eye(d, PAL, 25, 20, 8, 8, 'open')
            kit.tongue(d, PAL, 30, 40, 2)
            kit.cookie(im, PAL, 45, 20)
            return kit.howl_waves(kit.dust(outlined(im, PAL['outline']), PAL, ((5, 50, 3),)), (40, 10), 2, C('#8fa3c4')).tobytes()
        self.assertEqual(draw(), draw())

    def test_los_estados_del_ojo_pintan_y_son_distintos(self):
        shots = {}
        for state in ('open', 'closed', 'gt', 'lt'):
            im, d = _canvas(20, 20)
            kit.eye(d, PAL, 5, 5, 8, 8, state)
            self.assertTrue(_inside(_bbox(im), (4, 4, 15, 15)), state)   # el trazo de 2 px se sale 1 px como mucho
            shots[state] = im.tobytes()
        self.assertEqual(len(set(shots.values())), 4)

    def test_las_piezas_quedan_dentro_de_su_caja(self):
        im, d = _canvas()
        kit.tongue(d, PAL, 10, 10, 2)
        self.assertTrue(_inside(_bbox(im), (10, 10, 15, 20)))          # 5 px de ancho; larga: 7 + la punta redonda

        im, d = _canvas()
        kit.horn(d, PAL, 20, 20, 2)
        self.assertTrue(_inside(_bbox(im), (16, 12, 26, 24)))          # de 8 px sobre la base a 3 px debajo

        im, d = _canvas()
        kit.foot(d, PAL, 20, 3, 0, False, ground=39)
        self.assertEqual(_bbox(im)[3], 40)                               # el zapato pisa la última fila
        im, d = _canvas()
        kit.foot(d, PAL, 20, 3, 4, False, ground=39, thigh=False)
        self.assertTrue(_inside(_bbox(im), (17, 30, 30, 36)))            # levantado 4 px y solo el zapato

        im, d = _canvas()
        kit.stars(d, PAL, ((5, 5),))
        kit.debris(d, PAL, ((30, 30),))
        self.assertEqual(_bbox(im), (4, 4, 32, 32))

    def test_usa_la_paleta_que_se_le_pasa(self):
        im, d = _canvas()
        kit.collar(d, PAL, 20, 15, 12)
        kit.tongue(d, PAL, 18, 5, 1)
        self.assertTrue({PAL['collar'], PAL['tag'], PAL['tongue']} <= _colors(im))
        otra = dict(PAL, collar=C('#ee6f86'))
        im2, d2 = _canvas()
        kit.collar(d2, otra, 20, 15, 12)
        self.assertIn(otra['collar'], _colors(im2))
        self.assertNotIn(PAL['collar'], _colors(im2))

    def test_la_galleta_tiene_mordisco_pero_no_agujerea_lo_de_detras(self):
        im, d = _canvas()
        kit.cookie(im, PAL, 20, 20)
        self.assertEqual(im.getpixel((24, 17))[3], 0)                   # el mordisco
        im, d = _canvas()
        kit.ell(d, 20, 20, 10, 10, PAL['coat'])
        kit.cookie(im, PAL, 20, 20)
        self.assertEqual(im.getpixel((24, 17)), PAL['coat'])           # detrás sigue el pelo

    def test_polvo_y_ondas_no_llevan_contorno(self):
        im, d = _canvas()
        kit.ell(d, 20, 20, 6, 6, PAL['coat'])
        base = outlined(im, PAL['outline'])
        with_dust = kit.dust(base, PAL, ((3, 35, 3), (36, 35, 2)))
        with_waves = kit.howl_waves(base.copy(), (21, 12), 2, C('#8fa3c4'))
        for img, extra in ((with_dust, PAL['dust']), (with_waves, C('#8fa3c4'))):
            added = [(b, a) for b, a in zip(base.getdata(), img.getdata()) if b != a]
            self.assertTrue(added)
            self.assertEqual({a for _b, a in added}, {extra})            # solo su color: ni contorno ni nada más
        # el polvo va detrás: donde ya había cuerpo, sigue el cuerpo
        self.assertEqual(with_dust.getpixel((21, 21)), PAL['coat'])


if __name__ == '__main__':
    unittest.main()
