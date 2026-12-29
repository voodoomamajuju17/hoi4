"""Arma especial y dron de Albión (ZAL): la Ballesta de Vagón, un elástico de tres hojas de acero negro sobre una caja de fresno barnizado, con
manivela, trinquete y cremallera de latón, el reloj que marca la tensión y un clavo de vía por vez; y el Frailecillo, pájaro de cuerda con cuerpo
de barril remachado, pico a rayas, alas de lona, llave de juguete en el lomo y la hélice de madera atrás.
"""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC  # noqa: F401
from asc_automata import piel, tor, cerrar
from armas import prisma, en_piel, antih
from nas_yanakuna import caja, torno, disco, lienzo
from zal_obreros import engranaje
from armas_zal import MATS as M0, sello
from especial_hsn import red, remache, curva, arco_gatillo, uña, aleta, en_ala, prisma_z, pinta, forrada

MATS = {k: dict(v) for k, v in M0.items()}
MATS.update(
    fresno=dict(c=(168, 108, 56), c2=(142, 86, 42), cm=.22, cu=.5, cb=.05, r=.3, me=0., g=.45, s=.8, ba=0., fi=(216, 172, 116)),          # barnizado, como el fusil Arco Largo
    veta=dict(c=(112, 68, 34), r=.34, me=0., g=0., s=.5, ba=0., pin=True), veta2=dict(c=(204, 152, 92), r=.32, me=0., g=0., s=.5, ba=0., pin=True),
    elastico=dict(c=(58, 61, 66), c2=(47, 49, 54), cm=.5, cu=.5, cb=.1, r=.36, me=.7, g=.7, s=.5, ba=0., fi=(150, 150, 146)), canto=dict(c=(164, 164, 158), c2=(138, 136, 130), cm=.6, cu=.5, cb=.1, r=.34, me=.8, g=.3, s=.4, ba=0.),            # hoja de vagón: negra, con el canto pelado
    clavo=dict(c=(98, 90, 83), c2=(122, 70, 44), cm=.8, cu=.42, cb=.18, r=.5, me=.7, g=.8, s=.8, ba=0., fi=(178, 170, 158)),
    crema=dict(c=(214, 200, 166), c2=(196, 180, 146), cm=.6, cu=.5, cb=.15, r=.7, me=0., g=.35, s=.8, ba=0., fi=(236, 226, 200)),
    seto=dict(c=(42, 82, 54), c2=(33, 67, 45), cm=.5, cu=.5, cb=.12, r=.44, me=.2, g=.7, s=.85, ba=0., pan=2.2, pl=.3, fi=(150, 152, 126)),
    naranja=dict(c=(222, 108, 30), c2=(200, 88, 24), cm=.6, cu=.5, cb=.15, r=.46, me=.05, g=.5, s=.7, ba=0., fi=(240, 182, 122)),
    pico_n=dict(c=(28, 27, 27), r=.42, me=.1, g=.5, s=.6, ba=0., fi=(120, 112, 100)),
    lente=dict(c=(34, 62, 66), r=.1, me=.2, g=0., s=0., ba=0., pin=True), reflejo=dict(c=(214, 226, 222), r=.2, g=0., s=0., ba=0., pin=True),
    lana=dict(c=(34, 70, 52), c2=(27, 57, 43), cm=.3, cu=.5, cb=.1, r=.96, me=0., g=.15, s=.8, ba=0., fi=(70, 104, 84)))
MATS["laton"].update(r=.26, g=.4)
DEL_DRON = ("seto", "crema", "naranja", "pico_n", "laton", "hierro", "acero", "madera", "rojo", "vidrio", "negro", "lona", "k_blanco", "k_rojo", "cuero", "cuero2")
for _k in DEL_DRON: MATS["d_" + _k] = dict(MATS[_k])
MATS["d_lona"].update(c=(198, 182, 146), c2=(180, 162, 126), fi=(224, 212, 182), ba=0.); MATS["d_madera"].update(c=(150, 92, 48), c2=(120, 70, 36)); MATS["d_vidrio"].update(c=(16, 18, 22))
for _m in MATS.values(): _m["ba"] = 0.


# -- formas --------------------------------------------------------------------------------------------------------
def extr(o, poli, a, b, m, eje="x"):
    """Perfil recto entre a y b, sin chaflán: (y, z) a lo largo de x, o (x, z) a lo largo de y."""
    p = [tuple(q) for q in antih(poli)]; k = len(p); q = (lambda t, u, w: (t, u, w)) if eje == "x" else (lambda t, u, w: (u, t, w))
    cerrar(o, [q(a, *c) for c in p] + [q(b, *c) for c in p], [tuple(range(k - 1, -1, -1)), tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], m)


def aro(o, S, y, w, h, m, n=18, e=2.7, d0=-.0008):
    """Fleje alrededor de una piel(eje y)."""
    I = lambda t, d: (t, *(np.interp(t, [q[0] for q in S], [q[k] for q in S]) + (d if k > 2 else 0) for k in range(1, 5))); piel(o, [I(y - w, d0), I(y - w * .72, h), I(y + w * .72, h), I(y + w, d0)], m, n, e, "y", tapas=False)


def forro(o, S, Y, a0, a1, d, m, n, e=2.2):
    """Chapa o pintura gorda pegada a una piel(eje y) entre dos ángulos."""
    A = [a0, *np.linspace(a0, a1, n + 1), a1]; D = [-.0006] + [d] * (n + 1) + [-.0006]; Y = [Y[0], *Y, Y[-1]]; c = lambda y: V((0, y, np.interp(y, [q[0] for q in S], [q[2] for q in S])))
    red(o, [[en_piel(S, y, a, q if 0 < j < len(Y) - 1 else -.0006, e) for a, q in zip(A, D)] for j, y in enumerate(Y)], m, lambda p: p - c(p[1]))


def vetas(o, S, L, e=2.7, d=.0006):
    """La veta del fresno: hebras finitas que corren a lo largo. L: (y0, y1, ángulo, desvío, ancho[, material])."""
    for y0, y1, g, dg, w, *m in L:
        t = np.linspace(0, 1, max(3, int((y1 - y0) / .065) + 2)); P = [[en_piel(S, y0 + (y1 - y0) * k, g + dg * math.sin(k * 3.1) + c * w * math.sin(math.pi * k), d, e) for c in ((0,) if k in (0, 1) else (-1, 1))] for k in t]
        red(o, [q * 2 if len(q) == 1 else q for q in P], (m or ["veta"])[0], lambda p: p - V((0, p[1], np.interp(p[1], [q[0] for q in S], [q[2] for q in S]))))


def lamina(o, F, t0, t1, n, d0, g, h, m, c=.0011):
    """Hoja de elástico: sigue F(t) -> (x, y) corrida d0, con espesor g para el lado de adelante y alto h(t) para cada lado en z."""
    v = []; T = np.linspace(t0, t1, n + 1)
    for t in T:
        p, a = V(F(t)), V(F(t + .01)) - V(F(t - .01)); a /= np.linalg.norm(a); N = V((-a[1], a[0])); H = h(t)
        for d, z in ((0, -H + c), (c, -H), (g - c, -H), (g, -H + c), (g, H - c), (g - c, H), (c, H), (0, H - c)): q = p + N * (d0 + d); v.append((q[0], q[1], z))
    pinta(o, v, [((i * 8 + j, i * 8 + (j + 1) % 8, i * 8 + 8 + (j + 1) % 8, i * 8 + 8 + j), "canto" if j in (1, 5) else m) for i in range(n) for j in range(8)] + [(tuple(range(7, -1, -1)), m), (tuple(n * 8 + j for j in range(8)), "canto")])


def rueda(o, x0, x1, r0, r1, n, m, sesgo=.0):
    """Rueda dentada de eje X; con sesgo, los dientes de un trinquete."""
    p = 2 * math.pi / n; A = [(r0, 0), (r1, p * (.3 + sesgo)), (r1, p * (.55 + sesgo)), (r0, p * .85)] if not sesgo else [(r0, 0), (r1, p * .82)]; extr(o, [(r * math.cos(i * p + a), r * math.sin(i * p + a)) for i in range(n) for r, a in A], x0, x1, m)


def escarapela(o, q, m=("rojo", "crema", "rojo"), n=10, k=.016):
    """Roseta plegada: q(x, y, d) lleva el círculo unidad a la superficie."""
    p = lambda r, i, h: q(r * math.cos(math.pi * i / n), r * math.sin(math.pi * i / n), h * k); N = 2 * n
    for (r0, r1, h), M in zip(((1., .62, .0), (.72, .34, .1), (.42, .0, .2)), m):
        R = [[p(r0 * (1. if i % 2 else .94), i, h + (.13 if i % 2 else .03)), p(max(r1, .001), i, h + .1)] for i in range(N + 1)]; R = [[p(1., i, -.12)] + c for i, c in enumerate(R)] if r0 == 1. else R; red(o, R, M, lambda c: q(0, 0, .01) - q(0, 0, 0))


# -- Ballesta de Vagón ----------------------------------------------------------------------------------------------
CAJA = [(-.262, 0, .03, .0165, .054), (-.235, 0, .034, .0174, .0525), (-.18, 0, .047, .0162, .0385), (-.125, 0, .0598, .0145, .0245), (-.082, 0, .067, .0144, .019), (-.056, 0, .0705, .0178, .0225), (-.03, 0, .072, .0212, .0268), (.118, 0, .0728, .0216, .0268), (.142, 0, .0748, .0226, .025)]
MANO = [(.138, 0, .0752, .0215, .0225), (.15, 0, .0752, .0252, .0252), (.2, 0, .0752, .0262, .026), (.33, 0, .0752, .0262, .026), (.375, 0, .0756, .0248, .0246), (.392, 0, .076, .0235, .0235)]
CANAL, CLAVO, NUEZ, MIRA = .1155, .1215, .152, .163                       # tope del canal, eje del clavo, dónde engancha la cuerda y línea de mira
EJE = V((-.0275, .055, .076))                                              # el de la manivela


def fuste(o):
    """La caja de fresno, con su veta, los flejes, la cantonera y lo que le fue colgando el dueño."""
    piel(o, CAJA, "fresno", 18, 2.7, "y"); piel(o, MANO, "fresno", 16, 2.2, "y"); R = np.random.RandomState(7)
    for s in (0, 180):
        for i in range(12): a, b = sorted(R.uniform(-.24, .13, 2)); b = max(b, a + .07); vetas(o, CAJA, [(a, min(b, .134), s + R.uniform(-82, 82), R.uniform(-9, 9), R.uniform(1.5, 3.2), "veta" if i % 3 else "veta2")])
        for i in range(8): a, b = ((.15, .2165), (.3135, .372))[i % 2]; vetas(o, MANO, [(a + R.uniform(0, .012), b - R.uniform(0, .012), s - 70 + 20 * i + R.uniform(-8, 8), R.uniform(-6, 6), R.uniform(1.8, 3.4), "veta" if i % 3 else "veta2")], 2.2)            # ninguna pasa por debajo del cuero
    # flejes de latón y cuero cosido donde va la mano
    aro(o, CAJA, .1385, .0065, .0022, "laton"); aro(o, MANO, .3805, .006, .0026, "laton", 16, 2.2); aro(o, CAJA, -.071, .0045, .0018, "laton"); aro(o, CAJA, -.2325, .006, .0018, "laton")
    [remache(o, en_piel(CAJA, .1385, g, .002), V(en_piel(CAJA, .1385, g, .02)) - V(en_piel(CAJA, .1385, g)), "hierro", .0026, .0018) for g in (8, -28, 172, 208)]
    aro(o, MANO, .265, .044, .0015, "cuero2", 16, 2.2); [o.tubo([en_piel(MANO, y, g, .0018, 2.2) for g in np.linspace(-20, 200, 9)], .0008, "venda", 3) for y in (.2245, .3055)]
    piel(o, [(-.277, 0, .03, .0142, .0535), (-.273, 0, .03, .0172, .0565), (-.258, 0, .0305, .0178, .0565), (-.254, 0, .031, .0166, .054)], "laton", 16, 3., "y"); [remache(o, (0, -.2768, .03 + k), (0, -1, 0), "hierro", .0034, .002) for k in (.036, -.036)]
    # rayitas de tiza: un palito por blanco, el quinto cruzado
    for s, Y in ((1, (-.143,)), (-1, (-.206, -.176, -.146))):
        for y in Y:
            q = lambda u, g, s=s, y=y: en_piel(CAJA, y + u * .0105, g if s > 0 else 180 - g, .0006, 2.7); palo = lambda u0, u1, a, b, w: red(o, [[q(np.interp(g, (a, b), (u0, u1)) + k * w, g) for k in (-1, 1)] for g in sorted({a, b, *(c for c in (-30, -10, 10, 30) if a < c < b)})], "k_blanco", (s, 0, 0))
            for i in range(4): palo(-.72 + i * .5, -.62 + i * .5, -27 + (i * 5) % 3, 20 - (i * 7) % 4, .085)
            palo(-1.1, 1.2, -22, 16, .12)
    sello(o, en_piel(CAJA, -.187, 2, .0006, 2.7), 1, .0175, "laton"); escarapela(o, disco(en_piel(CAJA, -.018, 182, .0004, 2.7), (0, -1, 0), (0, 0, 1), .0165))
    q = V(en_piel(CAJA, -.018, 182, .001, 2.7)); [lienzo(o, lambda u, w, d, k=k: q + V((-.0012 - .0016 * math.sin(w * 5 + k) - d, k * (.004 + .005 * w) + (u - .5) * .0085, -.012 - .021 * w - .003 * u)), M, 1, 3, .0012) for k, M in ((-1, "rojo"), (1, "crema"))]; o.bulon(q + V((-.0045, 0, 0)), (-1, 0, 0), "laton", .0036, .0024)


def herrajes(o):
    """Placa del gatillo, puño de nogal, canal de riel y la nuez."""
    prisma(o, [(-.044, .058), (-.04, .041), (-.024, .0335), (.034, .0335), (.104, .041), (.114, .058)], .031, "hierro", .003); prisma(o, [(-.026, .037), (-.022, .0322), (.034, .0322), (.106, .0398), (.106, .0438)], .0335, "laton", .0012)
    [remache(o, (s * .0155, y, z), (s, 0, 0), "laton", .003, .002) for s in (1, -1) for y, z in ((-.033, .051), (.022, .05), (.092, .0515))]
    L, w = .108, .031; o.mover(mat(rot("x", -math.degrees(.38)), (0, -.015, .035))); G = [(-L, 0, .002, w * .52, .0275), (-L * .88, 0, .001, w * .56, .0285), (-L * .62, 0, -.001, w * .5, .0262), (-L * .34, 0, -.001, w * .55, .0262), (-.012, 0, 0, w * .47, .0245), (.01, 0, .001, w * .42, .024)]; piel(o, G, "madera", 16, 2.6)
    piel(o, [(-L - .006, 0, .002, w * .5, .0275), (-L - .003, 0, .002, w * .6, .0312), (-L + .007, 0, .002, w * .58, .0302)], "laton", 14, 2.7); piel(o, [(-.024, 0, 0, w * .5, .0255), (-.021, 0, 0, w * .54, .0268), (-.013, 0, 0, w * .53, .0262)], "laton", 14, 2.6)
    for s in (1, -1):
        for i in range(4):
            for j in range(3): g, z = -26 + j * 22 + (i % 2) * 11 - 5, -.038 - i * .0145; q = lambda g, z, s=s: (lambda p: (p[0], p[2], p[1]))(en_piel(G, z, g if s > 0 else 180 - g, .0007, 2.6)); o.malla([q(g - 9.5, z), q(g, z - .006), q(g + 9.5, z), q(g, z + .006)][::s], [(0, 1, 2, 3)], "cuero2")     # picado
    o.volver(); arco_gatillo(o, -.012, .03, .037, .008, "laton"); o.mover(mat(None, (0, .0055, .0455))); uña(o, "acero"); o.volver()
    # el canal: un pedazo de riel de trocha angosta
    extr(o, [(-.0125, .095), (.0125, .095), (.0125, .1025), (.0095, .105), (.0095, .1095), (.0115, .1115), (.0115, .1145), (.0095, CANAL), (.0052, CANAL), (.0036, .1122), (-.0036, .1122), (-.0052, CANAL), (-.0095, CANAL), (-.0115, .1145), (-.0115, .1115), (-.0095, .1095), (-.0095, .105), (-.0125, .1025)], -.018, .392, "hierro", "y")
    [(caja(o, (0, y, .1012), (.031, .009, .0032), "laton", .0008), [remache(o, (s * .0136, y, .1027), (0, 0, 1), "hierro", .0024, .0018) for s in (1, -1)]) for y in (-.012, .118)]
    # nuez de acero entre sus dos cachas de latón
    for s in (1, -1): prisma(o, [(.112, .1), (.166, .1), (.164, .1105), (.157, .1165), (.149, .1205), (.134, .1205), (.12, .1165), (.112, .1085)], .0036, "laton", .0008, s * .0136); remache(o, (s * .0153, .139, .1105), (s, 0, 0), "acero", .005, .0024, 6); prisma(o, [(.131, .108), (.1465, .108), (.1485, .126), (.1445, .1285), (.137, .122), (.131, .1175)], .0052, "acero", .001, s * .0085)
    o.cil((0, .139, .1115), .0085, .0235, "acero", "x", 12, tapas=False)


def mecanismo(o):
    """Lo fijo de la manivela: el muñón, la cremallera que lleva la cuerda atrás y la uña del trinquete."""
    x, y, z = EJE; torno(o, (0, y, z), [(.0195, -.0205), (.0195, -.0235), (.0165, -.0262), (.0005, -.0265)], "hierro", "x", 16)
    p = .0074; n = 21; extr(o, [(-.022, .1135)] + [q for i in range(n) for q in ((-.022 + i * p, .1052), (-.022 + (i + .5) * p, .1088))] + [(-.022 + n * p, .1052), (-.022 + n * p, .1135)], -.0222, -.0165, "laton"); prisma(o, [(.133, .1125), (.133, .106), (.145, .106), (.15, .1135), (.1555, .1225), (.151, .1245), (.1445, .1175)], .0058, "acero", .001, -.0192)
    for a in (.004, .107): prisma(o, [(a - .005, .0935), (a + .005, .0935), (a + .005, .1165), (a - .005, .1165)], .0036, "hierro", .0008, -.0248); caja(o, (-.0165, a, .1166), (.0195, .01, .0032), "hierro", .0008); remache(o, (-.0264, a, .1005), (-1, 0, 0), "laton", .003, .002)
    prisma(o, [(y - .064, z + .012), (y - .05, z + .0025), (y - .0285, z + .0065), (y - .0265, z + .0125), (y - .047, z + .0125), (y - .058, z + .0215)], .0048, "laton", .001, x - .0035); o.cil((x - .001, y - .053, z + .0098), .0034, .016, "acero", "x", 8); remache(o, (x - .0058, y - .053, z + .0098), (-1, 0, 0), "acero", .0042, .0026, 6)
    # reloj de tensión, echado para la cara del que tira
    prisma(o, [(-.068, .086), (-.032, .092), (-.034, .11), (-.052, .1125), (-.064, .1)], .014, "hierro", .0022); o.mover(mat(rot("x", 44), (0, -.0535, .1185))); torno(o, (0, 0, 0), [(.011, -.0135), (.0205, -.011), (.0236, -.004), (.0242, .0025), (.0222, .0052), (.0196, .003)], "laton", "z", 22); q = disco((0, 0, .0026), (1, 0, 0), (0, 1, 0), .0202)
    W = np.linspace(0, 2 * math.pi, 23)[:-1]; o.malla([q(math.cos(a), math.sin(a), 0) for a in W], [tuple(range(22))], "crema"); S = lambda r, a, d: q(r * math.cos(a), r * math.sin(a), d); ini, fin = math.radians(222), math.radians(-42)
    for i in range(6): a, b = (ini + (fin - ini) * (.7 + .05 * k) for k in (i, i + 1)); o.malla([S(.66, a, .0002), S(.66, b, .0002), S(.8, b, .0002), S(.8, a, .0002)], [(0, 1, 2, 3)], "k_rojo")
    for i in range(17): a = ini + (fin - ini) * i / 16; w, r = (.035, .7) if i % 4 == 0 else (.02, .8); o.malla([S(r, a - w, .0004), S(.92, a - w * .8, .0004), S(.92, a + w * .8, .0004), S(r, a + w, .0004)], [(0, 1, 2, 3)], "k_negro")
    engranaje(o, lambda X, Y, d: q(X * .2, -.42 + Y * .2, d), .0002, .0001, "k_rojo", None, 8); o.torno((0, 0, 0), [(.0034, .0026), (.003, .0046), (.0018, .0058), (.0002, .006)], "laton", "z", 10, tapas=False)      # solo el botón: la aguja la mueve el juego
    o.volver()


def miras(o):
    """Aro atrás y perla adelante, parada sobre el puente que no deja saltar el clavo; el anteojo va corrido a la derecha, que por arriba se carga."""
    prisma(o, [(-.013, .114), (.017, .114), (.0045, .121), (.003, MIRA - .0085), (-.0005, MIRA - .0085), (-.0045, .121)], .0052, "laton", .001); tor(o, (0, .0012, MIRA), .0092, .0016, "laton", "y", 16, 4)
    y = .3705; A = [(-.0165, .101), (-.0165, .127), (-.0105, .1345), (.0105, .1345), (.0165, .127), (.0165, .101)]; extr(o, A + [(.0125, .101), (.0125, .1255), (.0088, .1305), (-.0088, .1305), (-.0125, .1255), (-.0125, .101)], y - .0045, y + .0045, "laton", "y"); prisma(o, [(y - .0045, .134), (y + .0045, .134), (y + .001, MIRA - .001), (y - .001, MIRA - .001)], .0022, "hierro", .0005); o.torno((0, y, MIRA), [(.0002, -.0022), (.0018, -.0012), (.0018, .0012), (.0002, .0022)], "laton", "z", 8)
    x, y, z = .0405, .046, .1475; torno(o, (x, y, z), [(.0092, -.052), (.0138, -.0505), (.0142, -.037), (.0104, -.032), (.0104, -.002), (.0124, .0), (.0124, .005), (.0116, .007), (.0116, .073), (.0182, .098), (.0192, .101), (.0192, .118), (.0178, .121), (.016, .121), (.016, .112)], "laton", "y", 16)
    o.torno((x, y + .1125, z), [(.0165, 0), (.009, .0022), (.00002, .003)], "vidrio", "y", 14, tapas=False)
    c = lambda r, d, n=12, a=0., b=2 * math.pi: [(x + math.cos(w) * r, y - .0503 - d, z + math.sin(w) * r) for w in np.linspace(a, b, n + 1)[:n + (b < 6)]]; o.malla(c(.0099, 0.), [tuple(range(12))], "vidrio"); o.malla(c(.0074, .0002), [tuple(range(12))], "lente"); o.malla(c(.0082, .0004, 4, 1.9, 3.1) + c(.0066, .0004, 4, 1.9, 3.1)[::-1], [tuple(range(10))], "reflejo")
    aro(o, [(.0, x, z, .0116, .0116), (.2, x, z, .0116, .0116)], y + .04, .0215, .0014, "cuero", 16, 2.); o.tubo([(x + math.cos(a) * .0132, y + .0215, z + math.sin(a) * .0132) for a in np.linspace(.3, 2.9, 7)], .0007, "venda", 3)
    for t in (y + .0125, y + .0665): torno(o, (x, t, z), [(.0112, -.0045), (.0148, -.0035), (.0148, .0035), (.0112, .0045)], "hierro", "y", 14); remache(o, (x + .0148, t, z), (1, 0, 0), "laton", .0028, .002)
    o.mover(mat(rot("y", 23), (.0215, y, .0935))); extr(o, [(.0075, -.004), (.0175, -.004), (.021, .0235), (.058, .0235), (.0615, -.004), (.0715, -.004), (.0715, .046), (.0075, .046)], -.0036, .0036, "hierro"); o.volver()
    # tapas de cuero cosido con su botón: la de adelante abierta de costado, la de atrás doblada para adelante contra la panza del tubo
    def tapa(R):
        torno(o, (R, 0, 0), [(R, -.0005), (R + .001, .0015), (R + .001, .0075), (R - .0007, .0078), (R - .0009, .0007)], "cuero", "y", 14); [o.malla([(R + R * math.cos(a), h, R * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 15)[:-1]], [tuple(range(14))[::k]], m) for h, k, m in ((-.0005, 1, "cuero"), (.0008, -1, "lana"))]
        for a in np.linspace(0, 2 * math.pi, 13)[:-1]: o.malla([(R + r * R * math.cos(a + t), -.0008, r * R * math.sin(a + t)) for r, t in ((.8, 0), (.87, 0), (.87, .3), (.8, .3))], [(0, 1, 2, 3)][::1], "k_blanco")
        remache(o, (R, -.0005, 0), (0, -1, 0), "laton", .0034, .002, 7); caja(o, (-.001, .001, 0), (.007, .004, .009), "cuero2", .001)
    o.mover(mat(rot("z", 72), (x + .0205, y + .1205, z))); tapa(.0195); o.volver(); o.mover(mat(V([[0, 0, 1.], [1., 0, 0], [0, 1., 0]]), (x, y - .046, z - .0168))); tapa(.0142); o.volver()


PROA = V((0, .4075, .098))                                                 # donde muerde el elástico
def proa(o):
    """La morsa que agarra las hojas, con sus abarcones, y el estribo para calzar la bota."""
    x, y, z = PROA; prisma(o, [(y - .0185, .07), (y + .0165, .07), (y + .0205, .0765), (y + .0205, .1085), (y + .0165, .1142), (y - .0185, .1142)], .062, "hierro", .003); prisma(o, [(y - .0125, z - .0185), (y + .0125, z - .0185), (y + .0125, z + .0165), (y - .0125, z + .0165)], .07, "elastico", .0016)
    for s in (1, -1):
        X = s * .0215; extr(o, [(y - .0212, .0672), (y + .0232, .0672), (y + .0232, .1165), (y - .0212, .1165)], X - .0045, X + .0045, "gris")
        for k in (-.0135, .0155): o.cil((X, y + k, .0645), .0062, .0065, "acero", "z", 6); o.cil((X, y + k, .0598), .0031, .005, "acero", "z", 6); remache(o, (X, y + k, .1163), (0, 0, 1), "laton", .0036, .002)
    torno(o, (0, y + .0203, .0925), [(.0135, 0), (.0135, .0022), (.0122, .003), (.0005, .003)], "laton", "y", 18); engranaje(o, disco((0, y + .0235, .0925), (-1, 0, 0), (0, 0, 1), .0102), .0001, .0001, "k_rojo", None, 10)
    caja(o, (0, y + .018, .0735), (.05, .012, .009), "hierro", .002); o.tubo(curva([(-.0195, y + .016, .0735), (-.0245, y + .04, .0725), (-.0385, y + .064, .071), (-.0395, y + .092, .0695), (-.026, y + .105, .069), (0, y + .107, .069), (.026, y + .105, .069), (.0395, y + .092, .0695), (.0385, y + .064, .071), (.0245, y + .04, .0725), (.0195, y + .016, .0735)], 2), .0043, "hierro", 5)
    caja(o, (0, y + .107, .069), (.046, .0105, .0105), "cuero2", .003); [o.caja((s * .0225, y + .1068, .069), (.003, .0118, .0118), "laton") for s in (1, -1)]


def correa(o):
    """La correa: lana acolchada a cuadros con sus puntas de cuero, floja al costado de la culata."""
    P = curva([(-.0195, -.0675, .06), (-.028, -.088, .036), (-.034, -.13, .005), (-.034, -.18, -.014), (-.028, -.226, -.006), (-.0195, -.2455, .008)], 3); P = V(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.cross(T, [1., 0, 0]); N /= np.linalg.norm(N, axis=1)[:, None]; B = np.cross(N, T); n = len(P)
    def tira(a, b, w, g, m, comba=0.):
        v = []; K = range(a, b + 1)
        for i in K: k = (1. if a < i < b else .55); v += [P[i] + B[i] * u * w + N[i] * h * g * k for u, h in ((-1, -.4), (-.6, -1), (.6, -1), (1, -.4), (1, .4), (.6, 1), (-.6, 1), (-1, .4))]
        cerrar(o, v, [(i * 8 + j, i * 8 + (j + 1) % 8, i * 8 + 8 + (j + 1) % 8, i * 8 + 8 + j) for i in range(b - a) for j in range(8)] + [tuple(range(7, -1, -1)), tuple((b - a) * 8 + j for j in range(8))], m)
    tira(0, n - 1, .0085, .0011, "cuero2"); tira(3, n - 4, .0145, .0042, "lana")
    for h in (1, -1):
        L = lambda i, u: P[i] + B[i] * u * .0145 * .6 + N[i] * h * .00445; red(o, [[L(i, -.18), L(i, .18)] for i in range(4, n - 4)], "k_rojo", lambda p, h=h: h * N[int(np.argmin(((P - p) ** 2).sum(1)))])
        for i in range(4, n - 5): a = lambda i, u, f: L(i, u) * (1 - f) + L(i + 1, u) * f; red(o, [[a(i, -1, .35) + N[i] * h * .0002, a(i, 1, .35) + N[i] * h * .0002], [a(i, -1, .62) + N[i] * h * .0002, a(i, 1, .62) + N[i] * h * .0002]], "crema" if i % 2 else "k_rojo", h * N[i])
    for i in (2, n - 3): caja(o, P[i], (.0215, .0095, .0042), "laton", .001, V([B[i], T[i], N[i]]).T)
    for y, z in ((-.0665, .0605), (-.2465, .009)): q = V(en_piel(CAJA, y, 180 if y > -.1 else 205, 0, 2.7)); tor(o, (q[0] - .0025, y, z), .0062, .0014, "acero", "x", 10, 4); remache(o, (q[0], y, z + .0062), (-1, 0, 0), "laton", .0036, .0024)


def manivela(o):
    """Eje X, origen en el muñón: la rueda del trinquete, el brazo y el puño de madera, que mira a la izquierda."""
    rueda(o, -.0068, 0, .0252, .0308, 16, "laton", .1); torno(o, (0, 0, 0), [(.0225, -.0066), (.021, -.0086), (.0175, -.0088), (.0165, -.0072)], "laton", "x", 16); torno(o, (0, 0, 0), [(.0105, -.0066), (.0105, -.0135), (.0085, -.0205), (.0065, -.0222), (.0005, -.0224)], "acero", "x", 12)
    [o.malla([(-.0069, math.cos(a + t) * r, math.sin(a + t) * r) for r, t in ((.0125, .24), (.0158, .26), (.0158, -.26), (.0125, -.24))], [(0, 1, 2, 3)], "negro") for a in np.linspace(0, 2 * math.pi, 7)[:-1]]
    a = math.radians(128); L = .055; o.mover(mat(rot("x", 128))); prisma(o, [(-.0165, -.007), (-.009, -.0105), (.0085, -.0092), (.024, -.0052), (L - .008, -.0052), (L + .003, -.0075), (L + .0085, 0), (L + .003, .0075), (L - .008, .0052), (.024, .0052), (.0085, .0092), (-.009, .0105), (-.0165, .007)], .0052, "laton", .0011, -.0158)
    remache(o, (-.0182, L, 0), (-1, 0, 0), "acero", .0046, .001, 8); torno(o, (0, L, 0), [(.0062, -.0184), (.0072, -.02), (.0066, -.022), (.0082, -.028), (.0094, -.039), (.0086, -.0505), (.0062, -.0545)], "madera", "x", 12); torno(o, (0, L, 0), [(.0066, -.0535), (.0066, -.0565), (.0046, -.0585), (.0005, -.0588)], "laton", "x", 12); torno(o, (0, L, 0), [(.0078, -.0182), (.0078, -.0206), (.0066, -.0212)], "laton", "x", 12); o.volver()


ARCO = lambda t: (.178 * t, -.016 * t - .046 * t * t)                      # la hoja maestra, de la raíz a la punta
def pala(o):
    """Mitad derecha del elástico, con el origen en la raíz: tres hojas, sus grampas y el ojo donde calza la cuerda."""
    H = lambda t: .0145 - .0035 * max(0., t - .3) / .7
    for k, (b, n) in enumerate(((.985, 8), (.74, 5), (.47, 3))): lamina(o, ARCO, -.03, b, n, -.0068 + k * .0046, .0044, lambda t, b=b: H(t) - (.0 if t < b - .06 else .003), "elastico")
    for t, k in ((.36, 3), (.63, 2)): p, d = V(ARCO(t)), V(ARCO(t + .01)) - V(ARCO(t - .01)); g = math.degrees(math.atan2(d[1], d[0])); w = .0046 * k + .0042; o.mover(mat(rot("z", g), (p[0], p[1], 0))); caja(o, (0, -.0068 + .0023 * k, 0), (.011, w, .0335 - .004 * (t > .5)), "laton", .0016); [remache(o, (0, -.0068 + .0023 * k + s * w / 2, z), (0, s, 0), "hierro", .0028, .0018) for s in (1, -1) for z in (.0085, -.0085)]; o.volver()
    x, y = ARCO(1.); o.torno((x, y - .0046, 0), [(.0062, -.0118), (.0076, -.0108), (.0076, .0108), (.0062, .0118)], "elastico", "z", 11); o.torno((x, y - .0046, 0), [(.0038, -.0158), (.0056, -.0152), (.0056, -.0118), (.0034, -.0118), (.0034, .0235), (.0058, .0242), (.0058, .0268), (.0036, .0278)], "laton", "z", 8)
    tor(o, (x, y - .0046, .0184), .0056, .0036, "acero", "z", 10, 5)
    p, d = V(ARCO(.88)), V(ARCO(.89)) - V(ARCO(.87)); o.mover(mat(rot("z", math.degrees(math.atan2(d[1], d[0]))), (p[0], p[1], 0))); [caja(o, (-.0045 + i * .009, -.0046, 0), (.009, .0074, .0262 - .001 * i), "cuero", .002) for i in range(2)]; o.volver()


def clavo(o):
    """Clavo de vía: de 30 cm, cuadrado, con la cabeza corrida y la punta a cincel. Origen en la cola."""
    prisma(o, [(0, -.0068), (0, .0082), (.0035, .0112), (.0095, .012), (.0135, .0085), (.0145, .0062), (.0145, -.0068)], .0172, "clavo", .0022); v = []; S = [(.012, .0064, .0064), (.03, .006, .006), (.14, .006, .006), (.245, .006, .0058), (.268, .0062, .005), (.294, .0058, .0016), (.3, .0046, .0005)]
    for y, a, b in S: c = min(a, b) * .32; v += [(X, y, Z) for X, Z in ((a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c), (-a + c, -b), (a - c, -b))]
    n = len(S); cerrar(o, v, [(i * 8 + j, i * 8 + (j + 1) % 8, i * 8 + 8 + (j + 1) % 8, i * 8 + 8 + j) for i in range(n - 1) for j in range(8)] + [tuple(range(7, -1, -1)), tuple((n - 1) * 8 + j for j in range(8))], "clavo")
    for y, m in ((.052, "k_rojo"), (.0605, "k_blanco"), (.069, "k_rojo")): extr(o, [(-.0062, -.0041), (-.0041, -.0062), (.0041, -.0062), (.0062, -.0041), (.0062, .0041), (.0041, .0062), (-.0041, .0062), (-.0062, .0041)], y - .0034, y + .0034, m, "y")
    for y in (.19, .2, .21, .22): [o.malla([(-.0036, y, s * .00605), (.0036, y + .002, s * .00605), (.0036, y + .0042, s * .00605), (-.0036, y + .0022, s * .00605)][::s], [(0, 1, 2, 3)], "negro") for s in (1, -1)]


def arma(T):
    o = T.en("arma", "cuerpo"); fuste(o); herrajes(o); mecanismo(o); miras(o); proa(o); correa(o); manivela(T.en("arma", "manivela")); pala(T.en("arma", "pala")); clavo(T.en("arma", "clavo"))


# -- Frailecillo ----------------------------------------------------------------------------------------------------
BARRIL = [(-.262, 0, .02, .026, .026), (-.24, 0, .018, .042, .042), (-.19, 0, .012, .068, .068), (-.15, 0, .008, .0817, .0829), (-.12, 0, .005, .092, .094), (-.04, 0, 0, .106, .11), (.03, 0, 0, .107, .111), (.09, 0, .004, .1, .102), (.135, 0, .012, .089, .089)]
CARA = [(.132, 0, .012, .088, .088), (.165, 0, .02, .083, .081), (.198, 0, .022, .071, .07), (.22, 0, .02, .054, .056), (.23, 0, .018, .04, .044)]
AROS = {-.13: "d_hierro", -.045: "d_laton", .06: "d_hierro", .134: "d_laton"}      # los del barril
PICO = [(.218, 0, .014, .036, .053), (.242, 0, .0135, .0335, .053), (.268, 0, .008, .028, .047), (.296, 0, -.003, .02, .036), (.32, 0, -.017, .0115, .022), (.338, 0, -.032, .0035, .008)]
en = lambda S, y, g, d=0., e=2.1: V(en_piel(S, y, g, d, e))
def cupula(o, L, h, k=12):
    """Casquete de anillos (radio, z, material del tramo que arranca ahí) cerrado en punta a la altura h, todo en una malla."""
    W = [2 * math.pi * i / k for i in range(k)]; v = [(r * math.cos(w), r * math.sin(w), z) for r, z, _ in L for w in W] + [(0, 0, h)]; n = len(L); pinta(o, v, [((j * k + i, j * k + (i + 1) % k, j * k + k + (i + 1) % k, j * k + k + i), L[j][2]) for j in range(n - 1) for i in range(k)] + [((n * k - k + i, n * k - k + (i + 1) % k, n * k), L[-1][2]) for i in range(k)], (0, 0, 1.))


def corta(S, a, b): Y = [a] + [q[0] for q in S if a + .002 < q[0] < b - .002] + [b]; return [(y, *(float(np.interp(y, [q[0] for q in S], [q[k] for q in S])) for k in range(1, 5))) for y in Y]


def pajaro(o):
    # barril y cabeza son una sola chapa: los aros van repujados y la pechera y la capucha, pintadas; así de lejos nada se astilla ni se despega
    S = BARRIL[:-1] + CARA; I = lambda y, d=0.: (y, *(float(np.interp(y, [q[0] for q in S], [q[k] for q in S])) + (d if k > 2 else 0) for k in range(1, 5))); w, h = .0062, .0046
    OJO = (.1445, .2075); Q = sorted([I(y) for y in {q[0] for q in S} | {*OJO} if min(abs(y - t) for t in AROS) > w + .002] + [I(y + k * w, h * (abs(k) < 1)) for y in AROS for k in (-1, -.72, .72, 1)]); Y = [(a[0] + b[0]) / 2 for a, b in zip(Q, Q[1:])]
    def color(j, i): y = Y[j]; a = [m for t, m in AROS.items() if abs(y - t) < w]; return a[0] if a else ("d_crema" if 7 < i < 11 and y > -.15 else "d_seto") if y < .134 else "d_seto" if i < 3 and y < .219 else "d_pico_n" if i in (4, 14) and OJO[0] < y < OJO[1] else "d_crema"            # la raya negra del ojo, que es lo que se ve desde lejos
    forrada(o, Q, [52, 77.3, 102.7, 128, 149.6, 171.2, 192.8, 214.4, 236, 258.7, 281.3, 304, 325.6, 347.2, 368.8, 390.4], color, 2.1, ("d_seto", "d_crema"))
    [remache(o, en(BARRIL, y, g, .0038), en(BARRIL, y, g, .02) - en(BARRIL, y, g), "d_laton" if m == "d_hierro" else "d_hierro", .0052, .0034, 4) for y, m in AROS.items() for g in (30, 62, 118, 150, 210, 330)]
    # el pico, a rayas naranjas y negras, con su ribete y la boca marcada
    for a, b, m in ((.218, .243, "d_naranja"), (.243, .2535, "d_pico_n"), (.2535, .275, "d_naranja"), (.275, .285, "d_pico_n"), (.285, .338, "d_naranja")): piel(o, corta(PICO, a, b), m, 12, 1.8, "y", tapas=b > .33)
    aro(o, PICO, .2215, .0045, .0036, "d_laton", 12, 1.8)
    for s in (1, -1):
        L = [(.226, 2), (.25, 0), (.28, -4), (.306, -10)]; g = lambda a: a if s > 0 else 180 - a; red(o, [[en(PICO, y, g(a - 2.2), .0007, 1.8), en(PICO, y, g(a + 2.2), .0007, 1.8)] for y, a in L], "d_negro", (s, 0, 0)); red(o, [[en(PICO, y, g(a), .0007, 1.8) for a in (24, 34)] for y in (.2275, .238)], "d_negro", (s, 0, 0))
        # ojo redondo de vidrio, con aro de latón y la ceja triste del frailecillo
        p, n = en(CARA, .176, g(16), 0.), en(CARA, .176, g(16), .02) - en(CARA, .176, g(16)); n /= np.linalg.norm(n); u = np.cross([0, 0, 1.], n); u /= np.linalg.norm(u); o.mover(mat(V([u, np.cross(n, u), n]).T, p))
        cupula(o, [(.0275, -.012, "d_rojo"), (.0275, .0035, "d_rojo"), (.0243, .0066, "d_laton"), (.0225, .0103, "d_laton"), (.0182, .0106, "d_laton"), (.0172, .0082, "d_vidrio"), (.0118, .0122, "d_vidrio")], .0142); q = lambda r, a: (r * math.cos(a), r * math.sin(a), .0136 - r * .05); a0 = math.atan2(n @ np.cross(n, u) + .9, .5 if s > 0 else -.5); o.malla([q(.0062 + .0024 * math.cos(w), a0 + .28 * math.sin(w)) for w in np.linspace(0, 2 * math.pi, 7)[:-1]], [tuple(range(6))], "d_k_blanco")
        d = 1 if u @ V((0, 1., 0)) < 0 else -1; o.malla([(d * .029, .005, .0002), (d * .0545, -.007, -.0135), (d * .028, -.007, .0002)][::d], [(0, 1, 2)], "d_pico_n"); o.volver()
        # hombro: la bisagra del ala; al costado, la rueda dentada de la fábrica
        x, y, z = HOMBRO[0] * s, HOMBRO[1], HOMBRO[2]; o.torno((x, y, z), [(.0105, -.05), (.0135, -.046), (.0135, .046), (.0105, .05)], "d_hierro", "y", 12); [torno(o, (x, y + k, z), [(.0134, -.005), (.0162, -.0038), (.0162, .0038), (.0134, .005)], "d_laton", "y", 12) for k in (-.028, .028)]
        engranaje(o, lambda X, Y, d, s=s: en(BARRIL, -.088 + s * X * .026, g(-18 + Y * 15), .0008 + d), 0., .0003, "d_k_blanco", None, 7)
        # patas de lata recogidas contra la panza, con la forma de ella
        a = V((s * .037, -.05, -.1005)); o.tubo([a + V((0, 0, .008)), a + V((s * .001, -.008, -.0085))], .0068, "d_naranja", 7); remache(o, a + V((0, .002, -.003)), (0, .3, -1), "d_laton", .0108, .004, 8)
        o.mover(mat(rot("y", -s * 17) @ rot("x", 9) @ rot("z", -s * 9), a + V((s * .002, -.012, -.0092)))); prisma_z(o, [(-.0065, .012), (.0065, .012), (.013, -.014), (.0265, -.047), (.014, -.041), (0, -.056), (-.014, -.041), (-.0265, -.047), (-.013, -.014)], .0062, "d_naranja", .0012); o.volver()
        # estabilizador
        o.mover(mat(np.diag([s, 1., 1.]))); prisma_z(o, [(.02, -.165), (.075, -.185), (.106, -.205), (.108, -.222), (.085, -.232), (.02, -.234)], .0075, "d_seto", .0016, .02); prisma_z(o, [(.088, -.19), (.1075, -.2035), (.1098, -.223), (.09, -.2325)], .0088, "d_crema", .0012, .02); o.volver()
    prisma(o, [(-.15, .07), (-.17, .112), (-.196, .138), (-.226, .142), (-.236, .125), (-.234, .05)], .0075, "d_seto", .0016); prisma(o, [(-.1835, .1225), (-.196, .1395), (-.2265, .1435), (-.2375, .1255), (-.2365, .1125)], .009, "d_crema", .0012)
    # la llave de cuerda, bien a la vista
    y = -.048; o.torno((0, y, 0), [(.021, .106), (.021, .1125), (.0165, .115), (.0165, .119), (.0075, .121), (.0062, .142), (.0005, .143)], "d_laton", "z", 14); [tor(o, (s * .0265, y, .1655), .0205, .0054, "d_laton", "y", 12, 4) for s in (1, -1)]; prisma(o, [(y - .0052, .138), (y + .0052, .138), (y + .0052, .178), (y - .0052, .178)], .017, "d_laton", .0018); remache(o, (0, y, .1775), (0, 0, 1), "d_hierro", .005, .003)
    # campanita en el pecho, la cerbatana debajo del pico y la escarapela en la panza
    c = en(BARRIL, .098, 270); caja(o, (0, .098, c[2] - .003), (.016, .026, .009), "d_hierro", .002); o.tubo([(0, .098, c[2] - .004), (0, .098, c[2] - .02)], .0026, "d_hierro", 5); torno(o, (0, .098, c[2] - .0535), [(.0235, 0), (.0238, .003), (.0165, .012), (.0145, .026), (.0095, .0345), (.0005, .037)], "d_laton", "z", 16); o.torno((0, .098, c[2] - .0535), [(.0005, .03), (.0135, .026), (.0155, .012), (.0235, .0)], "d_negro", "z", 16, tapas=False)
    o.torno((0, .098, c[2] - .0595), [(.0005, 0), (.0062, .003), (.0062, .0085), (.002, .013), (.002, .03)], "d_hierro", "z", 8, tapas=False); y0, z0 = .16, -.071; torno(o, (0, y0, z0), [(.0105, -.035), (.0105, .034), (.0125, .038), (.0125, .05), (.0075, .051), (.0065, .03)], "d_laton", "y", 12); o.torno((0, y0, z0), [(.007, .036), (.0005, .035)], "d_negro", "y", 10, tapas=False); caja(o, (0, .152, z0 + .008), (.012, .03, .014), "d_hierro", .002)
    escarapela(o, lambda X, Y, d: en(BARRIL, .0075 + Y * .0425, 270 + X * 22.5, .0014 + d), ("d_rojo", "d_crema", "d_rojo"), 9, .03); remache(o, en(BARRIL, .0075, 270, .0055), (0, 0, -1), "d_laton", .0072, .0036, 8)
    torno(o, (0, -.262, .02), [(.0005, -.024), (.0095, -.024), (.0095, -.004), (.0225, -.002), (.0275, .004), (.0275, .012)], "d_laton", "y", 14)


HOMBRO, HELICE = V((.1005, .022, .034)), V((0, -.279, .02))
ALA = [(.004, .046, -.05, .0095), (.05, .056, -.066, .009), (.105, .057, -.074, .008), (.155, .044, -.07, .0066), (.177, .0302, -.0612, .0056), (.19, .022, -.056, .005), (.209, -.004, -.036, .0032)]
def ala(o):
    """La derecha, origen en el hombro: lona cosida sobre costillas de madera, corta y redonda. Aletea en Y."""
    aleta(o, ALA, "", "", .05, lambda i, j, c: "d_rojo" if i > 3 else "d_seto" if j < 2 else "d_lona"); q = lambda x, u, d: en_ala(x, u, d, ALA); o.torno((.006, 0, 0), [(.0095, -.0215), (.0118, -.019), (.0118, .019), (.0095, .0215)], "d_laton", "y", 12)
    for d in (.0011, -.0011):
        c = lambda r, d=d: [q(.108 + r * math.cos(a), .5 + r * math.sin(a) / .128, d * (1.3 + (.9 if r < .03 else 0) + (.9 if r < .015 else 0))) for a in np.linspace(0, 2 * math.pi, 17)[:-1]]
        for r, m in ((.0355, "d_k_rojo"), (.0245, "d_k_blanco"), (.0125, "d_k_rojo")): o.malla(c(r), [tuple(range(16))[::-1 if d > 0 else 1]], m)
        for x in (.035, .062, .152): o.tubo([q(x, u, d * .5) for u in (.2, .42, .7, .97)], .0021, "d_madera", 4)
    # borde de fuga festoneado, como la tela tensada entre costillas
    for i in range(6): x = .02 + i * .03; b = float(np.interp(x, [s[0] for s in ALA], [s[2] for s in ALA])); prisma_z(o, [(x - .015, b + .012), (x - .0145, b - .004), (x - .008, b - .0145), (x + .008, b - .0145), (x + .0145, b - .004), (x + .015, b + .012)], .0032, "d_cuero2" if i % 2 else "d_cuero", .0008, .0006)


def helice(o):
    """Dos palas de madera, eje Y; el buje mira para atrás."""
    S = [(.012, .013, .0085, 62), (.04, .017, .006, 48), (.075, .02, .0046, 34), (.108, .0185, .0036, 26), (.1255, .0135, .0028, 23)]; K = ((-1, 0), (-.45, .9), (.35, 1.), (1, 0), (.35, -.55), (-.45, -.5))
    def corte(r, c, e, g): a = math.radians(g); return [(r, math.sin(a) * u * c + math.cos(a) * w * e, math.cos(a) * u * c - math.sin(a) * w * e) for u, w in K]
    for s in (0, 180):
        o.mover(mat(rot("y", s)))
        for L, m in ((S, "d_madera"), ([(.118, .0168, .0042, 24.5), (.1255, .0145, .0038, 23), (.1315, .0085, .0028, 22)], "d_laton")): v = [p for q in L for p in corte(*q)]; n = len(L); cerrar(o, v, [(i * 6 + j, i * 6 + (j + 1) % 6, i * 6 + 6 + (j + 1) % 6, i * 6 + 6 + j) for i in range(n - 1) for j in range(6)] + [tuple(range(5, -1, -1)), tuple((n - 1) * 6 + j for j in range(6))], m)
        o.volver()
    o.torno((0, 0, 0), [(.0005, -.027), (.007, -.0245), (.0135, -.016), (.0165, -.008), (.0165, .009), (.012, .012)], "d_laton", "y", 14); [remache(o, (math.cos(a) * .0163, 0, math.sin(a) * .0163), (math.cos(a), 0, math.sin(a)), "d_hierro", .0036, .0022) for a in (math.pi / 2, -math.pi / 2)]


def dron(T): pajaro(T.en("dron", "cuerpo")); ala(T.en("dron", "ala")); helice(T.en("dron", "helice"))


def construir():
    T = Mesa(); arma(T); dron(T); T.o.uv_chico = {"d_" + k: .62 for k in DEL_DRON}; return T.o
