"""Fortaleza de Nueva Seleucia, la Helépolis: "Demetrio hizo una de nueve pisos y la abandonó en el barro de Rodas. Esta tiene ocho ruedas que no se hunden."
Torre de asedio andante con forma de zigurat: cuatro cuerpos en disminución, de ladrillo y chapa, con frisos de esmalte azul como la Puerta de Ishtar y jardines en las
terrazas. Las troneras tienen postigos que se levantan solos; adelante, el ariete: un cañón de asedio con los cuernos de Amón en la boca."""
from zsl_estilo import *

ANIMS = {"idle": 96, "move": 24, "attack": 96}
RR, RW, RX = 2.45, 2.2, 8.3
EJES = [8.4, 2.9, -2.9, -8.4]
# cuerpos: (z0, z1, media manga abajo, medio largo abajo, media manga arriba, medio largo arriba, centro y, columnas de frente, columnas de costado)
T = [(3.9, 8.2, 8.7, 11.2, 8.1, 10.6, 0., 7, 8), (8.5, 12.4, 6.0, 7.4, 5.5, 6.9, -2.6, 5, 6), (12.7, 16.0, 4.1, 5.2, 3.7, 4.8, -3.2, 4, 4), (16.3, 19.0, 2.5, 3.2, 2.25, 2.95, -3.6, 3, 3)]
FR = (0., .5, .74, 1.)                                               # hiladas: zócalo, muro, friso
# troneras: cuerpo, cara, columnas
# (los del segundo y el tercer cuerpo comparten hueso: tienen casi la misma inclinación y el juego admite 50)
TRO = {"0D": ((0, "D", (2, 4, 6)),), "1D": ((1, "D", (1, 3, 4)), (2, "D", (1, 2))), "1F": ((1, "F", (1, 3)), (2, "F", (1, 2)))}
ARI = (0, 10.4, 5.9)
GR = Bateria("torre", "torre", "canon", [("D", 5.3, 7.6, 8.35, -8, 1.15), ("I", -5.3, 7.6, 8.35, 8, 1.15)], (0, 1.7, .95), (0, 7.3, .95), retro=.8, amp=16)
CH = Bateria("chica", "chica", "chica_canon", [("A", 6.9, -8.9, 8.35, -125, .95), ("B", -6.9, -8.9, 8.35, 125, .95), ("C", 4.5, 3.3, 12.55, -35, .8), ("D", -4.5, 3.3, 12.55, 35, .8)], (0, 1, .54), (0, 4.2, .54), amp=25, retro=.25)
SOL = (0, -3.6, 22.2)
FLAGS = {"D": (6.9, 9.9, 13.2), "I": (-6.9, 9.9, 13.2), "T": (0, -5.9, 24.0)}


class Cara:
    """Cara de un cuerpo: q(s, v, k) con s de -1 a 1 y v de 0 a 1."""

    def __init__(self, t, cual):
        z0, z1, a0, l0, a1, l1, yc, nf, nl = T[t]
        self.n = nf if cual in "FB" else nl
        if cual in "FB":
            g = 1 if cual == "F" else -1; self.ux = V([-g, 0, 0.]); w0, w1 = a0, a1; P0, P1 = V([0, yc + g * l0, z0]), V([0, yc + g * l1, z1])
        else:
            g = 1 if cual == "D" else -1; self.ux = V([0, g, 0.]); w0, w1 = l0, l1; P0, P1 = V([g * a0, yc, z0]), V([g * a1, yc, z1])
        self.P0, self.P1, self.w0, self.w1 = P0, P1, w0, w1; self.arr = unir(P1 - P0); self.h = float(np.linalg.norm(P1 - P0)); self.nn = unir(np.cross(self.ux, self.arr)); self.ancho = 2 * w0 / self.n

    def __call__(self, s, v, k=0.):
        return self.P0 + (self.P1 - self.P0) * v + self.ux * s * (self.w0 + (self.w1 - self.w0) * v) + self.nn * k

    def col(self, c):
        return -1 + 2 * c / self.n, -1 + 2 * (c + 1) / self.n


def muro(o, t, cual, troneras=()):
    f = Cara(t, cual); m = ("ladrillo", "arena") if t < 3 else ("arena", "arena2")
    for c in range(f.n):
        a, b = f.col(c); pil = c % 2 == 0
        for i in range(3):
            v0, v1 = FR[i], FR[i + 1]
            if i == 2:
                o.chapa([f(a, v0, .1), f(b, v0, .1), f(b, v1, .1), f(a, v1, .1)], "esmalte", e=.14, junta=.02, ch=.03)
                q = plano_q(f((a + b) / 2, (v0 + v1) / 2, .25), f.ux, f.arr, .01); R = min(f.ancho * .4, (v1 - v0) * f.h * .4)
                (flor(o, q, R, "oro_p", "blanco_p") if pil else ancla(o, q, R))
                continue
            k = (.42 if i == 0 else .34) if pil and c not in troneras else .1
            mm = "hierro" if t == 0 and i == 0 else m[0] if pil else m[1] if t else "ladrillo2"
            if i == 1 and c in troneras:
                mm = "arena2"
            o.chapa([f(a, v0, .02), f(b, v0, .02), f(b, v1, .02), f(a, v1, .02)], mm, e=k, junta=.02, ch=.05)
            if pil and c not in troneras and i == 1 and t < 3:       # nicho del contrafuerte
                x = (a + b) / 2; d = (b - a) * .1
                for g in (-1, 1):
                    P = [f(x + g * d * 1.5 - d * .5, .1, k + .02), f(x + g * d * 1.5 + d * .5, .1, k + .02), f(x + g * d * 1.5 + d * .5, v1 - .04, k + .02), f(x + g * d * 1.5 - d * .5, v1 - .04, k + .02)]
                    o.malla(P, [(0, 1, 2, 3)], "negro2")
        if t == 0 and pil:
            for s_ in (.25, .75):
                for v in (.08, .42):
                    p = f(a + (b - a) * s_, v, .46); o.bulon(tuple(p), tuple(f.nn), "bronce", .1, .08)
    for v, r in ((FR[2], .11), (1., .16)):
        o.tubo([f(-1.01, v, .26), f(1.01, v, .26)], r, "bronce", 6)
    if troneras:
        for c in troneras:
            a, b = f.col(c); x, w, h = (a + b) / 2, f.ancho * .62, f.h * .27; p = f(x, .3, .1)
            placa(o, p, f.ux, f.arr, w, h, "bronce", e=.18, corte=.14); placa(o, p + f.nn * .18, f.ux, f.arr, w - .3, h - .3, "hueco", e=.02, ch=.005, corte=.08)


def tronera(o, n):
    """Postigo y cañón de cada tronera: el postigo sube, el cañón sale."""
    for f, c in [(Cara(t, cual), c) for t, cual, cols in TRO[n] for c in cols]:
        a, b = f.col(c); x, w, h = (a + b) / 2, f.ancho * .62, f.h * .27; p = f(x, .3, .1)
        o.en(f"post_{n}", f"post_{n}"); placa(o, p + f.nn * .24, f.ux, f.arr, w - .12, h - .1, "hierro", e=.14, corte=.1)
        for g in (-.28, .28):
            o.caja((0, 0, 0), (w * .8, .12, .12), "bronce", b=.02, r=np.column_stack([f.ux, f.arr, f.nn]), t=p + f.nn * .42 + f.arr * h * g)
        o.en(f"tubo_{n}", f"tubo_{n}"); d = V([f.nn[0], f.nn[1], 0.]); d = d / np.linalg.norm(d); R = np.column_stack([np.cross(d, Z), d, Z])
        o.mover(mat(R, p - d * 1.95)); o.cil((0, .3, 0), .3, 1.0, "acero", "y", 9, b=.04); o.cil((0, 1.2, 0), .15, 1.6, "tubo", "y", 8); o.cil((0, 1.75, 0), .22, .4, "negro2", "y", 8, b=.03); o.cil((0, 1.96, 0), .12, .02, "negro", "y", 7); o.volver()


def cuerpos(o):
    for t, (z0, z1, a0, l0, a1, l1, yc, nf, nl) in enumerate(T):
        o.en("medio", "hull")
        an = lambda z, a, l: [V([a, yc + l, z]), V([-a, yc + l, z]), V([-a, yc - l, z]), V([a, yc - l, z]), V([a, yc + l, z])]
        o.loft([an(z0 - .3, a0, l0), an(z1, a1, l1)], "negro2")
        # cornisa y piso de la terraza
        e = .45; o.loft([an(z1 - .02, a1 + .1, l1 + .1), an(z1 + .12, a1 + e, l1 + e), an(z1 + .3, a1 + e, l1 + e)], "arena2")
        if t < 3:
            b0, m0, yn = T[t + 1][2], T[t + 1][3], T[t + 1][6]; z = z1 + .31
            for x0, x1, y0, y1, n in ((-a1, a1, yn + m0, yc + l1, 4), (-a1, a1, yc - l1, yn - m0, 3)):
                for i in range(n):
                    p, r = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
                    o.chapa([(p, y0, z), (r, y0, z), (r, y1, z), (p, y1, z)], "ladrillo2" if i % 2 else "ladrillo", e=.06, junta=.03, ch=.02)
            for s in (1, -1):
                for i in range(4):
                    p, r = yn - m0 + 2 * m0 * i / 4, yn - m0 + 2 * m0 * (i + 1) / 4; Q = [(s * b0, p, z), (s * a1, p, z), (s * a1, r, z), (s * b0, r, z)]
                    o.chapa(Q if s > 0 else Q[::-1], "ladrillo2" if i % 2 else "ladrillo", e=.06, junta=.03, ch=.02)
        muro(o, t, "F", {0: (), 1: (1, 3), 2: (1, 2), 3: ()}[t]); muro(o, t, "B")
        o.en("lados", "hull"); muro(o, t, "D", {0: (2, 4, 6), 1: (1, 3, 4), 2: (1, 2), 3: ()}[t])
        # aristas de bronce
        for y, l in ((1, 1), (-1, 1)):
            o.tubo([(a0 + .12, yc + y * (l0 + .12), z0), (a1 + .12, yc + y * (l1 + .12), z1)], .2, "bronce", 6)


def jardin(o):
    """Canteros en las terrazas, con el verde que cuelga."""
    g = np.random.default_rng(11); U = lambda a, b: float(g.uniform(a, b)); o.en("lados", "hull")
    def mata(p, r):
        k = 5; v = [V(p) + V([0, 0, r * .75])] + [V(p) + V([r * U(.8, 1.15) * math.cos(t), r * U(.8, 1.15) * math.sin(t), U(-.1, .15) * r]) for t in np.linspace(0, 2 * math.pi, k, endpoint=False)] + [V(p) - V([0, 0, r * .4])]
        o.malla(v, [(0, 1 + i, 1 + (i + 1) % k) for i in range(k)] + [(k + 1, 1 + (i + 1) % k, 1 + i) for i in range(k)], "verde_h")
    for t, y0, y1 in ((0, -7.2, 4.4), (1, -8.2, 2.4), (2, -7.2, .8)):
        z1, a1 = T[t][1] + .3, T[t][4]
        o.caja((a1 + .1, (y0 + y1) / 2, z1 + .25), (.6, y1 - y0, .5), "ladrillo", b=.05); o.caja((a1 + .1, (y0 + y1) / 2, z1 + .5), (.42, y1 - y0 - .2, .04), "verde_h")
        n = int((y1 - y0) / .62)
        for i in range(n):
            y = y0 + (i + .5) * (y1 - y0) / n; mata((a1 + .1 + U(-.05, .15), y, z1 + .6), U(.32, .52))
            if i % 2 == 0:
                L = U(.5, 1.5)
                for j in range(3):
                    mata((a1 + .52 + .1 * j * (1 - j / 4), y + U(-.12, .12), z1 + .3 - L * j / 3), U(.2, .3))


def chasis(o):
    o.en("lados", "hull")
    for y in EJES:
        o.caja((4.6, y, 2.9), (5.0, 1.6, 1.0), "negro2", b=.12); o.cil((6.6, y, RR), .5, 2.2, "acero", "x", 12, b=.05)
        for d in (-.95, .95):
            o.tubo([(6.0, y + d, 4.0), (6.75, y + d * .4, RR + .2)], .26, "bronce", 8)
    # faldón de chapas de hierro entre las ruedas
    for i, y in enumerate((5.65, 0, -5.65)):
        o.caja((8.6, y, 3.0), (.3, 1.5 if y else 1.9, 2.0), "hierro", b=.06); o.caja((8.77, y, 2.35), (.06, 1.0, .16), "bronce")
    o.tubo([(8.75, 11.0, 4.0), (8.75, -11.0, 4.0)], .16, "bronce", 6)
    for y in (10.2, -9.6):
        o.caja((6.2, y + (.95 if y > 0 else -.9), 3.0), (1.2, .5, .8), "arena2", b=.1); o.cil((6.2, y + (1.24 if y > 0 else -1.2), 3.0), .3, .12, "luz" if y > 0 else "rojo", "y", 12)
    o.en("medio", "hull")
    o.caja((0, 0, 3.0), (8.6, 21.0, 1.6), "negro2", b=.2)
    # proa: plancha de hierro inclinada con escamas y remate de bronce
    for i in range(3):
        for j in range(-3, 4):
            y0, z0 = 11.35 + .3 * i, 3.75 - .8 * i; lamina(o, [(j * 1.62 - .8, y0, z0 + .5), (j * 1.62 + .8, y0, z0 + .5), (j * 1.62 + .8, y0 + .4, z0 - .35), (j * 1.62, y0 + .5, z0 - .62), (j * 1.62 - .8, y0 + .4, z0 - .35)], V([0, 1, .45]), "hierro" if (i + j) % 2 else "hierro2", e=.14)
    o.tubo([(-5.7, 11.45, 4.35), (5.7, 11.45, 4.35)], .2, "bronce", 7)
    # popa: portón de la rampa
    f = Cara(0, "B"); placa(o, f(0, .3, .4), f.ux, f.arr, 5.2, 2.6, "arena2", e=.24, corte=.35); placa(o, f(0, .3, .64), f.ux, f.arr, 4.2, 1.8, "violeta", e=.08, corte=.25); ancla(o, plano_q(f(0, .3, .73), f.ux, f.arr, .02), .8)
    for s in (1, -1):
        o.tubo([f(s * .62, .02, .5), f(s * .62, .62, .55)], .16, "bronce", 7)
        escalera(o, tuple(f(s * .42, .0, .55)), tuple(f(s * .42, 1.02, .55)), X, "bronce", w=.8, paso=.5)


def ariete(o):
    """Origen en la cuna, caña +Y."""
    o.en("medio", "hull"); f = Cara(0, "F"); placa(o, f(0, .42, .1), f.ux, f.arr, 4.6, 3.3, "bronce", e=.7, corte=.8, ch=.14); placa(o, f(0, .42, .8), f.ux, f.arr, 3.6, 2.5, "hierro2", e=.1, corte=.6)
    o.en("ariete", "ariete")
    o.torno((0, 0, 0), [(1.15, .6), (1.2, 1.5), (1.0, 1.7), (.86, 2.0), (.8, 4.6)], "hierro2", "y", 20, tapas=False)
    for y in (1.9, 2.7, 3.5):
        o.torno((0, 0, 0), [(.82, y - .22), (.98, y - .16), (.98, y + .16), (.8, y + .22)], "bronce", "y", 20, tapas=False)
    # la testa: anillo de bronce con los cuernos
    o.torno((0, 0, 0), [(.8, 4.3), (1.12, 4.5), (1.24, 5.0), (1.2, 5.7), (1.02, 6.2), (.72, 6.25), (.68, 5.2)], "bronce", "y", 20, tapas=False); o.cil((0, 5.6, 0), .69, .1, "negro", "y", 18)
    for k, (y, w, z) in enumerate(((4.5, .62, 1.2), (5.2, .7, 1.42), (5.95, .5, 1.3))):              # testuz de tres láminas
        lamina(o, [(-w, y, z), (w, y, z), (w * .8, y + .85, z - .12), (-w * .8, y + .85, z - .12)], V([0, .15, 1]), "bronce", e=.16, dorso="bronce")
    for s in (1, -1):
        C = []
        for k in range(17):                                          # espiral de Amón: nace arriba, va hacia atrás, baja y vuelve por delante
            u = k / 16; t = math.radians(62 + 470 * u); r = 1.62 * (1 - .7 * u); C.append(V([s * (.95 + .95 * u ** .8), 4.75 + r * math.cos(t), .25 + r * math.sin(t)]))
        o.tubo([V([s * .45, 5.0, .7]), V([s * .8, 5.35, 1.35]), C[0]], .42, "plata", 8)
        for k in range(16):
            r = .42 * (1 - .7 * k / 16); o.tubo([C[k], C[k + 1]], r, "plata", 8)
            if k % 2 and k < 14:
                d = unir(C[k + 1] - C[k]) * .07; o.tubo([C[k] - d, C[k] + d], r * 1.16, "bronce", 8)
        o.cil((s * 1.1, 5.85, .5), .17, .3, "lente", "x", 9)
    o.copias["ariete"] = [(mat(None, ARI), igual)]


def torres(o):
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(1.9, -.1), (1.9, .2), (1.7, .24), (1.7, .45), (1.0, .45)], "bronce", "z", 22, tapas=False)
    k0 = len(o.partes)
    coraza(o, [(2.0, .8, 1.0, .7, .4, .95, 1.4), (1.0, 1.4, 1.7, 1.2, .4, .95, 1.75), (-1.1, 1.5, 1.75, 1.25, .4, 1.0, 1.85), (-2.4, 1.1, 1.35, .95, .5, 1.0, 1.6)], "negro2", ["arena", "violeta", "arena2"], ["arena", "arena2", "arena"], e=.14, ch=.05)
    o.caja((1.75, -.2, 1.05), (.4, 1.4, .7), "hierro", b=.08); espejar(o, k0)
    o.cil((.55, -.7, 1.95), .45, .24, "bronce", "z", 14, b=.05); o.caja((-.55, .1, 2.0), (.6, .7, .45), "arena2", b=.07); o.cil((-.55, .48, 2.02), .16, .08, "lente", "y", 9)
    o.en("torre", "canon"); o.caja((0, 1.75, .95), (2.0, .8, .85), "bronce", b=.12)
    for x in (-.55, .55):
        canon(o, 2.0, .95, 5.0, .2, x=x, aro="bronce", n=11)
    torreta(o, m1="arena", m2="violeta", aro="bronce", dos=True, L=3.0)
    GR.colocar(o); CH.colocar(o)


def remate(o):
    o.en("medio", "hull"); z = T[3][1] + .3; y = T[3][6]
    f = Cara(3, "F")
    for c in range(3):
        a, b = f.col(c); p = f((a + b) / 2, .33, .4); placa(o, p, f.ux, f.arr, 1.15, .8, "negro2", e=.08, corte=.1); placa(o, p + f.nn * .08, f.ux, f.arr, .95, .6, "vidrio", e=.03, ch=.01, corte=.08)
    o.caja((0, y, z + .3), (3.0, 4.0, .6), "arena", b=.12); o.caja((0, y, z + .72), (2.0, 2.8, .4), "esmalte", b=.08); o.cil((0, y, z + 1.6), .42, 1.8, "arena2", "z", 14, b=.05); o.caja((0, y - .3, z + 2.6), (1.0, .7, .9), "hierro2", b=.08)
    for s in (1, -1):
        antena(o, s * 1.2, y - 1.4, z + .6, 4.2, "acero", "bronce")
    baranda(o, [(-2.4, y + 3.1, z), (2.4, y + 3.1, z), (2.4, y - 3.1, z), (-2.4, y - 3.1, z), (-2.4, y + 3.1, z)], "bronce", h=.7, paso=1.6)
    # el sol: radar que gira parado sobre la torre
    o.en("sol", "sol"); q = lambda x, y_, k=0.: V([-x, .3 + k, y_])
    o.torno((0, 0, 0), [(.02, -.2), (1.7, -.16), (2.0, 0), (2.0, .16), (1.75, .28), (.02, .28)], "oro", "y", 30); disco(o, q, 1.62, "violeta_p", 0, 28); vergina(o, lambda x, y_, k=0.: V([-x, .32 + k, y_]), 1.5)
    for i in range(16):
        o.mover(mat(rot("y", 22.5 * i))); L = 1.2 if i % 2 == 0 else .62
        o.loft([[V([x_ * k, y_ * k + .08, z_]) for x_, y_ in ((.24, 0), (0, .12), (-.24, 0), (0, -.12), (.24, 0))] for z_, k in ((1.92, 1.), (2.0 + L, .08))], "bronce"); o.volver()
    for g in (0, 90):
        o.caja((0, -.24, 0), (3.2, .14, .2), "acero", r=rot("y", g))
    o.copias["sol"] = [(mat(None, SOL), igual)]
    # estandartes: dos en la terraza de adelante y la bandera de la cima
    o.en("medio", "hull")
    for n, p in FLAGS.items():
        b = 8.4 if n != "T" else z; o.cil((p[0], p[1], (b + p[2]) / 2), .09, p[2] - b, "acero", "z", 7); o.torno(p, [(.14, 0), (.26, .2), (.18, .6), (.02, 1.2)], "bronce", "z", 7)
    panio(o, "bandera", "bandera", 3.6, 2.4, PANIO, lambda q: ancla(o, q, .82)); o.copias["bandera"] = [(mat(None, p), suf(n)) for n, p in FLAGS.items()]


def construir():
    o = Obra()
    cuerpos(o); jardin(o); chasis(o); ariete(o); torres(o); remate(o); ruedas(o, EJES, RX, RR, RW, tacos=12, lados=22, llanta="hierro")
    for n in TRO:
        tronera(o, n)
        if n[1] == "D":
            for k in ("post", "tubo"):
                o.copias[f"{k}_{n}"] = [(np.eye(4), igual), (ESX, lambda h: h[:-1] + "I")]
    o.copias["lados"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
C0, C1 = {"0": 14, "1": 26}, (30, 66)
ANDANADA = {n: (C0[n[0]], C0[n[0]] + 34) for n in ("0D", "0I", "1D", "1I", "1F")}
GRANDES = {"D": (20, 56), "I": (24, 60)}
CHICAS = {"A": (16, 44), "B": (18, 48), "C": (22, 52), "D": (28, 62)}
DISPAROS = tuple((c, f"muzzle_t{n}") for n, x in ANDANADA.items() for c in x) + tuple((c, "muzzle_ariete") for c in C1) + tuple((c, f"muzzle_torre_{n}") for n, x in GRANDES.items() for c in x) + tuple((c, f"muzzle_chica_{n}") for n, x in CHICAS.items() for c in x)


def _cara(n):
    t, cual, cols = TRO[n if n in TRO else n[0] + "D"][0]; f = Cara(t, n[1]); a, b = f.col(cols[1] if len(cols) > 2 else cols[0]); return f, f((a + b) / 2, .3, .1)


def huesos():
    H = {"hull": (None, (0, 0, 4.0)), "ariete": ("hull", ARI), "muzzle_ariete": ("ariete", tuple(V(ARI) + V([0, 6.4, 0]))), "sol": ("hull", SOL)}
    for n in ANDANADA:
        f, p = _cara(n); d = V([f.nn[0], f.nn[1], 0]); H[f"post_{n}"] = ("hull", tuple(p)); H[f"tubo_{n}"] = ("hull", tuple(p)); H[f"muzzle_t{n}"] = (f"tubo_{n}", tuple(p + d * .3))
    GR.huesos(H); CH.huesos(H)
    for n, p in FLAGS.items():
        H[f"bandera_{n}"] = ("hull", p)
    huesos_ruedas(H, EJES, RX, RR)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, GR.torres() + CH.torres(), .55, tiros=C1, empuje=.22); s = math.sin
    k = suave(f, 0, 11) - suave(f, 82, 95) if a == "attack" else 0.
    for n, x in ANDANADA.items():
        q, _ = _cara(n); d = V([q.nn[0], q.nn[1], 0]); g = max(golpe(f, c, 1.0, 8) for c in x) if a == "attack" else 0
        p[f"post_{n}"] = (I3, tuple(q.arr * q.h * .3 * k)); p[f"tubo_{n}"] = (I3, tuple(d * (1.55 * max(0, suave(f, 7, 13) - suave(f, 76, 82)) - .7 * g if a == "attack" else 0)))
    tiro = lambda x, r: r * max((golpe(f, c, 1.1, 9) for c in x), default=0) if a == "attack" else 0
    p["ariete"] = (I3, (0, -tiro(C1, 1.7), 0))
    for B, X_ in ((GR, GRANDES), (CH, CHICAS)):
        for it in B.lista:
            d = rot("z", it[4]) @ V([0, -1.0, 0]); p[f"{B.canon}_{it[0]}"] = (I3, tuple(d * B.retro * it[5] * tiro(X_[it[0]], 1.)))
    p["sol"] = (rot("z", 60 * s(w)) if a == "idle" else rot("z", 25 * s(w)), (0, 0, 0))
    rodar(p, a, t, w, 4, vuelta=120, salto=.03)
    for i, n in enumerate(FLAGS):
        p[f"bandera_{n}"] = (rot("z", 9 * s(w + i) + 4 * s(2 * w + 1 + i)) @ rot("x", 3 * s(w + 2 * i)), (0, 0, 0))
    return p
