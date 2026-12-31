"""Piezas comunes de los fusiles avanzados y las ametralladoras (fusiles_<sigla>.py): cuerpos facetados, camisas caladas de verdad,
fajas, placas, letras grabadas, bocas y cargadores. Mismas medidas y ejes que armas.py: metros, X derecha, Y frente, Z arriba.
Cada arma se dibuja una sola vez y sirve para la mano del jugador (armas.py) y para el soldado (al_hombro).
"""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel as _piel, cascara, tor as _tor, cerrar
import armas
from armas import meter, antih, prisma, marco, octo, tornillos, cartucho, BORE, RIEL


def piel(o, secs, m, n=20, *a, **q): _piel(o, secs, m, max(10, n // 2) if armas.LIVIANO else n, *a, **q)
def tor(o, c, R, r, m, eje="z", n=20, k=8): _tor(o, c, R, r, m, eje, max(8, n // 2) if armas.LIVIANO else n, 4 if armas.LIVIANO else k)


def cuerpo(o, poli, w, m, capas=((1., .0055), (.86, .0015), (.62, 0.)), x=0.):
    """Bloque de perfil (y, z) con los costados facetados: capas = (fracción del medio ancho, cuánto se mete el contorno), de afuera hacia adentro."""
    if armas.LIVIANO: capas = (capas[0], capas[-1])
    p = antih(poli); h = w / 2; k = len(p); R = [(-f, d) for f, d in capas] + [(f, d) for f, d in capas[::-1]]; v = []
    for f, d in R: q = meter(p, d) if d else p; v += [(x + f * h, a, b) for a, b in q]
    n = len(R); c = [(r * k + i, r * k + (i + 1) % k, (r + 1) * k + (i + 1) % k, (r + 1) * k + i) for r in range(n - 1) for i in range(k)]
    cerrar(o, v, c + [tuple(range(k - 1, -1, -1)), tuple((n - 1) * k + i for i in range(k))], m)


def placas(o, poli, x, e, m, ch=.0009, lados=(1, -1)):
    """Placa apoyada en cada costado: de x hacia afuera, e de espesor."""
    for s in lados:
        if ch <= .0002:        # calcomanía o ranura: una sola cara, apenas despegada
            p = antih(poli); o.malla([(s * (x + e + .0004), a, b) for a, b in p], [tuple(range(len(p)))[::s]], m)
        else: prisma(o, poli, e, m, ch, s * (x + e / 2))


def faja(o, pts, w, x, e, m, ch=.0006, lados=(1, -1)):
    """Tira de ancho w que sigue una quebrada (y, z) sobre los costados; w puede ser una lista, un ancho por punto."""
    P = V(pts, float); W = w if isinstance(w, (list, tuple)) else [w] * len(P); a, b = [], []
    for i in range(len(P)):
        d1 = P[i] - P[i - 1] if i else P[1] - P[0]; d2 = P[i + 1] - P[i] if i < len(P) - 1 else d1; d1, d2 = d1 / np.linalg.norm(d1), d2 / np.linalg.norm(d2)
        n = V([-d1[1] - d2[1], d1[0] + d2[0]]); n /= np.linalg.norm(n); k = W[i] / 2 / max(.45, float(n @ V([-d1[1], d1[0]]))); a.append(P[i] + n * k); b.append(P[i] - n * k)
    placas(o, a + b[::-1], x, e, m, ch, lados)


def seis(o, a, b, y0, y1, m):
    """Tramo de sección cuadrangular: a = (p, q) de afuera, b = (p, q) de adentro, en (x, z), entre y0 e y1."""
    v = [(x, y, z) for y in (y0, y1) for x, z in (a[0], a[1], b[1], b[0])]; cerrar(o, v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m)


def camisa(o, sec, tramos, e, m, vent=None, borde=.3):
    """Tubo de chapa de sección `sec` (x, z) entre las y de `tramos`, con ventanas pasantes.
    vent: {lado: (tramos calados, desde, hasta)} con la fracción del ancho; lo que se ve adentro es lo que haya adentro."""
    P = antih(sec); Q = meter(P, e); n = len(P)
    for i in range(n):
        p, q, a, b = P[i], P[(i + 1) % n], Q[i], Q[(i + 1) % n]; L = lambda f, A, B: A + (B - A) * f; y0, y1 = tramos[0], tramos[-1]
        if not vent or i not in vent: seis(o, (p, q), (a, b), y0, y1, m); continue
        cual, f0, f1 = vent[i]
        seis(o, (p, L(f0, p, q)), (a, L(f0, a, b)), y0, y1, m); seis(o, (L(f1, p, q), q), (L(f1, a, b), b), y0, y1, m); y = y0
        for u, w in cual: seis(o, (L(f0, p, q), L(f1, p, q)), (L(f0, a, b), L(f1, a, b)), y, u, m) if u > y else None; y = w
        if y < y1: seis(o, (L(f0, p, q), L(f1, p, q)), (L(f0, a, b), L(f1, a, b)), y, y1, m)


def ocho(a, b, k, z=BORE):
    """Octógono de medio ancho a, medio alto b y corte k; el lado 0 es el derecho, el 2 el de arriba, el 4 el izquierdo y el 6 el de abajo."""
    return [(a, z - b + k), (a, z + b - k), (a - k, z + b), (-a + k, z + b), (-a, z + b - k), (-a, z - b + k), (-a + k, z - b), (a - k, z - b)]


def riel(o, y0, y1, z=RIEL, m="grafito", base=None, w=.0208):
    """Riel con ranuras: dientes en trapecio sobre una base corrida."""
    if base: prisma(o, [(y0 - .002, z - .0092), (y1 + .002, z - .0092), (y1 + .001, z - .0058), (y0 - .001, z - .0058)], .0165, base, .0008)
    if armas.LIVIANO: prisma(o, [(y0, z - .0068), (y1, z - .0068)] + [(y1, z - .0008), (y0, z - .0008)], w * .9, m); return
    prisma(o, [(y0, z - .0068), (y1, z - .0068), (y1, z - .0028), (y0, z - .0028)], w * .74, m, .0006); n = max(2, round((y1 - y0) / .0102)); d = (y1 - y0) / n; k = w / 2
    for i in range(n):
        a, b = y0 + d * i + d * .24, y0 + d * (i + 1) - d * .24 + d * .06
        v = [(X, y, Z) for y in (a, b) for X, Z in ((k * .76, z - .0036), (k, z - .0022), (k * .84, z), (-k * .84, z), (-k, z - .0022), (-k * .76, z - .0036))]
        cerrar(o, v, [tuple(range(6)), tuple(range(6, 12))] + [(j, (j + 1) % 6, 6 + (j + 1) % 6, 6 + j) for j in range(6)], m)


def aletas(o, y0, y1, r, R, m="aleta", nucleo="negro", n=12, z=BORE, paso=.0078):
    """Caño con aletas para adentro de una camisa calada."""
    if armas.LIVIANO: o.cil((0, (y0 + y1) / 2, z), R, y1 - y0, "grafito", "y", 8); return
    o.cil((0, (y0 + y1) / 2, z), r, y1 - y0, nucleo, "y", n); k = int((y1 - y0) / paso)
    for i in range(k): o.cil((0, y0 + (i + .5) * paso, z), R, paso * .42, m, "y", n)


def bocacha(o, y, L, r, m="grafito", z=BORE, n=6, a=.0044):
    """Apagallamas de dientes: cuello, corona y ranuras abiertas, con el ánima a la vista."""
    o.torno((0, y, z), [(r * .74, 0), (r * .98, .002), (r * .98, L * .2), (r * .8, L * .25), (r * .8, L * .3), (r, L * .34), (r, L * .42), (a, L * .42)], m, "y", 20, tapas=False); q = 2 * math.pi / n
    for i in range(n):
        w = q * i; c = [(math.cos(w + t * q), math.sin(w + t * q)) for t in (-.3, 0., .3)]; v = [(R * X, y + Y, z + R * Z) for Y, k in ((L * .41, 1.), (L - .002, 1.), (L, .93)) for R in (r * k, r * .6) for X, Z in c]
        f = [(0, 1, 7, 6), (1, 2, 8, 7), (6, 7, 13, 12), (7, 8, 14, 13), (4, 3, 9, 10), (5, 4, 10, 11), (10, 9, 15, 16), (11, 10, 16, 17), (3, 0, 6, 9), (9, 6, 12, 15), (2, 5, 11, 8), (8, 11, 17, 14), (12, 13, 16, 15), (13, 14, 17, 16), (0, 3, 4, 1), (1, 4, 5, 2)]; cerrar(o, v, f, m)
    o.cil((0, y + L * .43, z), a, .001, "negro", "y", 12)


def pasador(o, P, x, m="acero", r=.0032):
    """Pernos con cabeza hexagonal hundida en los dos costados."""
    if armas.LIVIANO: return
    for y, z in P:
        for s in (1, -1): o.torno((s * x, y, z), [(r, 0), (r, s * .0009), (r * .84, s * .0016), (r * .52, s * .0016)], m, "x", 12, tapas=False); o.torno((s * (x + .0011), y, z), [(r * .54, 0), (r * .01, s * .0001)], "negro", "x", 6, tapas=False)


_G = dict(A=[(0, 0, .5, 1, 1, 0), (.22, .38, .78, .38)], B=[(0, 0, 0, 1, .8, 1, .95, .75, .7, .52, 0, .52), (.7, .52, 1, .28, .8, 0, 0, 0)], C=[(1, 1, .2, 1, 0, .8, 0, .2, .2, 0, 1, 0)], D=[(0, 0, 0, 1, .7, 1, 1, .7, 1, .3, .7, 0, 0, 0)], E=[(1, 1, 0, 1, 0, 0, 1, 0), (0, .52, .8, .52)],
          F=[(1, 1, 0, 1, 0, 0), (0, .52, .8, .52)], G=[(1, 1, .2, 1, 0, .8, 0, .2, .2, 0, 1, 0, 1, .45, .6, .45)], H=[(0, 0, 0, 1), (1, 0, 1, 1), (0, .5, 1, .5)], I=[(.5, 0, .5, 1)], K=[(0, 0, 0, 1), (1, 1, 0, .45), (.25, .6, 1, 0)], L=[(0, 1, 0, 0, 1, 0)], M=[(0, 0, 0, 1, .5, .4, 1, 1, 1, 0)],
          N=[(0, 0, 0, 1, 1, 0, 1, 1)], O=[(.2, 0, 0, .2, 0, .8, .2, 1, .8, 1, 1, .8, 1, .2, .8, 0, .2, 0)], P=[(0, 0, 0, 1, .8, 1, 1, .75, .8, .48, 0, .48)], Q=[(.2, 0, 0, .2, 0, .8, .2, 1, .8, 1, 1, .8, 1, .2, .8, 0, .2, 0), (.6, .35, 1, 0)], R=[(0, 0, 0, 1, .8, 1, 1, .75, .8, .48, 0, .48), (.5, .48, 1, 0)],
          S=[(1, 1, .15, 1, 0, .8, .1, .55, .9, .45, 1, .2, .85, 0, 0, 0)], T=[(0, 1, 1, 1), (.5, 1, .5, 0)], U=[(0, 1, 0, .2, .2, 0, .8, 0, 1, .2, 1, 1)], V=[(0, 1, .5, 0, 1, 1)], X=[(0, 0, 1, 1), (0, 1, 1, 0)], Y=[(0, 1, .5, .5, 1, 1), (.5, .5, .5, 0)], Z=[(0, 1, 1, 1, 0, 0, 1, 0)])
_G.update({"0": _G["O"], "1": [(.15, .75, .55, 1, .55, 0)], "2": [(0, .8, .2, 1, .8, 1, 1, .8, 1, .6, 0, 0, 1, 0)], "3": [(0, 1, 1, 1, .45, .58, 1, .35, .8, 0, 0, 0)], "4": [(.8, 0, .8, 1, 0, .3, 1, .3)], "5": [(1, 1, 0, 1, 0, .55, .75, .55, 1, .3, .75, 0, 0, 0)], "6": [(.9, 1, .3, 1, 0, .6, 0, .2, .2, 0, .8, 0, 1, .25, .8, .5, 0, .5)],
           "7": [(0, 1, 1, 1, .4, 0)], "8": [(.2, .52, 0, .75, .2, 1, .8, 1, 1, .75, .8, .52, .2, .52, 0, .25, .2, 0, .8, 0, 1, .25, .8, .52)], "9": [(.1, 0, .7, 0, 1, .4, 1, .8, .8, 1, .2, 1, 0, .75, .2, .5, 1, .5)], "-": [(.1, .48, .9, .48)], "/": [(0, 0, 1, 1)], ".": [(.4, 0, .6, 0)]})


def letras(o, t, y, z, x, h, m, lado=-1, g=None):
    """Texto grabado en un costado, que se lee derecho desde ese lado. (y, z) es donde empieza."""
    if armas.LIVIANO: return
    g = g or h * .16; paso = h * .92
    for i, c in enumerate(t):
        for q in _G.get(c, ()):
            P = [(y + lado * (i * paso + q[k] * h * .6), z + q[k + 1] * h) for k in range(0, len(q), 2)]
            for a, b in zip(P, P[1:]): faja(o, [a, b], g, x, .0003, m, .0001, (lado,))


def balas(o, x, y, z, n, L=.0446, r=.0046, paso=(0, 0, -.0098), m="laton"):
    if armas.LIVIANO: return
    for i in range(n): o.mover(mat(None, (x + paso[0] * i, y + paso[1] * i, z + paso[2] * i))); cartucho(o, -L * .62, L, r, m); o.volver()


def recto(o, w, d, L, m, base, incl=0., ventana=None, costillas=5, curva=0., cost="grafito"):
    """Cargador de chapa facetado: baja en -z desde el asiento y se inclina `incl` hacia el frente en la punta. ventana: material de la mirilla."""
    N = 2 if armas.LIVIANO else 6; S = [(-L * i / N, incl * i / N + curva * (i / N) ** 2) for i in range(N + 1)]; v = []; a, b, k = w / 2, d / 2, .0045
    for z, y in S: v += [(X, y + Y, z) for X, Y in ((a, -b + k), (a, b - k), (a - k, b), (-a + k, b), (-a, b - k), (-a, -b + k), (-a + k, -b), (a - k, -b))]
    cerrar(o, v, [(r * 8 + i, r * 8 + (i + 1) % 8, (r + 1) * 8 + (i + 1) % 8, (r + 1) * 8 + i) for r in range(N) for i in range(8)] + [tuple(range(7, -1, -1)), tuple(N * 8 + i for i in range(8))], m)
    en = lambda t: (-L * t, incl * t + curva * t * t)
    for i in range(costillas): t = .3 + .58 * i / max(1, costillas - 1); z, y = en(t); [prisma(o, [(y - d * .3, z - L * .018), (y + d * .36, z - L * .018), (y + d * .33, z + L * .018), (y - d * .3, z + L * .018)], .0022, cost, .0007, s * w * .5) for s in (1, -1)]
    z, y = en(1.); prisma(o, [(y - d * .53, z - .009), (y + d * .54, z - .009), (y + d * .56, z + .001), (y + d * .52, z + .006), (y - d * .52, z + .006), (y - d * .55, z + .001)], w * 1.16, base, .0018)
    if ventana:
        z0, y0 = en(.32); z1, y1 = en(.86); placas(o, [(y0 - d * .4, z0), (y0 - d * .355, z0), (y1 - d * .355, z1), (y1 - d * .4, z1)], w * .5 - .0002, .0007, ventana, .0002)
    balas(o, .003, 0, .004, 1); balas(o, -.003, 0, 0., 1)


def suelas(o, y, z0, z1, w, L, m="goma", placa="grafito", n=7):
    """Cantonera: placa y goma con estrías, un poco curva."""
    zc, h = (z0 + z1) / 2, (z1 - z0) / 2; prisma(o, [(y, z0 + .003), (y + .006, z0), (y + .006, z1), (y, z1 - .003)], w, placa, .0016)
    P = [(y + .001, z0 + .002), (y + .001, z1 - .002), (y - L * .8, z1 - .004), (y - L * .9, zc + h * .4), (y - L * .72, zc - h * .1), (y - L, z0 + .004)]; cuerpo(o, P, w * .97, m, ((1., .004), (.8, .001), (.5, 0.)))
    for i in range(n): t = (i + .7) / (n + .4); z = z0 + (z1 - z0) * t; o.caja((0, y - L * (.86 if t > .55 else .84), z), (w * .72, .0036, .0034), m, b=.0008)


def cano(o, y0, y1, r0, r1=None, m="acero", z=BORE, n=18, estrias=0):
    """Caño a la vista, con canaletas si se pide."""
    r1 = r1 or r0; o.cil((0, (y0 + y1) / 2, z), r0, y1 - y0, m, "y", n, r2=r1)
    for i in range(estrias): w = 2 * math.pi * (i + .5) / estrias; o.tubo([(r0 * .93 * math.cos(w), y0 + .012, z + r0 * .93 * math.sin(w)), (r1 * .93 * math.cos(w), y1 - .012, z + r1 * .93 * math.sin(w))], r0 * .2, "negro", 6)


def empunar(o, y=-.015, z=.035, ang=.38, L=.106, w=.03, m="goma", espina="grafito", tapa="grafito", grabado=True):
    """Empuñadura anatómica: curva atrás para la palma, estrías al frente, cachas picadas y tapa."""
    o.mover(mat(rot("x", -math.degrees(ang)), (0, y, z))); S = [(-L, 0, -.001, w * .5, .0265), (-L + .006, 0, -.001, w * .52, .0272), (-L * .74, 0, -.0015, w * .48, .0242), (-L * .45, 0, -.0005, w * .54, .0262), (-L * .16, 0, .0, w * .49, .024), (.0, 0, .002, w * .44, .0245), (.013, 0, .003, w * .42, .025)]
    piel(o, S, m, 20, 2.9); cascara(o, [(a, b, c - .0006, d, f) for a, b, c, d, f in S[1:]], espina, 222, 318, .0024, 10, 2.9, labio=.001); piel(o, [(-L - .0055, 0, -.001, w * .5, .0268), (-L - .004, 0, -.001, w * .55, .0285), (-L + .001, 0, -.001, w * .55, .0285)], tapa, 20, 3.2)
    for i in range(4): o.caja((0, .0245 + (.0012 if i in (1, 2) else 0), -L * .3 - i * .0155), (w * .62, .0046, .0085), m, b=.0018)
    if grabado and not armas.LIVIANO:
        for s in (1, -1):
            for i in range(6):
                for j in range(3): o.mover(mat(None, (s * w * .515, -.0085 + j * .0078, -L * .3 - i * .0088))); o.caja((0, 0, 0), (.002, .0052, .0058), m, b=.0007, r=rot("x", 45)); o.volver()
    o.volver()


def mirilla(o, sec, y0, y1, e, m, borde, visera=.012):
    """Carcasa hueca del visor de tubo (el vidrio lo pone el juego): camisa con labio adelante y atrás y visera arriba."""
    camisa(o, sec, [y0, y1], e, m); P = antih(sec); g = V([[a - x, b - z] for (a, b), (x, z) in zip(P, meter(P, .0016))]); camisa(o, P + g, [y1 - .008, y1 + .002], e + .0016, borde); camisa(o, P + g * .8, [y0 - .002, y0 + .004], e + .0012, borde)
    n = len(P); zt = P[:, 1].max(); [seis(o, (P[i], P[(i + 1) % n]), (meter(P, e)[i], meter(P, e)[(i + 1) % n]), y1, y1 + visera, m) for i in range(n) if (P[i][1] + P[(i + 1) % n][1]) / 2 > zt - .006]


def linterna(o, x, y0, y1, z, r, m, frente="grafito", luz="luz"):
    """Linterna o puntero en su tubo, con lente al frente."""
    L = y1 - y0; o.torno((x, y0, z), [(r * .5, 0), (r * .84, .002), (r * .84, L * .1), (r, L * .14), (r, L * .62), (r * .88, L * .64), (r * .88, L * .7), (r * 1.06, L * .74), (r * 1.06, L * .97), (r * .98, L), (r * .76, L), (r * .7, L * .93)], m, "y", 20, tapas=False)
    o.torno((x, y0 + L * .72, z), [(r * 1.07, 0), (r * 1.13, .0015), (r * 1.13, L * .27), (r * 1.02, L * .285), (r * .76, L * .285)], frente, "y", 20, tapas=False); o.torno((x, y0 + L * .92, z), [(r * .8, 0), (r * .4, .0014), (r * .01, .002)], luz, "y", 16, tapas=False)
    for i in range(8): w = math.pi * i / 4; o.caja((x + r * 1.13 * math.cos(w), y0 + L * .86, z + r * 1.13 * math.sin(w)), (.0026, L * .16, .0026), frente, b=.0006)


def redondo(r, n=16, z=BORE, x=0., k=1., f=.5):
    """Sección redonda de n lados (x, z), para camisa(); k la estira a lo alto. Los lados van en sentido antihorario desde la derecha."""
    return [(x + r * math.cos(2 * math.pi * (i + f) / n), z + r * k * math.sin(2 * math.pi * (i + f) / n)) for i in range(n)]


def anillo(o, y, L, r, m, r0=None, z=BORE, x=0., n=28, lab=.0012):
    """Collar alrededor de un caño: de y a y + L."""
    r0 = r0 or r * .7; o.torno((x, y, z), [(r0, 0), (r - lab, 0), (r, lab), (r, L - lab), (r - lab, L), (r0, L)], m, "y", n, tapas=False)


def vueltas(o, P, m, n, r=.0018, incl=0., e=2.6, k=16):
    """Cuerda dada vuelta alrededor de una pieza. P = [(y, z, medio ancho, medio alto)], n vueltas repartidas; incl corre cada vuelta de un costado al otro."""
    if armas.LIVIANO:                       # de lejos la cuerda es una faja
        P = V(P, float)
        if n > 2: _piel(o, [(y, 0, z, a + r, b + r) for y, z, a, b in P], m, 10, e, "y")
        return
    P = V(P, float); N = n; T = np.linspace(0, 1, len(P))
    for i in range(N):
        t = (i + .5) / N; y, z, a, b = [np.interp(t, T, P[:, j]) for j in range(4)]; d = [np.interp(min(1, t + .02), T, P[:, j]) - np.interp(max(0, t - .02), T, P[:, j]) for j in (0, 1)]; q = math.hypot(*d) or 1.; ny, nz = -d[1] / q, d[0] / q; L = []
        for j in range(k + 1):
            w = 2 * math.pi * j / k; c, s = math.cos(w), math.sin(w); X = a * abs(c) ** (2 / e) * (1 if c > 0 else -1); H = b * abs(s) ** (2 / e) * (1 if s > 0 else -1); L.append((X, y + ny * H + incl * c * d[0] / q, z + nz * H + incl * c * d[1] / q))
        o.tubo(L, r, m, 6)


def girada(o, c, d, m, w, b=0.):
    """Caja acostada sobre un caño: girada w radianes alrededor de su propio centro."""
    o.caja((0, 0, 0), d, m, b=b, r=rot("y", -math.degrees(w)), t=c)


def tirante(o, a, b, r, m, n=10): o.tubo([a, b], r, m, n)


def pie_visor(o, m, base, y=.022, z=.142, w=.0235, baja=.0165):
    """Zócalo macizo de un visor de tubo: abraza el riel y sube hasta la carcasa."""
    prisma(o, [(y + .027, RIEL + .003), (y + .018, z - baja), (y - .018, z - baja), (y - .029, RIEL + .003)], w, m, .0024); prisma(o, [(y + .029, RIEL - .004), (y + .029, RIEL + .0042), (y - .031, RIEL + .0042), (y - .031, RIEL - .004)], w + .0045, base, .0014)


def guardas(o, m, base, borde=None, forma=None, y=.022, w=.0486, L=.058, zb=.1212):
    """Pie y orejas del visor abierto de la ametralladora (el marco y el vidrio los pone el juego). forma: perfil (y, z) de la oreja, relativo a (y, zb)."""
    prisma(o, [(y - L * .56, RIEL - .004), (y + L * .56, RIEL - .004), (y + L * .54, RIEL + .0036), (y - L * .54, RIEL + .0036)], .0285, base, .0014); prisma(o, [(y - L * .44, RIEL + .002), (y + L * .46, RIEL + .002), (y + L * .36, zb), (y - L * .38, zb)], w * .72, m, .0022)
    F = forma or [(-.026, -.002), (.028, -.002), (.028, .007), (.012, .019), (-.01, .019), (-.026, .009)]
    for s in (1, -1): prisma(o, [(y + a, zb + b) for a, b in F], .0036, m, .001, s * w * .545)
    if borde: pasador(o, [(y + .02, zb + .003), (y - .018, zb + .003)], w * .545 + .0018, borde, .0032)


def patas(o, y0, y1, z0, z1, x, m, pie="goma", r=.0044, m2=None):
    """Bípode plegado contra el guardamanos: de la bisagra (y0, z0) hacia atrás hasta (y1, z1)."""
    prisma(o, [(y0 - .013, z0 - .004), (y0 + .011, z0 - .004), (y0 + .013, z0 + .012), (y0 - .015, z0 + .012)], x * 1.5, m, .002); o.cil((0, y0, z0), r * 1.25, x * 2, "acero", "x", 14, b=.0008)
    for s in (1, -1): o.tubo([(s * x * .92, y0, z0), (s * x, (y0 + y1) / 2, (z0 + z1) / 2 - .002), (s * x, y1, z1)], r, m, 10); o.tubo([(s * x, y0 * .55 + y1 * .45, z0 * .55 + z1 * .45 - .002), (s * x, y0 * .25 + y1 * .75, z0 * .25 + z1 * .75 - .001)], r * 1.32, m2 or m, 10); prisma(o, [(y1 + .012, z1 + .005), (y1 - .012, z1 + .004), (y1 - .016, z1 - .003), (y1 + .01, z1 - .006)], r * 2.4, pie, .0012, s * x)


def arco(o, m, r=.0032, y0=-.012, y1=.034, z0=.0085, z1=.036):
    """Guardamonte de varilla."""
    o.tubo([(0, y1, z1), (0, y1 - .0005, z0 + .006), (0, y1 - .008, z0), (0, y0 + .01, z0 - .0005), (0, y0, z0 + .004)], r, m, 8)


def bajo(o, m, w=.027, y0=-.058, y1=.03):
    """Bloque del gatillo, entre el cajón y la empuñadura."""
    prisma(o, [(y0, .052), (y1 + .014, .052), (y1 + .006, .037), (y1 - .016, .033), (y0 + .028, .032), (y0 + .006, .039)], w, m, .0025)


def ventana(o, x, m="grafito", y0=-.002, y1=.066, z0=.068, z1=.088):
    """Ventana de expulsión con marco y deflector, en el costado derecho."""
    marco(o, [(y0, z0), (y1, z0), (y1, z1 - .003), (y1 - .004, z1), (y0 + .003, z1), (y0, z1 - .003)], .003, .0034, m, .0007, x); o.caja((x - .0002, (y0 + y1) / 2, (z0 + z1) / 2), (.0024, y1 - y0 - .004, z1 - z0 - .004), "negro"); prisma(o, [(y0 - .005, z0 + .002), (y0, z0 + .001), (y0, z1 - .001), (y0 - .005, z1 - .003)], .006, m, .001, x + .0016)


def _alivia(o):
    """Menos lados en todo lo redondo, y afuera lo que mide milímetros."""
    C, R, T, K = o.cil, o.torno, o.tubo, o.caja
    def cil(p, r, h, m, eje="z", n=16, b=0., **q): C(p, r, h, m, eje, max(5, min(10, n // 2)), **q)
    def torno(p, S, m, eje="z", n=16, **q): R(p, S, m, eje, max(5, min(10, n // 2) if max(abs(a) for a, _ in S) < .038 else min(18, n // 2)), **q) if max(abs(a) for a, _ in S) > .0048 else None
    def tubo(P, r, m, n=8, **q): T(P, r, m, 5, **q)
    def caja(p, d, m, b=0., **q): K(p, d, m, **q) if sorted(d)[1] > .006 else None
    o.cil, o.torno, o.tubo, o.caja, o.laurel = cil, torno, tubo, caja, lambda *a, **k: None


def al_hombro(o, J, nodo, suelto, k=1., t=(0, -.0148, -.063)):
    """La misma arma en las manos de un soldado, sin el detalle fino. El hueso del arma está más abajo y adelante que la mano del jugador;
    nodo: dónde va el cargador ((x, y, z), giro) y suelto(o, f) lo cuelga del hueso que se lleva la mano."""
    armas.LIVIANO = True; _alivia(o); o.mover(mat(np.eye(3) * k, t)); J["cuerpo"](o); p, r = nodo; o.mover(mat(rot("x", math.degrees(r)), p)); suelto(o, lambda: J["cargador"](o)); o.volver(); o.volver(); armas.LIVIANO = False
    for q in ("cil", "torno", "tubo", "caja", "laurel"): o.__dict__.pop(q, None)


def poner_en(T, juego):
    """Cuelga de un Taller el cuerpo, el cargador y la manija de cada arma nueva; cerrojo, gatillo y selector son los del chasis común."""
    T.o.uv_chico = {"negro": .35, "aleta": .4}
    for a, J in juego.items(): J["cuerpo"](T.en(a)); J["cargador"](T.en(a, "magazine")); J["monta"](T.en(a, "charging"))
