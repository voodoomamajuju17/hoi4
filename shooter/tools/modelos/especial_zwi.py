"""Arma especial y dron del Raj (ZWI): el Lanzador Chakra, un tubo corto azafrán pintado con flores que se abre en un loto de latón y muerde un
disco de acero calado de 40 cm, con la rueda de rayos blanca y carmesí atrás, guirnalda, borlas y campanitas; y el Nazar, cuadricóptero gordito
con cuerpo de templo: cúpula de latón, dos ojos grandes delineados, guirnalda de brazo a brazo y una campanita bajo cada rotor.
"""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC  # noqa: F401
from asc_automata import piel, tor, cerrar
from armas import prisma, en_piel
from nas_yanakuna import caja, torno, disco, lienzo
from armas_gen import MATS as M0
from especial_hsn import red, remache, curva, soga, arco_gatillo, uña, pinta

MATS = {k: dict(v) for k, v in M0.items()}
MATS.update(
    azafran=dict(c=(216, 120, 28), c2=(196, 98, 22), cm=.35, cu=.5, cb=.12, r=.36, me=.05, g=.6, s=.8, ba=0., fi=(236, 190, 128)),          # laca color azafrán
    carmesi=dict(pan=0., c=(156, 24, 38), c2=(136, 19, 33), cm=.4, cu=.5, cb=.12, r=.36, me=.05, g=.55, s=.4, ba=0., fi=(212, 122, 112)),
    cal=dict(c=(222, 214, 194), c2=(206, 196, 174), cm=.5, cu=.5, cb=.15, r=.5, me=0., g=.45, s=.8, ba=0., fi=(242, 236, 220)),
    oro=dict(c=(198, 148, 64), c2=(172, 122, 48), cm=.5, cu=.5, cb=.2, r=.26, me=.92, g=.45, s=.85, ba=0., fi=(240, 206, 132)),
    oro2=dict(c=(142, 100, 46), r=.4, me=.85, g=.6, s=.85, ba=0., fi=(214, 172, 104)),
    pulido=dict(c=(206, 208, 210), c2=(190, 193, 196), cm=.5, cu=.5, cb=.2, r=.15, me=.95, g=.35, s=.12, ba=0., fi=(226, 228, 230)),
    palo=dict(c=(96, 46, 30), c2=(70, 32, 22), cm=.25, cu=.5, cb=.06, r=.36, me=0., g=.5, s=.8, ba=0., fi=(166, 100, 66)),                   # palo de rosa
    seda=dict(c=(174, 26, 34), c2=(140, 18, 28), cm=1.8, cu=.5, cb=.15, r=.66, me=0., g=.35, s=.7, ba=0., fi=(218, 92, 84)),
    calendula=dict(c=(236, 122, 20), c2=(222, 98, 16), cm=1.2, cu=.5, cb=.2, r=.86, me=0., g=.7, s=.2, ba=0., fi=(252, 178, 60)), calendula3=dict(c=(196, 72, 14), c2=(178, 58, 10), cm=1.2, cu=.5, cb=.2, r=.9, me=0., g=.6, s=.2, ba=0., fi=(236, 130, 40)), calendula2=dict(c=(244, 184, 44), c2=(234, 156, 30), cm=1.2, cu=.5, cb=.2, r=.86, me=0., g=.7, s=.2, ba=0., fi=(255, 224, 124)),
    hoja=dict(c=(52, 96, 52), c2=(40, 76, 42), cm=1., cu=.5, cb=.2, r=.6, me=0., g=.3, s=.5, ba=0., fi=(110, 150, 88)), gema=dict(c=(178, 18, 74), r=.08, me=.3, g=0., s=0., ba=0.), negro=dict(c=(12, 11, 12), r=.8, g=0., s=0., ba=0.),
    k_azafran=dict(c=(220, 126, 32), r=.5, g=0., s=.6, ba=0.), k_carmesi=dict(c=(158, 24, 40), r=.5, g=0., s=.6, ba=0.), k_blanco=dict(c=(230, 222, 202), r=.5, g=0., s=.6, ba=0.), k_oro=dict(c=(214, 166, 78), r=.34, me=.7, g=0., s=.5, ba=0.),
    k_hoja=dict(c=(46, 92, 60), r=.5, g=0., s=.6, ba=0.), k_rosa=dict(c=(214, 96, 122), r=.5, g=0., s=.6, ba=0.), k_negro=dict(c=(18, 15, 17), r=.4, g=0., s=.3, ba=0.), k_iris=dict(c=(98, 46, 20), r=.2, g=0., s=.2, ba=0.),
    grabado=dict(c=(70, 62, 56), r=.4, me=.6, g=0., s=.3, ba=0., pin=True), lampara=dict(c=(255, 178, 84), r=.2, g=0., s=0., ba=0., em=1.))
DEL_DRON = ("azafran", "carmesi", "cal", "oro", "oro2", "seda", "calendula", "calendula2", "calendula3", "negro", "lampara", "palo", "gema", "k_azafran", "k_carmesi", "k_blanco", "k_oro", "k_hoja", "k_rosa", "k_negro", "k_iris")
for _k in DEL_DRON: MATS["d_" + _k] = dict(MATS[_k])
for _m in MATS.values(): _m["ba"] = 0.
MATS.update(s_oro=dict(MATS["k_oro"], pin=True), s_carmesi=dict(MATS["k_carmesi"], pin=True))      # lo pegado encima (s_) se aparta al hornear; lo estampado (k_) no: comparte vértices con la chapa y la estiraría
W = lambda n, f=0.: np.linspace(0, 2 * math.pi, n + 1)[:-1] + f


# -- adornos -------------------------------------------------------------------------------------------------------
def estampa(o, q, base, capas, fuera, paso=.016):
    """Pintura metida en la chapa: `base` y `capas` son [(polígono 2D, material)], la de arriba gana; q(x, y) lleva el dibujo a la superficie. Sale una sola malla
    con los vértices compartidos, así a lo lejos no se despega ni se astilla. `paso`: cada cuánto lleva un punto suelto para seguir la curva."""
    from mathutils.geometry import delaunay_2d_cdt
    from mathutils import Vector
    P, F, M = [], [], []
    for L, m in [base] + capas: L = antih([tuple(p) for p in L]); F.append(list(range(len(P), len(P) + len(L)))); P += L; M.append(m)
    B = V(base[0], float); lo, hi = B.min(0), B.max(0); c = lo.mean() * 0 + (lo + hi) / 2
    for j, y in enumerate(np.arange(lo[1] + paso * .7, hi[1] - paso * .6, paso * .87)):
        for x in np.arange(lo[0] + paso * (.5 + .5 * (j % 2)), hi[0] - paso * .4, paso):
            if min((x - a) ** 2 + (y - b) ** 2 for a, b in P) > (.72 * paso) ** 2 and (len(B) < 5 or not REDONDA(B, c) or math.hypot(x - c[0], y - c[1]) < (hi[0] - lo[0]) * .42): P.append((x, y))
    v, _, T, _, _, de = delaunay_2d_cdt([Vector(p) for p in P], [], F, 1, 1e-6); v = V([q(*p) for p in v]); u, i, w = np.unique(np.floor(v * 1e5 + .37), axis=0, return_index=True, return_inverse=True); w = w.ravel(); T = [([int(w[k]) for k in t], M[max(d)]) for t, d in zip(T, de) if d and len({int(w[k]) for k in t}) > 2]
    pinta(o, v[i], T, fuera)


REDONDA = lambda B, c: np.ptp(np.hypot(*(B - c).T)) < 1e-6
def antih(L): return L if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(L, L[1:] + L[:1])) > 0 else L[::-1]


def polar(c, R, L, giro=0.): return [(c[0] + R * r * math.cos(a + giro), c[1] + R * r * math.sin(a + giro)) for r, a in L]


def flor(c, R, m=("k_carmesi", "k_blanco", "k_oro"), n=6, hojas=(), giro=0., punta=True):
    """Flor para estampar, en capas: hojas en los huecos `hojas`, pétalos, estrella de adentro y botón."""
    b = math.pi / n; A = [2 * b * k for k in range(n)]; h = lambda k: 2 * b * k + b
    return [(polar(c, R, [(.42, h(k)), (1.04, h(k) - .17), (1.48, h(k)), (1.04, h(k) + .17)], giro), "k_hoja") for k in hojas] + [(polar(c, R, [p for a in A for p in ((.42, a - b), (.86, a - .6 * b), *(((1., a),) if punta else ()), (.86, a + .6 * b))], giro), m[0]),
            (polar(c, R, [p for a in A for p in ((.25, a - b), (.62, a))], giro), m[1]), (polar(c, R, [(.25, a - b) for a in A], giro), m[2])]


def vuelta(o, c, L, n, eje="z"):
    """Torneado cerrado de varios colores: L = [(radio, altura, material del tramo que arranca ahí)]."""
    v = [(r * math.cos(w), r * math.sin(w), h) for r, h, _ in L for w in W(n)]; k = len(L); v = [V(c) + (V(p) if eje == "z" else V((p[0], p[2], p[1]))) for p in v]
    pinta(o, v, [((j * n + i, j * n + (i + 1) % n, j * n + n + (i + 1) % n, j * n + n + i), L[j][2]) for j in range(k - 1) for i in range(n)] + [(tuple(range(n - 1, -1, -1)), L[0][2]), (tuple((k - 1) * n + i for i in range(n)), L[-2][2])])


def borla(o, p, L=.03, r=.0075, m="seda", oro="oro", n=7, hilo=.01):
    """Borla de seda con su nudo de latón, colgada de p."""
    x, y, z = p; o.tubo([(x, y, z), (x, y, z - hilo)], r * .16, m, 3); z -= hilo; torno(o, (x, y, z), [(r * .12, .0), (r * .74, -r * .4), (r * .74, -r * 1.05), (r * .46, -r * 1.3)], oro, "z", n); z -= r * 1.2
    o.torno((x, y, z), [(r * .92, -L), (r * .74, -L * .22), (r * .5, 0)], m, "z", n, tapas=False); o.malla([(x + math.cos(a) * r * .92, y + math.sin(a) * r * .92, z - L) for a in W(n, math.pi / n)], [tuple(range(n - 1, -1, -1))], m)


def campanita(o, p, r=.011, m="oro", neg="negro", n=10, hilo=.006):
    """Campanita de latón con badajo; devuelve el punto de abajo."""
    x, y, z = p; o.tubo([(x, y, z), (x, y, z - hilo - r * .2)], r * .14, m, 4); z -= hilo; torno(o, (x, y, z), [(r * .05, 0), (r * .5, -r * .22), (r * .66, -r * .95), (r * 1.04, -r * 1.62), (r * .98, -r * 1.76)], m, "z", n)
    o.malla([(x + math.cos(a) * r * .97, y + math.sin(a) * r * .97, z - r * 1.72) for a in W(n, math.pi / n)], [tuple(range(n - 1, -1, -1))], neg); return V((x, y, z - r * 1.72))


def calendulas(o, P, r, ms=("calendula", "calendula2", "calendula3"), cada=4, k=6, paso=1.75):
    """Guirnalda de caléndulas ensartadas: cada una es una pollera de pétalos con el ruedo en puntas, que sale del hilo y tapa a la que sigue. Es una sola malla."""
    P = V(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; N = max(2, int(round(L[-1] / (r * paso)))); e = L[-1] / N; v, R, m = [], [], []; az = np.random.RandomState(5)
    def aro(s, G):                                                         # G: (radio, ángulo, corrimiento) de cada punto
        c, a = (V([np.interp(s + h, L, P[:, j]) for j in range(3)]) for h in (-r * .3, r * .3)); d = (a - c) / np.linalg.norm(a - c); u = np.cross(d, [0, 0, 1.] if abs(d[2]) < .8 else [1., 0, 0]); u /= np.linalg.norm(u); w = np.cross(d, u)
        R.append((len(v), [g[1] for g in G])); v.extend((a + c) / 2 + d * z + (u * math.cos(t) + w * math.sin(t)) * q for q, t, z in G)
    hilo = [(r * .3, t, 0.) for t in W(3)]; aro(0., hilo)
    for i in range(N):
        g, R1 = math.pi / k, r * az.uniform(.94, 1.06); aro(e * (i + .74), [q for t in W(k, i * .5) for q in ((R1, t, r * az.uniform(.1, .22)), (R1 * .95, t + g, -r * .2))]); c = i % cada == cada - 2; m.append(ms[c]); aro(e * (i + 1.), hilo); m.append(ms[0 if c else 2])
    F = []
    for (a, A), (b, B), M in zip(R, R[1:], m):                             # cose dos aros de distinta cantidad de puntos, avanzando siempre por el que viene atrasado
        na, nb = len(A), len(B); j0 = min(range(nb), key=lambda j: abs((B[j] - A[0] + math.pi) % (2 * math.pi) - math.pi)); x = lambda i: 2 * math.pi * (i // na) + A[i % na] - A[0]; y = lambda j: (B[j0] - A[0] + math.pi) % (2 * math.pi) - math.pi + (B[(j0 + j) % nb] - B[j0]) % (2 * math.pi) + 2 * math.pi * (j // nb); i = j = 0
        while i < na or j < nb:
            if j >= nb or i < na and x(i + 1) <= y(j + 1): F.append(((a + i % na, a + (i + 1) % na, b + (j0 + j) % nb), M)); i += 1
            else: F.append(((a + i % na, b + (j0 + j + 1) % nb, b + (j0 + j) % nb), M)); j += 1
    k = len(v); pinta(o, v, F + [((2, 1, 0), ms[0]), ((k - 3, k - 2, k - 1), ms[0])])


def lamina_z(o, P, e, m): k = len(P); cerrar(o, [(x, y, z) for z in (-e / 2, e / 2) for x, y in P], [tuple(range(k - 1, -1, -1)), tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], m)


def comba(a, b, caida, n=8, fuera=(0, 0, 0)):
    """Curva que cuelga entre dos puntos."""
    a, b, f = V(a, float), V(b, float), V(fuera, float); return [a + (b - a) * t + (V((0, 0, -caida)) + f) * 4 * t * (1 - t) for t in np.linspace(0, 1, n + 1)]


# -- Lanzador Chakra -------------------------------------------------------------------------------------------------
Z0, MIRA, CHAKRA, RUEDA = .095, .183, .42, -.108                          # eje del tubo, línea de mira, dónde va el disco y dónde la rueda
PANZA = [(-.09, .0465), (-.045, .0505), (.04, .052), (.14, .0505), (.2, .048)]
rt = lambda y: float(np.interp(y, [a for a, _ in PANZA], [b for _, b in PANZA]))
def T_(y, g, d=0.): a = math.radians(g); r = rt(y) + d; return V((math.cos(a) * r, y, Z0 + math.sin(a) * r))
AROS = ((-.0835, .0085, .0052), (-.036, .0048, .0036), (.0745, .0052, .0038), (.1895, .0125, .0068))      # (y, medio ancho, alto)


def tubo(o):
    """El tubo azafrán y carmesí: la pintura es la chapa misma, tramo por tramo, y los aros tapan las juntas. La costura va abajo, contra el lomo."""
    C, N = 2 * math.pi * .05, 24; X = [C * i / N for i in range(N + 1)]; q = lambda x, y: T_(y, 270 + math.degrees(x / .05)); fuera = lambda p: p * (1, 0, 1) - V((0, 0, Z0)); tira = lambda a, b: [(x, a) for x in X] + [(x, b) for x in X[::-1]]; en = lambda g, y: (C * ((g - 270) % 360) / 360, y); rombo = lambda c, a, b, m: ([(c[0] - a, c[1]), (c[0], c[1] - b), (c[0] + a, c[1]), (c[0], c[1] + b)], m)
    a, b = -.0762, -.0398; estampa(o, q, (tira(a, b), "carmesi"), [(tira(a, a + .0036), "k_oro"), (tira(b - .0036, b), "k_oro")] + [rombo(en(g, (a + b) / 2), .0066, .0095, "k_oro" if i % 2 else "k_blanco") for i, g in enumerate(range(-78, 270, 24)) if 14 < abs(g + 90) < 346], fuera)
    a, b = -.032, .0702; estampa(o, q, (tira(a, b), "azafran"), [p for i, g in enumerate((-30, 30, 90, 150, 210)) for p in flor(en(g, .019 + (.009 if i % 2 else -.009)), .0215, ("k_carmesi", "k_blanco", "k_oro") if i % 2 else ("k_blanco", "k_rosa", "k_oro"), 6, (0, 2, 3, 5))], fuera)
    a, b, h = .0788, .1785, .131; kite = lambda c, t, L: [c] + [(c[0] + math.sin(t + d) * L * u, c[1] + math.cos(t + d) * L * u) for u, d in ((.58, .33), (1., 0), (.58, -.33))]
    estampa(o, q, (tira(a, b), "carmesi"), [(tira(a, a + .0036), "k_oro"), (tira(b - .0036, b), "k_oro")] + [(kite(en(g, h - .0125), s * t, L), m) for g in (-30, 30, 90, 150, 210) for t, L, m in ((0, .03, "k_blanco"), (.7, .0275, "k_rosa"), (1.4, .0225, "k_blanco")) for s in ((1, -1) if t else (1,))]
            + [rombo(en(g, h + d), w, L, "k_oro") for g in (0, 60, 120, 180, 238, 302) for d, w, L in ((0, .0056, .0105), (.0155, .003, .005), (-.0155, .003, .005))], fuera)
    o.malla([(math.cos(a) * .047, .196, Z0 + math.sin(a) * .047) for a in W(16)], [tuple(range(16))[::-1]], "negro"); torno(o, (0, 0, Z0), [(.0498, .178), (.0482, .2), (.0465, .1965)], "oro2", "y", 20)
    for y, w, h in AROS:
        r = rt(y); torno(o, (0, y, Z0), [(r - .0015, -w), (r + h, -w * .68), (r + h, w * .68), (r - .0015, w)], "oro", "y", 22); [remache(o, T_(y, g, h * .96), T_(y, g, 1) - T_(y, g), "gema" if w > .008 else "oro2", .0036 if w > .008 else .0026, .0024 if w > .008 else .0018, 5 if w > .008 else 4) for g in (range(0, 360, 45) if w > .008 else range(30, 360, 60)) if g != 270]
    # tapa de atrás, con el perno donde gira la rueda
    torno(o, (0, -.09, Z0), [(.0465, 0), (.044, -.004), (.02, -.0055), (.0185, -.0095), (.0095, -.0115), (.0095, -.0135), (.0005, -.0135)], "oro", "y", 18); [remache(o, (math.cos(a) * .034, -.0946, Z0 + math.sin(a) * .034), (0, -1, 0), "carmesi", .0042, .0024, 5) for a in W(8)]


def loto(o):
    """La boca: pétalos de latón esmaltado abiertos arriba y abajo, y la horquilla que sostiene el disco por el cubo."""
    def petalo(g, y0, L, w, r0, abre, m):
        def F(u, v, d, k=1.): a = math.radians(g + (2 * u - 1) * w * k * (.72 + .75 * v) * max(0., 1 - v ** 3.2) ** .75); r = r0 + abre * math.sin(v * 2.1) + .004 * (2 * u - 1) ** 2 * (1 - v) + d; return V((math.cos(a) * r, y0 + L * v, Z0 + math.sin(a) * r))
        lienzo(o, F, "oro", 2, 4, .0022); red(o, [[F(u, v, .0021, .72) for u in (0, .5, 1)] for v in (.07, .25, .5, .75, .88)], m, lambda p: p - V((0, p[1], Z0)))
    for s in (1, -1):
        for g in ((71, 109, 34, 146) if s > 0 else ()): petalo(s * g, .186, .088, 15, .0505, .021, "cal")
        for g in ((90, 52, 128) if s > 0 else ()): petalo(s * g, .19, .125, 17, .0535, .0145, "carmesi")
        z = lambda d: Z0 + s * d; prisma(o, [(.18, z(.0115)), (.18, z(.036)), (.215, z(.034)), (.29, z(.021)), (.4, z(.0165)), (.4, z(.0115))], .019, "oro", .0016); o.torno((0, CHAKRA, Z0), [(.0005, s * .0225), (.0085, s * .0215), (.0125, s * .0172), (.0235, s * .0162), (.0235, s * .0112)][::-s], "oro", "z", 15, tapas=False); caja(o, (0, .398, z(.014)), (.0185, .02, .005), "oro", .0012)
        remache(o, (0, CHAKRA, z(.0222)), (0, 0, s), "gema", .0062, .0036, 8); [remache(o, (0, y, z(h)), (0, 0, s), "gema", .0036, .0022) for y, h in ((.345, .0185), (.31, .02))]


def chasis(o):
    """Lomo de palo de rosa, los dos puños, el gatillo y la horquilla del hombro, que deja lugar a la rueda."""
    prisma(o, [(-.074, .058), (-.074, .046), (-.05, .0345), (.222, .0325), (.222, .058)], .034, "palo", .004); prisma(o, [(.2165, .0312), (.2255, .0322), (.2325, .0395), (.2325, .0535), (.2275, .059), (.2165, .059)], .0366, "oro", .0016); prisma(o, [(-.058, .0372), (-.048, .0325), (.2175, .0302), (.2175, .0405), (-.06, .0405)], .0375, "oro", .0013)
    for s in (1, -1): [o.malla([(s * .0174, y - a, .0478), (s * .0174, y, .0478 - b), (s * .0174, y + a, .0478), (s * .0174, y, .0478 + b)][::s], [(0, 1, 2, 3)], "s_oro") for y, a, b in ((.062, .009, .0045), (.076, .0035, .0025), (.09, .009, .0045), (.104, .0035, .0025), (.118, .009, .0045), (.132, .0035, .0025), (.146, .009, .0045))]; [remache(o, (s * .0168, y, .049), (s, 0, 0), "oro", .003, .002) for y in (-.052, .04, .17)]
    L, w = .102, .03; o.mover(mat(rot("x", -math.degrees(.36)), (0, -.018, .033))); G = [(-L, 0, .002, w * .52, .0265), (-L * .82, 0, .001, w * .56, .0272), (-L * .58, 0, -.001, w * .49, .025), (-L * .3, 0, -.001, w * .54, .0252), (.008, 0, .001, w * .43, .0235)]; piel(o, G, "palo", 14, 2.5)
    piel(o, [(-L - .008, 0, .002, w * .46, .0245), (-L - .004, 0, .002, w * .6, .0305), (-L + .006, 0, .002, w * .58, .0292)], "oro", 14, 2.6); piel(o, [(-.0225, 0, 0, w * .5, .0245), (-.0195, 0, 0, w * .55, .0264), (-.012, 0, 0, w * .53, .0256)], "oro", 14, 2.5)
    for s in (1, -1):
        q = lambda x, y, s=s: (lambda p: V((p[0], p[2], p[1])))(en_piel(G, y, (0 if s > 0 else 180) + x * 2080, .0007, 2.5)); [o.malla([q(x, y) for x, y in L], [tuple(range(len(L)))][::1] if s > 0 else [tuple(range(len(L)))[::-1]], m) for L, m in [(polar((0, -.06), .0125, [(.2, a - .3), (.85, a - .28), (1., a), (.85, a + .28), (.2, a + .3)]), "s_oro") for a in W(6)] + [([(x - w, y), (x, y - 1.6 * w), (x + w, y), (x, y + 1.6 * w)], "s_oro") for y, w in ((-.0395, .0026), (-.0305, .0018), (-.0805, .0026), (-.0895, .0018)) for x in (0,)]]
    o.volver(); o.mover(mat(rot("x", -11.5), (0, .208, .03))); soga(o, [(-.055, 0, 0, .0118, .0144), (.004, 0, 0, .0114, .014)], 5, .0032, "seda", 10, 2.3); piel(o, [(-.066, 0, 0, .0105, .013), (-.062, 0, 0, .0162, .0188), (-.054, 0, 0, .0154, .018)], "oro", 12, 2.6); o.volver(); borla(o, (0, .1955, -.0345), .028, .0068, hilo=.006)
    arco_gatillo(o, -.014, .026, .034, .005, "oro"); o.mover(mat(None, (0, .001, .042))); uña(o, "acero"); o.volver()
    for s in (1, -1): o.tubo(curva([(s * .044, -.079, .078), (s * .0635, -.09, .078), (s * .0705, -.114, .079), (s * .066, -.158, .081), (s * .042, -.206, .084), (s * .012, -.238, .086)], 2), .0058, "oro", 5); torno(o, (s * .0698, -.126, .0795), [(.0055, -.006), (.0082, -.004), (.0082, .004), (.0055, .006)], "carmesi", "y", 10)
    piel(o, [(-.268, 0, .086, .0145, .047), (-.262, 0, .086, .0215, .055), (-.246, 0, .086, .0215, .055), (-.24, 0, .086, .016, .049)], "seda", 14, 2.7, "y"); piel(o, [(-.2425, 0, .086, .0195, .053), (-.238, 0, .086, .0195, .053), (-.234, 0, .086, .012, .04)], "oro", 14, 2.7, "y"); [remache(o, (0, -.2675, .086 + k), (0, -1, 0), "oro", .0042, .0026, 6) for k in (-.03, 0, .03)]


def colgajos(o):
    """Las miras, la guirnalda del costado y lo que tintinea."""
    prisma(o, [(-.049, Z0 + rt(-.036) + .001), (-.023, Z0 + rt(-.036) + .001), (-.0325, .16), (-.0335, MIRA - .0092), (-.0385, MIRA - .0092), (-.0395, .16)], .0052, "oro", .001); tor(o, (0, -.036, MIRA), .0098, .0016, "oro", "y", 16, 4)
    y = .1895; prisma(o, [(y - .0085, Z0 + .054), (y + .0085, Z0 + .054), (y + .0016, .166), (y + .001, MIRA - .0025), (y - .001, MIRA - .0025), (y - .0016, .166)], .0026, "oro", .0006); o.torno((0, y, MIRA), [(.0002, -.0026), (.0021, -.0008), (.0016, .0012), (.0002, .0042)], "gema", "z", 6)
    G = comba((-.0615, .176, .09), (-.0585, -.079, .09), .04, 12, (-.005, 0, 0)); calendulas(o, G[::-1], .0128, k=8, paso=1.4); [o.bulon((x, y, .09), (-1, 0, 0), "oro", .0055, .004) for x, y in ((-.0575, .176), (-.0545, -.079))]
    # una campanita en lo más bajo de la guirnalda y la otra del aro del medio: las manos quedan libres
    p = V(G[6]) - V((0, 0, .009)); x = rt(.0745) + .0045; tor(o, (x, .0745, .074), .0042, .0011, "oro", "y", 8, 3)
    for c in (p, V((x, .0745, .071))): c = campanita(o, c, .0092, n=8); borla(o, c + V((0, 0, .006)), .024, .0064, hilo=.006)


def arma(T):
    o = T.en("arma", "cuerpo"); tubo(o); loto(o); chasis(o); colgajos(o); rueda(T.en("arma", "rueda")); chakra(T.en("arma", "disco"))


def rueda(o):
    """Eje Y, origen en el centro: doce rayos torneados, llanta blanca con tacos carmesí y calce de latón. La cara linda mira al que tira."""
    o.mover(mat(np.diag([.85, 1., .85])))
    n = 24; b = 2 * math.pi / n; p = lambda r, t, y: (r * math.cos(t), y, r * math.sin(t)); pinta(o, [p(r, i * b, y) for i in range(n) for r, y in ((.0525, -.0068), (.0645, -.0074), (.0645, .0074), (.0525, .0068))], [((i * 4 + j, i * 4 + (j + 1) % 4, (i + 1) % n * 4 + (j + 1) % 4, (i + 1) % n * 4 + j), "carmesi" if i % 2 else "cal") for i in range(n) for j in range(4)]); torno(o, (0, 0, 0), [(.0642, -.0082), (.0678, -.0064), (.0678, .0064), (.0642, .0082)], "oro", "y", 24)
    for i in range(12):
        a = (i * 2 + .5) * b
        m = "carmesi" if i % 2 else "cal"; o.tubo([p(.012, a, 0), p(.054, a, 0)], .003, m, 5)
    torno(o, (0, 0, 0), [(.0002, -.0182), (.0052, -.0174), (.0078, -.0148), (.0165, -.0122), (.0185, -.0085), (.0185, .0075), (.0155, .0105), (.0005, .0108)], "oro", "y", 14); tor(o, (0, 0, 0), .0335, .0036, "oro", "y", 18, 4); [remache(o, (.0145 * math.cos(a), -.0126, .0145 * math.sin(a)), (0, -1, 0), "gema", .0026, .002) for a in W(6)]; o.volver()


def chakra(o):
    """El disco, acostado: eje Z, origen en el centro. Filo vivo, rayos calados en gota y el grabado en las dos caras."""
    o.torno((0, 0, 0), [(.2, 0), (.174, .0032), (.152, .0028), (.152, -.0028), (.174, -.0032)][::-1], "pulido", "z", 36, cerrado=True); n = 8
    o.torno((0, 0, 0), [(.0135, -.0095), (.04, -.0062), (.0475, -.003), (.0475, .003), (.04, .0062), (.0135, .0095)], "oro", "z", 16, cerrado=True)
    for i, a in enumerate(W(n)):                                           # rayos en S, con el canto que corta el aire
        c = lambda r, t: (r * math.cos(a + t), r * math.sin(a + t)); lamina_z(o, [c(.044, -.2), c(.075, -.02), (c(.11, .12)), c(.1535, .1), c(.1535, .33), c(.128, .3), c(.096, .3), c(.068, .26), c(.044, .2)], .0052, "pulido")
    for s in (1, -1):
        for i, a in enumerate(W(24)):
            c = lambda r, t, d: (r * math.cos(a + t), r * math.sin(a + t), s * d); b = math.pi / 24; z = lambda r: float(np.interp(r, (.152, .174, .2), (.0028, .0032, 0))) + .0003
            o.malla([c(r, t, z(r)) for r, t in ((.1555, -b * .8), (.1625, -b * .3), (.1715, 0), (.1625, b * .3), (.1555, b * .8))][::s], [(0, 1, 2, 3, 4)], "s_oro" if i % 2 else "grabado"); o.malla([c(r, t + b, z(r)) for r, t in ((.167, 0), (.1715, -.018), (.176, 0), (.1715, .018))][::s], [(0, 1, 2, 3)], "grabado")
        for a in W(10): o.malla([(r * math.cos(a + t), r * math.sin(a + t), s * (float(np.interp(r, (.0135, .04, .0475), (.0095, .0062, .003))) + .0003)) for r, t in ((.0265, 0), (.034, -.2), (.0415, 0), (.034, .2))][::s], [(0, 1, 2, 3)], "s_carmesi")


# -- Nazar -----------------------------------------------------------------------------------------------------------
TAMBOR, ROTOR = .116, V((.2, .178, .055))
def en_tambor(g0, z0, R=TAMBOR, d0=.0016): return lambda x, y, d: V((math.cos(math.radians(g0) - x / R) * (R + d0 + d), math.sin(math.radians(g0) - x / R) * (R + d0 + d), z0 + y))
COSTURA = 245                                                              # grados donde se cierra el tambor, atrás
def giro_(g): return TAMBOR * math.radians((COSTURA - g) % 360)
NICHO = [(-.021, -.03), (.021, -.03), (.021, .008), (.0165, .02), (0, .033), (-.0165, .02), (-.021, .008)]


def ojo_pintado(s):
    """Un ojo grande, a la manera de las barcas y los camiones: blanco, iris castaño y el kohl que se escapa para afuera."""
    x0 = giro_(90 - s * 30); q = lambda L: [(x0 + s * x * 1.12, y * 1.12 - .0045) for x, y in L]; c = lambda r, n, dx=0., dy=0.: [(-.003 + dx + r * math.cos(a), .0008 + dy + r * math.sin(a)) for a in W(n, math.pi / n)]
    return [(q([(-.042, -.0095), (-.026, -.017), (-.004, -.0215), (.018, -.0165), (.036, -.003), (.0615, .0125), (.06, .0175), (.036, .0075), (.018, .0215), (-.004, .0275), (-.026, .017)]), "d_k_negro"), (q([(-.035, -.009), (-.022, -.0125), (-.004, -.0162), (.014, -.0118), (.0305, .002), (.014, .0128), (-.004, .0172), (-.022, .0088)]), "d_k_blanco"),
            (q(c(.0152, 9)), "d_k_iris"), (q(c(.0085, 6)), "d_k_negro"), (q(c(.0036, 4, s * .0042, .0048)), "d_k_blanco"), (q([(-.03, .0225), (-.008, .034), (.016, .0325), (.042, .0205), (.016, .0378), (-.008, .0398), (-.03, .0275)]), "d_k_negro")]


def templo(o):
    n = 18; t = lambda P, m, k=n: torno(o, (0, 0, 0), P, m, "z", k); J = [2 * math.pi * TAMBOR * i / 20 for i in range(21)]; tira = lambda a, b: [(x, a) for x in J] + [(x, b) for x in J[::-1]]
    # el tambor de una sola chapa, con todo pintado: las dos fajas, la cara, los nichos y las flores
    capas = [(tira(-.0395, -.03), "d_k_carmesi"), (tira(.0405, .0495), "d_k_carmesi")] + ojo_pintado(1) + ojo_pintado(-1) + [([(giro_(90) + x * k, y) for x, y in ((-.0042, .013), (0, .0055), (.0042, .013), (.0026, .032), (0, .0375), (-.0026, .032))], m) for k, m in ((1.7, "d_k_azafran"), (.8, "d_k_carmesi"))]
    for g in (0, 180, 270): capas += [([(giro_(g) + x, y + .002) for x, y in NICHO], "d_k_carmesi"), ([(giro_(g) + x * .74, y * .74 - .002) for x, y in NICHO], "d_negro")]
    for g in (222, 318): capas += flor((giro_(g), .005), .023, ("d_k_carmesi", "d_k_azafran", "d_k_oro"), 6, punta=False, giro=math.pi / 6)
    estampa(o, lambda x, y: en_tambor(COSTURA, 0., d0=0.)(x, y, 0.), (tira(-.0395, .0495), "d_cal"), capas, lambda p: p * (1, 1, 0), .024)
    vuelta(o, (0, 0, 0), [(.108, -.0535, "d_oro"), (.1215, -.05, "d_oro"), (.1215, -.041, "d_oro"), (.1155, -.037, "d_oro")], n); vuelta(o, (0, 0, 0), [(.115, .047, "d_azafran"), (.1335, .0525, "d_oro"), (.1365, .0555, "d_oro"), (.1335, .0605, "d_azafran"), (.118, .066, "d_azafran"), (.106, .067, "d_azafran")], n)
    # cúpula de latón en gajos, con el nervio en la misma chapa, y su remate
    N = [(.107, .0655), (.1118, .083), (.1062, .108), (.088, .13), (.056, .148), (.0225, .164)]; v, A = [], [(a + d, k) for a in W(8) for d, k in ((-.055, 0), (0, 1), (.055, 0), (math.pi / 8, 2))]
    for r, z in N: h = min(1., r / .09); v += [(math.cos(a) * (r + (0, .0042, .0026)[k] * h), math.sin(a) * (r + (0, .0042, .0026)[k] * h), z + (0, .003, .0018)[k] * (1 - r / .13)) for a, k in A]
    k = len(A); pinta(o, v, [((j * k + i, j * k + (i + 1) % k, j * k + k + (i + 1) % k, j * k + k + i), "d_oro2" if i % 4 < 2 else "d_oro") for j in range(len(N) - 1) for i in range(k)] + [(tuple(range(k - 1, -1, -1)), "d_oro"), (tuple((len(N) - 1) * k + i for i in range(k)), "d_oro")])
    t([(.0225, .163), (.028, .168), (.0225, .173), (.0125, .176), (.019, .188), (.0065, .203), (.0095, .21), (.0005, .234)], "d_oro", 9)
    for i, a in enumerate(W(12)): c, u = V((math.cos(a), math.sin(a), 0)), V((-math.sin(a), math.cos(a), 0)); o.malla([c * .1295 + u * x + V((0, 0, z)) + c * d for d in (0, .0032) for x, z in ((-.0205, .0575), (.0205, .0575), (.0205, .068), (.0, .084), (-.0205, .068))], [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)] + [(j, (j + 1) % 5, 5 + (j + 1) % 5, 5 + j) for j in range(5)], "d_carmesi" if i % 2 else "d_cal")
    # el marco y la lámpara de aceite de cada nicho
    for g in (0, 180, 270):
        q = en_tambor(g, .002); P = [q(x * 1.02, y * 1.02, .0002) for x, y in NICHO]; o.tubo(P + [P[0]], .0026, "d_oro", 4); c = q(0, -.02, .003); torno(o, c, [(.004, -.006), (.0105, -.001), (.0112, .0015), (.0095, .0015)], "d_oro", "z", 6); torno(o, c, [(.0042, .001), (.0055, .008), (.0032, .016), (.0003, .0245)], "d_lampara", "z", 5)


def panza(o):
    """Lo que se ve de abajo: un loto pintado en el fondo azafrán, con la lámpara colgada del centro y el pico que tira."""
    Z = lambda x, y: V((x, y, float(np.interp(math.hypot(x, y), (0, .03, .066, .094, .11), (-.1, -.0975, -.086, -.068, -.05))))); capas = []
    for a in W(12, math.pi / 12): capas += [(polar((0, 0), 1., [(.034, a - .13), (.066, a - .2), (.1, a), (.066, a + .2), (.034, a + .13)]), "d_k_blanco"), (polar((0, 0), 1., [(.034, a - .13), (.057, a - .105), (.083, a), (.057, a + .105), (.034, a + .13)]), "d_k_carmesi"), (polar((0, 0), 1., [(.034, a + .13), (.066, a + .2), (.079, a + math.pi / 12), (.066, a + math.pi / 6 - .2), (.034, a + math.pi / 6 - .13)]), "d_k_oro")]
    estampa(o, Z, (polar((0, 0), 1., [(.11, a) for a in W(24)]), "d_azafran"), capas, (0, 0, -1.), .03)
    torno(o, (0, 0, 0), [(.0375, -.095), (.0365, -.101), (.018, -.107), (.0135, -.112)], "d_oro", "z", 12); torno(o, (0, 0, 0), [(.0125, -.111), (.0185, -.119), (.0165, -.13), (.0085, -.136), (.0005, -.137)], "d_lampara", "z", 7); [o.tubo([(math.cos(a) * .0135, math.sin(a) * .0135, -.11), (math.cos(a) * .0205, math.sin(a) * .0205, -.1195), (math.cos(a) * .0175, math.sin(a) * .0175, -.1315), (0, 0, -.1395)], .0016, "d_oro", 3) for a in W(3)]; borla(o, (0, 0, -.1375), .03, .0085, "d_seda", "d_oro", 6, .004)
    y, z = .088, -.0745; caja(o, (0, y - .012, z + .006), (.02, .03, .018), "d_oro2", .003); torno(o, (0, y, z), [(.0105, -.02), (.0105, .026), (.0145, .036), (.0132, .039), (.0075, .038), (.007, .02)], "d_oro", "y", 12); o.torno((0, y, z), [(.0075, .026), (.0005, .025)], "d_negro", "y", 10, tapas=False)


def brazos(o):
    """Cuatro ménsulas talladas con el rotor en la punta, la campanita con borla abajo y la guirnalda colgando de una a otra."""
    for sx in (1, -1):
        for sy in (1, -1):
            R = ROTOR * (sx, sy, 1); u = V((R[0], R[1], 0)); L = np.linalg.norm(u); u /= L; at = lambda r, z: u * r + V((0, 0, z)); o.tubo(curva([at(.106, -.046), at(.158, -.037), at(.206, -.008), at(L - .004, .02)], 1), .0098, "d_carmesi", 6); o.tubo([at(.114, .0485), at(.17, .043), at(L - .018, .0345)], .0052, "d_oro", 4)
            for r, z in ((.178, -.027),): c = at(r, z); o.mover(mat(rot("z", math.degrees(math.atan2(u[1], u[0]))), c)); torno(o, (0, 0, 0), [(.0085, -.0055), (.0132, -.0035), (.0132, .0035), (.0085, .0055)], "d_oro", "x", 8); o.volver()
            vuelta(o, (R[0], R[1], 0), [(.0168, -.0372, "d_negro"), (.0182, -.0386, "d_oro"), (.0116, -.0245, "d_oro"), (.0088, -.0118, "d_oro"), (.0042, -.0075, "d_oro"), (.0042, .001, "d_oro"), (.0165, .006, "d_oro"), (.0245, .0215, "d_k_blanco"), (.0245, .0315, "d_oro"), (.0125, .0455, "d_oro"), (.0125, .052, "d_oro")], 8)      # el rotor y su campanita, torneados de una sola pieza: de lejos no se separan
            borla(o, V((R[0], R[1], -.0281)), .036, .0098, "d_seda", "d_oro", 5, .009)
    # la guirnalda cuelga entera a los costados y atrás; adelante se recoge a cada lado de la cara, para no tapar los ojos ni el pico
    x, y = ROTOR[:2] * .9; f = lambda P, k: calendulas(o, P, .0215, ("d_calendula", "d_calendula2", "d_calendula3"), 4, 6, k)
    f(comba((x, -y, .002), (-x, -y, .002), .068, 14, (0, -.012, 0)), 1.98); [(f(comba((s * x, y, .002), (s * x, -y, .002), .058, 14, (s * .012, 0, 0)), 1.98), f(comba((s * x, y + .004, .002), (s * .072, .1075, -.0455), .026, 8, (s * .004, .012, 0)), 1.8), o.bulon((s * .0705, .105, -.0455), (s * .5, 1, 0), "d_oro", .009, .006)) for s in (1, -1)]


def helice(o):
    """Eje Z: tres aspas en hoja, carmesí con la punta blanca y filete de latón, y una caléndula en el buje."""
    torno(o, (0, 0, 0), [(.0005, -.0065), (.0165, -.0055), (.0165, .006), (.0125, .0095), (.0005, .012)], "d_oro", "z", 12); estampa(o, lambda x, y: V((x, y, .0128 - .19 * math.hypot(x, y))), (polar((0, 0), .0125, [(1., a) for a in W(6)]), "d_oro"), flor((0, 0), .0125, ("d_k_azafran", "d_k_oro", "d_k_carmesi"), 6, punta=False), (0, 0, 1.), .02)
    K = ((-1, -.2), (-.3, .8), (.5, .75), (1, .1), (.5, -.4), (-.3, -.35))
    for g in range(0, 360, 120):
        o.mover(mat(rot("z", g)))
        for S, m in (([(.012, .0085, .0024, 24), (.035, .0135, .0022, 19), (.07, .0155, .0018, 14), (.089, .0145, .0015, 11.5)], "d_carmesi"), ([(.089, .0145, .0015, 11.5), (.092, .0143, .0015, 11)], "d_oro"), ([(.092, .0143, .0015, 11), (.105, .011, .0013, 9), (.115, .0045, .001, 8)], "d_cal")):
            v = []
            for r, c, e, a in S: a = math.radians(a); v += [(r, math.cos(a) * u * c - math.sin(a) * w * e, math.sin(a) * u * c + math.cos(a) * w * e) for u, w in K]
            k = len(S); cerrar(o, v, [(i * 6 + j, i * 6 + (j + 1) % 6, i * 6 + 6 + (j + 1) % 6, i * 6 + 6 + j) for i in range(k - 1) for j in range(6)] + [tuple(range(5, -1, -1)), tuple((k - 1) * 6 + j for j in range(6))], m)
        o.volver()


def dron(T): o = T.en("dron", "cuerpo"); templo(o); panza(o); brazos(o); helice(T.en("dron", "helice"))


def construir():
    T = Mesa(); arma(T); dron(T); T.o.uv_chico = {**{"d_" + k: .56 for k in DEL_DRON}, **{"d_" + k: .95 for k in ("cal", "carmesi", "k_azafran", "k_carmesi", "k_blanco", "k_negro", "k_iris")}, **dict(azafran=1.35, carmesi=1.35, k_carmesi=1.35, k_blanco=1.35, k_oro=1.35, k_rosa=1.35, k_hoja=1.35, pulido=.6, negro=.3, oro2=.8)}; return T.o
