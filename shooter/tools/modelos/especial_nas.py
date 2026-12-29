"""Arma especial y dron del Reino Celeste Neoandino (NAS).

Intihuatana: cañón de hombro corto y ancho; la base es la piedra escalonada (sillares encastrados, con el de los doce ángulos en el medio) y adelante
el abanico de espejos de oro que se abre alrededor de la lente turquesa. Cóndor de montaña: el dron de la lámina 78 de la enciclopedia, con el
larguero de oro, las plumas primarias abiertas como dedos, la gola blanca y la lente en el pecho.
"""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC  # noqa: F401
from asc_automata import piel, cascara, tor, cerrar
from armas import prisma, meter, guardamonte, gatillo
from armas_nas import MATS as M0
from nas_yanakuna import caja, torno, guarda, en_plano, chakana, disco, inti, lienzo

MATS = {k: dict(v) for k, v in M0.items()}
MATS.update({
    "piedra": dict(c=(150, 143, 126), c2=(132, 125, 109), cm=.35, cu=.5, cb=.25, r=.6, me=.02, g=.6, s=.95, ba=0., fi=(204, 196, 176)),
    "piedra2": dict(c=(98, 93, 83), c2=(82, 78, 70), cm=.35, cu=.5, cb=.2, r=.7, me=.02, g=.5, s=1., ba=0., fi=(160, 152, 134)),
    "espejo": dict(c=(255, 214, 132), r=.11, me=1., g=0., s=0., ba=0.), "cristal": dict(c=(40, 164, 172), c2=(28, 132, 146), cm=.7, cu=.5, cb=.3, r=.07, me=.25, g=0., s=0., ba=0.),
    "hondo": dict(c=(12, 62, 74), r=.08, me=.4, g=0., s=0., ba=0.), "fulgor": dict(c=(150, 244, 240), r=.2, g=0., s=0., ba=0., em=1.),
    "celdas": dict(c=(16, 44, 54), c2=(20, 54, 66), cm=.6, cu=.5, cb=.2, r=.14, me=.5, g=0., s=.2, ba=0., pin=True),
    "pluma": dict(c=(42, 42, 48), c2=(31, 31, 37), cm=.7, cu=.5, cb=.3, r=.6, me=.1, g=.4, s=.7, ba=0., fi=(110, 106, 100)), "punta": dict(c=(116, 80, 50), c2=(84, 60, 42), cm=.6, cu=.5, cb=.4, r=.5, me=.35, g=.5, s=.7, ba=0., fi=(196, 150, 98)),
    "placa": dict(c=(54, 55, 62), c2=(43, 44, 51), cm=.4, cu=.5, cb=.2, r=.56, me=.14, g=.4, s=.7, ba=0., pan=2.2, pl=.2, fi=(112, 110, 108)), "pico": dict(c=(206, 172, 110), c2=(178, 140, 82), cm=.5, cu=.5, cb=.4, r=.36, me=.1, g=.4, s=.7, ba=0., fi=(236, 214, 164)),
    "blanca": dict(c=(214, 208, 194), c2=(192, 185, 168), cm=.5, cu=.5, cb=.3, r=.8, me=0., g=.3, s=.7, ba=0., fi=(236, 230, 214)), "iris": dict(c=(255, 158, 40), r=.15, g=0., s=0., ba=0., em=1.),
})
Z = .078                 # eje de la lente y del abanico


# -- piezas de las que se sirven también las otras dos ------------------------------------------------------------
def mango(o, goma, tapa, espina, y=-.018, z=.033, ang=.36, L=.102, w=.03):
    """La empuñadura de la plantilla 'lanzador' con las mismas medidas que la de armas.py y menos triángulos: casi toda la tapa la mano."""
    o.mover(mat(rot("x", -math.degrees(ang)), (0, y, z)))
    piel(o, [(-L, 0, .002, w * .52, .0275), (-L * .7, 0, -.001, w * .5, .0262), (-L * .4, 0, -.001, w * .56, .0262), (-.012, 0, .0, w * .47, .0245), (.012, 0, .001, w * .42, .024)], goma, 14, 2.6)
    piel(o, [(-L - .006, 0, .002, w * .54, .029), (-L - .003, 0, .002, w * .59, .031), (-L + .002, 0, .002, w * .57, .03)], tapa, 14, 2.8)
    cascara(o, [(-L * .9, 0, -.001, w * .5, .0272), (-L * .45, 0, -.002, w * .52, .026), (.008, 0, .001, w * .43, .024)], espina, 212, 328, .0024, 8, 2.6, "z", .001)
    [o.caja((0, .0262, -L * .26 - i * .017), (w * .72, .004, .006), goma) for i in range(4)]
    o.volver()


def cordel(o, L, w, m, n=4, y=-.018, z=.033, ang=.36):
    """Vueltas de cordón en la empuñadura."""
    o.mover(mat(rot("x", -math.degrees(ang)), (0, y, z)))
    for i in range(n): h = -L * (.3 + .13 * i); o.tubo([(math.cos(a) * w * .57, math.sin(a) * .0272 - .001, h + .0022 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 11)], .0019, m, 4)
    o.volver()


def remaches(o, P, x, m, r=.0034, h=.0016): [o.bulon((s * x, y, z), (s, 0, 0), m, r, h) for y, z in P for s in (1, -1)]


def asa(o, m, tapa, y=.208, z=.03):
    """El mango vertical de la mano izquierda, inclinado como lo agarra la plantilla."""
    o.mover(mat(rot("x", -11.5), (0, y, z))); piel(o, [(-.055, 0, 0, .0148, .0175), (-.028, 0, 0, .0141, .0166), (0, 0, 0, .0138, .0165)], m, 14, 2.6)
    if tapa: piel(o, [(-.062, 0, 0, .0135, .016), (-.059, 0, 0, .016, .0187), (-.054, 0, 0, .0156, .0183)], tapa, 14, 2.8); piel(o, [(-.004, 0, 0, .0155, .0182), (.004, 0, 0, .0165, .0195)], tapa, 14, 2.8)
    o.volver()


def remera(o, p, d, n, L, w, m="pluma", punta="punta", curva=.05, corte=.62, raiz=.35, cana=None, e=.0022, chica=False, recta=False):
    """Pluma de chapa: sale de p hacia d, plana contra n, con quilla de los dos lados; se arquea hacia n. `raiz`: ancho donde nace."""
    p, d, n = V(p, float), V(d, float), V(n, float); d /= np.linalg.norm(d); t = np.cross(d, n); t /= np.linalg.norm(t); n = np.cross(t, d)
    q = lambda s: p + d * L * s + n * curva * L * s * s; A = [(0., raiz), (corte * .5, .9), (corte, 1.)]; B = [(corte, 1.), (corte + (1 - corte) * .6, .74), (1., .08)]
    if recta: A = A[::2]
    if chica: A = [(0., raiz), (.58, 1.)]; B = [(.58, 1.), (1., .3)]                       # las de cobertera: tres cortes y punta roma

    for K, M in ((A, m), (B, punta)) if punta else ((A + B[1:], m),):
        v = [q(s) + t * w * k * x + n * e * y * (1.15 - s) for s, k in K for x, y in ((-1, 0), (0, 1), (1, 0), (0, -1))]; c = len(K); cerrar(o, v, [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(c - 1) for j in range(4)] + [(3, 2, 1, 0), tuple((c - 1) * 4 + j for j in range(4))], M)
    if cana: o.tubo([q(-.06), q(.4), q(.86)], .0018, cana, 3)


# -- Intihuatana --------------------------------------------------------------------------------------------------
# Los sillares del costado, en mm sobre un paño de 236 x 46. El del medio tiene los doce ángulos.
SILLARES = [[(0, 0), (30, 0), (33, 21), (0, 23)], [(0, 23), (33, 21), (40, 25), (38, 46), (0, 46)], [(30, 0), (66, 0), (64, 17), (40, 25), (33, 21)], [(40, 25), (64, 17), (70, 27), (70, 46), (38, 46)],
            [(66, 0), (102, 0), (102, 8), (90, 8), (90, 22), (70, 27), (64, 17)], [(70, 27), (90, 22), (90, 36), (100, 36), (100, 46), (70, 46)], [(90, 8), (102, 8), (102, 0), (136, 0), (136, 8), (148, 8), (148, 24), (148, 36), (138, 36), (138, 46), (100, 46), (100, 36), (90, 36), (90, 22)],
            [(136, 0), (176, 0), (172, 20), (148, 24), (148, 8), (136, 8)], [(148, 24), (172, 20), (174, 30), (178, 46), (138, 46), (138, 36), (148, 36)], [(176, 0), (206, 0), (210, 18), (200, 29), (174, 30), (172, 20)], [(174, 30), (200, 29), (208, 46), (178, 46)], [(206, 0), (236, 0), (236, 24), (210, 18)], [(210, 18), (236, 24), (236, 46), (208, 46), (200, 29)]]
RAYO = [(.0078, .044), (.0198, .1), (.0198, .108), (.0128, .108), (.0128, .116), (.0058, .116), (.0058, .124)]       # medio contorno del rayo (x, radio)
GRADAS = [(-.162, .246, .05, .096, .15), (-.122, .204, .09, .1145, .122), (-.084, .164, .108, .1315, .092), (-.046, .122, .126, .147, .058)]      # y0, y1, z0, z1, ancho


def pared(o, s):
    """Los sillares de un costado en una sola piel: el fondo de las juntas es de todos, así de lejos la pared no se desarma. Una junta de barro oscuro y la cara, a bisel."""
    for L in SILLARES:
        P = [(-.11 + y * .00122, .0545 + z * .0008) for y, z in L]; n = len(P); R = [(p[0], p[1], x) for d, x in ((0, .0751), (.0009, .0757), (.0024, .0788)) for p in meter(P, d)]; v = [(s * x, y, z) for y, z, x in R]
        for a, m in ((0, "piedra2"), (1, "piedra")): o.malla(v, [(a * n + i, a * n + (i + 1) % n, a * n + n + (i + 1) % n, a * n + n + i)[::s] for i in range(n)] + ([tuple(range(2 * n, 3 * n))[::s]] if a else []), m)


def torre(o, S, m, y, tapa=False):
    """Tramo de base cuadrada: S = [(z, medio ancho, medio largo)]. Los tramos seguidos comparten el aro."""
    o.malla([(a * h, y + b * l, z) for z, h, l in S for a, b in ((1, -1), (1, 1), (-1, 1), (-1, -1))], [(k * 4 + i, k * 4 + (i + 1) % 4, k * 4 + 4 + (i + 1) % 4, k * 4 + 4 + i) for k in range(len(S) - 1) for i in range(4)] + ([tuple(len(S) * 4 - 4 + i for i in range(4))] if tapa else []), m)


def gradas(o):
    """La piedra: cuatro terrazas, con celdas que juntan sol en los descansos y un filete de oro al pie de cada escalón."""
    for y0, y1, z0, z1, w in GRADAS: prisma(o, [(y0, z0), (y1, z0), (y1, z1), (y0, z1)], w, "piedra", .0028)
    prisma(o, [(-.14, .044), (.236, .044), (.236, .052), (-.14, .052)], .118, "piedra2", .003);
    for s in (1, -1):
        pared(o, s)
        for y in (-.1375, .2125): chakana(o, disco((s * .0751, y, .073), (0, s, 0), (0, 0, 1), .0165), "insignia", .0003); chakana(o, disco((s * .0751, y, .073), (0, s, 0), (0, 0, 1), .008), "t_turq", .0013)
    for (y0, y1, _, z, w), (a, b, _, _, v) in zip(GRADAS, GRADAS[1:]):
        m = z + .0012; Q = [(v / 2 + .0016, a - .0016), (v / 2 + .0016, b + .0016), (-v / 2 - .0016, b + .0016), (-v / 2 - .0016, a - .0016)]; o.tubo([(x, y, m) for x, y in Q + Q[:1]], .0017, "oro", 5)
        for i, y in enumerate((-.088, -.041, -.012, .037, .081, .118, .163)):                                                    # juntas de los sillares de arriba
            if a + .012 < y < b - .012: y += .009 * (z > .12); [o.malla([(s * (v / 2 + .0002), y - .0006, q) if k else (s * (v / 2 + .0002), y + .0006, q) for k, q in ((1, z + .001), (0, z + .001), (0, z + .0148), (1, z + .0148))][::s], [(0, 1, 2, 3)], "piedra2") for s in (1, -1)]
        for p, q in ((y0 + .006, a - .006), (b + .006, y1 - .006)):       # un descanso: marco de oro y tres celdas
            c, L, W = (p + q) / 2, q - p, v - .008; o.caja((0, c, z + .0004), (W, L, .0036), "oro", b=.001); n = 4 if v > .1 else 3
            for i in range(n): x, h, l = ((i + .5) / n - .5) * (W - .003), (W - .003) / n / 2 - .0012, L / 2 - .0026; o.malla([(x + h * a, c + l * b, z + .0024) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], "celdas")


def corona(o, y, r0, r1, n, e, m="oro", fase=0.):
    """Rayos en punta alrededor de la boca, alternando largos y cortos."""
    for i in range(n):
        R = r1 if i % 2 == 0 else r0 + (r1 - r0) * .62; o.mover(mat(rot("y", 360 * (i + fase) / n), (0, y, Z))); v = [(-e, -.0012, r0), (e, -.0012, r0), (e, .001, r0), (-e, .001, r0), (0, 0, R), (0, .0034, r0)]
        cerrar(o, v, [(0, 1, 4), (1, 2, 4), (2, 5, 4), (5, 3, 4), (3, 0, 4), (0, 3, 5, 2, 1)], m); o.volver()


def arma(T):
    o = T.en("arma", "cuerpo"); mango(o, "cuero", "oro", "turq2"); cordel(o, .102, .03, "lana2"); guardamonte(o, -.014, .026, .032, .005, "oro"); o.mover(mat(None, (0, .004, .0405))); gatillo(o, "oro"); o.volver()
    prisma(o, [(-.062, .05), (-.058, .036), (-.03, .031), (.034, .0275), (.05, .032), (.18, .032), (.19, .0285), (.23, .0285), (.24, .05)], .034, "grafito", .003); prisma(o, [(.052, .047), (.06, .036), (.172, .036), (.18, .047)], .041, "turq", .002); remaches(o, [(-.044, .041), (.2, .038), (.223, .038)], .017, "oro"); asa(o, "cuero", "oro"); gradas(o)
    # la gnomon de cristal, que hace de visor
    torre(o, [(.1465, .0225, .032), (.1522, .0225, .032), (.1528, .0216, .031), (.1528, .0156, .0222)], "piedra", .036); torre(o, [(.1528, .0156, .0222), (.1568, .0156, .0222), (.1576, .0148, .0212), (.1576, .0112, .0158)], "oro", .036); torre(o, [(.1576, .0112, .0158), (.181, .0102, .0138), (.189, .0062, .0088)], "cristal", .036, True); [o.tubo([(s * .0116, .036 + q * .0156, .1565), (s * .0111, .036 + q * .0149, .168), (s * .0088, .036 + q * .0122, .1705)], .0018, "oro", 5) for s in (1, -1) for q in (1, -1)]
    for a, b in ((-.04, .0), (.074, .116)): o.caja((0, (a + b) / 2, .1474), (.046, b - a, .002), "oro", b=.0008); guarda(o, en_plano((0, (a + b) / 2, .1486), (1, 0, 0), (0, 1, 0), .041, b - a - .004), 3, "t_oro", "t_crema", "t_rojo", .0002, .0002); o.malla([(-.0205, a + .002, .14862), (.0205, a + .002, .14862), (.0205, b - .002, .14862), (-.0205, b - .002, .14862)], [(0, 1, 2, 3)], "t_turq")
    [caja(o, (0, .0186 + .0009 * k, .1625 + .0065 * k), (.0032 if k else .009, .002, .0032), "fulgor") for k in range(3)]
    rollo(o); correa(o)
    # cuello de oro, tambor del abanico y boca
    o.torno((0, 0, Z), [(.0005, .24), (.0525, .24), (.055, .243), (.055, .252), (.0505, .255), (.0505, .262), (.0445, .265), (.0445, .306), (.0495, .31), (.0495, .318), (.04, .32)], "oro", "y", 30, tapas=False); o.torno((0, .2855, Z), [(.0441, -.0145), (.0458, -.0125), (.0458, .0125), (.0441, .0145)], "bronce", "y", 30, tapas=False)
    [caja(o, (math.cos(a) * .0506, .2585, Z + math.sin(a) * .0506), (.0022, .0046, .0066), "brasa", r=rot("y", -math.degrees(a))) for a in np.linspace(-.5, math.pi + .5, 9)]
    o.torno((0, 0, Z), [(.04, .317), (.0438, .32), (.0438, .349), (.04, .352)], "turq", "y", 30, tapas=False); guarda(o, lambda u, v, d: V([math.sin(2 * math.pi * u) * (.044 + d), .3225 + .024 * v, Z + math.cos(2 * math.pi * u) * (.044 + d)]), 10, "t_oro", "t_crema", "t_oro", .0002, .0002)
    torno(o, (0, 0, Z), [(.043, .348), (.0495, .351), (.05, .357), (.0465, .36), (.0505, .378), (.0535, .383), (.0535, .391), (.051, .3945), (.0435, .3945), (.0415, .3905), (.0415, .383)], "oro", "y", 32); corona(o, .388, .0528, .0755, 24, .0068)
    q = lambda P, m: torno(o, (0, 0, Z), P, m, "y", 26); q([(.0418, .3835), (.039, .3868)], "fulgor"); q([(.039, .3868), (.0355, .3897), (.0325, .388)], "cristal"); q([(.0325, .388), (.0295, .3905)], "hondo"); q([(.0295, .3905), (.0235, .3944), (.021, .3928)], "cristal"); q([(.021, .3928), (.0175, .3952)], "hondo"); q([(.0175, .3952), (.0135, .3994), (.0072, .4015), (.0005, .402)], "cristal")
    # -- un rayo del abanico: gira sobre el eje de la lente
    o = T.en("arma", "espejo"); P = [(x, z) for x, z in RAYO] + [(-x, z) for x, z in RAYO[::-1]]; n = len(P); A, B = meter(P, .0019), meter(P, .0027); H = [(0, .044 + .0027), *[tuple(p) for p in B[:n // 2]], (0, .124 - .0027)]          # macizo: canto y ribete de oro, y el espejo hundido, en una sola piel
    for k in (1, -1):                                                        # adelante y atrás iguales: el espejo quebrado al medio, que agarra dos luces
        v = [(x, k * y, z) for y, Q in ((0, P), (.0024, P), (.0027, A), (.0012, B)) for x, z in Q]; o.malla(v, [(a * n + i, a * n + (i + 1) % n, a * n + n + (i + 1) % n, a * n + n + i)[::-k] for a in range(3) for i in range(n)], "oro")
        for s in (1, -1): o.malla([(s * x, k * (.0012 if x else .0006), z) for x, z in H], [tuple(range(len(H)))[::-k * s]], "espejo")
    for s in (1, -1):                                                        # atrás, las guardas de esmalte
        for z, w in ((.066, .0092), (.0785, .0118), (.091, .0144)): q = [(0, -.0014, z + .0075), (0, -.0014, z), (s * w, -.0018, z - .0055), (s * w, -.0018, z + .002)]; o.malla(q if s > 0 else q[::-1], [(0, 1, 2, 3)], "t_turq")
    prisma(o, [(-.0008, .046), (-.0048, .051), (-.0038, .108), (-.0008, .114)], .0032, "oro", .0008); o.cil((0, -.0005, .0475), .0072, .0096, "bronce", "y", 14, b=.0012); o.cil((0, -.0005, .0475), .0036, .0118, "oro", "y", 10, b=.0008); o.torno((0, 0, .1115), [(.0044, -.0014), (.0044, .0034), (.0026, .0052)], "cristal", "y", 8)


def rollo(o):
    """El aguayo enrollado que apoya en el hombro: listas de lana, guarda tejida, tapas de oro con el Sol y el fleco."""
    c = (0, -.186, .0685); L = [(-.088, .03), (-.084, .0345), (-.066, .036), (0, .0372), (.066, .036), (.084, .0345), (.088, .03)]; R = lambda x: float(np.interp(x, [a for a, _ in L], [b for _, b in L]))
    x = [-.088, -.072, -.067, -.058, -.054, -.024, -.02, .02, .024, .054, .058, .067, .072, .088]; M = ["lana", "t_oro", "lana3", "t_crema", "lana", "t_oro", "lana3", "t_oro", "lana", "t_crema", "lana3", "t_oro", "lana"]
    for i, m in enumerate(M): a, b = x[i], x[i + 1]; o.torno(c, [(R(a), a), (R((a + b) / 2) + .001, (a + b) / 2), (R(b), b)][::1 if b - a > .02 else 2], m, "x", 20, tapas=False)
    for a, b, n in ((-.05, -.028, 8), (.028, .05, 8)): guarda(o, lambda u, v, d, a=a, b=b: V([a + (b - a) * v, c[1] + math.sin(2 * math.pi * u) * (R(a) + .0012 + d), c[2] - math.cos(2 * math.pi * u) * (R(a) + .0012 + d)]), n, "t_oro", "t_crema", "t_oro", .0002, .0002)
    for s in (1, -1):
        o.torno(c, [(r, s * a) for r, a in ((.03, .088), (.0328, .0884), (.032, .091), (.026, .0922), (.0005, .0922))][::s], "oro", "x", 20, tapas=False); inti(o, (s * .0923, c[1], c[2]), (0, s, 0), (0, 0, 1), .0245, "t_negro", .0003, 16, "insignia")
    [o.tubo([(k, c[1] + .009, c[2] - .0345), (k * 1.02, c[1] + .004, c[2] - .044), (k * 1.03, c[1] + .006 + .003 * math.sin(i * 2), c[2] - .056)], .0023, ("lana2", "lana", "lana3")[i % 3], 4) for i, k in enumerate(np.linspace(-.076, .076, 11))]
    for s in (1, -1):                                                        # las dos cinchas de cuero que lo atan a la piedra
        cascara(o, [(s * .0625 - .006, c[1], c[2], .0372, .0372), (s * .0625 + .006, c[1], c[2], .0372, .0372)], "correa", 20, 340, .0028, 14, 2., "x", .001); caja(o, (s * .0625, c[1] - .02, c[2] + .036), (.018, .014, .005), "oro", b=.0018, r=rot("x", 30))


def correa(o):
    """Correa tejida del lado derecho, entre las dos manos, colgando de sus argollas."""
    A, B = V([.0815, .058, .056]), V([.0815, .2125, .056]); [(o.caja((.077, y, .053), (.007, .02, .009), "oro", b=.0018), tor(o, (.0815, y, .0465), .0088, .0017, "oro", "x", 12, 5)) for y in (A[1], B[1])]
    def F(u, v, d): t = 4 * v * (1 - v); w = 1 - .45 * (abs(2 * v - 1) ** 8); return V([.0815 + .014 * t ** .7 + d, A[1] + (B[1] - A[1]) * v, .0395 - .04 * t + (u - .5) * .026 * w])
    N = 10; H = lienzo(o, F, "lana3", 1, N, .0026)
    for a, b, m in ((.07, .2, "t_oro"), (.28, .37, "t_crema"), (.42, .58, "t_rojo"), (.63, .72, "t_crema"), (.8, .93, "t_oro")): [o.malla([H(a, i / N, .0004), H(b, i / N, .0004), H(b, (i + 1) / N, .0004), H(a, (i + 1) / N, .0004)][::-1], [(0, 1, 2, 3)], m) for i in range(N)]
    for v in (.13, .87): p = F(.5, v, -.001); caja(o, p, (.006, .011, .029), "oro", b=.0018, r=rot("x", 36 if v < .5 else -36))


# -- Cóndor de montaña ----------------------------------------------------------------------------------------------
CASCO = [(-.215, 0, .008, .02, .014), (-.17, 0, .003, .042, .03), (-.09, 0, -.005, .061, .049), (.01, 0, -.007, .068, .058), (.085, 0, -.001, .06, .053), (.135, 0, .01, .043, .04), (.17, 0, .018, .031, .031)]
LARGUERO = [(0, 0, 0), (.1, .02, .012), (.24, .032, .03), (.36, .022, .054), (.45, .002, .082), (.5, -.018, .104)]       # borde de ataque del ala derecha (x, y, z)


def dron(T):
    o = T.en("dron", "cuerpo"); piel(o, CASCO, "grafito", 14, 2.3, "y"); K = lambda *y: [(t, *(float(np.interp(t, [c[0] for c in CASCO], [c[k] for c in CASCO])) for k in range(1, 5))) for t in y]
    def teja(a, b, d, g0, g1, m="placa", n=7): cascara(o, [(t, x, z, r + e, h + e) for (t, x, z, r, h), e in zip(K(a, (a + b) / 2, b), (d + .004, d, d - .004))], m, g0, g1, .004, n, 2.3, "y", .002)
    for a, b, d in ((-.2, -.105, .003), (-.125, -.025, .006), (-.045, .06, .008), (.045, .125, .006)): teja(a, b, d, 12, 168)            # lomo de placas montadas como tejas
    for a, b, d in ((-.19, -.115, .003), (-.13, -.045, .006), (-.065, .035, .008)): teja(a, b, d, 194, 346)                                # panza
    [teja(-.045, .02, .0122, g - 8, g + 8, "oro", 2) for g in (226, 314)]; teja(-.012, .008, .0125, 68, 112, "oro", 4); teja(-.118, -.1, .0105, 226, 314, "oro", 6)
    inti(o, (0, -.074, -.0665), (1, 0, 0), (0, -1, .06), .029, "insignia", .0008, 16, "t_negro"); chakana(o, disco((0, -.152, -.044), (1, 0, 0), (0, -1, .35), .0125), "t_turq", .001)
    # pecho: la lente turquesa, que mira adelante y abajo
    o.mover(mat(rot("x", -50), (0, .094, -.05))); torno(o, (0, 0, 0), [(.033, -.02), (.0345, .004), (.031, .0085), (.026, .0085), (.0245, .004)], "oro", "y", 20); torno(o, (0, 0, 0), [(.0245, .004), (.022, .0075)], "fulgor", "y", 20); torno(o, (0, 0, 0), [(.022, .0075), (.0145, .0125), (.0005, .0155)], "cristal", "y", 20); [o.bulon((math.cos(a) * .033, .005, math.sin(a) * .033), (math.cos(a) * .5, 1, math.sin(a) * .5), "bronce", .0036, .003) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]; o.volver()
    # hombros: cuna de oro, eje de acero y las escapulares que tapan la junta
    for s in (1, -1):
        o.torno((s * .057, .045, .022), [(.0245, -s * .012), (.0265, -s * .006), (.0265, s * .006), (.0135, s * .0105)][::s], "oro", "x", 14, tapas=False); o.cil((s * .069, .045, .022), .0135, .014, "acero", "x", 10)
        for i in range(3): remera(o, (s * (.052 - .004 * i), .06 - .034 * i, .046 - .003 * i), (s * .34, -1, -.12), (s * .5, 0, 1), .105 - .012 * i, .0195, "placa", "punta" if i == 0 else None, curva=.02, chica=True)
    # gola de plumas blancas, en dos vueltas
    for y, r, n, L, f in ((.166, .031, 11, .05, .5), (.15, .038, 13, .06, 0)):                                                                                       # abajo van cortas: la lente del pecho tiene que ver
        for i in range(n): a = math.radians(-90 + 360 * (i + f) / n); c, k = math.cos(a), math.sin(a); q = k < -.7; remera(o, (c * r, y + .012, .016 + k * r), (c * .4, -1, k * .4 - (.0 if q else .06)), (c, .3, k), L * (.52 if q else 1), .0142, "blanca", None, .1, raiz=.62, e=.0045 - .001 * q, chica=True)
    cabeza(o)
    # abanico caudal
    for i in range(11): g = 9.2 * i - 46; a = math.radians(g); remera(o, (math.sin(a) * .016, -.19, .006 + .002 * (i % 2) - abs(i - 5) * .0008), (math.sin(a), -math.cos(a), -.02), (0, 0, 1), .185 - .001 * abs(g), .0195, curva=.04, corte=.72, recta=True)
    prisma(o, [(-.178, -.008), (-.178, .022), (-.206, .02), (-.216, .008), (-.206, -.006)], .05, "oro", .004); [o.bulon((s * .016, -.196, .0212), (0, -.1, 1), "bronce", .004, .002) for s in (1, -1)]; o.bulon((0, -.19, .0208), (0, 0, 1), "fulgor", .0068, .005)
    # patas recogidas contra la panza
    for s in (1, -1):
        p = V([s * .031, -.15, -.05]); o.tubo([(s * .03, -.085, -.044), (s * .032, -.115, -.062), p], .0075, "bronce", 7)
        for x, y in ((-.013, -.036), (.0, -.043), (.013, -.036)): a = p + V([x, y, -.006]); o.tubo([p, a], .005, "crema2", 5); cerrar(o, [a + V(q) for q in ((-.004, 0, .003), (.004, 0, .003), (0, 0, -.005), (0, -.02, -.014))], [(0, 1, 2), (0, 1, 3), (1, 2, 3), (2, 0, 3)], "negro")
    a = T.en("dron", "ala"); a.mover(mat(np.eye(3) * .962)); ala(a); a.volver()


def cabeza(o):
    """Cabeza facetada, cresta, ojos ámbar y el pico ganchudo."""
    o.mover(mat(rot("x", -9), (0, .152, .022))); C = [(-.004, 0, 0, .026, .027), (.034, 0, .008, .0265, .0275), (.058, 0, .013, .0315, .0315), (.082, 0, .012, .03, .029), (.1, 0, .006, .02, .02), (.106, 0, .003, .0165, .0165)]; piel(o, C, "placa", 8, 2.8, "y")
    cascara(o, [(.043, 0, .012, .03, .031), (.07, 0, .013, .0315, .0315), (.092, 0, .009, .0265, .0265)], "grafito", 38, 142, .0045, 5, 2.4, "y", .002); prisma(o, [(.046, .038), (.108, .02), (.104, .034), (.086, .052), (.06, .054)], .008, "placa", .002)
    for s in (1, -1): o.torno((s * .0285, .081, .0165), [(.0125, -s * .003), (.0125, s * .003), (.0085, s * .0046)][::s], "oro", "x", 12, tapas=False); o.torno((s * .0285, .081, .0165), [(.0087, s * .004), (.005, s * .0064), (.0005, s * .0068)][::s], "iris", "x", 10, tapas=False); o.cil((s * .0352, .082, .0165), .0032, .0018, "negro", "x", 6)
    piel(o, [(.1, 0, .0045, .0165, .015), (.112, 0, .006, .0155, .0145)], "oro", 10, 2.3, "y"); piel(o, [(.108, 0, .006, .0142, .013), (.128, 0, .0065, .0125, .0125), (.146, 0, .0035, .01, .011), (.158, 0, -.004, .0068, .0085)], "pico", 10, 2.2, "y")
    cerrar(o, [(-.0062, .1575, .003), (.0062, .1575, .003), (.0064, .156, -.011), (-.0064, .156, -.011), (-.0028, .166, -.012), (.0028, .166, -.012), (0, .159, -.0275)], [(0, 1, 5, 4), (1, 2, 5), (3, 0, 4), (2, 6, 5), (6, 3, 4), (4, 5, 6), (0, 3, 2, 1), (3, 6, 2)], "pico"); piel(o, [(.104, 0, -.0085, .012, .0055), (.13, 0, -.0085, .0088, .0045), (.147, 0, -.0075, .0045, .003)], "pico", 8, 2.2, "y"); o.volver()


def ala(o):
    """Ala derecha: el origen es el hombro. Larguero de oro en tres tramos con abrazaderas, costillas, dos filas de coberteras y las primarias como dedos."""
    X = [p[0] for p in LARGUERO]; B = lambda x: V([x] + [np.interp(x, X, [p[k] for p in LARGUERO]) for k in (1, 2)]); up = lambda x: V([-.16 - .1 * x, 0, 1.])
    o.torno((0, 0, 0), [(.012, -.004), (.0225, .002), (.0225, .03), (.0185, .036)], "oro", "x", 14); o.torno((0, 0, 0), [(.0233, .012), (.0233, .019)], "crema2", "x", 14, tapas=False)
    for a, b, r0, r1 in ((.03, .17, .017, .0165), (.178, .325, .016, .0135), (.333, .47, .0128, .0085)):
        S = [(x, B(x)[1], B(x)[2], r0 + (r1 - r0) * t, (r0 + (r1 - r0) * t) * .74) for t, x in zip((0, .5, 1), np.linspace(a, b, 3))]; piel(o, S, "oro", 10, 2.6, "x")
    for x in (.174, .329, .47): c = B(x); r = .0188 - .017 * x; piel(o, [(x - .007, c[1], c[2], r, r * .8), (x + .007, c[1], c[2], r, r * .8)], "crema2", 10, 2.8, "x"); o.bulon(c + V([0, .001, r * .8]), (0, 0, 1), "bronce", .0034, .002)
    o.tubo([B(x) + V([0, -.006, -.0135 + .012 * x]) for x in (.05, .17, .3, .44)], .0024, "brasa", 5)                                     # el hilo de luz, por abajo
    for i in range(10): t = i / 9; x = .02 + .376 * t; a = math.radians(3 + 18 * t); remera(o, B(x) + V([0, -.008, -.0005 + .0012 * (i % 2)]), (math.sin(a), -math.cos(a), -.05), up(x), .17 + .026 * math.sin(t * 3) + .004 * (i % 2), .0232, curva=.07, corte=.76, raiz=.7, recta=True)                          # secundarias
    for i in range(7): t = i / 6; x = .404 + .092 * t; a = math.radians(24 + 60 * t); remera(o, B(x) + V([0, -.004, .0012 * (i % 2)]), (math.sin(a), -math.cos(a), .06 + .24 * t), up(x) + V([-.34 * t, .0, 0]), (.206, .232, .25, .26, .258, .246, .222)[i], .0152 - .003 * t, curva=.2, corte=.62, raiz=.6, cana="crema2")      # primarias: abiertas como dedos y levantadas
    for i in range(11): t = i / 10; x = .024 + .435 * t; a = math.radians(4 + 36 * t ** 2); remera(o, B(x) + V([0, -.0075 + .002 * t, .0048 - .0042 * t]), (math.sin(a), -math.cos(a), -.03), up(x), .102 - .012 * t, .0218, "placa", "punta", curva=.05, corte=.8, raiz=.7, recta=True)          # coberteras; las raíces mueren adentro del larguero
    for i in range(10): t = (i + .5) / 10; x = .014 + .438 * t; a = math.radians(5 + 30 * t ** 2); remera(o, B(x) + V([0, -.0085 + .0025 * t, .0088 - .0062 * t]), (math.sin(a), -math.cos(a), -.03), up(x), .052, .0222, "pluma", None, curva=.05, raiz=.8, chica=True)
    for i in range(9):                                                       # las de abajo, claras, con la guarda turquesa: se leen desde el piso
        t = i / 8; x = .04 + .39 * t; a = math.radians(5 + 28 * t ** 2); p = B(x) + V([0, -.006, -.0072 + .004 * t]); d = V([math.sin(a), -math.cos(a), -.01]); L = .084; remera(o, p, d, up(x), L, .0235, "crema2", None, curva=.03, raiz=.6, chica=True); k, q = V([d[1], -d[0], 0]), up(x); q = q / np.linalg.norm(q); k = k - q * (k @ q); f = lambda u, w: p + d * L * u + k * w - q * (.0032 * (1.15 - u))
        for u0, u1, w in ((.5, .6, .0125), (.6, .7, .0075), (.7, .8, .003)): P = [f(u0, -w), f(u1, -w), f(u1, w), f(u0, w)]; o.malla(P if np.cross(P[1] - P[0], P[2] - P[0])[2] < 0 else P[::-1], [(0, 1, 2, 3)], "t_turq")


def construir():
    T = Mesa(); arma(T); dron(T); return T.o
