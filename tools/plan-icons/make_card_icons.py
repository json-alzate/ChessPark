"""Dibuja los animalitos de las tarjetas del home con el estilo de plan-icons: silueta de un solo
color (el dorado de las demás) sobre fondo transparente, con cortes que separan las partes.

Las tarjetas los muestran a 40x40 px, así que los cortes son más gruesos que en los íconos
grandes y cada ícono tiene pocas formas. Se dibuja a 4x y se reduce para suavizar los bordes.

Uso: python3 tools/plan-icons/make_card_icons.py [topo|streak|woodpecker|reto333 ...]
Escribe apps/chessColate/src/assets/images/plan-icons/<nombre>.png
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw

S = 4                     # factor de sobremuestreo
N = 512 * S
GOLD = (191, 129, 28, 255)
OUT = Path(__file__).resolve().parents[2] / "apps/chessColate/src/assets/images/plan-icons"


class Icon:
    """Una máscara alfa donde se suma (add) y se corta (cut) en orden."""

    def __init__(self):
        self.img = Image.new("L", (N, N), 0)
        self.d = ImageDraw.Draw(self.img)

    @staticmethod
    def P(p):
        return (p[0] * S, p[1] * S)

    def _poly(self, pts, v):
        self.d.polygon([self.P(p) for p in pts], fill=v)

    def add_poly(self, pts):
        self._poly(pts, 255)

    def cut_poly(self, pts):
        self._poly(pts, 0)

    def add_shape(self, pts):
        self._poly(spline(pts), 255)

    def cut_shape(self, pts):
        self._poly(spline(pts), 0)

    def _ellipse(self, cx, cy, rx, ry, v, rot=0.0):
        if rot == 0:
            self.d.ellipse([self.P((cx - rx, cy - ry)), self.P((cx + rx, cy + ry))], fill=v)
            return
        pts = []
        for i in range(72):
            a = 2 * math.pi * i / 72
            x, y = rx * math.cos(a), ry * math.sin(a)
            pts.append((cx + x * math.cos(rot) - y * math.sin(rot),
                        cy + x * math.sin(rot) + y * math.cos(rot)))
        self._poly(pts, v)

    def add_ellipse(self, cx, cy, rx, ry, rot=0.0):
        self._ellipse(cx, cy, rx, ry, 255, rot)

    def cut_ellipse(self, cx, cy, rx, ry, rot=0.0):
        self._ellipse(cx, cy, rx, ry, 0, rot)

    def _line(self, pts, w, v, smooth):
        if smooth:
            pts = spline(pts, closed=False)
        scaled = [self.P(p) for p in pts]
        self.d.line(scaled, fill=v, width=int(w * S), joint="curve")
        r = w * S / 2
        for x, y in (scaled[0], scaled[-1]):
            self.d.ellipse([x - r, y - r, x + r, y + r], fill=v)

    def add_line(self, pts, w, smooth=True):
        self._line(pts, w, 255, smooth)

    def cut_line(self, pts, w, smooth=True):
        self._line(pts, w, 0, smooth)

    def save(self, name):
        alpha = self.img.resize((512, 512), Image.LANCZOS)
        out = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
        out.paste(Image.new("RGBA", (512, 512), GOLD), (0, 0), alpha)
        OUT.mkdir(parents=True, exist_ok=True)
        out.save(OUT / f"{name}.png")
        print("escrito", OUT / f"{name}.png")


def spline(pts, closed=True, n=14):
    """Catmull-Rom: curva suave que pasa por todos los puntos."""
    m = len(pts)
    out = []
    segs = m if closed else m - 1
    for i in range(segs):
        if closed:
            p0, p1, p2, p3 = pts[(i - 1) % m], pts[i], pts[(i + 1) % m], pts[(i + 2) % m]
        else:
            p0 = pts[max(i - 1, 0)]
            p1, p2 = pts[i], pts[i + 1]
            p3 = pts[min(i + 2, m - 1)]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(
                0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t
                       + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                       + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)
                for j in (0, 1)))
    if not closed:
        out.append(pts[-1])
    return out


# --------------------------------------------------------------------------------------------
# Estilo de la serie: siluetas realistas de perfil, curvas fluidas y detalle en cortes finos
# (unos 8 px sobre 512), sin contornos gruesos ni ojos de caricatura.
CUT = 8


def mirror(pts):
    return [(512 - x, y) for x, y in pts]


def claws(ic, base, count, spread, length, width, angle):
    """Garras en abanico: triángulos que parten de `base` hacia `angle` (radianes)."""
    for k in range(count):
        a = angle + (k - (count - 1) / 2) * spread
        dx, dy = math.cos(a), math.sin(a)
        px, py = -dy, dx
        bx, by = base[0] + px * (k - (count - 1) / 2) * width * 0.9, base[1] + py * (k - (count - 1) / 2) * width * 0.9
        ic.add_poly([(bx + px * width / 2, by + py * width / 2), (bx - px * width / 2, by - py * width / 2),
                     (bx + dx * length, by + dy * length)])


def topo():
    """Topo de perfil mirando a la izquierda: hocico largo, cuerpo de terciopelo y pala con garras."""
    ic = Icon()
    ic.add_shape([(16, 262), (70, 238), (130, 214), (180, 192), (244, 168), (330, 152), (414, 166), (470, 214),
                  (486, 268), (458, 322), (402, 346), (330, 356), (256, 350), (204, 330), (164, 300), (112, 292),
                  (58, 284)])
    ic.add_poly([(480, 256), (510, 266), (506, 286), (474, 294)])                          # colita
    ic.add_shape([(372, 342), (448, 350), (484, 382), (452, 398), (390, 394), (356, 376)])  # pata trasera
    for x in (440, 460, 478):
        ic.cut_line([(x, 386), (x + 4, 400)], 5, smooth=False)
    # pala delantera, grande, con cuatro garras
    ic.cut_ellipse(170, 360, 92, 70, -0.45)
    ic.add_ellipse(170, 360, 82, 58, -0.45)
    claws(ic, (108, 392), 4, 0.30, 84, 28, math.radians(150))
    ic.cut_line([(124, 372), (158, 396)], 6, smooth=False)
    ic.cut_line([(110, 398), (150, 408)], 6, smooth=False)
    ic.cut_ellipse(118, 238, 6, 6)                                                         # ojito
    ic.cut_line([(26, 262), (60, 256)], 5, smooth=False)                                    # hocico
    ic.cut_line([(226, 214), (246, 270), (234, 322)], CUT)                                  # hombro
    ic.cut_line([(404, 190), (440, 260), (424, 326)], CUT)                                  # anca
    ic.save("topo")


def streak():
    """Cien pies: cuerpo de placas en curva, antenas y una pareja de patas finas en cada segmento."""
    ic = Icon()
    ctrl = [(70, 384), (156, 358), (232, 300), (304, 232), (384, 180), (448, 128)]
    dense = spline(ctrl, closed=False, n=60)
    cum = [0.0]
    for i in range(1, len(dense)):
        cum.append(cum[-1] + math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]))
    total = cum[-1]

    def at(d):
        for i in range(1, len(dense)):
            if cum[i] >= d:
                f = (d - cum[i - 1]) / max(cum[i] - cum[i - 1], 1e-6)
                x = dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * f
                y = dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * f
                tx, ty = dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]
                L = math.hypot(tx, ty) or 1
                return x, y, tx / L, ty / L
        x, y = dense[-1]
        return x, y, 1.0, 0.0

    count = 11
    step = (total - 40) / (count - 1)
    for i in range(count):
        d = 20 + i * step
        x, y, tx, ty = at(d)
        nx, ny = -ty, tx
        r = 21 + 8 * math.sin(math.pi * (i + 1) / (count + 1))
        for sgn in (-1, 1):                              # patas finas, curvadas hacia atrás
            leg = 54 + (12 if i < 2 else 0)
            p0 = (x + nx * sgn * r * 0.6, y + ny * sgn * r * 0.6)
            p1 = (x + nx * sgn * (r + leg * 0.5) - tx * 10, y + ny * sgn * (r + leg * 0.5) - ty * 10)
            p2 = (x + nx * sgn * (r + leg) - tx * 30, y + ny * sgn * (r + leg) - ty * 30)
            ic.add_line([p0, p1, p2], 14)
    for k in range(0, int(total) - 20, 6):               # banda del cuerpo
        x, y, tx, ty = at(10 + k)
        t = (10 + k) / total
        ic.add_ellipse(x, y, 25 + 6 * math.sin(math.pi * t), 25 + 6 * math.sin(math.pi * t))
    for i in range(count):                                # cortes entre placas
        d = 20 + i * step + step / 2
        x, y, tx, ty = at(d)
        nx, ny = -ty, tx
        ic.cut_line([(x + nx * 34, y + ny * 34), (x - nx * 34, y - ny * 34)], 6, smooth=False)
    hx, hy, tx, ty = at(total - 6)                        # cabeza, antenas y mandíbulas
    nx, ny = -ty, tx
    ic.add_ellipse(hx + tx * 6, hy + ty * 6, 33, 28, math.atan2(ty, tx))
    for sgn in (-1, 1):
        ic.add_line([(hx + tx * 24 + nx * sgn * 12, hy + ty * 24 + ny * sgn * 12),
                     (hx + tx * 64 + nx * sgn * 40, hy + ty * 64 + ny * sgn * 40),
                     (hx + tx * 92 + nx * sgn * 52, hy + ty * 92 + ny * sgn * 52)], 9)
        ic.add_line([(hx + tx * 26 + nx * sgn * 10, hy + ty * 26 + ny * sgn * 10),
                     (hx + tx * 52 + nx * sgn * 14, hy + ty * 52 + ny * sgn * 14),
                     (hx + tx * 60 + nx * sgn * 4, hy + ty * 60 + ny * sgn * 4)], 10)
    ic.cut_line([(hx - tx * 12 + nx * 26, hy - ty * 12 + ny * 26), (hx - tx * 12 - nx * 26, hy - ty * 12 - ny * 26)], 6, smooth=False)
    ic.save("streak")


def woodpecker():
    """Pájaro carpintero agarrado al tronco, con el pico recto a punto de picar."""
    ic = Icon()
    ic.add_poly([(0, 0), (58, 0), (64, 90), (54, 200), (62, 330), (52, 430), (60, 512), (0, 512)])   # tronco
    for y0, y1 in ((40, 150), (220, 330), (390, 480)):
        ic.cut_line([(26, y0), (30, y1)], 6, smooth=False)
    ic.add_poly([(250, 415), (336, 394), (262, 506), (150, 512), (112, 498)])                        # cola rígida
    for x0, x1 in ((236, 188), (268, 226), (300, 262)):
        ic.cut_line([(x0, 430), (x1, 500)], 6, smooth=False)
    ic.add_shape([(178, 126), (222, 98), (268, 100), (306, 132), (340, 196), (362, 288), (356, 372), (330, 420),
                  (268, 440), (214, 408), (190, 336), (172, 260), (176, 190)])                      # cabeza y cuerpo
    ic.add_poly([(228, 102), (262, 62), (322, 40), (296, 98), (280, 114)])                           # cresta
    ic.add_poly([(176, 126), (94, 145), (92, 160), (178, 170)])                                      # pico
    ic.add_line([(204, 330), (150, 340), (98, 332)], 18)                                             # pata
    for dy in (-12, 0, 12):
        ic.add_line([(98, 332), (76, 332 + dy)], 10, smooth=False)
    ic.cut_ellipse(214, 138, 8, 8)                                                                   # ojo
    ic.cut_line([(296, 170), (334, 256), (336, 346), (318, 406)], CUT)                               # ala
    ic.cut_line([(264, 232), (292, 300), (286, 376)], CUT)
    ic.cut_line([(200, 188), (232, 214), (256, 214)], 6)                                             # mejilla
    ic.save("woodpecker")


def reto333():
    """Cabeza de águila de perfil, con el pico en gancho: el golpe preciso del mate en 1."""
    ic = Icon()
    ic.add_shape([(66, 300), (50, 262), (64, 226), (100, 188), (142, 154), (188, 122), (252, 100), (330, 96), (398, 120),
                  (438, 180), (452, 270), (484, 388), (500, 512), (150, 512), (196, 438), (214, 360), (204, 302), (168, 274),
                  (120, 286), (90, 312)])
    ic.cut_poly([(196, 176), (234, 168), (248, 184), (232, 200), (204, 198)])                        # ojo bajo la ceja
    ic.add_ellipse(226, 185, 7, 7)
    ic.cut_line([(168, 274), (120, 276), (88, 290)], 7)                                              # comisura del pico
    ic.cut_ellipse(112, 210, 5, 7)                                                                   # fosa nasal
    for pts in ([(300, 140), (340, 170), (352, 220)], [(262, 200), (300, 230), (310, 280)],
                [(340, 280), (380, 310), (388, 360)], [(262, 330), (300, 360), (312, 410)],
                [(360, 400), (400, 430), (408, 490)], [(230, 430), (270, 460), (282, 512)]):
        ic.cut_line(pts, 7)
    ic.save("reto333")


ICONS = {"topo": topo, "streak": streak, "woodpecker": woodpecker, "reto333": reto333}

if __name__ == "__main__":
    for key in (sys.argv[1:] or ICONS):
        ICONS[key]()
