"""Vehículos de las facciones que nacen en la partida (2026-12-24, "priorizá motorizados, mecanizados y blindados"): la República Última, el Cono Sur, el
Imperio de Oriente y Nueva Seleucia. Acá va lo que comparten: materiales, emblemas de sus banderas, frisos, estandartes y gente. Escala: 3 unidades por metro."""
from lib_estilo import *
from lib_estilo import MATS as _L, _pintar
from naval import numero
from efe_estilo import Salva, misil

BASE = {k: _L[k] for k in ("acero", "tubo", "oruga", "goma", "bronce", "oro", "vidrio", "ojo", "papel", "hueco", "negro", "luz", "tinta", "negro2", "caja_m")}
BASE["vidrio"] = BASE["vidrio"] | dict(r=.24)
BASE |= {
    "madera": dict(c=(124, 94, 62), c2=(100, 74, 48), cm=1.6, cu=.5, cb=.2, r=.85, g=.6, s=1.1, ba=.5), "lona": dict(c=(142, 130, 98), c2=(122, 112, 84), cm=1.2, cu=.5, cb=.2, r=.95, g=0., s=.9, ba=.4),
    "cuero": dict(c=(104, 66, 40), r=.7, g=.5, s=.9, ba=.3), "piel": dict(c=(176, 130, 100), r=.7, g=0., s=.3, ba=0.), "bota": dict(c=(52, 42, 34), r=.75, g=.3, s=.7, ba=.6), "blanco_p": dict(c=(220, 216, 202), r=.8, g=0., s=.6, ba=0., pin=True),
    "llama": dict(c=(255, 188, 92), r=.3, g=0., s=0., ba=0.), "misil": dict(c=(150, 152, 146), r=.45, me=.3, g=.4, s=.8, ba=0.), "naranja": dict(c=(222, 110, 34), r=.6, g=0., s=.4, ba=0.),
    "grafito": dict(c=(52, 54, 58), r=.5, me=.5, g=.5, s=.8, ba=0.), "casco2": dict(c=(84, 86, 86), r=.5, me=.4, g=.5, s=.8, ba=0.), "rojo": dict(c=(170, 48, 36), r=.6, g=.3, s=.6, ba=0.),
    "fuego_c": dict(c=(255, 236, 160), r=1., g=0., s=0., ba=0.), "fuego_n": dict(c=(255, 190, 62), r=1., g=0., s=0., ba=0.), "fuego_r": dict(c=(236, 116, 26), c2=(200, 70, 18), cm=1.2, cu=.5, cb=.3, r=1., g=0., s=0., ba=0.), "humo": dict(c=(86, 66, 56), c2=(56, 48, 46), cm=.9, cu=.5, cb=.3, r=1., g=0., s=0., ba=0.),
}
TEXTURAS = (2048, 1024, 1024)


def pintura(c, r=.8):
    return dict(c=c, r=r, g=0., s=.6, ba=0., pin=True)


def tela(c, c2=None):
    return dict(c=c, r=.95, g=0., s=.45, ba=0., **({"c2": c2, "cm": 1.5, "cu": .5, "cb": .2} if c2 else {}))


# -- emblemas: q(u, v, realce) lleva el dibujo a la superficie ------------------------------------------------------

def disco(o, q, R, m, k=0., n=28, c=(0, 0)):
    o.malla([q(c[0] + R * math.cos(t), c[1] + R * math.sin(t), k) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)], [tuple(range(n))], m)


def poli(o, q, P, m, k=0.):
    A = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, [*P[1:], P[0]]))
    o.malla([q(x, y, k) for x, y in (P if A > 0 else P[::-1])], [tuple(range(len(P)))], m)


def cilindrica(c, R, eje=Y, arr=Z, lado=1):
    """q sobre un cilindro de eje `eje` con centro c: u corre a lo largo y v alrededor, desde el costado `lado`."""
    c, e, z = V(c, dtype=float), unir(eje), unir(arr)
    x = np.cross(e, z) * lado
    return lambda u, v, k=0.: c + e * u * lado + (x * math.cos(v / R) + z * math.sin(v / R)) * (R + .02 + k)


def estrella(o, q, c, R, m, k=0., fase=90):
    P = []
    for i in range(10):
        t, r = math.radians(fase + 36 * i), R if i % 2 == 0 else R * .42
        P.append((c[0] + r * math.cos(t), c[1] + r * math.sin(t)))
    for i in range(0, 10, 2):
        poli(o, q, [c, P[i - 1], P[i], P[i + 1]], m, k)


def sol_mayo(o, q, R, m="sol_p", aro="tinta_s", puntos=0):
    """El Sol de Mayo: dieciséis rayos rectos y dieciséis flamígeros, y el disco con su aro."""
    for i in range(16):
        t = 2 * math.pi * i / 16
        d = lambda r, a: (r * R * math.cos(a), r * R * math.sin(a))
        poli(o, q, [d(.44, t - .11), d(1.0, t), d(.44, t + .11)], m)
        t += math.pi / 16
        S = [(.44, 0., .075), (.6, .06, .055), (.76, -.05, .04), (.93, .03, .006)]
        for (r0, a0, w0), (r1, a1, w1) in zip(S, S[1:]):
            poli(o, q, [d(r0, t + a0 - w0), d(r1, t + a1 - w1), d(r1, t + a1 + w1), d(r0, t + a0 + w0)], m, .001)
    disco(o, q, R * .46, m, .004, 24); disco(o, q, R * .385, aro, .008, 24); disco(o, q, R * .35, m, .012, 24)
    for s in (1, -1):
        poli(o, q, [(s * .06 * R, .1 * R), (s * .21 * R, .1 * R), (s * .21 * R, .055 * R), (s * .06 * R, .055 * R)], aro, .016)
    poli(o, q, [(-.02 * R, .06 * R), (.02 * R, .06 * R), (.04 * R, -.08 * R), (-.04 * R, -.08 * R)], aro, .016); poli(o, q, [(-.12 * R, -.16 * R), (.12 * R, -.16 * R), (.07 * R, -.2 * R), (-.07 * R, -.2 * R)], aro, .016)
    for i in range(puntos):
        t = 2 * math.pi * i / puntos
        disco(o, q, R * .05, m, 0, 6, (R * 1.16 * math.cos(t), R * 1.16 * math.sin(t)))


def flor(o, q, R, m="blanco_p", centro="blanco_p"):
    """La flor de ocho pétalos de la bandera de Oriente."""
    for i in range(8):
        t = math.pi / 4 * i
        d = lambda r, a: (r * R * math.cos(t + a), r * R * math.sin(t + a))
        poli(o, q, [d(.27, 0), d(.6, -.3), d(1., 0), d(.6, .3)], m)
    disco(o, q, R * .18, centro, 0, 14)


def ancla(o, q, R, m="oro_p"):
    """El ancla de Seleuco."""
    d = lambda P, k=0.: poli(o, q, [(x * R, y * R) for x, y in P], m, k)
    d([(-.07, -.86), (.07, -.86), (.055, .6), (-.055, .6)]); d([(-.42, .3), (.42, .3), (.42, .42), (-.42, .42)], .002)
    for s in (1, -1):
        disco(o, q, R * .09, m, .003, 8, (s * .43 * R, .36 * R))
    for i in range(12):                                               # argolla
        a, b = (2 * math.pi * k / 12 for k in (i, i + 1))
        d([(.11 * math.cos(a), .78 + .11 * math.sin(a)), (.2 * math.cos(a), .78 + .2 * math.sin(a)), (.2 * math.cos(b), .78 + .2 * math.sin(b)), (.11 * math.cos(b), .78 + .11 * math.sin(b))], .001)
    T = np.linspace(0, 1, 7)
    for s in (1, -1):
        A = [(s * .72 * math.sin(1.25 * t), -.98 + .74 * (1 - math.cos(1.25 * t)) * 1.25) for t in T]
        B = [(s * .66 * math.sin(1.25 * t), -.78 + .7 * (1 - math.cos(1.25 * t)) * 1.1) for t in T]
        for i in range(6):
            d([A[i], A[i + 1], B[i + 1], B[i]], .004)
        x, y = A[-1]
        d([(x + s * .12, y - .08), (x + s * .04, y + .34), (x - s * .26, y + .04)], .006)


def columna(o, q, R, estrellas=12, disc=True):
    """La columna dórica de la República, con una estrella por pueblo."""
    d = lambda P, m, k: poli(o, q, [(x * R, y * R) for x, y in P], m, k)
    if disc:
        disco(o, q, R * .72, "trigo_p", 0, 26)
    d([(-.3, -.52), (.3, -.52), (.3, -.42), (-.3, -.42)], "verde_p", .006); d([(-.24, -.42), (.24, -.42), (.22, -.34), (-.22, -.34)], "verde_p", .006)
    d([(-.2, -.34), (.2, -.34), (.165, .34), (-.165, .34)], "verde_p", .006); d([(-.165, .34), (.165, .34), (.27, .44), (-.27, .44)], "verde_p", .006); d([(-.31, .44), (.31, .44), (.31, .54), (-.31, .54)], "verde_p", .006)
    for x in (-.1, 0, .1):
        d([(x - .013, -.32), (x + .013, -.32), (x * .84 + .013, .32), (x * .84 - .013, .32)], "trigo_p", .012)
    for i in range(estrellas):
        t = math.radians(90 + 360 / estrellas * i)
        estrella(o, q, (R * .92 * math.cos(t), R * .92 * math.sin(t)), R * .115, "blanco_p", .004)


def guarda_pampa(o, p, a, b, L, h, fondo="guarda_f", m="guarda_b", m2="guarda_r", g=.02):
    """Guarda de matra y de faja: rombos escalonados. p es el centro; a a lo largo, b a lo alto."""
    q = plano_q(p, a, b, g)
    poli(o, q, [(-L / 2, -h / 2), (L / 2, -h / 2), (L / 2, h / 2), (-L / 2, h / 2)], fondo)
    u = h / 9
    for y in (-4.1, 3.5):
        poli(o, q, [(-L / 2, y * u), (L / 2, y * u), (L / 2, (y + .6) * u), (-L / 2, (y + .6) * u)], m, .004)
    n = max(1, int(L / (8 * u)))
    for i in range(n):
        x = -L / 2 + L * (i + .5) / n
        for j, w in ((-2.5, .8), (-1.5, 2.), (-.5, 3.2), (.5, 2.), (1.5, .8)):
            poli(o, q, [(x - w * u, j * u), (x + w * u, j * u), (x + w * u, (j + 1.02) * u), (x - w * u, (j + 1.02) * u)], m, .004)
        poli(o, q, [(x - 1.3 * u, 0), (x, -1.2 * u), (x + 1.3 * u, 0), (x, 1.2 * u)], m2, .008)


def meandro(o, p, a, b, L, h, m="oro_p", g=.02):
    """Guarda griega: una greca corrida."""
    q = plano_q(p, a, b, g)
    n = max(1, int(round(L / (h * 1.25))))
    w, u = L / n, h / 5
    r = lambda x0, y0, x1, y1: poli(o, q, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], m)
    for i in range(n):
        x = -L / 2 + w * i; e = w / 6
        r(x, -h / 2, x + e, h / 2); r(x + e, h / 2 - u, x + 5 * e, h / 2); r(x + 4 * e, -h / 2 + 2 * u, x + 5 * e, h / 2 - u); r(x + 2 * e, -h / 2 + 2 * u - .001, x + 4 * e, -h / 2 + 3 * u - .001)
        r(x + e, -h / 2, x + w, -h / 2 + u)


# -- banderas ---------------------------------------------------------------------------------------------------

def panio(o, juego, hueso, L, h, campos, pinta=None, n=6, onda=.14, centro=.5):
    """Bandera de dos caras, origen en la esquina de arriba del asta y el paño hacia -Y. campos: [(u0, u1, v0, v1, material)], v desde abajo.
    pinta(E): dibuja el emblema con E(x, y, realce) desde el centro."""
    o.en(juego, hueso)
    f = lambda u, v: V([onda * h * math.sin(5.6 * u) * math.sqrt(max(u, 0)), -L * u, -h * (1 - v) - .1 * L * u * u])
    for s in (1, -1):
        G = lambda u, v, k=0.: f(u, v) + X * s * (.015 + k)
        giro = 1 if s < 0 else -1
        for i in range(n):
            for u0, u1, v0, v1, m in campos:
                a, b = max(i / n, u0), min((i + 1) / n, u1)
                if b > a + 1e-6:
                    o.malla([G(a, v0), G(b, v0), G(b, v1), G(a, v1)][::giro], [(0, 1, 2, 3)], m)
        if pinta:
            pinta(lambda x, y, k=0.: G(centro + (x if giro > 0 else -x) / L, .5 + y / h, .02 + k))


def labaro(o, juego, hueso, w, h, m, pinta=None, n=5, fleco="oro"):
    """Estandarte que cuelga de un travesaño: mira a proa y a popa. Origen en el centro del travesaño."""
    o.en(juego, hueso)
    f = lambda x, z: V([x, .12 * h * math.sin(3.4 * z / h) * (z / h), -z])
    for s in (1, -1):
        G = lambda x, z, k=0.: f(x, z) + Y * s * (.015 + k)
        for i in range(n):
            a, b = h * i / n, h * (i + 1) / n
            o.malla([G(-w / 2, b), G(w / 2, b), G(w / 2, a), G(-w / 2, a)][::-s], [(0, 1, 2, 3)], m)
        for i in range(7):
            x = -w / 2 + w * i / 7
            o.malla([G(x, h + .16), G(x + w / 9, h + .16), G(x + w / 9, h), G(x, h)][::-s], [(0, 1, 2, 3)], fleco)
        if pinta:
            pinta(lambda x, y, k=0.: G(-s * x, h * .5 - y, .02 + k))
    o.tubo([(-w * .58, 0, 0), (w * .58, 0, 0)], .06, "bronce", 6)


# -- carrocería -------------------------------------------------------------------------------------------------

def carroceria(o, SEC, M, techo, base="negro2", e=.12, ch=.04, junta=.025):
    """Mitad derecha de una caja por secciones SEC = [(y, cinco puntos (x, z) de abajo arriba)] de proa a popa. M: material por franja (4) y tramo;
    techo: por tramo. None = sin chapa. Devuelve pt(i, j)."""
    def pt(i, j):
        y, P = SEC[i]
        x, z = (0, P[0][1]) if j == 0 else (0, P[4][1]) if j == 6 else P[j - 1]
        return V([x, y, z], dtype=float)
    n = len(SEC)
    o.loft([[pt(i, j) for j in range(7)] for i in range(n)], base)
    get = lambda m, i: m if m is None or isinstance(m, str) else m[i % len(m)]
    for i in range(n - 1):
        for j in range(1, 5):
            m = get(M[j - 1], i)
            if m:
                o.chapa([pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1)], m, e=e, ch=ch, junta=junta)
        m = get(techo, i)
        if m and min(pt(i, 5)[0], pt(i + 1, 5)[0]) > .1:
            p, q = pt(i, 5), pt(i + 1, 5)
            o.chapa([(.02, p[1], p[2]), (.02, q[1], q[2]), q, p], m, e=e, ch=ch, junta=junta)
    return pt


class Pared:
    """Franja plana del costado entre los puntos C (abajo) y D (arriba): q(y, v, k) y sus ejes."""

    def __init__(self, C, D, k=.12):
        self.C, self.D, self.k = V(C, dtype=float), V(D, dtype=float), k
        self.arr = unir(self.D - self.C); self.n = unir(np.cross(Y, self.arr)); self.h = float(np.linalg.norm(self.D - self.C))

    def __call__(self, y, v, k=0.):
        p = self.C + (self.D - self.C) * v + self.n * (self.k + k)
        return V([p[0], y, p[2]])

    def rect(self, o, y0, y1, v0, v1, m, k=.02):
        o.malla([self(y0, v0, k), self(y1, v0, k), self(y1, v1, k), self(y0, v1, k)], [(0, 1, 2, 3) if y1 > y0 else (3, 2, 1, 0)], m)

    def placa(self, o, y, v, w, h, m, e=.06, corte=0., ch=.03):
        placa(o, self(y, v), Y, self.arr, w, h, m, e=e, ch=ch, corte=corte)

    def q(self, y, v, g=.02):
        return plano_q(self(y, v), Y, self.arr, g)


def ventanilla(o, w, y, v, a, h, marco="negro2"):
    w.placa(o, y, v, a, h, marco, e=.07, corte=.12); placa(o, w(y, v, .07), Y, w.arr, a - .3, h - .3, "vidrio", e=.03, ch=.01, corte=.08)


# -- gente ------------------------------------------------------------------------------------------------------

def persona(o, manos, ropa, cabeza="casco", piernas=True, giro=0., p=(0, 0, 0), poncho=None, capa=None, chaleco=True):
    """Figura de 1,8 m (5,4 unidades), pies en p, mirando a +Y. ropa: (torso y brazos, pantalón, chaleco, casco). manos: ((x, y, z) derecha, izquierda)."""
    t_, g_, c_, k_ = ropa
    o.mover(mat(rot("z", giro), p))
    if piernas:
        for s in (1, -1):
            o.loft([[V([s * (.3 + .05 * (1 - z / 2.7)) + r * math.cos(t), .06 * math.sin(z) + r * math.sin(t), z]) for t in np.linspace(0, 2 * math.pi, 8)] for z, r in ((.2, .2), (1.3, .23), (1.5, .26), (2.75, .33))], g_)
            o.caja((s * .35, .12, .15), (.36, .74, .3), "bota", b=.06); o.cil((s * .33, .04, .62), .27, .8, "bota", "z", 8)
    anillos(o, [(2.6, .5, .36, 0), (3.1, .48, .34, 0), (3.9, .66, .42, 0), (4.3, .62, .36, 0), (4.5, .3, .24, 0), (4.7, .2, .2, 0)], t_, 10)
    o.caja((0, 0, 2.72), (1.04, .8, .2), "cuero", b=.03)
    if chaleco:
        o.caja((0, .32, 3.82), (.86, .24, .8), c_, b=.1); o.caja((0, -.42, 3.7), (.8, .32, 1.1), c_, b=.08)
        for x in (-.28, 0, .28):
            o.caja((x, .5, 3.5), (.22, .14, .3), "cuero", b=.03)
    if poncho:
        E = [(2.5, 1.02, .84), (2.8, .97, .79), (2.95, .94, .77), (3.3, .88, .71), (3.45, .86, .69), (3.8, .8, .62), (3.95, .77, .58), (4.4, .52, .4), (4.62, .27, .25)]
        for i, (a, b) in enumerate(zip(E, E[1:])):
            anillos(o, [(z, x, y, 0) for z, x, y in (a, b)], poncho[i % 2], 12, tapas=False)
        anillos(o, [(2.5, .99, .81, 0), (4.4, .5, .38, 0)][::-1], poncho[0], 12, tapas=False)
    if capa:
        v = [V([x * (.62 + .3 * u), -.44 - .5 * u - .1 * math.cos(2.6 * x), 4.4 - 3.1 * u]) for u in np.linspace(0, 1, 4) for x in (-1, -.35, .35, 1)]
        F = [(4 * i + j, 4 * i + j + 1, 4 * i + j + 5, 4 * i + j + 4) for i in range(3) for j in range(3)]
        o.malla([q + V([0, -.015, 0]) for q in v], [f[::-1] for f in F] if np.cross(v[1] - v[0], v[5] - v[0])[1] > 0 else F, capa)
        o.malla([q + V([0, .015, 0]) for q in v], F if np.cross(v[1] - v[0], v[5] - v[0])[1] > 0 else [f[::-1] for f in F], capa)
    # cabeza
    o.torno((0, .02, 4.62), [(.16, 0), (.33, .12), (.38, .34), (.36, .56), (.2, .74), (.02, .78)], "piel" if cabeza not in ("cupula", "cresta") else k_, "z", 10)
    if cabeza == "casco":
        o.torno((0, -.02, 5.0), [(.46, 0), (.45, .18), (.34, .38), (.14, .48), (.01, .5)], k_, "z", 12); o.caja((0, .37, 5.02), (.56, .14, .16), "vidrio", b=.04); o.tubo([(.36, .1, 5.0), (.26, .26, 4.7), (0, .34, 4.62)], .03, "cuero", 4); o.tubo([(-.36, .1, 5.0), (-.26, .26, 4.7), (0, .34, 4.62)], .03, "cuero", 4)
    elif cabeza == "gorra":
        o.torno((0, -.02, 5.08), [(.41, 0), (.43, .24), (.4, .32), (.01, .36)], k_, "z", 12); o.caja((0, .5, 5.12), (.62, .36, .05), k_, b=.02)
    elif cabeza == "chambergo":
        o.torno((0, -.02, 5.08), [(.4, -.02), (1.0, .04), (1.02, .1), (.44, .08), (.42, .4), (.3, .54), (.01, .5)], k_, "z", 14); o.torno((0, -.02, 5.15), [(.455, 0), (.45, .14)], "negro2", "z", 14, tapas=False); o.caja((0, .37, 4.78), (.3, .1, .1), "negro2", b=.02)
    elif cabeza == "cupula":                                          # yelmo dorado redondo, visor corrido
        o.torno((0, -.02, 4.9), [(.45, 0), (.47, .2), (.42, .42), (.26, .6), (.01, .7)], k_, "z", 14); o.torno((0, -.02, 5.02), [(.475, 0), (.475, .16)], "vidrio", "z", 14, tapas=False); o.caja((0, .4, 4.72), (.3, .2, .24), "negro2", b=.05); o.caja((0, -.02, 5.6), (.08, .5, .14), "purpura")
    elif cabeza == "cresta":                                          # yelmo de bronce cerrado, con cimera
        o.torno((0, 0, 4.7), [(.34, 0), (.46, .16), (.47, .5), (.36, .8), (.01, .94)], k_, "z", 12); o.caja((0, .46, 5.1), (.62, .1, .1), "negro"); o.caja((0, .47, 4.92), (.09, .1, .34), "negro")
        lamina(o, [(-.06, y, z) for y, z in ((-.72, 5.3), (-.44, 5.24), (0, 5.56), (.46, 5.36), (.4, 5.82), (-.1, 6.02), (-.54, 5.86))], X, "purpura", e=.12, dorso="purpura", ch=.02)
    for s, m in zip((1, -1), manos):
        h, m = V([s * .72, 0, 4.12]), V(m, dtype=float)
        d = m - h
        c = (h + m) / 2 + unir(V([s * .8, -.3, -.9])) * math.sqrt(max(.02, 1.05 ** 2 - min(1.04, np.linalg.norm(d) / 2) ** 2))
        o.tubo([h, c, m], .17, t_, 7); o.caja(tuple(m), (.24, .26, .24), "cuero", b=.05)
        if not poncho:
            o.caja((s * .78, 0, 4.2), (.4, .56, .34), c_, b=.1)
    o.volver()


def motriz(o, OR, juego, hueso, y, x, m="acero", cubo="bronce", llanta=None):
    """Rueda motriz de oruga con la mitad de triángulos que `Oruga.rueda`; se repite cada 180/nr grados. x: cara de afuera."""
    R, z, n = OR.R, OR.zc, OR.nr
    o.en(juego, hueso)
    o.cil((0, y, z), R - .22, OR.ancho * .8, m, "x", 2 * n + 2, b=.08)
    for k in range(2 * n):
        o.caja((0, 0, R - .2), (.3, .28, .2), m, afina=(1, .5), r=rot("x", 180 / n * k), t=(OR.ancho * .3, y, z))
    a = x - .14
    o.torno((a, y, z), [(R * .72, -.1), (R * .72, .1), (R * .56, .16), (R * .5, .02), (R * .34, .02)], llanta or m, "x", 2 * n, tapas=False); o.cil((a + .06, y, z), R * .34, .3, cubo, "x", 10, b=.07)
    for k in range(n):
        w = 2 * math.pi * k / n; o.bulon((a + .12, y + R * .62 * math.cos(w), z + R * .62 * math.sin(w)), (1, 0, 0), cubo, .1, .08)


def esfera(o, c, R, m, n=16, k=5, alto=1., desde=0.):
    """Cúpula: media esfera (o menos) apoyada en c."""
    o.torno(tuple(c), [(R * math.cos(t), R * alto * math.sin(t)) for t in np.linspace(math.radians(desde), math.radians(88), k + 1)], m, "z", n)


# -- movimiento ---------------------------------------------------------------------------------------------------

def suave(x, a, b):
    """0 en a, 1 en b, suave."""
    u = min(1., max(0., (x - a) / (b - a)))
    return u * u * (3 - 2 * u)


def pose_fac(a, f, N, torres=(), balanceo=1., tiros=(), empuje=.12):
    """Pose del casco y de las torres. N: cuadros por animación; tiros: cuadros en los que el casco acusa el disparo. Devuelve (p, t, w)."""
    t = f / N[a]
    w, s = 2 * math.pi * t, math.sin
    p = {}
    if a == "idle":
        p["hull"] = (I3, (0, 0, .012 * s(6 * w)))
    elif a == "move":
        p["hull"] = (rot("x", .7 * balanceo * s(w)) @ rot("y", .5 * balanceo * s(w + 1.2)), (0, 0, .07 * balanceo * s(2 * w)))
    else:
        g = sum(golpe(f, c, 1.2, 7) + golpe(f + N[a], c, 1.2, 7) for c in tiros)
        p["hull"] = (rot("x", .5 * balanceo * min(g, 1.5)), (0, -empuje * min(g, 1.5), 0))
    for h, amp, fase in torres:
        k = {"idle": 1., "move": 0., "attack": .5}[a]
        p[h] = (rot("z", k * amp * (s(w + fase) - s(fase))), (0, 0, 0))
    return p, t, w


def fuego(o, juego, hueso, L, R, trozos=3, lenguas=15, mats=("fuego_c", "fuego_n", "fuego_r", "humo")):
    """Chorro de fuego hacia +Y desde el origen: lenguas sueltas que se encastran, claras en la boca y con humo en la punta. `trozos` huesos (hueso0, hueso1...)
    que se agrandan de a uno."""
    g = np.random.default_rng(7)
    U = lambda a, b: float(g.uniform(a, b))
    for i in range(trozos):
        j = f"{juego}{i}"
        o.en(j, f"{hueso}{i}")
        for q in range(lenguas):
            u = (i + (q + U(0, 1)) / lenguas) / trozos                # posición de la lengua en el chorro
            r = R * (.1 + .9 * u ** .85) * (1 if u < .82 else 1 - 1.6 * (u - .82))
            t = 2.4 * q + U(-.4, .4); d = r * U(.2, .62) * (q % 4 > 0)
            c = V([d * math.cos(t), L * u, d * math.sin(t) + .16 * R * u * u * 3]); e = unir(V([.32 * math.cos(t) * u, 1., .32 * math.sin(t) * u + .3 * u]))
            l, w = L * U(.13, .2) * (.65 + .6 * u), max(.1 * R, r * U(.4, .62))
            k = min(3, int(3.7 * max(0, u + U(-.16, .16)) ** 1.25)) if u > .12 else 0
            a = unir(np.cross(e, Z)); b = np.cross(a, e); n = 6
            v = [c - e * l * .5] + [c + e * l * y + (a * math.cos(z) + b * math.sin(z)) * w * h * U(.8, 1.15) for y, h in ((-.24, .72), (.12, 1.), (.55, .5)) for z in np.linspace(0, 2 * math.pi, n, endpoint=False)] + [c + e * l * 1.05 + Z * .1 * w]
            F = [(0, 1 + z, 1 + (z + 1) % n) for z in range(n)] + [(1 + n * y + z, 1 + n * (y + 1) + z, 1 + n * (y + 1) + (z + 1) % n, 1 + n * y + (z + 1) % n) for y in range(2) for z in range(n)] + [(1 + 2 * n + z, 3 * n + 1, 1 + 2 * n + (z + 1) % n) for z in range(n)]
            A, B, C = (v[x] for x in F[n][:3])                         # el orden se mira una vez: todas las caras giran igual
            fuera = np.cross(B - A, C - A) @ ((A + B + C) / 3 - c) > 0
            o.malla(v, F if fuera else [f[::-1] for f in F], mats[k])
